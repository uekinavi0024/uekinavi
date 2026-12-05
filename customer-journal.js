import {setupAdminLogin} from './admin-login.js';

const el = id => document.getElementById(id);
const view = el('view');
const dialog = el('editor');
const content = el('editor-content');
const workDefaults = ['剪定作業','伐採作業','草刈り作業'];
const expenseDefaults = ['人件費','外注費','材料・資材費','植木・植物代','処分場代','ガソリン代','高速代','駐車場代','機械・重機レンタル代'];
const defaults = [...workDefaults,...expenseDefaults].map((name, index) => ({
  name, type:index < workDefaults.length ? 'work' : 'expense', position:index,
  id:'00000000-0000-4000-8000-' + String(index+1).padStart(12,'0')
}));
const dateKey = date => new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Tokyo'}).format(date);
const today = dateKey(new Date());
const currency = new Intl.NumberFormat('ja-JP');
const yen = value => value == null ? '未入力' : currency.format(value)+'円';
const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[char]);
const photoUrl = (id,slot) => {
  if (!sampleMode()) return '/api/journal/photo/'+id+'/'+slot+emailSuffix();
  const photo = previewRecords.work.find(item => item.id === id)?.photos?.[slot];
  return photo ? 'data:image/jpeg;base64,'+photo.jpeg : '';
};
const apiRoot = '/api/journal/';
const params = new URLSearchParams(location.search);
const previewMode = params.get('preview') === 'owner';
let accountMode = '';
let authMode = 'login';
const sampleMode = () => previewMode || accountMode === 'demo';
const emailSuffix = () => accountMode === 'mail' ? '?account=mail' : '';
let previewRecords;
const states = ['予定','完了','延期'];
const payments = ['未入金','一部入金','入金済み'];
let section = location.hash === '#notices' ? 'notices' : 'calendar';
let month = today.slice(0,7);
let selected = today;
let showMoney = false;
let annual = false;
let works = [];
let customers = [];
let customCategories = [];
let customerQuery = '';
let activeCustomer = '';
let currentPhotos = [];
let photoReady = Promise.resolve();
let busy = false;

