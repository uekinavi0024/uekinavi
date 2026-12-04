import {repairPaths} from './machine-repair-worker.js';
import {wholesalePrices} from './catalog-market.js';
import {nurseryPrices, nurseryPriceSource, plantPests, pestSource, retailPriceExamples} from './catalog-reference.js';
import {chibaPruning, chibaPruningSource} from './catalog-pruning-months.js';
import {seasonalCare} from './catalog-seasonal.js';
import {guides} from './garden-guides.js';
import {wasteRegions, wasteDetailLabels} from './waste-facilities.js';
import './catalog-data.js';
import './catalog-care.js';
import './catalog-photos.js';

const origin = 'https://uekinavi.com';
const {plants, categories, info} = globalThis.plantCatalog;
const byGenus = Map.groupBy(plants, plant => (plant[1] ?? "").split(" ")[0]);
const byName = new Map(plants.map(plant => [plant[0], plant]));
const calendarNames = [...new Set([...seasonalCare.keys(), ...chibaPruning.keys()])]
  .filter(name => byName.has(name)).sort((left, right) => left.localeCompare(right, 'ja'));
const plantPath = name => '/plants/' + encodeURIComponent(name);
export const escape = value => String(value ?? '').replace(/[&<>"']/g, character =>
  ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'})[character]);

export function page(title, description, path, body, schema, section = ['植木図鑑', '/plants']) {
  const structured = schema
    ? '<script type="application/ld+json">' + JSON.stringify(schema).replace(/</g, '\\u003c') + '</script>'
    : '';
  return `<!doctype html><html lang="ja"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escape(title)}｜植木ナビ.com</title>
<meta name="description" content="${escape(description)}">
<link rel="canonical" href="${escape(origin + path)}">
<link rel="icon" href="/icon-v16.svg">
<style>
body{margin:0;background:#f5f5ed;color:#203d30;font:16px/1.75 system-ui,sans-serif}
main{width:min(100% - 32px,760px);margin:24px auto 48px}
h1{font-size:clamp(1.65rem,6vw,2.5rem);line-height:1.3}
h2{font-size:1.25rem;margin-top:1.65em}
a{color:#27543a;overflow-wrap:anywhere}
nav a,li a{display:inline-block;padding:4px 0}
figure{margin:24px 0}
img{display:block;max-width:100%;max-height:440px;border-radius:12px}
figcaption{font-size:.875rem;margin-top:6px}
.plant-summary{background:#e8f1e5;border:1px solid #d4e3d0;border-radius:12px;padding:12px 16px;margin:16px 0}
.plant-summary p{margin:4px 0}
.photo-status{display:inline-block;padding:2px 8px;background:#e6ede2;border-radius:5px;font-weight:600}
details{margin:16px 0;padding:8px 12px;border:1px solid #d4e3d0;border-radius:10px}
summary{padding:6px 0;cursor:pointer;font-weight:600}
.care-months{display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:8px;padding:0;list-style:none}
.care-months li{border:1px solid #d4e3d0;border-radius:8px;padding:8px}
.care-months span{display:block;margin-top:4px;border-radius:4px;padding:2px 5px}
.care-months .prune{background:#d6eccb}.care-months .feed{background:#f5e8be}
.care-months .plant{background:#e4e1f6}.care-months .watch{background:#f4e3c5}
.care-months .water{background:#d5eaf2}.care-months .avoid{background:#f7ded8}
.detail-links{display:flex;flex-wrap:wrap;gap:4px 16px}
</style>${structured}</head>
<body><main><nav aria-label="パンくず"><a href="/">植木ナビ.com</a> / <a href="${escape(section[1])}">${escape(section[0])}</a></nav>
${body}</main></body></html>`;
}

function photoMarkup(photo, name) {
  if (!photo) return '<p>写真準備中です。</p>';
  const [image, author, license, source, taxon, reference, specimen] = photo;
  const label = specimen ? '標本写真' : reference ? '近縁種の参考写真' : '樹種の写真';
  return `<figure><img src="${escape(image)}" alt="${escape((reference || specimen) ? taxon + 'の' + label : name + 'の写真')}" decoding="async" referrerpolicy="no-referrer">
<figcaption><span class="photo-status">${escape(label)}</span> ${escape('（' + taxon + '） · ' + author)}
· <a href="${escape(source)}">出典</a> · <a href="${escape(license)}">ライセンス</a></figcaption></figure>`;
}

const plantNotes = new Map([
  ['ウメ', {
    location: '花や実を楽しむ庭では日当たりと風通しを確保し、枝が建物や通路に届かない位置を選びます。',
    question: '花を残したいとき、枝はいつ切りますか？',
    answer: '観花が目的なら、前年に伸びた枝の花芽を確認し、混んだ枝は花後に少しずつ整理します。果実を収穫する木は、観賞用と同じ切り方を当てはめず、収穫や仕立ての目的に合わせて判断します。',
    sources: [['仙台市公園緑地協会の庭木の剪定資料', 'https://sendai-green-association.jp/consul/data/niwaki/']]
  }],
  ['ボケ', {
    location: '庭では花が見やすく、花後に手が届く場所を選びます。とげのある枝が通路に出ないように余裕を取ります。',
    question: '冬に枝先をまとめて切ってよいですか？',
    answer: '前年に伸びた枝に花を付けます。春の花を楽しむなら冬に一律で切り詰めず、開花後に混み合う枝から少しずつ整えます。',
    sources: [['花芽の付き方と剪定時期', 'https://sendai-green-association.jp/consul/data/niwaki/']]
  }],
  ['ロウバイ', {
    location: '冬に花の姿や香りを楽しめる位置を選び、作業しやすいよう株の周辺に余裕を取ります。',
    question: '冬に枝が伸びているとき、その場で切ってよいですか？',
    answer: '花芽が付いている枝は先に花を楽しみ、花が終わってから重なる枝を整理します。切る前に残す枝を決めると自然な姿を保ちやすくなります。',
    sources: [['仙台市公園緑地協会の花木の開花習性', 'https://sendai-green-association.jp/consul/data/niwaki/']]
  }],
  ['ハナミズキ', {
    location: '花を楽しむなら、日が当たり、水はけがよく、夏に水やりができる場所を選びます。枝が横に広がるので、外壁や通路までの余裕も確認します。',
    health: '葉に白い粉のような斑が出たら、うどんこ病が疑われます。風通しを遮っている枝や周囲の植栽を確認し、被害が広がる場合は写真を撮って相談してください。',
    question: '毎年剪定する必要がありますか？',
    answer: '自然に樹形が整いやすい庭木です。混み合う枝や突き出た枝を落葉期に必要な分だけ整理します。花芽を残したいときは、切る前に枝先を確認します。',
    sources: [['城陽市の栽培案内', 'https://www.city.joyo.kyoto.jp/cmsfiles/contents/0000010/10114/0515_web.pdf#page=6'], ['つくば市の街路樹維持管理指針', 'https://www.city.tsukuba.lg.jp/material/files/group/130/gairojyunoijikannrisisin.pdf#page=23'], ['植え場所の参考資料', 'https://www.kincho-engei.co.jp/cultivation/detail/5103/']]
  }],
  ['シマトネリコ', {
    location: '日なたから明るい半日陰が候補です。寒さの影響を受けやすいので、冬の風が強い場所では建物や生け垣で風が和らぐ位置を検討します。',
    question: '玄関のすぐ横に植えてもよいですか？',
    answer: '植え付け時は小さくても枝が伸びるので、窓・軒・出入口の位置を確認し、将来も枝の手入れができるスペースを残します。',
    sources: [['日照・植栽条件の参考資料', 'https://www.takamiya.com/garden/plant/toneriko.html']]
  }],
  ['アオダモ', {
    location: '日なたから明るい半日陰が候補です。葉を広げられるスペースを確保し、水はけを確認してから植え付けます。',
    question: '株立ちの幹を全部同じ高さに切ってもよいですか？',
    answer: '自然な樹形を楽しむなら、幹ごとの高さの違いを残し、内側で重なる枝を優先して整えます。全体を低くしたい場合は、残す樹形を造園業者に伝えて相談してください。',
    sources: [['アオダモの栽培と管理の参考資料', 'https://botanica-garden.com/plants/pdkbpe8ayrrccnrjf5ly3mnasz6a6m']]
  }]
]);

const pruningGuides = new Map([
  ['シマトネリコ', [
    '春の遅霜や強い冷え込みが落ち着いてから。窓や軒に枝が触れ始めたら、先に残したい高さと幅を決めます。',
    '枯れ枝、内向きの枝、こすれ合う枝を先に整理します。株立ちは高さの違いを残し、樹冠の外に飛び出す枝は、残したい方向へ伸びる脇枝のところで調整します。',
    '一度で小さくできますか？', '太い幹の途中で一斉に切ると葉の量と樹形が大きく変わります。軽い間引きで納まらないときは、どの幹を残すか決めてから段階的に整えます。',
    '造園業者の剪定事例', 'https://nakajimazouen.jp/blog/works/ash-pruning-202512-kuki/'
  ]],
  ['アオダモ', [
    '晩冬から芽吹き前の軽い整枝が目安です。落葉後は株立ちの骨格が見えるので、切る前に幹の重なりを確認できます。',
    '株の内側で交差してこすれる枝や傷んだ枝を優先します。正面から見て幹の間に空間があるかを確かめ、外へ伸びる枝と高さに変化のある幹を残します。',
    '枝が少ない木も毎年切りますか？', '混み合いや傷みがなければ、自然な枝ぶりを残す選択ができます。道路側など一部だけに問題がある場合は、その方向の枝を中心に考えます。',
    'アオダモの栽培と管理', 'https://botanica-garden.com/plants/pdkbpe8ayrrccnrjf5ly3mnasz6a6m'
  ]],
  ['ソヨゴ', [
    '春の芽吹き前後に、混み合う箇所だけ整えます。赤い実を楽しむなら、実が付く枝を秋に見ておくと切る枝を決めやすくなります。',
    '枯れ枝や交差枝を枝元から少しずつ整理します。実を付ける雌株は、見せたい位置の枝を残し、全面を同じ輪郭に刈り込むのを避けます。',
    '花が咲くのに実が付きません。', 'ソヨゴには雄株と雌株があり、どちらにも花が咲きます。実を付けるのは雌株なので、株の性別と周囲の受粉条件を確認します。',
    'ソヨゴの育て方と雄株・雌株の違い', 'https://lovegreen.net/library/garden-tree/evergreen/p88957/'
  ]],
  ['オリーブ', [
    '強い霜が落ち着いた晩冬〜早春を目安に整えます。収穫を優先するか、玄関や窓まわりをすっきりさせるかで残す枝が変わります。',
    '株元から伸びるひこばえや、樹冠の中へ伸びる枝から整理します。収穫を楽しむ場合は、昨年伸びた枝を一律に切り戻さず、外側の枝も残します。',
    '枝をすかしても実は採れますか？', '樹冠の中へ光が入るように一部を間引き、実を付ける枝を残します。毎年ほとんど結実しない場合は、剪定だけでなく品種の組み合わせも確認してください。',
    '庭木のお手入れ年間カレンダー', 'https://www.senjuzouen.com/tree-care'
  ]],
  ['イロハモミジ', [
    '葉がある夏の終わり〜初秋に、必要な部分を軽く整えるのが一つの目安です。太枝を落とす計画は、樹液が動く時期も含めて別に判断します。',
    '重なってこすれる枝を見て、自然に横へ伸びる枝や葉の層を残します。一律に枝先を切ると、モミジらしい細い枝の流れが失われます。',
    '春に芽吹いた枝を大きく切ってもいいですか？', '芽吹き前後は切り口から樹液が出やすくなります。急ぎでなければ太枝の切除を先送りし、支障のある枝の付け根と太さを先に確認します。',
    '仙台市公園緑地協会の季節別園芸作業', 'https://sendai-green-association.jp/consul/gardening/'
  ]],
  ['キンモクセイ', [
    '花を楽しんでから、秋の花後に軽く整えます。冬の冷え込みが強い場所では、寒さが和らぐ春の整枝も候補です。',
    '外に飛び出す枝は、樹冠の内側の分岐までたどって切る場所を決めます。新しい枝が伸びて花芽ができる夏以降の刈り込みは、花を残したい年には控えます。',
    '生け垣を整えたら秋に花が少なかったのはなぜ？', '花芽ができた後の刈り込みで、枝と一緒に花芽を落とした可能性があります。翌年は、開花直前の刈り込みを避けて変化を見ます。',
    '取手市の花木の剪定資料', 'https://www.city.toride.ibaraki.jp/mizutomidori/shise/machidukuri/kakubusyo/kensetsubu/documents/ryokukagaidorain.pdf#page=17'
  ]],
  ['ハナミズキ', [
    '落葉後は枝の重なりを見つけやすい時期です。春の花を残すため、枝先の丸みのある花芽を切る前に確認します。',
    '横へ自然に伸びる枝を残し、枯れ枝や交差枝を優先して整理します。枝先を揃えるより、外壁や通路に当たる枝を選んで整えます。',
    '枝先の芽を残すべきですか？', '前年に伸びた枝に花が付くので、花を見たい側の芽は残します。届かない場所の枝や太枝を落とす必要があるときは、樹形を残せる位置を業者と相談します。',
    '仙台市公園緑地協会の花芽の資料', 'https://sendai-green-association.jp/consul/data/niwaki/'
  ]],
  ['アジサイ', [
    '一般的なアジサイは前年に伸びた枝にも花芽が付きます。花後に切り戻す場合は早めに行い、翌年の花を見たい枝は冬に深く切りません。',
    '株を維持したい場合は枯れ枝を先に外し、緑の芽がある枝を残します。花がらだけを落とす場合は、花のすぐ下の元気な芽を探して、切りすぎないようにします。',
    'アナベルも同じ切り方ですか？', 'アナベルはその年に伸びる枝に花が付くタイプです。一般的なアジサイと同じ前提で扱わず、品種名を確認して剪定方法を選びます。',
    '英国王立園芸協会のアジサイ類の剪定資料', 'https://www.rhs.org.uk/plants/hydrangea/pruning-guide'
  ]],
  ['サルスベリ', [
    '晩冬〜早春、芽が動き出す前に枝ぶりを確認します。夏の花は、その春から伸びる枝に付きます。',
    '株元のひこばえや交差枝を整理し、滑らかな幹と広がる主枝を残します。枝を短くしたい場合は、春から伸びる枝を見越して、どの方向に伸ばすかを決めます。',
    '毎年、同じ位置まで切り詰めますか？', '庭の広さに余裕があり自然樹形を楽しむなら、問題のある枝を選ぶ程度で構いません。花を咲かせるためだけに毎年同じ位置まで強く切る必要はありません。',
    '仙台市公園緑地協会の開花習性資料', 'https://sendai-green-association.jp/consul/data/niwaki/'
  ]],
  ['サザンカ', [
    '花が終わってから春にかけて整えます。品種によって咲き終わる時期が異なるので、月だけで判断せず、枝に花やつぼみが残っているか見ます。',
    '枝が重なっている内側を見て、不要な枝を付け根から少しずつ間引きます。生け垣でも外側だけを毎回切り揃えず、内側に混み合いがないか確認します。',
    '葉裏に毛虫が集まっています。剪定して大丈夫？', 'チャドクガの可能性があります。接触を避けて作業を中断し、離れた位置から状態を確認します。手が届きにくい範囲にも広がっている場合は業者に相談します。',
    '福岡市植物園の緑の相談', 'https://botanical-garden.city.fukuoka.lg.jp/soudan/'
  ]]
]);

function pruningGuideMarkup(guide) {
  if (!guide) return '';
  const [timing, branches, question, answer, source, href] = guide;
  return `<section aria-labelledby="pruning-guide">
<h3 id="pruning-guide">庭で剪定するときのポイント</h3>
<h4>作業のタイミング</h4><p>${escape(timing)}</p>
<h4>切る枝・残す枝</h4><p>${escape(branches)}</p>
<h4>${escape(question)}</h4><p>${escape(answer)}</p>
<p><a href="${escape(href)}">${escape(source)}</a></p>
</section>`;
}

function notesMarkup(note) {
  if (!note) return '';
  return `<h2>植え付けに適した場所</h2><p>${escape(note.location)}</p>
  ${note.health ? `<h2>病害虫の見分け方</h2><p>${escape(note.health)}</p>` : ''}
  <h2>よくある質問</h2><h3>${escape(note.question)}</h3><p>${escape(note.answer)}</p>
  <ul>${note.sources.map(([label, href]) => `<li><a href="${escape(href)}">${escape(label)}</a></li>`).join('')}</ul>`;
}

function calendarMarkup(renderMonth) {
  return '<ol class="care-months">' + Array.from({length: 12}, (_, index) => {
    const entries = renderMonth(index);
    return `<li><strong>${index + 1}月</strong>${entries || '<span>—</span>'}</li>`;
  }).join('') + '</ol>';
}

function regionalPruningMarkup(regionalPruning) {
  const [pageNumber, months] = regionalPruning;
  const calendar = calendarMarkup(index => {
    const month = months.slice(index * 3, index * 3 + 3);
    return [['P', '剪定', 'prune'], ['L', '軽剪定', 'watch']].map(([symbol, label, style]) => {
      const periods = ['上旬', '中旬', '下旬'].filter((_, period) => month[period] === symbol);
      if (!periods.length) return '';
      return `<span class="${style}">${label}${periods.length === 3 ? '（全月）' : '（' + periods.join('・') + '）'}</span>`;
    }).join('');
  });
  return `<details id="calendar"><summary>月別の剪定カレンダー（千葉市の参考例）</summary>
    <p>千葉市緑化推進協議会の資料に示された時期です。庭木の剪定は、本文にある樹種の性質や、お住まいの地域の芽吹き・開花・落葉を見て判断してください。横線は資料に剪定時期の記載がない月です。</p>
    ${calendar}
    <p><a href="${chibaPruningSource}#page=${pageNumber}">出典・樹木の月別剪定時季</a></p></details>`;
}

function seasonalMarkup(profile) {
  if (!profile) return '';
  const calendar = calendarMarkup(index => profile.months
    .filter(([first, last]) => index + 1 >= first && index + 1 <= last)
    .map(([, , type, label]) => `<span class="${escape(type)}">${escape(label)}</span>`).join(''));
  return `<details id="calendar"><summary>1月〜12月の年間管理カレンダー</summary>
    <p>時期は目安です。開花や芽吹きを見て調整してください。横線は下記資料からこの表に記載した作業がない月です。</p>
    ${calendar}
    <p><strong>剪定回数と避けたい時期</strong>　${escape(profile.pruning)}</p>
    ${profile.growing ? `<p><strong>水やり・施肥・育て方</strong>　${escape(profile.growing)}</p>` : ''}
    ${profile.health ? `<p><strong>病害虫の症状と対処</strong>　${escape(profile.health)}</p>` : ''}
    ${profile.faq ? `<h3>よくある質問</h3><p><strong>${escape(profile.faq[0])}</strong><br>${escape(profile.faq[1])}</p>` : ''}
    <ul>${profile.sources.map(([label, href]) => `<li><a href="${escape(href)}">${escape(label)}</a></li>`).join('')}</ul>
    </details>`;
}

const gardenCheck = [
  '雪・霜による傷みを観察', '冬の傷みを観察', '芽の動きを観察',
  '新芽と植え付け後の乾きを確認', '新芽・葉の食べ跡を見る', '雨後に水がたまるか確認',
  '土の乾きと葉のしおれを確認', '鉢・植え付け直後の水切れを確認', '夏に傷んだ葉や枝を確認',
  '葉色・枝の変化を観察', '風で緩んだ支柱を確認', '寒風や霜による傷みを観察'
];

function inspectionCalendarMarkup() {
  return `<details id="calendar"><summary>1月〜12月の庭木点検カレンダー</summary>
    <p>庭で栽培している株に使える一般的な点検表です。樹種別の剪定・施肥・防除の時期は、生育環境と個別資料を確認してください。</p>
    ${calendarMarkup(index => `<span class="watch">${gardenCheck[index]}</span>`)}
    <p><a href="/guides/garden-tree-care">水やり・肥料・病害虫の確認方法</a></p></details>`;
}

function nurseryPriceMarkup(name) {
  const entry = nurseryPrices.get(name);
  if (!entry) return '';
  const [specification, price] = entry;
  return `<p>2025年の注文資料の参考価格　${escape(specification)}で税込${price.toLocaleString('ja-JP')}円。価格や在庫は販売先にご確認ください。<a href="${nurseryPriceSource}">果樹苗木一覧の出典</a></p>`;
}

function wholesalePriceMarkup(name) {
  const entry = wholesalePrices.get(name);
  if (!entry) return '';
  const [low, high, quantity, days, sources] = entry;
  const price = low === high ? low.toLocaleString('ja-JP') : low.toLocaleString('ja-JP') + '〜' + high.toLocaleString('ja-JP');
  return `<details><summary>植木の卸売市場での取引例</summary>
    <p>2026年の奈良県花き植木農業協同組合のセリ結果。該当する${days}開催日で計${quantity.toLocaleString('ja-JP')}点の取引があり、開催日別の平均単価は${price}円でした。樹高や仕立ての内訳は資料に記載がありません。家庭向けの購入価格や植え付け費用は、規格と配送条件をそろえて販売店へ確認してください。</p>
    <p>${sources.map(([date, url]) => `<a href="${escape(url)}">${escape(date)}の市況資料</a>`).join(' ・ ')} ・ <a href="https://narakaki.or.jp/category/uekipdf/">植木市況情報</a></p></details>`;
}

function pestMarkup(name) {
  const pest = plantPests.get(name);
  if (!pest) return '';
  const [label, timing, symptoms] = pest;
  return `<h3>${escape(label)}</h3><p>発生時期の目安（関東以西の資料）　${escape(timing)}</p>
    <p>${escape(symptoms)}</p><p><a href="${pestSource}">環境省掲載の樹木等の病害虫防除資料</a></p>`;
}

function detailPage(plant) {
  const [name, scientific, family] = plant;
  const classification = categories[name];
  const care = globalThis.catalogCare(plant, classification, info[name]?.[0]);
  const photo = globalThis.catalogPhotos[name];
  const reference = info[name]?.[2];
  const pruningGuide = pruningGuides.get(name);
  const seasonal = seasonalCare.get(name);
  const regionalPruning = chibaPruning.get(name);
  const retailPrice = seasonal?.price ?? retailPriceExamples.get(name);
  const taxonomy = [scientific, family, classification].filter(Boolean).map(escape).join(' ｜ ');
  const description = name + '（' + scientific + '）。' + care.description + ' 剪定の目安：' + care.timing;
  const path = plantPath(name);
  const genus = scientific?.split(' ')[0];
  const relatives = genus ? (byGenus.get(genus) ?? []).filter(record => record[0] !== name).slice(0, 4) : [];
  return page(name + (pruningGuide || seasonal ? 'の剪定時期と剪定方法' : 'の特徴・剪定時期と手入れ'), description, path, `
<article>
<h1>${escape(name)}</h1><p>${taxonomy}</p>
<div class="plant-summary"><p><strong>剪定の目安</strong>　${escape(care.timing)}</p><p><small>${escape(care.scope)}</small></p></div>
<nav class="detail-links" aria-label="このページの内容"><a href="#features">特徴</a><a href="#pruning">剪定時期・方法</a><a href="#care-details">育て方・病害虫</a><a href="#cost">費用</a><a href="#calendar">月別カレンダー</a></nav>
${photoMarkup(photo, name)}
<h2 id="features">特徴</h2><p>${escape(care.description)}${reference ? ` <a href="${escape(reference)}">樹種の参考資料</a>` : ''}</p>
<h2 id="pruning">剪定方法と適期</h2><p><strong>${escape(care.timing)}</strong></p>
<p>${escape(care.method)}</p><p>${escape(care.scope)}。地域・品種・その年の生育状況を考慮してください。
<a href="${escape(care.url)}">剪定の参考資料</a></p>
${pruningGuideMarkup(pruningGuide)}
${seasonal ? seasonalMarkup(seasonal) : regionalPruning ? regionalPruningMarkup(regionalPruning) : inspectionCalendarMarkup()}
<div id="care-details">${plantNotes.has(name) ? `<details><summary>育て方・病害虫・よくある質問</summary>${notesMarkup(plantNotes.get(name))}</details>` : ''}</div>
<h2>水やり・施肥と病害虫の確認</h2>
${pestMarkup(name)}
<p>水切れの確認、肥料を与える前の判断、葉や幹の症状の調べ方は<a href="/guides/garden-tree-care">庭木のお手入れガイド</a>をご覧ください。</p>
<h2 id="cost">庭木の剪定料金と植木の購入価格</h2>
<p>剪定料金は樹高や枝の広がり、搬出経路で変わります。<a href="/guides/tree-pruning-prices">剪定料金の見方と見積もりの比較方法</a>を確認できます。</p>
<p>樹高や鉢・根鉢の大きさ、品種、運搬・植え付けの有無で価格が変わります。</p>
${nurseryPriceMarkup(name)}
${wholesalePriceMarkup(name)}
${retailPrice ? `<p>${escape(retailPrice[0])} <a href="${escape(retailPrice[1])}">価格の出典</a>（2026年12月4日参照）</p>` : ''}
${relatives.length ? '<h2>同じ属の植木</h2><ul>' + relatives.map(([related]) =>
  `<li><a href="${plantPath(related)}">${escape(related)}</a></li>`).join('') + '</ul>' : ''}
</article>
<nav aria-label="庭のお手入れ">
<ul><li><a href="/find-contractors.html">近くの造園業者を探す</a></li>
<li><a href="/consultation.html">お庭の無料相談</a></li>
<li><a href="/products.html?category=%E5%89%AA%E5%AE%9A%E3%81%B0%E3%81%95%E3%81%BF">関連する造園資材・道具</a></li>
<li><a href="/#care">今月のお手入れ</a></li><li><a href="/guides/tree-pruning-prices">剪定料金の見方と見積もりの比べ方</a></li></ul></nav>`, {
    '@context': 'https://schema.org', '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: '植木ナビ.com', item: origin + '/' },
      { '@type': 'ListItem', position: 2, name: '植木図鑑', item: origin + '/plants' },
      { '@type': 'ListItem', position: 3, name, item: origin + path }
    ]
  });
}

export function contractorPage(item, id, messagesEnabled) {
  const path = '/pro/' + id;
  const avatar = item.avatar ? '/api/contractors/directory/' + id + '/avatar' : '/icon-v16.svg';
  const phone = item.phone?.replace(/[^+0-9]/g, '');
  return page(item.company, `${item.prefecture}${item.municipality}の造園業者。対応地域・仕事内容・お問い合わせ先を確認できます。`, path,
    `<article><h1><img src="${escape(avatar)}" width="48" height="48" alt="" style="display:inline-block;vertical-align:middle;object-fit:cover;border-radius:50%;margin-inline-end:8px">${escape(item.company)}</h1>
    <p>所在地：${escape(item.prefecture + item.municipality)}</p>
    <p>対応地域：${escape(item.areas.join('、'))}</p>
    <p>仕事内容：${escape(item.services.join('、'))}</p>
    ${item.intro ? `<p style="white-space:pre-wrap">${escape(item.intro)}</p>` : ''}
    ${phone ? `<p><a href="tel:${escape(phone)}">電話で問い合わせる ${escape(item.phone)}</a></p>` : ''}
    ${item.publicEmail ? `<p><a href="mailto:${escape(item.publicEmail)}">メールで問い合わせる</a></p>` : ''}
    ${item.instagram ? `<p><a href="${escape(item.instagram)}" target="_blank" rel="noopener noreferrer">Instagramを見る</a></p>` : ''}
    ${item.website ? `<p><a href="${escape(item.website)}" target="_blank" rel="noopener noreferrer">ホームページを見る</a></p>` : ''}
    ${messagesEnabled ? `<p><a href="/messages.html?contractor=${escape(id)}">メッセージで相談する</a></p>` : ''}
    <p><a href="/operator-intake.html?contractor=${escape(id)}">この業者への依頼を送る</a></p></article>`,
    null, ['造園業者を探す', '/find-contractors']);
}

const regions = wasteRegions();
const wastePath = name => '/wood-waste/' + encodeURIComponent(name);
const wasteSection = ['木くず処分場一覧', '/wood-waste'];
const shizuokaPath = wastePath('静岡県') + '/' + encodeURIComponent('静岡市');
const cityWasteGuides = [
  ['福井県', '福井市', '福井市の剪定枝・木くずの出し方', 'https://www.city.fukui.lg.jp/kurasi/kankyo/kgomi/kikuzu.html', '家庭の剪定枝は大きさで市の持込先が変わります。直径10cm超の枝、長さ2m超の枝、根や切り株は市の処理施設では扱わないため、民間の処理業者に相談します。事業で出たものは、搬入先に発生経緯を伝えて受入条件をご確認ください。'],
  ['京都府', '京都市', '京都市の事業系剪定枝のリサイクル案内', 'https://www.city.kyoto.lg.jp/kankyo/page/0000147833.html', '京都市の資料では、施設に搬入する前に、剪定枝や刈草などを品目ごとに分け、石やビニールを取り除くよう案内しています。料金や予約の要否は施設にご確認ください。'],
  ['徳島県', '徳島市', '徳島市の一般廃棄物再生利用業指定業者一覧', 'https://www.city.tokushima.tokushima.jp/smph/kurashi/recycle/gomi/kyoka/gomikyoka_recycle.html', '剪定枝、根株、刈草は施設によって受入条件が異なります。徳島県は事業系一般廃棄物の扱いを事業所のある市町村に確認するよう案内しています。']
];
const cityWastePath = (prefecture, city) => wastePath(prefecture) + '/' + encodeURIComponent(city);
const wasteProLinks = '<p><a href="/documents">造園の見積書・請求書を無料作成</a> · <a href="/contractors?view=register">造園業者の無料登録</a></p>';
const shizuokaGuide = 'https://www.city.shizuoka.lg.jp/s7948/s012569.html';

function wasteFacilityMarkup(facility) {
  const map = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(facility.address);
  const phone = facility.phone?.replace(/[^+0-9]/g, '');
  return `<li><strong>${escape(facility.name)}</strong><br>${escape(facility.address)}<br>
    ${phone ? `<a href="tel:${escape(phone)}">${escape(facility.phone)}</a> · ` : ''}
    <a href="${escape(map)}">地図</a> · <a href="${escape(facility.source)}">出典</a>
    ${wasteDetailLabels.filter(([key]) => facility[key]).map(([key, label]) =>
      `<br>${label}　${escape(facility[key])}`).join('')}
    ${facility.detailsSource ? `<br><a href="${escape(facility.detailsSource)}">詳細の出典</a>` : ''}
    <br><small>資料の確認日 ${escape(facility.checkedAt)}</small></li>`;
}

function shizuokaWastePage() {
  const facilities = regions.find(region => region.name === '静岡県').facilities.filter(facility => facility.municipality === '静岡市');
  return page('静岡市の剪定枝・木くず処分場',
    '静岡市内の木くず処分場の住所・地図・問い合わせ先と、搬入できる枝の太さや長さの目安を掲載します。', shizuokaPath,
    `<h1>静岡市の剪定枝・木くず処分場</h1>
    <p>静岡市の資料に掲載された、市内で発生した事業系一般廃棄物の木くずを再生利用する施設を${facilities.length}件掲載しています。</p>
    <p>市の資料では、草だけの搬入や、ひも・ビニールなどの異物混入は不可です。個人の持ち込み、根株、搬入時間と料金は各施設にご確認ください。</p>
    <ul>${facilities.map(wasteFacilityMarkup).join('')}</ul>
    <p><a href="${escape(shizuokaGuide)}">静岡市の許可業者・木くずの処理案内</a></p>
    <p><a href="${wastePath('静岡県')}">静岡県の木くず処分場一覧</a></p>${wasteProLinks}`,
    {'@context':'https://schema.org','@type':'BreadcrumbList',itemListElement:[
      {'@type':'ListItem',position:1,name:wasteSection[0],item:origin+wasteSection[1]},
      {'@type':'ListItem',position:2,name:'静岡県の木くず処分場一覧',item:origin+wastePath('静岡県')},
      {'@type':'ListItem',position:3,name:'静岡市の木くず処分場',item:origin+shizuokaPath}
    ]}, wasteSection);
}


function cityWastePage([prefecture, city, label, source, notes]) {
  const facilities = regions.find(region => region.name === prefecture).facilities
    .filter(facility => facility.municipality === city);
  const title = city + 'の剪定枝・木くず処分場';
  return page(title, `${city}の剪定枝・木くず処分場${facilities.length}件。所在地・地図と、公表されている持ち込み条件を掲載しています。`,
    cityWastePath(prefecture, city), `<h1>${title}</h1><p>${escape(notes)}</p>
    <p><a href="${escape(source)}">${escape(label)}</a></p>
    <ul>${facilities.map(wasteFacilityMarkup).join('')}</ul>
    <p><a href="${wastePath(prefecture)}">${escape(prefecture)}の木くず処分場一覧</a></p>${wasteProLinks}`, null, wasteSection);
}

function wastePage(region) {
  if (!region) return page('木くず処分場を都道府県から探す',
    '木くず処分場の施設名、所在地、電話、出典を地域別に確認できます。', '/wood-waste',
    '<h1>木くず処分場を都道府県から探す</h1><ul>' +
    regions.map(({name, facilities}) => `<li><a href="${wastePath(name)}">${escape(name)}の木くず処分場（${facilities.length}件）</a></li>`).join('') +
    '</ul><p><a href="/#waste">市町村名で検索する</a> · <a href="/guides/disposing-of-pruning-waste">剪定枝・伐採木の処分先の調べ方</a></p>' + wasteProLinks, null, wasteSection);

  const {name, facilities} = region;
  const groups = Map.groupBy(facilities, facility => facility.municipality);
  const listings = [...groups].map(([municipality, localFacilities]) =>
    `<section><h2>${escape(municipality)}</h2>
    ${name === '静岡県' && municipality === '静岡市' ? `<p><a href="${shizuokaPath}">静岡市の木くず処分場と持ち込み条件</a></p>` : ''}
    ${cityWasteGuides.some(([prefecture, city]) => prefecture === name && city === municipality)
      ? `<p><a href="${cityWastePath(name, municipality)}">${escape(municipality)}の剪定枝・木くず持ち込み案内</a></p>` : ''}
    <ul>${localFacilities.map(wasteFacilityMarkup).join('')}</ul></section>`).join('');
  const title = name + 'の木くず処分場一覧';
  const path = wastePath(name);
  return page(title, `${name}の木くず処分場${facilities.length}件。市町村ごとに施設名・住所・電話番号・地図・出典を掲載しています。`,
    path, `<h1>${escape(title)}</h1><p>${facilities.length}件を市町村別に掲載しています。</p>
    <p>剪定枝・伐採木・根株の受入可否、一般の方の持ち込み、営業時間、料金は搬入前に施設へ確認してください。</p>
    ${listings}<p><a href="/#waste">木くず処分場検索</a></p>${wasteProLinks}`, {
      '@context': 'https://schema.org', '@type': 'BreadcrumbList',
      itemListElement: [
        {'@type': 'ListItem', position: 1, name: '植木ナビ.com', item: origin + '/'},
        {'@type': 'ListItem', position: 2, name: wasteSection[0], item: origin + '/wood-waste'},
        {'@type': 'ListItem', position: 3, name: title, item: origin + path}
      ]
    }, wasteSection);
}

function sitemap(regionalContractorPaths) {
  const paths = ['/', '/documents', '/find-contractors', '/contractors?view=register', '/plants', '/wood-waste', '/guides',
    ...repairPaths, ...regionalContractorPaths, ...guides.map(({slug}) => '/guides/' + slug), shizuokaPath,
    ...cityWasteGuides.map(([prefecture, city]) => cityWastePath(prefecture, city)),
    ...regions.map(region => wastePath(region.name)), ...plants.map(([name]) => plantPath(name))];
  return '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    paths.map(path => '  <url><loc>' + escape(origin + path) + '</loc></url>').join('\n') + '\n</urlset>';
}

export function serveCatalog(request, url, regionalContractorPaths = []) {
  if (!['GET', 'HEAD'].includes(request.method)) return new Response(null, {status: 405, headers: {Allow: 'GET, HEAD'}});
  let body;
  let contentType = 'text/html; charset=utf-8';
  if (url.pathname === '/sitemap.xml') {
    body = sitemap(regionalContractorPaths);
    contentType = 'application/xml; charset=utf-8';
  } else if (url.pathname === '/guides' || url.pathname.startsWith('/guides/')) {
    const section = ['庭のお手入れガイド', '/guides'];
    if (url.pathname === '/guides') {
      body = page(section[0], '庭木のお手入れや剪定枝の処分、造園業者への相談に役立つガイドです。', '/guides',
        '<h1>庭のお手入れガイド</h1><ul>' + guides.map(guide =>
          `<li><a href="/guides/${guide.slug}">${escape(guide.title)}</a></li>`).join('') + '</ul>', null, section);
    } else {
      const guide = guides.find(item => '/guides/' + item.slug === url.pathname);
      if (!guide) return new Response('ページが見つかりません。', {status: 404});
      body = page(guide.title, guide.description, url.pathname,
        `<article><h1>${escape(guide.title)}</h1><p>${escape(guide.description)}</p>` +
        guide.sections.map(([title, paragraph]) => `<h2>${escape(title)}</h2><p>${escape(paragraph)}</p>`).join('') +
        '<h2>参考資料・関連ページ</h2><ul>' + guide.links.map(([label, href]) =>
          `<li><a href="${escape(href)}">${escape(label)}</a></li>`).join('') + '</ul></article>', {
          '@context': 'https://schema.org', '@type': 'Article', headline: guide.title, description: guide.description,
          mainEntityOfPage: origin + url.pathname,
          publisher: {'@type': 'Organization', name: '植木ナビ.com', url: origin + '/'}
        }, section);
    }
  } else if (url.pathname === '/wood-waste') {
    body = wastePage();
  } else if (url.pathname === shizuokaPath) {
    body = shizuokaWastePage();
  } else if (url.pathname.startsWith('/wood-waste/')) {
    const cityGuide = cityWasteGuides.find(([prefecture, city]) => cityWastePath(prefecture, city) === url.pathname);
    if (cityGuide) return new Response(request.method === 'HEAD' ? null : cityWastePage(cityGuide),
      {headers: {'Content-Type': contentType, 'Cache-Control': 'public, max-age=300'}});
    const region = regions.find(item => wastePath(item.name) === url.pathname);
    if (!region) return new Response('ページが見つかりません。', {status: 404});
    body = wastePage(region);
  } else if (url.pathname === '/plants') {
    const count = plants.length.toLocaleString('ja-JP');
    body = page('植木図鑑' + count + '件', '植木の和名・学名と特徴、剪定の目安が分かる植木図鑑。', '/plants',
      '<h1>植木図鑑</h1><h2>よく植えられる庭木の剪定ガイド</h2><ul>' +
      [...new Set([...seasonalCare.keys(), ...pruningGuides.keys()])].filter(name => byName.has(name)).map(name => '<li><a href="' + plantPath(name) + '">' + escape(name) + 'の剪定時期と切り方</a></li>').join('') +
      '</ul><details><summary>樹種別の月別カレンダーがある植木 ' + calendarNames.length + '種</summary><ul>' +
      calendarNames.map(name => '<li><a href="' + plantPath(name) + '#calendar">' + escape(name) + '</a></li>').join('') +
      '</ul></details><h2>全種類の名前一覧</h2><p><a href="/#book">写真・特徴・剪定時期を見比べながら探す</a></p><p>和名で探せる' + count + '件の一覧です。庭木・木本植物の候補を含みます。</p><ul>' +
      plants.map(([name]) => '<li><a href="' + plantPath(name) + '">' + escape(name) + '</a></li>').join('') + '</ul>');
  } else {
    let name;
    try { name = decodeURIComponent(url.pathname.slice('/plants/'.length).replace(/\/$/, '')); }
    catch { return new Response('ページが見つかりません。', {status: 404}); }
    if (!name) return Response.redirect(new URL('/plants', url), 308);
    const plant = byName.get(name);
    if (!plant) return new Response('ページが見つかりません。', {status: 404});
    if (url.pathname !== plantPath(name)) return Response.redirect(new URL(plantPath(name), url), 308);
    body = detailPage(plant);
  }
  return new Response(request.method === 'HEAD' ? null : body,
    {headers: {'Content-Type': contentType, 'Cache-Control': 'public, max-age=300'}});
}
