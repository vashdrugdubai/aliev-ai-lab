/* Пиксель Meta (29.12, по ТЗ автора). Один раз на странице; номер — в js/site-config.js → META_PIXEL_ID.
   Стоит ТОЛЬКО на публичных страницах: в /kabinet, /studio, /dubai, /ddf и на сертификатах не подключать.
   События: PageView; ViewContent (урок 1 начал играть, один раз за открытие страницы); InitiateCheckout (клик на тариф: название, цена в сомах);
   Lead (сервер принял «Я оплатил»); Contact (клик на ссылку WhatsApp). Purchase нет: оплату проверяют вручную.
   Имя, телефон и почту не передаём; автосбор кликов и данных страницы выключен (autoConfig false).
   Сам файл Meta грузится после открытия страницы, чтобы её не тормозить; события до этого ждут в очереди. Проверка: AALPixel.log */
(function () {
  if (window.AALPixel) return;
  var id = String((window.AAL_CFG || {}).META_PIXEL_ID || '').trim(); if (!/^\d{10,20}$/.test(id)) id = '';
  if (/^\/(kabinet|student|studio|dubai|ddf|cert)\b/.test(location.pathname)) id = '';
  if (/[?&#](login|oobCode|apiKey|token|email|phone|name)=/i.test(location.search + location.hash)) id = '';   // адрес с личными данными в Meta не отправляем
  var PRICE = { basic: 4999, mentor: 17499, group: 43999 }, NAME = { basic: 'Старт', mentor: 'Полный курс с разбором', group: 'С наставником' }, log = [];
  if (id && !window.fbq) {
    var n = window.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); };
    if (!window._fbq) window._fbq = n; n.push = n; n.loaded = true; n.version = '2.0'; n.queue = [];
    var done = false, load = function () { if (done) return; done = true; var s = document.createElement('script'); s.async = true; s.src = 'https://connect.facebook.net/en_US/fbevents.js'; document.head.appendChild(s); };
    if (document.readyState === 'complete') setTimeout(load, 0); else { addEventListener('load', function () { setTimeout(load, 0); }); setTimeout(load, 4000); }
    n('set', 'autoConfig', false, id); n('init', id);
  }
  function send(ev, p, eid) { log.push([ev, p || {}]); if (id) window.fbq('track', ev, p || {}, eid ? { eventID: eid } : {}); }
  function plan(pl) { return { content_name: NAME[pl], content_ids: [pl], content_type: 'product', value: window.__plans && window.__plans[pl] && Number(window.__plans[pl].price) || PRICE[pl], currency: 'KGS' }; }
  function ga(ev, p) { try { if (window.aalTrack) window.aalTrack(ev, p); } catch (e) {} }
  var seen = false;
  window.AALPixel = { log: log,
    lesson1: function () { if (seen) return; seen = true; send('ViewContent', { content_name: 'Урок 1', content_ids: ['lesson1'], content_type: 'product' }); ga('lesson1_play', {}); },
    paid: function (pl, code) { if (!NAME[pl]) return; send('Lead', plan(pl), code ? 'paid-' + code : ''); ga('paid_click', { plan: pl }); } };
  send('PageView');
  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest && e.target.closest('a,button'); if (!a) return;
    // лист ожидания — не выбор тарифа
    if (a.classList.contains('btn-buy') && !a.classList.contains('btn-wait')) { var c = a.closest('[data-plan]'), pl = c && c.getAttribute('data-plan'); if (NAME[pl]) { send('InitiateCheckout', plan(pl)); ga('plan_click', { plan: pl }); } }
    if (/^https:\/\/(wa\.me|api\.whatsapp\.com)\//.test(a.getAttribute('href') || '')) send('Contact');
  }, true);
})();
