import {readBody} from './consultation-worker.js';

const origin = 'https://uekinavi.com';
const day = 86400;
const publicPages = new Set(['/', '/index', '/customer-journal', '/find-contractors',
  '/contractors', '/consultation', '/documents', '/products', '/planting-layout']);
const publicDirectory = /^\/(plants|wood-waste|guides|gardeners|machine-repair|policies|pro)(\/|$)/;
const periods = [{label:'今日',days:0}, {label:'過去7日',days:6}, {label:'過去30日',days:29}];

function publicPath(path) {
  if (typeof path !== 'string' || path.length > 350 || !path.startsWith('/') ||
      /[?#\\\s\u0000-\u001f]/.test(path)) return null;
  const clean = path.replace(/\.html$/, '').replace(/\/$/, '') || '/';
  return publicPages.has(clean) || publicDirectory.test(clean) ? (clean === '/index' ? '/' : clean) : null;
}

export function addAnalytics(request, url, response) {
  if (request.method !== 'GET' || url.origin !== origin || !response.ok ||
      !response.headers.get('Content-Type')?.includes('text/html') || url.search || !publicPath(url.pathname)) return response;
  return new HTMLRewriter().on('head', {element(head) {
    head.append('<script defer src="/site-analytics.js"></script>', {html:true});
  }}).transform(response);
}

async function withAnalyticsTable(db, operation) {
  try { return await operation(); }
  catch (error) {
    if (!String(error).includes('no such table: site_page_views')) throw error;
    await db.batch([
      db.prepare(`CREATE TABLE IF NOT EXISTS site_page_views (
        viewed_at INTEGER NOT NULL, visitor TEXT NOT NULL, path TEXT NOT NULL, source TEXT NOT NULL)`),
      db.prepare('CREATE INDEX IF NOT EXISTS site_page_views_time ON site_page_views(viewed_at)')
    ]);
    return operation();
  }
}

function sourceLabel(host) {
  if (typeof host !== 'string' || !/^[a-z0-9.-]{1,100}$/.test(host)) return '直接・不明';
  if (/(^|\.)google\.(com|co\.jp|jp)$/.test(host)) return 'Google';
  if (/(^|\.)instagram\.com$/.test(host)) return 'Instagram';
  if (/(^|\.)tiktok\.com$/.test(host)) return 'TikTok';
  if (/(^|\.)yahoo\.co\.jp$/.test(host)) return 'Yahoo! JAPAN';
  if (/(^|\.)bing\.com$/.test(host)) return 'Bing';
  if (/(^|\.)facebook\.com$/.test(host)) return 'Facebook';
  return host === 'uekinavi.com' ? '直接・不明' : 'その他の外部サイト';
}

export async function recordPageView(request, env, url) {
  const empty = status => new Response(null,{status,headers:{'Cache-Control':'no-store'}});
  if (request.method !== 'POST' || url.origin !== origin || request.headers.get('Origin') !== origin ||
      !request.headers.get('Content-Type')?.startsWith('application/json') ||
      request.headers.get('Sec-Fetch-Site') === 'cross-site') return empty(403);
  const input = await readBody(request, 1024);
  const path = publicPath(input?.path);
  if (!path || !/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(input?.visitor || '')) return empty(400);
  const db = env.CONTRACTOR_DB;
  if (!db) return empty(503);
  try {
    await withAnalyticsTable(db, () => db.prepare(
      'INSERT INTO site_page_views(viewed_at,visitor,path,source) VALUES (?,?,?,?)'
    ).bind(Math.floor(Date.now()/1000),input.visitor,path,sourceLabel(input.source)).run());
    return empty(204);
  } catch { return empty(503); }
}

export async function analyticsReport(env, url) {
  const db = env.CONTRACTOR_DB;
  const now = Math.floor(Date.now()/1000);
  const live = db.prepare('SELECT count(DISTINCT visitor) AS active FROM site_page_views WHERE viewed_at >= ?').bind(now-300);
  if (url.searchParams.get('live') === '1') return withAnalyticsTable(db, () => live.first());
  const today = Math.floor((now+9*3600)/day)*day-9*3600;
  const selected = {today:0,'6daysAgo':6,'29daysAgo':29}[url.searchParams.get('period')];
  const start = today-(Number.isInteger(selected) ? selected : 6)*day;
  const queries = [
    live,
    ...periods.map(({days}) => db.prepare(
      'SELECT count(DISTINCT visitor) AS users, count(*) AS views FROM site_page_views WHERE viewed_at >= ?'
    ).bind(today-days*day)),
    db.prepare(`SELECT path AS label, count(*) AS count FROM site_page_views
      WHERE viewed_at >= ? GROUP BY path ORDER BY count DESC, path LIMIT 10`).bind(start),
    db.prepare(`SELECT source AS label, count(*) AS count FROM site_page_views
      WHERE viewed_at >= ? GROUP BY source ORDER BY count DESC, source LIMIT 10`).bind(start)
  ];
  const reports = await withAnalyticsTable(db, () => db.batch(queries));
  return {active:reports[0].results[0].active,
    totals:periods.map(({label},i) => ({label,...reports[i+1].results[0]})),
    pages:reports[4].results,sources:reports[5].results};
}

export async function prunePageViews(env, scheduledTime) {
  if (!env.CONTRACTOR_DB) return;
  try {
    await env.CONTRACTOR_DB.prepare(`DELETE FROM site_page_views WHERE rowid IN (
      SELECT rowid FROM site_page_views WHERE viewed_at < ? LIMIT 2000
    )`).bind(Math.floor(scheduledTime/1000)-30*day).run();
  } catch (error) {
    if (!String(error).includes('no such table: site_page_views')) throw error;
  }
}
