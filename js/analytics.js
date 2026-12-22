/* События аналитики (21.12). Подключение: <script src="/js/site-config.js"></script><script src="/js/analytics.js"></script>.
   Все события идут в window.dataLayer; если в js/site-config.js вписан GA4_ID — сюда же грузится Google Analytics 4 (gtag) и события уходят в GA4.
   События: cta_main (основная кнопка), free_signup_start (открыли регистрацию на бесплатный шаг), begin_checkout (переход к оплате тарифа),
   whatsapp_click (любая ссылка на wa.me), plus «sticky_free» (баннер «Первый ролик бесплатно»). Своё событие: aalTrack('имя', {параметры}). */
(function () {
  if (window.aalTrack) return;
  var cfg = window.AAL_CFG || {}, id = /^G-[A-Z0-9]{4,}$/.test(cfg.GA4_ID || '') ? cfg.GA4_ID : '';
  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  if (id) {
    window.gtag = gtag; gtag('js', new Date()); gtag('config', id);
    var s = document.createElement('script'); s.async = true; s.src = 'https://www.googletagmanager.com/gtag/js?id=' + id; document.head.appendChild(s);
  }
  window.aalTrack = function (ev, p) {
    p = p || {}; p.page = location.pathname;
    try { p.lang = localStorage.getItem('lang') || 'ru'; } catch (e) {}
    if (id) gtag('event', ev, p); else window.dataLayer.push({ event: ev, params: p });
  };
  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest && e.target.closest('a,button'); if (!a) return;
    var ev = a.getAttribute('data-ev');
    if (ev) window.aalTrack(ev, { label: (a.textContent || '').trim().slice(0, 60) });
    if (a.hasAttribute('data-free-lesson')) window.aalTrack('free_signup_start', { from: ev || 'link' });
    var h = a.getAttribute('href') || '';
    if (/^https:\/\/(wa\.me|api\.whatsapp\.com)\//.test(h)) window.aalTrack('whatsapp_click', { label: (a.textContent || '').trim().slice(0, 60) });
  }, true);
  // ссылка на ролик в Instagram из настроек: показываем, только когда вписан настоящий адрес
  function ig() { var u = cfg.IG_TOP_URL || ''; if (!/^https:\/\//.test(u)) return; document.querySelectorAll('[data-ig-top],#igTop').forEach(function (a) { a.href = u; a.hidden = false; }); }
  // 21.12 (автор): внешние ссылки — в новой вкладке с rel="noopener" (кроме ссылок «Открыть студию» и т. п. на свой сайт)
  function ext() { document.querySelectorAll('a[href^="http"]').forEach(function (a) { try { if (new URL(a.href).host === location.host) return; } catch (e) { return; }
    a.target = '_blank'; var r = (a.getAttribute('rel') || '').split(/\s+/).filter(Boolean); if (r.indexOf('noopener') < 0) r.push('noopener'); a.setAttribute('rel', r.join(' ')); }); }
  // 22.12 (автор): ссылки на Instagram на телефоне открывают сразу приложение. iPhone: обычный переход без новой вкладки (так система сама отдаёт ссылку приложению);
  // Android: intent с приложением Instagram, если его нет — та же страница в браузере
  function app() { var U = navigator.userAgent, ios = /iPhone|iPad|iPod/.test(U) || (/Macintosh/.test(U) && navigator.maxTouchPoints > 1), and = /Android/.test(U); if (!ios && !and) return;
    document.querySelectorAll('a[href*="instagram.com/"]').forEach(function (a) { var u; try { u = new URL(a.href); } catch (e) { return; } if (!/(^|\.)instagram\.com$/.test(u.hostname)) return;
      if (u.hostname === 'instagram.com') u.hostname = 'www.instagram.com'; a.removeAttribute('target');
      a.href = and ? 'intent://' + u.host + u.pathname + '#Intent;scheme=https;package=com.instagram.android;S.browser_fallback_url=' + encodeURIComponent(u.href) + ';end' : u.href; }); }
  function ready() { ig(); ext(); app(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready); else ready();
})();
