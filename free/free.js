/* Бесплатный урок 1 (решение автора 15.12).
   Кнопка «Смотреть первый урок бесплатно» → окно: имя, WhatsApp, почта, пароль → аккаунт Firebase (почта + пароль) →
   сервер aliev-studio POST /free/register создаёт карточку ученика с тарифом «Бесплатный урок» (открыт только урок 1)
   и пишет автору в Telegram «🆓 Бесплатная регистрация» → переход в кабинет (/kabinet?free=1).
   Если почта уже есть (например, аккаунт студии) — входим с этим паролем и открываем урок 1 тому же аккаунту.
   Подключение: <script src="/free/free.js?v=1"></script>, кнопки — любой элемент с data-free-lesson. */
(function () {
  var API = 'https://aliev-studio.aliev-ai-lab.workers.dev';
  var FB = 'https://www.gstatic.com/firebasejs/10.12.0/';
  var CFG = { apiKey: 'AIzaSyCbKOt6zzRbrxgNTqBlFzD1eN4ZFv7rODs', authDomain: 'aliev-ai-lab.firebaseapp.com', projectId: 'aliev-ai-lab',
    storageBucket: 'aliev-ai-lab.firebasestorage.app', messagingSenderId: '719055180114', appId: '1:719055180114:web:c0eff9d99e0386ceed6a8b' };
  var T = {
    ru: { title: 'Первый урок — бесплатно', sub: 'Зарегистрируйтесь, и урок 1 откроется в кабинете сразу. Без оплаты.', name: 'Имя и фамилия', phone: 'WhatsApp', email: 'Почта (будет вашим логином)', pass: 'Пароль (не меньше 8 символов)',
      agree: 'Соглашаюсь с <a href="/oferta" target="_blank" rel="noopener">офертой</a> и <a href="/privacy" target="_blank" rel="noopener">политикой конфиденциальности</a>', go: 'Смотреть урок 1', busy: 'Создаём доступ…', login: 'Уже есть доступ? Войти в кабинет',
      eName: 'Введите имя', ePhone: 'Введите номер WhatsApp', eMail: 'Проверьте почту', ePass: 'Пароль — минимум 8 символов', eAgree: 'Отметьте согласие с офертой',
      eExists: 'Эта почта уже зарегистрирована. Введите пароль от неё — или войдите в кабинет.', eStudent: 'У вас уже есть доступ к курсу — входите в кабинет.', eMany: 'Слишком много регистраций. Напишите нам в WhatsApp.',
      eNet: 'Нет связи с сервером. Попробуйте ещё раз.', eWeak: 'Пароль слишком простой — добавьте цифры и буквы.', eInApp: 'Откройте сайт в Safari или Chrome: во встроенном браузере Instagram/TikTok вход не сохраняется.' },
    ky: { title: 'Биринчи сабак — акысыз', sub: 'Катталыңыз — 1-сабак кабинетте дароо ачылат. Төлөмсүз.', name: 'Атыңыз жана фамилияңыз', phone: 'WhatsApp', email: 'Почта (логиниңиз болот)', pass: 'Сырсөз (кеминде 8 белги)',
      agree: '<a href="/oferta" target="_blank" rel="noopener">Оферта</a> жана <a href="/privacy" target="_blank" rel="noopener">купуялык саясаты</a> менен макулмун', go: '1-сабакты көрүү', busy: 'Кирүү түзүлүүдө…', login: 'Кирүү бар болсо — кабинетке кирүү',
      eName: 'Атыңызды жазыңыз', ePhone: 'WhatsApp номериңизди жазыңыз', eMail: 'Почтаны текшериңиз', ePass: 'Сырсөз — кеминде 8 белги', eAgree: 'Оферта менен макулдукту белгилеңиз',
      eExists: 'Бул почта катталган. Анын сырсөзүн жазыңыз же кабинетке кириңиз.', eStudent: 'Сизде курска кирүү бар — кабинетке кириңиз.', eMany: 'Каттоолор өтө көп. WhatsApp аркылуу жазыңыз.',
      eNet: 'Сервер менен байланыш жок. Кайра аракет кылыңыз.', eWeak: 'Сырсөз өтө жөнөкөй — сан жана тамга кошуңуз.', eInApp: 'Сайтты Safari же Chrome аркылуу ачыңыз: Instagram/TikTok браузеринде кирүү сакталбайт.' },
    en: { title: 'Lesson 1 is free', sub: 'Sign up and lesson 1 opens in your account right away. No payment.', name: 'Full name', phone: 'WhatsApp', email: 'Email (your login)', pass: 'Password (8+ characters)',
      agree: 'I agree to the <a href="/oferta" target="_blank" rel="noopener">terms</a> and <a href="/privacy" target="_blank" rel="noopener">privacy policy</a>', go: 'Watch lesson 1', busy: 'Creating your access…', login: 'Already have access? Sign in',
      eName: 'Enter your name', ePhone: 'Enter your WhatsApp number', eMail: 'Check your email', ePass: 'Password must be at least 8 characters', eAgree: 'Please accept the terms',
      eExists: 'This email is already registered. Enter its password, or sign in.', eStudent: 'You already have course access — please sign in.', eMany: 'Too many sign-ups. Please message us on WhatsApp.',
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
    + '#freeBox .x{position:absolute;top:12px;right:14px;background:none;border:0;color:#a1a1a6;font-size:22px;cursor:pointer}#freeBox .err{color:#ff6b6b;font-size:14px;min-height:18px;margin-top:10px;line-height:1.4}';

  function close() { var b = document.getElementById('freeBox'); if (b) b.remove(); }
  function open() {
    if (!document.getElementById('freeCss')) { var st = document.createElement('style'); st.id = 'freeCss'; st.textContent = css; document.head.appendChild(st); }
    close();
    var b = document.createElement('div'); b.id = 'freeBox';
    b.innerHTML = '<div class="bx" role="dialog" aria-modal="true"><button class="x" aria-label="close" data-x>×</button><div class="kick">🆓 ALIEV AI LAB</div><h3>' + t('title') + '</h3><div class="sub">' + t('sub') + '</div>'
      + '<label>' + t('name') + '</label><input type="text" id="fName" autocomplete="name" maxlength="60">'
      + '<label>' + t('phone') + '</label><input type="tel" id="fPhone" autocomplete="tel" placeholder="+996 ___ ___ ___" maxlength="20">'
      + '<label>' + t('email') + '</label><input type="email" id="fMail" autocomplete="email" inputmode="email" maxlength="100">'
      + '<label>' + t('pass') + '</label><input type="password" id="fPass" autocomplete="new-password" maxlength="64">'
      + '<label class="agree"><input type="checkbox" id="fAgree"><span>' + t('agree') + '</span></label>'
      + '<div class="err" id="fErr"></div><button class="bb" id="fGo">' + t('go') + '</button>'
      + '<a class="lnk" href="/kabinet">' + t('login') + '</a></div>';
    document.body.appendChild(b);
    b.addEventListener('click', function (e) { if (e.target === b || e.target.hasAttribute('data-x')) close(); });
    if (INAPP) b.querySelector('#fErr').textContent = t('eInApp');
    b.querySelector('#fGo').onclick = submit;
    setTimeout(function () { var n = b.querySelector('#fName'); if (n) n.focus(); }, 50);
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

  function submit() {
    var b = document.getElementById('freeBox'); if (!b) return;
    var q = function (id) { return b.querySelector(id); }, err = q('#fErr'), btn = q('#fGo');
    var name = q('#fName').value.trim().replace(/\s+/g, ' '), phone = q('#fPhone').value.trim(), mail = q('#fMail').value.trim().toLowerCase(), pass = q('#fPass').value;
    err.textContent = '';
    if (name.length < 2) { err.textContent = t('eName'); return; }
    if (phone.replace(/\D/g, '').length < 9) { err.textContent = t('ePhone'); return; }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(mail)) { err.textContent = t('eMail'); return; }
    if (pass.length < 8) { err.textContent = t('ePass'); return; }
    if (!q('#fAgree').checked) { err.textContent = t('eAgree'); return; }
    btn.disabled = true; btn.textContent = t('busy');
    // кабинет на время регистрации не должен выкинуть «аккаунт не найден» (профиля ещё нет)
    window._loginInProgress = true;
    var F, user;
    fb().then(function (x) {
      F = x;
      return F.U.createUserWithEmailAndPassword(F.auth, mail, pass).catch(function (e) {
        if (e && e.code === 'auth/email-already-in-use') return F.U.signInWithEmailAndPassword(F.auth, mail, pass).catch(function (e2) { var er = new Error('exists'); er.code = 'aal/exists'; throw er; });
        throw e;
      });
    }).then(function (cred) {
      user = cred.user;
      return Promise.all([user.getIdToken(), window.AALGuard ? window.AALGuard.token('free').catch(function () { return ''; }) : '']);
    }).then(function (r) {
      return post('/free/register', r[0], { name: name, phone: phone, ts: r[1] });
    }).then(function (j) {
      if (j._status === 200) {
        // отметка «человек» для студии (как после обычной регистрации), не дольше 3 сек — потом в кабинет
        var go = function () { location.href = '/kabinet?free=1'; };
        var h = null; try { h = window.AALGuard && window.AALGuard.human ? window.AALGuard.human(user, 'register') : null; } catch (e) {}
        Promise.race([Promise.resolve(h).catch(function () {}), new Promise(function (r) { setTimeout(r, 3000); })]).then(go, go);
        return;
      }
      window._loginInProgress = false;
      if (j.error === 'student') { location.href = '/kabinet'; return; }
      btn.disabled = false; btn.textContent = t('go');
      err.textContent = j.error === 'too_many' ? t('eMany') : j.error === 'bad_phone' ? t('ePhone') : j.error === 'bad_name' ? t('eName') : j.error === 'bot' && window.AALGuard ? window.AALGuard.msg('bot') : t('eNet');
      try { F.U.signOut(F.auth); } catch (e) {}
    }).catch(function (e) {
      window._loginInProgress = false;
      btn.disabled = false; btn.textContent = t('go');
      var c = (e && e.code) || '';
      err.textContent = c === 'aal/exists' ? t('eExists') : c === 'auth/invalid-email' ? t('eMail') : c === 'auth/weak-password' ? t('eWeak') : c === 'auth/too-many-requests' ? t('eMany') : t('eNet');
    });
  }

  window.AALFree = { open: open };
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('[data-free-lesson]'); if (!a) return;
    e.preventDefault(); open();
  });
  if (/[?&#]free-lesson\b/.test(location.search + location.hash)) document.addEventListener('DOMContentLoaded', open);
})();
