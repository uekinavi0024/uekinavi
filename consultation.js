import {addPolicyLinks} from './policy-links.js';
const byId = id => document.getElementById(id);
const statusText = value => { byId('status').textContent = value; };
let secret = '';
let policyVersion;
let offset = 0;

async function api(path, data) {
  const headers = {};
  if (path.startsWith('admin/')) headers.Authorization = 'Bearer ' + secret;
  if (data !== undefined) headers['Content-Type'] = 'application/json';
  const response = await fetch('/api/garden/' + path, {
    cache: 'no-store',
    method: data === undefined ? 'GET' : 'POST',
    headers,
    body: data === undefined ? undefined : JSON.stringify(data)
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error);
  return result;
}

function element(tag, text) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  return node;
}

function appendButton(container, label, run) {
  const button = element('button', label);
  button.type = 'button';
  button.addEventListener('click', async () => {
    button.disabled = true;
    try { await run(); } catch (error) { statusText(error.message); }
    finally { button.disabled = false; }
  });
  container.append(button);
}

async function encodePhoto(file) {
  if (!file.size) return undefined;
  if (file.size > 15_000_000) throw new Error('写真は15 MB以下のJPEG、PNG、WebPを選んでください。');
  const bitmap = await createImageBitmap(file).catch(() => {
    throw new Error('写真を開けませんでした。JPEG、PNG、WebPを選んでください。');
  });
  try {
    const canvas = document.createElement('canvas');
    const scale = Math.min(1, 1100 / Math.max(bitmap.width, bitmap.height));
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext('2d', {alpha: false});
    context.fillStyle = '#fff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    for (const quality of [0.82, 0.65, 0.45]) {
      const photo = canvas.toDataURL('image/jpeg', quality).split(',')[1];
      if (photo && photo.length <= 500000) return photo;
    }
    throw new Error('写真を小さくしてからもう一度お試しください。');
  } finally { bitmap.close(); }
}

byId('consultation').addEventListener('submit', async event => {
  event.preventDefault();
  const form = event.currentTarget;
  const submit = event.submitter;
  const data = new FormData(form);
  submit.disabled = true;
  statusText('送信しています。');
  try {
    await api('consultations', {
      category: data.get('category'), email: data.get('email'),
      question: data.get('question'), photo: await encodePhoto(data.get('photo')),
      acceptPrivacy: data.has('privacy'), publicationConsent: data.has('publication'),
      website: data.get('website'), policyVersion
    });
    form.reset();
    form.hidden = true;
    statusText('相談を受け付けました。運営者からの回答は、入力したメールアドレスにお送りします。');
  } catch (error) { statusText(error.message); }
  finally { submit.disabled = false; }
});

function addTextArea(container, title, length) {
  const label = element('label', title);
  const field = element('textarea');
  field.maxLength = length;
  label.append(field);
  container.append(label);
  return field;
}

async function loadAdmin(page = 0) {
  const consultations = await api('admin/consultations?offset=' + page);
  offset = page;
  const list = byId('admin-list');
  list.replaceChildren();
  byId('login').hidden = true;
  byId('admin-controls').hidden = false;
  byId('previous').disabled = !offset;
  byId('next').disabled = consultations.length < 25;
  statusText(consultations.length ? `${offset + 1}〜${offset + consultations.length}件目` : 'このページに相談はありません。');
  for (const item of consultations) {
    const card = element('article');
    const path = 'admin/consultations/' + item.id;
    const mail = (sent, code) => sent ? '送信済み' : code == null ? '送信待ち' : '送信エラー（' + code + '）';
    card.append(element('h2', item.category + '・' + (item.answered_at ? '回答済み' : '未回答')),
      element('p', new Date(item.created_at * 1000).toLocaleString('ja-JP', {timeZone:'Asia/Tokyo'})),
      element('p', item.email), element('p', item.question),
      element('p', '運営者への通知　' + mail(item.new_sent, item.new_status)));
    if (item.has_photo) appendButton(card, '写真を確認', async () => {
      if (card.querySelector('img')) return;
      const image = element('img');
      image.alt = '相談写真';
      image.src = 'data:image/jpeg;base64,' + await api(path + '/photo');
      card.append(image);
    });
    if (item.answered_at) {
      card.append(element('p', item.answer), element('p', '回答のメール　' + mail(item.answer_sent, item.answer_status)));
    } else {
      const answer = addTextArea(card, 'お客様への回答', 5000);
      appendButton(card, '回答を保存してメール送信', async () => {
        await api(path + '/answer', {answer:answer.value});
        await loadAdmin(offset);
      });
    }
    if (item.answered_at && item.publication_consent) {
      const editor = element('details');
      editor.append(element('summary', item.published ? 'Q&A掲載中' : '匿名のQ&Aとして掲載'));
      const question = addTextArea(editor, '公開用の質問', 4000);
      const answer = addTextArea(editor, '公開用の回答', 5000);
      const check = element('label');
      const reviewed = element('input');
      reviewed.type = 'checkbox';
      check.append(reviewed, ' 個人を特定できる情報が含まれていないことを確認した');
      editor.append(check);
      appendButton(editor, 'Q&Aを公開', async () => {
        await api(path + '/qa', {question:question.value, answer:answer.value, reviewed:reviewed.checked});
        await loadAdmin(offset);
      });
      if (item.published) appendButton(editor, '掲載を取り下げる', async () => {
        await api(path + '/qa', {unpublish:true});
        await loadAdmin(offset);
      });
      card.append(editor);
    }
    list.append(card);
  }
}

byId('login').addEventListener('submit', async event => {
  event.preventDefault();
  const form = event.currentTarget;
  secret = new FormData(form).get('secret').trim();
  form.reset();
  try { await loadAdmin(); } catch (error) { secret = ''; statusText(error.message); }
});
byId('previous').onclick = () => loadAdmin(Math.max(0, offset - 25)).catch(error => statusText(error.message));
byId('next').onclick = () => loadAdmin(offset + 25).catch(error => statusText(error.message));
byId('logout').onclick = () => location.reload();

async function start() {
  const admin = location.hash === '#admin';
  if (admin) byId('email-view').hidden = true;
  const status = await api('status');
  if (!status.consultation) {
    if (admin) statusText('相談管理画面は現在利用できません。');
    return;
  }
  if (admin) {
    byId('title').textContent = 'お庭相談の管理';
    byId('admin-view').hidden = false;
    statusText('');
    return;
  }
  byId('email-view').hidden = true;
  policyVersion = status.policyVersion;
  if (policyVersion) addPolicyLinks(byId('consultation-policy-links'), ['terms', 'disclaimer', 'privacy', 'customers']);
  byId('public-view').hidden = false;
  statusText('');
  const results = await api('qa');
  if (results.length) {
    byId('qa').hidden = false;
    for (const item of results) {
      const card = element('article');
      card.append(element('h3', item.question), element('p', item.answer));
      byId('qa-list').append(card);
    }
  }
}
start().catch(() => {
  if (location.hash === '#admin') statusText('受付状況を確認できませんでした。時間をおいてお試しください。');
});
