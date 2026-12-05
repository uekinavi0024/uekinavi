(() => {
  if (location.hostname !== 'uekinavi.com' || location.search || location.hash ||
      navigator.globalPrivacyControl || navigator.doNotTrack === '1') return;
  const id = 'G-VMW263BP5D';
  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  let referrer = '';
  try { referrer = new URL(document.referrer).origin; } catch {}
  const page = {page_location:location.origin+location.pathname,page_referrer:referrer,page_title:location.pathname};
  gtag('js', new Date());
  gtag('config', id, {send_page_view:false, allow_google_signals:false, allow_ad_personalization_signals:false, ...page});
  gtag('event', 'page_view', page);
  const tag = document.createElement('script');
  tag.async = true;
  tag.src = 'https://www.googletagmanager.com/gtag/js?id='+id;
  document.head.append(tag);
})();
