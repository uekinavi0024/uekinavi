import {journalIdentity} from './journal-auth.js';
import {adminSession} from './admin-auth-worker.js';
import {contractorIdentity} from './contractor-worker.js';
import {sendMail} from './mail-worker.js';

const kinds = ['work', 'customer', 'category'];
const statuses = ['予定', '完了', '延期'];
const paymentStatuses = ['未入金', '一部入金', '入金済み'];
const taxModes = ['none','included','10','8'];
const dateFields = ['date', 'nextDate', 'notifyDate'];
const textFields = ['name', 'address', 'phone', 'title', 'team', 'memo'];
const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
const photoPattern = /^\/9j\/[A-Za-z0-9+/]*={0,2}$/;
const photoLimit = 400_000;
const invalid = () => { throw new RangeError('入力内容を確認してください。'); };
const cleanText = (value, max = 250) => {
  if (value == null) return '';
  if (typeof value !== 'string' || value.length > max) invalid();
  return value.trim();
};
const number = (value, limit = 999_999_999) => {
  if (value === '' || value == null) return null;
  if (!Number.isSafeInteger(value) || value < 0 || value > limit) invalid();
  return value;
};
const select = (value, choices) => {
  if (!value) return '';
  if (!choices.includes(value)) invalid();
  return value;
};

function normalize(kind, input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) invalid();
  if (kind === 'customer') return Object.fromEntries(['name', 'address', 'phone', 'notes']
    .map(key => [key, cleanText(input[key], key === 'notes' ? 4000 : 250)]));
  if (kind === 'category') {
    const type = select(input.type, ['work', 'expense']);
    const name = cleanText(input.name);
    if (!type || !name) invalid();
    return {type, name, position: number(input.position) ?? 0, hidden: input.hidden === true, deleted: input.deleted === true};
  }
  const work = Object.fromEntries(textFields.map(key => [key, cleanText(input[key], key === 'memo' ? 8000 : 250)]));
  for (const key of dateFields) {
    const value = cleanText(input[key], 10);
    if (value && (!/^\d{4}-\d{2}-\d{2}$/.test(value) || !Number.isFinite(Date.parse(value))
      || new Date(value).toISOString().slice(0,10) !== value)) invalid();
    work[key] = value;
  }
  if (work.notifyDate && (!work.nextDate || work.notifyDate > work.nextDate)) invalid();
  for (const key of ['start', 'end']) {
    const value = cleanText(input[key], 5);
    if (value && !/^([01]\d|2[0-3]):[0-5]\d$/.test(value)) invalid();
    work[key] = value;
  }
  work.status = select(input.status, statuses);
  work.payment = select(input.payment, paymentStatuses);
  work.revenue = number(input.revenue);
  work.revenueTax = select(input.revenueTax,taxModes);
  work.people = number(input.people, 100_000);
  work.customer = cleanText(input.customer, 36);
  if (work.customer && !uuid.test(work.customer)) invalid();
  work.categories = (input.categories ?? []).map(name => cleanText(name));
  work.expenses = (input.expenses ?? []).map(expense => ({name: cleanText(expense.name), amount: number(expense.amount), tax: select(expense.tax,taxModes)}));
  return work;
}

async function readBody(request) {
  const reader = request.body?.getReader();
  if (!reader) invalid();
  const decoder = new TextDecoder();
  let bytes = 0;
  let raw = '';
  for (;;) {
    const {value, done} = await reader.read();
    if (done) break;
    bytes += value.byteLength;
    if (bytes > 2_400_000) {
      await reader.cancel();
      invalid();
    }
    raw += decoder.decode(value, {stream: true});
  }
  return JSON.parse(raw + decoder.decode());
}

const headers = {'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff', 'X-Robots-Tag': 'noindex'};
const reply = (body, status = 200) => Response.json(body, {status, headers});

export async function handleJournalPreview(request, env) {
  if (request.method !== 'GET') return reply({error:'操作を許可できません。'},405);
  if (!await adminSession(request,env)) return reply({error:'運営者ログインが必要です。'},401);
  const date = new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Tokyo'}).format(new Date());
  const customer = {id:crypto.randomUUID(),name:'見本 太郎',address:'徳島県徳島市（見本）',phone:'',notes:'駐車位置は現地で確認（見本）'};
  const work = {
    id:crypto.randomUUID(),customer:customer.id,date,name:customer.name,address:customer.address,
    title:'生垣と庭木の剪定',status:'完了',people:2,team:'A班',start:'08:30',end:'12:00',
    revenue:100000,expenses:[{name:'人件費',amount:25000},{name:'処分場代',amount:10000}],
    categories:['剪定作業'],payment:'未入金',memo:'玄関まわりを清掃して完了（見本）'
  };
  return reply({customer:[customer],work:[work],category:[],notices:[
    {id:crypto.randomUUID(),date,message:'見本 太郎様の剪定時期が近づいています。（表示見本）'}
  ]});
}

