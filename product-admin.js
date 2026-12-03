import {productCategories, productAudiences} from './products-data.js';

const auth = document.getElementById('auth');
const editor = document.getElementById('editor');
const form = document.getElementById('product');
const selection = document.getElementById('selection');
const archive = document.getElementById('archive');
const status = document.getElementById('status');
let secret = '';
let products = [];

for (const [field, values] of [['category', productCategories], ['audience', productAudiences]]) {
  for (const value of values) form.elements[field].add(new Option(value));
}

async function api(payload) {
  const response = await fetch('/api/products/admin', {
    method: payload ? 'POST' : 'GET',
    headers: {Authorization: 'Bearer ' + secret, ...(payload && {'Content-Type': 'application/json'})},
    body: payload && JSON.stringify(payload)
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error);
  return data;
}

function showSelected() {
  const product = products.find(item => item.id === selection.value);
  form.reset();
  if (product) for (const field of form.elements) {
    if (!field.name) continue;
    if (field.type === 'checkbox') field.checked = product[field.name] === true;
    else field.value = product[field.name] ?? '';
  }
  archive.hidden = !product;
}

async function load(id = '') {
  products = await api();
  selection.replaceChildren(new Option('新規追加', ''),
    ...products.map(product => new Option(product.name + (product.published ? '' : '（下書き）'), product.id)));
  selection.value = id;
  editor.hidden = false;
  showSelected();
}

async function run(button, action) {
  button.disabled = true;
  try {
    await action();
  } catch (error) {
    status.textContent = error.message;
  } finally {
    button.disabled = false;
  }
}

auth.onsubmit = event => {
  event.preventDefault();
  const entered = auth.elements.secret.value.trim();
  auth.reset();
  void run(event.submitter, async () => {
    editor.hidden = true;
    secret = entered;
    try {
      await load();
      status.textContent = '';
    } catch (error) {
      secret = '';
      throw error;
    }
  });
};

selection.onchange = showSelected;
form.onsubmit = event => {
  event.preventDefault();
  const product = Object.fromEntries(new FormData(form));
  product.published = form.elements.published.checked;
  product.id = selection.value || undefined;
  void run(event.submitter, async () => {
    const result = await api(product);
    await load(result.id);
    status.textContent = '商品を保存しました。';
  });
};

archive.onclick = () => {
  if (!selection.value || !confirm('この商品を公開一覧と管理一覧から外しますか？')) return;
  void run(archive, async () => {
    await api({id: selection.value, archive: true});
    await load();
    status.textContent = '商品を一覧から外しました。';
  });
};
