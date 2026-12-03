import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import worker from '../worker.js';

const sqlite = new DatabaseSync(':memory:');
sqlite.exec(readFileSync(new URL('../migrations/0001_consultations.sql', import.meta.url), 'utf8'));
const db = {
  prepare(sql) {
    const query = (...params) => {
      const statement = sqlite.prepare(sql);
      return {
        run: async () => ({meta: statement.run(...params)}),
        first: async () => statement.get(...params),
        all: async () => statement.columns().length ? {results: statement.all(...params)} : {meta: statement.run(...params)}
      };
    };
    return {...query(), bind:query};
  },
  async batch(statements) {
    sqlite.exec('BEGIN');
    try {
      const results = [];
      for (const statement of statements) results.push(await statement.all());
      sqlite.exec('COMMIT');
      return results;
    } catch (error) { sqlite.exec('ROLLBACK'); throw error; }
  }
};
const env = {
  CONSULTATION_ENABLED: '1', GARDEN_DB: db,
  CONSULTATION_MAIL_KEY: 'example', CONSULTATION_FROM: 'garden@example.com',
  CONSULTATION_OPERATOR: 'operator@example.com', CONSULTATION_SECRET: 'test-secret-'.repeat(5)
};
const pending = [];
const ctx = {waitUntil(promise) { pending.push(promise); }};
const mails = [];
let rejectMail = false;
globalThis.fetch = async (url, options) => {
  assert.equal(url, 'https://api.resend.com/emails');
  if (rejectMail) return new Response('{}', {status: 503});
  mails.push(JSON.parse(options.body));
  return new Response('{}');
};
const host = 'https://garden.test';
async function request(path, {data, admin, origin = host, config = env} = {}) {
  const headers = {'CF-Connecting-IP': '192.0.2.1'};
  if (admin) headers.Authorization = 'Bearer ' + env.CONSULTATION_SECRET;
  if (data) Object.assign(headers, {'Content-Type':'application/json', Origin:origin});
  const response = await worker.fetch(new Request(host + '/api/garden/' + path, {
    method:data ? 'POST' : 'GET', headers, body:data && JSON.stringify(data)
  }), config, ctx);
  return {status:response.status, body:await response.json()};
}
const proposal = {
  email:'guest@example.com', category:'剪定方法', question:'いつ剪定しますか',
  acceptPrivacy:true, publicationConsent:true, photo:'/9j/AA=='
};
assert.deepEqual((await request('status', {config:{}})).body, {consultation:false});
assert.equal((await request('consultations', {data:proposal, config:{}})).status, 503);
assert.equal((await request('consultations', {data:proposal, origin:'https://other.test'})).status, 403);
assert.equal((await request('admin/consultations')).status, 401);
assert.equal((await request('consultations', {data:{...proposal, acceptPrivacy:false}})).status, 400);
rejectMail = true;
assert.equal((await request('consultations', {data:proposal})).status, 201);
await Promise.all(pending.splice(0));
let [item] = (await request('admin/consultations', {admin:true})).body;
assert.equal(item.new_status, 503);
assert.equal(item.new_sent, null);
rejectMail = false;
sqlite.exec('UPDATE consultation_mail SET next_attempt = 0');
await worker.scheduled({}, env, ctx);
await Promise.all(pending.splice(0));
[item] = (await request('admin/consultations', {admin:true})).body;
assert.ok(item.new_sent);
assert.deepEqual(mails[0].to, ['operator@example.com']);
assert.ok(!mails[0].text.includes(proposal.email));
const path = 'admin/consultations/' + item.id;
assert.equal((await request(path + '/photo')).status, 401);
assert.equal((await request(path + '/photo', {admin:true})).body, proposal.photo);
const answer = {answer:'樹種により異なります。'};
const qa = {...answer, question:'剪定時期の調べ方', reviewed:true};
assert.equal((await request(path + '/qa', {admin:true,data:qa})).status, 409);
assert.equal((await request(path + '/answer', {admin:true,data:answer})).status, 200);
await Promise.all(pending.splice(0));
assert.deepEqual(mails[1].to, [proposal.email]);
assert.equal((await request(path + '/answer', {admin:true,data:{answer:'重複'}})).status, 409);
assert.equal((await request(path + '/qa', {admin:true,data:qa})).status, 200);
assert.deepEqual((await request('qa')).body, [{question:qa.question, answer:qa.answer}]);
assert.equal((await request(path + '/qa', {admin:true,data:{unpublish:true}})).status, 200);
assert.deepEqual((await request('qa')).body, []);
for (let i = 0; i < 3; i++) {
  assert.equal((await request('consultations', {data:{...proposal, publicationConsent:false}})).status, 201);
  await Promise.all(pending.splice(0));
}
assert.equal((await request('consultations', {data:proposal})).status, 429);
console.log('Consultation intake, photo access, notification retry, replies, Q&A, and rate limit passed.');

sqlite.exec('DELETE FROM consultation_limits');
const receiptConfig = {...env, CONSULTATION_BUSINESS_DAYS: 'weekdays-excluding-jp-holidays'};
const data = {...proposal, requestId: crypto.randomUUID(), question: '受付メールの検証'};
const initialMailCount = mails.length;
assert.equal((await request('consultations', {data, config:receiptConfig})).status, 201);
await Promise.all(pending.splice(0));
assert.equal((await request('consultations', {data, config:receiptConfig})).status, 201);
await Promise.all(pending.splice(0));
assert.equal(mails.length, initialMailCount + 2);
const receipt = mails.slice(initialMailCount).find(mail => mail.reply_to);
assert.deepEqual(receipt.to, [proposal.email]);
assert.equal(receipt.subject, '【植木ナビ】お庭の無料相談を受け付けました');
assert.equal(receipt.reply_to, env.CONSULTATION_OPERATOR);
const received = (await request('admin/consultations', {admin:true})).body.find(row => row.id === data.requestId);
assert.ok(received.receipt_sent);
assert.ok(received.new_sent);
console.log('Receipt, reply address, delivery status and repeat submission passed.');