function previewApi(path,method,data) {
  const [route,query] = path.split('?');
  const [kind,id] = route.split('/');
  const records = previewRecords[kind];
  if (method === 'GET') {
    if (id) return (records.find(item => item.id === id)?.photos ?? []).map((_,slot) => slot);
    const after = new URLSearchParams(query).get('after') ?? '';
    return records.filter(item => item.id > after).sort((a,b) => a.id.localeCompare(b.id)).slice(0,100)
      .map(({photos,...item}) => item);
  }
  const index = records.findIndex(item => item.id === id);
  if (method === 'DELETE') {
    if (index >= 0) records.splice(index,1);
    return {ok:true};
  }
  const revision = crypto.randomUUID();
  const record = {...data,id,revision};
  if (data.photos) record.photos = data.photos.map(photo => photo.jpeg ? photo : records[index]?.photos?.[photo.slot]);
  if (index < 0) records.push(record);
  else records[index] = record;
  return {ok:true,revision};
}
async function api(path, method = 'GET', data) {
  if (sampleMode() && path !== 'owner-preview') return previewApi(path,method,data);
  const response = await fetch(apiRoot+path+(accountMode === 'mail' ? (path.includes('?') ? '&' : '?')+'account=mail' : ''),{method,cache:'no-store',headers:data ? {'Content-Type':'application/json'} : {},body:data ? JSON.stringify(data) : undefined});
  const payload = await response.json();
  if (!response.ok) {
    if (response.status === 401) {
      el('app').hidden = true;
      if (dialog.open) dialog.close();
      works = []; customers = []; customCategories = []; currentPhotos = [];
      view.replaceChildren(); content.replaceChildren();
      if (!previewMode) showEntry(payload.error);
    }
    throw new Error(payload.error);
  }
  return payload;
}
async function all(kind) {
  const records = [];
  let page;
  do {
    const after = records.at(-1)?.id ?? '';
    page = await api(kind+'?after='+encodeURIComponent(after));
    records.push(...page);
  } while (page.length === 100);
  return records;
}
async function load() {
  [works,customers,customCategories] = await Promise.all(['work','customer','category'].map(all));
}
function feedback(message = '') { el('feedback').textContent = message; }
async function act(task) {
  if (busy) return;
  busy = true;
  dialog.setAttribute('aria-busy','true');
  feedback();
  try { await task(); }
  catch (error) {
    feedback(error.message);
    const status = el('editor-error');
    if (status) status.textContent = error.message;
  } finally {
    dialog.removeAttribute('aria-busy');
    busy = false;
  }
}
function categories(type, showHidden = false) {
  const merged = new Map([...defaults,...customCategories].map(item => [item.id,item]));
  return [...merged.values()].filter(item => item.type === type && !item.deleted && (showHidden || !item.hidden))
    .sort((a,b) => a.position-b.position || a.id.localeCompare(b.id));
}
const taxChoices = {'':'従来どおり（入力額）','none':'消費税なし','included':'税込','10':'税抜から10％加算','8':'税抜から8％加算'};
const gross = (amount,tax) => amount == null ? null : amount+Math.floor(amount*(tax === '10' ? 10 : tax === '8' ? 8 : 0)/100);
const revenueTotal = work => gross(work.revenue,work.revenueTax);
const enteredExpenses = work => (work.expenses ?? []).filter(item => item.amount != null);
const sumAmounts = amounts => amounts.length ? amounts.reduce((sum,amount) => sum+amount,0) : null;
const expenseTotal = work => sumAmounts(enteredExpenses(work).map(item => gross(item.amount,item.tax)));
const missingExpense = work => !work.expenses?.length || work.expenses.some(item => item.amount == null);
const balance = work => work.revenue == null || missingExpense(work) ? null : revenueTotal(work)-expenseTotal(work);
const sortedWorks = items => [...items].sort((a,b) => (b.date || '').localeCompare(a.date || '') || (b.start || '').localeCompare(a.start || ''));
const workName = work => work.title || work.name || '名称未入力の作業';
function list(items) {
  return sortedWorks(items).map(work => `<button class="item" data-action="work" data-id="${work.id}"><strong>${escape(workName(work))}</strong><br><small>${escape([work.date || '日付未入力',work.name,work.address,work.status,work.payment].filter(Boolean).join(' · '))}</small></button>`).join('') || '<p class="hint">作業記録はありません。</p>';
}
function totals(prefix) {
  const period = works.filter(work => work.date?.startsWith(prefix));
  const completed = period.filter(work => work.status === '完了');
  const sumExpenses = items => sumAmounts(items.flatMap(enteredExpenses).map(item => gross(item.amount,item.tax)));
  const revenue = sumAmounts(completed.filter(work => work.revenue != null).map(revenueTotal));
  const expenses = sumExpenses(completed);
  return {
    completed:completed.length,
    missing:completed.filter(work => balance(work) == null).length,
    pendingExpenses:sumExpenses(period.filter(work => work.status !== '完了')),
    values:[revenue,expenses,revenue != null && expenses != null ? revenue-expenses : null]
  };
}
function amountTable(values,labels) {
  return '<table class="amounts"><tbody>'+labels.map((label,index) => `<tr><th scope="row">${label}</th><td>${showMoney ? yen(values[index]) : '••••'}</td></tr>`).join('')+'</tbody></table>';
}
function renderCalendar() {
  const [year, num] = month.split('-').map(Number);
  const first = new Date(year,num-1,1).getDay();
  const last = new Date(year,num,0).getDate();
  const dateFor = day => month+'-'+String(day).padStart(2,'0');
  const counts = new Map();
  for (const work of works) counts.set(work.date,(counts.get(work.date) || 0)+1);
  const days = Array.from({length:Math.ceil((first+last)/7)*7},(_,index) => {
    const day = index-first+1;
    if (day < 1 || day > last) return '<td></td>';
    const date = dateFor(day);
    const count = counts.get(date) || 0;
    return `<td><button data-action="day" data-id="${date}" aria-pressed="${date === selected}" aria-label="${date}、${count}件"${date === today ? ' aria-current="date"' : ''}>${day}${count ? '<small>'+count+'件</small>' : ''}</button></td>`;
  });
  const {completed,missing,values,pendingExpenses} = totals(annual ? String(year)+'-' : month+'-');
  view.innerHTML = `<div class="card"><div class="row between"><h2>${year}年${annual ? 'の年間収支' : num+'月の収支'}</h2>
  <button data-action="money" aria-pressed="${showMoney}">${showMoney ? '◉ 金額を隠す' : '◉ 金額を表示'}</button></div>
  ${amountTable(values,['売上合計','経費合計','経費差引額'])}
  ${pendingExpenses == null ? '' : amountTable([pendingExpenses],['未完了の作業の経費（参考）'])}
  <p class="hint">実績は完了した作業を集計。完了 ${completed}件 · 金額未入力 ${missing}件${missing ? '（入力済み金額の集計）' : ''}</p>
  <button data-action="annual">${annual ? '月間収支を見る' : '年間収支を見る'}</button></div>
  <div class="card"><div class="row between"><button data-action="previous">前月</button><h2>${year}年${num}月</h2><button data-action="next">翌月</button></div>
  <label>月を指定 <input id="month-picker" type="month" value="${month}"></label>
  <table class="calendar" aria-label="月間作業カレンダー"><thead><tr>${[...'日月火水木金土'].map(day => '<th scope="col">'+day+'</th>').join('')}</tr></thead>
  <tbody>${Array.from({length:days.length/7},(_,index) => '<tr>'+days.slice(index*7,index*7+7).join('')+'</tr>').join('')}</tbody></table></div>
  <div class="card"><div class="row between"><h2>${selected}</h2><button class="primary" data-action="add-work">作業を登録</button></div>
  ${list(works.filter(item => item.date === selected))}</div>
  ${counts.get('') ? '<details><summary>日付未入力の作業</summary>'+list(works.filter(item => !item.date))+'</details>' : ''}`;
}
function customerOptions() {
  return customers.map(item => `<option value="${item.id}">${escape([item.name || '名前未入力',item.address,item.phone].filter(Boolean).join(' · '))}</option>`).join('');
}
function renderCustomerResults() {
  const results = el('customer-results');
  const term = customerQuery.normalize('NFKC').trim().toLowerCase();
  const match = item => [item.name,item.address,item.phone].some(text => text?.normalize('NFKC').toLowerCase().includes(term));
  const people = customers.filter(match).map(item => `<button class="item" data-action="customer-history" data-id="${item.id}">${escape([item.name || '名前未入力',item.address,item.phone].filter(Boolean).join(' · '))}</button>`);
  results.innerHTML = people.join('') || '<p>該当する顧客はありません。</p>';
  if (term) results.innerHTML += '<h2>顧客未紐付けの作業</h2>'+list(works.filter(item => !item.customer && match(item)));
}
function htmlInput(label, name, type = 'text', value = '', attributes = '') {
  return `<label>${label}<input name="${name}" type="${type}" value="${escape(value)}" ${attributes}></label>`;
}
function select(label,name,options,value = '') {
  return `<label>${label}<select name="${name}"><option value="">未入力</option>${options.map(option => `<option${option === value ? ' selected' : ''}>${escape(option)}</option>`).join('')}</select></label>`;
}
function textarea(label,name,value) {
  return `<label class="full">${label}<textarea name="${name}" maxlength="4000">${escape(value)}</textarea></label>`;
}
function renderCustomers() {
  const person = customers.find(item => item.id === activeCustomer);
  view.innerHTML = `<div class="card"><div class="row between"><h2>顧客検索</h2><button class="primary" data-action="add-customer">顧客を登録</button></div>
  <label>名前・住所・電話番号${accountMode === 'demo' ? '<select id="sample-search"><option value="">すべて</option><option value="見本">見本</option><option value="徳島">徳島</option></select>' : `<input id="customer-query" type="search" value="${escape(customerQuery)}">`}</label><div id="customer-results"></div></div>`;
  if (el('sample-search')) el('sample-search').value = customerQuery;
  renderCustomerResults();
  if (person) view.insertAdjacentHTML('beforeend',`<div class="card" id="customer-history"><div class="row between"><h2>${escape(person.name || '名前未入力')}</h2>
  <button data-action="edit-customer" data-id="${person.id}">顧客情報を編集</button><button data-action="add-work" data-id="${person.id}">作業を登録</button></div>
  <p>${escape([person.address,person.phone].filter(Boolean).join(' · '))}</p>
  ${person.address ? '<a target="_blank" rel="noopener noreferrer" href="https://www.google.com/maps/search/?api=1&amp;query='+encodeURIComponent(person.address)+'">Googleマップで開く</a>' : ''}
  <p>顧客ごとの注意事項</p><p>${escape(person.notes || '未入力')}</p><h2>作業履歴</h2>${list(works.filter(item => item.customer === person.id))}</div>`);
}
function renderSettings() {
  view.innerHTML = ['work','expense'].map(type => `<div class="card"><h2>${type === 'work' ? '作業カテゴリー' : '経費カテゴリー'}</h2>
  <form class="row" data-category-add="${type}"><label>カテゴリー名<input required maxlength="250" name="name"></label><button>${type === 'work' ? '＋カテゴリーを追加' : '＋経費カテゴリーを追加'}</button></form>
  ${categories(type,true).map(item => `<form class="row" data-category="${item.id}"><label>名称<input required name="name" maxlength="250" value="${escape(item.name)}"></label>
  <label><input type="checkbox" name="hidden"${item.hidden ? ' checked' : ''}> 非表示</label>
  <button>保存</button><button type="button" data-action="category-up" data-id="${item.id}">上へ</button><button type="button" data-action="category-down" data-id="${item.id}">下へ</button><button type="button" data-action="category-delete" data-id="${item.id}">削除</button></form>`).join('')}</div>`).join('')+
  `<div class="card"><h2>出力とバックアップ</h2><div class="row"><button data-action="csv">作業履歴CSV</button><button data-action="finance-csv">月別・年別収支CSV</button>
  <button data-action="backup">写真付きバックアップ</button></div><label>バックアップを復元（同じ記録は上書きせず追加）<input id="restore" type="file" accept=".json,application/json"></label></div>`;
}
async function render() {
  for (const button of document.querySelectorAll('[data-view]')) button.setAttribute('aria-current',String(button.dataset.view === section));
  if (section === 'calendar') renderCalendar();
  if (section === 'customers') renderCustomers();
  if (section === 'settings') {
    if (accountMode === 'demo') view.innerHTML = '<div class="card"><h2>設定・出力</h2><p>カテゴリー設定、バックアップ、CSV出力は無料登録後に利用できます。</p></div>';
    else renderSettings();
  }
  if (section === 'payments') view.innerHTML = '<div class="card"><h2>未入金・一部入金の現場</h2>'+list(works.filter(item => ['未入金','一部入金'].includes(item.payment)))+'</div>';
  if (section === 'notices') {
    const notices = await api('notices');
    view.innerHTML = '<div class="card"><h2>次回作業のお知らせ</h2>'+(notices.map(item => '<p>'+escape(item.date)+'　'+escape(item.message)+'</p>').join('') || '<p>お知らせはありません。</p>')+'</div>';
  }
}
function openEditor(title, body) {
  content.innerHTML = `<div class="row between"><h2>${title}</h2><button type="button" data-action="close">閉じる</button></div><p class="warning" id="editor-error" role="alert"></p>`+body;
  if (accountMode === 'demo') {
    for (const field of content.querySelectorAll('input[type=text], input[type=tel], textarea')) field.readOnly = true;
    for (const field of content.querySelectorAll('input[type=file]')) field.disabled = true;
  }
  if (!dialog.open) dialog.showModal();
}
function timeField(label,name,value) {
  const [hour,minute] = (value ?? '').split(':');
  const options = count => Array.from({length:count},(_,i) => String(i).padStart(2,'0'));
  return select(label+'（時）',name+'Hour',options(24),hour)+select(label+'（分）',name+'Minute',options(60),minute);
}
function taxField(label,name,value = '') {
  return `<label>${label}<select name="${name}">${Object.entries(taxChoices).map(([key,text]) =>
    `<option value="${key}"${value === key ? ' selected' : ''}>${text}</option>`).join('')}</select></label>`;
}
function readExpenses(form) {
  return Array.from(form.querySelectorAll('.expense'),row => ({
    name:row.querySelector('[name=expenseName]').value,
    amount:nullableNumber(row.querySelector('[name=expenseAmount]').value),
    tax:row.querySelector('[name=expenseTax]').value
  })).filter(item => item.name || item.amount != null);
}
function refreshWorkAmounts() {
  const form = el('work-form');
  if (!form) return;
  const work = {revenue:nullableNumber(form.elements.revenue.value),revenueTax:form.elements.revenueTax.value,expenses:readExpenses(form)};
  el('work-amounts').innerHTML = amountTable([revenueTotal(work),expenseTotal(work),balance(work)],['売上','経費合計','経費差引額']);
}
function expenseRow(item = {}) {
  const names = [...new Set([...categories('expense').map(row => row.name),item.name].filter(Boolean))];
  return `<div class="expense fields card">${select('経費カテゴリー','expenseName',names,item.name)}
    ${htmlInput('金額（円）','expenseAmount','number',item.amount,'min="0" max="999999999" step="1" inputmode="numeric"')}
    ${taxField('経費の消費税','expenseTax',item.tax)}
    <button type="button" data-action="remove-expense">この経費を外す</button></div>`;
}
function paintPhotos(id) {
  el('photo-list').innerHTML = currentPhotos.map((photo,index) => {
    const url = photo.jpeg ? 'data:image/jpeg;base64,'+photo.jpeg : photoUrl(id,photo.slot);
    return `<figure><a href="${url}" target="_blank" rel="noopener noreferrer"><img src="${url}" alt="作業写真 ${index+1}"></a>
    <button type="button" data-action="remove-photo" data-id="${index}">外す</button></figure>`;
  }).join('');
}
function categoryEditor(type) {
  const label = type === 'work' ? '作業カテゴリー' : '経費カテゴリー';
  const candidates = type === 'work' ? ['見本・植栽','見本・消毒','見本・除草'] : ['見本・道具代','見本・運搬費','見本・消耗品'];
  const field = accountMode === 'demo'
    ? select(label+'名','new-'+type+'-category',candidates.filter(name => !categories(type,true).some(item => item.name === name)))
    : htmlInput(label+'名','new-'+type+'-category','text','','maxlength="250"');
  return `<div class="category-editor" data-inline-category="${type}" hidden>
    ${field}
    <div class="row"><button type="button" class="primary" data-action="save-inline-category" data-id="${type}">追加して選ぶ</button></div>
  </div>`;
}
async function openWork(id, customerId) {
  const existing = works.find(work => work.id === id);
  const customer = customers.find(item => item.id === customerId);
  const defaultSample = accountMode === 'demo' ? {title:'見本の作業',memo:'見本の作業記録'} : {};
  const work = existing ?? {...defaultSample,id:crypto.randomUUID(),date:selected,customer:customer?.id,name:customer?.name,address:customer?.address,phone:customer?.phone,status:'予定'};
  currentPhotos = existing ? (await api('work/'+work.id)).map(slot => ({slot})) : [];
  photoReady = Promise.resolve();
  const workNames = [...new Set([...categories('work').map(item => item.name),...(work.categories ?? [])])];
  openEditor(existing ? '作業詳細' : '作業を登録',`<form id="work-form" data-id="${work.id}">
  <div id="work-amounts" aria-live="polite"></div>
  <button type="button" data-action="detail-money">${showMoney ? '金額を隠す' : '金額を表示'}</button>
  <div class="fields">
  ${htmlInput('作業日','date','date',work.date)}
  ${select('作業状況','status',states,work.status)}
  <label class="full">登録済みのお客様<select name="customer"><option value="">選択しない</option>${customerOptions()}</select></label>
  ${htmlInput('お客様名','name','text',work.name,'maxlength="250"')}
  ${htmlInput('住所','address','text',work.address,'maxlength="250"')}
  ${htmlInput('電話番号','phone','tel',work.phone,'maxlength="250"')}
  ${htmlInput('作業名','title','text',work.title,'maxlength="250"')}
  ${htmlInput('作業人数','people','number',work.people,'min="0" max="100000" inputmode="numeric"')}
  ${htmlInput('班名','team','text',work.team,'maxlength="250"')}
  ${timeField('作業開始時間','start',work.start)}${timeField('作業終了時間','end',work.end)}
  ${htmlInput('売上金額（円）','revenue','number',work.revenue,'min="0" max="999999999" inputmode="numeric"')}
  ${taxField('売上の消費税','revenueTax',work.revenueTax)}
  ${select('入金状況','payment',payments,work.payment)}
  </div>
  <details${work.categories?.length ? ' open' : ''}><summary>作業カテゴリー</summary><div id="work-category-options" class="row">${workNames.map(name => `<label><input type="checkbox" name="categories" value="${escape(name)}"${work.categories?.includes(name) ? ' checked' : ''}> ${escape(name)}</label>`).join('')}</div>
  <button type="button" data-action="inline-category" data-id="work" aria-expanded="false">＋作業カテゴリーを追加</button>${categoryEditor('work')}</details>
  <details${work.expenses?.length ? ' open' : ''}><summary>経費</summary><div id="expense-list">${(work.expenses ?? []).map(expenseRow).join('')}</div>
  <div class="row"><button type="button" data-action="add-expense">＋経費を追加</button><button type="button" data-action="inline-category" data-id="expense" aria-expanded="false">＋経費カテゴリーを追加</button></div>${categoryEditor('expense')}
  <p class="hint">経費がなければ0円を入力できます。税抜を選ぶと、明細ごとに1円未満を切り捨てた消費税を加算します。</p></details>
  <details${currentPhotos.length ? ' open' : ''}><summary>作業写真（最大5枚）</summary>
  <div class="photos" id="photo-list"></div><label>写真を追加<input id="photos" type="file" accept="image/*" multiple></label></details>
  ${textarea('自由メモ','memo',work.memo)}
  <details${work.nextDate ? ' open' : ''}><summary>次回作業・通知</summary>
  <label>作業日から設定<select id="next-preset"><option value="">自由指定</option><option value="1">1か月後</option><option value="3">3か月後</option><option value="6">半年後</option><option value="12">1年後</option></select></label>
  <div class="fields">${htmlInput('次回作業予定日','nextDate','date',work.nextDate)}
  <label>事前通知<select id="notify-preset"><option value="">通知日を自由指定</option><option value="off">通知しない</option><option value="0">当日</option><option value="1">1日前</option><option value="7">7日前</option><option value="30">30日前</option></select></label>
  ${htmlInput('通知日（空欄なら通知なし）','notifyDate','date',work.notifyDate)}</div></details>
  <div class="row actions"><button class="primary">保存</button>${existing ? `<button type="button" data-action="delete-work" data-id="${work.id}">作業を削除</button>` : ''}</div>
  </form>`);
  el('work-form').elements.customer.value = work.customer || '';
  paintPhotos(work.id);
  refreshWorkAmounts();
}
function openCustomer(id) {
  const item = customers.find(customer => customer.id === id) ?? {id:crypto.randomUUID(),...(accountMode === 'demo' && {name:'見本のお客様',address:'見本の住所',phone:'',notes:'見本の注意事項'})};
  openEditor(id ? '顧客情報を編集' : '顧客を登録',`<form id="customer-form" data-id="${item.id}"><div class="fields">
  ${htmlInput('お客様名','name','text',item.name,'maxlength="250"')}${htmlInput('住所','address','text',item.address,'maxlength="250"')}
  ${htmlInput('電話番号','phone','tel',item.phone,'maxlength="250"')}${textarea('駐車場所・剪定の好みなど','notes',item.notes)}</div>
  <div class="row actions"><button class="primary">保存</button></div></form>`);
}
const dataFrom = form => Object.fromEntries(new FormData(form));
const nullableNumber = value => value === '' || value == null ? null : Number(value);
async function saveWork(form) {
  if (!form.reportValidity()) return;
  await photoReady;
  const record = dataFrom(form);
  for (const name of ['start','end']) {
    const hour = record[name+'Hour'];
    const minute = record[name+'Minute'];
    if (Boolean(hour) !== Boolean(minute)) throw new Error('時刻は時と分を両方選んでください。');
    record[name] = hour && minute ? hour+':'+minute : '';
  }
  record.people = nullableNumber(record.people);
  record.revenue = nullableNumber(record.revenue);
  record.categories = new FormData(form).getAll('categories');
  record.expenses = readExpenses(form);
  record.photos = currentPhotos;
  record.revision = works.find(item => item.id === form.dataset.id)?.revision;
  await api('work/'+form.dataset.id,'PUT',record);
  if (record.date) { selected = record.date; month = selected.slice(0,7); }
  dialog.close();
  await load();
  await render();
  feedback('作業記録を保存しました。');
}
async function compress(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d',{alpha:false});
    const scale = Math.min(1,1440/Math.max(img.naturalWidth,img.naturalHeight));
    for (const [size,quality] of [[1,.8],[.84,.72],[.68,.65],[.5,.55],[.35,.5]]) {
      canvas.width = Math.max(1,Math.round(img.naturalWidth*scale*size));
      canvas.height = Math.max(1,Math.round(img.naturalHeight*scale*size));
      context.fillStyle = '#fff';
      context.fillRect(0,0,canvas.width,canvas.height);
      context.drawImage(img,0,0,canvas.width,canvas.height);
      const jpeg = canvas.toDataURL('image/jpeg',quality).split(',')[1];
      if (jpeg?.length <= 400000) return {jpeg};
    }
    throw new Error('写真を圧縮できませんでした。');
  } finally { URL.revokeObjectURL(url); }
}
function shiftDay(date, amount) {
  const parsed = new Date(date+'T00:00:00Z');
  parsed.setUTCDate(parsed.getUTCDate()+amount);
  return parsed.toISOString().slice(0,10);
}
function applyLead(form) {
  const preset = el('notify-preset').value;
  if (preset === 'off') form.elements.notifyDate.value = '';
  else if (preset && form.elements.nextDate.value) form.elements.notifyDate.value = shiftDay(form.elements.nextDate.value,-Number(preset));
}
function selectMonth(value) {
  if (!/^\d{4}-\d{2}$/.test(value)) return;
  month = value;
  selected = today.startsWith(month) ? today : month+'-01';
  renderCalendar();
}
function moveMonth(amount) {
  const [year,num] = month.split('-').map(Number);
  selectMonth(new Date(Date.UTC(year,num-1+amount,1)).toISOString().slice(0,7));
}
function download(data, filename, type) {
  const url = URL.createObjectURL(new Blob([data],{type}));
  const link = document.createElement('a');
  link.href = url; link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url),30000);
}
function csv(rows,filename) {
  const cell = value => {
    const str = String(value ?? '');
    const safe = typeof value === 'string' && /^[\s\uFEFF]*[=+@-]/.test(str) ? "'"+str : str;
    return '"'+safe.replaceAll('"','""')+'"';
  };
  download('\uFEFF'+rows.map(row => row.map(cell).join(',')).join('\r\n'),filename,'text/csv;charset=utf-8');
}
function exportWorks() {
  csv([['作業日','お客様名','住所','電話番号','作業名','作業状況','作業人数','班名','開始','終了',
    '売上','経費合計','経費差引額','経費明細','作業カテゴリー','入金状況','自由メモ','次回作業予定日','通知日','売上の消費税'],
  ...sortedWorks(works).map(item => [item.date,item.name,item.address,item.phone,item.title,item.status,item.people,item.team,
    item.start,item.end,revenueTotal(item),expenseTotal(item),balance(item),item.expenses?.map(row => row.name+' '+yen(gross(row.amount,row.tax))+'（'+(taxChoices[row.tax] ?? taxChoices[''])+'）').join(' / '),
    item.categories?.join(' / '),item.payment,item.memo,item.nextDate,item.notifyDate,taxChoices[item.revenueTax] ?? taxChoices['']])],'作業履歴.csv');
}
function exportFinance() {
  const months = [...new Set(works.filter(item => item.date && (item.status === '完了' || enteredExpenses(item).length)).map(item => item.date.slice(0,7)))].sort();
  const years = [...new Set(months.map(value => value.slice(0,4)))];
  csv([['期間','売上合計','経費合計','経費差引額','完了件数','金額未入力件数','未完了の作業の経費（参考）'],
    ...[...years,...months].map(period => {
      const result = totals(period+'-');
      return [period,...result.values,result.completed,result.missing,result.pendingExpenses];
    })],'収支.csv');
}
async function backup() {
  feedback('バックアップ用の写真を取得しています。');
  const backupWorks = [];
  for (const work of works) {
    const slots = await api('work/'+work.id);
    const photos = [];
    for (const slot of slots) {
      const response = await fetch(photoUrl(work.id,slot),{cache:'no-store'});
      if (!response.ok) throw new Error('写真を取得できませんでした。バックアップをやり直してください。');
      const bytes = new Uint8Array(await response.arrayBuffer());
      let binary = '';
      for (const byte of bytes) binary += String.fromCharCode(byte);
      photos.push({jpeg:btoa(binary)});
    }
    backupWorks.push({...work,photos});
  }
  download(JSON.stringify({version:1,work:backupWorks,customer:customers,category:customCategories}),'植木ナビ顧客管理-'+today+'.json','application/json');
  feedback('写真付きバックアップを出力しました。');
}
async function restore(file) {
  if (!file) return;
  const data = JSON.parse(await file.text());
  const groups = [['customer',customers],['category',customCategories],['work',works]];
  const validId = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
  if (data?.version !== 1 || groups.some(([kind]) => !Array.isArray(data[kind]) || data[kind].some(item => !validId.test(item?.id ?? '')))) {
    throw new Error('植木ナビのバックアップファイルを選んでください。');
  }
  if (!confirm('バックアップから未登録の記録を追加しますか？')) return;
  let count = 0;
  try {
    for (const [kind,existing] of groups) {
      const known = new Set(existing.map(item => item.id));
      for (const item of data[kind]) {
        if (known.has(item.id)) continue;
        await api(kind+'/'+item.id,'PUT',{...item,revision:'',restore:true});
        known.add(item.id);
        count++;
        feedback(count+'件を復元しました。');
      }
    }
  } catch (error) {
    throw new Error(count+'件を復元したところで停止しました。'+error.message);
  } finally {
    await load();
    await render();
  }
  feedback(count+'件を復元しました。');
}
async function saveCategory(value) {
  const {revision} = await api('category/'+value.id,'PUT',value);
  value = {...value,revision};
  const old = customCategories.findIndex(item => item.id === value.id);
  if (old < 0) customCategories.push(value);
  else customCategories[old] = value;
}
async function addCategory(type,name) {
  const clean = name.trim();
  if (!clean) throw new Error('カテゴリー名を入力してください。');
  const current = categories(type,true);
  if (current.some(item => item.name === clean)) throw new Error('同じ名前のカテゴリーがあります。');
  await saveCategory({id:crypto.randomUUID(),type,name:clean,position:(current.at(-1)?.position ?? 0)+1,hidden:false,deleted:false});
}
document.addEventListener('submit',event => {
  const form = event.target;
  if (!form.matches('#work-form,#customer-form,[data-category-add],[data-category]')) return;
  event.preventDefault();
  act(async () => {
    if (form.id === 'work-form') return saveWork(form);
    if (form.id === 'customer-form') {
      await api('customer/'+form.dataset.id,'PUT',{...dataFrom(form),
        revision:customers.find(item => item.id === form.dataset.id)?.revision});
      activeCustomer = form.dataset.id;
      dialog.close(); await load(); await render();
      feedback('顧客情報を保存しました。');
    }
    if (form.dataset.categoryAdd) { await addCategory(form.dataset.categoryAdd,form.elements.name.value); renderSettings(); }
    if (form.dataset.category) {
      const current = [...customCategories,...defaults].find(item => item.id === form.dataset.category);
      const name = form.elements.name.value.trim();
      if (categories(current.type,true).some(item => item.id !== current.id && item.name === name)) throw new Error('同じ名前のカテゴリーがあります。');
      await saveCategory({...current,name,hidden:form.elements.hidden.checked});
      renderSettings();
    }
  });
});
document.addEventListener('keydown',event => {
  if (event.key !== 'Enter' || event.isComposing || event.target.tagName !== 'INPUT') return;
  const editor = event.target.closest('[data-inline-category]');
  if (!editor) return;
  event.preventDefault();
  editor.querySelector('[data-action=save-inline-category]').click();
});
document.addEventListener('input',event => {
  if (event.target.form?.id === 'work-form' && ['revenue','revenueTax','expenseName','expenseAmount','expenseTax'].includes(event.target.name)) refreshWorkAmounts();
  if (event.target.id === 'customer-query') { customerQuery = event.target.value; renderCustomerResults(); }
});
document.addEventListener('change',event => {
  const input = event.target;
  const form = input.form;
  if (input.id === 'sample-search') { customerQuery = input.value; renderCustomerResults(); }
  if (input.id === 'month-picker') selectMonth(input.value);
  if (input.id === 'restore') act(() => restore(input.files[0]));
  if (input.id === 'photos') {
    const files = Array.from(input.files);
    input.value = '';
    photoReady = photoReady.catch(() => {}).then(async () => {
      if (!dialog.open || form !== el('work-form')) return;
      if (files.length+currentPhotos.length > 5) throw new Error('写真は5枚まで登録できます。');
      const added = [];
      for (const file of files) {
        try { added.push(await compress(file)); }
        catch { throw new Error('写真を読み込めませんでした。JPEGまたはPNGでお試しください。'); }
      }
      if (!dialog.open || form !== el('work-form')) return;
      currentPhotos.push(...added);
      paintPhotos(form.dataset.id);
    });
    photoReady.catch(error => { if (el('editor-error')) el('editor-error').textContent = error.message; });
  }
  if (form?.id !== 'work-form') return;
  if (input.name === 'customer') {
    const person = customers.find(item => item.id === input.value);
    if (person) for (const key of ['name','address','phone']) form.elements[key].value = person[key] || '';
  }
  if (input.id === 'next-preset' && input.value) {
    const source = new Date((form.elements.date.value || today)+'T00:00:00Z');
    const day = source.getUTCDate();
    source.setUTCDate(1);
    source.setUTCMonth(source.getUTCMonth()+Number(input.value));
    const last = new Date(Date.UTC(source.getUTCFullYear(),source.getUTCMonth()+1,0)).getUTCDate();
    source.setUTCDate(Math.min(day,last));
    form.elements.nextDate.value = source.toISOString().slice(0,10);
    applyLead(form);
  }
  if (input.id === 'notify-preset' || input.name === 'nextDate') applyLead(form);
});
document.addEventListener('click',event => {
  const button = event.target.closest('button[data-action],button[data-view]');
  if (!button) return;
  const {action,id,view:destination} = button.dataset;
  act(async () => {
    if (destination) { section = destination; await render(); return; }
    switch (action) {
      case 'previous': moveMonth(-1); break;
      case 'next': moveMonth(1); break;
      case 'day': selected = id; renderCalendar(); break;
      case 'money': showMoney = !showMoney; renderCalendar(); break;
      case 'annual': annual = !annual; renderCalendar(); break;
      case 'work': await openWork(id); break;
      case 'add-work': await openWork(null,id); break;
      case 'add-customer': openCustomer(); break;
      case 'edit-customer': openCustomer(id); break;
      case 'customer-history':
        activeCustomer = id;
        renderCustomers();
        el('customer-history').scrollIntoView({block:'nearest'});
        break;
      case 'detail-money': {
        showMoney = !showMoney;
        button.textContent = showMoney ? '金額を隠す' : '金額を表示';
        refreshWorkAmounts();
        if (section === 'calendar') renderCalendar();
        break;
      }
      case 'close': await photoReady.catch(() => {}); dialog.close(); break;
      case 'add-expense': el('expense-list').insertAdjacentHTML('beforeend',expenseRow()); break;
      case 'remove-expense': button.closest('.expense').remove(); refreshWorkAmounts(); break;
      case 'remove-photo':
        await photoReady.catch(() => {});
        currentPhotos.splice(Number(id),1);
        paintPhotos(el('work-form').dataset.id);
        break;
      case 'inline-category': {
        const editor = el('work-form').querySelector(`[data-inline-category="${id}"]`);
        editor.hidden = !editor.hidden;
        button.setAttribute('aria-expanded',String(!editor.hidden));
        if (!editor.hidden) editor.querySelector('input,select').focus();
        break;
      }
      case 'save-inline-category': {
        const editor = button.closest('[data-inline-category]');
        const field = editor.querySelector('input,select');
        const name = field.value.trim();
        await addCategory(id,name);
        if (id === 'work') {
          const options = el('work-category-options');
          const existing = [...options.querySelectorAll('input')].find(option => option.value === name);
          if (existing) existing.checked = true;
          else options.insertAdjacentHTML('beforeend',
            `<label><input type="checkbox" name="categories" checked value="${escape(name)}"> ${escape(name)}</label>`);
        } else {
          const fields = [...el('expense-list').querySelectorAll('[name=expenseName]')];
          for (const optionList of fields) {
            if (![...optionList.options].some(option => option.value === name)) optionList.add(new Option(name,name));
          }
          const unnamed = fields.find(optionList => !optionList.value);
          if (unnamed) unnamed.value = name;
          else el('expense-list').insertAdjacentHTML('beforeend',expenseRow({name}));
        }
        if (field.tagName === 'SELECT') field.selectedOptions[0]?.remove();
        field.value = '';
        editor.hidden = true;
        const toggle = el('work-form').querySelector(`[data-action="inline-category"][data-id="${id}"]`);
        toggle.setAttribute('aria-expanded','false');
        toggle.focus();
        feedback(name+'を追加しました。');
        break;
      }
      case 'delete-work':
        if (confirm('この作業記録と写真を削除しますか？')) {
          await api('work/'+id,'DELETE'); dialog.close(); await load(); await render(); feedback('作業記録を削除しました。');
        }
        break;
      case 'category-delete':
      case 'category-up':
      case 'category-down': {
        const item = [...customCategories,...defaults].find(value => value.id === id);
        if (action === 'category-delete') {
          if (confirm('このカテゴリーを選択肢から削除しますか？')) await saveCategory({...item,deleted:true});
        } else {
          const items = categories(item.type,true);
          const index = items.findIndex(value => value.id === id);
          const target = index+(action === 'category-up' ? -1 : 1);
          if (target < 0 || target >= items.length) break;
          [items[index],items[target]] = [items[target],items[index]];
          for (const [position,value] of items.entries()) {
            if (value.position !== position) await saveCategory({...value,position});
          }
        }
        renderSettings();
        break;
      }
      case 'csv': exportWorks(); break;
      case 'finance-csv': exportFinance(); break;
      case 'backup': await backup(); break;
    }
  });
});
dialog.addEventListener('cancel',event => { if (busy) event.preventDefault(); });
dialog.addEventListener('close',() => {
  content.replaceChildren();
  currentPhotos = [];
});
addEventListener('pagehide',() => {
  el('app').hidden = true;
  if (dialog.open) dialog.close();
  view.replaceChildren();
  if (sampleMode()) {
    previewRecords = undefined;
    works = []; customers = []; customCategories = []; currentPhotos = [];
    content.replaceChildren();
  }
});
async function start() {
  await load();
  await render();
  el('app').hidden = false;
}
function showEntry(message = '') {
  el('access').hidden = false;
  el('credentials').hidden = true;
  el('app').hidden = true;
  view.replaceChildren();
  works = []; customers = []; customCategories = []; currentPhotos = [];
  customerQuery = ''; activeCustomer = ''; section = location.hash === '#notices' ? 'notices' : 'calendar'; showMoney = false;
  el('journal-auth-form').reset();
  accountMode = '';
  feedback(message);
}

