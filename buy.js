/* Покупка курса через MBank QR (решение автора 14.12).
   Тариф → имя и WhatsApp → QR + сумма + код → «Я оплатил» → автор получает заявку в Telegram и подтверждает
   в админке → здесь же покупатель видит логин и пароль от кабинета. Цену и тариф проверяет сервер.
   SALES_OPEN = false: кнопки «Старт продаж скоро» ведут в WhatsApp. Включать только по «ок» автора.
   Для проверки до старта: ?salestest=1 */
(function () {
  var SALES_OPEN = true;
  var API = 'https://api.alievai.com';
  var WA = 'https://wa.me/971589300286';
  var IDS = ['basic', 'mentor', 'group'];
  var KEY = 'aal_order';
  var open = SALES_OPEN || /[?&]salestest=1/.test(location.search);
  var T = {
    ru: { buy: 'Купить', plan: 'Тариф', name: 'Ваше имя и фамилия', phone: 'WhatsApp для связи', next: 'Перейти к оплате',
      payT: 'Оплата через MBank', s1: 'Откройте MBank → «Платежи» → сканируйте QR.', s2: 'Сумма:', s3: 'В комментарии к переводу напишите код:',
      to: 'Получатель:', paid: 'Я оплатил', back: '← Назад', waitT: 'Заявка отправлена', wait: 'Проверяем поступление — обычно до 1 часа (с 9:00 до 22:00). Страницу можно закрыть: когда вернётесь, логин и пароль будут здесь.',
      okT: 'Оплата подтверждена 🎉', ok: 'Ваш доступ к курсу. Сохраните логин и пароль — они понадобятся для входа.', login: 'Логин', pass: 'Пароль', copy: 'Скопировать', copied: 'Скопировано ✓',
      go: 'Войти в кабинет', decT: 'Оплата не найдена', dec: 'Напишите нам в WhatsApp — разберёмся.', wa: 'Написать в WhatsApp', close: 'Закрыть',
      errName: 'Введите имя', errPhone: 'Введите номер WhatsApp', errSeats: 'Мест в этом тарифе не осталось.', errMany: 'Слишком много заявок. Напишите нам в WhatsApp.', errNet: 'Нет связи с сервером. Попробуйте ещё раз.',
      noQr: 'QR сейчас недоступен — переведите по реквизитам ниже.', toHint: 'Имя получателя в MBank — проверьте его перед оплатой.', rcpNote: 'После подтверждения оплаты вы получите электронное подтверждение (PDF) с суммой, датой и кодом заявки.', rcpT: 'Подтверждение оплаты', rcpDl: '🧾 Скачать подтверждение (PDF)', rcpWa: 'Сохранить подтверждение в WhatsApp', rcpK: 'Подтверждение оплаты всегда можно скачать снова в кабинете.', date: 'Дата', from: 'Откуда платите', payF: 'Оплата', f1: 'Переведите сумму по реквизитам ниже.', num: 'Номер', f3: 'В комментарии к переводу напишите код (если банк позволяет):', chk: 'После оплаты нажмите «Я оплатил» и пришлите чек в WhatsApp.', chkBtn: 'Отправить чек в WhatsApp', other: 'Другая страна', noM: 'Реквизиты для этой страны сейчас обновляются. Напишите нам в WhatsApp.', base: 'Цена тарифа', ask: 'Способ оплаты для этой страны пока по запросу. Можно оплатить через MBank в сомах или', askWa: 'написать в WhatsApp', rate: 'Сумма по курсу на день заявки', myOrder: 'Ваша заявка на курс', cur: 'сом', prog: 'Статус', ownT: 'Курс открыт 🎉', own: 'Доступ открыт в вашем аккаунте: логин — ваша почта, пароль — тот же, что вы задали.', ownGo: 'Открыть курс' },
    ky: { buy: 'Сатып алуу', plan: 'Тариф', name: 'Атыңыз жана фамилияңыз', phone: 'Байланыш үчүн WhatsApp', next: 'Төлөмгө өтүү',
      payT: 'MBank аркылуу төлөм', s1: 'MBank ачыңыз → «Төлөмдөр» → QR сканерлеңиз.', s2: 'Сумма:', s3: 'Которуунун комментарийине кодду жазыңыз:',
      to: 'Алуучу:', paid: 'Төлөдүм', back: '← Артка', waitT: 'Арыз жөнөтүлдү', wait: 'Төлөмдү текшерип жатабыз — адатта 1 саатка чейин (9:00дөн 22:00гө чейин). Баракты жаап койсоңуз болот: кайра кайтканда логин жана сырсөз ушул жерде болот.',
      okT: 'Төлөм ырасталды 🎉', ok: 'Курска кирүү маалыматыңыз. Логин менен сырсөздү сактап коюңуз.', login: 'Логин', pass: 'Сырсөз', copy: 'Көчүрүү', copied: 'Көчүрүлдү ✓',
      go: 'Кабинетке кирүү', decT: 'Төлөм табылган жок', dec: 'WhatsApp аркылуу жазыңыз — чечебиз.', wa: 'WhatsApp аркылуу жазуу', close: 'Жабуу',
      errName: 'Атыңызды жазыңыз', errPhone: 'WhatsApp номериңизди жазыңыз', errSeats: 'Бул тарифте орун калган жок.', errMany: 'Арыздар өтө көп. WhatsApp аркылуу жазыңыз.', errNet: 'Сервер менен байланыш жок. Кайра аракет кылыңыз.',
      noQr: 'QR азыр жок — төмөнкү реквизиттер боюнча которуңуз.', toHint: 'MBankтагы алуучунун аты — төлөөдөн мурун текшериңиз.', rcpNote: 'Төлөм ырасталгандан кийин сумма, күн жана арыздын коду жазылган электрондук ырастама (PDF) аласыз.', rcpT: 'Төлөмдүн ырастамасы', rcpDl: '🧾 Ырастаманы жүктөп алуу (PDF)', rcpWa: 'Ырастаманы WhatsAppка сактоо', rcpK: 'Төлөмдүн ырастамасын кабинеттен каалаган убакта кайра жүктөп алсаңыз болот.', date: 'Күнү', from: 'Кайсы өлкөдөн төлөйсүз', payF: 'Төлөм', f1: 'Сумманы төмөнкү реквизиттер боюнча которуңуз.', num: 'Номер', f3: 'Которуунун комментарийине кодду жазыңыз (банк мүмкүндүк берсе):', chk: 'Төлөгөндөн кийин «Төлөдүм» баскычын басып, чекти WhatsApp’ка жибериңиз.', chkBtn: 'Чекти WhatsApp’ка жөнөтүү', other: 'Башка өлкө', noM: 'Бул өлкөнүн реквизиттери азыр жаңыланууда. WhatsApp аркылуу жазыңыз.', base: 'Тарифтин баасы', ask: 'Бул өлкө үчүн төлөм ыкмасы азырынча суроо боюнча. MBank аркылуу сом менен төлөсөңүз болот же', askWa: 'WhatsApp’ка жазыңыз', rate: 'Сумма арыз берилген күндүн курсу боюнча', myOrder: 'Курска арызыңыз', cur: 'сом', prog: 'Абалы', ownT: 'Курс ачылды 🎉', own: 'Курс сиздин аккаунтуңузда ачылды: логин — почтаңыз, сырсөз — өзүңүз койгон сырсөз.', ownGo: 'Курсту ачуу' },
    en: { buy: 'Buy', plan: 'Plan', name: 'Your full name', phone: 'WhatsApp number', next: 'Continue to payment',
      payT: 'Pay with MBank', s1: 'Open MBank → “Payments” → scan the QR.', s2: 'Amount:', s3: 'Write this code in the transfer comment:',
      to: 'Recipient:', paid: 'I have paid', back: '← Back', waitT: 'Request sent', wait: 'We are checking the payment — usually within 1 hour (9:00–22:00). You can close this page: your login and password will be here when you come back.',
      okT: 'Payment confirmed 🎉', ok: 'Your course access. Save your login and password — you will need them to sign in.', login: 'Login', pass: 'Password', copy: 'Copy', copied: 'Copied ✓',
      go: 'Open my course', decT: 'Payment not found', dec: 'Message us on WhatsApp and we will sort it out.', wa: 'Message on WhatsApp', close: 'Close',
      errName: 'Enter your name', errPhone: 'Enter your WhatsApp number', errSeats: 'No seats left on this plan.', errMany: 'Too many requests. Please message us on WhatsApp.', errNet: 'No connection to the server. Please try again.',
      noQr: 'QR is unavailable right now — use the details below.', toHint: 'Recipient name as shown in MBank — check it before paying.', rcpNote: 'Once the payment is confirmed, you will get an electronic payment confirmation (PDF) with the amount, date and order code.', rcpT: 'Payment confirmation', rcpDl: '🧾 Download confirmation (PDF)', rcpWa: 'Save the confirmation to WhatsApp', rcpK: 'You can download the payment confirmation again anytime in your account.', date: 'Date', from: 'Where are you paying from', payF: 'Payment', f1: 'Transfer the amount using the details below.', num: 'Number', f3: 'Write this code in the transfer comment (if your bank allows it):', chk: 'After paying, press “I have paid” and send the receipt on WhatsApp.', chkBtn: 'Send the receipt on WhatsApp', other: 'Another country', noM: 'The details for this country are being updated. Please message us on WhatsApp.', base: 'Plan price', ask: 'Payment from this country is on request for now. You can pay via MBank in KGS or', askWa: 'message us on WhatsApp', rate: 'Amount at the rate on the day of the request', myOrder: 'Your course order', cur: 'KGS', prog: 'Status', ownT: 'Course unlocked 🎉', own: 'The course is open in your account: your login is your email, and your password is the one you set.', ownGo: 'Open the course' }
  };
  // 21.12 (автор): новые названия тарифов; id basic/mentor/group прежние
  var NAMES = { basic: { ru: 'Старт', ky: 'Старт', en: 'Start' }, mentor: { ru: 'Полный курс с разбором', ky: 'Толук курс жана талдоо', en: 'Full course with reviews' }, group: { ru: 'С наставником', ky: 'Устат менен', en: 'With a mentor' } };
  /* 21.12 (автор): блок «Что будет после оплаты» и ссылки на оферту/возврат рядом с кнопкой оплаты */
  var AFTER = {"ru": {"t": "Что будет после оплаты", "s": ["Оплачиваешь через MBank по QR.", "Нажимаешь «Я оплатил» и присылаешь чек в WhatsApp. Мы проверяем платёж с 9:00 до 22:00, обычно до часа, и открываем доступ вручную.", "Присылаем логин и пароль сюда и в WhatsApp — и ты сразу на первом уроке. Доступ личный, максимум на 2 устройствах."], "links": "Перед оплатой: <a href=\"/oferta\" target=\"_blank\" rel=\"noopener\">публичная оферта</a> · <a href=\"/oferta#refund\" target=\"_blank\" rel=\"noopener\">условия возврата</a>"}, "ky": {"t": "Төлөгөндөн кийин эмне болот", "s": ["MBank аркылуу QR менен төлөйсүң.", "«Төлөдүм» баскычын басып, чекти WhatsApp’ка жибересиң. Биз төлөмдү 9:00дөн 22:00гө чейин, адатта бир сааттын ичинде текшерип, жеткини кол менен ачабыз.", "Логин менен сырсөздү ушул жерге жана WhatsApp’ка жиберебиз — сен дароо биринчи сабактасың. Кирүү жеке, эң көп дегенде 2 түзмөктө."], "links": "Төлөөдөн мурун: <a href=\"/oferta\" target=\"_blank\" rel=\"noopener\">ачык оферта</a> · <a href=\"/oferta#refund\" target=\"_blank\" rel=\"noopener\">кайтаруу шарттары</a>"}, "en": {"t": "What happens after payment", "s": ["You pay via MBank by QR.", "You press “I have paid” and send the receipt on WhatsApp. We check the payment from 9:00 to 22:00, usually within an hour, and open access by hand.", "We send your login and password here and on WhatsApp, and you go straight to lesson one. Access is personal, on 2 devices at most."], "links": "Before paying: <a href=\"/oferta\" target=\"_blank\" rel=\"noopener\">public offer</a> · <a href=\"/oferta#refund\" target=\"_blank\" rel=\"noopener\">refund terms</a>"}};
  // 22.12: оплата из других стран — страны и курс из js/currency.js (AALCur); нет его или реквизитов — только MBank, как раньше
  function C() { return window.AALCur || null; }
  function payC(o) { return (o && o.pay && o.pay.country) || 'KG'; }
  function sumTxt(o) { return o.pay && C() ? C().fmt(o.pay.amount, o.pay.currency) : money(o.amount) + ' ' + t('cur'); }
  function afterHtml() { var a = AFTER[lang()] || AFTER.ru; return '<div class="aft"><b>' + a.t + '</b><ol>' + a.s.map(function (x, i) { return '<li>' + (i === 0 && C() && C().ready().length ? C().multi() : x) + '</li>'; }).join('') + '</ol></div>'; }
  function linksHtml() { return '<div class="lnk">' + (AFTER[lang()] || AFTER.ru).links + '</div>'; }
  function track(ev, p) { try { if (window.aalTrack) window.aalTrack(ev, p || {}); } catch (e) {} }
  function lang() { var l = ''; try { l = localStorage.getItem('lang') || ''; } catch (e) {} return T[l] ? l : 'ru'; }
  function t(k) { return T[lang()][k]; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function money(n) { return Number(n || 0).toLocaleString('ru-RU').replace(/\s/g, ' '); }
  function saved() { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { return null; } }
  function save(o) { try { o ? localStorage.setItem(KEY, JSON.stringify(o)) : localStorage.removeItem(KEY); } catch (e) {} }
  // 15.12: покупка из кабинета после бесплатного урока — кабинет даёт токен входа (window.AALBuyAuth), сервер поднимет тариф этому же аккаунту
  function authHdr(path) { return path === '/course/order' && typeof window.AALBuyAuth === 'function' ? Promise.resolve(window.AALBuyAuth()).catch(function () { return ''; }) : Promise.resolve(''); }
  function api(path, body) {
    return authHdr(path).then(function (tk) { var h = { 'Content-Type': 'application/json' }; if (tk) h.Authorization = 'Bearer ' + tk;
      return fetch(API + path, body ? { method: 'POST', headers: h, body: JSON.stringify(body) } : {}); })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { j._status = r.status; return j; }); });
  }

  var css = '#buyBox{position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,.72);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);display:flex;align-items:center;justify-content:center;padding:16px;font-family:inherit}'
    + '#buyBox .bx{background:#111113;border:1px solid #2a2a2e;border-radius:22px;width:100%;max-width:420px;max-height:92vh;overflow:auto;padding:26px 22px 20px;color:#f5f5f7;position:relative}'
    + '#buyBox h3{margin:0 0 6px;font-size:22px;letter-spacing:-.02em}#buyBox .sub{color:#a1a1a6;font-size:14px;margin-bottom:16px}'
    + '#buyBox label{display:block;font-size:13px;color:#a1a1a6;margin:12px 0 6px}#buyBox input,#buyBox select{width:100%;box-sizing:border-box;background:#1c1c1f;border:1px solid #333;border-radius:12px;padding:13px 14px;font-size:16px;color:#fff}'
    + '#buyBox .bb{display:flex;align-items:center;justify-content:center;width:100%;box-sizing:border-box;min-height:50px;border-radius:999px;border:0;background:#f5f5f7;color:#000;font-weight:600;font-size:16px;margin-top:16px;cursor:pointer;text-decoration:none}'
    + '#buyBox .bb.bsec{background:rgba(255,255,255,.06);color:#f5f5f7;border:1px solid #4a4a50;min-height:48px;margin-top:10px}#buyBox .bb.bsec:hover{background:rgba(255,255,255,.12);border-color:#77777d}#buyBox .bb.wa{background:#25d366;color:#04210f}#buyBox .bb[disabled]{opacity:.5}'
    + '#buyBox .x{position:absolute;top:6px;right:6px;width:44px;height:44px;display:flex;align-items:center;justify-content:center;border-radius:50%;background:none;border:0;color:#a1a1a6;font-size:26px;cursor:pointer}#buyBox .x:hover{background:rgba(255,255,255,.08);color:#fff}'
    + '#buyBox .qr{display:block;width:220px;height:220px;object-fit:contain;margin:6px auto 10px;background:#fff;border-radius:14px;padding:8px}'
    + '#buyBox .row{display:flex;justify-content:space-between;gap:10px;padding:9px 0;border-bottom:1px solid #222;font-size:15px}#buyBox .row b{font-size:17px}'
    + '#buyBox .aft{margin:16px 0 0;padding:12px 14px;border:1px solid #2a2a2e;border-radius:14px;background:#151518;font-size:13.5px;line-height:1.5;color:#d2d2d7}#buyBox .aft b{display:block;color:#fff;margin-bottom:4px}#buyBox .aft ol{margin:0;padding-left:18px}#buyBox .lnk{font-size:13px;color:#a1a1a6;text-align:center;margin-top:10px}#buyBox .lnk a{color:#2dd4bf}'
    + '#buyBox .code{font-family:ui-monospace,Menlo,monospace;font-size:20px;font-weight:700;letter-spacing:.06em;color:#2dd4bf}'
    + '#buyBox .err{color:#ff6b6b;font-size:14px;min-height:18px;margin-top:10px}#buyBox .step{font-size:14px;color:#d2d2d7;line-height:1.5;margin:8px 0}'
    + '#buyBox .acc{background:#1c1c1f;border-radius:14px;padding:6px 14px;margin:14px 0}#buyBox .acc .row:last-child{border:0}#buyBox .acc code{font-size:16px;user-select:all;color:#fff}'
    + '#buyBox .spin{width:34px;height:34px;border:3px solid #333;border-top-color:#2dd4bf;border-radius:50%;margin:10px auto 14px;animation:bspin 1s linear infinite}@keyframes bspin{to{transform:rotate(360deg)}}'
    + '#buyBar{position:fixed;left:16px;bottom:calc(16px + env(safe-area-inset-bottom));z-index:9998;background:#1c1c1f;border:1px solid #333;color:#f5f5f7;border-radius:999px;padding:11px 18px;font-size:14px;cursor:pointer;box-shadow:0 10px 30px rgba(0,0,0,.5);white-space:nowrap}@media(min-width:481px){#buyBar{bottom:auto;top:64px;left:16px;padding:8px 14px;font-size:13px}}@media(max-width:480px){#buyBar{left:10px;bottom:auto;top:calc(62px + env(safe-area-inset-top));font-size:13px;padding:8px 14px}}'
    /* 19.12 (автор): плашка заказа не перекрывает кнопки — на ПК тоже вверху слева под меню */ + '';
  function box(html) {
    if (!document.getElementById('buyCss')) { var st = document.createElement('style'); st.id = 'buyCss'; st.textContent = css; document.head.appendChild(st); }
    var b = document.getElementById('buyBox'); if (!b) { b = document.createElement('div'); b.id = 'buyBox'; document.body.appendChild(b); }
    b.innerHTML = '<div class="bx"><button class="x" aria-label="close" data-a="close">×</button>' + html + '</div>';
    b.onclick = function (e) { var a = e.target.closest('[data-a]'); if (e.target === b || (a && a.dataset.a === 'close')) closeBox(); };
    return b;
  }
  function closeBox() { var b = document.getElementById('buyBox'); if (b) b.remove(); stopPoll(); bar(); }
  var cfg = null;
  function loadCfg() { return cfg ? Promise.resolve(cfg) : api('/course/config').then(function (j) { if (j._status === 200) cfg = j; return cfg; }).catch(function () { return null; }); }

  // 18.12 скорость: QR MBank грузим, пока человек вводит имя и номер — на шаге оплаты он появляется сразу
  var qrImg = null;
  function preQr() { if (qrImg) return; qrImg = new Image(); qrImg.src = API + '/course/qr'; }
  // шаг 1: имя и WhatsApp
  function start(plan) {
    // страна без реквизитов — не подставляем молча MBank, а ведём в WhatsApp (окно тарифов в кабинете зовёт start напрямую)
    if (C() && C().ask && C().ask()) { window.open(C().waUrl(C().country(), NAMES[plan][lang()]), '_blank', 'noopener'); return; }
    var o = saved(), want = C() && C().ready().indexOf(C().country()) >= 0 ? C().country() : 'KG';
    // неоплаченную заявку открываем снова, только если страна оплаты та же
    if (o && o.plan === plan && o.status === 'pending') return wait(o);
    if (o && o.plan === plan && o.status === 'new' && (payC(o) === want || (C() && C().get() === 'KGS'))) return pay(o);
    form(plan);
  }
  function form(plan) {
    var price = (window.__plans && window.__plans[plan] && window.__plans[plan].price) || '';
    var b = box('<h3>' + esc(NAMES[plan][lang()]) + '</h3><div class="sub" id="bSub">' + t('plan') + (price ? ' · ' + money(price) + ' ' + t('cur') : '') + '</div>'
      + '<label>' + t('name') + '</label><input id="bName" autocomplete="name" maxlength="60">'
      + '<label>' + t('phone') + '</label><input id="bPhone" type="tel" autocomplete="tel" placeholder="+996 ___ ___ ___" maxlength="20">'
      + '<div id="bFrom"></div>'
      + afterHtml()
      + '<div class="err" id="bErr"></div><button class="bb" id="bNext">' + t('next') + '</button>' + linksHtml() + '<button class="bb bsec" data-a="close">' + t('back') + '</button>');
    track('begin_checkout', { plan: plan, value: price || undefined, currency: 'KGS' });
    var pf = window.AALBuyPrefill || {}; if (pf.name) b.querySelector('#bName').value = pf.name; if (pf.phone) b.querySelector('#bPhone').value = pf.phone;
    loadCfg(); preQr();
    if (C()) C().load().then(function () {
      var w = b.querySelector('#bFrom'), rd = C().ready(), c0 = C().country(); if (!w) return;
      if (rd.length) {
        w.innerHTML = '<label for="bCountry">' + t('from') + '</label><select id="bCountry">' + ['KG'].concat(['KZ', 'UZ', 'RU', 'TJ'].filter(function (c) { return rd.indexOf(c) >= 0; })).map(function (c) { return '<option value="' + c + '">' + esc(C().land(c)) + ' · ' + esc(C().how(c)) + '</option>'; }).join('') + '</select>';
        var s = w.querySelector('select'), upd = function () { var k = C().codeOf(s.value), v = price && C().conv(price, k); b.querySelector('#bSub').textContent = t('plan') + (v ? ' · ' + C().fmt(v, k) : '') + (k !== 'KGS' && v ? ' (' + money(price) + ' ' + t('cur') + ')' : ''); };
        if (rd.indexOf(c0) >= 0) s.value = c0; s.onchange = upd; upd();
      }
      if (c0 !== 'KG' && rd.indexOf(c0) < 0) { var d = document.createElement('div'); d.className = 'step'; d.innerHTML = esc(C().land(c0)) + '. ' + t('ask') + ' <a style="color:#2dd4bf" target="_blank" rel="noopener" href="' + C().waUrl(c0) + '">' + t('askWa') + '</a>.'; w.appendChild(d); }
    });
    b.querySelector('#bNext').onclick = function () {
      var name = b.querySelector('#bName').value.trim(), phone = b.querySelector('#bPhone').value.trim(), err = b.querySelector('#bErr');
      if (name.length < 2) { err.textContent = t('errName'); return; }
      if (phone.replace(/\D/g, '').length < 9) { err.textContent = t('errPhone'); return; }
      this.disabled = true;
      var btn = this, sel = b.querySelector('#bCountry'), country = sel ? sel.value : 'KG';
      // 15.12: невидимая проверка «я не робот» (Cloudflare Turnstile), токен проверяет сервер
      (window.AALGuard ? window.AALGuard.token('order') : Promise.resolve('')).then(function (ts) {
        return api('/course/order', { plan: plan, name: name, phone: phone, country: country, ts: ts });
      }).then(function (j) {
        if (j._status !== 200) { btn.disabled = false; err.textContent = j.error === 'no_seats' ? t('errSeats') : j.error === 'no_method' ? t('noM') : j.error === 'too_many' ? t('errMany') : j.error === 'bad_phone' ? t('errPhone') : j.error === 'bot' && window.AALGuard ? window.AALGuard.msg('bot') : t('errNet'); return; }
        var o = { order: j.order, key: j.key, code: j.code, amount: j.amount, plan: plan, name: name, status: 'new' }; if (j.pay) o.pay = j.pay; save(o); pay(o);
      }).catch(function () { btn.disabled = false; err.textContent = t('errNet'); });
    };
  }
  function paidBtn(b, o) {
    b.querySelector('#bPaid').onclick = function () {
      var btn = this; btn.disabled = true;
      api('/course/paid', { order: o.order, key: o.key }).then(function (j) {
        if (j._status !== 200) { btn.disabled = false; b.querySelector('#bErr').textContent = t('errNet'); return; }
        o.status = j.status; save(o); if (window.AALPixel) window.AALPixel.paid(o.plan, o.code); wait(o);
      }).catch(function () { btn.disabled = false; b.querySelector('#bErr').textContent = t('errNet'); });
    };
    var c = b.querySelector('#bOther'); if (c) c.onclick = function () { form(o.plan); };
  }
  function otherBtn() { return C() && C().ready().length ? '<button class="bb bsec" id="bOther">' + t('other') + '</button>' : ''; }
  // шаг 2 для других стран: реквизиты берём с сервера свежие (автор мог их сменить), сумма — из заявки
  function payForeign(o) {
    box('<div class="spin"></div>');
    Promise.all([api('/course/status?order=' + encodeURIComponent(o.order) + '&key=' + encodeURIComponent(o.key)), C() ? C().load() : null]).then(function (r) {
      var j = r[0]; if (j._status === 404) { save(null); return form(o.plan); }
      if (j._status !== 200) throw new Error('net');
      if (j.status !== 'new') { o.status = j.status; save(o); return reopen(o); }
      var p = o.pay = j.pay || o.pay; save(o);
      var land = C() ? C().land(p.country) : p.country, h = '<h3>' + t('payF') + ': ' + esc(land) + '</h3><div class="sub">' + esc(NAMES[o.plan][lang()]) + (C() ? ' · ' + esc(p.bank || C().how(p.country)) : '') + '</div>';
      if (!p.number) { box(h + '<div class="step">' + t('noM') + '</div><a class="bb wa" target="_blank" rel="noopener" href="' + WA + '?text=' + encodeURIComponent('Оплата курса, ' + land + ', код ' + o.code) + '">' + t('wa') + '</a>' + otherBtn()); var x = document.getElementById('bOther'); if (x) x.onclick = function () { form(o.plan); }; return; }
      var b = box(h + '<div class="step">' + t('f1') + '</div>'
        + '<div class="row"><span>' + t('s2') + '</span><b>' + esc(sumTxt(o)) + '</b></div>'
        + '<div class="row"><span>' + t('base') + '</span><span>' + money(o.amount) + ' ' + t('cur') + '</span></div>'
        + '<div class="row"><span>' + t('num') + '</span><span style="text-align:right"><b style="user-select:all;overflow-wrap:anywhere">' + esc(p.number) + '</b></span></div>'
        + '<button class="bb bsec" id="bNum" style="margin-top:8px">' + t('copy') + '</button>'
        + '<div class="row"><span>' + t('to') + '</span><b style="text-align:right">' + esc(p.to) + '</b></div>'
        + (p.note ? '<div class="step">' + esc(p.note) + '</div>' : '')
        + '<div class="step" style="font-size:12px;color:#a1a1a6">' + t('rate') + '</div>'
        + '<div class="step" style="margin-top:12px">' + t('f3') + '</div><div class="code">' + esc(o.code) + '</div>'
        + '<div class="step">🧾 ' + t('chk') + '</div>'
        + '<div class="err" id="bErr"></div><button class="bb" id="bPaid">' + t('paid') + '</button>' + linksHtml() + otherBtn() + '<button class="bb bsec" data-a="close">' + t('back') + '</button>');
      b.querySelector('#bNum').onclick = function () { var btn = this; (navigator.clipboard ? navigator.clipboard.writeText(p.number) : Promise.reject()).then(function () { btn.textContent = t('copied'); }).catch(function () { prompt(t('copy'), p.number); }); };
      paidBtn(b, o);
    }).catch(function () { box('<div class="step">' + t('errNet') + '</div><button class="bb bsec" data-a="close">' + t('close') + '</button>'); });
  }
  /* 29.12: покупатель с телефона не может отсканировать QR со своего же экрана. На телефоне под QR две кнопки:
     открыть ссылку, зашитую в этот QR (то же, что навести на него камеру другого телефона), и сохранить картинку.
     Ссылку читаем из самой картинки, чтобы при замене QR в /dubai она не осталась старой; кнопки нет, если прочитать не вышло. */
  var PHONE = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent || '') || (/Macintosh/.test(navigator.userAgent || '') && navigator.maxTouchPoints > 1);
  var P1 = {
    ru: ['Платите с этого же телефона? Нажмите кнопку: откроется ссылка из QR для оплаты в банке.', 'Открыть оплату на этом телефоне', 'Сохранить QR в телефон', 'Или отсканируйте QR с другого экрана: MBank → «Платежи» → сканер.'],
    ky: ['Ушул эле телефондон төлөйсүзбү? Баскычты басыңыз: QR ичиндеги төлөм шилтемеси ачылат.', 'Төлөмдү ушул телефондо ачуу', 'QR’ды телефонго сактоо', 'Же QR’ды башка экрандан сканерлеңиз: MBank → «Төлөмдөр» → сканер.'],
    en: ['Paying from this same phone? Tap the button: it opens the payment link inside the QR.', 'Open the payment on this phone', 'Save the QR to my phone', 'Or scan the QR from another screen: MBank → “Payments” → scanner.'] };
  function samePhone(b) {
    var blob = null;
    fetch(API + '/course/qr').then(function (r) { if (!r.ok) throw 0; return r.blob(); }).then(function (x) {
      blob = x; return new Promise(function (ok, no) { if (window.jsQR) return ok(); var s = document.createElement('script'); s.src = '/js/jsqr.js?v=1'; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
    }).then(function () { return new Promise(function (ok, no) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = no; i.src = URL.createObjectURL(blob); }); }).then(function (i) {
      var c = document.createElement('canvas'); c.width = i.naturalWidth; c.height = i.naturalHeight; var g = c.getContext('2d'); g.drawImage(i, 0, 0);
      var q = window.jsQR(g.getImageData(0, 0, c.width, c.height).data, c.width, c.height), a = b.querySelector('#bOpenQr');
      if (a && q && /^https:\/\/([a-z0-9-]+\.)*(payqr|mbank)\.kg\//i.test(q.data)) { a.href = q.data; a.style.display = ''; } else hide();
    }).catch(hide);
    function hide() { var s = b.querySelector('#bSelf'); if (s) s.style.display = 'none'; }
    var sv = b.querySelector('#bSaveQr'); if (sv) sv.onclick = function () {
      if (!blob) { window.open(API + '/course/qr', '_blank', 'noopener'); return; }
      var f = null; try { f = new File([blob], 'mbank-qr.' + (/png/.test(blob.type) ? 'png' : 'jpg'), { type: blob.type || 'image/jpeg' }); } catch (e) {}
      if (f && navigator.canShare && navigator.canShare({ files: [f] })) { navigator.share({ files: [f] }).catch(function () {}); return; }   // iPhone: «Сохранить изображение» в Фото
      var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = f ? f.name : 'mbank-qr.jpg'; document.body.appendChild(a); a.click(); a.remove();
    };
  }
  // шаг 2: QR, сумма, код
  function pay(o) {
    if (o.pay) return payForeign(o);
    loadCfg().then(function (c) {
      var mb = (c && c.mbank) || {};
      var b = box('<h3>' + t('payT') + '</h3><div class="sub">' + esc(NAMES[o.plan][lang()]) + '</div>'
        + (mb.qr !== false ? '<img class="qr" id="bQr" alt="MBank QR" src="' + API + '/course/qr">' : '') + '<div class="err" id="bQrErr" style="display:none">' + t('noQr') + '</div>'
        + (PHONE && mb.qr !== false ? '<div class="step" id="bSelf">' + P1[lang()][0] + '</div><a class="bb" id="bOpenQr" target="_blank" rel="noopener" style="display:none">' + P1[lang()][1] + '</a><button class="bb bsec" id="bSaveQr">' + P1[lang()][2] + '</button><div class="step" style="margin-top:14px">' + P1[lang()][3] + '</div>' : '<div class="step">' + t('s1') + '</div>')
        + '<div class="row"><span>' + t('s2') + '</span><b>' + money(o.amount) + ' ' + t('cur') + '</b></div>'
        + '<div class="row"><span>' + t('to') + '</span><span><b>' + esc(RECIPIENT[lang()] || mb.to) + '</b>' + (mb.acc ? '<br><small style="color:#a1a1a6">' + esc(mb.acc) + '</small>' : '') + '</span></div>'
        + '<div class="step" style="font-size:12px;color:#a1a1a6;margin-top:4px">' + t('toHint') + '</div>'
        + '<div class="step" style="margin-top:12px">' + t('s3') + '</div><div class="code">' + esc(o.code) + '</div>'
        + '<div class="step" style="font-size:13px">🧾 ' + t('chk') + ' ' + t('rcpNote') + '</div>'
        + '<div class="err" id="bErr"></div><button class="bb" id="bPaid">' + t('paid') + '</button>' + linksHtml() + otherBtn() + '<button class="bb bsec" data-a="close">' + t('back') + '</button>');
      var q = b.querySelector('#bQr'); if (q) q.onerror = function () { q.style.display = 'none'; b.querySelector('#bQrErr').style.display = ''; };
      paidBtn(b, o); if (PHONE && mb.qr !== false) samePhone(b);
    });
  }
  // шаг 3: ждём подтверждения
  var pollT = null;
  function stopPoll() { if (pollT) { clearInterval(pollT); pollT = null; } }
  function wait(o) {
    box('<h3>' + t('waitT') + '</h3><div class="spin"></div><div class="step">' + t('wait') + '</div>'
      + '<div class="row"><span>' + esc(NAMES[o.plan][lang()]) + '</span><b>' + esc(sumTxt(o)) + '</b></div><div class="row"><span>' + (lang() === 'en' ? 'Code' : 'Код') + '</span><span class="code" style="font-size:16px">' + esc(o.code) + '</span></div>'
      + '<a class="bb wa" href="' + WA + '?text=' + encodeURIComponent('Оплатил курс, код ' + o.code + (o.pay ? ', ' + sumTxt(o) : '') + '. Отправляю чек.') + '" target="_blank" rel="noopener">' + t('chkBtn') + '</a><button class="bb bsec" data-a="close">' + t('close') + '</button>');
    stopPoll(); check(o); pollT = setInterval(function () { check(o); }, 15000);
  }
  function check(o) {
    return api('/course/status?order=' + encodeURIComponent(o.order) + '&key=' + encodeURIComponent(o.key)).then(function (j) {
      if (j._status === 404) { save(null); bar(); return; }
      if (j._status !== 200) return;
      o.status = j.status; save(o);
      if (j.status === 'paid' && j.access) { stopPoll(); if (!o.paidAt) o.paidAt = j.paidAt || Date.now(); save(o); done(o, j.own ? Object.assign({ own: true }, j.access) : j.access); }
      else if (j.status === 'declined') { stopPoll(); declined(o, j.note); }
      bar();
    }).catch(function () {});
  }
  // шаг 4: доступ
  // получатель в MBank (автор 15.12): RU/KY «Акмарал А.», EN «Akmaral A.»; имя по языку главнее, чем studio_meta/mbank.to
  var RECIPIENT = { ru: 'Акмарал А.', ky: 'Акмарал А.', en: 'Akmaral A.' };
  function rcpData(o, a) { return { code: o.code, amount: o.amount, date: o.paidAt || Date.now(), plan: o.plan, name: o.name || '', login: (a && a.login) || o.login || '', pay: o.pay || null, lang: lang() }; }
  function rcpDate(o) { return window.AALReceipt ? window.AALReceipt.fmtDate(o.paidAt || Date.now(), lang()) : new Date(o.paidAt || Date.now()).toLocaleString('ru-RU'); }
  function done(o, a) {
    o.status = 'paid'; o.login = a.login; save(o);
    var short = String(a.login || '').replace(/@(alievai|alievacademy)\.com$/, '');
    // 15.12: оплата из бесплатного аккаунта — пароль прежний (его знает только ученик), показываем только логин
    var b = box('<h3>' + t(a.own ? 'ownT' : 'okT') + '</h3><div class="sub">' + t(a.own ? 'own' : 'ok') + '</div><div class="acc">'
      + '<div class="row"><span>' + t('login') + '</span><code>' + esc(short) + '</code></div>'
      + (a.own ? '' : '<div class="row"><span>' + t('pass') + '</span><code>' + esc(a.password) + '</code></div>') + '</div>'
      + (a.own ? '' : '<button class="bb bsec" id="bCopy">' + t('copy') + '</button>')
      + '<a class="bb" id="bGo" href="' + (a.own ? '/kabinet' : 'kabinet?login=' + encodeURIComponent(short)) + '">' + t(a.own ? 'ownGo' : 'go') + '</a>'
      // 15.12: электронное подтверждение оплаты — сумма, дата, код заявки (PDF + текст в WhatsApp)
      + '<div class="acc" style="margin-top:16px"><div class="row"><span>🧾 ' + t('rcpT') + '</span><b>' + esc(sumTxt(o)) + '</b></div>'
      + '<div class="row"><span>' + t('date') + '</span><span>' + esc(rcpDate(o)) + '</span></div>'
      + '<div class="row"><span>' + (lang() === 'en' ? 'Code' : 'Код') + '</span><code>' + esc(o.code) + '</code></div></div>'
      + '<button class="bb bsec" id="bRcp">' + t('rcpDl') + '</button>'
      + '<a class="bb bsec" id="bRcpWa" target="_blank" rel="noopener">' + t('rcpWa') + '</a>'
      + '<div class="step" style="font-size:12px;color:#a1a1a6">' + t('rcpK') + '</div>');
    var rd = rcpData(o, a);
    b.querySelector('#bRcp').onclick = function () { if (window.AALReceipt) window.AALReceipt.download(rd); };
    b.querySelector('#bRcpWa').href = 'https://wa.me/?text=' + encodeURIComponent(window.AALReceipt ? window.AALReceipt.text(rd) : (t('rcpT') + ': ' + o.code + ', ' + money(o.amount) + ' ' + t('cur')));
    b.querySelector('#bGo').onclick = function () { o.seen = true; save(o); };
    if (b.querySelector('#bCopy')) b.querySelector('#bCopy').onclick = function () {
      var btn = this, txt = t('login') + ': ' + short + '\n' + t('pass') + ': ' + a.password;
      (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(function () { btn.textContent = t('copied'); }).catch(function () { prompt(t('copy'), txt); });
    };
  }
  function declined(o, note) {
    box('<h3>' + t('decT') + '</h3><div class="step">' + esc(note || '') + '</div><div class="step">' + t('dec') + '</div>'
      + '<a class="bb wa" href="' + WA + '?text=' + encodeURIComponent('Заявка на курс ' + o.code) + '" target="_blank" rel="noopener">' + t('wa') + '</a><button class="bb bsec" id="bAgain">' + t('close') + '</button>');
    document.getElementById('bAgain').onclick = function () { save(null); closeBox(); };
  }
  // плашка «Ваша заявка» внизу, пока заявка не закрыта
  function bar() {
    var o = saved(), el = document.getElementById('buyBar');
    var show = o && (o.status === 'new' || o.status === 'pending' || (o.status === 'paid' && !o.seen)) && !document.getElementById('buyBox');
    if (!show) { if (el) el.remove(); return; }
    if (!el) { el = document.createElement('div'); el.id = 'buyBar'; document.body.appendChild(el); if (!document.getElementById('buyCss')) { var st = document.createElement('style'); st.id = 'buyCss'; st.textContent = css; document.head.appendChild(st); } }
    el.textContent = '🧾 ' + t('myOrder') + ' · ' + o.code;
    el.onclick = function () { reopen(o); };
  }
  function reopen(o) {
    if (o.status === 'new') return pay(o);
    if (o.status === 'paid') { box('<div class="spin"></div>'); return check(o); }
    wait(o);
  }

  // кнопки тарифов
  function wire() {
    if (!open) return;
    var cards = document.querySelectorAll('#plans .plan-card');
    cards.forEach(function (c, i) {
      var id = c.getAttribute('data-plan') || IDS[i]; var a = c.querySelector('.btn-buy'); if (!a || !id || a.classList.contains('btn-wait') || a.hasAttribute('data-wa')) return;   // data-wa — EN, покупка через WhatsApp; набор закрыт — остаётся лист ожидания
      // выбрана страна, для которой реквизиты ещё не вписаны в /dubai, — оплата по запросу в WhatsApp
      if (C() && C().ask && C().ask()) { a.href = C().waUrl(C().country(), NAMES[id][lang()]); a.target = '_blank'; a.rel = 'noopener'; a.innerHTML = '<span>' + C().waText() + '</span>'; a.onclick = null; return; }
      a.removeAttribute('target'); a.setAttribute('href', '#buy'); a.innerHTML = '<span>' + t('buy') + '</span>';
      a.onclick = function (e) { e.preventDefault(); start(id); };
    });
  }
  window.AALBuy = { wire: wire, start: start, open: open };
  document.addEventListener('DOMContentLoaded', function () {
    wire(); bar();
    var o = saved(); if (o && o.status === 'pending') check(o);
  });
  // тарифы перерисовываются из базы и при смене языка — подключаем кнопки заново
  var mo = new MutationObserver(function () { wire(); }); document.addEventListener('DOMContentLoaded', function () { var g = document.querySelector('#plans .pricing-grid'); if (g) mo.observe(g, { childList: true }); });
})();
