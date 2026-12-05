(() => {
  if (location.origin !== 'https://uekinavi.com' || location.search ||
      navigator.globalPrivacyControl || navigator.doNotTrack === '1') return;
  const record = () => {
    if (document.visibilityState !== 'visible') return;
    document.removeEventListener('visibilitychange', record);
    try {
      let visitor = localStorage.getItem('uekinavi.analytics.visitor');
      if (!visitor) {
        visitor = crypto.randomUUID();
        localStorage.setItem('uekinavi.analytics.visitor', visitor);
      }
      let source = '';
      if (document.referrer) {
        const referrer = new URL(document.referrer);
        if (referrer.origin !== location.origin) source = referrer.hostname;
      }
      if (!source) source = sessionStorage.getItem('uekinavi.analytics.source') || '';
      sessionStorage.setItem('uekinavi.analytics.source',source);
      fetch('/api/site-page-view',{method:'POST',headers:{'Content-Type':'application/json'},keepalive:true,
        body:JSON.stringify({visitor,path:location.pathname,source})}).catch(() => {});
    } catch { /* Viewing the page works when analytics storage is unavailable. */ }
  };
  document.addEventListener('visibilitychange',record);
  record();
})();
