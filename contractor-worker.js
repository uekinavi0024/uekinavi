import {journalIdentity} from './journal-auth.js';
import {handleIntake, handleOperatorAdmin} from './operator-worker.js';
import {handleReviews, reviewsEnabled} from './review-worker.js';
import {handleModeration, moderationReady} from './moderation-worker.js';
import {policyVersion, recordConsent} from './policy-worker.js';
import {readBody} from './consultation-worker.js';
import {prefectures, works} from './contractor-prefectures.js';

const sessionCookie = '__Host-uekinavi_pro';
const sessionLifetime = 7 * 24 * 3600;
const encoder = new TextEncoder();

const json = (data, status = 200, headers = {}) => Response.json(data, {
  status, headers: {'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', ...headers}
});
const fail = (error, status) => json({error}, status);
const timestamp = () => Math.floor(Date.now() / 1000);
const hex = bytes => Array.from(new Uint8Array(bytes), byte => byte.toString(16).padStart(2, '0')).join('');
const random = length => hex(crypto.getRandomValues(new Uint8Array(length)));
const digest = async value => hex(await crypto.subtle.digest('SHA-256', encoder.encode(value)));

async function passwordHash(password, salt) {
  const key = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveBits']);
  return hex(await crypto.subtle.deriveBits({
    name: 'PBKDF2', hash: 'SHA-256', salt: encoder.encode(salt), iterations: 100000
  }, key, 256));
}

function equalHash(a, b) {
  return a.length === b.length &&
    Array.from(a).reduce((diff, char, i) => diff | (char.charCodeAt(0) ^ b.charCodeAt(i)), 0) === 0;
}

function cookie(value, age) {
  return sessionCookie + '=' + value + '; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=' + age;
}

async function createSession(db, id, now, oldToken) {
  const token = random(32);
  const operations = [db.prepare('DELETE FROM contractor_sessions WHERE expires_at <= ?').bind(now)];
  if (oldToken) operations.push(db.prepare('DELETE FROM contractor_sessions WHERE token_hash = ?').bind(oldToken));
  operations.push(db.prepare('INSERT INTO contractor_sessions VALUES (?, ?, ?)').bind(await digest(token), id, now + sessionLifetime));
  await db.batch(operations);
  return {'Set-Cookie': cookie(token, sessionLifetime)};
}

async function tokenHash(request) {
  const match = (request.headers.get('Cookie') || '').match(/(?:^|;\s*)__Host-uekinavi_pro=([a-f0-9]{64})(?:;|$)/);
  return match ? digest(match[1]) : null;
}

const field = (value, max) => typeof value === 'string' && value.length <= max ? value.trim() : '';

function publicWebUrl(value) {
  if (typeof value !== 'string' || value.length > 1024) return null;
  const text = value.trim();
  if (!text) return '';
  if (/[\s\\]/.test(text)) return null;
  try {
    const url = new URL(/^[a-z][a-z0-9+.-]*:/i.test(text) ? text : 'https://' + text);
    if (!/^https?:$/.test(url.protocol) || url.username || url.password || !url.hostname.includes('.')) return null;
    return url.href.length <= 1024 ? url.href : null;
  } catch {
    return null;
  }
}

function instagramProfileUrl(value) {
  if (typeof value !== 'string' || value.length > 300) return null;
  const text = value.trim();
  if (!text) return '';
  let handle = text.replace(/^@/, '');
  if (!/^[a-z0-9._]{1,30}$/i.test(handle)) {
    const url = publicWebUrl(text);
    if (!url) return null;
    const parsed = new URL(url);
    if (!['instagram.com', 'www.instagram.com'].includes(parsed.hostname) || parsed.port) return null;
    const profile = /^\/([a-z0-9._]{1,30})\/?$/i.exec(parsed.pathname);
    if (!profile) return null;
    handle = profile[1];
  }
  if (/^\.|\.$|\.\./.test(handle)) return null;
  return 'https://www.instagram.com/' + handle.toLowerCase() + '/';
}

