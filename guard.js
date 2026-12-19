/* Защита от ботов (15.12, просьба автора).
   Cloudflare Turnstile — бесплатная невидимая проверка «я не робот». Обычный человек ничего не видит;
   окошко с галочкой появляется только если Cloudflare сомневается.
   AALGuard.token(action) → токен для сервера (заявка на курс, пополнение студии).
   AALGuard.human(user, kind) → после входа/регистрации: сервер ставит отметку «человек» и считает попытки (10 за 10 мин с IP).
   Пока SITEKEY пустой — токенов нет, сервер без секрета их и не ждёт (всё работает как раньше). */
(function () {
  var SITEKEY = '0x4AAAAAAGxLGtq_GUrYFIXS';   // ← «Site key» из Cloudflare → Turnstile (он не секретный, его видно в коде любой страницы)
  var API = 'https://api.alievai.com';
  var T = {
    ru: { wait: 'Слишком много попыток входа. Подождите 10 минут и попробуйте снова.', bot: 'Не удалось подтвердить, что вы не робот. Обновите страницу и попробуйте ещё раз.' },
    ky: { wait: 'Кирүү аракети өтө көп. 10 мүнөт күтүп, кайра аракет кылыңыз.', bot: 'Робот эмес экениңиз тастыкталган жок. Баракты жаңылап, кайра аракет кылыңыз.' },
    en: { wait: 'Too many sign-in attempts. Please wait 10 minutes and try again.', bot: 'Could not confirm you are not a robot. Refresh the page and try again.' }
  };
  function msg(k) { var l = 'ru'; try { l = localStorage.getItem('lang') || 'ru'; } catch (e) {} return (T[l] || T.ru)[k]; }
  var loading = null;
  function load() {
    if (window.turnstile) return Promise.resolve();
    if (loading) return loading;
    loading = new Promise(function (res, rej) {
      var s = document.createElement('script');
      s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'; s.async = true;
      s.onload = res; s.onerror = function () { loading = null; rej(new Error('turnstile')); };
      document.head.appendChild(s);
    });
    return loading;
  }
  function token(action) {
    if (!SITEKEY) return Promise.resolve('');
    return load().then(function () {
      return new Promise(function (res) {
        var box = document.createElement('div');
        box.style.cssText = 'position:fixed;left:50%;bottom:16px;transform:translateX(-50%);z-index:2147483647';
        document.body.appendChild(box);
        var id = null, done = false;
        function fin(t) { if (done) return; done = true; try { if (id !== null) window.turnstile.remove(id); } catch (e) {} box.remove(); res(t || ''); }
        try {
          id = window.turnstile.render(box, { sitekey: SITEKEY, action: String(action || 'x').replace(/[^\w-]/g, '').slice(0, 32), appearance: 'interaction-only',
            callback: fin, 'error-callback': function (c) { fin('err:' + String(c || 'x').slice(0, 20)); return true; }, 'timeout-callback': function () { fin('err:timeout'); }, 'expired-callback': function () { fin('err:expired'); } });
        } catch (e) { fin('err:render'); }
        setTimeout(function () { fin('err:30s'); }, 30000);
      });
    }).catch(function () { return 'err:load'; });
  }
  function needed(user) { try { return !localStorage.getItem('aal_h_' + user.uid); } catch (e) { return true; } }
  // {ok:true} — пускаем; {ok:false, msg} — выйти из аккаунта и показать msg. Нет связи с сервером — пускаем (сервер всё равно проверит).
  // 19.12 (автор): тестовый ученик автопроверки (браузер-робот на GitHub) капчу не проходит — не дёргаем её, чтобы не было ложных тревог.
  // Пропуск НЕ по логину/почте: только вход по одноразовому токену сервера (sign_in_provider = custom), который сервер выдаёт
  // лишь автопроверке из main по OIDC-токену GitHub, и только для uid ktest-bot. Пароля у ktest нет — войти логином нельзя.
  function isSelftest(user) {
    if (!user || user.uid !== 'ktest-bot' || !user.getIdTokenResult) return Promise.resolve(false);
    return user.getIdTokenResult().then(function (r) { return !!(r && r.signInProvider === 'custom'); }).catch(function () { return false; });
  }
  function human(user, kind) {
    return isSelftest(user).then(function (t) { return t ? { ok: true, test: true } : human2(user, kind); });
  }
  function human2(user, kind) {
    return Promise.all([user.getIdToken(), token(kind || 'login')]).then(function (a) {
      return fetch(API + '/auth/human', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + a[0] }, body: JSON.stringify({ ts: a[1], kind: kind || 'login' }) });
    }).then(function (r) {
      if (r.ok) { try { localStorage.setItem('aal_h_' + user.uid, '1'); } catch (e) {} return { ok: true }; }
      if (r.status === 429) return { ok: false, wait: true, msg: msg('wait') };
      if (r.status === 403) return { ok: false, bot: true, msg: msg('bot') };
      return { ok: true, soft: true };
    }).catch(function () { return { ok: true, soft: true }; });
  }
  // 19.12: warm() — заранее загрузить скрипт капчи (кабинет зовёт, пока вводят логин и пароль)
  function warm() { if (SITEKEY) load().catch(function () {}); }
  window.AALGuard = { token: token, human: human, needed: needed, msg: msg, warm: warm, on: !!SITEKEY };
})();
