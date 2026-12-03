import {adminSession} from './admin-auth-worker.js';
import {sendMail} from './mail-worker.js';
import {policyVersion, recordConsent} from './policy-worker.js';
const categories = ['植木の病気', '害虫', '剪定方法', '植木の育て方', '庭づくり', 'その他'];
const root = '/api/garden/';
const json = (data, status = 200) => Response.json(data, {
  status,
  headers: {'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff'}
});
const fail = (error, status) => json({error}, status);
const seconds = () => Math.floor(Date.now() / 1000);
const receiptBody = `🌿 ご相談ありがとうございます。
植木ナビです。

ご相談いただいた内容を確認し、現役の造園業者が翌営業日までにご返信いたします。

追加のお写真やご質問などがございましたら、お気軽にお送りください。

お庭のお悩みを少しでも解決できるよう、丁寧に対応させていただきます。

ご返信まで今しばらくお待ちください。

植木ナビ.com`;

export function consultationReady(env) {
  return Boolean(env.CONSULTATION_ENABLED === '1' && env.GARDEN_DB &&
    env.CONSULTATION_MAIL_KEY && env.CONSULTATION_FROM && env.CONSULTATION_OPERATOR &&
    env.CONSULTATION_SECRET?.length >= 43);
}

export async function authorized(request, secret) {
  const value = request.headers.get('Authorization') || '';
  const encoder = new TextEncoder();
  const hash = async text => new Uint8Array(await crypto.subtle.digest('SHA-256', encoder.encode(text)));
  const [actual, expected] = await Promise.all([hash(value), hash('Bearer ' + secret)]);
  return actual.reduce((difference, byte, index) => difference | (byte ^ expected[index]), 0) === 0;
}

export async function readBody(request, limit) {
  const reader = request.body?.getReader();
  if (!reader) return null;
  const decoder = new TextDecoder();
  let size = 0;
  let body = '';
  while (true) {
    const {done, value} = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > limit) {
      await reader.cancel();
      return null;
    }
    body += decoder.decode(value, {stream: true});
  }
  try { return JSON.parse(body + decoder.decode()); } catch { return null; }
}

function field(value, max) {
  return typeof value === 'string' && value.length <= max ? value.trim() : '';
}

async function limitIntake(request, env, now) {
  const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
  const hour = Math.floor(now / 3600);
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', encoder.encode(env.CONSULTATION_SECRET),
    {name: 'HMAC', hash: 'SHA-256'}, false, ['sign']);
  const hash = await crypto.subtle.sign('HMAC', key, encoder.encode(ip + '/' + hour));
  const bucket = btoa(String.fromCharCode(...new Uint8Array(hash)));
  const increment = (id, expiration, maximum) => env.GARDEN_DB.prepare(
    'INSERT INTO consultation_limits VALUES (?, 1, ?) ON CONFLICT(bucket) DO UPDATE SET count = count + 1 WHERE count < ? RETURNING count'
  ).bind(id, expiration, maximum);
  const [local, total] = await env.GARDEN_DB.batch([
    increment(bucket, (hour + 1) * 3600, 4),
    increment('total/' + hour, (hour + 1) * 3600, 40)
  ]);
  return local.results.length && total.results.length;
}

