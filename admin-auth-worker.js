import {sendMail} from './mail-worker.js';

const sessionCookie = '__Host-uekinavi_admin';
const challengeCookie = '__Host-uekinavi_admin_code';
const encoder = new TextEncoder();
const now = () => Math.floor(Date.now() / 1000);
const hex = bytes => Array.from(new Uint8Array(bytes), byte => byte.toString(16).padStart(2, '0')).join('');
const token = () => hex(crypto.getRandomValues(new Uint8Array(32)));
const digest = async value => hex(await crypto.subtle.digest('SHA-256', encoder.encode(value)));
const cookie = (name, value, age) => name + '=' + value + '; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=' + age;
const readCookie = (request, name) => (request.headers.get('Cookie') || '')
  .match(new RegExp('(?:^|;\\s*)' + name + '=([a-f0-9]{64})(?:;|$)'))?.[1];

function reply(data, status = 200, cookies = []) {
  const headers = new Headers({'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff'});
  for (const value of cookies) headers.append('Set-Cookie', value);
  return Response.json(data, {status, headers});
}

async function codeHash(env, id, code) {
  const key = await crypto.subtle.importKey('raw', encoder.encode(env.CONSULTATION_SECRET),
    {name: 'HMAC', hash: 'SHA-256'}, false, ['sign']);
  return hex(await crypto.subtle.sign('HMAC', key, encoder.encode('admin-login/' + id + '/' + code)));
}

function loginCode() {
  const sample = new Uint32Array(1);
  do { crypto.getRandomValues(sample); } while (sample[0] >= 4294000000);
  return String(sample[0] % 1000000).padStart(6, '0');
}

export async function adminSession(request, env) {
  const value = readCookie(request, sessionCookie);
  if (!value || !env.CONTRACTOR_DB) return false;
  const session = await env.CONTRACTOR_DB.prepare('SELECT 1 FROM admin_login_sessions WHERE token_hash = ? AND expires_at > ?')
    .bind(await digest(value), now()).first();
  return Boolean(session);
}

export async function handleAdminAuth(request, env, url) {
  const route = url.pathname.slice('/api/admin-auth/'.length);
  if (route === 'status' && request.method === 'GET') return reply({signedIn: await adminSession(request, env)});
  if (request.method !== 'POST' || request.headers.get('Origin') !== url.origin ||
      request.headers.get('Sec-Fetch-Site') === 'cross-site') {
    return reply({error: '送信元を確認できません。'}, 403);
  }
  const db = env.CONTRACTOR_DB;
  if (!db || env.CONSULTATION_SECRET?.length < 43 || !env.CONSULTATION_SECRET ||
      !env.CONSULTATION_MAIL_KEY || !env.CONSULTATION_FROM || !env.CONSULTATION_OPERATOR) {
    return reply({error: 'メールログインは現在利用できません。'}, 503);
  }
  const time = now();
  if (route === 'send') {
    if (await adminSession(request, env)) return reply({signedIn: true});
    const minute = Math.floor(time / 60);
    const hour = Math.floor(time / 3600);
    const limit = (bucket, expiry, count) => db.prepare(`INSERT INTO contractor_limits VALUES (?, 1, ?)
      ON CONFLICT(bucket) DO UPDATE SET attempts = attempts + 1 WHERE attempts < ? RETURNING attempts`).bind(bucket, expiry, count);
    const [short, long] = await db.batch([limit('admin-login/minute/' + minute, (minute + 1) * 60, 1),
      limit('admin-login/hour/' + hour, (hour + 1) * 3600, 8)]);
    if (!short.results.length || !long.results.length) return reply({error: '送信回数の上限です。時間をおいてお試しください。'}, 429);
    const id = token();
    const code = loginCode();
    const old = readCookie(request, challengeCookie);
    const expires = time + 600;
    const writes = [
      db.prepare('DELETE FROM admin_login_codes WHERE expires_at <= ? OR id = ?').bind(time, old || ''),
      db.prepare('DELETE FROM admin_login_sessions WHERE expires_at <= ?').bind(time),
      db.prepare('DELETE FROM contractor_limits WHERE expires_at <= ?').bind(time),
      db.prepare('INSERT INTO admin_login_codes (id, code_hash, expires_at) VALUES (?, ?, ?)').bind(id, await codeHash(env, id, code), expires)
    ];
    await db.batch(writes);
    const status = await sendMail(env, 'admin-auth/' + id, env.CONSULTATION_OPERATOR,
      '植木ナビ｜管理画面のログインコード',
      'ログインコード ' + code + '\n\n有効期限は10分です。ログインを開始した画面に入力してください。');
    if (status < 200 || status >= 300) return reply({error: 'ログインコードを送信できませんでした。'}, 503);
    return reply({sent: true}, 200, [cookie(challengeCookie, id, 600)]);
  }
  if (route === 'verify') {
    const id = readCookie(request, challengeCookie);
    const code = request.headers.get('X-Login-Code') || '';
    if (!id || !/^\d{6}$/.test(code)) return reply({error: '先にコードを送信し、6桁の番号を入力してください。'}, 400);
    const hash = await codeHash(env, id, code);
    const row = await db.prepare(`UPDATE admin_login_codes SET attempts = attempts + 1,
        expires_at = CASE WHEN code_hash = ? THEN 0 ELSE expires_at END
      WHERE id = ? AND expires_at > ? AND attempts < 5 RETURNING expires_at`)
      .bind(hash, id, time).first();
    if (!row || row.expires_at !== 0) return reply({error: 'コードが違うか、期限切れです。必要に応じて再送してください。'}, 401);
    const value = token();
    const age = 7 * 24 * 3600;
    await db.prepare('INSERT INTO admin_login_sessions VALUES (?, ?)').bind(await digest(value), time + age).run();
    return reply({signedIn: true}, 200, [cookie(sessionCookie, value, age), cookie(challengeCookie, '', 0)]);
  }
  if (route === 'logout') {
    const value = readCookie(request, sessionCookie);
    if (value) await db.prepare('DELETE FROM admin_login_sessions WHERE token_hash = ?').bind(await digest(value)).run();
    const id = readCookie(request, challengeCookie);
    if (id) await db.prepare('DELETE FROM admin_login_codes WHERE id = ?').bind(id).run();
    return reply({signedIn: false}, 200, [cookie(sessionCookie, '', 0), cookie(challengeCookie, '', 0)]);
  }
  return reply({error: 'ページが見つかりません。'}, 404);
}
