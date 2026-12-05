import {addAnalytics, prunePageViews, recordPageView} from './analytics-worker.js';
import {handleJournalAuth} from './journal-auth.js';
import {handleJournal, handleJournalPreview, flushJournal} from './journal-worker.js';
import {repairPath, serveRepair} from './machine-repair-worker.js';
import {handleMessages, flushMessages} from './messages-worker.js';
import {handleAdminAuth} from './admin-auth-worker.js';
import {flushOperatorMail} from './operator-worker.js';
import {handleProducts} from './products-worker.js';
import {servePolicy} from './policy-worker.js';
import {contractorRegionPaths, contractorRegions, serveContractorRegion} from './local-contractors.js';
import {serveCatalog, contractorPage} from './catalog-pages.js';
import {handleContractors, publicContractor} from './contractor-worker.js';
import {handleConsultation, flushConsultationMail} from './consultation-worker.js';
import {searchWasteFacilities} from './waste-facilities.js';

const plantingEnabled = false;

export default {
async scheduled(controller, env, ctx) {
  ctx.waitUntil(Promise.all([flushConsultationMail(env), flushOperatorMail(env), flushMessages(env)]));
  ctx.waitUntil(prunePageViews(env, controller.scheduledTime));
  if (new Date(controller.scheduledTime).getUTCMinutes() === 0) ctx.waitUntil(flushJournal(env));
},
async fetch(request, env, ctx) {
  const url = new URL(request.url);
  if (url.pathname === "/api/site-page-view") return recordPageView(request, env, url);
  const response = await route(request, env, ctx);
  return env.SITE_ANALYTICS_ENABLED === "1" ? addAnalytics(request, url, response) : response;
}};

async function route(request, env, ctx) {
const url=new URL(request.url);
if (url.hostname === "uekinavi.akira002403.workers.dev" &&
    ["GET", "HEAD"].includes(request.method) && !url.pathname.startsWith("/api/")) {
  url.protocol = "https:";
  url.host = "uekinavi.com";
  return Response.redirect(url, 301);
}
if (url.pathname === repairPath || url.pathname.startsWith(repairPath + "/")) return serveRepair(request, url);
if (url.pathname === "/gardeners" || url.pathname.startsWith("/gardeners/")) {
  try { return await serveContractorRegion(request, env, url); }
  catch { return new Response("地域別の業者一覧を取得できませんでした。", {status: 503}); }
}
if (url.pathname === "/sitemap.xml") {
  try { return serveCatalog(request, url, contractorRegionPaths(await contractorRegions(env))); }
  catch { return new Response(null, {status: 503}); }
}
if (url.pathname === "/plants" || url.pathname.startsWith("/plants/") || url.pathname === "/wood-waste" || url.pathname.startsWith("/wood-waste/") || url.pathname === "/guides" || url.pathname.startsWith("/guides/")) return serveCatalog(request, url);
const profile = /^\/pro\/([a-f0-9-]{36})$/.exec(url.pathname);
if (profile && ["GET", "HEAD"].includes(request.method)) {
  const item = await publicContractor(env, profile[1]);
  if (!item) return new Response("ページが見つかりません。", {status: 404});
  return new Response(request.method === "HEAD" ? null : contractorPage(item, profile[1], env.MESSAGES_ENABLED === "1"), {
    headers: {"Content-Type":"text/html; charset=utf-8", "Cache-Control":"no-store"}
  });
}
if (url.pathname.startsWith("/policies/")) return servePolicy(request, env, url);
const reply=(data,status=200)=>Response.json(data,{status,headers:{"Cache-Control":"no-store"}});
if (url.pathname.startsWith("/api/journal/")) {
  if (env.JOURNAL_ENABLED !== "1") return reply({error:"日々の顧客管理は準備中です。"},503);
  try {
    if (url.pathname.startsWith("/api/journal/auth/")) return await handleJournalAuth(request, env, url);
    if (url.pathname === "/api/journal/owner-preview") return await handleJournalPreview(request, env);
    return await handleJournal(request, env, url);
  }
  catch { return reply({error:"顧客管理を処理できませんでした。時間をおいてお試しください。"},503); }
}
if (url.pathname.startsWith("/api/messages/")) {
  try { return await handleMessages(request, env, ctx, url); }
  catch { return reply({error:"メッセージを処理できませんでした。時間をおいてお試しください。"},503); }
}
if (url.pathname.startsWith("/api/admin-auth/")) {
  try { return await handleAdminAuth(request, env, url); }
  catch { return reply({error:"ログイン処理に失敗しました。時間をおいてお試しください。"},503); }
}
if (url.pathname.startsWith("/api/products/")) {
  try { return await handleProducts(request, env, url); }
  catch { return reply({error:"処理できませんでした。時間をおいてお試しください。"},503); }
}
if(url.pathname.startsWith("/api/contractors/")) {
  try { return await handleContractors(request, env, url); }
  catch { return reply({error:"処理できませんでした。時間をおいてお試しください。"},503); }
}
if(url.pathname.startsWith("/api/garden/")) {
  try { return await handleConsultation(request, env, ctx, url); }
  catch { return reply({error:"処理できませんでした。時間をおいてお試しください。"}, 503); }
}
if(url.pathname==="/api/waste-facilities") return searchWasteFacilities(request,url,reply);
if(url.pathname!=="/api/planting") return env.ASSETS.fetch(request);
if(!plantingEnabled) return reply({error:"植栽イメージは現在お休み中です。"},503);
if(request.method!=="POST") return reply({error:"植栽イメージの作成にはPOSTが必要です"},405);
if(!env.OPENAI_API_KEY||!env.IDENTIFY_ACCESS_CODE) return reply({error:"AIの設定が未完了です"},503);
if(request.headers.get("X-Access-Code")!==env.IDENTIFY_ACCESS_CODE) return reply({error:"アクセスコードが違います"},403);
return generatePlanting(request, env, reply);
}

