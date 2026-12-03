const byId = id => document.getElementById(id);
const status = byId('status');
let secret = '';
let page = 0;

async function api(path, payload) {
  const response = await fetch('/api/contractors/operator/' + path, {
    method: payload ? 'POST' : 'GET',
    headers: {Authorization: 'Bearer ' + secret, ...(payload && {'Content-Type': 'application/json'})},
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
    byId('inbox').hidden = false;
    byId('previous').disabled = page === 0;
    byId('next').disabled = Math.max(registration.length, intake.length, mail.length) < 25;
    status.textContent = (page + 1) + 'ページ';
  } catch (error) {
    byId('inbox').hidden = true;
    status.textContent = error.message;
  }
}

byId('login').onsubmit = event => {
  event.preventDefault();
  secret = event.target.elements.secret.value.trim();
  event.target.reset();
  void load(0);
};
byId('previous').onclick = () => load(page - 1);
byId('next').onclick = () => load(page + 1);
