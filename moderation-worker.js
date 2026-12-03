import {adminSession} from './admin-auth-worker.js';
import {handleReviewAdmin, reviewsEnabled} from './review-worker.js';
import {authorized, readBody} from './consultation-worker.js';

const reasons = ['掲載内容が事実と異なる', '不適切な勧誘・対応', '個人情報・権利の侵害', 'その他'];
const headers = {'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff'};
const json = (data, status = 200) => Response.json(data, {status, headers});
const fail = (error, status) => json({error}, status);
export const moderationReady = env => Boolean(env.CONTRACTOR_DB && env.MODERATION_ENABLED === '1' && env.MODERATOR_SECRET?.length >= 43);
const validId = value => typeof value === 'string' && /^[a-f0-9-]{36}$/.test(value);
const now = () => Math.floor(Date.now() / 1000);

export async function handleModeration(request, env, url, limited) {
  if (!moderationReady(env)) return fail('現在この機能は利用できません。', 404);
  const db = env.CONTRACTOR_DB;
  const route = url.pathname.slice('/api/contractors/'.length);
  if (request.method === 'POST' && (request.headers.get('Origin') !== url.origin ||
    !request.headers.get('Content-Type')?.startsWith('application/json'))) return fail('送信元を確認できません。', 403);
  if (route === 'report' && request.method === 'POST') {
    const input = await readBody(request, 5000);
    if (!validId(input?.id) || !reasons.includes(input.reason) || typeof input.detail !== 'string' ||
      !input.detail.trim() || input.detail.length > 1000) return fail('通報の内容を確認してください。', 400);
    const time = now();
    if (await limited(db, request, 'report', time)) return fail('時間をおいて再度お試しください。', 429);
    const report = await db.prepare(`INSERT INTO contractor_reports (id, contractor_id, reason, detail, created_at)
      SELECT ?, id, ?, ?, ? FROM contractors WHERE id = ? AND verification = 'verified'
      AND json_extract(profile, '$.listed') = 1
      AND id NOT IN (SELECT contractor_id FROM contractor_restrictions)
      RETURNING id`).bind(crypto.randomUUID(), input.reason, input.detail.trim(), time, input.id).first();
    return report ? json({ok: true}, 201) : fail('掲載中の業者を確認できません。', 404);
  }

  if (!await adminSession(request, env) && !await authorized(request, env.MODERATOR_SECRET)) return fail('管理者の認証が必要です。', 401);
  if (reviewsEnabled(env) && ['moderation/jobs', 'moderation/reviews'].includes(route)) return handleReviewAdmin(request, db, route);
  if (route === 'moderation/reports' && request.method === 'GET') {
    const {results} = await db.prepare(`SELECT r.id, r.reason, r.detail, r.created_at,
      json_extract(c.profile, '$.company') AS company
      FROM contractor_reports r JOIN contractors c ON r.contractor_id = c.id
      WHERE r.resolved_at IS NULL ORDER BY r.created_at, r.id LIMIT 50`).all();
    return json(results);
  }
  if (route === 'moderation/resolve' && request.method === 'POST') {
    const input = await readBody(request, 1000);
    if (!validId(input?.id) || !['dismiss', 'suspend', 'revoke'].includes(input.action)) return fail('処理内容を確認してください。', 400);
    const time = now();
    const operations = [];
    if (input.action !== 'dismiss') {
      operations.push(db.prepare(`INSERT INTO contractor_restrictions (contractor_id, state, updated_at)
        SELECT contractor_id, ?, ? FROM contractor_reports WHERE id = ? AND resolved_at IS NULL
        ON CONFLICT(contractor_id) DO UPDATE SET state = excluded.state, updated_at = excluded.updated_at
        WHERE contractor_restrictions.state <> 'revoked'`).bind(input.action === 'revoke' ? 'revoked' : 'suspended', time, input.id));
    }
    if (input.action === 'revoke') operations.push(db.prepare(`DELETE FROM contractor_sessions WHERE contractor_id IN
      (SELECT contractor_id FROM contractor_reports WHERE id = ? AND resolved_at IS NULL)`).bind(input.id));
    operations.push(db.prepare('UPDATE contractor_reports SET resolved_at = ? WHERE id = ? AND resolved_at IS NULL').bind(time, input.id));
    const results = await db.batch(operations);
    return results.at(-1).meta.changes ? json({ok: true}) : fail('この通報は処理済みか、存在しません。', 409);
  }
  return fail('ページが見つかりません。', 404);
}
