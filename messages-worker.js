import {readBody} from './consultation-worker.js';
import {publicContractor, contractorIdentity} from './contractor-worker.js';
import {adminSession} from './admin-auth-worker.js';
import {sendMail} from './mail-worker.js';

const cookieName = '__Host-uekinavi_messages';
const now = () => Math.floor(Date.now() / 1000);
const token = () => [...crypto.getRandomValues(new Uint8Array(32))].map(byte => byte.toString(16).padStart(2, '0')).join('');
const hash = async value => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value)))].map(byte => byte.toString(16).padStart(2, '0')).join('');
const uuid = /^[a-f0-9-]{36}$/;
const secureToken = /^[a-f0-9]{64}$/;
const ready = env => env.MESSAGES_ENABLED === '1' && env.CONTRACTOR_DB && env.CONSULTATION_MAIL_KEY && env.CONSULTATION_FROM;
const reply = (data, status = 200, headers = {}) => Response.json(data, {
  status, headers: {'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff', ...headers}
});
const fail = (error, status) => reply({error}, status);

async function throttle(db, entries, time) {
  const expires = (Math.floor(time / 3600) + 1) * 3600;
  const counts = await db.batch(entries.map(([key, max]) => db.prepare(`
    INSERT INTO contractor_limits VALUES (?, 1, ?) ON CONFLICT(bucket) DO UPDATE SET attempts=attempts+1
      WHERE attempts < ? RETURNING attempts`).bind('messages/' + expires + '/' + key, expires, max)));
  return counts.every(result => result.results.length);
}

function guestToken(request) {
  return (request.headers.get('Cookie') || '').match(/(?:^|;\s*)__Host-uekinavi_messages=([a-f0-9]{64})(?:;|$)/)?.[1];
}

async function guestEmail(request, db, time) {
  const value = guestToken(request);
  if (!value) return null;
  const row = await db.prepare('SELECT guest_email FROM message_tokens WHERE hash = ? AND expires_at > ?')
    .bind(await hash('session/' + value), time).first();
  return row?.guest_email;
}

export async function flushMessages(env) {
  if (!ready(env)) return;
  const db = env.CONTRACTOR_DB;
  const time = now();
  const {results} = await db.prepare(`SELECT id FROM message_mail
    WHERE sent_at IS NULL AND next_attempt <= ? AND created_at > ? ORDER BY next_attempt LIMIT 15`).bind(time, time - 82800).all();
  for (const {id} of results) {
    const job = await db.prepare(`UPDATE message_mail SET next_attempt = ?
      WHERE id = ? AND sent_at IS NULL AND next_attempt <= ? RETURNING recipient, created_at`).bind(time + 600, id, time).first();
    if (!job) continue;
    const message = await db.prepare('SELECT sender FROM message_entries WHERE id=?').bind(id).first();
    const inbox = 'https://uekinavi.com/messages.html' + (message?.sender === 'guest' ? '?role=pro' : '');
    const status = await sendMail(env, 'message/' + id, job.recipient, '【植木ナビ】新着メッセージがあります',
      '植木ナビに新着メッセージがあります。\n\n' + inbox);
    await db.prepare('UPDATE message_mail SET status = ?, sent_at = ? WHERE id = ?')
      .bind(status, status >= 200 && status < 300 ? now() : null, id).run();
  }
  await db.prepare('DELETE FROM message_tokens WHERE expires_at <= ?').bind(time).run();
}

