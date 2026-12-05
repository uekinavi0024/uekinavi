import assert from 'node:assert/strict';
import {generateKeyPairSync} from 'node:crypto';
import worker from '../worker.js';
import {addAnalytics, analyticsReport} from '../analytics-worker.js';

const origin = 'https://uekinavi.com';
const html = () => new Response('<head></head>', {headers:{'Content-Type':'text/html'}});
const disabled = html();
assert.equal(addAnalytics(new Request(origin), new URL(origin), {}, disabled), disabled);
const enabled = {GA4_COLLECTION_ENABLED:'1'};
for (const path of ['/operator-admin.html','/api/journal/entries','/customer-journal.html?token=example']) {
  const request = new Request(origin+path);
  const response = html();
  assert.equal(addAnalytics(request,new URL(request.url),enabled,response),response);
}
globalThis.HTMLRewriter = class {
  on(selector, handler) {
    assert.equal(selector,'head');
    handler.element({append(markup, options) {
      assert.match(markup,/\/site-analytics\.js/);
      assert.equal(options.html,true);
    }});
    return this;
  }
  transform(response) { return response; }
};
for (const path of ['/plants/example','/customer-journal.html']) {
  const request = new Request(origin+path);
  addAnalytics(request,new URL(request.url),enabled,html());
}
const url = new URL(origin+'/api/contractors/operator/analytics?period=29daysAgo');
const unauthorized = await worker.fetch(new Request(url),{CONTRACTOR_ENABLED:'1',CONTRACTOR_PRIVACY_URL:'/contractor-privacy.html',CONTRACTOR_DB:{}},{});
assert.equal(unauthorized.status,401);
assert.equal(unauthorized.headers.get('Cache-Control'),'no-store');
assert.deepEqual(await analyticsReport({},url),{configured:false});

const {privateKey} = generateKeyPairSync('rsa',{modulusLength:2048});
const credentials = JSON.stringify({client_email:'readonly@example.test',
  private_key:privateKey.export({type:'pkcs8',format:'pem'})});
let outbound = 0;
const originalFetch = globalThis.fetch;
globalThis.fetch = async (href, options) => {
  if (++outbound === 1) {
    assert.equal(href,'https://oauth2.googleapis.com/token');
    const jwt = options.body.get('assertion').split('.');
    assert.equal(jwt.length,3);
    const claims = JSON.parse(Buffer.from(jwt[1],'base64url'));
    assert.equal(claims.scope,'https://www.googleapis.com/auth/analytics.readonly');
    return Response.json({access_token:'test-token'});
  }
  assert.equal(href,'https://analyticsdata.googleapis.com/v1beta/properties/123:batchRunReports');
  assert.equal(options.headers.Authorization,'Bearer test-token');
  const {requests} = JSON.parse(options.body);
  assert.equal(requests.length,5);
  assert.deepEqual(requests.map(r => r.dateRanges[0].startDate),['today','6daysAgo','29daysAgo','29daysAgo','29daysAgo']);
  assert.ok(requests.every(r => r.dimensionFilter.filter.stringFilter.value === 'uekinavi.com'));
  return Response.json({reports:[
    {rows:[{metricValues:[{value:'12'},{value:'14'}]}],metadata:{timeZone:'Asia/Tokyo'}},
    {rows:[{metricValues:[{value:'32'},{value:'54'}]}]},
    {},
    {rows:[{dimensionValues:[{value:'/customer-journal.html'}],metricValues:[{value:'8'}]}]},
    {rows:[{dimensionValues:[{value:'google / organic'}],metricValues:[{value:'4'}]}]}
  ]});
};
try {
  const data = await analyticsReport({GA4_PROPERTY_ID:'123',GA4_SERVICE_ACCOUNT_JSON:credentials},url);
  assert.deepEqual(data.totals,[{label:'今日',users:12,views:14},{label:'過去7日',users:32,views:54},
    {label:'過去30日',users:0,views:0}]);
  assert.deepEqual(data.pages,[{label:'/customer-journal.html',count:8}]);
  assert.deepEqual(data.sources,[{label:'google / organic',count:4}]);
  assert.equal(data.timeZone,'Asia/Tokyo');
} finally {
  globalThis.fetch = originalFetch;
}
console.log('Analytics tag scope, admin authentication and GA4 report mapping passed.');