export async function handleJournal(request, env, url) {
  const owner = url.searchParams.get('account') === 'mail'
    ? (await journalIdentity(request, env))?.id
    : await contractorIdentity(request, env, true);
  if (!owner) return reply({error:'メールアカウントまたは業者アカウントでログインしてください。'}, 401);
  if (request.method !== 'GET' && request.headers.get('Origin') !== url.origin) return reply({error:'操作を許可できません。'}, 403);
  const db = env.CONTRACTOR_DB;
  const [kind, id, slot] = url.pathname.slice('/api/journal/'.length).split('/');
  if (request.method === 'GET' && kind === 'notices' && !id) {
    const {results} = await db.prepare('SELECT id,message,date FROM journal_notices WHERE owner=? ORDER BY date DESC,id LIMIT 100').bind(owner).all();
    return reply(results);
  }
  if (request.method === 'GET' && kind === 'photo' && uuid.test(id ?? '') && /^[0-4]$/.test(slot ?? '')) {
    const photo = await db.prepare('SELECT jpeg FROM journal_photos WHERE owner=? AND work_id=? AND slot=?').bind(owner,id,Number(slot)).first();
    return photo
      ? new Response(Uint8Array.from(atob(photo.jpeg), c => c.charCodeAt(0)), {headers: {...headers, 'Content-Type':'image/jpeg'}})
      : reply({error:'写真が見つかりません。'},404);
  }
  if (!kinds.includes(kind) || slot !== undefined || (id && !uuid.test(id))) return reply({error:'見つかりません。'},404);
  if (request.method === 'GET' && !id) {
    const after = url.searchParams.get('after') || '';
    const {results} = await db.prepare(`SELECT id,body FROM journal_records
      WHERE owner=? AND kind=? AND id>? ORDER BY id LIMIT 100`).bind(owner,kind,after).all();
    return reply(results.map(row => ({...JSON.parse(row.body), id:row.id})));
  }
  if (request.method === 'GET' && id && kind === 'work') {
    if (!await db.prepare("SELECT id FROM journal_records WHERE owner=? AND kind='work' AND id=?").bind(owner,id).first()) {
      return reply({error:'作業記録が見つかりません。'},404);
    }
    const {results} = await db.prepare('SELECT slot FROM journal_photos WHERE owner=? AND work_id=? ORDER BY slot').bind(owner,id).all();
    return reply(results.map(row => row.slot));
  }
  if (request.method === 'DELETE' && id) {
    await db.prepare('DELETE FROM journal_records WHERE owner=? AND kind=? AND id=?').bind(owner,kind,id).run();
    return reply({ok:true});
  }
  if (request.method !== 'PUT' || !id) return reply({error:'操作を確認してください。'},405);
  try {
    const input = await readBody(request);
    const record = normalize(kind,input);
    const revision = crypto.randomUUID();
    record.revision = revision;
    const previous = typeof input.revision === 'string' ? input.revision : '';
    const statements = [db.prepare(`INSERT INTO journal_records(owner,kind,id,body)
      SELECT ?,?,?,? WHERE ?='' OR EXISTS (SELECT 1 FROM journal_records WHERE owner=? AND kind=? AND id=?)
      ON CONFLICT(owner,kind,id) DO UPDATE SET body=excluded.body
      WHERE ?=0 AND COALESCE(json_extract(journal_records.body,'$.revision'),'')=? RETURNING id`)
      .bind(owner,kind,id,JSON.stringify(record),previous,owner,kind,id,input.restore === true ? 1 : 0,previous)];
    if (kind === 'work' && input.photos !== undefined) {
      const photos = input.photos;
      if (!Array.isArray(photos) || photos.length > 5 || photos.some(photo =>
        !photo || (photo.jpeg ? typeof photo.jpeg !== 'string' || photo.jpeg.length > photoLimit ||
          photo.jpeg.length % 4 || !photoPattern.test(photo.jpeg) : !Number.isInteger(photo.slot) || photo.slot < 0 || photo.slot > 4))) invalid();
      const retained = new Set(photos.filter(photo => !photo.jpeg).map(photo => photo.slot));
      if (retained.size !== photos.filter(photo => !photo.jpeg).length) invalid();
      const slots = [0,1,2,3,4].filter(index => !retained.has(index));
      const saved = `SELECT 1 FROM journal_records WHERE owner=? AND kind='work' AND id=? AND json_extract(body,'$.revision')=?`;
      for (const index of slots) {
        statements.push(db.prepare(`DELETE FROM journal_photos WHERE owner=? AND work_id=? AND slot=? AND EXISTS (${saved})`)
          .bind(owner,id,index,owner,id,revision));
      }
      for (const photo of photos.filter(photo => photo.jpeg)) {
        statements.push(db.prepare(`INSERT INTO journal_photos(owner,work_id,slot,jpeg) SELECT ?,?,?,? WHERE EXISTS (${saved})`)
          .bind(owner,id,slots.shift(),photo.jpeg,owner,id,revision));
      }
    }
    const [saved] = await db.batch(statements);
    if (!saved.results?.length) return reply({error:'この記録は別の操作で更新されました。画面を開き直してください。'},409);
    return reply({ok:true,revision});
  } catch (error) {
    if (error instanceof RangeError || error instanceof SyntaxError || error instanceof TypeError) return reply({error:'入力内容や写真のサイズを確認してください。'},400);
    throw error;
  }
}