async function authentication(path, input) {
  const root = accountMode === 'pro' ? '/api/contractors/' : '/api/journal/auth/';
  const response = await fetch(root+path,input ? {
    method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(input),cache:'no-store'
  } : {cache:'no-store'});
  const result = await response.json();
  if (!response.ok) {
    const failure = new Error(result.error);
    failure.status = response.status;
    throw failure;
  }
  return result;
}
function authScreen(mode) {
  authMode = mode;
  const isMail = accountMode === 'mail';
  const needsCode = isMail && mode !== 'login';
  el('access').hidden = true;
  el('credentials').hidden = false;
  el('mail-tabs').hidden = !isMail;
  el('auth-heading').textContent = isMail ? 'メールアカウント' : '登録済み業者のログイン';
  el('send-code').hidden = !needsCode;
  el('code-field').hidden = !needsCode;
  el('consent').hidden = !isMail || mode !== 'register';
  const form = el('journal-auth-form');
  form.elements.code.disabled = !needsCode;
  form.elements.consent.disabled = el('consent').hidden;
  form.elements.password.autocomplete = needsCode ? 'new-password' : 'current-password';
  el('auth-submit').textContent = mode === 'register' ? '認証して無料登録' : mode === 'reset' ? 'パスワードを再設定' : 'ログイン';
  for (const tab of el('mail-tabs').querySelectorAll('button')) tab.setAttribute('aria-current',String(tab.dataset.auth === mode));
}

