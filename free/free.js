/* 29.12 (просьба автора перед рекламой): урок 1 открывается СРАЗУ, без регистрации и оплаты, — окно с плеером Bunny на языке сайта.
   Регистрация осталась по желанию, кнопкой под видео («Открыть бесплатный кабинет»). Прямая ссылка для рекламы: https://alievai.com/?free-lesson
   ВАЖНО: L1 — номера видео урока 1 в Bunny. Заменили видео урока 1 в кабинете — поменять и здесь.

   Бесплатный урок 1 (решение автора 15.12).
   Кнопка «Смотреть первый урок бесплатно» → окно: имя, WhatsApp, почта, пароль → аккаунт Firebase (почта + пароль) →
   сервер aliev-studio POST /free/register создаёт карточку ученика с тарифом «Бесплатный урок» (открыт только урок 1)
   и пишет автору в Telegram «🆓 Бесплатная регистрация» → переход в кабинет (/kabinet?free=1).
   Если почта уже есть (например, аккаунт студии) — входим с этим паролем и открываем урок 1 тому же аккаунту.
   Подключение: <script src="/free/free.js?v=2"></script>, кнопки — любой элемент с data-free-lesson. */
(function () {
  var API = 'https://api.alievai.com';
  var FB = 'https://www.gstatic.com/firebasejs/10.12.0/';
  var CFG = { apiKey: 'AIzaSyCbKOt6zzRbrxgNTqBlFzD1eN4ZFv7rODs', authDomain: 'aliev-ai-lab.firebaseapp.com', projectId: 'aliev-ai-lab',
    storageBucket: 'aliev-ai-lab.firebasestorage.app', messagingSenderId: '719055180114', appId: '1:719055180114:web:c0eff9d99e0386ceed6a8b' };
  var T = {
    ru: { title: 'Первый урок — бесплатно', sub: 'Зарегистрируйтесь, и урок 1 откроется в кабинете сразу. Без оплаты.', name: 'Имя и фамилия', phone: 'WhatsApp', email: 'Почта (будет вашим логином)', pass: 'Пароль (не меньше 8 символов)',
      agree: 'Соглашаюсь с <a href="/oferta" target="_blank" rel="noopener">офертой</a> и <a href="/privacy" target="_blank" rel="noopener">политикой конфиденциальности</a>', go: 'Смотреть урок 1', busy: 'Создаём доступ…', s1: 'Проверяем…', s2: 'Создаём аккаунт…', s3: 'Открываем урок…', login: 'Уже есть доступ? Войти в кабинет',
      eName: 'Введите имя', ePhone: 'Введите номер WhatsApp', eMail: 'Проверьте почту', ePass: 'Пароль — минимум 8 символов', ePass2: 'Пароль не должен совпадать с почтой или содержать её', eAgree: 'Отметьте согласие с офертой',
      eExists: 'Эта почта уже зарегистрирована — войдите в кабинет. Не помните пароль? Нажмите «Забыли пароль?» на входе.', eStudent: 'У вас уже есть доступ к курсу — входите в кабинет.', eMany: 'Слишком много регистраций. Напишите нам в WhatsApp.',
      eNet: 'Нет связи с сервером. Попробуйте ещё раз.', eWeak: 'Пароль слишком простой — добавьте цифры и буквы.', eInApp: 'Откройте сайт в Safari или Chrome: во встроенном браузере Instagram/TikTok вход не сохраняется.' },
    ky: { title: 'Биринчи сабак — акысыз', sub: 'Катталыңыз — 1-сабак кабинетте дароо ачылат. Төлөмсүз.', name: 'Атыңыз жана фамилияңыз', phone: 'WhatsApp', email: 'Почта (логиниңиз болот)', pass: 'Сырсөз (кеминде 8 белги)',
      agree: '<a href="/oferta" target="_blank" rel="noopener">Оферта</a> жана <a href="/privacy" target="_blank" rel="noopener">купуялык саясаты</a> менен макулмун', go: '1-сабакты көрүү', busy: 'Кирүү түзүлүүдө…', s1: 'Текшерүүдө…', s2: 'Аккаунт түзүлүүдө…', s3: 'Сабак ачылууда…', login: 'Кирүү бар болсо — кабинетке кирүү',
      eName: 'Атыңызды жазыңыз', ePhone: 'WhatsApp номериңизди жазыңыз', eMail: 'Почтаны текшериңиз', ePass: 'Сырсөз — кеминде 8 белги', ePass2: 'Сырсөз почта менен дал келбеши керек', eAgree: 'Оферта менен макулдукту белгилеңиз',
      eExists: 'Бул почта катталган — кабинетке кириңиз. Сырсөз эсиңизде жокпу? Кирүүдө «Забыли пароль?» басыңыз.', eStudent: 'Сизде курска кирүү бар — кабинетке кириңиз.', eMany: 'Каттоолор өтө көп. WhatsApp аркылуу жазыңыз.',
      eNet: 'Сервер менен байланыш жок. Кайра аракет кылыңыз.', eWeak: 'Сырсөз өтө жөнөкөй — сан жана тамга кошуңуз.', eInApp: 'Сайтты Safari же Chrome аркылуу ачыңыз: Instagram/TikTok браузеринде кирүү сакталбайт.' },
    en: { title: 'Lesson 1 is free', sub: 'Sign up and lesson 1 opens in your account right away. No payment.', name: 'Full name', phone: 'WhatsApp', email: 'Email (your login)', pass: 'Password (8+ characters)',
      agree: 'I agree to the <a href="/oferta" target="_blank" rel="noopener">terms</a> and <a href="/privacy" target="_blank" rel="noopener">privacy policy</a>', go: 'Watch lesson 1', busy: 'Creating your access…', s1: 'Checking…', s2: 'Creating account…', s3: 'Opening lesson…', login: 'Already have access? Sign in',
      eName: 'Enter your name', ePhone: 'Enter your WhatsApp number', eMail: 'Check your email', ePass: 'Password must be at least 8 characters', ePass2: 'Password must not match or contain your email name', eAgree: 'Please accept the terms',
      eExists: 'This email is already registered: please sign in. Forgot the password? Tap “Forgot password?” at sign-in.', eStudent: 'You already have course access — please sign in.', eMany: 'Too many sign-ups. Please message us on WhatsApp.',
      eNet: 'No connection to the server. Please try again.', eWeak: 'Password is too weak — add letters and numbers.', eInApp: 'Open the site in Safari or Chrome: sign-in is not saved in the Instagram/TikTok browser.' }
  };
  function lang() { var l = ''; try { l = localStorage.getItem('lang') || ''; } catch (e) {} return T[l] ? l : 'ru'; }
  function t(k) { return T[lang()][k]; }
  var INAPP = /Instagram|FBAN|FBAV|FB_IAB|musical_ly|BytedanceWebview|TikTok|; wv\)/i.test(navigator.userAgent || '');

  var css = '#freeBox{position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,.72);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);display:flex;align-items:center;justify-content:center;padding:16px;font-family:inherit}'
    + '#freeBox .bx{background:#111113;border:1px solid #2a2a2e;border-radius:22px;width:100%;max-width:420px;max-height:94vh;overflow:auto;padding:26px 22px 20px;color:#f5f5f7;position:relative}'
    + '#freeBox h3{margin:0 0 6px;font-size:22px;letter-spacing:-.02em}#freeBox .sub{color:#a1a1a6;font-size:14px;margin-bottom:8px;line-height:1.45}'
    + '#freeBox .kick{display:inline-block;font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:#2dd4bf;border:1px solid rgba(45,212,191,.35);border-radius:999px;padding:4px 10px;margin-bottom:12px}'
    + '#freeBox label{display:block;font-size:13px;color:#a1a1a6;margin:12px 0 6px}#freeBox input[type=text],#freeBox input[type=tel],#freeBox input[type=email],#freeBox input[type=password]{width:100%;box-sizing:border-box;background:#1c1c1f;border:1px solid #333;border-radius:12px;padding:13px 14px;font-size:16px;color:#fff}'
    + '#freeBox .agree{display:flex;gap:10px;align-items:flex-start;font-size:13px;color:#a1a1a6;margin-top:14px;line-height:1.4}#freeBox .agree a{color:#2dd4bf}#freeBox .agree input{margin-top:2px;width:18px;height:18px;flex:none}'
    + '#freeBox .bb{display:flex;align-items:center;justify-content:center;width:100%;box-sizing:border-box;min-height:50px;border-radius:999px;border:0;background:#f5f5f7;color:#000;font-weight:600;font-size:16px;margin-top:16px;cursor:pointer;text-decoration:none}'
    + '#freeBox .bb[disabled]{opacity:.5}#freeBox .lnk{display:block;text-align:center;color:#a1a1a6;font-size:14px;margin-top:14px;text-decoration:none}'
    + '#freeBox .x{position:absolute;top:6px;right:6px;width:44px;height:44px;display:flex;align-items:center;justify-content:center;border-radius:50%;background:none;border:0;color:#a1a1a6;font-size:26px;cursor:pointer}#freeBox .err{color:#ff6b6b;font-size:14px;min-height:18px;margin-top:10px;line-height:1.4}';

  var L1 = { lib: '834528', ru: '4b1e07af-16cb-4aba-8e5c-4cde4c53686b', en: 'e3cd54ad-4816-4f47-acb9-65d027a0d7a0' };
  var W = {
    ru: { kick: 'Бесплатно · урок 1 из 14', title: 'Как устроен курс', next: 'Дальше в курсе', nt: 'Ваш герой оживает в студии', ns: 'Отрывок из урока 5: загружаете картинку героя, и через пару минут он двигается.', plans: 'Выбрать тариф', reg: 'Открыть бесплатный кабинет', rs: 'По желанию: урок 1 сохранится в вашем кабинете. Без оплаты.', slow: 'Видео не загружается? Обновите страницу или', wa: 'напишите нам в WhatsApp', x: 'Закрыть' },
    ky: { kick: 'Акысыз · 14 сабактын 1-си', title: 'Курс кандай түзүлгөн', next: 'Курста андан ары', nt: 'Каарманыңыз студияда жанданат', ns: '5-сабактан үзүндү: каармандын сүрөтүн жүктөйсүз, бир нече мүнөттөн кийин ал кыймылдайт.', plans: 'Тариф тандоо', reg: 'Акысыз кабинет ачуу', rs: 'Каалооңузча: 1-сабак кабинетиңизде сакталат. Төлөмсүз. Видео орус тилинде.', slow: 'Видео жүктөлбөй жатабы? Баракты жаңыртыңыз же', wa: 'WhatsApp’ка жазыңыз', x: 'Жабуу' },
    en: { kick: 'Free · lesson 1 of 14', title: 'How the course works', next: 'Next in the course', nt: 'Your hero comes to life in the studio', ns: 'A clip from Lesson 5: upload a picture of your hero, and a couple of minutes later it moves.', plans: 'Choose a plan', reg: 'Open a free account', rs: 'Optional: lesson 1 stays in your account. No payment.', slow: 'Video not loading? Refresh the page or', wa: 'message us on WhatsApp', x: 'Close' } };
  var css1 = '#l1Box{position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,.82);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);overflow:auto;-webkit-overflow-scrolling:touch;display:flex;padding:16px;font-family:inherit}'
    + '#l1Box .lb1{margin:auto;width:100%;max-width:860px;background:#111113;border:1px solid #2a2a2e;border-radius:22px;color:#f5f5f7;overflow:hidden;position:relative}'
    + '#l1Box .hd1{display:flex;align-items:center;gap:12px;padding:14px 8px 12px 20px}#l1Box .hd1>div{flex:1;min-width:0}#l1Box .k1{font-size:12px;color:#2dd4bf}#l1Box h3{margin:2px 0 0;font-size:20px;line-height:1.2;color:#fff}'
    + '#l1Box .x1{width:44px;height:44px;flex:none;border:0;background:none;color:#a1a1a6;font-size:28px;line-height:1;cursor:pointer}'
    + '#l1Box .v1{position:relative;aspect-ratio:16/9;background:#000}#l1Box .v1 iframe{position:absolute;inset:0;width:100%;height:100%;border:0}'
    + '#l1Box .f1{padding:16px 20px 20px}#l1Box .r1{display:flex;gap:10px;flex-wrap:wrap}#l1Box .r1 a,#l1Box .r1 button{flex:1 1 230px;display:flex;align-items:center;justify-content:center;min-height:50px;box-sizing:border-box;padding:0 16px;border-radius:999px;font:600 16px/1.2 inherit;font-family:inherit;cursor:pointer;text-decoration:none}'
    + '#l1Box .p1{background:#f5f5f7;color:#000;border:0}#l1Box .s1{background:none;color:#f5f5f7;border:1px solid #55555c}#l1Box .n1{font-size:13px;line-height:1.45;color:#a1a1a6;margin:10px 0 0}#l1Box .n1 a{color:#2dd4bf}'
    + '#l1Box .c1{display:flex;gap:14px;align-items:center;margin-top:18px;padding-top:18px;border-top:1px solid #2a2a2e}#l1Box .c1 video{width:44%;max-width:300px;flex:none;border-radius:12px;background:#000;display:block}#l1Box .c1 b{display:block;font-size:16px;margin:2px 0 4px}'
    + '@media(max-width:560px){#l1Box{padding:0}#l1Box .lb1{border-radius:0;border:0;min-height:100%;margin:0;padding-top:env(safe-area-inset-top)}#l1Box .c1{display:block}#l1Box .c1 video{width:100%;max-width:none;margin-bottom:12px}}';
  function closeL1() { var b = document.getElementById('l1Box'); if (b) { b.remove(); document.documentElement.style.overflow = ''; } }
  function pjs() { if (window.playerjs) return Promise.resolve(); return new Promise(function (ok, no) { var s = document.createElement('script'); s.src = 'https://assets.mediadelivery.net/playerjs/playerjs-latest.min.js'; s.onload = ok; s.onerror = no; document.head.appendChild(s); }); }
  // auto — открыли нажатием (браузер разрешает сразу играть со звуком); по прямой ссылке видео ждёт нажатия ▶
  function lesson(auto) {
    if (!document.getElementById('l1Css')) { var st = document.createElement('style'); st.id = 'l1Css'; st.textContent = css1; document.head.appendChild(st); }
    close(); closeL1();
    var l = lang(), w = W[l], en = l === 'en', back = document.activeElement;
    var b = document.createElement('div'); b.id = 'l1Box';
    b.innerHTML = '<div class="lb1" role="dialog" aria-modal="true" aria-label="' + w.title + '"><div class="hd1"><div><div class="k1">' + w.kick + '</div><h3>' + w.title + '</h3></div><button class="x1" type="button" aria-label="' + w.x + '" data-x1>×</button></div>'
      + '<div class="v1"><iframe title="' + w.title + '" allow="accelerometer;gyroscope;autoplay;encrypted-media;picture-in-picture;fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin" src="https://iframe.mediadelivery.net/embed/' + L1.lib + '/' + (en ? L1.en : L1.ru) + '?autoplay=' + (auto ? 'true' : 'false') + '&preload=true&responsive=true&playsinline=true&rememberPosition=false"></iframe></div>'
      + '<div class="f1"><div class="r1"><a class="p1" href="/#plans" data-p1>' + w.plans + '</a><button class="s1" type="button" data-r1>' + w.reg + '</button></div><p class="n1">' + w.rs + '</p>'
      + '<div class="c1"><video src="' + (en ? '/free/urok5-hero-en.mp4?v=1912' : '/free/urok5-geroy.mp4') + '" poster="' + (en ? '/free/urok5-hero-en.jpg?v=1912' : '/free/urok5-geroy.jpg') + '" controls playsinline preload="none"></video><div><span class="k1">' + w.next + '</span><b>' + w.nt + '</b><span class="n1">' + w.ns + '</span></div></div>'
      + '<p class="n1">' + w.slow + ' <a href="https://wa.me/971589300286" target="_blank" rel="noopener">' + w.wa + '</a>.</p></div></div>';
    document.body.appendChild(b); document.documentElement.style.overflow = 'hidden';
    b.querySelector('[data-x1]').focus({ preventScroll: true });
    function bye() { closeL1(); if (back && back.focus) try { back.focus({ preventScroll: true }); } catch (e) {} }
    b.addEventListener('click', function (e) {
      if (e.target === b || e.target.closest('[data-x1]')) return bye();
      if (e.target.closest('[data-r1]')) { closeL1(); open(); return; }
      if (e.target.closest('[data-p1]')) { var p = document.getElementById('plans'); closeL1(); if (p) { e.preventDefault(); p.scrollIntoView({ behavior: 'smooth' }); } }
    });
    b.addEventListener('keydown', function (e) { if (e.key === 'Escape') bye(); });
    var clip = b.querySelector('.c1 video'), pl = null;
    clip.addEventListener('play', function () { try { if (pl) pl.pause(); } catch (e) {} });
    pjs().then(function () {
      var f = b.querySelector('iframe'); if (!f || !f.isConnected || !window.playerjs) return;
      pl = new window.playerjs.Player(f);
      pl.on('ready', function () {
        pl.on('play', function () { clip.pause(); });
        // автозапуск стартует раньше, чем сюда приходит 'play', поэтому просмотр считаем по ходу видео (один раз)
        var seen = false;
        pl.on('timeupdate', function (d) { if (!seen && d && d.seconds > 0) { seen = true; if (window.AALPixel) window.AALPixel.lesson1(); } });
        pl.on('ended', function () { b.querySelector('.c1').scrollIntoView({ behavior: 'smooth', block: 'center' }); });
      });
    }).catch(function () {});
  }

  function close() { var b = document.getElementById('freeBox'); if (b) b.remove(); }
  function open() {
    if (!document.getElementById('freeCss')) { var st = document.createElement('style'); st.id = 'freeCss'; st.textContent = css; document.head.appendChild(st); }
    close();
    var b = document.createElement('div'); b.id = 'freeBox';
    b.innerHTML = '<div class="bx" role="dialog" aria-modal="true"><button class="x" aria-label="close" data-x>×</button><div class="kick">🆓 ALIEV AI LAB</div><h3>' + t('title') + '</h3><div class="sub">' + t('sub') + '</div>'
      + '<label>' + t('name') + '</label><input type="text" id="fName" autocomplete="name" maxlength="60">'
      + '<label>' + t('phone') + '</label><input type="tel" id="fPhone" autocomplete="tel" placeholder="+996 ___ ___ ___" maxlength="20">'
      + '<label>' + t('email') + '</label><input type="email" id="fMail" autocomplete="email" inputmode="email" maxlength="100">'
      + '<label class="agree"><input type="checkbox" id="fAgree"><span>' + t('agree') + '</span></label>'
      + '<div class="err" id="fErr"></div><button class="bb" id="fGo">' + t('go') + '</button>'
      + '<a class="lnk" href="/kabinet">' + t('login') + '</a></div>';
    document.body.appendChild(b);
    b.addEventListener('click', function (e) { if (e.target === b || e.target.hasAttribute('data-x')) close(); });
    if (INAPP) b.querySelector('#fErr').textContent = t('eInApp');
    b.querySelector('#fGo').onclick = submit;
    setTimeout(function () { var n = b.querySelector('#fName'); if (n) n.focus(); }, 50);
    warm();
  }

  /* 18.12 (просьба автора: 6–8 с → 2–3 с): всё медленное готовим, пока человек заполняет форму —
     Firebase, невидимая проверка «я не робот» (токен живёт 5 мин, одноразовый) и страница кабинета. */
  var tsp = null;
  function tsFresh() {
    if (!window.AALGuard || !window.AALGuard.on) return null;
    if (!tsp || tsp.used || Date.now() - tsp.at > 270000) {
      var x = { at: Date.now(), used: false, ms: null }; tsp = x;
      x.p = window.AALGuard.token('free').catch(function () { return ''; }).then(function (v) { x.ms = Date.now() - x.at; if (/^err:/.test(v)) x.used = true; return v; });
    }
    return tsp;
  }
  function warm() {
    fb().catch(function () {});
    tsFresh();
    if (!document.getElementById('freePre')) { var l = document.createElement('link'); l.id = 'freePre'; l.rel = 'prefetch'; l.href = '/kabinet'; document.head.appendChild(l); }
  }

  var mods = null;
  function fb() {
    if (mods) return mods;
    mods = Promise.all([import(FB + 'firebase-app.js'), import(FB + 'firebase-auth.js')]).then(function (m) {
      var A = m[0], U = m[1]; var app = A.getApps().length ? A.getApp() : A.initializeApp(CFG);
      return { auth: U.getAuth(app), U: U };
    });
    mods.catch(function () { mods = null; });
    return mods;
  }
  function post(path, token, body) {
    return fetch(API + path, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token }, body: JSON.stringify(body) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { j._status = r.status; return j; }); });
  }

  // 21.12 (автор, план «а + г»): без поля пароля. Сервер /free/signup сам создаёт учётку и отдаёт вход (custom token) и пароль;
  // пароль показываем ОДИН раз плашкой в кабинете (sessionStorage), никуда не пересылаем.
  function submit() {
    var b = document.getElementById('freeBox'); if (!b) return;
    var q = function (id) { return b.querySelector(id); }, err = q('#fErr'), btn = q('#fGo');
    var name = q('#fName').value.trim().replace(/\s+/g, ' '), phone = q('#fPhone').value.trim(), mail = q('#fMail').value.trim().toLowerCase();
    err.textContent = '';
    if (name.length < 2) { err.textContent = t('eName'); return; }
    if (phone.replace(/\D/g, '').length < 9) { err.textContent = t('ePhone'); return; }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(mail)) { err.textContent = t('eMail'); return; }
    if (!q('#fAgree').checked) { err.textContent = t('eAgree'); return; }
    btn.disabled = true; btn.textContent = t('s1');
    window._loginInProgress = true;   // кабинет на время регистрации не должен выкинуть «аккаунт не найден»
    var F, t0 = Date.now(), tm = {}, tk = tsFresh();
    if (tk) tk.used = true;   // токен одноразовый: следующая попытка возьмёт новый
    var fbp = fb().then(function (x) { F = x; return x; });   // Firebase грузится, пока ждём капчу и сервер
    var tsReady = tk ? tk.p.then(function (v) { tm.wait = Date.now() - t0; tm.ts = tk.ms; return v; }) : Promise.resolve('');
    tsReady.then(function (ts) {
      btn.textContent = t('s2'); tm.pre = Date.now() - t0;
      return fetch(API + '/free/signup', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: name, phone: phone, email: mail, ts: ts, tm: tm }) })
        .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { j._status = r.status; return j; }); });
    }).then(function (j) {
      if (j._status === 200 && j.token) {
        btn.textContent = t('s3');
        try { sessionStorage.setItem('aal_free_pw', j.pw || ''); sessionStorage.setItem('aal_free_mail', mail); } catch (e) {}
        try { localStorage.setItem('kabLang', lang() === 'en' ? 'en' : 'ru'); localStorage.setItem('kabPick', '0'); } catch (e) {}   // 21.12: язык урока и кабинета = язык сайта, где регистрировался (RU/KY → русский урок, EN → английский)
        return fbp.then(function () { return F.U.signInWithCustomToken(F.auth, j.token); }).then(function (cred) {
          if (j.human === true) { try { localStorage.setItem('aal_h_' + cred.user.uid, '1'); } catch (e) {} }
          location.href = '/kabinet?free=1';
        });
      }
      window._loginInProgress = false; tsFresh();
      btn.disabled = false; btn.textContent = t('go');
      err.textContent = j.error === 'exists' ? t('eExists') : j.error === 'too_many' ? t('eMany') : j.error === 'bad_phone' ? t('ePhone') : j.error === 'bad_name' ? t('eName') : j.error === 'bad_email' ? t('eMail')
        : j.error === 'bot' && window.AALGuard ? window.AALGuard.msg('bot') : t('eNet');
    }).catch(function () {
      window._loginInProgress = false; tsFresh();
      btn.disabled = false; btn.textContent = t('go'); err.textContent = t('eNet');
    });
  }

  window.AALFree = { open: open, lesson: lesson };
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('[data-free-lesson]'); if (!a) return;
    e.preventDefault(); lesson(true);
  });
  if (/[?&#]free-lesson\b/.test(location.search + location.hash)) document.addEventListener('DOMContentLoaded', function () { lesson(false); });
})();
