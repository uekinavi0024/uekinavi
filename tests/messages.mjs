import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import worker from '../worker.js';

const sqlite = new DatabaseSync(':memory:');
for (const file of ['0002_contractors.sql','0009_messages.sql']) {
  sqlite.exec(readFileSync(new URL('../migrations/' + file, import.meta.url), 'utf8'));
}
const db = {
  prepare(sql) {
    const statement = sqlite.prepare(sql);
    const bind = (...params) => ({
      first: async () => statement.get(...params),
      run: async () => ({meta:statement.run(...params)}),
      all: async () => {
        if (sql.startsWith('INSERT INTO message_tokens') && sql.includes('RETURNING')) {
          statement.all(...params);
          return {results:[]};
        }
        return statement.columns().length ? {results:statement.all(...params)} : {meta:statement.run(...params)};
      }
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
const id = crypto.randomUUID();
const proToken = 'a'.repeat(64);
const hash = Buffer.from(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(proToken))).toString('hex');
sqlite.prepare('INSERT INTO contractors (id,email,password_salt,password_hash,verification,profile,updated_at) VALUES (?,?,?,?,?,?,?)')
  .run(id,'pro@example.com','salt','hash','verified',JSON.stringify({company:'造園テスト',listed:true}),1);
sqlite.prepare('INSERT INTO contractor_sessions VALUES (?,?,?)').run(hash,id,Math.floor(Date.now()/1000)+3600);
const mails = [];
globalThis.fetch = async (_url, options) => {
  mails.push(JSON.parse(options.body));
  return new Response('{}');
};
const env = {CONTRACTOR_DB:db, CONTRACTOR_ENABLED:'1', MESSAGES_ENABLED:'1', CONSULTATION_MAIL_KEY:'test',CONSULTATION_FROM:'mail@example.com'};
const pending = [];
const origin = 'https://uekinavi.com';
const call = (route, input, cookie, source=origin) => worker.fetch(new Request(origin+'/api/messages/'+route,
  {headers:{...(input && {'Content-Type':'application/json',Origin:source}), ...(cookie && {Cookie:cookie})},
    method:input ? 'POST':'GET', body:input && JSON.stringify(input)}),env,{waitUntil: task=>pending.push(task)});
const pro = '__Host-uekinavi_pro=' + proToken;
assert.equal((await call('threads')).status,401);
assert.equal((await call('start',{email:'guest@example.com',consent:true,contractor:id},null,'https://elsewhere.test')).status,403);
async function verify(email) {
  assert.equal((await call('start',{email,consent:true,contractor:id})).status,200);
  const token = mails.at(-1).text.match(/#verify=([a-f0-9]{64})/)[1];
  const response = await call('verify',{token});
  assert.equal(response.status,200);
  assert.equal((await call('verify',{token})).status,401);
  return response.headers.get('set-cookie').split(';')[0];
}
const guest = await verify('guest@example.com');
const other = await verify('other@example.com');
const thread = await (await call('threads',{contractor:id,nickname:'テスト利用者'},guest)).json();
const path = 'threads/' + thread.id;
const photo = '/9j/AA==';
const message = {id:crypto.randomUUID(),body:'庭の写真です',photo};
assert.equal((await call(path,message,guest)).status,201);
await Promise.all(pending.splice(0));
assert.equal((await call(path,message,guest)).status,201);
await Promise.all(pending.splice(0));
assert.equal(mails.filter(mail=>mail.subject.includes('新着')).length,1);
assert.equal(mails.at(-1).to[0],'pro@example.com');
assert.ok(!mails.at(-1).text.includes(message.body));
assert.equal((await call(path,undefined,other)).status,404);
assert.equal((await call(path+'/image/'+message.id,undefined,other)).status,404);
assert.equal((await call(path+'/image/'+message.id+'?role=pro',undefined,pro)).headers.get('content-type'),'image/jpeg');
const inbox = await (await call('threads?role=pro',undefined,pro)).json();
assert.equal(inbox.threads[0].unread,1);
assert.ok(!JSON.stringify(inbox).includes('guest@example.com'));
const history = await (await call(path+'?role=pro',undefined,pro)).json();
assert.equal(history.messages.length,1);
assert.equal((await call(path+'/read?role=pro',{through:history.messages[0].rowid},pro)).status,200);
assert.equal((await call(path+'?role=pro',{id:crypto.randomUUID(),body:'確認しました'},pro)).status,201);
await Promise.all(pending.splice(0));
assert.equal(mails.at(-1).to[0],'guest@example.com');
assert.equal((await call(path+'/report',{},guest)).status,200);
assert.equal((await call(path+'?role=pro',{id:crypto.randomUUID(),body:'停止後'},pro)).status,409);
console.log('Message authentication, single-use link, participant access, photos, unread, replies, notification deduplication, and reporting passed.');
