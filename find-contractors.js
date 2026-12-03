import {prefectures, works} from './contractor-prefectures.js';

const form = document.getElementById('search');
const status = document.getElementById('status');
const results = document.getElementById('results');
const more = document.getElementById('more');
const submit = form.querySelector('button');
let criteria;
let page = 1;

for (const value of prefectures) form.elements.prefecture.add(new Option(value));
for (const value of works) form.elements.service.add(new Option(value));

function contractorCard(contractor) {
  const card = document.createElement('article');
  const heading = document.createElement('h2');
  heading.textContent = contractor.company;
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
