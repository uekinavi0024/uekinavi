import {sendMail} from './mail-worker.js';
import {readBody} from './consultation-worker.js';

const encoding = new TextEncoder();
const hex = bytes => Array.from(new Uint8Array(bytes),byte => byte.toString(16).padStart(2,'0')).join('');
const digest = async value => hex(await crypto.subtle.digest('SHA-256',encoding.encode(value)));
const random = size => hex(crypto.getRandomValues(new Uint8Array(size)));
const clock = () => Math.floor(Date.now()/1000);
const sessionName = '__Host-uekinavi_journal';
const codeName = '__Host-uekinavi_journal_code';
const cookie = (name,value,age) => name+'='+value+'; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age='+age;
const readCookie = (request,name) => request.headers.get('Cookie')?.match(new RegExp('(?:^|;\\s*)'+name+'=([a-f0-9]{64})(?:;|$)'))?.[1];
const reply = (body,status=200,cookies=[]) => {
  const headers = new Headers({'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'});
  for (const value of cookies) headers.append('Set-Cookie', value);
  return Response.json(body,{status,headers});
};
const error = (message,status=400) => reply({error:message},status);
const journalProfile = "json_extract(profile,'$.journalOnly')=1";
const migratedProfile = "json_extract(profile,'$.journalMigrated')=1";
const hasJournalProfile = '('+journalProfile+' OR '+migratedProfile+')';
const restrictions = env => env.MODERATION_ENABLED === '1'
  ? 'AND NOT EXISTS (SELECT 1 FROM contractor_restrictions r WHERE r.contractor_id=c.id)' : '';

export async function journalIdentity(request,env) {
  const session = readCookie(request,sessionName);
  if (!session || env.JOURNAL_ACCOUNTS_ENABLED !== '1' || !env.CONTRACTOR_DB) return null;
  return env.CONTRACTOR_DB.prepare(`SELECT c.id,c.email,c.profile FROM contractors c JOIN journal_account_sessions s ON c.id=s.account_id
    WHERE s.token_hash=? AND s.expires_at>? AND ${hasJournalProfile} ${restrictions(env)}`)
    .bind(await digest(session),clock()).first();
}

