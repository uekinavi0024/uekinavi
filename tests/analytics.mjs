import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import worker from '../worker.js';
import {addAnalytics, analyticsReport, prunePageViews} from '../analytics-worker.js';

const origin = 'https://uekinavi.com';
const html = () => new Response('<head></head>',{headers:{'Content-Type':'text/html'}});
for (const path of ['/operator-admin.html','/api/journal/entries','/customer-journal?preview=owner']) {
  const request = new Request(origin+path);
  const response = html();
  assert.equal(addAnalytics(request,new URL(request.url),response),response);
}
let inserted = 0;
globalThis.HTMLRewriter = class {
  on(selector,handler) {
    assert.equal(selector,'head');
    handler.element({append(markup, options) {
      assert.match(markup,/\/site-analytics\.js/);
      assert.equal(options.html,true);
      inserted++;
    }});
    return this;
  }
  transform(response) { return response; }
};
for (const path of ['/plants/example','/customer-journal','/']) {
  const request = new Request(origin+path);
  addAnalytics(request,new URL(request.url),html());
}
assert.equal(inserted,3);

const sqlite = new DatabaseSync(':memory:');
const db = {
  prepare(sql) {
    const statement = params => ({
      bind: (...values) => statement(values),
      run: async () => sqlite.prepare(sql).run(...params),
      first: async () => sqlite.prepare(sql).get(...params),
      batchItem: () => sql.startsWith('CREATE')
        ? sqlite.prepare(sql).run(...params)
        : {results:sqlite.prepare(sql).all(...params)}
    });
    return statement([]);
  },
  batch: async queries => queries.map(query => query.batchItem())
};
const env = {CONTRACTOR_ENABLED:'1',CONTRACTOR_PRIVACY_URL:'/contractor-privacy.html',CONTRACTOR_DB:db};
const url = new URL(origin+'/api/contractors/operator/analytics?period=29daysAgo');
const unauthorized = await worker.fetch(new Request(url),env,{});
assert.equal(unauthorized.status,401);
assert.equal(unauthorized.headers.get('Cache-Control'),'no-store');
const visitor = '11111111-1111-4111-8111-111111111111';
async function view(path, source, from=origin) {
  return worker.fetch(new Request(origin+'/api/site-page-view',{method:'POST',
    headers:{'Origin':from,'Content-Type':'application/json'},
    body:JSON.stringify({visitor,path,source})}),env,{});
}
assert.equal((await view('/customer-journal','l.instagram.com','https://external.example')).status,403);
assert.equal((await view('/customer-journal?preview=owner','l.instagram.com')).status,400);
assert.equal((await view('/customer-journal','l.instagram.com')).status,204);
assert.equal((await view('/customer-journal.html','l.instagram.com')).status,204);
sqlite.prepare('INSERT INTO site_page_views VALUES (?,?,?,?)').run(Math.floor(Date.now()/1000)-360,
  '22222222-2222-4222-8222-222222222222','/','Google');
const data = await analyticsReport(env,url);
assert.equal(data.active,1);
assert.deepEqual(data.totals[2],{label:'過去30日',users:2,views:3});
assert.equal(data.pages[0].label,'/customer-journal');
assert.equal(data.pages[0].count,2);
assert.equal(data.sources[0].label,'Instagram');
assert.equal((await analyticsReport(env,new URL(url.pathname+'?live=1',origin))).active,1);
await prunePageViews(env,Date.now()+31*86400000);
assert.equal(sqlite.prepare('SELECT count(*) AS count FROM site_page_views').get().count,0);
console.log('Local analytics scope, recording, administrator access, live visitors and pruning passed.');
