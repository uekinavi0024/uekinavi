import {adminSession} from './admin-auth-worker.js';
import {authorized, readBody} from './consultation-worker.js';
import {productCategories, productAudiences, starterProducts} from './products-data.js';

const json = (data, status = 200) => Response.json(data, {
  status, headers: {'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff'}
});
const fail = (error, status) => json({error}, status);
const affiliateReady = env => env.AFFILIATE_APPROVED === '1';
const fields = {name: 140, maker: 100, model: 120, features: 1000, recommendation: 1000};
const urlFields = {
  photo: null, photoRights: null, source: null,
  amazon: ['www.amazon.co.jp', 'amazon.co.jp', 'amzn.to'],
  rakuten: ['item.rakuten.co.jp', 'hb.afl.rakuten.co.jp', 'a.r10.to']
};
const validId = value => typeof value === 'string' && /^[a-f0-9-]{36}$/.test(value);

function validate(input) {
  if (!input || !productCategories.includes(input.category) || !productAudiences.includes(input.audience)) return null;
  const product = {category: input.category, audience: input.audience, published: input.published === true};
  for (const [key, max] of Object.entries(fields)) {
    const value = input[key];
    if (typeof value !== 'string' || !value.trim() || value.length > max) return null;
    product[key] = value.trim();
  }
  for (const [key, hosts] of Object.entries(urlFields)) {
    const value = input[key];
    if (!value) continue;
    if (typeof value !== 'string' || value.length > 2048) return null;
    try {
      const url = new URL(value);
      if (url.protocol !== 'https:' || url.username || url.password || (hosts && !hosts.includes(url.hostname))) return null;
      product[key] = url.href;
    } catch { return null; }
  }
  if ((product.photo && !product.photoRights) || (product.published && !product.source)) return null;
  return product;
}

function productFromRow(row, showAffiliate, admin) {
  const data = JSON.parse(row.data);
  if (!admin) {
    delete data.photoRights;
    if (!showAffiliate) {
      delete data.amazon;
      delete data.rakuten;
    }
  }
  return {id: row.id, ...data};
}

export async function handleProducts(request, env, url) {
  const db = env.CONTRACTOR_DB;
  const path = url.pathname.slice('/api/products/'.length);
  const enabled = Boolean(db && env.PRODUCTS_ENABLED === '1');
  const admin = path === 'admin';
  const starter = starterProducts.find(item => item.id === path);
  if (path === 'status' && request.method === 'GET') return json({enabled: true, affiliateReady: enabled && affiliateReady(env)});
  if (!enabled && request.method === 'GET' && path === 'list') {
    const category = url.searchParams.get('category');
    if (category && !productCategories.includes(category)) return fail('カテゴリーを確認してください。', 400);
    return json(starterProducts.filter(item => !category || item.category === category));
  }
  if (!enabled) return starter && request.method === 'GET' ? json(starter) : fail('商品管理は準備中です。', 503);
  if (admin && !await adminSession(request, env) && !(env.MODERATOR_SECRET?.length >= 43 && await authorized(request, env.MODERATOR_SECRET))) {
    return fail('管理者の認証が必要です。', 401);
  }
  if (request.method === 'GET' && (path === 'list' || admin)) {
    const category = url.searchParams.get('category') || '';
    if (category && !productCategories.includes(category)) return fail('カテゴリーを確認してください。', 400);
    const {results} = await db.prepare(`SELECT id, data FROM garden_products WHERE archived_at IS NULL
      ${admin ? '' : "AND json_extract(data, '$.published') = 1"}
      AND (? = '' OR json_extract(data, '$.category') = ?) ORDER BY updated_at DESC, id LIMIT 200`)
      .bind(category, category).all();
    const entries = results.map(row => productFromRow(row, affiliateReady(env), admin));
    const defaults = await db.prepare(`SELECT id FROM garden_products WHERE id IN (${starterProducts.map(() => '?').join(',')})`)
      .bind(...starterProducts.map(item => item.id)).all();
    const stored = new Set(defaults.results.map(row => row.id));
    return json(entries.concat(starterProducts.filter(item => !stored.has(item.id) && (!category || category === item.category))));
  }
  if (request.method === 'GET' && validId(path)) {
    const row = await db.prepare('SELECT id, data, archived_at FROM garden_products WHERE id = ?').bind(path).first();
    if (!row && starter) return json(starter);
    if (!row || row.archived_at !== null || !JSON.parse(row.data).published) return fail('商品が見つかりません。', 404);
    return json(productFromRow(row, affiliateReady(env), false));
  }
  if (request.method !== 'POST' || !admin) return fail('ページが見つかりません。', 404);
  if (request.headers.get('Origin') !== url.origin || !request.headers.get('Content-Type')?.startsWith('application/json')) {
    return fail('送信元を確認できません。', 403);
  }
  const input = await readBody(request, 32_000);
  if (!input || (input.id && !validId(input.id))) return fail('入力内容を確認してください。', 400);
  const now = Math.floor(Date.now() / 1000);
  const original = starterProducts.find(item => item.id === input.id);
  if (input.archive === true && validId(input.id)) {
    const result = original
      ? await db.prepare(`INSERT INTO garden_products (id, data, updated_at, archived_at) VALUES (?, ?, ?, ?)
          ON CONFLICT(id) DO UPDATE SET archived_at = excluded.archived_at WHERE garden_products.archived_at IS NULL`)
        .bind(input.id, JSON.stringify(original), now, now).run()
      : await db.prepare('UPDATE garden_products SET archived_at = ? WHERE id = ? AND archived_at IS NULL')
        .bind(now, input.id).run();
    return result.meta.changes ? json({ok: true}) : fail('商品が見つかりません。', 404);
  }
  const product = validate(input);
  if (!product) return fail('商品情報と出典を確認してください。', 400);
  const id = input.id || crypto.randomUUID();
  if (original) {
    const result = await db.prepare(`INSERT INTO garden_products (id, data, updated_at) VALUES (?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at WHERE garden_products.archived_at IS NULL`)
      .bind(id, JSON.stringify(product), now).run();
    if (!result.meta.changes) return fail('商品が見つかりません。', 404);
  } else if (input.id) {
    const result = await db.prepare('UPDATE garden_products SET data = ?, updated_at = ? WHERE id = ? AND archived_at IS NULL')
      .bind(JSON.stringify(product), now, id).run();
    if (!result.meta.changes) return fail('商品が見つかりません。', 404);
  } else {
    await db.prepare('INSERT INTO garden_products (id, data, updated_at) VALUES (?, ?, ?)')
      .bind(id, JSON.stringify(product), now).run();
  }
  return json({id}, input.id ? 200 : 201);
}
