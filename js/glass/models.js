/* 22.12 «Модели» студии: тёмная кино-галерея по ТЗ и макету автора (прототип, ждёт «ок»).
   ModelGallery.mount(el, items, lang, { onCreate, onSoon }). Модели, цены и характеристики приходят готовыми из studio/index.html (CATALOG и price()),
   здесь только вид: сам файл ничего не считает. items: { id, name, type, cap, desc, eta, kinds, res: [..], top, dur: [мин, макс], sound, lips, ratios, price, prices: { len: [..], rows: [[разрешение, [цены]]] }, brand, badge, video, poster, wide }.
   Пружина, свайпы, стрелки и точки — общие с «Моими роликами» (films.js подключается раньше). Играет только центральный ролик, без звука. */
(function () {
  if (window.ModelGallery || !window.Films) return;
  var T = {
    ru: { eye: 'AI video models', h: 'Модели', sub: 'AI-модели для фильмов, рекламы и мультфильмов', reg: 'Модели студии', prev: 'Предыдущая модель', next: 'Следующая модель', close: 'Закрыть', all: 'Все модели', go: 'Попробовать', make: 'Создать видео', more: 'Подробнее',
      f: { cinema: 'Кино', cartoon: 'Мультфильмы', save: 'Экономные', k4: 'До 4K', long: 'До 30 секунд' },
      video: 'Видео', upto: 'До {x}', only: '{x}', sec: 'сек', dur: 'От {a} до {b} сек', sound: 'Со звуком', mute: 'Без звука', lips: 'Речь и движение губ', ready: 'Готово за {x}', from: 'от {p} ₽', per: 'за {n} сек', l_res: 'Разрешение', l_dur: 'Длительность', l_price: 'Стоимость', l_eta: 'Ожидание', l_snd: 'Звук', l_ar: 'Формат кадра', yes: 'Есть', no: 'Нет', tbl: 'Стоимость ролика, ₽', tnote: 'Для вертикального кадра 9:16. Точную сумму студия покажет перед созданием.' },
    ky: { eye: 'AI video models', h: 'Моделдер', sub: 'Тасма, жарнама жана мультфильм үчүн AI-моделдер', reg: 'Студиянын моделдери', prev: 'Мурунку модель', next: 'Кийинки модель', close: 'Жабуу', all: 'Бардык моделдер', go: 'Сынап көрүү', make: 'Видео жасоо', more: 'Толугураак',
      f: { cinema: 'Кино', cartoon: 'Мультфильмдер', save: 'Үнөмдүү', k4: '4K чейин', long: '30 секундга чейин' },
      video: 'Видео', upto: '{x} чейин', only: '{x}', sec: 'сек', dur: '{a}–{b} сек', sound: 'Үнү менен', mute: 'Үнсүз', lips: 'Сүйлөө, эрин кыймылы', ready: '{x} даяр', from: '{p} сомдон', per: '/ {n} сек', l_res: 'Сапаты', l_dur: 'Узундугу', l_price: 'Баасы', l_eta: 'Күтүү', l_snd: 'Үн', l_ar: 'Кадр форматы', yes: 'Бар', no: 'Жок', tbl: 'Роликтин баасы, сом', tnote: '9:16 тик кадр үчүн. Так сумманы студия жасоонун алдында көрсөтөт.' },
    en: { eye: 'AI video models', h: 'Models', sub: 'AI models for films, ads and cartoons', reg: 'Studio models', prev: 'Previous model', next: 'Next model', close: 'Close', all: 'All models', go: 'Try it', make: 'Create a video', more: 'Details',
      f: { cinema: 'Cinema', cartoon: 'Cartoons', save: 'Low cost', k4: 'Up to 4K', long: 'Up to 30 seconds' },
      video: 'Video', upto: 'Up to {x}', only: '{x}', sec: 'sec', dur: '{a} to {b} sec', sound: 'With sound', mute: 'No sound', lips: 'Speech and lip movement', ready: 'Ready in {x}', from: 'from {p} credits', per: '/ {n} sec', l_res: 'Resolution', l_dur: 'Length', l_price: 'Price', l_eta: 'Waiting time', l_snd: 'Sound', l_ar: 'Frame', yes: 'Yes', no: 'No', tbl: 'Video price, credits', tnote: 'For a vertical 9:16 frame. The studio shows the exact price before you create.' }
  };
  var svg = function (d) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>'; };
  var IC = {
    cinema: svg('<rect x="3" y="9" width="18" height="11" rx="2"/><path d="M3 9l.8-4H20.500L20 9M9 5 7.500 9M15 5l-1.500 4"/>'), cartoon: svg('<circle cx="12" cy="12" r="9"/><path d="M8 14a4.500 4.500 0 0 0 8 0M9 9.500h.01M15 9.500h.01"/>'),
    save: svg('<ellipse cx="12" cy="6.500" rx="7" ry="3"/><path d="M5 6.500v5.500c0 1.700 3.100 3 7 3s7-1.300 7-3V6.500M5 12v5.500c0 1.700 3.100 3 7 3s7-1.300 7-3V12"/>'), k4: svg('<rect x="3" y="5" width="18" height="14" rx="2.500"/><path d="M7.500 9v3.500h3M10.500 9v6M14 9v6M17.500 9 14 12.500l3.500 2.500"/>'),
    long: svg('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.500 2"/>'), ok: svg('<path d="m5 12.500 4.500 4.500L19 7.500"/>'), go: svg('<path d="M4 12h15M13 6l6 6-6 6"/>')
  };
  // знаки производителей моделей (набор LobeHub Icons, лицензия MIT): ByteDance — Seedance, Meta — Muse, Kling
  var BR = {
    bytedance: '<path d="M14.944 18.587l-1.704-.445V10.01l1.824-.462c1-.254 1.84-.461 1.88-.453.032 0 .056 2.235.056 4.972v4.973l-.176-.008c-.104 0-.952-.207-1.88-.446zM7 16.542c0-2.736.024-4.98.064-4.98.032-.008.872.2 1.88.454l1.816.461-.016 4.05-.024 4.049-1.632.422c-.896.23-1.736.445-1.856.469L7 21.523v-4.98zM19.24 12.477c0-9.03.008-9.515.144-9.475.072.024.784.207 1.576.406.792.207 1.576.405 1.744.445l.296.08-.016 8.56-.024 8.568-1.624.414c-.888.23-1.728.437-1.856.47l-.24.055v-9.523zM1 12.509c0-4.678.024-8.505.064-8.505.032 0 .872.207 1.872.454l1.824.461v7.582c0 4.16-.016 7.574-.032 7.574-.024 0-.872.215-1.88.47L1 21.013v-8.505z"/>',
    kling: '<path d="M5.493 21.234c-1.112-1.451-1.109-4.263-.081-7.459l-4.557-2.63a1.683 1.683 0 01-.85-1.304 1.505 1.505 0 01.08-.622 13.18 13.18 0 011.037-2.255c3.476-6.02 10.916-8.23 16.619-4.938.46.266.82.67 1.081 1.184.785 1.545.685 4.096-.234 6.954l4.557 2.631c.339.196.596.492.736.832a1.53 1.53 0 01.034 1.093 13.146 13.146 0 01-1.037 2.255c-3.476 6.02-10.916 8.23-16.619 4.938a2.6 2.6 0 01-.766-.68zm11.096-6.615c-2.073 3.591-5.808 5.316-8.343 3.852-1.267-.731-1.994-2.122-2.145-3.778-.095-1.035.036-2.173.4-3.32.217-.684.517-1.37.902-2.039l.008-.014c2.073-3.59 5.808-5.315 8.343-3.852.633.366 1.13.895 1.49 1.54.986 1.772.922 4.415-.285 6.914-.111.23-.232.457-.362.683l-.008.014z"/>', meta: '<path d="M6.897 4c1.915 0 3.516.932 5.43 3.376l.282-.373c.19-.246.383-.484.58-.71l.313-.35C14.588 4.788 15.792 4 17.225 4c1.273 0 2.469.557 3.491 1.516l.218.213c1.73 1.765 2.917 4.71 3.053 8.026l.011.392.002.25c0 1.501-.28 2.759-.818 3.7l-.14.23-.108.153c-.301.42-.664.758-1.086 1.009l-.265.142-.087.04a3.493 3.493 0 01-.302.118 4.117 4.117 0 01-1.33.208c-.524 0-.996-.067-1.438-.215-.614-.204-1.163-.56-1.726-1.116l-.227-.235c-.753-.812-1.534-1.976-2.493-3.586l-1.43-2.41-.544-.895-1.766 3.13-.343.592C7.597 19.156 6.227 20 4.356 20c-1.21 0-2.205-.42-2.936-1.182l-.168-.184c-.484-.573-.837-1.311-1.043-2.189l-.067-.32a8.69 8.69 0 01-.136-1.288L0 14.468c.002-.745.06-1.49.174-2.23l.1-.573c.298-1.53.828-2.958 1.536-4.157l.209-.34c1.177-1.83 2.789-3.053 4.615-3.16L6.897 4zm-.033 2.615l-.201.01c-.83.083-1.606.673-2.252 1.577l-.138.199-.01.018c-.67 1.017-1.185 2.378-1.456 3.845l-.004.022a12.591 12.591 0 00-.207 2.254l.002.188c.004.18.017.36.04.54l.043.291c.092.503.257.908.486 1.208l.117.137c.303.323.698.492 1.17.492 1.1 0 1.796-.676 3.696-3.641l2.175-3.4.454-.701-.139-.198C9.11 7.3 8.084 6.616 6.864 6.616zm10.196-.552l-.176.007c-.635.048-1.223.359-1.82.933l-.196.198c-.439.462-.887 1.064-1.367 1.807l.266.398c.18.274.362.56.55.858l.293.475 1.396 2.335.695 1.114c.583.926 1.03 1.6 1.408 2.082l.213.262c.282.326.529.54.777.673l.102.05c.227.1.457.138.718.138.176.002.35-.023.518-.073.338-.104.61-.32.813-.637l.095-.163.077-.162c.194-.459.29-1.06.29-1.785l-.006-.449c-.08-2.871-.938-5.372-2.2-6.798l-.176-.189c-.67-.683-1.444-1.074-2.27-1.074z"/>'
  };
  var KINDS = ['cinema', 'cartoon', 'save', 'k4', 'long'], F = window.Films.F;
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); };
  var fill = function (s, o) { return s.replace(/\{(\w+)\}/g, function (m, k) { return o[k]; }); };
  var lerp = function (a, b, t) { return a + (b - a) * t; }, clamp = function (x, a, b) { return Math.max(a, Math.min(b, x)); };
  var logo = function (b) { return '<svg class="gm-lg" viewBox="0 0 24 24" fill="currentColor" fill-rule="evenodd" aria-hidden="true">' + (BR[b] || '') + '</svg>'; };

  function G(el, all) { F.call(this, el, all); }
  var P = G.prototype = Object.create(F.prototype);
  P.cls = 'gm'; P.T = T;
  P.src = function (x) { return x.video; };
  P.build = function (at) {
    var me = this, t = this.t; this.stop(); cancelAnimationFrame(this.raf); this.raf = 0; this.held = false;
    var it = this.items = this.all.filter(function (x) { return !me.kind || x.kinds.indexOf(me.kind) >= 0; }); this.n = it.length; this.name = function (x) { return x.name; };
    if (!this.n) { this.kind = ''; return this.all.length && this.build(0); }
    if (!this.head) { this.head = document.createElement('div'); this.head.className = 'gm-head'; this.el.insertBefore(this.head, this.view); this.el.insertBefore(this.tabs, this.view); this.tabs.classList.add('gm-tabs'); }
    this.head.innerHTML = '<div><div class="gm-eye">' + t.eye + '</div><h2>' + t.h + '</h2></div><p>' + t.sub + '</p>';
    this.el.setAttribute('aria-label', t.reg); this.el.querySelector('.fl-prev').setAttribute('aria-label', t.prev); this.el.querySelector('.fl-next').setAttribute('aria-label', t.next);
    this.stage.innerHTML = it.map(function (x, i) {
      var top = fill(x.res.length > 1 ? t.upto : t.only, { x: esc(x.top) }), dur = fill(t.dur, { a: x.dur[0], b: x.dur[1] }), price = '<em>' + fill(t.from, { p: x.price }) + '</em> <small>' + fill(t.per, { n: x.len }) + '</small>', li = function (s, c) { return '<li' + (c ? ' class="' + c + '"' : '') + '>' + IC.ok + '<span>' + s + '</span></li>'; };
      return '<div class="gm-card' + (x.wide ? ' wide' : '') + '" data-i="' + i + '"><div class="gm-in"><div class="gm-pic"><img alt="" decoding="async" draggable="false" data-img="' + esc(x.poster) + '"><video muted loop playsinline webkit-playsinline preload="none" disablepictureinpicture tabindex="-1" aria-hidden="true"></video></div><div class="gm-sh"></div>' +
        '<div class="gm-top">' + logo(x.brand) + '<b>' + esc(x.name) + '</b></div>' + (x.badge ? '<span class="gm-bdg">' + esc(x.badge) + '</span>' : '') +
        '<div class="gm-bot"><div class="gm-chip"><span>' + t.video + '</span><i></i><span>' + top + '</span></div><div class="gm-ty">' + esc(x.type) + '</div><div class="gm-ds">' + esc(x.desc) + '</div>' +
          '<div class="gm-more"><div><span>' + dur + '</span><span>' + (x.sound ? t.sound : t.mute) + '</span><span>' + fill(t.ready, { x: esc(x.eta) }) + '</span></div></div><div class="gm-pr">' + price + '</div></div>' +
        '<div class="gm-info"><ul>' + li(top, 'm0') + li(dur) + (x.lips ? li(t.lips, 'm0') : '') + li(x.sound ? t.sound : t.mute) + li(fill(t.ready, { x: esc(x.eta) }), 'm0') + '</ul><div class="gm-pr">' + price + '</div>' +
          '<button type="button" class="gm-go" tabindex="-1">' + t.go + IC.go + '</button><button type="button" class="gm-dt" tabindex="-1">' + t.more + '</button></div></div></div>'; }).join('');
    this.cards = [].slice.call(this.stage.children); this.vids = this.cards.map(function (c) { return c.querySelector('video'); });
    this.cards.forEach(function (c, i) { var v = me.vids[i]; v.muted = true;
      v.addEventListener('timeupdate', function () { if (i === me.live && !v.paused && v.currentTime) c.classList.add('run'); });
      c.querySelector('.gm-go').addEventListener('click', function (e) { e.stopPropagation(); me.o.onCreate(it[i].id); });
      c.querySelector('.gm-dt').addEventListener('click', function (e) { e.stopPropagation(); me.open(); }); });
    this.dots.innerHTML = it.map(function (x, i) { return '<button type="button" data-n="' + i + '" aria-label="' + esc(x.name) + '"><i></i></button>'; }).join('');
    var have = KINDS.filter(function (k) { return me.all.some(function (x) { return x.kinds.indexOf(k) >= 0; }); });   // пустой фильтр не показываем
    this.tabs.innerHTML = [''].concat(have).map(function (k) { return '<button type="button" data-k="' + k + '" aria-pressed="' + (k === me.kind) + '">' + (k ? IC[k] + esc(t.f[k]) : esc(t.all)) + '</button>'; }).join('');
    if (at < 0) at = 0; else if (!at && this.kind && this.n > 2) at = 1;
    this.pos = this.to = clamp(at, 0, this.n - 1); this.v = 0; this.shown = -1; this.layout(); this.mark(); this.settle();
  };
  P.sndUi = function () {};
  P.stageH = function () { if (this.size) F.prototype.stageH.call(this); };   // раздел мог отрисоваться, пока экран студии скрыт
  P.wrap = function () { return this.n >= 6; };   // меньше шести карточек по кругу не ходят
  P.lim = function (p) { return this.wrap() ? p : clamp(p, 0, this.n - 1); };
  P.near = function (i, p) { return this.wrap() ? F.prototype.near.call(this, i, p) : i - p; };
  P.layout = function () {
    var W = this.W = this.el.clientWidth; if (!W || !this.n) return; var ph = this.ph = W <= 760;
    var h = ph ? clamp(innerHeight * .66, 430, 500) : clamp(innerHeight * .54, 420, 540), w = ph ? Math.min(W - 72, 340) : Math.min(h * 1.1, W * (W < 1100 ? .44 : .38)), sw = ph ? w * .8 : Math.min(h * .5, W * (W < 1100 ? .19 : .142));
    this.h = h; this.sw = sw; this.size = this.items.map(function () { return [w, h]; }); this.el.classList.toggle('ph', ph);
    this.el.style.setProperty('--cw', Math.round(w) + 'px'); this.el.style.setProperty('--sw', Math.round(sw) + 'px'); this.stageH(); this.draw();
  };
  P.draw = function () {
    if (!this.W || !this.n) return; var w = this.size[0][0], sw = this.sw, ph = this.ph, gap = ph ? 12 : 16, x1 = w / 2 + sw / 2 + gap, far = ph ? 1.7 : 2.6;
    for (var i = 0; i < this.n; i++) {
      var c = this.cards[i], d = this.near(i, this.pos), a = Math.abs(d), t = Math.min(a, 1), s = d < 0 ? -1 : 1;
      if (a >= far) { c.style.visibility = 'hidden'; continue; }
      c.style.visibility = 'visible'; c.style.zIndex = 50 - Math.round(a * 10); c.style.width = 2 * Math.round(lerp(w, sw, t) / 2) + 'px'; c.style.height = 2 * Math.round(lerp(this.h, this.h * .92, t) / 2) + 'px';
      var x = s * (a <= 1 ? x1 * a : x1 + (a - 1) * (sw * .97 + gap));
      c.style.transform = 'translate(-50%,-50%) translate3d(' + x.toFixed(1) + 'px,0,0) perspective(1200px) rotateY(' + (s * (t * 11 + Math.max(0, a - 1) * 7)).toFixed(2) + 'deg)';
      c.style.opacity = clamp((far - a) / .6, 0, 1); c.style.setProperty('--c', (1 - t).toFixed(3)); c.style.setProperty('--o', clamp(1 - t * 2.2, 0, 1).toFixed(3)); c.style.setProperty('--p', clamp(t * 2.2 - 1.2, 0, 1).toFixed(3));
      if (this.near1) { var im = c.querySelector('img'); if (im.dataset.img) { im.src = im.dataset.img; im.removeAttribute('data-img'); } }
    }
    var k = this.cur(), w0 = this.wrap(); this.el.classList.toggle('first', !w0 && k === 0); this.el.classList.toggle('last', !w0 && k === this.n - 1);
  };
  // подробности модели: ролик-пример, все характеристики, цены по длительности и разрешению, создание
  P.open = function () {
    var me = this, t = this.t, x = this.items[this.cur()], back = document.activeElement, d = document.createElement('dialog'); if (this.box) return; this.box = d; this.stop();
    var row = function (k, v) { return '<div><dt>' + k + '</dt><dd>' + v + '</dd></div>'; };
    d.className = 'gm-box' + (x.wide ? ' wide' : ''); d.setAttribute('aria-label', x.name);
    d.innerHTML = '<button type="button" class="gm-x" aria-label="' + t.close + '">×</button><div class="gm-bv"><video muted loop autoplay playsinline webkit-playsinline poster="' + esc(x.poster) + '" src="' + esc(x.video) + '"></video></div><div class="gm-bi"><div class="gm-top">' + logo(x.brand) + '<b>' + esc(x.name) + '</b></div><div class="gm-ty">' + esc(x.type) + '</div><p>' + esc(x.desc) + '</p>' +
      '<dl>' + row(t.l_res, esc(x.res.join(', '))) + row(t.l_dur, fill(t.dur, { a: x.dur[0], b: x.dur[1] })) + row(t.l_snd, x.sound ? t.yes : t.no) + row(t.l_eta, esc(x.eta)) + row(t.l_ar, esc(x.ratios.join(', '))) + '</dl>' +
      '<table><caption>' + t.tbl + '</caption><thead><tr><th></th>' + x.prices.len.map(function (n) { return '<th scope="col">' + n + ' ' + t.sec + '</th>'; }).join('') + '</tr></thead><tbody>' +
      x.prices.rows.map(function (r) { return '<tr><th scope="row">' + esc(r[0]) + '</th>' + r[1].map(function (p) { return '<td>' + p + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table><small>' + t.tnote + '</small>' +
      '<div class="gm-act"><button type="button" class="gm-go">' + t.make + IC.go + '</button></div></div>';
    document.body.appendChild(d); d.showModal(); var v = d.querySelector('video'), p; v.muted = true; p = v.play(); if (p && p.catch) p.catch(function () {});
    d.querySelector('.gm-go').addEventListener('click', function () { back = null; d.close(); me.o.onCreate(x.id); });
    d.querySelector('.gm-x').addEventListener('click', function () { d.close(); }); d.addEventListener('click', function (e) { if (e.target === d) d.close(); });
    d.addEventListener('close', function () { v.pause(); v.removeAttribute('src'); v.load(); d.remove(); me.box = null; if (back && back.focus) back.focus({ preventScroll: true }); me.settle(); });
  };
  window.ModelGallery = { brands: BR, mount: function (el, items, lang, o) {
    var f = el._fl, key = JSON.stringify(items); if (!f) { f = el._fl = new G(el, items); f.o = o; f.key = key; f.lang(lang); return f; }
    f.o = o; if (f.key === key) { f.lang(lang); return f; }   // цены или список моделей изменились (вход, язык): перерисовываем, центральная модель остаётся
    var was = f.n ? f.items[f.cur()].id : ''; f.key = key; f.all = items; f.l = lang; f.t = T[lang] || T.ru; if (f.kind && !items.some(function (x) { return x.kinds.indexOf(f.kind) >= 0; })) f.kind = '';
    var at = items.filter(function (x) { return !f.kind || x.kinds.indexOf(f.kind) >= 0; }).findIndex(function (x) { return x.id === was; }); f.build(at); return f; } };
})();