export async function flushJournal(env) {
  const db = env.CONTRACTOR_DB;
  if (!db || env.JOURNAL_ENABLED !== '1') return;
  const today = new Intl.DateTimeFormat('sv-SE', {timeZone:'Asia/Tokyo'}).format(new Date());
  const restriction = env.MODERATION_ENABLED === '1'
    ? 'AND NOT EXISTS (SELECT 1 FROM contractor_restrictions r WHERE r.contractor_id=c.id)' : '';
  await db.prepare(`INSERT OR IGNORE INTO journal_notices(owner,id,message,date)
    SELECT w.owner,w.id || '/' || json_extract(w.body,'$.nextDate') || '/' || json_extract(w.body,'$.notifyDate'),
      COALESCE(NULLIF(json_extract(w.body,'$.name'),'' ) || '様の','') ||
      COALESCE(NULLIF(json_extract(w.body,'$.title'),''),'次回作業') || 'の予定が近づいています。予定日 ' ||
      json_extract(w.body,'$.nextDate') ||
      COALESCE('。前回の作業日 ' || NULLIF(json_extract(w.body,'$.date'),''),''),
      json_extract(w.body,'$.notifyDate')
    FROM journal_records w JOIN contractors c ON c.id=w.owner
    WHERE w.kind='work' AND json_extract(w.body,'$.notifyDate') BETWEEN '0001-01-01' AND ?
      AND (c.verification='verified' OR json_extract(c.profile,'$.journalOnly')=1 OR json_extract(c.profile,'$.journalMigrated')=1) ${restriction}
      AND NOT EXISTS (SELECT 1 FROM journal_notices n WHERE n.owner=w.owner
        AND n.id=w.id || '/' || json_extract(w.body,'$.nextDate') || '/' || json_extract(w.body,'$.notifyDate'))
    ORDER BY json_extract(w.body,'$.notifyDate') LIMIT 20`).bind(today).run();
  if (!env.CONSULTATION_MAIL_KEY || !env.CONSULTATION_FROM) return;
  const {results} = await db.prepare(`SELECT n.owner,n.id,c.email,json_extract(c.profile,'$.journalOnly') AS journal_only FROM journal_notices n
    JOIN contractors c ON c.id=n.owner WHERE n.sent<=? AND (c.verification='verified' OR json_extract(c.profile,'$.journalOnly')=1 OR json_extract(c.profile,'$.journalMigrated')=1) ${restriction}
    ORDER BY n.sent,n.date LIMIT 5`).bind(Date.now() - 3600_000).all();
  for (const notice of results) {
    const job = await db.prepare('UPDATE journal_notices SET sent=? WHERE owner=? AND id=? AND sent<=? RETURNING id')
      .bind(Date.now(),notice.owner,notice.id,Date.now()-3600_000).first();
    if (!job) continue;
    const result = await sendMail(env, 'journal/' + notice.owner + '/' + notice.id, notice.email,
      '【植木ナビ】次回作業のお知らせ', '次回作業の時期が近づいています。ログインしてお知らせをご確認ください。\nhttps://uekinavi.com/customer-journal.html?account='+(notice.journal_only ? 'mail' : 'pro')+'#notices');
    if (result >= 200 && result < 300) {
      await db.prepare('UPDATE journal_notices SET sent=? WHERE owner=? AND id=?').bind(Number.MAX_SAFE_INTEGER,notice.owner,notice.id).run();
    }
  }
}
