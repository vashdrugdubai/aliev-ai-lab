/* Валюты и оплата из других стран (решение автора 22.12).
   Цены тарифов хранятся только в сомах; здесь — показ в тенге, сумах, рублях и сомони по курсу дня с сервера студии (/course/fx).
   Способ оплаты страны виден, только когда в /dubai → «Тарифы» вписаны её реквизиты (сервер присылает список готовых стран).
   Выбрана страна без реквизитов — подзаголовок, способ оплаты и кнопки тарифов честно ведут в WhatsApp («оплата по запросу»).
   25.12 (автор): data-cur-switch="wa" (главная) — любая валюта, кроме сома, оплачивается только через WhatsApp: под ценой «напишите нам», вместо «Купить» — WhatsApp с тарифом и страной.
   Разметка: <div data-cur-switch> над .pricing-grid, <p data-pay-lead> — подзаголовок тарифов, <… data-pay-note> — как проходит оплата, <div data-pay-badges> в «Способах оплаты», <span data-pay-faq> в ответе «Как оплатить курс?». */
(function () {
  if (window.AALCur) return;
  var API = 'https://api.alievai.com';
  var CUR = { KGS: { c: 'KG', step: 1 }, KZT: { c: 'KZ', step: 100 }, UZS: { c: 'UZ', step: 1000 }, RUB: { c: 'RU', step: 100 }, TJS: { c: 'TJ', step: 10 } };
  var T = {
    ru: { name: { KGS: 'сом', KZT: 'тенге', UZS: 'сум', RUB: 'рубль', TJS: 'сомони' }, unit: { KGS: 'сом', KZT: '₸', UZS: 'сум', RUB: '₽', TJS: 'сомони' }, pl: { KGS: 'сомы', KZT: 'тенге', UZS: 'сумы', RUB: 'рубли', TJS: 'сомони' },
      land: { KG: 'Кыргызстан', KZ: 'Казахстан', UZ: 'Узбекистан', RU: 'Россия', TJ: 'Таджикистан' },
      how: { KG: 'MBank', KZ: 'Kaspi на MBank', UZ: 'Universal Bank на MBank', RU: 'перевод на банк «Компаньон»', TJ: 'перевод на Visa MBank по номеру карты' },
      label: 'Валюта цен', today: 'Курс на сегодня, оплата по реквизитам вашей страны', old: 'Курс на {d}, оплата по реквизитам вашей страны', wait: 'Загружаем курс…', fail: 'Курс сейчас недоступен. Цены показаны в сомах.',
      ask: 'оплата по запросу в WhatsApp', wa: 'Написать в WhatsApp', todayAsk: 'Курс на сегодня, оплата по запросу в WhatsApp', oldAsk: 'Курс на {d}, оплата по запросу в WhatsApp', once: 'Единоразовая оплата, без подписки.', flow: 'Старт потока 11 января · уроки сразу после оплаты.', buy: 'Купить →',
      noteAsk: 'Реквизитов для этой страны на сайте пока нет. Напишите в WhatsApp, и мы подскажем, как оплатить.', noteReady: 'Нажмите «Купить» и выберите свою страну: реквизиты и сумма появятся в окне оплаты. После перевода нажмите «Я оплатил». Мы проверяем платёж вручную, обычно до часа, с 9:00 до 22:00.', plan: 'Тариф: ', faq: 'Способы оплаты по странам:', other: 'Если вашей страны нет в списке, напишите в WhatsApp, подберём удобный способ.', pay: 'Оплата из вашей страны: напишите нам', from: { KG: 'Кыргызстана', KZ: 'Казахстана', UZ: 'Узбекистана', RU: 'России', TJ: 'Таджикистана' }, msgPlan: 'Здравствуйте! Хочу купить тариф «{p}», я из {c}. Как оплатить?', msg: 'Здравствуйте! Хочу оплатить курс ALIEV AI LAB. Страна: ', multi: 'Оплачиваешь через MBank по QR или по реквизитам своей страны.' },
    ky: { name: { KGS: 'сом', KZT: 'теңге', UZS: 'сум', RUB: 'орус рубли', TJS: 'сомони' }, unit: { KGS: 'сом', KZT: '₸', UZS: 'сум', RUB: '₽', TJS: 'сомони' }, pl: { KGS: 'сом', KZT: 'теңге', UZS: 'сум', RUB: 'орус рубли', TJS: 'сомони' },
      land: { KG: 'Кыргызстан', KZ: 'Казакстан', UZ: 'Өзбекстан', RU: 'Россия', TJ: 'Тажикстан' },
      how: { KG: 'MBank', KZ: 'Kaspi’ден MBank’ка', UZ: 'Universal Bank’тан MBank’ка', RU: '«Компаньон» банкына которуу', TJ: 'карта номери боюнча Visa MBank’ка которуу' },
      label: 'Баалардын валютасы', today: 'Бүгүнкү курс, төлөм өлкөңүздүн реквизиттери боюнча', old: '{d} күнкү курс, төлөм өлкөңүздүн реквизиттери боюнча', wait: 'Курс жүктөлүүдө…', fail: 'Курс азыр жеткиликсиз. Баалар сом менен көрсөтүлдү.',
      ask: 'төлөм WhatsApp аркылуу, суроо боюнча', wa: 'WhatsApp’ка жазуу', todayAsk: 'Бүгүнкү курс, төлөм WhatsApp аркылуу, суроо боюнча', oldAsk: '{d} күнкү курс, төлөм WhatsApp аркылуу, суроо боюнча', once: 'Бир жолку төлөм, жазылуусуз.', flow: 'Агым 11-январда башталат · сабактар төлөмдөн кийин дароо.', buy: 'Сатып алуу →',
      noteAsk: 'Бул өлкө үчүн реквизиттер сайтта азырынча жок. WhatsApp’ка жазыңыз, кантип төлөөнү айтып беребиз.', noteReady: '«Сатып алуу» баскычын басып, өлкөңүздү тандаңыз: реквизиттер жана сумма төлөм терезесинде чыгат. Которгондон кийин «Төлөдүм» баскычын басыңыз. Төлөмдү кол менен текшеребиз, адатта бир саатка чейин, 9:00дөн 22:00гө чейин.', plan: 'Тариф: ', faq: 'Өлкөлөр боюнча төлөм ыкмалары:', other: 'Өлкөңүз тизмеде жок болсо, WhatsApp’ка жазыңыз, ыңгайлуу жолун табабыз.', pay: 'Өз өлкөңүздөн төлөө: бизге жазыңыз', from: { KG: 'Кыргызстандан', KZ: 'Казакстандан', UZ: 'Өзбекстандан', RU: 'Россиядан', TJ: 'Тажикстандан' }, msgPlan: 'Саламатсызбы! «{p}» тарифин сатып алгым келет, мен {c} болом. Кантип төлөсөм болот?', msg: 'Саламатсызбы! ALIEV AI LAB курсуна төлөгүм келет. Өлкө: ', multi: 'MBank аркылуу QR менен же өз өлкөңдүн реквизиттери боюнча төлөйсүң.' },
    en: { name: { KGS: 'som', KZT: 'tenge', UZS: 'soum', RUB: 'ruble', TJS: 'somoni' }, unit: { KGS: 'KGS', KZT: 'KZT', UZS: 'UZS', RUB: 'RUB', TJS: 'TJS' }, pl: { KGS: 'KGS', KZT: 'KZT', UZS: 'UZS', RUB: 'RUB', TJS: 'TJS' },
      land: { KG: 'Kyrgyzstan', KZ: 'Kazakhstan', UZ: 'Uzbekistan', RU: 'Russia', TJ: 'Tajikistan' },
      how: { KG: 'MBank', KZ: 'Kaspi to MBank', UZ: 'Universal Bank to MBank', RU: 'transfer to Kompanion Bank', TJ: 'transfer to a Visa MBank card by card number' },
      label: 'Price currency', today: 'Today’s rate, payment to the details for your country', old: 'Rate of {d}, payment to the details for your country', wait: 'Loading the rate…', fail: 'The rate is unavailable right now. Prices are shown in KGS.',
      ask: 'payment on request via WhatsApp', wa: 'Message us on WhatsApp', todayAsk: 'Today’s rate, payment on request via WhatsApp', oldAsk: 'Rate of {d}, payment on request via WhatsApp', once: 'One-time payment, no subscription.', flow: 'First cohort starts January 11 · lessons open right after payment.', buy: 'Buy →',
      noteAsk: 'There are no payment details for this country on the site yet. Message us on WhatsApp and we will tell you how to pay.', noteReady: 'Press “Buy” and choose your country: the details and the amount appear in the payment window. After the transfer press “I have paid”. We check payments by hand, usually within an hour, 9:00–22:00.', plan: 'Plan: ', faq: 'Payment methods by country:', other: 'If your country is not listed, message us on WhatsApp and we will find a convenient way.', pay: 'Paying from your country: message us', from: { KG: 'Kyrgyzstan', KZ: 'Kazakhstan', UZ: 'Uzbekistan', RU: 'Russia', TJ: 'Tajikistan' }, msgPlan: 'Hello! I would like to buy the “{p}” plan, I am from {c}. How can I pay?', msg: 'Hello! I would like to pay for the ALIEV AI LAB course. Country: ', multi: 'You pay via MBank by QR or using the details for your country.' }
  };
  var USD_MSG = 'Hello! I would like to buy the ALIEV AI LAB course. How can I pay?';
  var cur = 'KGS', fx = null, methods = {}, state = 'wait', req = null;
  function lang() { var l = ''; try { l = localStorage.getItem('lang') || ''; } catch (e) {} return T[l] ? l : 'ru'; }
  function t() { return T[lang()]; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function num(n) { return lang() === 'en' ? Number(n).toLocaleString('en-US') : String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' '); }
  function conv(kgs, code) { var r = fx && fx.rates && fx.rates[code], s = CUR[code].step; return code === 'KGS' ? kgs : r ? Math.round(kgs * r / s) * s : null; }
  function fmt(n, code) { return num(n) + ' ' + t().unit[code]; }
  function how(c) { return (methods[c] && methods[c].bank) || t().how[c]; }
  function waOnly() { return !!document.querySelector('[data-cur-switch="wa"]'); }
  function waUrl(c, plan) { var x = t(); return 'https://wa.me/971589300286?text=' + encodeURIComponent(plan && waOnly() ? x.msgPlan.replace('{p}', plan).replace('{c}', x.from[c]) : x.msg + x.land[c] + (plan ? '. ' + x.plan + plan : '')); }
  // 28.12 (автор): на английском цены в долларах и оплата только через WhatsApp — валюты и реквизиты стран не показываем
  function usd() { return lang() === 'en' && waOnly(); }
  function ask() { return cur !== 'KGS' && (waOnly() || !methods[CUR[cur].c]); }   // у выбранной страны ещё нет реквизитов в /dubai или страница работает только через WhatsApp
  // «сегодня» — курс вышел сегодня или вчера (источник обновляется раз в сутки), иначе честно показываем дату
  function note() { if (!fx) return ''; var age = Date.now() - Date.parse(fx.date + 'T00:00:00Z'); var x = t(), a = ask(); return age < 48 * 3600e3 ? (a ? x.todayAsk : x.today) : (a ? x.oldAsk : x.old).replace('{d}', fx.date.split('-').reverse().join('.')); }
  function load() {
    if (fx) return Promise.resolve(true);
    if (!req) req = fetch(API + '/course/fx').then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }).then(function (j) {
      req = null; if (j && j.countries) methods = j.countries; if (j && j.fx && j.fx.rates) { fx = j.fx; state = 'ok'; } else state = 'fail'; return !!fx; });
    return req;
  }
  function kgsOf(card) { var p = window.__plans && window.__plans[card.getAttribute('data-plan')], n = p && Number(p.price); if (n > 0) return n; var el = card.querySelector('.plan-price'); return Number(String(el.__kgs || el.textContent).replace(/<[^>]*>/g, '').replace(/\D/g, '')) || 0; }
  function prices() {
    var on = cur !== 'KGS' && fx;
    document.querySelectorAll('#plans .plan-card[data-plan]').forEach(function (card) {
      var el = card.querySelector('.plan-price'), n = card.querySelector('.cur-note'); if (!el) return;
      // «Оплата из вашей страны: напишите нам» — сразу при выборе валюты, даже если курс ещё не загрузился
      var w = card.querySelector('.cur-pay');
      if (cur === 'KGS' || !waOnly()) { if (w) w.remove(); }
      else { if (!w) { w = document.createElement('div'); w.className = 'cur-pay'; el.insertAdjacentElement('afterend', w); } w.textContent = t().pay; }
      if (!on) { if (el.__kgs) { el.innerHTML = el.__kgs; el.__kgs = null; } if (n) n.remove(); return; }
      var kgs = kgsOf(card); if (!el.__kgs) el.__kgs = el.innerHTML;
      el.innerHTML = num(conv(kgs, cur)) + ' <span>' + t().unit[cur] + '</span>';
      if (!n) { n = document.createElement('div'); n.className = 'cur-note'; el.insertAdjacentElement('afterend', n); }
      n.textContent = waOnly() ? note().split(',')[0] : note();   // на главной про оплату говорит .cur-pay, здесь остаётся «Курс на сегодня»
    });
  }
  function drawSwitch() {
    document.querySelectorAll('[data-cur-switch]').forEach(function (box) {
      if (!box.firstChild) box.innerHTML = '<div class="cur-seg" role="group"></div><div class="cur-sum" aria-live="polite"></div>';
      var seg = box.firstChild, x = t(), key = lang();
      if (seg.getAttribute('data-l') !== key) {
        seg.setAttribute('data-l', key); seg.setAttribute('aria-label', x.label);
        seg.innerHTML = Object.keys(CUR).map(function (c) { return '<button type="button" data-cur="' + c + '"><b>' + x.name[c] + '</b><small>' + c + '</small></button>'; }).join('');
      }
      seg.querySelectorAll('button').forEach(function (b) { var on = b.getAttribute('data-cur') === cur; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
      var h = '';
      if (cur !== 'KGS') {
        if (!fx) h = '<p>' + (state === 'fail' ? x.fail : x.wait) + '</p>';
        else {
          // список цен нужен, только если переключатель стоит ниже карточек
          var g = document.querySelector('#plans .pricing-grid'), below = g && (g.compareDocumentPosition(box) & 4);
          if (below) h = '<ul>' + [].map.call(document.querySelectorAll('#plans .plan-card[data-plan]'), function (card) { return '<li><span>' + esc(card.querySelector('.plan-name').textContent) + '</span><b>' + fmt(conv(kgsOf(card), cur), cur) + '</b></li>'; }).join('') + '</ul><p class="cur-m">' + esc(note()) + '</p>';
          if (!document.querySelector('[data-pay-lead]')) h += '<p>' + where() + '</p>';
        }
      }
      box.lastChild.innerHTML = h;
    });
  }
  // «Казахстан: Kaspi на MBank» или «Казахстан: оплата по запросу в WhatsApp» (ссылкой)
  function where() { var c = CUR[cur].c, x = t(); return esc(x.land[c]) + ': ' + (ask() ? '<a href="' + esc(waUrl(c)) + '" target="_blank" rel="noopener">' + x.ask + '</a>' : esc(how(c))) + '.'; }
  // подзаголовок и порядок оплаты: для сома — тексты страницы, для других стран — свои
  function swap(sel, html) {
    document.querySelectorAll(sel).forEach(function (e) { var o = e.nextElementSibling; if (!o || !o.hasAttribute('data-pay-alt')) { if (!html) return; o = e.cloneNode(false); o.removeAttribute(sel.slice(1, -1)); o.setAttribute('data-pay-alt', ''); o.classList.remove('rv'); e.insertAdjacentElement('afterend', o); }
      e.hidden = !!html; o.hidden = !html; o.innerHTML = html || ''; });
  }
  function drawPay() {
    var x = t(), ready = ['KZ', 'UZ', 'RU', 'TJ'].filter(function (c) { return methods[c]; }), code = {}; Object.keys(CUR).forEach(function (k) { code[CUR[k].c] = k; });
    var line = function (c) { return x.land[c] + ': ' + how(c) + ', ' + x.pl[code[c]]; };
    document.querySelectorAll('[data-pay-badges]').forEach(function (b) {
      var c = CUR[cur].c;
      b.innerHTML = usd() ? '<a class="pay-badge" href="https://wa.me/971589300286?text=' + encodeURIComponent(USD_MSG) + '" target="_blank" rel="noopener"><span>US dollars, on request via WhatsApp</span></a>' : cur === 'KGS' ? '' : ask() ? '<a class="pay-badge" href="' + esc(waUrl(c)) + '" target="_blank" rel="noopener"><span>' + esc(x.land[c] + ': ' + x.ask) + '</span></a>' : '<button type="button" class="pay-badge" data-pay-c="' + c + '"><span>' + esc(line(c)) + '</span><em>' + x.buy + '</em></button>';
    });
    document.querySelectorAll('[data-pay-kg]').forEach(function (b) { b.textContent = line('KG'); b.parentNode.hidden = cur !== 'KGS' || usd(); });
    swap('[data-pay-lead]', cur === 'KGS' ? '' : x.once + ' ' + where() + ' ' + x.flow);
    swap('[data-pay-note]', cur === 'KGS' ? '' : esc(ask() ? x.noteAsk : x.noteReady));
    document.querySelectorAll('.after-pay').forEach(function (e) { e.hidden = ask(); });
    document.querySelectorAll('[data-pay-faq]').forEach(function (b) {
      b.innerHTML = usd() ? '' : '<span class="pf-t">' + x.faq + '</span>' + ['KG'].concat(ready).map(function (c) { return '<span class="pf-l">' + esc(line(c)) + '</span>'; }).join('') + '<span class="pf-o">' + x.other + '</span>';
    });
    if (ready.length && !usd()) document.querySelectorAll('[data-i18n="after_1"],[data-i="after_1"]').forEach(function (e) { e.textContent = x.multi; });
  }
  function draw() { if (usd()) cur = 'KGS'; prices(); drawSwitch(); drawPay(); if (window.AALBuy) window.AALBuy.wire(); }
  function set(code) {
    if (!CUR[code]) return; cur = code; if (window.aalTrack) window.aalTrack('currency_switch', { currency: code });
    if (!fx && code !== 'KGS') state = 'wait'; draw();
    if (!fx && code !== 'KGS') load().then(draw);
  }
  var css = 'html[lang=en] [data-cur-switch="wa"]{display:none!important}[data-cur-switch]{margin:28px auto 0;max-width:560px;text-align:center}'
    + '[data-cur-switch]+.pricing-grid{margin-top:28px}'
    + '.cur-seg{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:4px;padding:4px;border-radius:18px;background:rgba(14,20,28,.82);border:1px solid rgba(255,255,255,.12)}'
    + '.cur-seg button{min-height:48px;padding:6px 2px;border:0;border-radius:14px;background:none;color:#a1a1a6;font:inherit;cursor:pointer;line-height:1.2;transition:background .2s,color .2s}'
    + '.cur-seg b{display:block;font-size:15px;font-weight:600}.cur-seg small{display:block;font-size:11px;opacity:.75;margin-top:1px}'
    + '.cur-seg button:hover{color:#fff}.cur-seg button.on{background:#f5f5f7;color:#000}.cur-seg button:focus-visible{outline:2px solid #5fe1e6;outline-offset:2px}'
    + '.cur-sum p{margin:12px 0 0;font-size:14px;line-height:1.5;color:#a1a1a6}.cur-sum a{color:#5fe1e6}.cur-sum ul{display:none;list-style:none;margin:12px 0 0;padding:0 6px}'
    + '.cur-sum li{display:flex;justify-content:space-between;gap:12px;padding:9px 0;border-bottom:1px solid rgba(255,255,255,.1);font-size:15px;color:#d2d2d7;text-align:left}.cur-sum li b{color:#fff;white-space:nowrap}.cur-sum .cur-m{display:none}'
    + '.cur-note{font-size:12.5px;line-height:1.4;color:#a1a1a6;margin-top:4px}'
    + '.cur-pay{font-size:15px;line-height:1.4;font-weight:600;margin-top:6px;text-wrap:balance}@media(max-width:359px){.cur-seg button b{font-size:12px;letter-spacing:-.02em}}'
    + '[data-pay-badges]{display:contents}[data-pay-faq]{display:block;margin-top:10px}[data-pay-faq]>span{display:block}[data-pay-faq] .pf-l{padding-left:14px;position:relative;margin-top:4px}[data-pay-faq] .pf-l::before{content:"";position:absolute;left:0;top:.65em;width:5px;height:5px;border-radius:50%;background:#5fe1e6}[data-pay-faq] .pf-o{margin-top:8px}'
    + '#plans [hidden]{display:none!important}@media(max-width:960px){.cur-sum ul,.cur-sum .cur-m{display:block}}@media(max-width:480px){.cur-seg b{font-size:13.5px}#plans .pay-badge{white-space:normal}}';
  window.AALCur = { get: function () { return cur; }, set: set, load: load, conv: conv, fmt: fmt, how: how, note: note, waUrl: waUrl, ask: ask, waText: function () { return waOnly() ? 'WhatsApp +971 589 300 286' : t().wa; }, CUR: CUR,
    country: function () { return CUR[cur].c; }, codeOf: function (c) { return Object.keys(CUR).filter(function (k) { return CUR[k].c === c; })[0]; }, ready: function () { return Object.keys(methods); }, multi: function () { return t().multi; }, land: function (c) { return t().land[c]; }, name: function (k) { return t().name[k]; } };
  function init() {
    if (!document.querySelector('[data-cur-switch]')) return;
    var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    document.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('[data-cur],[data-pay-c]'); if (!b) return;
      if (b.hasAttribute('data-cur')) return set(b.getAttribute('data-cur'));
      set(window.AALCur.codeOf(b.getAttribute('data-pay-c'))); document.getElementById('plans').scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    draw(); load().then(draw);
    // карточки перерисовываются из базы и при смене языка
    var g = document.querySelector('#plans .pricing-grid'); if (g) new MutationObserver(function () { prices(); drawSwitch(); }).observe(g, { childList: true });
    new MutationObserver(function () { setTimeout(draw, 0); }).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
