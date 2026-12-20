/* 19.12 (автор): сотрудники DDF входят с главной → /kabinet. Ввели почту @ddf.ae (или @dubaidutyfree.com) —
   поле пароля прячется, кнопка «Send me a login link», письмо шлёт наш сервер (POST /ddf/link, Resend), показываем «Check your inbox».
   Ссылка из письма ведёт на /ddf: там вход по ссылке и сразу кабинет (новому сотруднику — один раз спросим имя).
   Обычный скрипт: перехватываем клик/Enter раньше обработчиков модуля кабинета (capture), только в режиме DDF. */
(function () {
  var OPEN = false;   // 20.12 (автор): вход DDF закрыт до согласия HR — на почту DDF показываем «coming soon», ссылку не шлём
  var API = 'https://api.alievai.com', DOMAINS = ['ddf.ae', 'dubaidutyfree.com'];
  var $ = function (id) { return document.getElementById(id); };
  var isDdf = function (v) { var m = /^[^@\s]+@([^@\s]+)$/.exec(String(v || '').trim().toLowerCase()); return !!m && DOMAINS.indexOf(m[1]) >= 0; };
  var ls = function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} };
  var on = false, sending = false, label = '', capP = null, capAt = 0;
  function capTok() {
    if (!window.AALGuard || !window.AALGuard.on) return Promise.resolve('err:noguard');
    return Promise.race([window.AALGuard.token('ddf').catch(function (e) { return 'err:' + String(e && e.message || e).slice(0, 20); }), new Promise(function (r) { setTimeout(function () { r('err:12s'); }, 12000); })]);
  }
  function capStart() { if (!window.AALGuard || !window.AALGuard.on) return; if (capP && Date.now() - capAt < 240000) return; capAt = Date.now(); capP = capTok(); }
  function capTake(ms) { if (!capP || Date.now() - capAt > 280000) { capP = null; capStart(); } var p = capP || Promise.resolve('err:noguard'); capP = null;
    return Promise.race([p, new Promise(function (r) { setTimeout(function () { r('err:slow'); }, ms); })]); }
  function els() { var pass = $('loginPass'); return { mail: $('loginEmail'), pass: pass, passG: pass && pass.closest('.form-group'), btn: document.querySelector('#loginPage .btn-login'), txt: $('btn-login-text'), err: $('loginError'), box: document.querySelector('#loginPage .login-box') }; }
  function mode() {
    var e = els(); if (!e.mail || !e.btn) return;
    var now = isDdf(e.mail.value);
    if (now === on) return; on = now;
    if (e.passG) e.passG.style.display = on ? 'none' : '';
    if (on) { label = e.txt.textContent; e.txt.textContent = OPEN ? 'Send me a login link' : 'Coming soon'; if (OPEN) capStart(); }
    else if (label) e.txt.textContent = label;
    var h = $('ddfHint');
    if (on && !h) { h = document.createElement('div'); h.id = 'ddfHint'; h.className = 'ddf-hint'; h.textContent = OPEN ? '🛍 Dubai Duty Free staff: no password needed. We will email you a secure login link.' : '🛍 Access for Dubai Duty Free staff is coming soon.'; e.mail.closest('.form-group').appendChild(h); }
    if (h) h.style.display = on ? '' : 'none';
    if (e.err) e.err.textContent = '';
  }
  function sent(mail) {
    var e = els(); if (!e.box) return;
    var d = $('ddfSent');
    if (!d) { d = document.createElement('div'); d.id = 'ddfSent'; d.className = 'ddf-sent'; e.box.appendChild(d); }
    d.innerHTML = '<div class="ic">📩</div><div class="t">Check your inbox</div><p>We sent a login link to<br><b></b></p><p class="dim">Open it on this device. It can take a minute; check the Junk folder too.</p><button type="button" class="ddf-back">Use another email</button>';
    d.querySelector('b').textContent = mail;
    e.box.classList.add('ddf-done');
    d.querySelector('.ddf-back').onclick = function () { e.box.classList.remove('ddf-done'); e.mail.focus(); };
  }
  async function send() {
    if (sending) return;
    if (!OPEN) { var e0 = els(); if (e0.err) e0.err.textContent = 'Access for Dubai Duty Free staff is coming soon.'; return; }
    var e = els(), mail = e.mail.value.trim().toLowerCase();
    e.err.textContent = ''; sending = true; e.btn.disabled = true; e.txt.textContent = 'Sending…';
    try {
      var ask = async function (slow) { var ts = slow ? await capTok() : await capTake(1500);
        var ac = window.AbortController ? new AbortController() : null, t = setTimeout(function () { if (ac) ac.abort(); }, 20000);
        try { var x = await fetch(API + '/ddf/link', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: mail, name: '', ts: ts, from: 'kabinet' }), signal: ac ? ac.signal : undefined });
          return [x, await x.json().catch(function () { return {}; })]; } finally { clearTimeout(t); } };
      var res = await ask();
      if (res[0].status === 403 && res[1].error === 'bot') res = await ask(true);
      var r = res[0], j = res[1];
      if (r.status === 200) {
        ls('ddfEmail', mail); ls('kabLang', 'en'); ls('kabPick', '1');   // ссылку откроют здесь же: /ddf возьмёт почту из памяти браузера
        sent(mail);
      } else e.err.textContent = j.error === 'not_ddf' ? 'Use your DDF work email (@ddf.ae).' : j.error === 'too_many' ? (j.wait > 10 ? 'Too many links requested for this email. Please try again tomorrow.' : 'Too many links requested for this email. Please wait 10 minutes and try again.')
        : j.error === 'bot' ? 'Could not confirm you are not a robot. Refresh the page and try again.' : 'Email service busy, try again later.';
    } catch (x) { e.err.textContent = 'No connection. Please try again.'; }
    sending = false; e.btn.disabled = false; e.txt.textContent = 'Send me a login link';
  }
  document.addEventListener('input', function (ev) { if (ev.target && ev.target.id === 'loginEmail') mode(); }, true);
  document.addEventListener('change', function (ev) { if (ev.target && ev.target.id === 'loginEmail') mode(); }, true);
  document.addEventListener('click', function (ev) { if (!on || !ev.target.closest) return; if (ev.target.closest('#loginPage .btn-login')) { ev.preventDefault(); ev.stopPropagation(); send(); } }, true);
  document.addEventListener('keydown', function (ev) { if (!on || ev.key !== 'Enter' || !ev.target || ev.target.id !== 'loginEmail') return; ev.preventDefault(); ev.stopPropagation(); send(); }, true);
  function init() { mode(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  setTimeout(mode, 800);   // автозаполнение браузера (?login=, сохранённая почта)
})();
