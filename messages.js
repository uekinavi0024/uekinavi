const params = new URLSearchParams(location.search);
const pro = params.get('role') === 'pro';
const contractor = params.get('contractor');
const byId = id => document.getElementById(id);
const status = text => { byId('status').textContent = text; };
const token = new URLSearchParams(location.hash.slice(1)).get('verify');
if (location.hash === '#privacy') byId('privacy').open = true;
if (token) history.replaceState(null, '', location.pathname + location.search);
let threadId;
let cursor;
let submissionId;

function endpoint(path) {
  const url = new URL('/api/messages/' + path, location.origin);
  if (pro) url.searchParams.set('role', 'pro');
  return url;
}

async function api(path, body) {
  const response = await fetch(endpoint(path), body === undefined ? {cache:'no-store'} : {
    method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(body)
  });
  const item = await response.json();
  if (!response.ok) throw Object.assign(new Error(item.error), {status:response.status});
  return item;
}

async function run(button, action) {
  button.disabled = true;
  status('');
  try { await action(); } catch (error) { status(error.message || '通信できませんでした。'); }
  finally { button.disabled = false; }
}

async function inbox(select = false) {
  try {
    const {threads} = await api('threads');
    byId('inbox').hidden = false;
    byId('guest-logout').hidden = pro;
    byId('auth').hidden = true;
    byId('new').hidden = pro || !contractor;
    byId('threads').replaceChildren(...threads.map(thread => {
      const li = document.createElement('li');
      const button = document.createElement('button');
      button.textContent = (pro ? thread.nickname : thread.company) + (thread.unread ? '（未読 ' + thread.unread + '件）' : '');
      button.onclick = () => run(button, () => openThread(thread.id));
      li.append(button);
      return li;
    }));
    if (!threads.length && !contractor) status('やり取りはまだありません。');
    if (select && threads.length === 1 && !contractor) await openThread(threads[0].id);
  } catch (error) {
    if (error.status !== 401) throw error;
    if (pro) {
      status('業者マイページでログインしてください。');
      const link = document.createElement('a');
      link.href = '/contractors.html';
      link.textContent = ' 業者マイページ';
      byId('status').append(link);
    } else {
      byId('auth').hidden = false;
    }
  }
}

function renderMessage(message) {
  const row = document.createElement('article');
  const label = document.createElement('small');
  label.textContent = ((pro ? message.sender === 'pro' : message.sender === 'guest') ? '自分' : '相手') + ' · ' +
    new Date(message.created_at * 1000).toLocaleString('ja-JP');
  row.append(label);
  if (message.body) {
    const text = document.createElement('p');
    text.textContent = message.body;
    row.append(text);
  }
  if (message.hasPhoto) {
    const image = new Image();
    image.src = endpoint('threads/' + threadId + '/image/' + message.id);
    image.loading = 'lazy';
    image.alt = 'メッセージの添付写真';
    const line = document.createElement('p');
    line.append(image);
    row.append(line);
  }
  return row;
}

async function openThread(id, previous) {
  const data = await api('threads/' + id + (previous ? '?before=' + previous : ''));
  if (threadId !== id) byId('compose').reset();
  threadId = id;
  if (!previous) submissionId = undefined;
  cursor = data.before;
  byId('older').hidden = !cursor;
  byId('thread').hidden = false;
  byId('thread-title').textContent = data.label;
  byId('compose').hidden = Boolean(data.blocked);
  byId('block').hidden = Boolean(data.blocked);
  const rows = data.messages.map(renderMessage);
  if (previous) byId('messages').prepend(...rows);
  else byId('messages').replaceChildren(...rows);
  const latest = data.messages.at(-1);
  if (!previous && latest) {
    await api('threads/' + id + '/read', {through:latest.rowid});
    await inbox();
  }
}

async function photoData(file) {
  if (!file?.size) return null;
  if (file.size > 12000000 || !['image/jpeg','image/png','image/webp'].includes(file.type)) throw new Error('12MB以下のJPEG・PNG・WebPを選んでください。');
  const source = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = source;
    await image.decode();
    const scale = Math.min(1, 1050 / Math.max(image.width,image.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(image.width * scale));
    canvas.height = Math.max(1, Math.round(image.height * scale));
    canvas.getContext('2d',{alpha:false}).drawImage(image,0,0,canvas.width,canvas.height);
    for (const quality of [0.8,0.6,0.4]) {
      const photo = canvas.toDataURL('image/jpeg',quality).split(',')[1];
      if (photo && photo.length <= 270000) return photo;
    }
    throw new Error('写真が大きすぎます。');
  } finally { URL.revokeObjectURL(source); }
}

byId('verify').hidden = !token;
byId('verify').onclick = event => run(event.currentTarget, async () => {
  try { await api('verify',{token}); }
  catch (error) {
    if ([400,401].includes(error.status)) {
      byId('verify').hidden = true;
      byId('auth').hidden = false;
    }
    throw error;
  }
  byId('verify').hidden = true;
  await inbox(true);
});
byId('auth').onsubmit = event => {
  event.preventDefault();
  const fields = new FormData(event.currentTarget);
  void run(event.submitter, async () => {
    await api('start',{email:fields.get('email'),consent:fields.has('consent'),contractor});
    status('認証メールを送りました。15分以内にメールのリンクを開いてください。');
  });
};
byId('new').onsubmit = event => {
  event.preventDefault();
  const fields = new FormData(event.currentTarget);
  void run(event.submitter, async () => {
    const thread = await api('threads',{contractor,nickname:fields.get('nickname')});
    await openThread(thread.id);
  });
};
byId('compose').addEventListener('input', () => { submissionId = undefined; });
byId('compose').onsubmit = event => {
  event.preventDefault();
  const form = event.currentTarget;
  const fields = new FormData(form);
  const destination = threadId;
  submissionId ??= crypto.randomUUID();
  const id = submissionId;
  void run(event.submitter, async () => {
    const photo = await photoData(fields.get('photo'));
    await api('threads/' + destination,{id,body:fields.get('body'),photo});
    if (threadId === destination && submissionId === id) {
      form.reset();
      await openThread(destination);
    }
  });
};
byId('older').onclick = event => run(event.currentTarget, () => openThread(threadId,cursor));
for (const action of ['block','report']) {
  byId(action).onclick = event => run(event.currentTarget, async () => {
    if (!confirm(action === 'report' ? 'このやり取りを通報し、以後の送信を止めますか？' : '双方からの送信を止めますか？')) return;
    await api('threads/' + threadId + '/' + action,{});
    await openThread(threadId);
    status(action === 'report' ? '運営へ通報しました。' : 'このやり取りをブロックしました。');
  });
}
byId('guest-logout').onclick = event => run(event.currentTarget, async () => {
  await api('logout',{});
  location.reload();
});
if (!token) inbox(true).catch(error => status(error.message));
