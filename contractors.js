import {addPolicyLinks} from './policy-links.js';
import {prefectures} from './contractor-prefectures.js';

const element = id => document.getElementById(id);
const profile = element('profile');
const account = element('account');
const status = element('status');
const pageParams = new URL(location.href).searchParams;
const view = pageParams.get('view');
const upgrading = view === 'register' && pageParams.get('upgrade') === 'journal';
let activeAccount = null;
let photos = [];
let avatar;
let avatarSource;
let avatarChanged = false;
const avatarInput = element('avatar-input');

function showAvatar() {
  element('avatar-editor').hidden = !avatar;
  element('avatar-remove').hidden = !avatar;
  element('avatar-permission-label').hidden = !avatar || !avatarChanged;
  for (const axis of ['avatar-x', 'avatar-y']) element(axis).disabled = !avatarSource;
  if (avatar) element('avatar-preview').src = avatar;
}

function cropAvatar() {
  const image = avatarSource;
  const side = Math.min(image.naturalWidth, image.naturalHeight);
  const x = (image.naturalWidth - side) * Number(element('avatar-x').value) / 100;
  const y = (image.naturalHeight - side) * Number(element('avatar-y').value) / 100;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = Math.min(side, 192);
  const paint = canvas.getContext('2d', {alpha: false});
  paint.fillStyle = '#fff';
  paint.fillRect(0, 0, canvas.width, canvas.height);
  paint.drawImage(image, x, y, side, side, 0, 0, canvas.width, canvas.height);
  avatar = canvas.toDataURL('image/jpeg', 0.78);
  showAvatar();
}

avatarInput.onchange = async () => {
  const [file] = avatarInput.files;
  avatarInput.value = '';
  if (!file) return;
  avatarInput.disabled = true;
  try {
    const image = new Image();
    image.src = await compress(file);
    await image.decode();
    avatarSource = image;
    avatarChanged = true;
    element('avatar-x').value = element('avatar-y').value = 50;
    element('avatar-permission').checked = false;
    cropAvatar();
  } catch (error) {
    status.textContent = error.message;
  } finally {
    avatarInput.disabled = false;
  }
};
for (const axis of ['avatar-x', 'avatar-y']) element(axis).oninput = cropAvatar;
element('avatar-remove').onclick = () => {
  avatarSource = undefined;
  avatar = null;
  avatarChanged = true;
  showAvatar();
};
let policyVersion;

for (const prefecture of prefectures) profile.elements.prefecture.add(new Option(prefecture, prefecture));

async function api(route, method = 'GET', body) {
  const response = await fetch('./api/contractors/' + route, {
    method, cache: 'no-store', credentials: 'same-origin',
    ...(body && {headers: {'Content-Type': 'application/json'}, body: JSON.stringify(body)})
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data.error || '通信できませんでした。時間をおいてお試しください。');
    error.status = response.status;
    throw error;
  }
  return data;
}

function renderPhotos() {
  element('photos').replaceChildren(...photos.map((source, index) => {
    const item = document.createElement('div');
    const image = new Image();
    image.src = source;
    image.alt = '施工実績写真 ' + (index + 1);
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.textContent = '写真' + (index + 1) + 'を削除';
    remove.onclick = () => {
      photos.splice(index, 1);
      renderPhotos();
    };
    item.append(image, remove);
    return item;
  }));
}

function renderAccount(data) {
  activeAccount = data;
  const editing = Boolean(data);
  const login = !editing && view !== 'register';
  element('heading').textContent = login || editing ? '業者マイページ' : upgrading ? '顧客管理から業者登録へ移行' : '業者無料登録';
  const link = element('switch-view');
  link.hidden = editing;
  link.href = login ? '?view=register' : '?view=login';
  link.textContent = login ? '無料登録' : 'ログイン';
  element('profile-summary').hidden = !editing;
  element('fee').hidden = editing;
  element('registration-fields').hidden = editing;
  for (const field of element('registration-fields').querySelectorAll('input')) {
    field.disabled = editing;
    if (editing) field.value = field.type === 'checkbox' ? field.value : '';
  }
  profile.hidden = login;
  account.hidden = !login;
  element('save').textContent = editing ? '登録情報を保存' : '無料で登録する';
  if (!data) return;
  account.reset();
  const info = data.profile;
  profile.elements.email.value = data.email;
  for (const field of ['publicEmail', 'instagram', 'website']) {
    profile.elements[field].value = info[field] || '';
  }
  const labels = {pending: '確認待ち', verified: '確認済み', rejected: '要確認'};
  element('verification').textContent = '本人・事業者確認 ' + (labels[data.verification] || '確認待ち') + ' ／ ' + data.email;
  for (const field of ['company', 'contact', 'prefecture', 'municipality', 'address', 'phone', 'intro']) {
    profile.elements[field].value = info[field];
  }
  profile.elements.listed.checked = info.listed === true;
  profile.elements.areas.value = info.areas.join('\n');
  for (const box of profile.querySelectorAll('[name=services]')) box.checked = info.services.includes(box.value);
  photos = [...info.photos];
  avatar = info.avatar;
  avatarChanged = false;
  avatarSource = undefined;
  showAvatar();
  renderPhotos();
  const inbox = element('messages-inbox');
  fetch('/api/messages/threads?role=pro', {cache:'no-store'}).then(async response => {
    if (!response.ok || activeAccount !== data) return;
    const {threads} = await response.json();
    const unread = threads.reduce((total, thread) => total + thread.unread, 0);
    inbox.textContent = unread ? 'メッセージ（未読 ' + unread + '件）' : 'メッセージ';
    inbox.hidden = false;
  }).catch(() => {});
}

