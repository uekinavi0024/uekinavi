import {checks} from './machine-repair-checks.js';
import {applicableSymptoms, articles, isolation, machines, makers, models, powers, symptoms} from './machine-repair-data.js';

export const repairPath = '/machine-repair';
export const repairPaths = [repairPath, ...articles.map(({slug}) => repairPath + '/' + slug)];

const title = '造園機械の故障・修理ガイド';
const description = 'チェーンソー、ブロワー、ヘッジトリマー、草刈機の症状から、安全な点検方法とメーカー公式の説明書・修理窓口を探せます。';
const escape = value => String(value).replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[char]);
const link = (label, url) => `<li><a href="${escape(url)}">${escape(label)}</a></li>`;
const safety = '<aside class="safety"><strong>異常を感じたら作業を止める</strong><p>燃料漏れ・煙・異常振動・安全装置の故障がある場合は使用を中止してください。点検は動力を遮断し、可動部の停止を確認してから行います。機種の取扱説明書を優先し、燃料系・電装・安全装置の分解や調整は販売店に依頼してください。</p></aside>';

function form(state) {
  const field = (key, label, choices, prompt) => `<label for="${key}">${label}<select id="${key}" name="${key}" required>
  <option value="">${prompt}</option>${Object.entries(choices).map(([id, name]) =>
    `<option value="${id}"${state[key] === id ? ' selected' : ''}>${escape(name)}</option>`).join('')}</select></label>`;
  return `<form id="diagnosis" method="get" action="${repairPath}#result">
  ${field('machine', 'STEP 1　機械', machines, '機械を選択')}
  ${field('maker', 'STEP 2　メーカー', Object.fromEntries(Object.entries(makers).map(([id, item]) => [id, item.name])), 'メーカーを選択')}
  ${field('power', 'STEP 3　動力方式', powers, '動力方式を選択')}
  <label for="model">STEP 4　型番（任意）<input id="model" name="model" list="models" value="${escape(state.model)}" maxlength="64" placeholder="機械の銘板にある型番" autocomplete="off" spellcheck="false"></label>
  <datalist id="models"></datalist>
  ${field('symptom', 'STEP 5　症状', Object.fromEntries(symptoms.map(item => [item.id, item.name])), '症状を選択')}
  <button>点検方法を見る</button>
  </form>`;
}

function diagnostic(result, state, article) {
  const maker = makers[state.maker];
  const model = models.find(item => item.machine === state.machine && item.maker === state.maker &&
    item.power === state.power && item.name === state.model.toUpperCase());
  const references = [...result.links];
  if (model) references.unshift([`${model.name}の公式取扱説明書`, model.manual]);
  if (maker?.manual) references.push([`${maker.name}の公式説明書・製品情報`, maker.manual]);
  if (maker?.service) references.push([`${maker.name}の修理相談・販売店`, maker.service]);
  const related = articles.find(item => item.machine === state.machine && item.symptom === result.id &&
    (!item.maker || item.maker === state.maker) && (!item.power || item.power === state.power));
  return `<section id="result" aria-labelledby="result-title">
  <h2 id="result-title">${escape(result.name)}</h2>
  ${state.machine ? `<p>${[machines[state.machine], maker?.name, powers[state.power], state.model].filter(Boolean).map(escape).join(' ／ ')}</p>` : ''}
  ${state.model && !model ? '<p>入力した型番の公式説明書は、下のメーカー情報からお探しください。この診断には一般的な点検を表示しています。</p>' : ''}
  ${result.stop ? '<p class="safety"><strong>使用中止</strong>　復旧を急がず、以下の修理判断を確認してください。</p>' : ''}
  <h3>点検前の電源遮断</h3>
  ${state.power ? `<p>${isolation[state.power]}</p>` : `<ul>${Object.entries(isolation).map(([id, step]) => `<li><strong>${powers[id]}</strong>　${step}</li>`).join('')}</ul>`}
  <h3>どの状態に当てはまる？</h3>
  <ol class="checks">${checks[result.id].map(([finding, action]) =>
    `<li><strong>${escape(finding)}</strong><p>${escape(action)}</p></li>`).join('')}</ol>
  ${article ? `<h3>機種・症状別の補足</h3><p>${escape(article.note)}</p>` : ''}
  <h3>点検に使うもの</h3><p>${escape(result.parts)}</p>
  <h3>作業後・次回の予防</h3><p>${escape(result.prevention)}</p>
  <h3>公式説明書・動画・修理窓口</h3>
  <ul>${[...new Map(references.map(item => [item[1], item])).values()].map(([label, url]) => link(label, url)).join('')}</ul>
  ${maker?.service ? '' : '<p>修理は購入店、または銘板に記載されたメーカーの販売店へ相談してください。</p>'}
  ${related && !article ? `<p><a href="${repairPath}/${related.slug}">${escape(related.title)}</a></p>` : ''}
  </section>`;
}

export function serveRepair(request, url) {
  if (!['GET', 'HEAD'].includes(request.method)) {
    return new Response(null, {status: 405, headers: {Allow: 'GET, HEAD'}});
  }
  const article = articles.find(item => repairPath + '/' + item.slug === url.pathname);
  if (!article && url.pathname !== repairPath) return new Response(null, {status: 404});
  const query = url.searchParams;
  const state = {
    machine: article?.machine || query.get('machine'),
    maker: article ? article.maker : query.get('maker'),
    power: article ? article.power : query.get('power'),
    model: article ? '' : (query.get('model') || '').trim().slice(0, 64),
    symptom: article?.symptom || query.get('symptom')
  };
  const valid = Object.hasOwn(machines, state.machine) && Object.hasOwn(makers, state.maker) && Object.hasOwn(powers, state.power);
  const result = article ? symptoms.find(item => item.id === article.symptom) :
    valid && applicableSymptoms(state.machine, state.maker, state.power).find(item => item.id === state.symptom);
  const pageTitle = article?.title || title;
  const headers = {'Content-Type': 'text/html; charset=utf-8'};
  if (url.search) headers['X-Robots-Tag'] = 'noindex';
  const content = article ? diagnostic(result, state, article) : descriptionParagraph() + form(state) +
    (result ? diagnostic(result, state) : url.search ? '<p id="result" role="alert">機械・メーカー・動力方式を選び、該当する症状を選択してください。</p>' : '');
  return new Response(request.method === 'HEAD' ? null : `<!doctype html>
<html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escape(pageTitle)}｜植木ナビ.com</title>
<meta name="description" content="${escape(article?.note || description)}">
<link rel="canonical" href="https://uekinavi.com${url.pathname}"><link rel="icon" href="/icon-v16.svg" type="image/svg+xml">
<link rel="stylesheet" href="/machine-repair.css">
${article ? '' : '<script type="module" src="/machine-repair.js"></script>'}</head>
<body><header><a href="/#pro-tools">← 造園業者・職人の方</a></header>
<main><h1>${escape(pageTitle)}</h1>${safety}${content}
${article ? `<p><a href="${repairPath}">機械と症状から診断する</a></p>` : ''}
<section><h2>よくある故障の詳しいガイド</h2><ul>${articles.filter(item => item !== article).map(item => link(item.title, repairPath + '/' + item.slug)).join('')}</ul></section>
</main></body></html>`, {headers});
}

function descriptionParagraph() {
  return `<p>${description} 型番は省略できます。メーカーが分からないときは「メーカー不明」を選んでください。</p>`;
}
