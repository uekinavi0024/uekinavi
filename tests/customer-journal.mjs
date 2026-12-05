import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import worker from '../worker.js';

const sqlite = new DatabaseSync(':memory:');
for (const file of ['0002_contractors.sql','0008_admin_login.sql','0010_customer_journal.sql','0011_journal_accounts.sql']) {
  sqlite.exec(readFileSync(new URL('../migrations/' + file, import.meta.url), 'utf8'));
}
const db = {
  prepare(sql) {
    const statement = sqlite.prepare(sql);
    const bind = (...params) => ({
      first: async () => statement.get(...params),
      run: async () => ({meta:statement.run(...params)}),
      all: async () => statement.columns().length ? {results:statement.all(...params)} : {meta:statement.run(...params)}
    });
    return {...bind(),bind};
  },
  async batch(statements) {
    sqlite.exec('BEGIN');
    try {
      const results = await Promise.all(statements.map(statement=>statement.all()));
      sqlite.exec('COMMIT');
      return results;
    } catch (error) { sqlite.exec('ROLLBACK'); throw error; }
  }
};

async function account(char,email) {
  const owner = crypto.randomUUID();
  const token = char.repeat(64);
  const hash = Buffer.from(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token))).toString('hex');
  sqlite.prepare(`INSERT INTO contractors (id,email,password_salt,password_hash,verification,profile,updated_at)
    VALUES (?,?,?,?,'verified','{}',1)`).run(owner,email,'salt','hash');
  sqlite.prepare('INSERT INTO contractor_sessions VALUES (?,?,?)').run(hash,owner,Math.floor(Date.now()/1000)+3600);
  return '__Host-uekinavi_pro='+token;
}
const owner = await account('a','owner@example.com');
const other = await account('b','other@example.com');
const mails = [];
globalThis.fetch = async (_url, options) => {
  mails.push(JSON.parse(options.body));
  return new Response('{}');
};
const env = {CONTRACTOR_DB:db,CONTRACTOR_ENABLED:'1',JOURNAL_ENABLED:'1',CONSULTATION_MAIL_KEY:'test',CONSULTATION_FROM:'mail@example.com'};
const origin = 'https://uekinavi.com';
const call = (path,{method='GET',cookie=owner,input,source=origin}={}) => worker.fetch(new Request(origin+'/api/journal/'+path,{
  method,headers:{Cookie:cookie,Origin:source},body:input && JSON.stringify(input)
}),env,{});
const id = crypto.randomUUID();
const route = 'work/'+id;
assert.equal((await call('work',{cookie:''})).status,401);
assert.equal((await call(route,{method:'PUT',source:'https://other.test',input:{}})).status,403);
const photo = '/9j/AA==';
const work = {revenueTax:'included',date:'2026-01-01',nextDate:'2026-01-08',notifyDate:'2026-01-05',name:'テスト顧客',
  revenue:100000,expenses:[{name:'処分場代',amount:35000,tax:'10'}],status:'完了',photos:[{jpeg:photo}]};
const saved = await call(route,{method:'PUT',input:work});
assert.equal(saved.status,200);
const {revision} = await saved.json();
assert.equal((await (await call('work')).json())[0].expenses[0].amount,35000);
assert.equal((await (await call("work")).json())[0].expenses[0].tax,"10");
assert.equal((await (await call("work")).json())[0].revenueTax,"included");
assert.deepEqual(await (await call('work',{cookie:other})).json(),[]);
assert.equal((await call(route,{cookie:other})).status,404);
assert.equal((await call('photo/'+id+'/0',{cookie:other})).status,404);
assert.equal((await call('photo/'+id+'/0',{cookie:''})).status,401);
const ownPhoto = await call('photo/'+id+'/0');
assert.equal(ownPhoto.headers.get('content-type'),'image/jpeg');
assert.equal(ownPhoto.headers.get('cache-control'),'private, no-store');
assert.equal(Buffer.from(await ownPhoto.arrayBuffer()).toString('base64'),photo);
assert.equal((await call(route,{method:'PUT',input:{...work,photos:[]}})).status,409);
assert.equal((await call(route,{method:'PUT',input:{...work,revision,photos:[{slot:0}]}})).status,200);
assert.equal((await call(route,{method:'DELETE',cookie:other})).status,200);
assert.equal((await call('photo/'+id+'/0')).status,200);
const pending = [];
const runScheduled = () => worker.scheduled({scheduledTime:Date.UTC(2026,11,5,0)},env,{waitUntil:job=>pending.push(job)});
await runScheduled();
await Promise.all(pending.splice(0));
await runScheduled();
await Promise.all(pending.splice(0));
assert.equal(mails.length,1);
assert.deepEqual(mails[0].to,['owner@example.com']);
assert.ok(!mails[0].text.includes(work.name));
assert.match((await (await call('notices')).json())[0].message,/テスト顧客/);
assert.deepEqual(await (await call('notices',{cookie:other})).json(),[]);
assert.equal((await call(route,{method:'DELETE'})).status,200);
assert.equal((await call('photo/'+id+'/0')).status,404);
assert.equal(sqlite.prepare('SELECT COUNT(*) AS count FROM journal_photos').get().count,0);
console.log('customer journal access, storage, concurrent updates and notifications passed');
const adminToken = 'c'.repeat(64);
const adminHash = Buffer.from(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(adminToken))).toString('hex');
const admin = '__Host-uekinavi_admin='+adminToken;
sqlite.prepare('INSERT INTO admin_login_sessions VALUES (?,?)').run(adminHash,Math.floor(Date.now()/1000)+3600);
assert.equal((await call('owner-preview',{cookie:''})).status,401);
assert.equal((await call('owner-preview',{cookie:owner})).status,401);
assert.equal((await call('owner-preview',{cookie:admin,method:'PUT'})).status,405);
assert.equal((await call('work',{cookie:admin})).status,401);
const preview = await call('owner-preview',{cookie:admin});
assert.match(preview.headers.get('cache-control'),/no-store/);
assert.equal((await preview.json()).work[0].revenue,100000);
console.log('owner preview authentication and demo isolation passed');