function validateProfile(input) {
  const company = field(input.company, 120);
  const contact = field(input.contact, 80);
  const prefecture = field(input.prefecture, 10);
  const municipality = field(input.municipality, 60);
  const address = field(input.address, 150);
  const phone = field(input.phone, 30);
  const intro = field(input.intro, 1500);
  const areas = Array.isArray(input.areas) ? [...new Set(input.areas.map(area => field(area, 70)))] : [];
  const services = Array.isArray(input.services) ? [...new Set(input.services)] : [];
  const photos = Array.isArray(input.photos) ? input.photos : [];
  const avatar = input.avatar;
  const instagram = input.instagram === undefined ? undefined : instagramProfileUrl(input.instagram);
  const website = input.website === undefined ? undefined : publicWebUrl(input.website);
  if (instagram === null || website === null) return null;
  const publicEmail = input.publicEmail === undefined ? undefined : field(input.publicEmail, 254);
  if (publicEmail && !/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(publicEmail)) return null;
  if (avatar !== undefined && avatar !== null &&
      (input.avatarPermission !== true || typeof avatar !== 'string' || avatar.length > 40000 ||
       !/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+={0,2}$/.test(avatar))) return null;
  if (!company || !contact || !prefectures.includes(prefecture) || !municipality || !address ||
      !/^[+0-9() -]{8,30}$/.test(phone) || phone.replace(/\D/g, '').length < 8 ||
      !areas.length || areas.length > 60 || areas.some(area => !area) ||
      !services.length || services.some(service => !works.includes(service)) ||
      photos.length > 3 || photos.some(photo => typeof photo !== 'string' || photo.length > 210000 ||
        !/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+={0,2}$/.test(photo))) return null;
  return {company, contact, prefecture, municipality, address, phone, intro, areas, services, photos, ...(avatar !== undefined && {avatar}), ...(publicEmail !== undefined && {publicEmail}),
    ...(instagram !== undefined && {instagram}), ...(website !== undefined && {website}), listed: input.listed === true};
}

async function limited(db, request, kind, now) {
  const expires = (Math.floor(now / 900) + 1) * 900;
  const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
  const bucket = await digest(kind + '/' + ip + '/' + expires);
  const max = kind === 'register' ? 6 : 15;
  const [, result] = await db.batch([
    db.prepare('DELETE FROM contractor_limits WHERE expires_at <= ?').bind(now),
    db.prepare(`INSERT INTO contractor_limits VALUES (?, 1, ?)
      ON CONFLICT(bucket) DO UPDATE SET attempts = attempts + 1
      WHERE attempts < ? RETURNING attempts`).bind(bucket, expires, max)
  ]);
  return result.results.length === 0;
}

function accountView(row) {
  return {email: row.email, verification: row.verification, profile: JSON.parse(row.profile)};
}

function directoryVisibility(moderated) {
  return `verification = 'verified' AND json_extract(profile, '$.listed') = 1
    ${moderated ? 'AND id NOT IN (SELECT contractor_id FROM contractor_restrictions)' : ''}`;
}

async function directoryCounts(db, moderated) {
  const {results} = await db.prepare(`SELECT json_extract(profile, '$.prefecture') AS prefecture, COUNT(*) AS count
    FROM contractors WHERE ${directoryVisibility(moderated)} GROUP BY 1`).all();
  const counts = new Map(results.map(row => [row.prefecture, row.count]));
  return json({
    total: results.reduce((sum, row) => sum + row.count, 0),
    byPrefecture: Object.fromEntries(prefectures.map(prefecture => [prefecture, counts.get(prefecture) ?? 0]))
  });
}

