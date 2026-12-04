import {prefectures, works} from './contractor-prefectures.js';

const form = document.getElementById('search');
const status = document.getElementById('status');
const results = document.getElementById('results');
const countStatus = document.getElementById('contractor-count');
const more = document.getElementById('more');
const submit = form.querySelector('button');
let criteria;
let page = 1;

const prefectureOptions = prefectures.map(value => new Option(value, value));
for (const option of prefectureOptions) form.elements.prefecture.add(option);
for (const value of works) form.elements.service.add(new Option(value));

async function loadCounts() {
  try {
    const response = await fetch('/api/contractors/directory/counts', {cache: 'no-store'});
    if (!response.ok) throw new Error();
    const {total, byPrefecture} = await response.json();
    for (const option of prefectureOptions) {
      option.text = option.value + '（' + byPrefecture[option.value].toLocaleString('ja-JP') + '社）';
    }
    countStatus.textContent = '全国の登録造園業者数：' + total.toLocaleString('ja-JP') + '社';
  } catch {
    for (const option of prefectureOptions) option.text = option.value;
    countStatus.textContent = '登録業者数を取得できませんでした。';
  }
}

window.addEventListener('pageshow', () => void loadCounts());

function reportForm(id) {
  const details = document.createElement('details');
  const summary = document.createElement('summary');
  summary.textContent = '掲載内容・対応を通報する';
  const form = document.createElement('form');
  const reason = document.createElement('select');
  reason.setAttribute('aria-label', '通報理由');
  for (const value of ['掲載内容が事実と異なる', '不適切な勧誘・対応', '個人情報・権利の侵害', 'その他']) {
    reason.add(new Option(value));
  }
  const detail = document.createElement('textarea');
  detail.required = true;
  detail.maxLength = 1000;
  detail.setAttribute('aria-label', '通報の詳細');
  detail.placeholder = '個人名や住所などを含めず、具体的な状況をご入力ください。';
  const submit = document.createElement('button');
  submit.textContent = '通報を送信';
  const feedback = document.createElement('p');
  feedback.setAttribute('role', 'status');
  form.append(reason, detail, submit, feedback);
  details.append(summary, form);
  form.onsubmit = async event => {
    event.preventDefault();
    submit.disabled = true;
    try {
      const response = await fetch('/api/contractors/report', {
        method: 'POST', headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({id, reason: reason.value, detail: detail.value})
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      form.reset();
      feedback.textContent = '通報を受け付けました。';
    } catch (error) {
      feedback.textContent = error.message;
    } finally {
      submit.disabled = false;
    }
  };
  return details;
}

function contractorCard(contractor) {
  const card = document.createElement('article');
  const heading = document.createElement('h2');
  const avatar = new Image(44, 44);
  avatar.alt = '';
  avatar.loading = 'lazy';
  avatar.decoding = 'async';
  avatar.style.cssText = 'border-radius:50%;vertical-align:middle;margin-inline-end:8px;object-fit:cover';
  avatar.src = contractor.hasAvatar ? '/api/contractors/directory/' + encodeURIComponent(contractor.id) + '/avatar' : '/icon-v16.svg';
  avatar.addEventListener('error', () => { avatar.src = '/icon-v16.svg'; }, {once: true});
  const name = document.createElement('a');
  name.href = '/pro/' + encodeURIComponent(contractor.id);
  name.textContent = contractor.company;
  heading.append(avatar, name);
  card.append(heading);
  const lines = [
    '所在地：' + contractor.prefecture + contractor.municipality,
    '対応地域：' + contractor.areas.join('、'),
    '仕事内容：' + contractor.services.join('、'),
    contractor.intro
  ];
  for (const line of lines.filter(Boolean)) {
    const paragraph = document.createElement('p');
    paragraph.textContent = line;
    card.append(paragraph);
  }
  const phone = document.createElement('a');
  phone.href = 'tel:' + contractor.phone.replace(/[^+0-9]/g, '');
  phone.textContent = '電話する ' + contractor.phone;
  const notice = document.createElement('p');
  notice.textContent = '見積もり・工事契約・お支払いは業者と直接ご確認ください。ご依頼前に、作業範囲と追加費用の条件をご確認ください。';
  card.append(phone, notice);
  if (contractor.id) {
    const request = document.createElement('a');
    request.href = '/operator-intake.html?contractor=' + encodeURIComponent(contractor.id);
    request.textContent = 'この業者への依頼を送る';
    card.append(request);
  }
  if (Number.isInteger(contractor.completedJobs)) card.append(reviewDetails(contractor));
  if (contractor.reportable) card.append(reportForm(contractor.id));
  return card;
}

async function search(nextPage) {
  submit.disabled = more.disabled = true;
  status.textContent = '検索しています。';
  try {
    const params = new URLSearchParams(criteria);
    params.set('page', nextPage);
    const response = await fetch('./api/contractors/directory?' + params);
    if (!response.ok) throw new Error();
    const data = await response.json();
    results.append(...data.contractors.map(contractorCard));
    page = nextPage;
    more.hidden = !data.more;
    status.textContent = results.children.length
      ? results.children.length + '件を表示中'
      : '条件に合う掲載業者は見つかりませんでした。市区町村や仕事内容を変えて検索できます。';
  } catch {
    status.textContent = '検索できませんでした。時間をおいて再度お試しください。';
  } finally {
    submit.disabled = more.disabled = false;
  }
}

form.addEventListener('submit', event => {
  event.preventDefault();
  criteria = new FormData(form);
  results.replaceChildren();
  more.hidden = true;
  void search(1);
});
more.addEventListener('click', () => void search(page + 1));

function reviewDetails(contractor) {
  const section = document.createElement('div');
  const stats = document.createElement('p');
  stats.textContent = '植木ナビ確認済みの施工実績 ' + contractor.completedJobs + '件';
  section.append(stats);
  if (!contractor.reviewCount) return section;
  const details = document.createElement('details');
  const summary = document.createElement('summary');
  summary.textContent = '★ ' + contractor.averageRating.toFixed(1) + ' / 5（口コミ ' + contractor.reviewCount + '件）';
  details.append(summary);
  const feedback = document.createElement('div');
  feedback.setAttribute('aria-live', 'polite');
  details.append(feedback);
  details.addEventListener('toggle', async () => {
    if (!details.open || feedback.dataset.loaded) return;
    feedback.dataset.loaded = 'loading';
    try {
      const response = await fetch('/api/contractors/reviews?' + new URLSearchParams({id:contractor.id}));
      if (!response.ok) throw new Error();
      for (const entry of await response.json()) {
        const paragraph = document.createElement('p');
        paragraph.textContent = '★ ' + entry.rating + ' / 5 ｜ ' + entry.review;
        feedback.append(paragraph);
      }
      feedback.dataset.loaded = 'yes';
    } catch {
      feedback.textContent = '口コミを読み込めませんでした。';
      delete feedback.dataset.loaded;
    }
  });
  section.append(details);
  return section;
}