export async function handleMessages(request, env, ctx, url) {
  const route = url.pathname.slice('/api/messages/'.length);
  const method = request.method;
  if (route === 'status' && method === 'GET') return reply({enabled: Boolean(ready(env))});
  if (!ready(env)) return fail('メッセージ機能は準備中です。', 503);
  if (!['GET','POST'].includes(method) || (method === 'POST' &&
      (request.headers.get('Origin') !== url.origin || !request.headers.get('Content-Type')?.startsWith('application/json')))) {
    return fail('送信元を確認できません。', 403);
  }
  const db = env.CONTRACTOR_DB;
  const time = now();
  const input = method === 'POST' ? await readBody(request, 290000) : null;
  if (method === 'POST' && !input) return fail('入力内容または写真の容量を確認してください。', 400);
  if (route === 'logout' && method === 'POST') {
    const value = guestToken(request);
    if (value) await db.prepare('DELETE FROM message_tokens WHERE hash=?').bind(await hash('session/' + value)).run();
    return reply({ok:true},200,{'Set-Cookie':cookieName + '=; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=0'});
  }
  if (route === 'start' && method === 'POST') {
    const email = typeof input.email === 'string' ? input.email.trim().toLowerCase() : '';
    if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || input.consent !== true) {
      return fail('メールアドレスと個人情報の取り扱いへの同意を確認してください。', 400);
    }
    const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
    if (!await throttle(db, [['ip/' + await hash(ip), 6], ['email/' + await hash(email), 3], ['global', 40]], time)) {
      return fail('送信回数の上限です。時間をおいてお試しください。', 429);
    }
    const contractor = input.contractor || '';
    if (contractor && (typeof contractor !== 'string' || !await publicContractor(env, contractor))) return fail('業者の掲載を確認できません。', 404);
    const value = token();
    const linkHash = await hash('link/' + value);
    await db.prepare('INSERT INTO message_tokens VALUES (?, ?, ?)').bind(linkHash, email, time + 900).run();
    const link = 'https://uekinavi.com/messages.html' + (contractor ? '?contractor=' + encodeURIComponent(contractor) : '') + '#verify=' + value;
    const status = await sendMail(env, 'message-verify/' + linkHash, email, '【植木ナビ】メッセージのメール認証',
      '次のリンクを開き、メール認証を完了してください。有効期限は15分です。\n\n' + link);
    if (status < 200 || status >= 300) return fail('認証メールを送信できませんでした。', 503);
    return reply({sent:true});
  }
  if (route === 'verify' && method === 'POST') {
    if (typeof input.token !== 'string' || !secureToken.test(input.token)) return fail('認証リンクを確認してください。', 400);
    const value = token();
    const linkHash = await hash('link/' + input.token);
    const age = 7 * 86400;
    const sessionHash = await hash('session/' + value);
    await db.batch([
      db.prepare(`INSERT INTO message_tokens SELECT ?, guest_email, ? FROM message_tokens WHERE hash = ? AND expires_at > ?`)
        .bind(sessionHash, time + age, linkHash, time),
      db.prepare('DELETE FROM message_tokens WHERE hash = ?').bind(linkHash)
    ]);
    const saved = await db.prepare('SELECT hash FROM message_tokens WHERE hash = ?').bind(sessionHash).first();
    if (!saved) return fail('認証リンクは使用済みか、期限切れです。', 401);
    return reply({verified:true}, 200, {'Set-Cookie':cookieName + '=' + value + '; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=' + age});
  }
  if (route === 'reports' && method === 'GET' && await adminSession(request, env)) {
    const {results} = await db.prepare(`SELECT t.id, t.nickname, t.reported_at, json_extract(c.profile,'$.company') AS company
      FROM message_threads t JOIN contractors c ON c.id=t.contractor_id
      WHERE t.reported_at IS NOT NULL ORDER BY t.reported_at DESC LIMIT 100`).all();
    return reply({reports:results});
  }
  const pro = url.searchParams.get('role') === 'pro';
  const identity = pro ? await contractorIdentity(request, env) : await guestEmail(request, db, time);
  if (!identity) return fail('メール認証または業者ログインが必要です。', 401);
  const column = pro ? 'contractor_id' : 'guest_email';
  const sender = pro ? 'pro' : 'guest';
  if (route === 'threads' && method === 'GET') {
    const {results} = await db.prepare(`SELECT t.id, t.nickname, t.blocked, t.updated_at, json_extract(c.profile,'$.company') AS company,
      (SELECT count(*) FROM message_entries m WHERE m.thread_id=t.id AND m.sender<>? AND m.read_at IS NULL) AS unread
      FROM message_threads t JOIN contractors c ON c.id=t.contractor_id WHERE t.${column} = ? ${pro ? 'AND EXISTS (SELECT 1 FROM message_entries m WHERE m.thread_id=t.id)' : ''} ORDER BY t.updated_at DESC LIMIT 100`)
      .bind(sender, identity).all();
    return reply({threads:results});
  }
  if (route === 'threads' && method === 'POST' && !pro) {
    const nickname = typeof input.nickname === 'string' ? input.nickname.trim() : '';
    if (!nickname || nickname.length > 40 || typeof input.contractor !== 'string' || !await publicContractor(env, input.contractor)) {
      return fail('業者とニックネームを確認してください。', 400);
    }
    await db.prepare(`INSERT OR IGNORE INTO message_threads(id,contractor_id,guest_email,nickname,updated_at) VALUES (?,?,?,?,?)`)
      .bind(crypto.randomUUID(), input.contractor, identity, nickname, time).run();
    const thread = await db.prepare('SELECT id FROM message_threads WHERE contractor_id=? AND guest_email=?')
      .bind(input.contractor, identity).first();
    return reply(thread);
  }
  const match = /^threads\/([a-f0-9-]{36})(?:\/(read|block|report|image\/([a-f0-9-]{36})))?$/.exec(route);
  if (!match) return fail('ページが見つかりません。', 404);
  const [,id,action,image] = match;
  const thread = await db.prepare(`SELECT t.id,t.blocked,t.contractor_id,t.guest_email,c.email AS pro_email,t.nickname,
    json_extract(c.profile,'$.company') AS company FROM message_threads t JOIN contractors c ON c.id=t.contractor_id
    WHERE t.id=? AND t.${column}=?`).bind(id, identity).first();
  if (!thread) return fail('やり取りが見つかりません。', 404);
  if (method === 'GET' && image) {
    const item = await db.prepare('SELECT photo FROM message_entries WHERE id=? AND thread_id=?').bind(image,id).first();
    if (!item?.photo) return fail('写真が見つかりません。', 404);
    return new Response(Uint8Array.from(atob(item.photo), c=>c.charCodeAt(0)), {headers:{
      'Content-Type':'image/jpeg','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'
    }});
  }
  if (method === 'GET' && !action) {
    const before = Number(url.searchParams.get('before') || Number.MAX_SAFE_INTEGER);
    if (!Number.isSafeInteger(before) || before <= 0) return fail('履歴の位置が正しくありません。', 400);
    const {results} = await db.prepare(`SELECT rowid,id,sender,body,photo IS NOT NULL AS hasPhoto,created_at
      FROM message_entries WHERE thread_id=? AND rowid<? ORDER BY rowid DESC LIMIT 51`).bind(id,before).all();
    return reply({blocked:thread.blocked, label:pro ? thread.nickname : thread.company,
      before:results.length > 50 ? results[49].rowid : null, messages:results.slice(0,50).reverse()});
  }
  if (method !== 'POST') return fail('操作を確認してください。', 405);
  if (action === 'read') {
    const through = Number(input.through);
    if (!Number.isSafeInteger(through) || through < 1) return fail('既読位置を確認してください。', 400);
    await db.prepare('UPDATE message_entries SET read_at=? WHERE thread_id=? AND sender<>? AND read_at IS NULL AND rowid<=?')
      .bind(time,id,sender,through).run();
    return reply({ok:true});
  }
  if (action === 'block' || action === 'report') {
    await db.prepare(`UPDATE message_threads SET blocked=1${action === 'report' ? ', reported_at=coalesce(reported_at,?)' : ''} WHERE id=?`)
      .bind(...(action === 'report' ? [time,id] : [id])).run();
    return reply({ok:true});
  }
  const body = typeof input.body === 'string' ? input.body.trim() : '';
  const photo = input.photo ?? null;
  if (action || (!body && !photo) || body.length > 4000 || typeof input.id !== 'string' || !uuid.test(input.id) ||
      (photo !== null && (typeof photo !== 'string' || photo.length > 270000 || photo.length % 4 !== 0 || !/^\/9j\/[A-Za-z0-9+/]+={0,2}$/.test(photo)))) {
    return fail('本文または写真を確認してください。', 400);
  }
  if (thread.blocked || !await publicContractor(env,thread.contractor_id)) return fail('このやり取りへの送信は停止しています。', 409);
  if (!await throttle(db, [['sender/' + await hash(sender + identity), 30]], time)) return fail('送信回数の上限です。', 429);
  const [saved] = await db.batch([
    db.prepare(`INSERT OR IGNORE INTO message_entries(id,thread_id,sender,body,photo,created_at)
      SELECT ?,id,?,?,?,? FROM message_threads WHERE id=? AND blocked=0 RETURNING id`).bind(input.id,sender,body,photo,time,id),
    db.prepare(`INSERT OR IGNORE INTO message_mail(id,recipient,created_at,next_attempt)
      SELECT id,?,?,? FROM message_entries WHERE id=? AND thread_id=? AND sender=?`)
      .bind(pro ? thread.guest_email : thread.pro_email,time,time,input.id,id,sender),
    db.prepare('UPDATE message_threads SET updated_at=max(updated_at,?) WHERE id=? AND EXISTS (SELECT 1 FROM message_entries WHERE id=? AND thread_id=?)')
      .bind(time,id,input.id,id)
  ]);
  if (!saved.results.length && !await db.prepare('SELECT id FROM message_entries WHERE id=? AND thread_id=? AND sender=?')
    .bind(input.id,id,sender).first()) return fail('送信できませんでした。',409);
  ctx.waitUntil(flushMessages(env));
  return reply({ok:true},201);
}
