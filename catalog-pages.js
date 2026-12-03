import './catalog-data.js';
import './catalog-care.js';
import './catalog-photos.js';

const origin = 'https://uekinavi.com';
const {plants, categories, info} = globalThis.plantCatalog;
const byName = new Map(plants.map(plant => [plant[0], plant]));
const plantPath = name => '/plants/' + encodeURIComponent(name);
const escape = value => String(value ?? '').replace(/[&<>"']/g, character =>
  ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'})[character]);

function page(title, description, path, body, schema) {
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
</style>${structured}</head>
<body><main><nav aria-label="パンくず"><a href="/">植木ナビ.com</a> / <a href="/plants">植木図鑑</a></nav>
${body}</main></body></html>`;
}

function photoMarkup(photo, name) {
  if (!photo) return '<p>写真準備中です。</p>';
  const [image, author, license, source, taxon, reference, specimen] = photo;
  const label = specimen ? '標本写真' : reference ? '参考写真' : '写真';
  return `<figure><img src="${escape(image)}" alt="${escape((reference || specimen) ? taxon + 'の' + label : name + 'の写真')}" referrerpolicy="no-referrer">
<figcaption>${escape(label + '（' + taxon + '） · ' + author)}
· <a href="${escape(source)}">出典</a> · <a href="${escape(license)}">ライセンス</a></figcaption></figure>`;
}

function detailPage(plant) {
  const [name, scientific, family] = plant;
  const classification = categories[name];
  const care = globalThis.catalogCare(plant, classification, info[name]?.[0]);
  const photo = globalThis.catalogPhotos[name];
  const reference = info[name]?.[2];
  const taxonomy = [scientific, family, classification].filter(Boolean).map(escape).join(' ｜ ');
  const description = name + '（' + scientific + '）。' + care.description + ' 剪定の目安：' + care.timing;
  const path = plantPath(name);
  return page(name + 'の特徴・剪定時期と手入れ', description, path, `
<article>
<h1>${escape(name)}</h1><p>${taxonomy}</p>
${photoMarkup(photo, name)}
<h2>特徴</h2><p>${escape(care.description)}${reference ? ` <a href="${escape(reference)}">樹種の参考資料</a>` : ''}</p>
<h2>剪定方法と適期</h2><p><strong>${escape(care.timing)}</strong></p>
<p>${escape(care.method)}</p><p>${escape(care.scope)}。地域・品種・その年の生育状況を考慮してください。
<a href="${escape(care.url)}">剪定の参考資料</a></p>
<h2>育て方・消毒・施肥・病害虫</h2>
<p>このページで個別の根拠を確認できた項目を掲載しています。日常の管理は<a href="/#care">今月のお手入れ</a>をご覧ください。</p>
<h2>植木の価格相場</h2>
<p>樹高や鉢・根鉢の大きさ、品種、運搬・植え付けの有無で価格が変わります。この樹種の確認済み相場は準備中です。</p>
</article>
<nav aria-label="庭のお手入れ">
<ul><li><a href="/find-contractors.html">近くの造園業者を探す</a></li>
<li><a href="/consultation.html">お庭の無料相談</a></li>
<li><a href="/products.html?category=%E5%89%AA%E5%AE%9A%E3%81%B0%E3%81%95%E3%81%BF">関連する造園資材・道具</a></li>
<li><a href="/#care">今月のお手入れ</a></li></ul></nav>`, {
    '@context': 'https://schema.org', '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: '植木ナビ.com', item: origin + '/' },
      { '@type': 'ListItem', position: 2, name: '植木図鑑', item: origin + '/plants' },
      { '@type': 'ListItem', position: 3, name, item: origin + path }
    ]
  });
}

function sitemap() {
  const paths = ['/', '/documents', '/find-contractors', '/contractors?view=register', '/plants', ...plants.map(([name]) => plantPath(name))];
  return '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    paths.map(path => '  <url><loc>' + escape(origin + path) + '</loc></url>').join('\n') + '\n</urlset>';
}

export function serveCatalog(request, url) {
  if (!['GET', 'HEAD'].includes(request.method)) return new Response(null, {status: 405, headers: {Allow: 'GET, HEAD'}});
  let body;
  let contentType = 'text/html; charset=utf-8';
  if (url.pathname === '/sitemap.xml') {
    body = sitemap();
    contentType = 'application/xml; charset=utf-8';
  } else if (url.pathname === '/plants') {
    const count = plants.length.toLocaleString('ja-JP');
    body = page('植木図鑑' + count + '件', '植木の和名・学名と特徴、剪定の目安が分かる植木図鑑。', '/plants',
      '<h1>植木図鑑</h1><p>和名で探せる' + count + '件の一覧です。庭木・木本植物の候補を含みます。</p><ul>' +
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
