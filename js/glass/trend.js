/* 22.12 «В тренде» картой трендов (TREND MAP) по макету и ТЗ автора (прототип, ждёт «ок»).
   TrendMap.mount(el, data, lang, { onTry }). Данные приходят готовыми из studio/index.html (шаблоны, цены, модели), файл ничего не считает и не придумывает.
   data: { items: [в порядке популярности: { id, name, desc, prompt, cats: [ключи], tags, model, brand, sec, res, resUp, price0, video, poster, wide, snd, pos }], cats: [[ключ, название]], stats: [[иконка, число, подпись]], first }
   Играют центральный ролик и ролик панели; у боковых обложка, на компьютере ролик по наведению.
   backdrop-filter поверх видео не ставим, маску на video тоже (правила 14.12 и 22.12). */
(function () {
  if (window.TrendMap) return;
  var T = {
    ru: { eye: 'В тренде', h: 'Что сейчас создают <br>с помощью AI', sub: 'Интерактивная карта популярных идей, стилей и визуальных трендов.', all: 'Все тренды', badge: 'Тренд', now: 'Сейчас в тренде', model: 'Модель', dur: 'Длительность', res: 'Разрешение', price: 'Стоимость', sec: 'сек', upto: 'до {x}', prompt: 'Промпт (пример)', copy: 'Скопировать промпт', copied: 'Скопировано', go: 'Попробовать', close: 'Закрыть панель', play: 'Смотреть', pause: 'Пауза', on: 'Включить звук', off: 'Выключить звук', full: 'На весь экран', next: 'Ещё категории', pick: 'Показать тренд', cats: 'Категории трендов', som: 'сом', from: 'от {p} сом' },
    ky: { eye: 'Трендде', h: 'Азыр AI менен <br>эмне жасашат', sub: 'Популярдуу идеялардын, стилдердин жана визуалдык тренддердин интерактивдүү картасы.', all: 'Бардык тренддер', badge: 'Тренд', now: 'Азыр трендде', model: 'Модель', dur: 'Узундугу', res: 'Сапаты', price: 'Баасы', sec: 'сек', upto: '{x} чейин', prompt: 'Промпт (мисал)', copy: 'Промптту көчүрүү', copied: 'Көчүрүлдү', go: 'Сынап көрүү', close: 'Панелди жабуу', play: 'Көрүү', pause: 'Тыныгуу', on: 'Үндү күйгүзүү', off: 'Үндү өчүрүү', full: 'Толук экран', next: 'Дагы категориялар', pick: 'Трендди көрсөтүү', cats: 'Тренд категориялары', from: '{p} сомдон' },
    en: { eye: 'Trending', h: 'What people create <br>with AI right now', sub: 'An interactive map of popular ideas, styles and visual trends.', all: 'All trends', badge: 'Trend', now: 'Trending now', model: 'Model', dur: 'Length', res: 'Resolution', price: 'Price', sec: 'sec', upto: 'up to {x}', prompt: 'Prompt (example)', copy: 'Copy the prompt', copied: 'Copied', go: 'Try it', close: 'Close the panel', play: 'Play', pause: 'Pause', on: 'Sound on', off: 'Sound off', full: 'Full screen', next: 'More categories', pick: 'Show the trend', cats: 'Trend categories', from: 'from {p} KGS' }
  };
  var svg = function (d, c) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"' + (c ? ' class="' + c + '"' : '') + '>' + d + '</svg>'; };
  var FIRE = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M13 2c.6 3.400-.6 5-2.200 6.800C9.300 10.500 8.600 11.600 8.700 13c-1-.5-1.600-1.500-1.700-2.700C5.200 12 4.500 13.700 4.500 15.500 4.500 19.300 7.700 22 12 22s7.500-2.800 7.500-6.700c0-3.200-1.700-5.200-3.200-7-1.500-1.900-2.700-3.500-3.300-6.300zm-.9 11c1.500 1.300 2.700 2.300 2.700 4.100 0 1.600-1.200 2.700-2.800 2.700s-2.800-1.100-2.800-2.600c0-1.700 1.900-2.300 2.900-4.200z"/></svg>';
  var IC = {
    all: svg('<rect x="4" y="4" width="6.500" height="6.500" rx="1.500"/><rect x="13.500" y="4" width="6.500" height="6.500" rx="1.500"/><rect x="4" y="13.500" width="6.500" height="6.500" rx="1.500"/><rect x="13.500" y="13.500" width="6.500" height="6.500" rx="1.500"/>'),
    kids: svg('<circle cx="8" cy="8" r="3"/><circle cx="17" cy="10.500" r="2.300"/><path d="M2.500 20c0-3.500 2.300-6 5.500-6s5.500 2.500 5.500 6M14 15.500c3.600-1.500 7.500.5 7.500 4.500"/>'), dad: svg('<circle cx="9" cy="6" r="3"/><path d="M4 21v-5a5 5 0 0 1 9-3"/><circle cx="17" cy="13.500" r="2.200"/><path d="M13.500 21c0-2.300 1.500-4 3.500-4s3.500 1.700 3.500 4"/>'),
    love: svg('<path d="M12 20S4 15 4 9.300A4.300 4.300 0 0 1 12 7a4.300 4.300 0 0 1 8 2.300C20 15 12 20 12 20z"/>'), friends: svg('<circle cx="8.500" cy="8" r="3"/><circle cx="16" cy="8" r="3"/><path d="M2.500 20c0-3.600 2.500-6 6-6 1.500 0 2.800.4 3.800 1.200M12 20c0-3.300 1.700-6 4.500-6s5 2.700 5 6"/>'),
    greet: svg('<rect x="3.500" y="10" width="17" height="10" rx="1.500"/><path d="M3.500 14.500h17M12 10v10M12 10C9 10 7 8.500 7.500 6.500S11 5.500 12 10c1-4.500 4-5.500 4.500-3.500S15 10 12 10z"/>'), travel: svg('<circle cx="12" cy="12" r="9"/><path d="m15.500 8.500-2 5-5 2 2-5z"/>'),
    fantasy: svg('<path d="M12 3l2.200 6.300L20.500 12l-6.300 2.500L12 21l-2.200-6.500L3.500 12l6.300-2.700z"/>'), fashion: svg('<path d="M12 8a2.500 2.500 0 1 1 2.500-2.500M12 8v2.500l8.500 5.700a1 1 0 0 1-.5 1.800H4a1 1 0 0 1-.5-1.800L12 10.500"/>'), biz: svg('<path d="M4 10v4a1 1 0 0 0 1 1h3l8 4V5L8 9H5a1 1 0 0 0-1 1zM19 9.500a4 4 0 0 1 0 5M8.500 15l1 5"/>'), trends: svg('<path d="M3 17l6-6 4 4 8-8M15 7h6v6"/>'),
    n_tpl: svg('<path d="M5 20v-7M12 20V5M19 20V10" stroke-width="3"/>'), n_mdl: svg('<path d="M8 5.500v13l10.500-6.500z"/>'), n_price: svg('<path d="M3 17l6-6 4 4 8-8M15 7h6v6"/>'),
    model: svg('<path d="M12 3l8 4.500v9L12 21l-8-4.500v-9zM4 7.500l8 4.500 8-4.500M12 12v9"/>'), dur: svg('<circle cx="12" cy="12" r="8.500"/><path d="M12 7v5l3 2"/>'), res: svg('<rect x="3.500" y="5" width="17" height="14" rx="2.500"/><path d="M7.500 9.500h4M7.500 14h9"/>'), price: svg('<circle cx="12" cy="12" r="8.500"/><path d="M9.500 15.500v-6h3a2 2 0 0 1 0 4h-3M8.500 15.500h3"/>'),
    pen: svg('<path d="M4 20l1-4L16 5l3 3L8 19z"/>'), copy: svg('<rect x="8.500" y="8.500" width="11" height="11" rx="2"/><path d="M15.500 8.500v-2a2 2 0 0 0-2-2h-7a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h2"/>'), ok: svg('<path d="m5 12.500 4.500 4.500L19 7.500"/>'), x: svg('<path d="M6 6l12 12M18 6L6 18"/>'), spark: svg('<path d="M11 4l1.700 4.800L17.500 10.500l-4.800 1.700L11 17l-1.700-4.800L4.500 10.500l4.800-1.700zM18.500 15v5M16 17.500h5"/>'), next: svg('<path d="M9 5l7 7-7 7"/>'),
    play: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.200v13.600a.8.8 0 0 0 1.200.7l10.600-6.800a.8.8 0 0 0 0-1.400L9.200 4.500a.8.8 0 0 0-1.200.7z"/></svg>', pause: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6.500" y="5" width="4" height="14" rx="1"/><rect x="13.500" y="5" width="4" height="14" rx="1"/></svg>',
    mute: svg('<path d="M11 5 6.500 9H3.500v6h3L11 19zM16 9.500l5 5M21 9.500l-5 5"/>'), snd: svg('<path d="M11 5 6.500 9H3.500v6h3L11 19zM15 9a4.200 4.200 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/>'), full: svg('<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>')
  };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); };
  var fill = function (s, x) { return s.replace(/\{\w\}/, x); }, tm = function (s) { s = Math.floor(s || 0); return Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); };
  var calm = matchMedia('(prefers-reduced-motion: reduce)'), hover = matchMedia('(hover: hover)').matches;
  // места на карте в точках макета (ширина 1672): центр обложки x, y и её размер; порядок — кто появляется первым, чтобы и три карточки стояли ровно
  var C = [731, 372, 344, 286], SL = [[315, 302, 146, 116], [1018, 326, 142, 114], [266, 556, 172, 131], [1000, 578, 168, 131], [592, 108, 142, 112], [990, 140, 150, 117], [612, 636, 184, 125]];
  // телефон: доли ширины и точки высоты; по три сверху и снизу
  var PH = [[.18, 48], [.5, 48], [.82, 48], [.18, 404], [.5, 404], [.82, 404]];

  function M(el, o) {
    var me = this; this.el = el; this.o = o || {}; this.kind = ''; this.open = true; this.seen = false; el.className = 'tm'; el.setAttribute('role', 'region');
    el.innerHTML = '<div class="tm-head"></div><div class="tm-map"><svg class="tm-lines" aria-hidden="true"></svg><div class="tm-nodes"></div></div><aside class="tm-pan" aria-live="polite"></aside><div class="tm-bar"><div class="tm-cats" role="group"></div><button type="button" class="tm-nx">' + IC.next + '</button></div>';
    var q = function (s) { return el.querySelector(s); }; this.head = q('.tm-head'); this.map = q('.tm-map'); this.svg = q('.tm-lines'); this.nodes = q('.tm-nodes'); this.pan = q('.tm-pan'); this.catsEl = q('.tm-cats'); this.nx = q('.tm-nx');
    this.catsEl.addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b || b.dataset.k === me.kind) return; me.kind = b.dataset.k; me.fill(); me.chips(); });
    this.nx.addEventListener('click', function () { var c = me.catsEl, end = c.scrollLeft + c.clientWidth >= c.scrollWidth - 8; c.scrollTo({ left: end ? 0 : c.scrollLeft + c.clientWidth * .7, behavior: calm.matches ? 'auto' : 'smooth' }); });
    this.catsEl.addEventListener('scroll', function () { me.nxUi(); }, { passive: true });
    this.nodes.addEventListener('click', function (e) { var b = e.target.closest('.tm-n'); if (!b) return; me.pick(b.dataset.id); });
    if (hover) { this.nodes.addEventListener('mouseover', function (e) { var b = e.target.closest('.tm-n'); if (b && b !== me.hv) { me.unhover(); me.hv = b; if (b.dataset.id !== me.sel) me.play(b); } }); this.nodes.addEventListener('mouseleave', function () { me.unhover(); }); }
    new ResizeObserver(function () { if (el.clientWidth !== me.W) me.layout(true); }).observe(el);
    new IntersectionObserver(function (es) { es.forEach(function (e) { me.seen = e.isIntersecting && e.intersectionRatio >= .3; }); me.sync(); }, { threshold: [0, .3] }).observe(this.map);
    new IntersectionObserver(function (es) { es.forEach(function (e) { me.pseen = e.isIntersecting && e.intersectionRatio >= .35; }); me.sync(); }, { threshold: [0, .35] }).observe(this.pan);
    new IntersectionObserver(function (es) { el.classList.toggle('live', es[es.length - 1].isIntersecting); }).observe(el);   // бегущие огоньки только на экране
    var io = new IntersectionObserver(function (es) { if (es[es.length - 1].isIntersecting) { io.disconnect(); me.near = true; me.imgs(); } }, { rootMargin: '80% 0px' }); io.observe(el);
    document.addEventListener('visibilitychange', function () { me.sync(); });
  }
  var P = M.prototype;
  P.set = function (d, l) {
    if (!T[l]) l = 'ru'; var key = l + JSON.stringify(d); if (key === this.key) { if (this.el.clientWidth !== this.W) this.layout(true); return; } this.key = key; this.d = d; this.t = T[l]; var t = this.t;
    this.el.setAttribute('aria-label', t.eye); this.catsEl.setAttribute('aria-label', t.cats); this.nx.setAttribute('aria-label', t.next);
    this.head.innerHTML = '<div class="tm-eye">' + FIRE + t.eye + '</div><h2>' + t.h + '</h2><p>' + t.sub + '</p><ul>' + d.stats.map(function (s) { return '<li><i>' + IC[s[0]] + '</i><div><b>' + esc(s[1]) + '</b><span>' + esc(s[2]) + '</span></div></li>'; }).join('') + '</ul>';
    if (this.kind && !d.cats.some(function (c) { return c[0] === this.kind; }, this)) this.kind = '';
    this.chips(); this.fill(this.sel);
  };
  P.chips = function () {
    var me = this, c = [['', this.t.all]].concat(this.d.cats);
    this.catsEl.innerHTML = c.map(function (x) { return '<button type="button" data-k="' + x[0] + '" aria-pressed="' + (x[0] === me.kind) + '">' + (IC[x[0] || 'all'] || '') + esc(x[1]) + '</button>'; }).join('');
    var on = this.catsEl.querySelector('[aria-pressed=true]'); if (on && this.catsEl.clientWidth) this.catsEl.scrollLeft = on.offsetLeft - (this.catsEl.clientWidth - on.offsetWidth) / 2; this.nxUi();
  };
  P.nxUi = function () { var c = this.catsEl; this.nx.hidden = c.scrollWidth <= c.clientWidth + 4; this.nx.classList.toggle('back', c.scrollLeft + c.clientWidth >= c.scrollWidth - 8); };
  // «Все» — первые восемь (studio/index.html ставит вперёд лучший шаблон каждого направления), категория — её шаблоны
  P.list = function () {
    var k = this.kind; return this.d.items.filter(function (x) { return !k || x.cats.indexOf(k) >= 0; }).slice(0, 8);
  };
  P.fill = function (keep) {
    var me = this, t = this.t, L = this.items = this.list(); this.stopAll();
    this.sel = keep && L.some(function (x) { return x.id === keep; }) ? keep : L[0] && L[0].id; this.order = L.map(function (x) { return x.id; }).filter(function (i) { return i !== me.sel; });
    this.nodes.innerHTML = L.map(function (x) {
      return '<button type="button" class="tm-n" data-id="' + esc(x.id) + '"><span class="tm-pad"></span><span class="tm-box"><span class="tm-in"><span class="tm-pic"' + (x.pos ? ' style="--y:' + esc(x.pos) + '"' : '') + '><img alt="" decoding="async" draggable="false" data-img="' + esc(x.poster) + '"><video muted loop playsinline webkit-playsinline preload="none" disablepictureinpicture tabindex="-1" aria-hidden="true"></video></span><span class="tm-sh"></span></span><span class="tm-pl">' + IC.play + '</span>' +
        '<span class="tm-pill tm-pc">' + FIRE + esc(x.price0) + '</span><span class="tm-cl"><b>' + esc(x.name) + '</b><small>' + esc(x.tags) + '</small><span class="tm-md">' + me.logo(x.brand) + esc(x.model) + '</span></span></span>' +
        '<span class="tm-lab"><span class="tm-pill">' + esc(x.price0) + '</span><b>' + esc(x.name) + '</b><small>' + esc(x.tags) + '</small><span class="tm-md">' + me.logo(x.brand) + esc(x.model) + '</span></span></button>'; }).join('');
    this.n = {}; [].forEach.call(this.nodes.children, function (b) { me.n[b.dataset.id] = b; var v = b.querySelector('video'); v.muted = true; v.addEventListener('timeupdate', function () { if (!v.paused && v.currentTime) b.classList.add('run'); }); });
    this.layout(true); this.mark(); this.panel(); this.imgs(); this.sync();
  };
  P.logo = function (b) { return b ? '<svg class="tm-lg" viewBox="0 0 24 24" fill="currentColor" fill-rule="evenodd" aria-hidden="true">' + b + '</svg>' : ''; };
  P.imgs = function () { if (!this.near) return; [].forEach.call(this.el.querySelectorAll('img[data-img]'), function (i) { i.src = i.dataset.img; i.removeAttribute('data-img'); }); };
  P.item = function () { var s = this.sel; return this.items.filter(function (x) { return x.id === s; })[0]; };
  P.pick = function (id) {
    if (id === this.sel) { if (!this.open) this.toggle(true); if (this.mode === 'ph') this.pan.scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth', block: 'nearest' }); return; }
    this.stopAll(); var i = this.order.indexOf(id); if (i < 0) return; this.order[i] = this.sel; this.sel = id;   // выбранная и центральная меняются местами
    this.open = true; this.layout(); this.mark(); this.panel(); this.imgs(); this.sync();
  };
  P.toggle = function (on) { this.open = on; this.layout(); this.sync(); };
  P.mark = function () { for (var k in this.n) { var on = k === this.sel; this.n[k].classList.toggle('on', on); this.n[k].setAttribute('aria-pressed', on); } };
  P.layout = function (now) {
    var W = this.W = this.el.clientWidth; if (!W || !this.items) return; var me = this, mode = this.mode = W <= 760 ? 'ph' : W < 1180 ? 'tb' : 'pc', s, h, pos = {}, ph = mode === 'ph';
    this.el.classList.toggle('np', !this.open); ['ph', 'tb', 'pc'].forEach(function (m) { me.el.classList.toggle(m, m === mode); });
    if (now) { this.el.classList.add('now'); clearTimeout(this.nt); this.nt = setTimeout(function () { me.el.classList.remove('now'); }, 60); }
    if (ph) {
      s = Math.min(W / 350, 1.5); h = 500 * s; var cw = 212 * s, sw = 92 * s, sh = 72 * s; pos[this.sel] = [W / 2, 246 * s, cw, 200 * s];
      this.order.forEach(function (id, i) { if (PH[i]) pos[id] = [PH[i][0] * W, PH[i][1] * s, sw, sh]; });
    } else {
      var dx = 0; if (mode === 'pc') { s = W / 1672; dx = this.open ? 0 : 150; h = 742 * s; } else { s = W / 1130; dx = -160; h = 716 * s; }
      var put = function (p) { return [(p[0] + dx) * s, p[1] * s, p[2] * s, p[3] * s]; }; pos[this.sel] = put(C); this.order.forEach(function (id, i) { if (SL[i]) pos[id] = put(SL[i]); });
    }
    this.el.style.setProperty('--s', s.toFixed(4)); this.map.style.height = Math.round(h) + 'px';
    for (var k in this.n) { var b = this.n[k], p = pos[k]; b.hidden = !p; if (!p) continue; b.style.transform = 'translate3d(' + p[0].toFixed(1) + 'px,' + p[1].toFixed(1) + 'px,0)'; b.style.setProperty('--w', p[2].toFixed(1) + 'px'); b.style.setProperty('--h', p[3].toFixed(1) + 'px'); }
    this.lines(pos, s, W, h, ph); this.nxUi();
  };
  // линии от центра к карточкам и кольца под центральной
  P.lines = function (pos, s, W, h, ph) {
    var c = pos[this.sel], cx = c[0], cy = c[1] + c[3] * .46, o = '', i = 0; this.svg.setAttribute('viewBox', '0 0 ' + W + ' ' + Math.round(h));
    this.order.forEach(function (id) {
      var p = pos[id]; if (!p) return; var x = p[0], y = p[1] + p[3] * .56, up = y < c[1], sx = cx + (x - cx) * (up ? .28 : .42), sy = up ? c[1] - c[3] * .42 : cy + (ph ? 8 : 4) * s, k = (i++ % 2 ? 1 : -1) * 16 * s;
      if (ph && up) { y = p[1] + p[3] * .5; } if (ph && !up) { y = p[1] - p[3] * .5; }
      var d = 'M' + sx.toFixed(1) + ' ' + sy.toFixed(1) + 'C' + (sx + (x - sx) * .3).toFixed(1) + ' ' + (sy + (y - sy) * (up ? .8 : .1) + k).toFixed(1) + ' ' + (sx + (x - sx) * .7).toFixed(1) + ' ' + (sy + (y - sy) * (up ? .9 : .75)).toFixed(1) + ' ' + x.toFixed(1) + ' ' + y.toFixed(1);
      o += '<path class="g" d="' + d + '"/><path class="l" d="' + d + '"/><path class="d" pathLength="100" style="animation-delay:' + (-i * 1.300) + 's" d="' + d + '"/>';
    });
    [[.70, .150], [.60, .118], [.54, .092]].forEach(function (r, j) { var e = '<ellipse cx="' + cx.toFixed(1) + '" cy="' + cy.toFixed(1) + '" rx="' + (c[2] * r[0]).toFixed(1) + '" ry="' + (c[2] * r[1]).toFixed(1) + '" class="'; o += e + 'rg"/>' + e + 'r r' + j + '"/>'; });
    this.svg.innerHTML = o;
  };
  P.panel = function () {
    var me = this, t = this.t, x = this.item(); if (!x) return;
    var row = function (i, a, b) { return '<div class="tm-row">' + IC[i] + '<span>' + a + '</span><b>' + b + '</b></div>'; };
    this.pan.innerHTML = '<div class="tm-ph"><span class="tm-bd">' + FIRE + t.badge + '</span><button type="button" class="tm-x" aria-label="' + t.close + '">' + IC.x + '</button></div><h3>' + esc(x.name) + '</h3><div class="tm-now"><span>' + t.now + '</span><b>' + esc(x.price0) + '</b></div>' +
      '<div class="tm-v' + (x.wide ? ' wide' : '') + '"><img class="bl" alt="" aria-hidden="true" data-img="' + esc(x.poster) + '"><img alt="" data-img="' + esc(x.poster) + '"><video muted loop playsinline webkit-playsinline preload="none" disablepictureinpicture tabindex="-1"></video><button type="button" class="tm-big" tabindex="-1" aria-hidden="true">' + IC.play + '</button>' +
        '<div class="tm-ct"><button type="button" class="tm-pp" aria-label="' + t.play + '">' + IC.play + '</button><span class="tm-tm">0:00 / ' + tm(0) + '</span><input type="range" min="0" max="1000" value="0" aria-label="' + t.dur + '">' + (x.snd ? '<button type="button" class="tm-sn" aria-label="' + t.on + '">' + IC.mute + '</button>' : '') + '<button type="button" class="tm-fs" aria-label="' + t.full + '">' + IC.full + '</button></div></div>' +
      '<div class="tm-inf"><p>' + esc(x.desc) + '</p>' + row('model', t.model, esc(x.model)) + row('dur', t.dur, x.sec + ' ' + t.sec) + row('res', t.res, x.resUp ? fill(t.upto, esc(x.res)) : esc(x.res)) +
        '<div class="tm-pt">' + IC.pen + '<span>' + t.prompt + '</span><button type="button" class="tm-cp" aria-label="' + t.copy + '" title="' + t.copy + '">' + IC.copy + '</button></div><div class="tm-pr"><div tabindex="0">' + esc(x.prompt) + '</div></div></div><button type="button" class="tm-go">' + IC.spark + t.go + '</button>';
    var q = function (s) { return me.pan.querySelector(s); }, v = this.pv = q('video'), r = q('input'), box = q('.tm-v'); this.hold = false; v.muted = true;
    q('.tm-x').addEventListener('click', function () { me.toggle(false); var b = me.n[me.sel]; b && b.focus({ preventScroll: true }); });
    q('.tm-go').addEventListener('click', function () { me.stopAll(); me.o.onTry(x.id); });
    q('.tm-cp').addEventListener('click', function () { var b = this, done = function () { b.innerHTML = IC.ok; b.setAttribute('aria-label', t.copied); b.classList.add('ok'); setTimeout(function () { b.innerHTML = IC.copy; b.setAttribute('aria-label', t.copy); b.classList.remove('ok'); }, 1600); }; if (navigator.clipboard) navigator.clipboard.writeText(x.prompt).then(done, function () {}); });
    var pp = function () { if (v.paused) { me.hold = false; me.pwant = true; me.start(v, x.video); } else { me.hold = true; me.pwant = false; v.pause(); } me.sync(); };
    q('.tm-pp').addEventListener('click', pp); q('.tm-big').addEventListener('click', pp); v.addEventListener('click', pp);
    if (x.snd) q('.tm-sn').addEventListener('click', function () { v.muted = !v.muted; v.volume = 1; if (!v.muted) { try { v.currentTime = 0; } catch (e) {} me.hold = false; me.start(v, x.video); } this.innerHTML = v.muted ? IC.mute : IC.snd; this.classList.toggle('on', !v.muted); this.setAttribute('aria-label', v.muted ? t.on : t.off); });
    q('.tm-fs').addEventListener('click', function () { me.start(v, x.video); var f = v.requestFullscreen || v.webkitRequestFullscreen; if (f) f.call(v); else if (v.webkitEnterFullscreen) { if (v.readyState) v.webkitEnterFullscreen(); else v.addEventListener('loadedmetadata', function () { v.webkitEnterFullscreen(); }, { once: true }); } });
    var ui = function () { var p = !v.paused; box.classList.toggle('pl', p); q('.tm-pp').innerHTML = p ? IC.pause : IC.play; q('.tm-pp').setAttribute('aria-label', p ? t.pause : t.play); };
    v.addEventListener('play', ui); v.addEventListener('pause', ui); v.addEventListener('timeupdate', function () { if (v.currentTime) box.classList.add('run'); if (v.duration) { if (!me.seek) { r.value = v.currentTime / v.duration * 1000; r.style.setProperty('--p', r.value / 10 + '%'); } q('.tm-tm').textContent = tm(v.currentTime) + ' / ' + tm(v.duration); } });
    r.addEventListener('input', function () { me.seek = true; r.style.setProperty('--p', r.value / 10 + '%'); if (v.duration) v.currentTime = r.value / 1000 * v.duration; }); r.addEventListener('change', function () { me.seek = false; });
    v.addEventListener('loadedmetadata', function () { q('.tm-tm').textContent = '0:00 / ' + tm(v.duration); });
  };
  P.start = function (v, src) { if (!v.getAttribute('src')) { v.preload = 'auto'; v.src = src; } var p = v.play(); if (p && p.catch) p.catch(function () {}); };
  P.halt = function (v) { if (!v) return; v.pause(); try { var b = v.buffered; if (v.getAttribute('src') && !(b.length && v.duration && b.end(b.length - 1) >= v.duration - .3)) { v.removeAttribute('src'); v.load(); } } catch (e) {} };
  P.play = function (b) { if (calm.matches || !this.near) return; var x = this.items.filter(function (i) { return i.id === b.dataset.id; })[0]; this.start(b.querySelector('video'), x.video); };
  P.unhover = function () { var b = this.hv; this.hv = null; if (b && b.dataset.id !== this.sel) { b.classList.remove('run'); this.halt(b.querySelector('video')); } };
  P.stopAll = function () { for (var k in this.n || {}) { this.n[k].classList.remove('run'); this.halt(this.n[k].querySelector('video')); } if (this.pv) this.halt(this.pv); this.hv = null; };
  // кто сейчас играет: на компьютере центр и панель вместе, на телефоне — что-то одно
  P.sync = function () {
    var b = this.n && this.n[this.sel]; if (!b) return; var x = this.item(), v = b.querySelector('video'), on = !document.hidden && !calm.matches, one = this.mode !== 'pc';
    var pan = this.open && this.pseen && !document.hidden && !this.hold && (on || this.pwant), full = document.fullscreenElement === this.pv;
    if (pan || full) this.start(this.pv, x.video); else if (this.pv && !this.pv.paused) { this.pv.pause(); }
    if (on && this.seen && !(one && pan)) this.start(v, x.video); else v.pause();
  };
  window.TrendMap = { mount: function (el, d, l, o) { var m = el._tm || (el._tm = new M(el, o)); m.set(d, l); return m; } };
})();
