import {analyticsReport} from './analytics-worker.js';
import {adminSession} from './admin-auth-worker.js';
import {authorized, readBody} from './consultation-worker.js';
import {sendMail} from './mail-worker.js';

const now = () => Math.floor(Date.now() / 1000);
const validId = value => typeof value === 'string' && /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(value);
const json = (data, status = 200) => Response.json(data, {status, headers: {'Cache-Control': 'no-store'}});
const labels = {registration: '新規業者登録', review: '口コミ・評価の投稿', request: 'お客様から業者への依頼', contact: 'お問い合わせ'};

export async function handleIntake(request, env, url, limited) {
  const db = env.CONTRACTOR_DB;
  const contractorId = url.searchParams.get('contractor');
  const listing = `SELECT id, json_extract(profile, '$.company') AS company
    FROM contractors WHERE id = ? AND verification = 'verified' AND json_extract(profile, '$.listed') = 1
    AND id NOT IN (SELECT contractor_id FROM contractor_restrictions)`;
  if (contractorId !== null && !validId(contractorId)) return json({error: '業者を確認してください。'}, 400);
  if (request.method === 'GET' && contractorId) {
    const row = await db.prepare(listing).bind(contractorId).first();
    return row ? json(row) : json({error: '掲載中の業者が見つかりません。'}, 404);
  }
  if (request.method !== 'POST' || request.headers.get('Origin') !== url.origin ||
      !request.headers.get('Content-Type')?.startsWith('application/json')) return json({error: '送信元を確認してください。'}, 403);
  const input = await readBody(request, 24000);
  const email = typeof input?.email === 'string' ? input.email.trim() : '';
  const message = typeof input?.message === 'string' ? input.message.trim() : '';
  if (!validId(input?.id) || input.consent !== true || email.length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !message || message.length > 4000) {
    return json({error: 'メールアドレス、内容、個人情報の取り扱いへの同意を確認してください。'}, 400);
  }
  if (input.website) return json({accepted: true}, 201);
  const existing = await db.prepare('SELECT contractor_id, email, message FROM operator_intake WHERE id = ?').bind(input.id).first();
  if (existing) {
    return existing.contractor_id === contractorId && existing.email === email && existing.message === message
      ? json({accepted: true}, 201) : json({error: '画面を開き直して送信してください。'}, 409);
  }
  const time = now();
  if (await limited(db, request, 'intake', time)) return json({error: '時間をおいて再度お試しください。'}, 429);
  const result = await db.prepare(`INSERT INTO operator_intake (id, contractor_id, email, message, created_at)
    ${contractorId ? 'SELECT ?, id, ?, ?, ? FROM (' + listing + ') WHERE true' : 'SELECT ?, NULL, ?, ?, ? WHERE ? IS NULL'}
    ON CONFLICT(id) DO NOTHING RETURNING id`).bind(input.id, email, message, time, contractorId).first();
  if (result) return json({accepted: true}, 201);
  const duplicate = await db.prepare('SELECT contractor_id, email, message FROM operator_intake WHERE id = ?').bind(input.id).first();
  return duplicate?.contractor_id === contractorId && duplicate.email === email && duplicate.message === message
    ? json({accepted: true}, 201) : json({error: '受付できませんでした。業者または入力内容をご確認ください。'}, 409);
}

export async function flushOperatorMail(env) {
  const db = env.CONTRACTOR_DB;
  if (!db || !env.CONSULTATION_MAIL_KEY || !env.CONSULTATION_FROM || !env.CONSULTATION_OPERATOR) return;
  const time = now();
  const cutoff = time - 82800;
  const {results} = await db.prepare(`SELECT kind, item_id FROM operator_mail WHERE sent_at IS NULL
    AND next_attempt <= ? AND (first_attempt IS NULL OR first_attempt > ?) ORDER BY next_attempt LIMIT 10`).bind(time, cutoff).all();
  for (const {kind, item_id: id} of results) {
    const claim = await db.prepare(`UPDATE operator_mail SET attempts = attempts + 1,
      first_attempt = coalesce(first_attempt, ?), next_attempt = ?
      WHERE kind = ? AND item_id = ? AND sent_at IS NULL AND next_attempt <= ?
      AND (first_attempt IS NULL OR first_attempt > ?) RETURNING attempts`)
      .bind(time, time + 120, kind, id, time, cutoff).first();
    if (!claim) continue;
    const label = labels[kind];
    const link = 'https://uekinavi.com/operator-admin.html';
    const status = await sendMail(env, 'operator/' + kind + '/' + id, env.CONSULTATION_OPERATOR,
      '植木ナビ｜' + label, label + 'を受け付けました。管理者ページでご確認ください。\n\n' + link + '\n受付番号 ' + id);
    await db.prepare(`UPDATE operator_mail SET last_status = ?, sent_at = ?, next_attempt = ?
      WHERE kind = ? AND item_id = ? AND attempts = ?`)
      .bind(status, status >= 200 && status < 300 ? now() : null, time + Math.min(3600, 120 * 2 ** Math.min(claim.attempts, 6)),
        kind, id, claim.attempts).run();
  }
}

