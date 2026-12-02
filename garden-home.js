fetch('/api/garden/status', {cache:'no-store'})
  .then(response => response.ok ? response.json() : null)
  .then(status => {
    if (status?.consultation) document.getElementById('garden-consultation').hidden = false;
  })
  .catch(() => {});
