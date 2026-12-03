fetch('/api/garden/status', {cache:'no-store'})
  .then(response => response.ok ? response.json() : null)
  .then(status => {
    if (status?.consultation) document.getElementById('garden-consultation').hidden = false;
  })
  .catch(() => {});

fetch('./api/contractors/status', {cache: 'no-store'})
  .then(response => response.ok ? response.json() : null)
  .then(status => {
    if (!status?.enabled) return;
    for (const mode of ['register', 'login']) {
      const pending = document.getElementById('contractor-' + mode + '-pending');
      const card = document.createElement('button');
      card.className = 'home-tile';
      card.type = 'button';
      pending.lastElementChild.remove();
      card.append(...pending.childNodes);
      card.onclick = () => { location.href = './contractors.html?view=' + mode; };
      pending.replaceWith(card);
    }
    const signup = document.createElement('a');
    signup.href = './contractors.html?view=register';
    signup.textContent = '無料で登録する';
    document.getElementById('contractor-signup-status').replaceChildren(signup);
    document.getElementById('contractor-fee').textContent = '登録料・月額料金・紹介手数料 0円';
  })
  .catch(() => {});
