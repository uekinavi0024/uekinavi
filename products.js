import {productCategories} from './products-data.js';

const category = document.getElementById('category');
const results = document.getElementById('results');
const status = document.getElementById('status');
const productId = new URLSearchParams(location.search).get('id');
for (const value of productCategories) category.add(new Option(value));
category.value = productCategories.includes(new URLSearchParams(location.search).get('category'))
  ? new URLSearchParams(location.search).get('category') : '';

function element(tag, value) {
  const node = document.createElement(tag);
  node.textContent = value;
  return node;
}

function link(label, href, sponsored = false) {
  const node = element('a', label);
  node.href = href;
  if (sponsored) node.rel = 'sponsored nofollow noreferrer';
  return node;
}

async function api(path) {
  const response = await fetch('/api/products/' + path);
  const data = await response.json();
  if (!response.ok) throw new Error(data.error);
  return data;
}

// Rakuten-generated widget supplied by the site operator for the 180 mm product.
const okatsune180Id = '27db60a0-6720-478f-bf2f-000000000008';
const rakutenBase = 'https://hb.afl.rakuten.co.jp/ichiba/5a558103.69c23f2d.5a558104.103256dc/?pc=https%3A%2F%2Fitem.rakuten.co.jp%2Fsugiyama%2F449191%2F';
const widgetOptions = '&link_type=picttext&ut=eyJwYWdlIjoiaXRlbSIsInR5cGUiOiJwaWN0dGV4dCIsInNpemUiOiIyNDB4MjQwIiwibmFtIjoxLCJuYW1wIjoicmlnaHQiLCJjb20iOjEsImNvbXAiOiJkb3duIiwicHJpY2UiOjEsImJvciI6MSwiY29sIjoxLCJiYnRuIjoxLCJwcm9kIjowLCJhbXAiOmZhbHNlfQ';
const rakutenLink = rakutenBase + widgetOptions + '%3D%3D';
const rakutenButton = rakutenBase + '%3Fscid%3Daf_pc_bbtn' + widgetOptions + '==';
const widgetLinkAttributes = 'target="_blank" rel="nofollow sponsored noopener" style="word-wrap:break-word;"';
const priceNotice = '[商品価格に関しましては、リンクが作成された時点と現時点で情報が変更されている場合がございます。]';

function okatsuneWidget() {
  const wrapper = document.createElement('div');
  wrapper.style.overflowX = 'auto';
  wrapper.tabIndex = 0;
  wrapper.setAttribute('role', 'region');
  wrapper.setAttribute('aria-label', '楽天市場の商品写真と購入リンク');
  wrapper.innerHTML = `<table border="0" cellpadding="0" cellspacing="0"><tr><td><div style="border:1px solid #95a5a6;border-radius:.75rem;background-color:#FFFFFF;width:504px;margin:0px;padding:5px;text-align:center;overflow:hidden;"><table><tr><td style="width:240px"><a href="${rakutenLink}" ${widgetLinkAttributes}><img src="https://hbb.afl.rakuten.co.jp/hgb/5a558103.69c23f2d.5a558104.103256dc/?me_id=1180031&item_id=10000186&pc=https%3A%2F%2Fthumbnail.image.rakuten.co.jp%2F%400_mall%2Fsugiyama%2Fcabinet%2Fikou_20100222%2Fimg10033231459_a.jpg%3F_ex%3D240x240&s=240x240&t=picttext" border="0" style="margin:2px" alt="${priceNotice}" title="${priceNotice}"></a></td><td style="vertical-align:top;width:248px;display: block;"><p style="font-size:12px;line-height:1.4em;text-align:left;margin:0px;padding:2px 6px;word-wrap:break-word"><a href="${rakutenLink}" ${widgetLinkAttributes}>岡恒 剪定ばさみ 日本製 180 はさみ【ゆうパケット対応】 剪定 生花鋏</a><br><span >価格：3,630円（税込、送料別)</span> <span style="color:#BBB">(2026/12/4時点)</span></p><div style="margin:10px;"><a href="${rakutenLink}" ${widgetLinkAttributes}><img src="https://static.affiliate.rakuten.co.jp/makelink/rl.svg" style="float:left;max-height:27px;width:auto;margin-top:0" ></a><a href="${rakutenButton}" ${widgetLinkAttributes}><div style="float:right;width:41%;height:27px;background-color:#bf0000;color:#fff!important;font-size:12px;font-weight:500;line-height:27px;margin-left:1px;padding: 0 12px;border-radius:16px;cursor:pointer;text-align:center;"> 楽天で購入 </div></a></div></td></tr></table></div><br><p style="color:#000000;font-size:12px;line-height:1.4em;margin:5px;word-wrap:break-word"></p></td></tr></table>`;
  return wrapper;
}

