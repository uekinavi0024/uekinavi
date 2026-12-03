const form = document.getElementById('intake');
const status = document.getElementById('status');
const button = form.querySelector('button');
const contractor = new URL(location.href).searchParams.get('contractor');
const path = '/api/contractors/intake' + (contractor === null ? '' : '?contractor=' + encodeURIComponent(contractor));
const id = crypto.randomUUID();

async function start() {
  if (contractor !== null) {
    const response = await fetch(path);
    const data = await response.json();
    if (!response.ok) throw new Error(data.error);
    document.getElementById('heading').textContent = data.company + 'への依頼';
    document.getElementById('request-note').hidden = false;
  }
  button.disabled = false;
}

form.onsubmit = async event => {
  event.preventDefault();
  button.disabled = true;
  status.textContent = '送信中です。';
  try {
    const values = new FormData(form);
    const response = await fetch(path, {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({...Object.fromEntries(values), id, consent: values.has('consent')})
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error);
    form.reset();
    form.hidden = true;
    status.textContent = '受け付けました。';
  } catch (error) {
    status.textContent = error.message || '送信できませんでした。';
    button.disabled = false;
  }
};
start().catch(error => { status.textContent = error.message; });
