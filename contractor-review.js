const token = location.hash.slice(1);
const form = document.querySelector('form');
const status = document.querySelector('[role="status"]');
form.hidden = !/^[a-f0-9]{64}$/.test(token);
if (form.hidden) status.textContent = '運営から届いた口コミリンクを開いてください。';

form.addEventListener('submit', async event => {
  event.preventDefault();
  const button = form.querySelector('button');
  button.disabled = true;
  try {
    const response = await fetch('/api/contractors/reviews', {
      method:'POST', headers:{'Content-Type':'application/json'},
      body:JSON.stringify({token, rating:Number(form.elements.rating.value), review:form.elements.review.value})
    });
    if (!response.ok) throw new Error((await response.json()).error);
    history.replaceState(null, '', location.pathname);
    form.reset();
    form.hidden = true;
    status.textContent = '口コミを受け付けました。';
  } catch (error) {
    status.textContent = error.message;
  } finally {
    button.disabled = false;
  }
});
