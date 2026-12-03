import {addPolicyLinks} from './policy-links.js';
fetch('./api/contractors/status', {cache: 'no-store'})
  .then(response => response.ok ? response.json() : null)
  .then(status => {
    if (status?.policyVersion) addPolicyLinks(document.getElementById('footer-policy-links'),
      ['terms', 'disclaimer', 'privacy', 'contractors', 'customers']);
    if (!status?.enabled) return;
    for (const mode of ['register', 'login']) {
      const pending = document.getElementById('contractor-' + mode + '-pending');
      const card = document.createElement('a');
      card.className = 'home-tile';
      card.href = './contractors.html?view=' + mode;
      pending.lastElementChild.remove();
      card.append(...pending.childNodes);
      pending.replaceWith(card);
    }
    const signup = document.createElement('a');
    signup.href = './contractors.html?view=register';
    signup.textContent = '無料で登録する';
    document.getElementById('contractor-signup-status').replaceChildren(signup);
    document.getElementById('contractor-fee').textContent = '登録料・月額料金・紹介手数料 0円';
  })
  .catch(() => {});
