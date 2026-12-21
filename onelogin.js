/* Один активный вход — общий для кабинета (student.html) и студии (studio/).
   Решение автора 14.12: вместо привязки к браузеру — одна активная сессия. Новый вход с другого браузера/устройства
   сразу завершает старый. Устройство считается по системе, экрану и часовому поясу (не по браузеру и не по адресу сайта):
   Safari/Chrome/приватный режим на одном телефоне — одно устройство, переезд на свой домен ничего не меняет.
   15.12 (решение автора): не больше 2 устройств (телефон + ноутбук). С 3-го войти нельзя — окно «выйдите на одном из них в кабинете
   или напишите в WhatsApp», автору — Telegram. Место освобождает ученик в кабинете («Мои устройства») или админ («Сбросить устройства»).
   18.12 «Безлимит устройств» (тарифы «С наставником», «Полный курс с разбором» — сами; «Старт» — за 990 сом): до 3 устройств,
   все входы живут одновременно (students.sessions). Число мест приходит с сервера (max), тексты подставляют его.
   20.12 (автор): «Безлимит» = без лимита при входе, как у DDF (сервер хранит до 20 последних устройств, старое вытесняется). */
(function () {
  const API = 'https://api.alievai.com';
  const WA = 'https://wa.me/971589300286';
  const SID = '_asid', DK = '_adk';
  const T = {
    ru: { kicked: 'Вы вошли на другом устройстве. Здесь вход завершён.',
      warn: 'Это ваше <b>{n}-е устройство из {n}</b>. С {n1}-го войти не получится — сначала выйдите на одном из этих в кабинете → «Мои устройства».',
      warnT: 'Новое устройство', limitT: 'У вас уже {n} устройства',
      limit: 'Выйдите на одном из них в кабинете (раздел «Мои устройства») или напишите нам в WhatsApp.',
      out: 'Вы вышли на этом устройстве. Место освобождено.',
      phone: 'Телефон', tablet: 'Планшет', pc: 'Компьютер', blockT: 'Аккаунт временно заблокирован', blockS: 'Напишите администратору.',
      reason: 'Причина: ', wa: 'Написать в WhatsApp', ok: 'Понятно', login: 'Войти снова' },
    ky: { kicked: 'Сиз башка түзмөктөн кирдиңиз. Бул жерде кирүү аяктады.',
      warn: 'Бул сиздин <b>{n} түзмөктүн {n}-си</b>. {n1}-түзмөктөн кире албайсыз — адегенде кабинеттеги «Менин түзмөктөрүм» бөлүмүндө булардын биринен чыгыңыз.',
      warnT: 'Жаңы түзмөк', limitT: 'Сизде {n} түзмөк бар',
      limit: 'Кабинетте («Менин түзмөктөрүм») алардын биринен чыгыңыз же бизге WhatsApp аркылуу жазыңыз.',
      out: 'Бул түзмөктөн чыктыңыз. Орун бошотулду.',
      phone: 'Телефон', tablet: 'Планшет', pc: 'Компьютер', blockT: 'Аккаунт убактылуу бөгөттөлдү', blockS: 'Администраторго жазыңыз.',
      reason: 'Себеби: ', wa: 'WhatsApp аркылуу жазуу', ok: 'Түшүндүм', login: 'Кайра кирүү' },
    en: { kicked: 'You signed in on another device. This session has ended.',
      warn: 'This is your <b>device {n} of {n}</b>. Device {n1} will not be able to sign in — first sign out on one of these in your account → “My devices”.',
      warnT: 'New device', limitT: 'You already have {n} devices',
      limit: 'Sign out on one of them in your account (“My devices”) or message us on WhatsApp.',
      out: 'You signed out on this device. The slot is free.',
      phone: 'Phone', tablet: 'Tablet', pc: 'Computer', blockT: 'Account temporarily blocked', blockS: 'Please contact the administrator.',
      reason: 'Reason: ', wa: 'Message on WhatsApp', ok: 'Got it', login: 'Sign in again' },
  };
  const ls = { get: (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} }, del: (k) => { try { localStorage.removeItem(k); } catch (e) {} } };
  function lang() {
    const q = new URLSearchParams(location.search).get('lang'); const s = q || ls.get('lang') || (/^ky/.test(navigator.language || '') ? 'ky' : 'ru');   // по умолчанию RU, как кабинет
    return /^ky/.test(s) ? 'ky' : /^en/.test(s) ? 'en' : 'ru';
  }
  let L = lang();
  let MAX = 2;   // мест у ученика: 2, с «Безлимитом устройств» — 3 (приходит с сервера в ответе входа)
  const t = (k) => String((T[L] || T.ru)[k] || '').replace(/\{n1\}/g, MAX + 1).replace(/\{n\}/g, MAX);
  // вход sid ещё жив? (как на сервере: обычный режим — последний вход; с опцией — любой из students.sessions)
  const PLUS_PLANS = [];   // 21.12 автор: лимит 2 устройства на всех тарифах, авто-безлимита нет
  // 19.12 (автор): у DDF лимита устройств нет — входы не выбивают друг друга (как на сервере devNoLimit)
  const noLim = (d) => !!d && d.plan === 'ddf';
  const plusOn = (d) => !!d && (noLim(d) || (!d.devPlusOff && (d.devPlus === true || PLUS_PLANS.includes(d.plan))));
  const maxOf = (d) => (noLim(d) || plusOn(d) ? 20 : 2);
  function alive(d, s) { s = s || sid(); if (!s) return false; if (noLim(d)) return true; if (d.sessionId === s) return true; return plusOn(d) && !!d.sessions && Object.values(d.sessions).includes(s); }

  function info() {
    const ua = navigator.userAgent;
    const ipadDesk = /Macintosh/.test(ua) && navigator.maxTouchPoints > 1;
    const os = /iPhone/.test(ua) ? 'iPhone' : (/iPad/.test(ua) || ipadDesk) ? 'iPad' : /Android/.test(ua) ? 'Android' : /Mac OS X/.test(ua) ? 'Mac' : /Windows/.test(ua) ? 'Windows' : /CrOS/.test(ua) ? 'ChromeOS' : /Linux/.test(ua) ? 'Linux' : 'Other';
    const br = /Edg/.test(ua) ? 'Edge' : /YaBrowser/.test(ua) ? 'Yandex' : /OPR\//.test(ua) ? 'Opera' : /SamsungBrowser/.test(ua) ? 'Samsung' : /Firefox|FxiOS/.test(ua) ? 'Firefox' : /Chrome|CriOS/.test(ua) ? 'Chrome' : /Safari/.test(ua) ? 'Safari' : 'Browser';
    const t = /iPhone/.test(ua) || (/Android/.test(ua) && /Mobile/.test(ua)) ? 'phone' : (os === 'iPad' || /Android/.test(ua)) ? 'tablet' : 'pc';
    return { os, br, t };
  }
  function hash(s) { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(36); }
  // ключ устройства: без браузера и без адреса сайта; запоминаем, чтобы масштаб страницы на ПК не менял его
  function deviceKey() {
    let k = ls.get(DK); if (k) return k;
    const { os } = info(); let tz = ''; try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) {}
    const a = Math.round(Math.min(screen.width, screen.height)), b = Math.round(Math.max(screen.width, screen.height));
    k = 'd' + hash([os, a, b, tz].join('|')); ls.set(DK, k); return k;
  }
  const sid = () => ls.get(SID) || '';
  const newSid = () => { const s = 's' + Math.random().toString(36).slice(2) + Date.now().toString(36); ls.set(SID, s); return s; };

  async function call(path, token, body) {
    const ctl = new AbortController(); const to = setTimeout(() => ctl.abort(), 8000);
    try {
      const r = await fetch(API + path, { method: body ? 'POST' : 'GET', signal: ctl.signal,
        headers: { Authorization: 'Bearer ' + token, ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined });
      if (!r.ok) return { offline: true, status: r.status };
      return await r.json();
    } catch (e) { return { offline: true }; } finally { clearTimeout(to); }
  }
  // новый вход: новая сессия (старые выбиваются), учёт устройства. {ok,warn} | {blocked,auto,reason} | {offline} (сервер недоступен)
  async function login(user) {
    const s = newSid(); const i = info();
    const r = await call('/auth/login', await user.getIdToken(), { sid: s, k: deviceKey(), os: i.os, br: i.br, t: i.t });
    r.sid = s; if (r.max) MAX = r.max; return r;
  }
  // «Выйти на этом устройстве» (кабинет): освобождает место. {ok,self,devices} | {offline,status}
  async function release(user, k) { return call('/auth/release', await user.getIdToken(), { sid: sid(), k }); }
  const ICON = { phone: '📱', tablet: '📱', pc: '💻' };
  const devName = (d) => [d.os, d.br].filter(Boolean).join(' · ');
  async function check(user) { return call('/auth/check?sid=' + encodeURIComponent(sid()), await user.getIdToken()); }

  /* ── экраны поверх страницы ── */
  const CSS = '#olBox{position:fixed;inset:0;z-index:100000;background:rgba(5,7,10,.86);display:flex;align-items:center;justify-content:center;padding:20px;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Inter,Roboto,sans-serif;-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px)}'
    + '#olBox .ol-c{background:#12151b;border:1px solid #262b35;border-radius:18px;max-width:400px;width:100%;padding:28px 24px 22px;text-align:center;color:#e8ebf0;box-shadow:0 20px 60px rgba(0,0,0,.5)}'
    + '#olBox .ol-i{font-size:40px;line-height:1;margin-bottom:12px}#olBox h3{margin:0 0 10px;font-size:20px;font-weight:700}'
    + '#olBox p{margin:0 0 18px;font-size:15px;line-height:1.5;color:#aab2bf}#olBox p b{color:#e8ebf0}'
    + '#olBox .ol-b{display:block;width:100%;box-sizing:border-box;border:0;border-radius:12px;padding:14px;font-size:16px;font-weight:600;cursor:pointer;text-decoration:none;margin-top:8px}'
    + '#olBox .ol-wa{background:#25d366;color:#04210f}#olBox .ol-ok{background:#2dd4bf;color:#042a26}#olBox .ol-2{background:transparent;color:#aab2bf;border:1px solid #2c323d}'
    + '#olBox .ol-d{text-align:left;background:#0c0f14;border:1px solid #262b35;border-radius:12px;padding:10px 14px;margin:0 0 14px;font-size:14px;line-height:1.9;color:#aab2bf}#olBox .ol-d b{color:#e8ebf0;font-weight:600}'
    + '#olBox .ol-l{margin-top:16px;display:flex;gap:6px;justify-content:center}#olBox .ol-l button{background:none;border:1px solid #2c323d;color:#8b93a1;border-radius:8px;padding:4px 10px;font-size:12px;cursor:pointer}#olBox .ol-l button.on{color:#e8ebf0;border-color:#4b5563}';
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  let last = null;
  function show(kind, opt = {}) {
    last = [kind, opt]; if (opt.max) MAX = opt.max;
    if (!document.getElementById('olCss')) { const st = document.createElement('style'); st.id = 'olCss'; st.textContent = CSS; document.head.appendChild(st); }
    let box = document.getElementById('olBox'); if (!box) { box = document.createElement('div'); box.id = 'olBox'; document.body.appendChild(box); }
    box.setAttribute('role', 'dialog'); box.dataset.kind = kind;
    let h = '';
    if (kind === 'warn') h = `<div class="ol-i">🔐</div><h3>${t('warnT')}</h3><p>${t('warn')}</p><button class="ol-b ol-ok" data-a="close">${t('ok')}</button>`;
    else if (kind === 'limit') h = `<div class="ol-i">📵</div><h3>${t('limitT')}</h3>`
      + (opt.devices && opt.devices.length ? `<div class="ol-d">${opt.devices.map((d) => `<div>${ICON[d.t] || '💻'} <b>${esc(t(d.t) || '')}</b> · ${esc(devName(d))}</div>`).join('')}</div>` : '')
      + `<p>${t('limit')}</p><a class="ol-b ol-wa" href="${WA}?text=${encodeURIComponent('Здравствуйте! Не могу войти в кабинет: пишет «У вас уже ' + MAX + ' устройства».')}" target="_blank" rel="noopener">${t('wa')}</a><button class="ol-b ol-2" data-a="close">${t('ok')}</button>`;
    else if (kind === 'out') h = `<div class="ol-i">✅</div><h3>${t('out')}</h3><p></p><button class="ol-b ol-ok" data-a="again">${t('login')}</button>`;
    else if (kind === 'kicked') h = `<div class="ol-i">📱</div><h3>${t('kicked')}</h3><p></p><button class="ol-b ol-ok" data-a="again">${t('login')}</button>`;
    else h = `<div class="ol-i">🔒</div><h3>${t('blockT')}</h3><p>${opt.reason ? t('reason') + '<b>' + esc(opt.reason) + '</b><br>' : ''}${t('blockS')}</p>`
      + `<a class="ol-b ol-wa" href="${WA}" target="_blank" rel="noopener">${t('wa')}</a><button class="ol-b ol-2" data-a="again">${t('login')}</button>`;
    h += `<div class="ol-l">${['ky', 'ru', 'en'].map((x) => `<button data-l="${x}" class="${x === L ? 'on' : ''}">${x === 'ky' ? 'KY' : x.toUpperCase()}</button>`).join('')}</div>`;
    box.innerHTML = `<div class="ol-c">${h}</div>`;
    box.onclick = (e) => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.l) { L = b.dataset.l; ls.set('lang', L); show(...last); return; }
      if (b.dataset.a === 'close') { hide(); if (opt.onClose) opt.onClose(); }
      if (b.dataset.a === 'again') { hide(); if (opt.onAgain) opt.onAgain(); }
    };
  }
  function hide() { const b = document.getElementById('olBox'); if (b) b.remove(); }

  // 18.12: «Выйти» стирает всё, что сайт сохранил об ученике на этом устройстве: вход Firebase (localStorage, sessionStorage, IndexedDB —
  // студия и кабинет держат его в разных местах), сессию, баланс студии, резюме, имя для «Работ учеников», позиции уроков, заказ курса
  // (в нём ключ, по которому видны логин и пароль), почту DDF. Остаются только настройки устройства: язык, ключ устройства _adk, Домовой.
  const WIPE_KEYS = [SID, 'st_bal', 'studio_cv_v2', 'showName', 'aal_order', 'ddfEmail', 'ddfName'];
  const WIPE_PRE = ['kabPos:', '_pwAsked_', '_frHide_', 'aal_h_'];
  function wipe(app) {
    const tail = ':' + (app || '[DEFAULT]');
    const mine = (k) => k.startsWith('firebase:') && k.endsWith(tail);
    for (const st of [localStorage, sessionStorage]) {
      try { Object.keys(st).filter((k) => mine(k) || WIPE_KEYS.includes(k) || WIPE_PRE.some((p) => k.startsWith(p))).forEach((k) => st.removeItem(k)); } catch (e) {}
    }
    try { sessionStorage.removeItem('mb_idea'); } catch (e) {}
    // IndexedDB: убираем только записи этого входа (не всю базу — вход админа в /dubai хранится там же под другим именем)
    return new Promise((res) => {
      const done = () => res(); setTimeout(done, 1500);
      try {
        const rq = indexedDB.open('firebaseLocalStorageDb'); rq.onerror = done;
        rq.onupgradeneeded = () => { try { rq.transaction.abort(); } catch (e) {} done(); };   // базы нет — не создаём
        rq.onsuccess = () => { const db = rq.result; try {
          const tx = db.transaction('firebaseLocalStorage', 'readwrite'), os = tx.objectStore('firebaseLocalStorage'), g = os.getAllKeys();
          g.onsuccess = () => { (g.result || []).filter((k) => typeof k === 'string' && mine(k)).forEach((k) => os.delete(k)); };
          tx.oncomplete = tx.onerror = tx.onabort = () => { try { db.close(); } catch (e) {} done(); };
        } catch (e) { try { db.close(); } catch (x) {} done(); } };
      } catch (e) { done(); }
    });
  }

  window.OneLogin = { wipe, alive, plusOn, maxOf, setMax: (n) => { MAX = n; }, login, check, release, ICON, devName, sid, newSid, clearSid: () => ls.del(SID), deviceKey, info, t, show, hide, lang: () => L, API, WA };
})();