async function searchDirectory(db, params, moderated, reportable, reviews) {
  const prefecture = params.get('prefecture') || '';
  const municipality = (params.get('municipality') || '').trim();
  const service = params.get('service') || '';
  const page = Number(params.get('page') || 1);
  if (!prefectures.includes(prefecture) || municipality.length > 60 ||
      (service && !works.includes(service)) || !Number.isSafeInteger(page) || page < 1 || page > 500) {
    return fail('検索条件を確認してください。', 400);
  }

  const {results} = await db.prepare(`SELECT
    contractors.id,
    json_extract(profile, '$.avatar') IS NOT NULL AS hasAvatar,
    ${reportable ? '1 AS reportable,' : ''}
    ${reviews ? `(SELECT COUNT(*) FROM contractor_jobs j WHERE j.contractor_id = contractors.id) AS completedJobs,
    (SELECT COUNT(*) FROM contractor_jobs j WHERE j.contractor_id = contractors.id AND j.published_at > 0) AS reviewCount,
    (SELECT AVG(rating) FROM contractor_jobs j WHERE j.contractor_id = contractors.id AND j.published_at > 0) AS averageRating,` : ''}
    json_extract(profile, '$.company') AS company,
    json_extract(profile, '$.prefecture') AS prefecture,
    json_extract(profile, '$.municipality') AS municipality,
    json_extract(profile, '$.phone') AS phone,
    json_extract(profile, '$.intro') AS intro,
    json_extract(profile, '$.areas') AS areas,
    json_extract(profile, '$.services') AS services
    FROM contractors
    WHERE ${directoryVisibility(moderated)}
      AND (? = '' OR EXISTS (
        SELECT 1 FROM json_each(profile, '$.services') WHERE value = ?
      ))
      AND EXISTS (
        SELECT 1 FROM json_each(profile, '$.areas') AS area
        WHERE instr(area.value, ?) > 0 AND (
          instr(area.value, ?) = 1 OR (
            json_extract(profile, '$.prefecture') = ? AND
            NOT EXISTS (SELECT 1 FROM json_each(?) AS pref WHERE instr(area.value, pref.value) = 1)
          )
        )
      )
    ORDER BY company, id LIMIT 21 OFFSET ?`)
    .bind(service, service, municipality, prefecture, prefecture, JSON.stringify(prefectures), (page - 1) * 20).all();
  return json({
    contractors: results.slice(0, 20).map(row => ({
      ...row, areas: JSON.parse(row.areas), services: JSON.parse(row.services)
    })),
    more: results.length > 20 && page < 500
  });
}

export async function contractorIdentity(request, env, includeMigrated = false) {
  const session = await tokenHash(request);
  if (!session || env.CONTRACTOR_ENABLED !== '1' || !env.CONTRACTOR_DB) return null;
  const restrictions = env.MODERATION_ENABLED === '1'
    ? 'AND c.id NOT IN (SELECT contractor_id FROM contractor_restrictions)' : '';
  const row = await env.CONTRACTOR_DB.prepare(`SELECT c.id FROM contractors c JOIN contractor_sessions s ON c.id=s.contractor_id
    WHERE s.token_hash=? AND s.expires_at>? AND (c.verification='verified' OR (?=1 AND json_extract(c.profile,'$.journalMigrated')=1)) ${restrictions}`).bind(session,timestamp(),Number(includeMigrated)).first();
  return row?.id;
}

export async function publicContractor(env, id) {
  if (env.CONTRACTOR_ENABLED !== '1' || !env.CONTRACTOR_DB || !/^[a-f0-9-]{36}$/.test(id)) return null;
  const row = await env.CONTRACTOR_DB.prepare(`SELECT profile FROM contractors WHERE id = ?
    AND ${directoryVisibility(env.MODERATION_ENABLED === '1')}`).bind(id).first();
  if (!row) return null;
  const {company, prefecture, municipality, phone, intro, areas, services, avatar, publicEmail, instagram, website} = JSON.parse(row.profile);
  return {company, prefecture, municipality, phone, intro, areas, services, avatar, publicEmail,
    instagram: instagramProfileUrl(instagram), website: publicWebUrl(website)};
}