async function codeHash(secret,id,code) {
  const key = await crypto.subtle.importKey('raw',encoding.encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign']);
  return hex(await crypto.subtle.sign('HMAC',key,encoding.encode('journal/'+id+'/'+code)));
}

async function passwordHash(password,salt) {
  const key = await crypto.subtle.importKey('raw',encoding.encode(password),'PBKDF2',false,['deriveBits']);
  return hex(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',iterations:100000,salt:encoding.encode(salt)},key,256));
}
function same(a,b) {
  return a.length === b.length && Array.from(a).reduce((diff,char,index) => diff | (char.charCodeAt(0)^b.charCodeAt(index)),0) === 0;
}
const validPassword = value => typeof value === 'string' && value.length >= 12 && value.length <= 128;
const emailOf = value => typeof value === 'string' && value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim()) ? value.trim().toLowerCase() : '';
const sixDigits = () => {
  const sample = new Uint32Array(1);
  do { crypto.getRandomValues(sample); } while (sample[0] >= 4294000000);
  return String(sample[0]%1000000).padStart(6,'0');
};
async function throttle(db,keys,time,span) {
  const bucket = Math.floor(time/span);
  const results = await db.batch(keys.map(([key,limit]) => db.prepare(`INSERT INTO contractor_limits VALUES(?,1,?)
    ON CONFLICT(bucket) DO UPDATE SET attempts=attempts+1 WHERE attempts<? RETURNING attempts`)
    .bind('journal/'+key+'/'+span+'/'+bucket,(bucket+1)*span,limit)));
  return results.every(result => result.results.length);
}
async function session(db,id,time,old) {
  const token = random(32);
  await db.batch([
    db.prepare('DELETE FROM journal_account_sessions WHERE expires_at<=? OR token_hash=?').bind(time,old ? await digest(old) : ''),
    db.prepare('INSERT INTO journal_account_sessions VALUES(?,?,?)').bind(await digest(token),id,time+604800)
  ]);
  return cookie(sessionName,token,604800);
}

export async function handleJournalAuth(request,env,url) {
  const db = env.CONTRACTOR_DB;
  if (!db || env.JOURNAL_ACCOUNTS_ENABLED !== '1') return error('メールアカウントは準備中です。',503);
  const route = url.pathname.split('/').at(-1);
  if (route === 'status' && request.method === 'GET') {
    const account = await journalIdentity(request,env);
    return reply({signedIn:Boolean(account),journalOnly:account ? JSON.parse(account.profile).journalOnly === true : false});
  }
  if (request.method !== 'POST' || request.headers.get('Origin') !== url.origin) return error('送信元を確認してください。',403);
  const time = clock();
  const old = readCookie(request,sessionName);
  if (route === 'logout') {
    if (old) await db.prepare('DELETE FROM journal_account_sessions WHERE token_hash=?').bind(await digest(old)).run();
    return reply({ok:true},200,[cookie(sessionName,'',0)]);
  }
  const input = await readBody(request,8192);
  const ip = await digest(request.headers.get('CF-Connecting-IP') || 'local');
  if (route === 'delete') {
    const account = await journalIdentity(request,env);
    if (!account || !JSON.parse(account.profile).journalOnly) return error('顧客管理専用アカウントでログインしてください。',403);
    if (!validPassword(input?.password) || !await throttle(db,[['delete/'+account.id,5]],time,3600)) return error('パスワードを確認してください。',429);
    const row = await db.prepare('SELECT password_salt,password_hash FROM contractors WHERE id=? AND '+journalProfile).bind(account.id).first();
    if (!row || !same(await passwordHash(input.password,row.password_salt),row.password_hash)) return error('パスワードを確認してください。',403);
    const own = `EXISTS (SELECT 1 FROM contractors WHERE id=? AND ${journalProfile} AND password_hash=?)`;
    await db.batch([
      db.prepare('DELETE FROM journal_records WHERE owner=? AND '+own).bind(account.id,account.id,row.password_hash),
      db.prepare('DELETE FROM journal_notices WHERE owner=? AND '+own).bind(account.id,account.id,row.password_hash),
      db.prepare('DELETE FROM journal_account_codes WHERE email=? AND '+own).bind(account.email,account.id,row.password_hash),
      db.prepare('DELETE FROM contractors WHERE id=? AND '+journalProfile+' AND password_hash=?').bind(account.id,row.password_hash)
    ]);
    return reply({ok:true},200,[cookie(sessionName,'',0)]);
  }

  const email = emailOf(input?.email);
  if (!email) return error('メールアドレスを確認してください。');
  const emailHash = await digest(email);
  if (route === 'send') {
    const purpose = input.purpose;
    if (!['register','reset'].includes(purpose) || (purpose === 'register' && input.consent !== true)) return error('選択内容と規約への同意を確認してください。');
    if (!env.CONSULTATION_MAIL_KEY || !env.CONSULTATION_FROM || env.CONSULTATION_SECRET?.length < 43 || !env.CONSULTATION_SECRET) {
      return error('メール認証は現在利用できません。',503);
    }
    if (!await throttle(db,[['send-ip/'+ip,12],['send-email/'+emailHash,4],['send-total',8]],time,3600) ||
        !await throttle(db,[['send-day',65]],time,86400)) return error('時間をおいてお試しください。',429);
    const existing = await db.prepare('SELECT profile FROM contractors WHERE email=?').bind(email).first();
    const id = random(32);
    const code = sixDigits();
    const permitted = purpose === 'register' ? !existing : existing && JSON.parse(existing.profile).journalOnly === true;
    const hash = await codeHash(env.CONSULTATION_SECRET,id,code);
    const previous = readCookie(request,codeName) || '';
    await db.batch([
      db.prepare('DELETE FROM journal_account_codes WHERE expires_at<=? OR id=?').bind(time,previous),
      db.prepare('INSERT INTO journal_account_codes(id,email,purpose,code_hash,expires_at) VALUES(?,?,?,?,?)')
        .bind(id,email,purpose,permitted ? hash : random(32),time+600)
    ]);
    if (permitted) {
      const result = await sendMail(env,'journal-auth/'+id,email,'【植木ナビ】顧客管理の確認コード',
        '確認コード '+code+'\n有効期限は10分です。操作を開始した画面に入力してください。');
      if (result < 200 || result >= 300) return error('認証メールを送れませんでした。時間をおいてお試しください。',503);
    }
    return reply({sent:true},200,[cookie(codeName,id,600)]);
  }
  if (!validPassword(input?.password)) return error('12文字以上128文字以下のパスワードを入力してください。');
  if (route === 'login') {
    if (!await throttle(db,[['login-ip/'+ip,30],['login-email/'+emailHash,10]],time,900)) return error('時間をおいてお試しください。',429);
    const row = await db.prepare('SELECT c.id,c.password_hash,c.password_salt FROM contractors c WHERE c.email=? AND '+journalProfile+' '+restrictions(env)).bind(email).first();
    const hash = await passwordHash(input.password,row?.password_salt || '0'.repeat(32));
    if (!row || !same(hash,row.password_hash)) return error('メールアドレスかパスワードを確認してください。',401);
    return reply({signedIn:true},200,[await session(db,row.id,time,old)]);
  }
  if (route !== 'verify') return error('ページが見つかりません。',404);
  const id = readCookie(request,codeName);
  if (!id || !/^\d{6}$/.test(input.code ?? '') || !['register','reset'].includes(input.purpose) ||
      (input.purpose === 'register' && input.consent !== true)) return error('メールで届いた6桁のコードと入力内容を確認してください。');
  if (!env.CONSULTATION_SECRET || !await throttle(db,[['verify-ip/'+ip,30],['verify-code/'+id,5]],time,900)) {
    return error('時間をおいてコードを取り直してください。',429);
  }
  const hash = await codeHash(env.CONSULTATION_SECRET,id,input.code);
  const salt = random(16);
  const password = await passwordHash(input.password,salt);
  const accountId = crypto.randomUUID();
  const create = input.purpose === 'register';
  const accepted = "EXISTS (SELECT 1 FROM journal_account_codes WHERE id=? AND email=? AND purpose=? AND expires_at>? AND attempts<5 AND code_hash=?)";
  const values = [id,email,input.purpose,time,hash];
  const change = create
    ? db.prepare(`INSERT INTO contractors(id,email,password_salt,password_hash,profile,verification,updated_at)
        SELECT ?,?,?,?,json_object('journalOnly',json('true'),'listed',json('false'),'journalConsentAt',?), 'rejected',? WHERE ${accepted}
        ON CONFLICT(email) DO NOTHING RETURNING id`).bind(accountId,email,salt,password,time,time,...values)
    : db.prepare(`UPDATE contractors SET password_salt=?,password_hash=?,updated_at=? WHERE email=? AND ${journalProfile} AND ${accepted}
        RETURNING id`).bind(salt,password,time,email,...values);
  const tasks = [change];
  if (!create) tasks.push(db.prepare(`DELETE FROM journal_account_sessions WHERE account_id IN
    (SELECT id FROM contractors WHERE email=? AND password_hash=? AND ${journalProfile})`).bind(email,password));
  tasks.push(db.prepare(`UPDATE journal_account_codes SET attempts=attempts+1, expires_at=CASE WHEN code_hash=? THEN 0 ELSE expires_at END
    WHERE id=? AND email=? AND purpose=? AND expires_at>? AND attempts<5`).bind(hash,id,email,input.purpose,time));
  const [changed] = await db.batch(tasks);
  if (!changed.results.length) return error('コードを確認してください。登録済みの場合はログインしてください。',401);
  return reply({signedIn:true},200,[await session(db,changed.results[0].id,time,old),cookie(codeName,'',0)]);
}
