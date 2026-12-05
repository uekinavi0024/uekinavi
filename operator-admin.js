import {setupAdminLogin} from './admin-login.js';
const byId = id => document.getElementById(id);
const status = byId('status');
let page = 0;

async function api(path, payload) {
  const response = await fetch('/api/contractors/operator/' + path, {
    method: payload ? 'POST' : 'GET',
    cache: 'no-store',
    headers: payload ? {'Content-Type': 'application/json'} : undefined,
    body: payload && JSON.stringify(payload)
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error);
  return data;
}

function article(container, fields) {
  const node = document.createElement('article');
  node.textContent = fields.filter(Boolean).join('\n');
  byId(container).append(node);
  return node;
}

async function load(number) {
  try {
    const {registration, intake, mail} = await api('inbox?page=' + number);
    page = number;
    for (const name of ['registration', 'intake', 'mail']) byId(name).replaceChildren();
    for (const item of registration) {
      const profile = JSON.parse(item.profile);
      const row = article('registration', [profile.company, profile.contact, profile.prefecture + profile.municipality + profile.address,
        profile.phone, item.email, profile.areas?.join('、'), profile.services?.join('、'), profile.intro, item.id]);
      const button = document.createElement('button');
      button.textContent = '確認済みとして承認';
      button.onclick = async () => {
        if (!confirm(profile.company + 'の事業者情報を確認し、承認しますか？')) return;
        button.disabled = true;
        try {
          await api('approve', {id: item.id, updated_at: item.updated_at});
          await load(page);
        } catch (error) {
          status.textContent = error.message;
        } finally {
          button.disabled = false;
        }
      };
      row.append(document.createElement('br'), button);
    }
    for (const item of intake) {
      article('intake', [item.contractor_id ? '業者への依頼 ' + (item.company || item.contractor_id) : 'お問い合わせ',
        item.email, item.message, item.id]);
    }
    const labels = {registration: '新規業者登録', review: '口コミ・評価', request: '業者への依頼', contact: 'お問い合わせ'};
    for (const item of mail) {
      const expired = item.first_attempt && Date.now() / 1000 - item.first_attempt >= 82800;
      article('mail', [labels[item.kind], item.item_id, expired ? '自動再送期間終了・要確認' : '送信待ち',
        '試行 ' + item.attempts + '回', item.last_status ? '送信サービスの応答 ' + item.last_status : '']);
    }
    for (const [name, items] of Object.entries({registration, intake, mail})) {
      if (!items.length) article(name, ['このページに該当する受付はありません。']);
    }
    byId('message-reports').replaceChildren();
    fetch('/api/messages/reports', {cache:'no-store'}).then(async response => {
      if (!response.ok) throw new Error();
      const {reports} = await response.json();
      byId('message-reports').replaceChildren();
      for (const report of reports) article('message-reports', [report.company, report.nickname,
        new Date(report.reported_at * 1000).toLocaleString('ja-JP'), '通報番号 ' + report.id]);
      if (!reports.length) byId('message-reports').textContent = '通報はありません。';
    }).catch(() => { byId('message-reports').textContent = '通報を読み込めませんでした。'; });
    byId('inbox').hidden = false;
    byId('previous').disabled = page === 0;
    byId('next').disabled = Math.max(registration.length, intake.length, mail.length) < 25;
    status.textContent = (page + 1) + 'ページ';
  } catch (error) {
    byId('inbox').hidden = true;
    status.textContent = error.message;
  }
}

async function loadStats() {
  const container = byId('stats');
  try {
    const {businesses,weeks} = await api('stats');
    const current = document.createElement('p');
    current.textContent = '登録業者 ' + businesses.total + '件（事業者確認済み ' + businesses.verified + '件）';
    const table = document.createElement('table');
    table.createCaption().textContent = '直近8週（月曜始まり・日本時間）';
    const heading = table.createTHead().insertRow();
    for (const label of ['週の開始日','新規業者通知','無料相談','業者への依頼']) {
      const th = document.createElement('th');
      th.scope = 'col';
      th.textContent = label;
      heading.append(th);
    }
    const body = table.createTBody();
    for (const week of weeks) {
      const row = body.insertRow();
      for (const value of [week.monday,week.registrations,week.consultations,week.requests]) row.insertCell().textContent = value;
    }
    const note = document.createElement('small');
    note.textContent = '新規業者通知は初回送信試行日で集計します。週途中の件数も含みます。';
    container.replaceChildren(current,table,note);
  } catch {
    container.textContent = '受付件数を読み込めませんでした。';
  }
}

const analyticsPeriod = byId('analytics-period');
let analyticsRequest = 0;
let analyticsTimer;
let liveBusy = false;
const liveCount = byId('analytics-live');
const formatCount = new Intl.NumberFormat('ja-JP').format;

const analyticsPageNames = new Map([
  ['/', 'ホーム'],
  ['/customer-journal', '日々の顧客管理'],
  ['/find-contractors', '造園業者を探す'],
  ['/contractors', '業者登録・マイページ'],
  ['/consultation', 'お庭の無料相談'],
  ['/documents', '見積書・請求書作成'],
  ['/products', '造園資材・道具'],
  ['/planting-layout', '植栽割付シミュレーター'],
  ['/plants', '植木図鑑'],
  ['/wood-waste', '木くず処分場検索'],
  ['/guides', '庭づくりガイド'],
  ['/gardeners', '地域の造園業者'],
  ['/machine-repair', '造園機械の故障・修理ガイド'],
  ['/pro', '造園業者の詳細'],
  ['/policies', '利用規約・ポリシー'],
  ['/policies/terms', '利用規約'],
  ['/policies/disclaimer', '免責事項'],
  ['/policies/privacy', 'プライバシーポリシー'],
  ['/policies/contractors', '造園業者向け登録規約'],
  ['/policies/customers', '一般のお客様向け注意事項']
]);

function analyticsPageName(path) {
  const name = analyticsPageNames.get(path);
  if (name) return name;

  const section = analyticsPageNames.get('/' + path.split('/')[1]);
  return section ? section + '（' + path + '）' : path;
}

function analyticsTable(title, headers, rows) {
  const table = document.createElement('table');
  table.createCaption().textContent = title;
  const heading = table.createTHead().insertRow();
  for (const label of headers) {
    const th = document.createElement('th');
    th.scope = 'col';
    th.textContent = label;
    heading.append(th);
  }
  const body = table.createTBody();
  for (const values of rows) {
    const row = body.insertRow();
    for (const value of values) row.insertCell().textContent = value;
  }
  if (!rows.length) {
    const cell = body.insertRow().insertCell();
    cell.colSpan = headers.length;
    cell.textContent = '表示できるデータはありません。';
  }
  return table;
}

async function loadAnalytics() {
  const request = ++analyticsRequest;
  const message = byId('analytics-status');
  const results = byId('analytics-results');
  byId('analytics').hidden = false;
  message.textContent = 'アクセスを集計しています。';
  results.replaceChildren();
  try {
    const data = await api('analytics?period=' + analyticsPeriod.value);
    if (request !== analyticsRequest) return;
    liveCount.textContent = formatCount(data.active) + ' ブラウザ';
    results.append(
      analyticsTable('サイト全体', ['期間','訪問ブラウザ数','閲覧数'],
        data.totals.map(row => [row.label, formatCount(row.users), formatCount(row.views)])),
      analyticsTable('よく見られているページ（上位10件）', ['ページ','閲覧数'],
        data.pages.map(row => [analyticsPageName(row.label), formatCount(row.count)])),
      analyticsTable('流入元（上位10件）', ['流入元','閲覧数'],
        data.sources.map(row => [row.label, formatCount(row.count)]))
    );
    message.textContent = '日本時間で集計。訪問数は期間内に閲覧したブラウザの数です。端末やブラウザが違うと別に数えます。';
  } catch (error) {
    if (request === analyticsRequest) message.textContent = error.message || 'アクセス解析を読み込めませんでした。';
  }
}

async function refreshLive() {
  if (document.hidden || liveBusy) return;
  liveBusy = true;
  try {
    const {active} = await api('analytics?live=1');
    liveCount.textContent = formatCount(active) + ' ブラウザ';
  } catch {
    liveCount.textContent = '取得できませんでした';
  } finally {
    liveBusy = false;
  }
}

function startAnalytics() {
  analyticsTimer ??= setInterval(refreshLive, 15000);
  return loadAnalytics();
}

analyticsPeriod.onchange = () => void loadAnalytics();
byId('previous').onclick = () => load(page - 1);
byId('next').onclick = () => load(page + 1);

void setupAdminLogin(byId('login'), () => Promise.all([load(0),loadStats(),startAnalytics()]));
