import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import worker from '../worker.js';

const sqlite = new DatabaseSync(':memory:');
for (const file of ['0002_contractors.sql','0008_admin_login.sql','0010_customer_journal.sql']) {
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
const work = {date:'2026-01-01',nextDate:'2026-01-08',notifyDate:'2026-01-05',name:'テスト顧客',
  revenue:100000,expenses:[{name:'処分場代',amount:35000}],status:'完了',photos:[{jpeg:photo}]};
const saved = await call(route,{method:'PUT',input:work});
assert.equal(saved.status,200);
const {revision} = await saved.json();
assert.equal((await (await call('work')).json())[0].expenses[0].amount,35000);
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
