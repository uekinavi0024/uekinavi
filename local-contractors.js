import {prefectures} from './contractor-prefectures.js';
import {escape, page} from './catalog-pages.js';

const section = ['地域別の造園業者', '/gardeners'];
const pathFor = (...parts) => '/gardeners/' + parts.map(encodeURIComponent).join('/');
const municipalityName = /^[\p{L}々ヶケ]{1,24}(?:市|区|町|村)$/u;

export async function contractorRegions(env) {
  if (env.CONTRACTOR_ENABLED !== '1' || !env.CONTRACTOR_DB) return new Map();
  const restrictions = env.MODERATION_ENABLED === '1'
    ? 'AND id NOT IN (SELECT contractor_id FROM contractor_restrictions)' : '';
  const {results} = await env.CONTRACTOR_DB.prepare(`SELECT id,
    json_extract(profile, '$.company') AS company,
    json_extract(profile, '$.prefecture') AS prefecture,
    json_extract(profile, '$.municipality') AS municipality,
    json_extract(profile, '$.areas') AS areas,
    json_extract(profile, '$.services') AS services
    FROM contractors WHERE verification = 'verified'
    AND json_extract(profile, '$.listed') = 1 ${restrictions}
    ORDER BY company, id`).all();
  const regions = new Map();
  for (const row of results) {
    const services = JSON.parse(row.services);
    for (const area of JSON.parse(row.areas)) {
      const explicit = prefectures.find(prefecture => area.startsWith(prefecture));
      const prefecture = explicit ?? row.prefecture;
      if (!prefectures.includes(prefecture)) continue;
      const local = (explicit ? area.slice(explicit.length) : area).trim();
      if (!regions.has(prefecture)) regions.set(prefecture, new Map());
      const groups = regions.get(prefecture);
      const shortPrefecture = prefecture === '北海道' ? prefecture : prefecture.slice(0, -1);
      const coversHomePrefecture = prefecture === row.prefecture &&
        (local === '全域' || (explicit === prefecture && !local) || local === shortPrefecture + '全域');
      const municipality = municipalityName.test(local) ? local : coversHomePrefecture ? row.municipality : '';
      for (const key of municipality && municipalityName.test(municipality) ? ['', municipality] : ['']) {
        if (!groups.has(key)) groups.set(key, new Map());
        groups.get(key).set(row.id, {id: row.id, company: row.company, services, municipality: row.municipality});
      }
    }
  }
  return regions;
}

export function contractorRegionPaths(regions) {
  return [section[1], ...[...regions].flatMap(([prefecture, groups]) =>
    [...groups.keys()].map(city => city ? pathFor(prefecture, city) : pathFor(prefecture)))];
}

export async function serveContractorRegion(request, env, url) {
  if (!['GET', 'HEAD'].includes(request.method)) return new Response(null, {status: 405, headers: {Allow: 'GET, HEAD'}});
  const segments = url.pathname.split('/').slice(2);
  let prefecture, city;
  try { [prefecture, city] = segments.map(decodeURIComponent); }
  catch { return new Response(null, {status: 404}); }
  if (segments.length > 2 || (segments.length && !prefectures.includes(prefecture)) ||
      (segments.length === 2 && !municipalityName.test(city))) return new Response(null, {status: 404});

  const regions = await contractorRegions(env);
  const groups = regions.get(prefecture);
  const contractors = groups?.get(city ?? '');
  const path = city ? pathFor(prefecture, city) : prefecture ? pathFor(prefecture) : section[1];
  if (url.pathname !== path) return Response.redirect(new URL(path, url), 308);

  const title = prefecture ? `${city ?? prefecture}の造園業者・植木屋を探す` : '都道府県別の造園業者・植木屋';
  const description = prefecture
    ? `${prefecture}${city ?? ''}で庭木の剪定・伐採・草刈りを相談できる造園業者と、費用の目安を確認できます。`
    : '全国47都道府県から、庭木の剪定・伐採・草刈りを相談できる造園業者を探せます。';
  const links = prefecture
    ? [...(groups?.keys() ?? [])].filter(Boolean).map(name => [name, pathFor(prefecture, name)])
    : prefectures.map(name => [name, pathFor(name)]);
  const linksMarkup = links.length ? '<ul>' + links.map(([name, href]) =>
    `<li><a href="${href}">${escape(name)}</a></li>`).join('') + '</ul>' : '';
  const listing = contractors?.size
    ? `<ul>${[...contractors.values()].map(({id, company, services, municipality}) =>
      `<li><a href="/pro/${encodeURIComponent(id)}">${escape(company)}</a>　${escape(services.join('、'))}${municipality ? `（所在地 ${escape(municipality)}）` : ''}</li>`).join('')}</ul>`
    : '<p>この地域の一覧に掲載中の造園業者はありません。条件を変えて検索するか、無料相談をご利用ください。</p>';
  const body = page(title, description, path, `<h1>${escape(title)}</h1>
    ${prefecture ? listing : ''}
    ${city ? `<p><a href="${pathFor(prefecture)}">${escape(prefecture)}の業者一覧</a></p>` : linksMarkup}
    <nav aria-label="業者探しと庭のお手入れ">
    <p><a href="/find-contractors">条件から造園業者を探す</a> · <a href="/consultation">お庭の無料相談</a></p>
    <p><a href="/guides/tree-pruning-prices">庭木の剪定料金の目安・見積もりの比較</a> · <a href="/guides">庭のお手入れガイド</a></p>
    </nav>`, null, section);
  const headers = {'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store'};
  if (prefecture && !contractors?.size) headers['X-Robots-Tag'] = 'noindex, follow';
  return new Response(request.method === 'HEAD' ? null : body, {headers});
}
