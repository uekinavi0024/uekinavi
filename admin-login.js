async function auth(route, code) {
  const response = await fetch('/api/admin-auth/' + route, {
    method: route === 'status' ? 'GET' : 'POST',
    headers: code ? {'X-Login-Code': code} : undefined,
    cache: 'no-store'
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error);
  return data;
}

export function adminLogout() {
  return auth('logout').then(() => location.reload());
}

export async function setupAdminLogin(container, load) {
  container.replaceChildren();
  const send = document.createElement('button');
  send.textContent = '管理者メールにコードを送る';
  const verify = document.createElement('form');
  verify.hidden = true;
  const label = document.createElement('label');
  label.textContent = '6桁のログインコード ';
  const code = document.createElement('input');
  code.inputMode = 'numeric';
  code.autocomplete = 'one-time-code';
  code.pattern = '[0-9]{6}';
  code.maxLength = 6;
  code.required = true;
  label.append(code);
  const submit = document.createElement('button');
  submit.textContent = 'ログイン';
  verify.append(label, submit);
  const status = document.createElement('p');
  status.setAttribute('role', 'status');
  const logout = document.createElement('button');
  logout.textContent = 'ログアウト';
  logout.hidden = true;
  container.append(send, verify, status, logout);

  const display = async () => {
    send.hidden = verify.hidden = true;
    logout.hidden = false;
    status.textContent = '';
    await load();
  };

  send.onclick = async () => {
    send.disabled = true;
    status.textContent = '送信しています。';
    try {
      const result = await auth('send');
      if (result.signedIn) await display();
      else {
        verify.hidden = false;
        send.textContent = 'コードを再送する';
        status.textContent = '管理者メールにコードを送信しました。10分以内に入力してください。';
        code.focus();
      }
    } catch (error) {
      status.textContent = error.message;
    } finally {
      send.disabled = false;
    }
  };

  verify.onsubmit = async event => {
    event.preventDefault();
    submit.disabled = true;
    try {
      await auth('verify', code.value);
      verify.reset();
      await display();
    } catch (error) {
      status.textContent = error.message;
    } finally {
      submit.disabled = false;
    }
  };

  logout.onclick = () => adminLogout().catch(error => { status.textContent = error.message; });
  try {
    if ((await auth('status')).signedIn) await display();
  } catch (error) {
    status.textContent = error.message;
  }
}