function card(product, detail = false) {
  const node = document.createElement('article');
  const title = element('h2', product.name);
  if (!detail) title.replaceChildren(link(product.name, '?id=' + product.id));
  node.append(title, element('p', [product.maker, product.model, product.audience].join(' ／ ')));
  if (product.photo) {
    const photo = new Image();
    photo.alt = product.name;
    photo.src = product.photo;
    photo.loading = 'lazy';
    photo.referrerPolicy = 'no-referrer';
    node.append(photo);
  }
  if (!detail) node.append(element('p', product.features));
  if (detail) {
    node.append(element('h3', '特徴'), element('p', product.features),
      element('h3', 'おすすめポイント'), element('p', product.recommendation),
      link('製品情報の出典', product.source));
    const hasWidget = product.id === okatsune180Id && product.source === 'https://item.rakuten.co.jp/sugiyama/449191/';
    if (hasWidget) node.append(element('p', '広告｜楽天アフィリエイト'), okatsuneWidget());
    if (product.amazon || (product.rakuten && !hasWidget)) {
      node.append(element('p', '広告・アフィリエイトリンク'));
      if (product.amazon) node.append(link('Amazonで購入', product.amazon, true), '　', element('p', 'Amazonのアソシエイトとして、植木ナビ.comは適格販売により収入を得ています。'));
      if (product.rakuten && !hasWidget) node.append(link('楽天市場で購入', product.rakuten, true));
    }
    if (!hasWidget && !product.rakuten && product.rakutenProductPage) {
      node.append('　', link('楽天市場で価格・取扱店を見る', product.rakutenProductPage));
    } else if (!hasWidget && !product.rakuten) {
      const query = [product.name, product.model].join(' ');
      node.append('　', link('楽天市場で探す', 'https://search.rakuten.co.jp/search/mall/' + encodeURIComponent(query) + '/'));
    }
  }
  return node;
}

async function refresh() {
  category.disabled = true;
  results.replaceChildren();
  try {
    if (productId) {
      const product = await api(encodeURIComponent(productId));
      document.title = product.name + '｜造園資材・道具｜植木ナビ.com';
      category.parentElement.hidden = true;
      results.append(link('造園資材・道具の一覧へ', '/products.html'), card(product, true));
      status.textContent = '';
    } else {
      const products = await api('list?' + new URLSearchParams({category: category.value}));
      results.append(...products.map(product => card(product)));
      status.textContent = products.length ? '' : 'このカテゴリーの商品は準備中です。';
    }
  } catch (error) {
    status.textContent = error.message;
  } finally {
    category.disabled = false;
  }
}

category.onchange = refresh;
try {
  const config = await api('status');
  if (config.enabled) {
    const disclosure = document.getElementById('disclosure');
    disclosure.textContent = config.affiliateReady
      ? '広告｜このページにはアフィリエイトリンクが含まれる場合があります。'
      : '道具の特徴と選び方を紹介します。価格・在庫は販売店でご確認ください。';
    disclosure.hidden = false;
    document.getElementById('catalog').hidden = false;
    await refresh();
  } else status.textContent = '商品紹介ページは準備中です。';
} catch (error) {
  status.textContent = error.message;
}
