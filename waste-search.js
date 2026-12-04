(() => {
  const form = document.getElementById('waste-form');
  const prefecture = document.getElementById('waste-prefecture');
  const municipality = document.getElementById('waste-municipality');
  const status = document.getElementById('waste-status');
  const results = document.getElementById('waste-results');
  const button = form.querySelector('button');
  const retry = document.getElementById('waste-retry');

  async function request(params = new URLSearchParams()) {
    const response = await fetch('/api/waste-facilities?' + params, {cache: 'no-store'});
    if (!response.ok) throw new Error('検索サービスに接続できませんでした。');
    return response.json();
  }

  async function loadPrefectures() {
    retry.hidden = true;
    status.textContent = '都道府県を読み込んでいます。';
    try {
      const data = await request();
      for (const name of data.prefectures) prefecture.add(new Option(name, name));
      button.disabled = false;
      status.textContent = '';
    } catch {
      status.textContent = '都道府県を読み込めませんでした。接続を確認してください。';
      retry.hidden = false;
    }
  }

  function link(label, href, external = false) {
    const element = document.createElement('a');
    element.textContent = label;
    element.href = href;
    if (external) {
      element.target = '_blank';
      element.rel = 'noopener noreferrer';
    }
    return element;
  }

  function card(facility) {
    const item = document.createElement('li');
    const name = document.createElement('h3');
    name.textContent = facility.name;
    const address = document.createElement('p');
    address.append(link(facility.address,
      'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(facility.address), true));
    const phone = document.createElement('p');
    if (facility.phone) {
      phone.append(link(facility.phone, 'tel:' + facility.phone.replaceAll('-', '')));
    } else {
      phone.textContent = '電話番号の掲載なし';
    }
    const source = document.createElement('p');
    source.className = 'note';
    source.append(link('情報源', facility.source, true), ' ・確認日 ' + facility.checkedAt);
    item.append(name, address, phone);
    for (const [key, label] of [
      ['hours', '搬入受付'], ['closed', '休業日'], ['materials', '受入品目'],
      ['price', '公表料金'], ['intake', '持ち込み条件']
    ]) {
      if (!facility[key]) continue;
      const note = document.createElement('p');
      note.textContent = label + '　' + facility[key];
      item.append(note);
    }
    if (facility.detailsSource) source.append(' ・ ', link('詳細の出典', facility.detailsSource, true));
    item.append(source);
    return item;
  }

  form.addEventListener('submit', async event => {
    event.preventDefault();
    button.disabled = true;
    results.replaceChildren();
    status.textContent = '検索しています。';

    const params = new URLSearchParams({prefecture: prefecture.value, municipality: municipality.value});
    try {
      const data = await request(params);
      const area = params.get('prefecture') + (params.get('municipality').trim() ? ' ' + params.get('municipality').trim() : '');
      if (data.coverage === 'uncollected') {
        status.textContent = area + 'の施設情報は未収集です。';
      } else {
        status.textContent = area + 'の検索結果 ' + data.total + '件（収集済みデータ内）';
        results.replaceChildren(...data.facilities.map(card));
      }
    } catch {
      status.textContent = '検索できませんでした。接続を確認して再度お試しください。';
    } finally {
      button.disabled = false;
    }
  });

  retry.addEventListener('click', loadPrefectures);
  document.getElementById('waste').addEventListener('waste:open', loadPrefectures, {once: true});
})();
