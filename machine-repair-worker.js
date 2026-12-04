import {checks} from './machine-repair-checks.js';
import {applicableSymptoms, articles, isolation, machines, machinePowers, makers, models, powers, symptoms} from './machine-repair-data.js';
import {inspectionPictures, manuals} from './machine-repair-manuals.js';

export const repairPath = '/machine-repair';
const articlePath = article => repairPath + '/' + article.slug;
export const repairPaths = [repairPath, ...articles.map(articlePath)];

const title = '造園機械の故障・修理ガイド';
const description = 'チェーンソー、草刈機、ヘッジトリマー、ブロワー、芝刈機、動力噴霧器、バッテリー式造園機械を症状から検索。部品の拡大図で点検・清掃・交換の手順を確認できます。';
const escape = value => String(value).replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[char]);
const link = (label, url) => `<li><a href="${escape(url)}">${escape(label)}</a></li>`;
const ownerKey = (object, value) => Object.hasOwn(object, value) ? value : '';
const safety = '<aside class="safety"><strong>作業前に停止・誤始動防止</strong><p>刃やファンが止まるまで待ち、機種の説明書に従って動力を遮断してください。燃料漏れ・煙・異常振動・安全装置の故障がある場合は使用を中止し、販売店へ。動力噴霧器は残圧処理と薬剤の指定保護具も確認します。</p></aside>';

function form(state) {
  const field = (key, label, choices, prompt, required = false) => `<label for="${key}">${label}<select id="${key}" name="${key}"${required ? ' required' : ''}>
  <option value="">${prompt}</option>${Object.entries(choices).map(([id, name]) =>
    `<option value="${id}"${state[key] === id ? ' selected' : ''}>${escape(name)}</option>`).join('')}</select></label>`;
  const availableSymptoms = state.machine ? applicableSymptoms(state.machine, state.maker, state.power) : symptoms;
  return `<form id="diagnosis" method="get" action="${repairPath}#result">
  ${field('machine', '1. 機械', machines, '機械を選択', true)}
  ${field('symptom', '2. 故障症状', Object.fromEntries(availableSymptoms.map(item => [item.id, item.name])), '症状を選択', true)}
  <details${state.maker || state.power || state.model ? ' open' : ''}>
  <summary>メーカー・型番・動力で絞り込む（任意）</summary>
  <div class="filters">
    ${field('maker', 'メーカー', Object.fromEntries(Object.entries(makers).map(([id, item]) => [id, item.name])), '指定しない')}
    ${field('power', '動力方式', powers, '指定しない')}
    <label for="model">型番<input id="model" name="model" list="models" value="${escape(state.model)}" maxlength="64" placeholder="例 GZ2700T" autocomplete="off" spellcheck="false"></label>
    <datalist id="models"></datalist>
  </div>
  </details>
  <button>図で点検手順を見る</button>
  </form>`;
}

function illustration([name, caption]) {
  const src = '/images/machine-repair/' + name + '.svg';
  return `<figure class="repair-figure">
  <a href="${src}" class="zoom-image" aria-label="${escape(caption)} 拡大" target="_blank" rel="noopener">
    <img src="${src}" alt="${escape(caption)}" width="480" height="216" loading="lazy" decoding="async">
  </a>
  <figcaption><strong>解説イラスト</strong>　${escape(caption)} <span>タップで拡大</span></figcaption>
  </figure>`;
}

function instructions(article) {
  const manual = manuals[article.slug];
  const facts = [
    ['適用範囲', manual.model], ['考えられる原因', manual.causes], ['難易度', manual.level],
    ['作業時間の目安', manual.minutes], ['工具・用品', manual.tools], ['交換部品', manual.parts], ['費用の目安', manual.cost]
  ];
  return `<div class="repair-manual">
    <h3>図で見る点検・修理手順</h3>
    <p><a href="#repair-step-1">STEP 1の図と手順へ</a></p>
    <dl class="repair-facts">${facts.map(([label, value]) => `<div><dt>${label}</dt><dd>${escape(value)}</dd></div>`).join('')}</dl>
    <p>所要時間は掲載工程の編集上の目安です。機種指定の工程は、銘板が対象型番と一致することを確認してから行ってください。</p>
    <nav class="repair-steps-nav" aria-label="点検工程"><ol>${manual.steps.map((step, index) =>
      `<li><a href="#repair-step-${index + 1}">${escape(step.title)}</a></li>`).join('')}</ol></nav>
    ${manual.steps.map((step, index) => `<article class="repair-step" id="repair-step-${index + 1}">
      <h4><span>STEP ${index + 1}</span> ${escape(step.title)}</h4>
      ${step.pictures.map(illustration).join('')}
      <ol>${step.actions.map(action => `<li>${escape(action)}</li>`).join('')}</ol>
      <ul class="source-links">${[step.reference,step.extra].filter(Boolean).map(([label, url]) => link(label, url)).join('')}</ul>
    </article>`).join('')}
    <h3>作業後の確認</h3><p>${escape(manual.verify)}</p>
    <h3>改善しない場合・修理に出す目安</h3><p>${escape(manual.next)}</p>
  </div>`;
}