Object.assign(env,{JOURNAL_ACCOUNTS_ENABLED:'1',CONSULTATION_SECRET:'s'.repeat(48),CONTRACTOR_PRIVACY_URL:'/contractor-privacy.html'});
const password = 'test password 123!';
const email = 'independent@example.com';
const auth = (path,input,cookie='',source=origin) => call('auth/'+path,{input,cookie,method:input ? 'POST' : 'GET',source});
const consent = {email,purpose:'register',consent:true};
const rawCookie = (response,name) => response.headers.getSetCookie().find(value => value.startsWith(name+'=')).split(';')[0];
assert.equal((await auth('send',consent,'','https://example.net')).status,403);
assert.equal((await auth('send',{...consent,consent:false})).status,400);
const codeCookie = rawCookie(await auth('send',consent),'__Host-uekinavi_journal_code');
const registrationCode = mails.at(-1).text.match(/確認コード (\d{6})/)[1];
assert.equal((await auth('verify',{...consent,code:registrationCode,password})).status,400);
const signed = await auth('verify',{...consent,code:registrationCode,password},codeCookie);
assert.equal(signed.status,200);
const mailAccount = rawCookie(signed,'__Host-uekinavi_journal');
assert.equal((await auth('verify',{...consent,code:registrationCode,password},codeCookie)).status,401);
const existingWork = crypto.randomUUID();
const routeFor = 'work/'+existingWork+'?account=mail';
assert.equal((await call(routeFor,{method:'PUT',cookie:mailAccount,input:{...work,photos:[{jpeg:photo}]}})).status,200);
const records = await (await call('work?account=mail',{cookie:mailAccount})).json();
assert.deepEqual(records.map(item => item.id),[existingWork]);
assert.equal((await call('work?account=mail',{cookie:owner})).status,401);
assert.equal((await call('photo/'+existingWork+'/0',{cookie:owner})).status,404);
assert.equal((await call('photo/'+existingWork+'/0?account=mail',{cookie:mailAccount})).status,200);
assert.deepEqual((await (await call('work',{cookie:owner})).json()).map(item => item.id),[]);
assert.equal((await auth('logout',{},mailAccount)).status,200);
assert.equal((await call(routeFor,{cookie:mailAccount})).status,401);
const secondDevice = rawCookie(await auth('login',{email,password}),'__Host-uekinavi_journal');
assert.equal((await call(routeFor,{cookie:secondDevice})).status,200);
const reset = {email,purpose:'reset'};
const resetCookie = rawCookie(await auth('send',reset),'__Host-uekinavi_journal_code');
const resetCode = mails.at(-1).text.match(/確認コード (\d{6})/)[1];
const newPassword = 'test password 456!';
const recovered = rawCookie(await auth('verify',{...reset,code:resetCode,password:newPassword},resetCookie),'__Host-uekinavi_journal');
assert.equal((await auth('login',{email,password})).status,401);
assert.equal((await call(routeFor,{cookie:secondDevice})).status,401);
const profile = {email,password:newPassword,company:'見本造園',contact:'見本',prefecture:'徳島県',municipality:'徳島市',
  address:'見本の所在地',phone:'0880000000',areas:['徳島市'],services:['剪定'],acceptPrivacy:true,listed:true};
const contractorCall = (path,input,cookie='') => worker.fetch(new Request(origin+'/api/contractors/'+path,{
  method:input ? 'POST' : 'GET',body:input && JSON.stringify(input),headers:{Origin:origin,Cookie:cookie}
}),env,{});
assert.equal((await contractorCall('login',{email,password:newPassword})).status,401);
const ownerId = sqlite.prepare('SELECT id FROM contractors WHERE email=?').get(email).id;
assert.equal((await worker.fetch(new Request(origin+'/pro/'+ownerId),env,{})).status,404);
const upgraded = await contractorCall('upgrade',profile,recovered);
assert.equal(upgraded.status,200,await upgraded.clone().text());
const newPro = rawCookie(upgraded,'__Host-uekinavi_pro');
assert.equal((await call('photo/'+existingWork+'/0',{cookie:newPro})).status,200);
assert.equal((await worker.fetch(new Request(origin+'/pro/'+ownerId),env,{})).status,404);
assert.equal((await auth('delete',{password:newPassword},recovered)).status,403);
const deleteEmail = 'delete-me@example.com';
const deletedDetails = {...consent,email:deleteEmail};
const deleteCodeCookie = rawCookie(await auth('send',deletedDetails),'__Host-uekinavi_journal_code');
const deleteCode = mails.at(-1).text.match(/確認コード (\d{6})/)[1];
const deletable = rawCookie(await auth('verify',{...deletedDetails,code:deleteCode,password},deleteCodeCookie),'__Host-uekinavi_journal');
const removedWork = crypto.randomUUID();
await call('work/'+removedWork+'?account=mail',{method:'PUT',cookie:deletable,input:{...work,photos:[{jpeg:photo}]}});
assert.equal((await auth('delete',{password},deletable)).status,200);
assert.equal((await call('work?account=mail',{cookie:deletable})).status,401);
assert.equal(sqlite.prepare('SELECT count(*) AS count FROM journal_photos WHERE work_id=?').get(removedWork).count,0);
console.log('verified mail signup, password reset, persistence, account isolation, upgrade and account deletion passed');