export async function handleOperatorAdmin(request, env, url, route) {
  if (request.method === 'POST' && (request.headers.get('Origin') !== url.origin ||
      !request.headers.get('Content-Type')?.startsWith('application/json'))) return json({error: '送信元を確認してください。'}, 403);
  const secrets = [env.MODERATOR_SECRET, env.CONSULTATION_SECRET].filter(secret => secret?.length >= 43);
  if (!await adminSession(request, env) && !(await Promise.all(secrets.map(secret => authorized(request, secret)))).some(Boolean)) {
    return json({error: '管理者の認証が必要です。'}, 401);
  }
  if (route === 'operator/analytics' && request.method === 'GET') {
    try { return json(await analyticsReport(env, url)); }
    catch { return json({error:'アクセス解析を読み込めませんでした。GA4連携設定をご確認ください。'}, 502); }
  }
  const db = env.CONTRACTOR_DB;
  if (route === 'operator/stats' && request.method === 'GET') {
    const day = 86400;
    const offset = 9 * 3600;
    const localDay = Math.floor((now() + offset) / day) * day;
    const monday = localDay - ((new Date(localDay * 1000).getUTCDay() + 6) % 7) * day - offset;
    const start = monday - 49 * day;
    const week = column => `CAST((${column} - ?) / 604800 AS INTEGER)`;
    const [registrations, requests, consultations, businesses] = await Promise.all([
      db.prepare(`SELECT ${week('first_attempt')} AS week, count(*) AS count FROM operator_mail
        WHERE kind='registration' AND first_attempt >= ? GROUP BY week`).bind(start,start).all(),
      db.prepare(`SELECT ${week('created_at')} AS week, count(*) AS count FROM operator_intake
        WHERE contractor_id IS NOT NULL AND created_at >= ? GROUP BY week`).bind(start,start).all(),
      env.GARDEN_DB.prepare(`SELECT ${week('created_at')} AS week, count(*) AS count FROM consultations
        WHERE created_at >= ? AND substr(question,1,7)<>'【運営テスト】' GROUP BY week`).bind(start,start).all(),
      db.prepare("SELECT count(*) AS total, count(CASE WHEN verification='verified' THEN 1 END) AS verified FROM contractors WHERE COALESCE(json_extract(profile,'$.journalOnly'),0)=0").first()
    ]);
    const count = (items, index) => items.results.find(row => row.week === index)?.count || 0;
    const weeks = Array.from({length:8}, (_, index) => ({
      monday:new Date((start + offset + index * 7 * day) * 1000).toISOString().slice(0,10),
      registrations:count(registrations,index), requests:count(requests,index), consultations:count(consultations,index)
    })).reverse();
    return json({businesses,weeks});
  }
  if (route === 'operator/approve' && request.method === 'POST') {
    const input = await readBody(request, 1000);
    if (!validId(input?.id) || !Number.isSafeInteger(input.updated_at)) return json({error: '登録情報を確認してください。'}, 400);
    const row = await db.prepare(`UPDATE contractors SET verification = 'verified'
      WHERE id = ? AND verification = 'pending' AND updated_at = ?
      AND id NOT IN (SELECT contractor_id FROM contractor_restrictions) RETURNING id`)
      .bind(input.id, input.updated_at).first();
    return row ? json({ok: true}) : json({error: '情報が変わりました。再読み込みして確認してください。'}, 409);
  }
  if (route === 'operator/inbox' && request.method === 'GET') {
    const page = Number(url.searchParams.get('page') || 0);
    if (!Number.isSafeInteger(page) || page < 0 || page > 10000) return json({error: 'ページ番号を確認してください。'}, 400);
    const [registration, intake, mail] = await db.batch([
      db.prepare(`SELECT id, email, updated_at, json_remove(profile, '$.photos') AS profile FROM contractors
        WHERE verification = 'pending' AND id NOT IN (SELECT contractor_id FROM contractor_restrictions)
        ORDER BY updated_at DESC, id LIMIT 25 OFFSET ?`).bind(page * 25),
      db.prepare(`SELECT i.*, json_extract(c.profile, '$.company') AS company FROM operator_intake i
        LEFT JOIN contractors c ON c.id = i.contractor_id ORDER BY created_at DESC, i.id LIMIT 25 OFFSET ?`).bind(page * 25),
      db.prepare(`SELECT * FROM operator_mail WHERE sent_at IS NULL ORDER BY next_attempt LIMIT 25 OFFSET ?`).bind(page * 25)
    ]);
    return json({registration: registration.results, intake: intake.results, mail: mail.results});
  }
  return json({error: 'ページが見つかりません。'}, 404);
}