export async function handleContractors(request, env, url) {
  const route = url.pathname.slice('/api/contractors/'.length);
  const db = env.CONTRACTOR_DB;
  const enabled = Boolean(db && env.CONTRACTOR_ENABLED === '1' && env.CONTRACTOR_PRIVACY_URL);
  if (route === 'status' && request.method === 'GET') {
    return json({enabled, privacyUrl: enabled ? env.CONTRACTOR_PRIVACY_URL : null, policyVersion: policyVersion(env)});
  }
  if (!enabled) return fail('業者登録は現在準備中です。', 503);

  const method = request.method;
  const moderated = env.MODERATION_ENABLED === '1';
  const activeAccount = "AND COALESCE(json_extract(profile,'$.journalOnly'),0)=0 " + (moderated ? "AND id NOT IN (SELECT contractor_id FROM contractor_restrictions WHERE state = 'revoked')" : '');
  if (route === 'intake') return handleIntake(request, env, url, limited);
  if (route.startsWith("operator/")) return handleOperatorAdmin(request, env, url, route);
  const avatarMatch = /^directory\/([a-f0-9-]{36})\/avatar$/.exec(route);
  if (avatarMatch && ['GET', 'HEAD'].includes(method)) {
    const item = await publicContractor(env, avatarMatch[1]);
    if (!item?.avatar) return fail('画像が見つかりません。', 404);
    const bytes = Uint8Array.from(atob(item.avatar.split(',')[1]), char => char.charCodeAt(0));
    return new Response(method === 'HEAD' ? null : bytes, {headers: {
      'Content-Type': 'image/jpeg', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff'
    }});
  }
  if (route === 'directory/counts' && method === 'GET') return directoryCounts(db, moderated);
  if (route === 'directory' && method === 'GET') return searchDirectory(db, url.searchParams, moderated, moderationReady(env), reviewsEnabled(env));
  if (route === 'reviews') return handleReviews(request, env, route, limited);
  if (route === 'report' || route.startsWith('moderation/')) return handleModeration(request, env, url, limited);
  if (method !== 'GET' && request.headers.get('Origin') !== url.origin) return fail('サイトを開き直してください。', 403);
  const now = timestamp();
  const session = await tokenHash(request);
  if (route === 'logout' && method === 'POST') {
    if (session) await db.prepare('DELETE FROM contractor_sessions WHERE token_hash = ?').bind(session).run();
    return json({ok: true}, 200, {'Set-Cookie': cookie('', 0)});
  }
  if (route === 'upgrade' && method === 'POST') {
    const original = await journalIdentity(request,env);
    if (!original || !JSON.parse(original.profile).journalOnly) return fail('顧客管理専用アカウントでログインしてください。',401);
    if (await limited(db,request,'register',now)) return fail('時間をおいてお試しください。',429);
    const input = await readBody(request,710000);
    const profile = input && validateProfile(input);
    const version = policyVersion(env);
    if (version && input?.policyVersion !== version) return fail('最新の規約に同意してください。',409);
    if (!profile || !input.acceptPrivacy || field(input.email,254).toLowerCase() !== original.email) {
      return fail('登録内容・規約への同意と顧客管理のメールアドレスをご確認ください。',400);
    }
    const credential = await db.prepare('SELECT password_hash,password_salt FROM contractors WHERE id=?').bind(original.id).first();
    if (!credential || typeof input.password !== 'string' || input.password.length < 12 || input.password.length > 128 ||
        !equalHash(await passwordHash(input.password,credential.password_salt),credential.password_hash)) {
      return fail('顧客管理アカウントのパスワードを確認してください。',403);
    }
    const operations = [db.prepare(`UPDATE contractors SET profile=?,verification='pending',updated_at=? WHERE id=?
      AND profile=? AND password_hash=? RETURNING email,verification,profile`)
      .bind(JSON.stringify({...profile,journalMigrated:true}),now,original.id,original.profile,credential.password_hash)];
    if (version) operations.push(recordConsent(db,'contractor',original.id,version,now));
    const [changed] = await db.batch(operations);
    const row = changed.results[0];
    if (!row) return fail('登録情報が更新されました。再ログインしてください。',409);
    return json(accountView(row),200,await createSession(db,original.id,now,session));
  }
  if ((route === 'register' || route === 'login') && method === 'POST') {
    if (await limited(db, request, route, now)) return fail('時間をおいてお試しください。', 429);
    const input = await readBody(request, route === 'register' ? 710000 : 4096);
    const email = field(input?.email, 254).toLowerCase();
    const password = input?.password;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || typeof password !== 'string' ||
        password.length < 12 || password.length > 128) return fail('メールアドレスと12文字以上のパスワードを確認してください。', 400);
    if (route === 'login') {
      const row = await db.prepare(`SELECT * FROM contractors WHERE email = ? ${activeAccount}`).bind(email).first();
      const hash = await passwordHash(password, row?.password_salt || '0'.repeat(32));
      if (!row || !equalHash(hash, row.password_hash)) return fail('メールアドレスかパスワードを確認してください。', 401);
      return json(accountView(row), 200, await createSession(db, row.id, now, session));
    }
    const version = policyVersion(env);
    if (version && input.policyVersion !== version) return fail('最新の規約をご確認のうえ、同意してください。', 409);
    const profile = validateProfile(input);
    if (!profile || input.acceptPrivacy !== true) return fail('入力内容と個人情報の取り扱いへの同意を確認してください。', 400);
    const id = crypto.randomUUID();
    const salt = random(16);
    const hash = await passwordHash(password, salt);
    const token = random(32);
    const operations = [
      db.prepare(`INSERT INTO contractors
        (id, email, password_salt, password_hash, profile, updated_at) VALUES (?, ?, ?, ?, ?, ?)
        ON CONFLICT(email) DO NOTHING RETURNING id`).bind(id, email, salt, hash, JSON.stringify(profile), now),
      db.prepare(`INSERT INTO contractor_sessions
        SELECT ?, id, ? FROM contractors WHERE id = ?`).bind(await digest(token), now + sessionLifetime, id)
    ];
    if (version) operations.push(recordConsent(db, 'contractor', id, version, now));
    if (session) operations.push(db.prepare(`DELETE FROM contractor_sessions
      WHERE token_hash = ? AND EXISTS (SELECT 1 FROM contractors WHERE id = ?)`).bind(session, id));
    const [created] = await db.batch(operations);
    if (!created.results.length) return fail('このメールアドレスで登録できません。登録済みの場合はログインしてください。', 409);
    return json({email, verification: 'pending', profile}, 201, {'Set-Cookie': cookie(token, sessionLifetime)});
  }
  if (route !== 'profile' || !['GET', 'PUT'].includes(method)) return fail('ページが見つかりません。', 404);
  const row = session && await db.prepare(`SELECT contractors.* FROM contractors
    JOIN contractor_sessions ON contractors.id = contractor_sessions.contractor_id
    WHERE token_hash = ? AND expires_at > ? ${activeAccount}`).bind(session, now).first();
  if (!row) return fail('ログインしてください。', 401);
  if (method === 'GET') return json(accountView(row));
  const input = await readBody(request, 710000);
  const profile = input && validateProfile(input);
  if (!profile) return fail('入力内容を確認してください。', 400);
  const email = field(input.email, 254).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail('メールアドレスを確認してください。', 400);
  const previous = JSON.parse(row.profile);
  if (previous.journalMigrated) profile.journalMigrated = true;
  if (profile.avatar === undefined && previous.avatar) profile.avatar = previous.avatar;
  for (const key of ['publicEmail', 'instagram', 'website']) {
    if (profile[key] === undefined && previous[key]) profile[key] = previous[key];
  }
  const identityFields = ['company', 'contact', 'prefecture', 'municipality', 'address', 'phone'];
  const changed = email !== row.email || identityFields.some(key => profile[key] !== previous[key]);
  const updated = await db.prepare(`UPDATE contractors SET profile = ?, updated_at = max(?, updated_at + 1), email = ?,
    verification = CASE WHEN ? THEN 'pending' ELSE verification END
    WHERE id = ? AND profile = ? AND email = ? ${activeAccount} AND NOT EXISTS
      (SELECT 1 FROM contractors WHERE email = ? AND id <> ?)
    RETURNING email, verification, profile`)
    .bind(JSON.stringify(profile), now, email, Number(changed), row.id, row.profile, row.email, email, row.id).first();
  if (!updated) return fail('更新できませんでした。メールアドレスを確認し、画面を読み直してください。', 409);
  return json(accountView(updated));
}