async function submit(request, env, ctx) {
  const input = await readBody(request, 550000);
  if (!input || input.acceptPrivacy !== true) return fail('内容と個人情報の取り扱いへの同意を確認してください。', 400);
  const version = policyVersion(env);
  if (version && input.policyVersion !== version) return fail('最新の規約をご確認のうえ、同意してください。', 409);
  const {category, photo} = input;
  const question = field(input.question, 4000);
  const email = field(input.email, 254);
  if (!categories.includes(category) || !question || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      (photo && (typeof photo !== 'string' || photo.length > 500000 || !/^\/9j\/[A-Za-z0-9+/]+={0,2}$/.test(photo)))) {
    return fail('相談内容、メールアドレス、写真を確認してください。', 400);
  }
  if (input.website) return json({accepted: true}, 201);
  const db = env.GARDEN_DB;
  const requestId = input.requestId;
  if (requestId !== undefined && (typeof requestId !== 'string' ||
      !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(requestId))) {
    return fail('送信情報を確認できませんでした。ページを開き直してください。', 400);
  }
  const alreadyAccepted = async () => Boolean(requestId && await db.prepare(
    'SELECT id FROM consultations WHERE id = ? AND email = ? AND category = ? AND question = ?'
  ).bind(requestId, email, category, question).first());
  if (await alreadyAccepted()) return json({accepted: true}, 201);
  const now = seconds();
  if (!await limitIntake(request, env, now)) return fail('送信回数の上限に達しました。時間をおいてお試しください。', 429);
  const id = requestId ?? crypto.randomUUID();
  const statements = [
    db.prepare('INSERT INTO consultations(id, category, email, question, publication_consent, created_at) VALUES (?, ?, ?, ?, ?, ?)')
      .bind(id, category, email, question, Number(input.publicationConsent === true), now),
    db.prepare("INSERT INTO consultation_mail(id, consultation_id, kind, created_at, next_attempt) VALUES (?, ?, 'new', ?, ?)")
      .bind('new/' + id, id, now, now)
  ];
  if (env.CONSULTATION_BUSINESS_DAYS === 'weekdays-excluding-jp-holidays') {
    statements.push(db.prepare("INSERT INTO consultation_mail(id, consultation_id, kind, created_at, next_attempt) VALUES (?, ?, 'new', ?, ?)")
      .bind('receipt/' + id, id, now, now));
  }
  if (version) statements.push(recordConsent(db, 'consultation', id, version, now));
  if (photo) statements.push(db.prepare('INSERT INTO consultation_photos VALUES (?, ?)').bind(id, photo));
  try {
    await db.batch(statements);
  } catch (error) {
    if (!await alreadyAccepted()) throw error;
  }
  ctx.waitUntil(flushConsultationMail(env));
  return json({accepted: true}, 201);
}

export async function flushConsultationMail(env) {
  if (!consultationReady(env)) return;
  const db = env.GARDEN_DB;
  const now = seconds();
  const {results} = await db.prepare(
    'SELECT id FROM consultation_mail WHERE sent_at IS NULL AND next_attempt <= ? AND created_at > ? ORDER BY created_at LIMIT 10'
  ).bind(now, now - 82800).all();
  for (const {id} of results) {
    const mail = await db.prepare(`UPDATE consultation_mail SET attempts = attempts + 1, next_attempt = ?
      WHERE id = ? AND sent_at IS NULL AND next_attempt <= ? RETURNING consultation_id, kind, attempts`)
      .bind(now + 120, id, now).first();
    if (!mail) continue;
    const item = await db.prepare('SELECT email, answer FROM consultations WHERE id = ?').bind(mail.consultation_id).first();
    if (!item) continue;
    const reply = mail.kind === 'answer';
    const receipt = id.startsWith('receipt/');
    const status = receipt
      ? await sendMail(env, id, item.email, '【植木ナビ】お庭の無料相談を受け付けました', receiptBody, env.CONSULTATION_OPERATOR)
      : await sendMail(env, id, reply ? item.email : env.CONSULTATION_OPERATOR,
      reply ? '植木ナビ｜お庭の無料相談への回答' : '植木ナビ｜新着のお庭相談',
      reply ? item.answer : '新しいお庭の相談が届きました。植木ナビの相談管理画面から確認してください。\n\nhttps://uekinavi.com/consultation.html#admin');
    const sent = status >= 200 && status < 300;
    await db.prepare('UPDATE consultation_mail SET sent_at = ?, last_status = ?, next_attempt = ? WHERE id = ? AND attempts = ?')
      .bind(sent ? seconds() : null, status, now + Math.min(3600, 120 * 2 ** Math.min(mail.attempts, 6)), id, mail.attempts).run();
  }
  await db.prepare('DELETE FROM consultation_limits WHERE expires_at <= ?').bind(now).run();
}

