const form = document.getElementById('auth');
const list = document.getElementById('reports');
const status = document.getElementById('status');
let secret = '';

async function api(route, payload) {
  const response = await fetch('/api/contractors/moderation/' + route, {
    method: payload ? 'POST' : 'GET',
    headers: {Authorization: 'Bearer ' + secret, ...(payload && {'Content-Type': 'application/json'})},
    body: payload && JSON.stringify(payload)
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error);
  return data;
}

function text(tag, value) {
  const node = document.createElement(tag);
  node.textContent = value;
  return node;
}

async function load() {
  const reports = await api('reports');
  list.replaceChildren();
  status.textContent = reports.length ? '未処理の通報（最大50件）' : '未処理の通報はありません。';
  for (const report of reports) {
    const row = document.createElement('article');
    row.append(text('h2', report.company), text('p', report.reason), text('p', report.detail),
      text('p', new Date(report.created_at * 1000).toLocaleString('ja-JP', {timeZone: 'Asia/Tokyo'})));
    const actions = document.createElement('select');
    actions.setAttribute('aria-label', '通報への対応');
    for (const [label, value] of [['対応を選択', ''], ['措置なしで処理', 'dismiss'],
      ['掲載停止', 'suspend'], ['登録解除', 'revoke']]) actions.add(new Option(label, value));
    const save = text('button', '対応を保存');
    save.onclick = async () => {
      if (!actions.value || !confirm('「' + actions.selectedOptions[0].textContent + '」を適用しますか？')) return;
      save.disabled = true;
      try {
        await api('resolve', {id: report.id, action: actions.value});
        await load();
      } catch (error) {
        status.textContent = error.message;
      } finally {
        save.disabled = false;
      }
    };
    row.append(actions, save);
    list.append(row);
  }
}

form.addEventListener('submit', async event => {
  event.preventDefault();
  secret = form.elements.secret.value.trim();
  form.reset();
  list.replaceChildren();
  try {
    await load();
    await loadJobs();
  } catch (error) {
    jobs.hidden = true;
    secret = '';
    status.textContent = error.message;
  }
});

const jobs = document.getElementById('jobs');
const jobForm = document.getElementById('job-form');
const reviewQueue = document.getElementById('review-queue');
const jobStatus = document.getElementById('job-status');
const companyQuery = document.getElementById('company-query');
const reviewLink = document.getElementById('review-link');

async function loadJobs() {
  try {
    const {contractors, pending} = await api('jobs?q=' + encodeURIComponent(companyQuery.value));
    jobs.hidden = false;
    jobForm.elements.company.replaceChildren(new Option('業者を選択', ''));
    for (const entry of contractors) jobForm.elements.company.add(new Option(entry.company, entry.id));
    reviewQueue.replaceChildren();
    for (const entry of pending) {
      const row = document.createElement('article');
      row.append(text('h3', entry.company), text('p', '星 ' + entry.rating + '/5'), text('p', entry.review));
      for (const [label, action] of [['公開する', 'publish'], ['公開しない', 'reject']]) {
        const button = text('button', label);
        button.onclick = async () => {
          if (!confirm(label + 'でよろしいですか？')) return;
          try {
            await api('reviews', {id:entry.id, action});
            await loadJobs();
          } catch (error) {
            jobStatus.textContent = error.message;
          }
        };
        row.append(button);
      }
      reviewQueue.append(row);
    }
  } catch (error) {
    jobStatus.textContent = error.message;
  }
}

document.getElementById('company-search').addEventListener('submit', event => {
  event.preventDefault();
  loadJobs();
});

jobForm.addEventListener('submit', async event => {
  event.preventDefault();
  const button = jobForm.querySelector('button');
  button.disabled = true;
  try {
    const result = await api('jobs', {id:jobForm.elements.company.value, reference:jobForm.elements.reference.value});
    reviewLink.value = result.link;
    reviewLink.hidden = false;
    reviewLink.select();
    jobStatus.textContent = '施工完了を登録しました。口コミリンクをコピーし、お客様本人にお渡しください。';
    jobForm.reset();
  } catch (error) {
    jobStatus.textContent = error.message;
  } finally {
    button.disabled = false;
  }
});
