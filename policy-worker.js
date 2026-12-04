import {publicPolicyText, publicPolicyVersion} from './policy-public-text.js';

export const policyDocuments = {
  terms: '利用規約',
  disclaimer: '免責事項',
  privacy: 'プライバシーポリシー',
  contractors: '造園業者向け登録規約',
  customers: '一般のお客様向け注意事項'
};

export const policyVersion = env => env.POLICY_VERSION || null;

export function recordConsent(db, kind, subjectId, version, timestamp) {
  const table = kind === 'contractor' ? 'contractors' : 'consultations';
  return db.prepare(`INSERT INTO policy_consents (kind, subject_id, version, accepted_at)
    SELECT ?, id, ?, ? FROM ${table} WHERE id = ?`).bind(kind, version, timestamp, subjectId);
}

const escape = value => String(value).replace(/[&<>"']/g, character =>
  ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'})[character]);

export async function servePolicy(request, env, url) {
  if (!['GET', 'HEAD'].includes(request.method)) return new Response(null, {status: 405, headers: {Allow: 'GET, HEAD'}});
  const version = policyVersion(env);
  const key = url.pathname.split('/').at(-1);
  if (!Object.hasOwn(policyDocuments, key) || url.pathname !== `/policies/${key}`) return new Response(null, {status: 404});
  const row = version
    ? await env.CONTRACTOR_DB.prepare('SELECT body FROM policy_documents WHERE version = ? AND document = ?').bind(version, key).first()
    : {body: publicPolicyText[key]};
  if (!row) return new Response(null, {status: 404});
  const title = policyDocuments[key];
  const body = `<!doctype html><html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title}｜植木ナビ.com</title>
<style>body{max-width:680px;padding:20px;margin:auto;font:16px/1.7 system-ui,sans-serif;color:#203d30}article{white-space:pre-wrap;overflow-wrap:anywhere}</style>
</head><body><main><a href="/">植木ナビ.com</a><h1>${title}</h1><p>版 ${escape(version || publicPolicyVersion)}</p>
<article>${escape(row.body)}</article>
${['privacy', 'contractors'].includes(key) ? '<p><a href="/contractor-privacy.html">業者登録における個人情報の取り扱い</a></p>' : ''}
${key === 'privacy' && env.MESSAGES_ENABLED === '1' ? '<p><a href="/messages.html#privacy">サイト内メッセージの個人情報の取り扱い</a></p>' : ''}
<p><a href="/operator-intake.html">運営へのお問い合わせ</a> · <a href="mailto:uekinavi.com@gmail.com">メールアプリで連絡</a></p></main></body></html>`;
  return new Response(request.method === 'HEAD' ? null : body,
    {headers: {'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store'}});
}
