const encoder = new TextEncoder();
const tokenEndpoint = 'https://oauth2.googleapis.com/token';
const periods = {'today':'今日', '6daysAgo':'過去7日', '29daysAgo':'過去30日'};
const publicPages = new Set(['/', '/index.html', '/customer-journal.html', '/find-contractors.html',
  '/contractors.html', '/consultation.html', '/documents.html', '/products.html', '/planting-layout.html']);
const publicDirectory = /^\/(plants|wood-waste|guides|gardeners|machine-repair|policies|pro)(\/|$)/;

export function addAnalytics(request, url, env, response) {
  if (env.GA4_COLLECTION_ENABLED !== '1' || request.method !== 'GET' ||
      url.hostname !== 'uekinavi.com' || !response.ok || !response.headers.get('Content-Type')?.includes('text/html') ||
      url.search || (!publicPages.has(url.pathname) && !publicPages.has(url.pathname + '.html') && !publicDirectory.test(url.pathname))) return response;
  return new HTMLRewriter().on('head', {element(head) {
    head.append('<script defer src="/site-analytics.js"></script>', {html:true});
  }}).transform(response);
}

function base64url(bytes) {
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

async function accessToken(env) {
  const credentials = JSON.parse(env.GA4_SERVICE_ACCOUNT_JSON);
  const pem = credentials.private_key.replace(/-----[^-]+-----|\s/g, '');
  const key = await crypto.subtle.importKey('pkcs8', Uint8Array.from(atob(pem), char => char.charCodeAt(0)),
    {name:'RSASSA-PKCS1-v1_5', hash:'SHA-256'}, false, ['sign']);
  const iat = Math.floor(Date.now()/1000);
  const encode = object => base64url(encoder.encode(JSON.stringify(object)));
  const assertion = encode({alg:'RS256',typ:'JWT'}) + '.' + encode({
    iss:credentials.client_email, scope:'https://www.googleapis.com/auth/analytics.readonly', aud:tokenEndpoint, iat, exp:iat+300
  });
  const signature = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, encoder.encode(assertion));
  const response = await fetch(tokenEndpoint, {method:'POST', body:new URLSearchParams({
    grant_type:'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion:assertion+'.'+base64url(new Uint8Array(signature))
  }), signal:AbortSignal.timeout(8000)});
  if (!response.ok) throw new Error('Google OAuth');
  const {access_token} = await response.json();
  if (!access_token) throw new Error('Google OAuth token');
  return access_token;
}

function report(startDate, names, dimension) {
  const request = {
    dateRanges:[{startDate,endDate:'today'}], metrics:names.map(name => ({name})),
    dimensionFilter:{filter:{fieldName:'hostName',stringFilter:{matchType:'EXACT',value:'uekinavi.com'}}}
  };
  if (dimension) Object.assign(request, {dimensions:[{name:dimension}], limit:10,
    orderBys:[{metric:{metricName:names[0]},desc:true}]});
  return request;
}

export async function analyticsReport(env, url) {
  if (!/^\d+$/.test(env.GA4_PROPERTY_ID || '') || !env.GA4_SERVICE_ACCOUNT_JSON) {
    return {configured:false};
  }
  const period = url.searchParams.get('period');
  const selected = Object.hasOwn(periods, period) ? period : '6daysAgo';
  const token = await accessToken(env);
  const response = await fetch('https://analyticsdata.googleapis.com/v1beta/properties/'+env.GA4_PROPERTY_ID+':batchRunReports', {
    method:'POST', headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
    body:JSON.stringify({requests:[
      ...Object.keys(periods).map(start => report(start,['activeUsers','screenPageViews'])),
      report(selected,['screenPageViews'],'pagePath'), report(selected,['sessions'],'sessionSourceMedium')
    ]}), signal:AbortSignal.timeout(8000)
  });
  if (!response.ok) throw new Error('Google Analytics report');
  const {reports} = await response.json();
  if (reports?.length !== 5) throw new Error('Incomplete Analytics report');
  const number = item => Number(item?.value) || 0;
  const details = index => (reports[index].rows || []).map(row => ({
    label:row.dimensionValues[0].value, count:number(row.metricValues[0])
  }));
  return {configured:true, timeZone:reports[0].metadata?.timeZone,
    thresholded:reports.some(item => item.metadata?.subjectToThresholding),
    totals:Object.values(periods).map((label,index) => {
      const values = reports[index].rows?.[0]?.metricValues;
      return {label,users:number(values?.[0]),views:number(values?.[1])};
    }), pages:details(3), sources:details(4)};
}
