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
    if (product.amazon || product.rakuten) {
      node.append(element('p', '広告・アフィリエイトリンク'));
      if (product.amazon) node.append(link('Amazonで購入', product.amazon, true), '　', element('p', 'Amazonのアソシエイトとして、植木ナビ.comは適格販売により収入を得ています。'));
      if (product.rakuten) node.append(link('楽天市場で購入', product.rakuten, true));
    }
    if (!product.rakuten && product.rakutenProductPage) {
      node.append('　', link('楽天市場で価格・取扱店を見る', product.rakutenProductPage));
    } else if (!product.rakuten) {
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