async function start() {
  try {
    const config = await api('status');
    if (!config.enabled) {
      status.textContent = '業者登録・マイページは現在準備中です。';
      return;
    }
    const privacy = new URL(config.privacyUrl, location.href);
    if (privacy.protocol !== 'https:') throw new Error('個人情報の取り扱いページを確認できませんでした。');
    element('privacy').href = privacy.href;
    policyVersion = config.policyVersion;
    if (policyVersion) addPolicyLinks(element('registration-policy-links'), ['terms', 'disclaimer', 'privacy', 'contractors']);
    if (upgrading) {
      renderAccount(null);
      status.textContent = '顧客管理で使っているメールアドレスとパスワードで申請してください。保存済みの記録を引き継げます。';
      return;
    }
    const data = await api('profile').catch(error => {
      if (error.status === 401) return null;
      throw error;
    });
    status.textContent = '';
    renderAccount(data);
  } catch (error) {
    status.textContent = error.message;
  }
}

async function submit(button, action) {
  button.disabled = true;
  status.textContent = '処理中です。';
  try { await action(); } catch (error) { status.textContent = error.message; }
  finally { button.disabled = false; }
}

account.onsubmit = event => {
  event.preventDefault();
  void submit(element('login-button'), async () => {
    renderAccount(await api('login', 'POST', Object.fromEntries(new FormData(account))));
    status.textContent = 'ログインしました。';
  });
};

profile.onsubmit = event => {
  event.preventDefault();
  if (element('photo-input').disabled || avatarInput.disabled) return;
  void submit(element('save'), async () => {
    const data = new FormData(profile);
    const input = Object.fromEntries(data);
    input.areas = data.get('areas').split(/\r?\n/).map(area => area.trim()).filter(Boolean);
    input.services = data.getAll('services');
    input.listed = data.has('listed');
    input.acceptPrivacy = data.has('acceptPrivacy');
    input.policyVersion = policyVersion;
    input.photos = photos;
    if (avatarChanged) {
      if (avatar && !element('avatar-permission').checked) throw new Error('プロフィール画像を公開する権限を確認してください。');
      if (avatar?.length > 40000) throw new Error('プロフィール画像を小さくしてから追加してください。');
      input.avatar = avatar;
      input.avatarPermission = Boolean(avatar);
    }
    const editing = Boolean(activeAccount);
    if (!input.services.length) throw new Error('仕事内容を1つ以上選んでください。');
    renderAccount(await api(editing ? 'profile' : upgrading ? 'upgrade' : 'register', editing ? 'PUT' : 'POST', input));
    history.replaceState(null, '', '?view=login');
    status.textContent = editing ? '登録情報を保存しました。' : '登録できました。本人・事業者確認は確認待ちです。';
  });
};

element('logout').onclick = () => {
  void submit(element('logout'), async () => {
    await api('logout', 'POST');
    location.replace('?view=login');
  });
};

async function compress(file) {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 12000000) {
    throw new Error('12MB以下のJPEG・PNG・WebP画像を選んでください。');
  }
  const image = new Image();
  const url = URL.createObjectURL(file);
  try {
    image.src = url;
    await image.decode();
    const ratio = Math.min(1, 900 / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(image.naturalWidth * ratio));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * ratio));
    const paint = canvas.getContext('2d');
    paint.fillStyle = '#fff';
    paint.fillRect(0, 0, canvas.width, canvas.height);
    paint.drawImage(image, 0, 0, canvas.width, canvas.height);
    for (const quality of [0.78, 0.65, 0.5, 0.35, 0.2]) {
      const encoded = canvas.toDataURL('image/jpeg', quality);
      if (encoded.length <= 210000) return encoded;
    }
    throw new Error('写真を小さくしてから追加してください。');
  } finally {
    URL.revokeObjectURL(url);
  }
}

element('photo-input').onchange = async event => {
  const input = event.currentTarget;
  const files = Array.from(input.files);
  input.value = '';
  if (photos.length + files.length > 3) {
    status.textContent = '施工実績写真は3枚までです。';
    return;
  }
  input.disabled = true;
  try {
    const added = [];
    for (const file of files) added.push(await compress(file));
    photos.push(...added);
    renderPhotos();
    status.textContent = '写真を追加しました。登録または保存すると反映されます。';
  } catch (error) {
    status.textContent = error.message;
  } finally {
    input.disabled = false;
  }
};

void start();