function demoRecords() {
  const id = crypto.randomUUID();
  const customer = {id,name:'見本のお客様',address:'徳島市（見本）',phone:'',notes:'駐車場所は作業前に確認（見本）'};
  return {customer:[customer],category:[],notices:[],work:[{
    id:crypto.randomUUID(),date:today,customer:id,name:customer.name,address:customer.address,title:'見本の剪定作業',
    status:'完了',payment:'未入金',people:2,revenue:100000,expenses:[{name:'人件費',amount:35000}],categories:['剪定作業']
  }]};
}
async function enter(mode) {
  accountMode = mode;
  if (mode === 'demo') {
    previewRecords = demoRecords();
    showMoney = true;
  }
  let auth;
  if (mode === 'mail') auth = await authentication('status');
  await start();
  el('access').hidden = el('credentials').hidden = true;
  el('session-controls').hidden = false;
  el('account-mode').textContent = mode === 'demo'
    ? 'お試し中。入力は見本に限定され、変更は画面を閉じると消えます。'
    : mode === 'mail' ? 'メールアカウントで利用中' : '業者アカウントで利用中';
  el('account-logout').hidden = mode === 'demo';
  el('account-delete').hidden = el('account-upgrade').hidden = !auth?.journalOnly;
}
async function chooseAccess(mode) {
  if (mode === 'back') { showEntry(); return; }
  accountMode = mode;
  if (mode === 'demo') return enter(mode);
  if (mode === 'mail') {
    const status = await authentication('status');
    if (status.signedIn) return enter(mode);
    return authScreen('register');
  }
  const response = await fetch(apiRoot+'work?after=~',{cache:'no-store'});
  if (response.ok) return enter(mode);
  if (response.status === 401) return authScreen('login');
  throw new Error('業者ログインの状態を確認できませんでした。');
}
document.addEventListener('click',event => {
  const button = event.target.closest('[data-access],[data-auth]');
  if (!button) return;
  if (button.dataset.auth) { authScreen(button.dataset.auth); return; }
  act(() => chooseAccess(button.dataset.access));
});
el('send-code').onclick = () => act(async () => {
  const form = el('journal-auth-form');
  if (!form.elements.email.reportValidity() || !form.elements.consent.reportValidity()) return;
  await authentication('send',{email:form.elements.email.value,consent:form.elements.consent.checked,purpose:authMode});
  feedback('対象のメールアドレスに確認コードを送信しました。コードは10分間有効です。');
  form.elements.code.focus();
});
el('journal-auth-form').onsubmit = event => {
  event.preventDefault();
  act(async () => {
    const form = event.target;
    const input = dataFrom(form);
    input.consent = form.elements.consent.checked;
    input.purpose = authMode;
    await authentication(authMode === 'login' ? 'login' : 'verify',input);
    form.reset();
    await enter(accountMode);
  });
};
el('account-exit').onclick = () => {
  previewRecords = undefined;
  showEntry();
};
el('account-logout').onclick = () => act(async () => {
  await authentication('logout',{});
  showEntry('ログアウトしました。');
});
el('account-delete').onclick = () => {
  openEditor('顧客管理専用アカウントを削除',`<form id="delete-account-form">
  <p>顧客情報、作業、写真、収支を削除します。必要なデータは先にバックアップしてください。</p>
  <label>現在のパスワード<input name="password" type="password" required minlength="12" maxlength="128" autocomplete="current-password"></label>
  <label><input type="checkbox" required> アカウントとデータの削除を確認しました</label>
  <button class="warning">アカウントを削除する</button></form>`);
  el('delete-account-form').onsubmit = event => {
    event.preventDefault();
    act(async () => {
      await authentication('delete',dataFrom(event.target));
      dialog.close(); showEntry('専用アカウントを削除しました。');
    });
  };
};
async function boot() {
  if (!previewMode) {
    showEntry();
    if (params.get('account') === 'mail' || params.get('account') === 'pro') await act(() => chooseAccess(params.get('account')));
    return;
  }
  el('owner-preview').hidden = false;
  el('owner-preview-link').hidden = true;
  await setupAdminLogin(el('owner-login'),() => act(async () => {
    previewRecords = await api('owner-preview');
    showMoney = true;
    await start();
  }));
}
addEventListener('pageshow',event => { if (event.persisted) boot(); });
boot();