async function generatePlanting(request, env, reply) {
  const maxBytes = 6_000_000;
  if (Number(request.headers.get('content-length')) > maxBytes) {
    return reply({error: 'AIに送る写真が大きすぎます。'}, 413);
  }

  let input;
  try {
    const raw = await request.text();
    if (raw.length > maxBytes) return reply({error: 'AIに送る写真が大きすぎます。'}, 413);
    input = JSON.parse(raw);
  } catch {
    return reply({error: 'AIに送る写真を読み取れませんでした。'}, 400);
  }

  const {image, plant, scientific, x, y, size} = input ?? {};
  const plantName = /^[\p{L}\p{M}\p{N}・ー（）()×' -]{1,80}$/u;
  const hasScientificName = typeof scientific === 'string' && /^[\p{L}\p{M}\p{N}.×' -]{1,100}$/u.test(scientific);
  const jpegPrefix = 'data:image/jpeg;base64,';
  if (typeof plant !== 'string' || !plantName.test(plant) ||
    ![x, y, size].every(value =>
    Number.isFinite(value) && value >= 0 && value <= 100
  ) || typeof image !== 'string' || !/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(image)) {
    return reply({error: 'AIに送る写真または植木の指定を確認してください。'}, 400);
  }

  let bytes;
  try {
    bytes = Uint8Array.from(atob(image.slice(jpegPrefix.length)), char => char.charCodeAt(0));
  } catch {
    return reply({error: 'AIに送る写真の形式を確認してください。'}, 400);
  }
  if (bytes[0] !== 255 || bytes[1] !== 216 || bytes[2] !== 255) {
    return reply({error: 'AIに送る写真の形式を確認してください。'}, 400);
  }

  const form = new FormData();
  form.set('model', 'gpt-image-2.6-flare');
  form.set('image', new Blob([bytes], {type: 'image/jpeg'}), 'garden.jpg');
  form.set('quality', 'medium');
  form.set('size', 'auto');
  form.set('prompt', [
    '元の庭写真を編集し、指定した植木を地植えしたリアルな完成写真を1枚作る。',
    'カメラ位置、画角、住宅、窓、外構、既存植栽、時間帯を維持し、追加する植木とその自然な影だけを描く。',
    '庭のスナップ写真として写実的に仕上げる。指定樹種に固有の樹形、葉や針葉の付き方、枝ぶり、樹皮を再現する。元写真の遠近感、解像感、光の向きと色を合わせ、幹元に接地影を落とす。手前に柵などがある場合は元写真の前後関係を維持し、木の一部が自然に隠れるようにする。鉢、文字、枠、比較パネルは描かない。',
    `植木は「${plant}」${hasScientificName ? `（学名 ${scientific}）` : ""}。幹元は写真の左から${x}%、上から${y}%付近。植木の幅は写真の短辺の${size}%程度。`,
    '指定位置が舗装や構造物に当たる場合は、元の景色を維持して最寄りの植えられる場所に配置する。'
  ].join('\n'));

  try {
    const response = await fetch('https://api.openai.com/v1/images/edits', {
      method: 'POST',
      headers: {Authorization: 'Bearer ' + env.OPENAI_API_KEY},
      body: form
    });
    const data = await response.json().catch(() => null);
    const image = data?.data?.[0]?.b64_json;
    const code = data?.error?.code;
    if (response.ok && image) return reply({image});
    if (response.status === 429 && code === 'insufficient_quota') {
      return reply({error: 'AI画像生成のAPI利用枠が不足しています。'}, 503);
    }
    if ([401, 403, 404].includes(response.status) || code === 'model_not_found') {
      return reply({error: 'AI画像生成のAPI認証またはモデルの利用権限を確認してください。'}, 503);
    }
    if (response.status === 429) {
      return reply({error: 'AI画像生成の呼び出し上限に達しました。少し時間をおいてお試しください。'}, 503);
    }
    if (!response.ok) {
      return reply({error: `AI画像生成APIでエラーが発生しました（HTTP ${response.status}）。`}, 502);
    }
  } catch {
    return reply({error: 'AI画像生成サービスに接続できませんでした。'}, 502);
  }
  return reply({error: 'AI画像生成APIから完成画像を取得できませんでした。'}, 502);
}