export async function handleConsultation(request, env, ctx, url) {
  const route = url.pathname.slice(root.length);
  if (route === 'status' && request.method === 'GET') return json({consultation: consultationReady(env), ...(policyVersion(env) && {policyVersion: policyVersion(env)})});
  if (!consultationReady(env)) return fail('お庭の無料相談は現在受け付けていません。', 503);
  if (request.method === 'POST' && (request.headers.get('Origin') !== url.origin ||
      !request.headers.get('Content-Type')?.startsWith('application/json'))) {
    return fail('送信元を確認できませんでした。', 403);
  }
  const db = env.GARDEN_DB;
  if (route === 'consultations' && request.method === 'POST') return submit(request, env, ctx);
  if (route === 'qa' && request.method === 'GET') {
    const {results} = await db.prepare('SELECT question, answer FROM garden_qa ORDER BY published_at DESC LIMIT 100').all();
    return json(results);
  }
  if (!route.startsWith('admin/')) return fail('ページが見つかりません。', 404);
  if (!await adminSession(request, env) && !await authorized(request, env.CONSULTATION_SECRET)) return fail('管理者の認証が必要です。', 401);
  if (route === 'admin/consultations' && request.method === 'GET') {
    const offset = Number(url.searchParams.get('offset') || 0);
    if (!Number.isSafeInteger(offset) || offset < 0) return fail('ページ番号を確認してください。', 400);
    const {results} = await db.prepare(`SELECT c.*, p.consultation_id IS NOT NULL AS has_photo,
      n.sent_at AS new_sent, n.last_status AS new_status, a.sent_at AS answer_sent, a.last_status AS answer_status,
      r.id IS NOT NULL AS receipt_queued, r.sent_at AS receipt_sent, r.last_status AS receipt_status,
      q.consultation_id IS NOT NULL AS published FROM consultations c
      LEFT JOIN consultation_photos p ON p.consultation_id = c.id
      LEFT JOIN consultation_mail n ON n.id = 'new/' || c.id
      LEFT JOIN consultation_mail r ON r.id = 'receipt/' || c.id
      LEFT JOIN consultation_mail a ON a.id = 'answer/' || c.id
      LEFT JOIN garden_qa q ON q.consultation_id = c.id
      ORDER BY c.created_at DESC, c.id DESC LIMIT 25 OFFSET ?`).bind(offset).all();
    return json(results);
  }
  const match = /^admin\/consultations\/([a-f0-9-]{36})\/(photo|answer|qa)$/.exec(route);
  if (!match) return fail('ページが見つかりません。', 404);
  const [, id, action] = match;
  if (action === 'photo' && request.method === 'GET') {
    const item = await db.prepare('SELECT jpeg FROM consultation_photos WHERE consultation_id = ?').bind(id).first();
    return item ? json(item.jpeg) : fail('写真が見つかりません。', 404);
  }
  if (request.method !== 'POST') return fail('操作を確認してください。', 405);
  const input = await readBody(request, 40000);
  const answer = field(input?.answer, 5000);
  const now = seconds();
  if (action === 'answer' && answer) {
    const [update] = await db.batch([
      db.prepare('UPDATE consultations SET answer = ?, answered_at = ? WHERE id = ? AND answered_at IS NULL').bind(answer, now, id),
      db.prepare(`INSERT OR IGNORE INTO consultation_mail(id, consultation_id, kind, created_at, next_attempt)
        SELECT ?, id, 'answer', ?, ? FROM consultations WHERE id = ? AND answered_at IS NOT NULL`)
        .bind('answer/' + id, now, now, id)
    ]);
    if (!update.meta.changes) return fail('相談が見つからないか、回答済みです。', 409);
    ctx.waitUntil(flushConsultationMail(env));
    return json({saved: true});
  }
  if (action === 'qa' && input?.unpublish === true) {
    await db.prepare('DELETE FROM garden_qa WHERE consultation_id = ?').bind(id).run();
    return json({saved: true});
  }
  const question = field(input?.question, 4000);
  if (action === 'qa' && question && answer && input?.reviewed === true) {
    const result = await db.prepare(`INSERT INTO garden_qa
      SELECT id, ?, ?, ? FROM consultations WHERE id = ? AND publication_consent = 1 AND answered_at IS NOT NULL
      ON CONFLICT(consultation_id) DO UPDATE SET question = excluded.question, answer = excluded.answer`)
      .bind(question, answer, now, id).run();
    return result.meta.changes ? json({saved: true}) : fail('公開への同意と回答の有無を確認してください。', 409);
  }
  return fail('入力内容を確認してください。', 400);
}
