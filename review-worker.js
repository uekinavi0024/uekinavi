import {readBody} from './consultation-worker.js';

const now = () => Math.floor(Date.now() / 1000);
const headers = {'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff'};
const json = (data, status = 200) => Response.json(data, {status, headers});
const error = (message, status) => json({error: message}, status);
const clean = (value, max) => typeof value === 'string' && value.length <= max ? value.trim() : '';
const hex = bytes => Array.from(new Uint8Array(bytes), byte => byte.toString(16).padStart(2, '0')).join('');
const hash = async token => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token)));
const listed = "verification = 'verified' AND json_extract(profile, '$.listed') = 1 AND id NOT IN (SELECT contractor_id FROM contractor_restrictions)";
export const reviewsEnabled = env => env.REVIEWS_ENABLED === '1';

export async function handleReviews(request, env, route, limited) {
  if (!reviewsEnabled(env)) return error('口コミ機能は準備中です。', 404);
  const db = env.CONTRACTOR_DB;
  const url = new URL(request.url);
  const method = request.method;
  if (method === 'POST' && (request.headers.get('Origin') !== url.origin ||
      !request.headers.get('Content-Type')?.startsWith('application/json'))) return error('送信元を確認できません。', 403);

  if (route === 'reviews' && method === 'GET') {
    const id = url.searchParams.get('id');
    const {results} = await db.prepare(`SELECT rating, review, published_at
      FROM contractor_jobs WHERE contractor_id IN (SELECT id FROM contractors WHERE id = ? AND ${listed})
      AND published_at > 0 ORDER BY published_at DESC, id LIMIT 50`).bind(id).all();
    return json(results);
  }
  if (route === 'reviews' && method === 'POST') {
    if (await limited(db, request, 'review', now())) return error('時間をおいて再度お試しください。', 429);
    const input = await readBody(request, 6000);
    const review = clean(input?.review, 1000);
    if (typeof input?.token !== 'string' || !/^[a-f0-9]{64}$/.test(input.token) ||
        !Number.isInteger(input.rating) || input.rating < 1 || input.rating > 5 || !review) {
      return error('星の評価と口コミを入力してください。', 400);
    }
    const time = now();
    const row = await db.prepare(`UPDATE contractor_jobs SET rating = ?, review = ?, reviewed_at = ?
      WHERE token_hash = ? AND expires_at >= ? AND reviewed_at IS NULL
      AND contractor_id IN (SELECT id FROM contractors WHERE ${listed})
      RETURNING id`).bind(input.rating, review, time, await hash(input.token), time).first();
    return row ? json({ok:true}, 201) : error('使用済み・期限切れ、または無効な口コミリンクです。', 404);
  }
  return error('ページが見つかりません。', 404);
}

export async function handleReviewAdmin(request, db, route) {
  const url = new URL(request.url);
  if (route === 'moderation/jobs' && request.method === 'GET') {
    const q = clean(url.searchParams.get('q'), 120);
    const contractors = await db.prepare(`SELECT id, json_extract(profile, '$.company') AS company
      FROM contractors WHERE ${listed}
      AND instr(json_extract(profile, '$.company'), ?) > 0 ORDER BY company, id LIMIT 50`).bind(q).all();
    const pending = await db.prepare(`SELECT j.id, j.rating, j.review, json_extract(c.profile, '$.company') AS company
      FROM contractor_jobs j JOIN contractors c ON c.id = j.contractor_id
      WHERE j.reviewed_at IS NOT NULL AND j.published_at IS NULL ORDER BY j.reviewed_at, j.id LIMIT 50`).all();
    return json({contractors:contractors.results, pending:pending.results});
  }
  if (route === 'moderation/jobs' && request.method === 'POST') {
    const input = await readBody(request, 2500);
    const reference = clean(input?.reference, 120);
    if (typeof input?.id !== 'string' || !reference) return error('業者と案件番号を入力してください。', 400);
    const token = hex(crypto.getRandomValues(new Uint8Array(32)));
    const time = now();
    const row = await db.prepare(`INSERT INTO contractor_jobs (id, contractor_id, reference, token_hash, completed_at, expires_at)
      SELECT ?, id, ?, ?, ?, ? FROM contractors WHERE id = ? AND ${listed}
      ON CONFLICT(contractor_id, reference) DO NOTHING RETURNING id`)
      .bind(crypto.randomUUID(), reference, await hash(token), time, time + 30 * 86400, input.id).first();
    return row ? json({link: url.origin + '/contractor-review.html#' + token}, 201)
      : error('掲載中の業者を選ぶか、案件番号が重複していないか確認してください。', 409);
  }
  if (route === 'moderation/reviews' && request.method === 'POST') {
    const input = await readBody(request, 1500);
    if (typeof input?.id !== 'string' || !['publish', 'reject'].includes(input.action)) return error('処理内容を確認してください。', 400);
    const row = await db.prepare(`UPDATE contractor_jobs SET published_at = ?
      WHERE id = ? AND reviewed_at IS NOT NULL AND published_at IS NULL RETURNING id`)
      .bind(input.action === 'publish' ? now() : 0, input.id).first();
    return row ? json({ok:true}) : error('処理済み、または口コミが見つかりません。', 409);
  }
  return error('ページが見つかりません。', 404);
}
