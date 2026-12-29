/* Кабинет: бесплатный урок 1 (решение автора 15.12).
   Тариф students.plan = 'free' (модулей 0): открыт только урок с флагом lessons.free (урок 1).
   Под уроком 1 — отрывок из урока 5 «Герой оживает в студии» (57 сек, /free/urok5-geroy.mp4) и «Продолжить курс» с тарифами.
   Досмотрел урок 1 → сервер ставит freeViewedAt; через 24 ч — плашка «Продолжим? Следующий шаг — твой герой» (и письмо, если включено).
   Покупка — то же окно MBank, что на главной (buy.js), но с токеном входа: админ поднимет тариф этому же аккаунту. */
(function () {
  var API = 'https://api.alievai.com';
  var DAY = 24 * 3600e3;
  var CLIP = '/free/urok5-geroy.mp4', POSTER = '/free/urok5-geroy.jpg';
  var CLIP_EN = '/free/urok5-hero-en.mp4?v=1912', POSTER_EN = '/free/urok5-hero-en.jpg?v=1912';   // EN-режим кабинета: английский отрывок урока 5 (26 сек)
  function isEn() { try { return localStorage.getItem('kabLang') === 'en'; } catch (e) { return false; } }
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function ms(v) { if (!v) return 0; if (typeof v.toMillis === 'function') return v.toMillis(); if (v.seconds) return v.seconds * 1000; var n = Date.parse(v); return isNaN(n) ? 0 : n; }
  function token() { var fb = window._fb; return fb && fb.auth && fb.auth.currentUser ? fb.auth.currentUser.getIdToken() : Promise.resolve(''); }
  function post(path, body) { return token().then(function (tk) { return fetch(API + path, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tk }, body: JSON.stringify(body || {}) }).then(function (r) { return r.json().catch(function () { return {}; }); }); }); }

  window.isFree = function (d) { return !!d && d.plan === 'free'; };

  // урок(и) с флагом free: правила Firestore пускают только с фильтрами free == true и hidden == false
  window.loadFreeLessons = function () {
    var fb = window._fb; if (!fb) return Promise.resolve([]);
    return fb.getDocs(fb.query(fb.collection(fb.db, 'lessons'), fb.where('free', '==', true), fb.where('hidden', '==', false))).then(function (snap) {
      var L = []; snap.forEach(function (d) { L.push(Object.assign({ id: d.id }, d.data())); });
      L = L.filter(function (l) { return !window.isIntro || !window.isIntro(l); }).sort(function (a, b) { return (a.module - b.module) || ((a.num || 0) - (b.num || 0)); });
      if (window.KabEN) window.KabEN.lessons(L);   // 19.12: English-название урока 1 для кабинета на English
      window._freeLessons = L; return L;
    }).catch(function (e) { console.warn('Бесплатный урок не загрузился:', e.code || e.message); window._freeLessons = window._freeLessons || []; return window._freeLessons; });
  };

  window.openFreeLesson = function () {
    if (window.needConsent && window.needConsent()) { window.openConsent('free'); return; }
    var go = function (L) {
      window.renderLessonList(1, L, 0);
      var st = document.getElementById('sidebarTitle'); if (st) st.textContent = '🆓 Бесплатный урок';
      if (!L.length) document.getElementById('lessonTitle').textContent = 'Урок скоро появится';
    };
    if (window._freeLessons && window._freeLessons.length) go(window._freeLessons); else window.loadFreeLessons().then(go);
  };

  var viewedSent = false;
  window.freeViewed = function () {
    var u = window._currentUser; if (!u || !window.isFree(u.data) || viewedSent || u.data.freeViewedAt) return;
    viewedSent = true;
    post('/free/viewed').then(function (j) { if (j && j.viewedAt && u.data) u.data.freeViewedAt = j.viewedAt; }).catch(function () { viewedSent = false; });
  };

  // ── под уроком 1: «Что дальше» — отрывок из урока 5 + «Продолжить курс» ──
  window.renderFreeNext = function (l) {
    var old = document.getElementById('freeNext'); if (old) old.remove();
    var u = window._currentUser;
    if (!l || !l.free || !u || !window.isFree(u.data)) return;
    var box = document.getElementById('lessonVideo'); if (!box) return;
    var el = document.createElement('div'); el.id = 'freeNext'; el.className = 'free-next';
    var en = isEn();
    el.innerHTML = '<div class="fn-kick">' + (en ? 'What’s next · Lesson 5' : 'Что дальше · урок 5') + '</div>'
      + '<div class="fn-title">' + (en ? 'Your hero comes to life in the studio' : 'Твой герой оживает в студии') + '</div>'
      + '<div class="fn-sub">' + (en ? 'A clip from Lesson 5: upload a picture of your hero, and a couple of minutes later it moves. This is waiting for you in the course.' : 'Отрывок из урока 5: загружаешь картинку героя — через пару минут он двигается. Это ждёт тебя в курсе.') + '</div>'
      + '<div class="fn-vbox"><video class="fn-video" src="' + (en ? CLIP_EN : CLIP) + '" poster="' + (en ? POSTER_EN : POSTER) + '" controls playsinline preload="metadata" controlslist="nodownload noplaybackrate" disablepictureinpicture></video></div>'
      + '<button class="fn-go" type="button" onclick="openTariffs()">' + (en ? 'Continue the course →' : 'Продолжить курс →') + '</button>'
      + '<div class="fn-note">' + (en ? 'Lesson 1 stays yours. After purchase, the other lessons open in this same account with the same login and password.' : 'Урок 1 остаётся у тебя. После покупки остальные уроки откроются в этом же кабинете — логин и пароль прежние.') + '</div>';
    box.insertAdjacentElement('afterend', el);
    var v = el.querySelector('video'); v.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    v.addEventListener('ended', function () { el.classList.add('fn-done'); });
  };
  // урок 1 закончился → показываем вставку и запускаем её
  window.onFreeLessonEnded = function () {
    var el = document.getElementById('freeNext'); if (!el) return;
    if (document.fullscreenElement || document.webkitFullscreenElement) { try { (document.exitFullscreen || document.webkitExitFullscreen).call(document); } catch (e) {} }
    var fake = document.querySelector('.lesson-video.fake-fs'); if (fake) { fake.classList.remove('fake-fs'); document.body.classList.remove('fs-lock'); }
    el.classList.add('fn-hl'); el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    var v = el.querySelector('video'); if (!v) return;
    setTimeout(function () { var p = v.play(); if (p && p.catch) p.catch(function () { v.muted = true; v.play().catch(function () {}); }); }, 700);
  };

  // ── через 24 ч после урока 1: «Продолжим? Следующий шаг — твой герой» ──
  window.renderFreeRemind = function () {
    var u = window._currentUser, d = u && u.data, old = document.getElementById('freeRemind');
    var at = d && ms(d.freeViewedAt), show = d && window.isFree(d) && at && Date.now() - at >= DAY && !d.freeRemindSeenAt && !hidden();
    if (!show) { if (old) old.remove(); return; }
    if (old) return;
    var grid = document.getElementById('modulesGrid'); if (!grid) return;
    var el = document.createElement('div'); el.id = 'freeRemind'; el.className = 'free-remind';
    var en = isEn();
    el.innerHTML = '<img src="' + (en ? POSTER_EN : POSTER) + '" alt="">'
      + '<div class="fr-txt"><div class="fr-t">' + (en ? 'Shall we continue? Next step: your hero' : 'Продолжим? Следующий шаг — твой герой') + '</div><div class="fr-s">' + (en ? 'In Lesson 5 it comes to life in the studio in a couple of minutes. The course opens in this same account.' : 'В уроке 5 он оживает в студии за пару минут. Курс откроется в этом же кабинете.') + '</div></div>'
      + '<div class="fr-btns"><button class="fn-go" type="button" onclick="openTariffs()">' + (en ? 'Continue the course →' : 'Продолжить курс →') + '</button><button class="fr-x" type="button" aria-label="' + (en ? 'Hide' : 'Скрыть') + '">' + (en ? 'Later' : 'Позже') + '</button></div>';
    grid.parentNode.insertBefore(el, grid);
    el.querySelector('.fr-x').onclick = function () { el.remove(); try { localStorage.setItem('_frHide_' + u.uid, String(Date.now())); } catch (e) {} post('/free/remind-seen').catch(function () {}); d.freeRemindSeenAt = new Date(); };
    function hidden() { try { return !!localStorage.getItem('_frHide_' + u.uid); } catch (e) { return false; } }
  };

  // ── тарифы в кабинете → то же окно покупки MBank, что на главной ──
  var NAMES = { basic: 'Старт', mentor: 'Полный курс с разбором', group: 'С наставником' }, IDS = ['basic', 'mentor', 'group'];
  function loadScript(src) { return new Promise(function (res, rej) { if (document.querySelector('script[src="' + src + '"]')) return res(); var s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = rej; document.head.appendChild(s); }); }
  function ensureBuy() {
    if (window.AALBuy) return Promise.resolve();
    return Promise.all([loadScript('/js/receipt.js?v=3').catch(function () {}), loadScript('/js/currency.js?v=5').catch(function () {}), loadScript('/buy.js?v=sales15')]).then(function () { if (!window.AALBuy) throw new Error('buy'); });
  }
  function loadPlans() {
    if (window.__plans) return Promise.resolve(window.__plans);
    var fb = window._fb;
    return fb.getDocs(fb.collection(fb.db, 'plans')).then(function (snap) { var P = {}; snap.forEach(function (d) { P[d.id] = d.data(); }); window.__plans = P; return P; });
  }
  function money(n) { return Number(n || 0).toLocaleString('ru-RU').replace(/\s/g, ' '); }
  function close() { var b = document.getElementById('tarBox'); if (b) b.remove(); }
  window.openTariffs = function () {
    close();
    var b = document.createElement('div'); b.id = 'tarBox';
    // 28.12 (автор): английский курс продаётся — цены в долларах (1 $ = 88 сом, как на главной), покупка через WhatsApp; почта в сообщении — чтобы открыть курс в этом же кабинете
    if (isEn()) {
      var EN = { basic: ['Start', ['Module 1: 8 lessons', 'Your first 15–30 sec cartoon', '1,000 studio credits']], mentor: ['Full course with reviews', ['All 14 lessons', 'A 1–2 minute film', 'Homework reviews in the club', '1,000 studio credits']], group: ['With a mentor', ['Everything in Full course with reviews', 'Zoom meetings in a group of up to 3', 'Personal project review', '3,000 studio credits']] };
      b.innerHTML = '<div class="tb"><button class="tb-x" aria-label="Close" type="button">×</button><div class="fn-kick">Continue the course</div><h3>Choose a plan</h3>'
        + '<div class="tb-sub">One-time payment. Message us on WhatsApp and we will tell you how to pay from your country. The course opens in this same account, with the same login and password.</div><div class="tb-list" id="tbList"><div class="tb-load">Loading the plans…</div></div>'
        + '<a class="tb-site" href="/?lang=en#plans" target="_blank" rel="noopener">More about the plans on the site ↗</a></div>';
      document.body.appendChild(b);
      b.addEventListener('click', function (e) { if (e.target === b || e.target.classList.contains('tb-x')) close(); });
      var fail = '<div class="tb-load">The plans did not load. <a href="/?lang=en#plans">Open them on the site</a></div>', mail = (window._currentUser && window._currentUser.email) || '';
      loadPlans().then(function (P) {
        var list = document.getElementById('tbList'); if (!list) return;
        list.innerHTML = IDS.filter(function (id) { return P[id] && P[id].price > 0; }).map(function (id) {
          var p = P[id], name = EN[id][0], usd = '$' + Math.round(p.price / 88), closed = id === 'group' && p.seatsLeft === 0;
          var msg = (closed ? 'Hello! Please add me to the waiting list for the “' + name + '” plan.' : 'Hello! I would like to buy the “' + name + '” plan (' + usd + ') of the ALIEV AI LAB course. How can I pay?') + (mail ? ' My account: ' + mail : '');
          return '<div class="tb-card' + (p.featured ? ' feat' : '') + '" data-plan="' + id + '"><div class="tb-top"><div class="tb-name">' + name + '</div><div class="tb-price">' + usd + '</div></div><ul>' + EN[id][1].map(function (f) { return '<li>' + f + '</li>'; }).join('') + '</ul>'
            + '<a class="tb-buy' + (closed ? ' wait' : '') + '" target="_blank" rel="noopener" href="https://wa.me/971589300286?text=' + encodeURIComponent(msg) + '">' + (closed ? 'Enrollment closed · waiting list' : 'Buy on WhatsApp') + '</a></div>';
        }).join('') || fail;
      }).catch(function () { var list = document.getElementById('tbList'); if (list) list.innerHTML = fail; });
      return;
    }
    b.innerHTML = '<div class="tb"><button class="tb-x" aria-label="Закрыть" type="button">×</button><div class="fn-kick">Продолжить курс</div><h3>Выберите тариф</h3>'
      + '<div class="tb-sub">Разовая оплата через MBank. Курс откроется в этом же кабинете — логин и пароль прежние.</div><div class="tb-list" id="tbList"><div class="tb-load">Загружаем тарифы…</div></div>'
      + '<a class="tb-site" href="/#plans" target="_blank" rel="noopener">Подробнее о тарифах на сайте ↗</a></div>';
    document.body.appendChild(b);
    b.addEventListener('click', function (e) { if (e.target === b || e.target.classList.contains('tb-x')) close(); });
    loadPlans().then(function (P) {
      var list = document.getElementById('tbList'); if (!list) return;
      list.innerHTML = IDS.filter(function (id) { return P[id] && P[id].price > 0; }).map(function (id) {
        var p = P[id], name = NAMES[id],   /* 29.12: названия как на сайте; в базе ещё старые («Базовый», «Мини-группа») */
           feats = ((p.features && p.features.ru) || []).filter(function (f) { return !/шпаргалк/i.test(f); }).slice(0, 4);
        var closed = id === 'group' && p.seatsLeft === 0;
        return '<div class="tb-card' + (p.featured ? ' feat' : '') + '" data-plan="' + id + '"><div class="tb-top"><div class="tb-name">' + esc(name) + '</div><div class="tb-price">' + money(p.price) + ' <span>сом</span></div></div>'
          + (p.desc && p.desc.ru ? '<div class="tb-desc">' + esc(p.desc.ru) + '</div>' : '')
          + (feats.length ? '<ul>' + feats.map(function (f) { return '<li>' + esc(f) + '</li>'; }).join('') + '</ul>' : '')
          + (closed ? '<a class="tb-buy wait" target="_blank" rel="noopener" href="https://wa.me/971589300286?text=' + encodeURIComponent('Лист ожидания: тариф ' + name) + '">Набор закрыт · лист ожидания</a>'
            : '<button class="tb-buy" type="button" data-buy="' + id + '">Купить · ' + money(p.price) + ' сом</button>') + '</div>';
      }).join('') || '<div class="tb-load">Тарифы не загрузились. <a href="/#plans">Открыть на сайте</a></div>';
      list.querySelectorAll('[data-buy]').forEach(function (btn) {
        btn.onclick = function () {
          var id = btn.getAttribute('data-buy'); btn.disabled = true; btn.textContent = 'Открываем оплату…';
          ensureBuy().then(function () {
            var d = (window._currentUser && window._currentUser.data) || {};
            window.AALBuyAuth = token; window.AALBuyPrefill = { name: d.name || '', phone: d.phone || '' };
            close(); window.AALBuy.start(id);
          }).catch(function () { btn.disabled = false; btn.textContent = 'Не получилось — попробуйте ещё раз'; });
        };
      });
    }).catch(function () { var list = document.getElementById('tbList'); if (list) list.innerHTML = '<div class="tb-load">Тарифы не загрузились. <a href="/#plans">Открыть на сайте</a></div>'; });
  };

  var css = ''
    + '.free-next{margin:1.2rem 0 1.4rem;border:1px solid rgba(78,205,196,.28);background:linear-gradient(180deg,rgba(78,205,196,.08),rgba(78,205,196,.02));border-radius:16px;padding:18px 18px 16px;transition:box-shadow .6s,border-color .6s}'
    + '.free-next.fn-hl{border-color:#4ecdc4;box-shadow:0 0 0 3px rgba(78,205,196,.18),0 18px 50px rgba(0,0,0,.45)}'
    + '.fn-kick{font-size:11px;letter-spacing:.16em;text-transform:uppercase;color:#4ecdc4;margin-bottom:6px}'
    + '.fn-title{font-size:20px;font-weight:600;color:#f2fbfb;margin-bottom:6px}.fn-sub{font-size:14px;color:#8fb1bd;line-height:1.5;margin-bottom:12px}'
    + '.fn-vbox{position:relative;border-radius:12px;overflow:hidden;background:#000;aspect-ratio:16/9}.fn-video{position:absolute;inset:0;width:100%;height:100%;display:block;background:#000}'
    + '.fn-go{font-family:inherit;cursor:pointer;border-radius:999px;border:0;background:#f5f5f7;color:#000;font-weight:600;font-size:15px;padding:12px 22px;margin-top:14px}.fn-go:hover{background:#fff}'
    + '.fn-note{font-size:12px;color:#5a7a88;margin-top:10px}'
    + '.pm-free .pm-kicker{color:#4ecdc4}'
    + '.free-remind{display:flex;gap:14px;align-items:center;margin:0 0 1.4rem;padding:14px;border:1px solid rgba(78,205,196,.35);border-radius:16px;background:rgba(78,205,196,.07)}'
    + '.free-remind img{width:120px;aspect-ratio:16/9;object-fit:cover;border-radius:10px;flex:none}.fr-txt{flex:1;min-width:0}.fr-t{font-size:17px;font-weight:600;color:#f2fbfb}.fr-s{font-size:13px;color:#8fb1bd;margin-top:4px;line-height:1.45}'
    + '.fr-btns{display:flex;flex-direction:column;gap:6px;align-items:stretch}.fr-btns .fn-go{margin:0;white-space:nowrap}.fr-x{font-family:inherit;background:none;border:0;color:#5a7a88;font-size:13px;cursor:pointer}'
    + '@media(max-width:640px){.free-remind{flex-wrap:wrap}.free-remind img{width:100%}.fr-btns{width:100%}}'
    + '#tarBox{position:fixed;inset:0;z-index:9998;background:rgba(0,0,0,.72);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);display:flex;align-items:center;justify-content:center;padding:14px}'
    + '#tarBox .tb{position:relative;background:#0d1417;border:1px solid #1f3a44;border-radius:20px;width:100%;max-width:560px;max-height:92vh;overflow:auto;padding:24px 20px 18px;color:#e9fffd}'
    + '#tarBox h3{font-size:22px;margin:0 0 6px}.tb-sub{font-size:13px;color:#8fb1bd;margin-bottom:14px;line-height:1.45}.tb-x{position:absolute;top:6px;right:6px;width:44px;height:44px;display:flex;align-items:center;justify-content:center;border-radius:50%;background:none;border:0;color:#8fb1bd;font-size:26px;cursor:pointer}'
    + '.tb-card{border:1px solid #1f3a44;border-radius:14px;padding:14px;margin-bottom:10px;background:rgba(255,255,255,.02)}.tb-card.feat{border-color:#4ecdc4}'
    + '.tb-top{display:flex;justify-content:space-between;gap:10px;align-items:baseline}.tb-name{font-weight:600;font-size:16px}.tb-price{font-weight:600;font-size:17px;white-space:nowrap}.tb-price s{color:#5a7a88;font-weight:400;font-size:13px}.tb-price span{font-size:12px;color:#8fb1bd}'
    + '.tb-desc{font-size:13px;color:#8fb1bd;margin-top:6px}.tb-card ul{margin:8px 0 0 18px;font-size:13px;color:#c9e3e8;line-height:1.5}'
    + '.tb-buy{display:block;box-sizing:border-box;width:100%;text-align:center;font-family:inherit;cursor:pointer;border-radius:999px;border:0;background:#f5f5f7;color:#000;font-weight:600;font-size:15px;padding:11px;margin-top:12px;text-decoration:none}.tb-buy.wait{background:#25d366;color:#04210f}'
    + '.tb-load{color:#8fb1bd;font-size:14px;padding:10px 0}.tb-load a,.tb-site{color:#4ecdc4}.tb-site{display:block;text-align:center;font-size:13px;margin-top:8px;text-decoration:none}';
  var st = document.createElement('style'); st.textContent = css; (document.head || document.documentElement).appendChild(st);
})();