function diagnostic(result, state, article) {
  const maker = makers[state.maker];
  const model = models.find(item => item.machine === state.machine &&
    (!state.maker || state.maker === 'unknown' || item.maker === state.maker) &&
    (!state.power || item.power === state.power) && item.name === state.model.toUpperCase());
  const matches = articles.filter(item => item.machine === state.machine && item.symptom === result.id &&
    (!item.power || !state.power || item.power === state.power));
  const direct = matches.find(item => item.modelNames ? model && item.modelNames.includes(model.name) :
    !item.maker || item.maker === state.maker);
  const manual = article || direct;
  const example = !manual && matches[0];
  const references = [...result.links];
  if (model) references.unshift([`${model.name}の公式取扱説明書`, model.manual]);
  if (maker?.manual) references.push([`${maker.name}の公式説明書・製品情報`, maker.manual]);
  if (maker?.service) references.push([`${maker.name}の修理相談・販売店`, maker.service]);
  const applicablePowers = state.power ? [state.power] :
    (machinePowers[state.machine] || Object.keys(powers)).filter(power => !result.powers || result.powers.includes(power));
  const picture = ['dull','cutter-stuck','vibration'].includes(result.id) ?
    {chainsaw:'bar-oil', brushcutter:'brush-blade', trimmer:'trimmer-teeth', mower:'mower-blade', blower:'blower-intake', sprayer:'spray-line'}[state.machine] :
    inspectionPictures[result.id];
  const general = `<h3>外観で確認できること</h3>
    ${picture ? illustration([picture,'点検箇所の参考図。実際の位置・形状や取り外し方は型番の取扱説明書を照合してください。']) : ''}
    <ol class="checks">${checks[result.id].map(([finding, action]) =>
      `<li><strong>${escape(finding)}</strong><p>${escape(action)}</p></li>`).join('')}</ol>
    <h3>点検に使うもの</h3><p>${escape(result.parts)}</p>`;
  return `<section id="result" aria-labelledby="result-title">
  <h2 id="result-title">${escape(result.name)}</h2>
  <p>${[machines[state.machine], maker?.name, powers[state.power], state.model].filter(Boolean).map(escape).join(' ／ ')}</p>
  ${state.model && !model ? '<p>入力された型番は機種別手順の対象として照合できませんでした。型番と説明書を確認してください。</p>' : ''}
  ${result.stop ? '<p class="safety"><strong>使用中止</strong>　停止したまま以下を確認してください。</p>' : ''}
  <h3>この機械の停止・遮断方法</h3>
  <ul>${applicablePowers.map(power => `<li><strong>${powers[power]}</strong>　${isolation[power]}</li>`).join('')}</ul>
  ${state.machine === 'mower' ? '<p>電源キーを備える機種はキーも抜きます。</p>' : ''}
  ${state.machine === 'sprayer' ? '<p>停止後、取扱説明書で指定された方法で残圧を抜いてからホースやノズルを点検します。</p>' : ''}
  ${manual ? instructions(manual) : general}
  ${example ? `<details class="model-example"><summary>対象型番の図解を開く — ${escape(manuals[example.slug].model)}</summary>
    ${instructions(example)}<p><a href="${articlePath(example)}">この図解の個別ページを開く</a></p></details>` : ''}
  <h3>作業後・次回の予防</h3><p>${escape(result.prevention)}</p>
  <h3>公式説明書・動画・修理窓口</h3>
  <ul>${[...new Map(references.map(item => [item[1], item])).values()].map(([label, url]) => link(label, url)).join('')}</ul>
  ${maker?.service ? '' : '<p>修理は購入店、または銘板に記載されたメーカーの販売店へ相談してください。</p>'}
  </section>`;
}

export function serveRepair(request, url) {
  if (!['GET', 'HEAD'].includes(request.method)) {
    return new Response(null, {status: 405, headers: {Allow: 'GET, HEAD'}});
  }
  const article = articles.find(item => articlePath(item) === url.pathname);
  if (!article && url.pathname !== repairPath) return new Response(null, {status: 404});
  const query = url.searchParams;
  const state = article ? {...article, model:''} : {
    machine: ownerKey(machines, query.get('machine')), maker: ownerKey(makers, query.get('maker')),
    power: ownerKey(powers, query.get('power')), model:(query.get('model') || '').trim().slice(0,64), symptom:query.get('symptom')
  };
  const result = article ? symptoms.find(item => item.id === article.symptom) :
    applicableSymptoms(state.machine, state.maker, state.power).find(item => item.id === state.symptom);
  const pageTitle = article?.title || title;
  const headers = {'Content-Type': 'text/html; charset=utf-8'};
  if (!article && url.search) {
    headers['X-Robots-Tag'] = 'noindex';
    headers['Cache-Control'] = 'no-store';
  }
  const content = article ? diagnostic(result, state, article) : `<p>${description}</p>` + form(state) +
    (result ? diagnostic(result, state) : url.search ? '<p id="result" role="alert">機械を選び、該当する症状を選択してください。</p>' : '');
  return new Response(request.method === 'HEAD' ? null : `<!doctype html>
<html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escape(pageTitle)}｜植木ナビ.com</title>
<meta name="description" content="${escape(article?.note || description)}">
<link rel="canonical" href="https://uekinavi.com${url.pathname}"><link rel="icon" href="/icon-v16.svg" type="image/svg+xml">
<link rel="stylesheet" href="/machine-repair.css?v=2">
<script type="module" src="/machine-repair.js?v=2"></script></head>
<body><header><a href="/#pro-tools">← 造園業者・職人の方</a></header>
<main><h1>${escape(pageTitle)}</h1>${safety}${content}
${article ? `<p><a href="${repairPath}">機械と症状から別の故障を調べる</a></p>` : ''}
<section><h2>図解マニュアルを機械から選ぶ</h2>
${Object.entries(machines).map(([id, name]) => {
  const group = articles.filter(item => item !== article && item.machine === id);
  return group.length ? `<h3>${name}</h3><ul>${group.map(item => link(item.title, articlePath(item))).join('')}</ul>` : '';
}).join('')}</section>
</main>
<dialog id="repair-zoom" aria-label="拡大イラスト"><form method="dialog"><button autofocus>閉じる</button></form>
<div class="zoom-scroll"><img alt=""></div><p></p></dialog>
</body></html>`, {headers});
}
