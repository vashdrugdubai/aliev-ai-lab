/* 22.12 «Мои ролики» по макету автора: крупная карточка по центру в золотой рамке, боковые наклонены, стрелки, точки, фильтры.
   Films.mount(el, items, lang). items — массив WORKS из index.html: { video, en, poster, cap, k, s, sEn, tall, sub }.
   k — раздел (film, trailer, talk, tall), s — настоящая длительность в секундах, sub — в кадре есть субтитры.
   Ролик грузится и играет (без звука, по кругу) только у центральной карточки и только пока карусель на экране; у остальных — обложка. */
(function () {
  if (window.Films) return;
  var T = {
    ru: { full: 'Смотреть полностью', on: 'Включить звук', off: 'Выключить звук', prev: 'Предыдущий ролик', next: 'Следующий ролик', close: 'Закрыть', all: 'Все ролики', reg: 'Мои ролики', f: { film: 'Фильмы', trailer: 'Трейлеры', talk: 'Интервью', tall: 'Вертикальные' }, k: { film: 'Фильм', trailer: 'Трейлер', talk: 'Интервью', tall: 'Вертикальный' } },
    ky: { full: 'Толугу менен көрүү', on: 'Үндү күйгүзүү', off: 'Үндү өчүрүү', prev: 'Мурунку ролик', next: 'Кийинки ролик', close: 'Жабуу', all: 'Бардык роликтер', reg: 'Менин роликтерим', f: { film: 'Тасмалар', trailer: 'Трейлерлер', talk: 'Интервьюлар', tall: 'Вертикалдуу' }, k: { film: 'Тасма', trailer: 'Трейлер', talk: 'Интервью', tall: 'Вертикалдуу' } },
    en: { full: 'Watch in full', on: 'Sound on', off: 'Sound off', prev: 'Previous video', next: 'Next video', close: 'Close', all: 'All videos', reg: 'My videos', f: { film: 'Films', trailer: 'Trailers', talk: 'Interviews', tall: 'Vertical' }, k: { film: 'Film', trailer: 'Trailer', talk: 'Interview', tall: 'Vertical' } }
  };
  var svg = function (d, w) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="' + (w || 1.8) + '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>'; };
  var IC = {
    film: svg('<rect x="3" y="8" width="18" height="12" rx="2"/><path d="M3 8l1-4 17 0-1 4M9 4 7.5 8M15 4l-1.500 4"/>'), trailer: svg('<circle cx="12" cy="12" r="9"/><path d="M10 8.500v7l5.500-3.500z"/>'),
    talk: svg('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>'), tall: svg('<rect x="7" y="3" width="10" height="18" rx="2.500"/><path d="M11 18h2"/>'),
    prev: svg('<path d="M14.500 5.500 8 12l6.500 6.500"/>', 2), next: svg('<path d="M9.500 5.500 16 12l-6.500 6.500"/>', 2),
    mute: svg('<path d="M11 5 6 9H3v6h3l5 4z"/><path d="m16 9.500 5 5M21 9.500l-5 5"/>'), snd: svg('<path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15 9a4 4 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/>'),
    play: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.200v13.600a.8.8 0 0 0 1.200.7l10.800-6.800a.8.8 0 0 0 0-1.400L9.200 4.500a.8.8 0 0 0-1.200.7z"/></svg>'
  };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); };
  var lerp = function (a, b, t) { return a + (b - a) * t; }, clamp = function (x, a, b) { return Math.max(a, Math.min(b, x)); };
  var time = function (s) { return Math.floor(s / 60) + ':' + ('0' + Math.floor(s % 60)).slice(-2); };
  var CLICK = window.AAL_CLICK_VIDEO = false;   // 23.12 (автор): карусели играют сами, когда видны; true — ролик грузится только по нажатию
  var calm = matchMedia('(prefers-reduced-motion: reduce)'), KINDS = ['film', 'trailer', 'talk', 'tall'];

  function F(el, all) {
    var me = this; this.el = el; this.all = all; this.kind = ''; this.pos = this.to = this.v = 0; this.live = -1; this.seen = this.near1 = false; this.n = 0;
    el.className = this.cls; el.setAttribute('role', 'region'); el.setAttribute('aria-roledescription', 'carousel');
    el.innerHTML = '<div class="fl-view"><div class="fl-stage" tabindex="0"></div><button type="button" class="fl-arr fl-prev">' + IC.prev + '</button><button type="button" class="fl-arr fl-next">' + IC.next + '</button></div>' +
      '<div class="fl-dots"><div></div></div><button type="button" class="fl-full fl-full-m"></button><div class="fl-tabs"></div>';
    var q = function (s) { return el.querySelector(s); };
    this.view = q('.fl-view'); this.stage = q('.fl-stage'); this.dots = q('.fl-dots>div'); this.tabs = q('.fl-tabs'); this.fullM = q('.fl-full-m');
    q('.fl-prev').addEventListener('click', function () { me.step(-1); }); q('.fl-next').addEventListener('click', function () { me.step(1); });
    this.fullM.addEventListener('click', function () { me.open(); });
    this.dots.addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) me.go(+b.dataset.n); });
    this.tabs.addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b || b.dataset.k === me.kind) return; me.kind = b.dataset.k; me.build(0); b = me.tabs.querySelector('[aria-pressed=true]'); b.focus({ preventScroll: true }); me.tabs.scrollLeft = b.offsetLeft - (me.tabs.clientWidth - b.offsetWidth) / 2; });
    this.stage.addEventListener('keydown', function (e) { if (e.target !== me.stage) return; if (e.key === 'ArrowLeft') me.step(-1); else if (e.key === 'ArrowRight') me.step(1); else if (e.key === 'Enter') me.open(); else return; e.preventDefault(); });
    this.drag();
    new ResizeObserver(function () { if (el.clientWidth !== me.W) me.layout(); }).observe(el);
    new IntersectionObserver(function (es) { es.forEach(function (e) { me.seen = e.isIntersecting && e.intersectionRatio >= me.vis; me.seen ? me.settle() : me.stop(); }); }, { threshold: [0, this.vis] }).observe(this.stage);
    var io = new IntersectionObserver(function (es) { if (es[es.length - 1].isIntersecting) { me.near1 = true; io.disconnect(); me.draw(); if (me.warm) me.warm(); } }, { rootMargin: '80% 0px' }); io.observe(el);   // обложки — незадолго до показа
    document.addEventListener('visibilitychange', function () { document.hidden ? me.stop() : me.settle(); });
    // телефон в энергосбережении не даёт роликам стартовать самим: запускаем от первого касания страницы
    ['touchend', 'click'].forEach(function (n) { document.addEventListener(n, function () { if (me.live >= 0 && me.vids[me.live].paused) me.settle(); }, { passive: true }); });
  }
  var P = F.prototype; P.vis = .4; P.cls = 'fl'; P.T = T; P.IC = IC;   // общий движок: «Мультики» (toons.js) меняют только вид и тексты
  P.lim = function (p) { return p; };
  P.lang = function (l) { if (!this.T[l]) l = 'ru'; if (this.l === l) return; var at = this.n ? this.cur() : -1; this.l = l; this.t = this.T[l]; this.build(at); };
  P.src = function (x) { return this.l === 'en' && x.en || x.video; };
  P.build = function (at) {
    var me = this, t = this.t, l = Math.max(0, ['ru', 'ky', 'en'].indexOf(this.l)); this.stop(); cancelAnimationFrame(this.raf); this.raf = 0; this.held = false;
    var it = this.items = this.all.filter(function (x) { return !me.kind || x.k === me.kind; }); this.n = it.length; this.name = function (x) { return x.cap[l]; };
    this.el.setAttribute('aria-label', t.reg); this.el.querySelector('.fl-prev').setAttribute('aria-label', t.prev); this.el.querySelector('.fl-next').setAttribute('aria-label', t.next); this.fullM.innerHTML = esc(t.full) + ' <i aria-hidden="true">↗</i>';
    this.stage.innerHTML = it.map(function (x, i) {
      var s = me.l === 'en' && x.sEn || x.s, p = me.l === 'en' && x.en || x.video;
      return '<div class="fl-card' + (x.tall ? ' tall' : '') + (x.sub ? ' sub' : '') + (x.cap[l].length > 44 ? ' long' : '') + '" data-i="' + i + '"><img alt="" decoding="async" draggable="false" data-img="' + esc(x.poster || p.replace(/\.mp4.*$/, '.webp')) + '">' +
        '<video muted loop playsinline webkit-playsinline preload="none" disablepictureinpicture tabindex="-1" aria-hidden="true"></video><div class="fl-shade"></div>' +
        '<div class="fl-play">' + IC.play + '</div><button type="button" class="fl-snd" tabindex="-1">' + IC.mute + '</button>' +
        '<div class="fl-in"><b>' + esc(x.cap[l]) + '</b><div class="fl-tags"><span>' + esc(t.k[x.k]) + '</span>' + (x.note ? '<span>' + esc(x.note[l]) + '</span>' : '') + '<span>' + time(s) + '</span></div></div>' +
        '<button type="button" class="fl-full" tabindex="-1">' + esc(t.full) + ' <i aria-hidden="true">↗</i></button></div>'; }).join('');
    this.cards = [].slice.call(this.stage.children); this.vids = this.cards.map(function (c) { return c.querySelector('video'); });
    this.cards.forEach(function (c, i) {
      var v = me.vids[i]; v.muted = true;
      v.addEventListener('timeupdate', function () { if (i === me.live && !v.paused && v.currentTime) c.classList.add('run'); });
      c.querySelector('.fl-snd').addEventListener('click', function (e) { e.stopPropagation(); me.sound(v.muted); });
      c.querySelector('.fl-full').addEventListener('click', function (e) { e.stopPropagation(); me.open(); });
    });
    this.dots.innerHTML = it.map(function (x, i) { return '<button type="button" data-n="' + i + '" aria-label="' + esc(x.cap[l]) + '"><i></i></button>'; }).join('');
    // раздел без роликов не показываем
    var have = KINDS.filter(function (k) { return me.all.some(function (x) { return x.k === k; }); });
    this.tabs.innerHTML = [''].concat(have).map(function (k) { return '<button type="button" data-k="' + k + '" aria-pressed="' + (k === me.kind) + '">' + (k ? IC[k] + esc(t.f[k]) : esc(t.all)) + '</button>'; }).join('');
    if (at < 0) at = Math.min(1, this.n - 1);   // как на макете: первые три ролика видны сразу, второй по центру
    this.pos = this.to = clamp(at, 0, this.n - 1); this.v = 0; this.shown = -1; this.layout(); this.mark(); this.settle();
  };
  P.cur = function () { return ((Math.round(this.to) % this.n) + this.n) % this.n; };
  P.near = function (i, p) { var n = this.n, d = (i - p) % n; if (d > n / 2) d -= n; if (d < -n / 2) d += n; return d; };
  P.layout = function () {
    var W = this.W = this.el.clientWidth; if (!W || !this.n) return; var ph = this.ph = W <= 760, me = this;
    var w = ph ? W - 52 : Math.min(920, W * .475, innerHeight * .6 * 16 / 9), h = w * 9 / 16, th = ph ? Math.min(W * 1.12, innerHeight * .56) : Math.min(h * 1.32, innerHeight * .7);
    this.size = this.items.map(function (x) { return x.tall ? [th * (x.ar || 2 / 3), th] : [w, h]; }); this.sw = ph ? w * .56 : w * .45; this.sh = h * .88;
    this.el.classList.toggle('ph', ph); this.stageH(); this.draw();
  };
  P.stageH = function () { this.stage.style.height = 2 * Math.round(this.size[this.cur()][1] / 2) + 'px'; };
  P.draw = function () {
    if (!this.W || !this.n) return; var n = this.n, m = function (k) { return ((k % n) + n) % n; }, f = Math.floor(this.pos), cw = lerp(this.size[m(f)][0], this.size[m(f + 1)][0], this.pos - f);
    var sw = this.sw, x1 = cw / 2 + sw / 2 + (this.ph ? 8 : 2), room = clamp((this.W / 2 - x1 - sw * .5) / (sw * .5) - .7, 0, 1), ang = this.ph ? 12 : 15;
    for (var i = 0; i < n; i++) {
      var d = this.near(i, this.pos), a = Math.abs(d), s = d < 0 ? -1 : 1, c = this.cards[i], t = Math.min(a, 1), z = this.size[i];
      if (a >= 2.6 || (n < 4 && a > 1.45)) { c.style.visibility = 'hidden'; continue; }
      var w = lerp(z[0], sw, t), h = lerp(z[1], this.sh, t), x = s * (a <= 1 ? x1 * a : x1 + (a - 1) * (sw + 10));
      c.style.visibility = 'visible'; c.style.zIndex = 50 - Math.round(a * 10); c.style.width = 2 * Math.round(w / 2) + 'px'; c.style.height = 2 * Math.round(h / 2) + 'px';
      c.style.transform = 'translate(-50%,-50%) translate3d(' + x.toFixed(1) + 'px,0,0) perspective(1100px) rotateY(' + (-s * t * ang).toFixed(2) + 'deg)';
      c.style.opacity = a <= 1 ? 1 : lerp(1, room * .75, Math.min(1, a - 1)) * clamp(2.6 - a, 0, .6) / .6;
      c.style.setProperty('--c', (1 - t).toFixed(3));
      if (this.near1) { var im = c.firstChild; if (im.dataset.img) { im.src = im.dataset.img; im.removeAttribute('data-img'); } }
    }
  };
  P.mark = function () {
    var k = this.cur(), me = this; if (this.shown === k) return; this.shown = k;
    this.cards.forEach(function (c, i) { var on = i === k; c.classList.toggle('is-on', on); c.setAttribute('aria-hidden', !on); [].forEach.call(c.querySelectorAll('button'), function (b) { b.tabIndex = on ? 0 : -1; }); });
    [].forEach.call(this.dots.children, function (b, i) { b.className = i === k ? 'on' : Math.abs(i - k) > 2 ? 'far' : ''; if (i === k) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); b.tabIndex = Math.abs(i - k) > 3 ? -1 : 0; });
    var vis = Math.min(7, this.n); this.dots.parentNode.style.width = vis * 24 + 'px'; this.dots.style.transform = 'translateX(' + -24 * clamp(k - 3, 0, this.n - vis) + 'px)';
    this.stage.setAttribute('aria-label', this.name(this.items[k])); this.sndUi(); this.stageH();
  };
  P.run = function () {
    var me = this, last = 0; if (this.raf) return;
    this.raf = requestAnimationFrame(function f(now) {
      var dt = Math.min(.12, last ? (now - last) / 1000 : .016), k = Math.ceil(dt / .008); last = now; dt /= k;
      if (!me.held) while (k--) { me.v += ((me.to - me.pos) * 150 - me.v * 23) * dt; me.pos += me.v * dt; }
      if (!me.held && Math.abs(me.to - me.pos) < .002 && Math.abs(me.v) < .02) { me.pos = me.to = me.cur(); me.v = 0; me.raf = 0; me.draw(); me.settle(); return; }
      me.draw(); me.raf = requestAnimationFrame(f);
    });
  };
  P.move = function (to) { this.to = to = this.lim(to); this.mark(); if (this.live !== this.cur()) this.stop(); if (calm.matches) { this.pos = this.to = this.cur(); this.v = 0; this.draw(); this.settle(); } else this.run(); };
  P.step = function (k) { this.move(Math.round(this.to) + k); };
  P.go = function (i) { this.move(Math.round(this.to) + this.near(i, Math.round(this.to))); };
  P.settle = function () {
    if (CLICK || !this.n || !this.seen || document.hidden || this.raf || this.held || this.box || calm.matches) return;
    var i = this.cur(); if (this.live !== i) { this.stop(); this.live = i; } this.start(i);
  };
  P.start = function (i) { var v = this.vids[i]; if (!v.getAttribute('src')) { v.preload = 'auto'; v.src = this.src(this.items[i]); } var p = v.play(); if (p && p.catch) p.catch(function () {}); };
  P.stop = function () {   // ролик ушёл из центра: пауза и обложка; недокачанный — обрываем загрузку
    var i = this.live, v = this.vids && this.vids[i]; this.live = -1; if (!v) return; v.pause(); v.muted = true; this.cards[i].classList.remove('run'); this.sndUi();
    try { var b = v.buffered; if (!(b.length && v.duration && b.end(b.length - 1) >= v.duration - .3)) { v.removeAttribute('src'); v.load(); } } catch (e) {}
  };
  P.sound = function (on) { var i = this.cur(), v = this.vids[i]; if (this.live !== i) { this.stop(); this.live = i; } if (on) { v.muted = false; v.volume = 1; try { v.currentTime = 0; } catch (e) {} } else v.muted = true; this.start(i); this.sndUi(); };
  P.sndUi = function () { var c = this.cards[this.cur()], on = !this.vids[this.cur()].muted, b = c.querySelector('.fl-snd'); this.cards.forEach(function (x) { x.classList.remove('loud'); }); c.classList.toggle('loud', on); b.innerHTML = on ? IC.snd : IC.mute; b.setAttribute('aria-label', on ? this.t.off : this.t.on); b.setAttribute('aria-pressed', on); };
  P.open = function () {   // полный ролик со звуком и панелью управления
    var me = this, x = this.items[this.cur()], back = document.activeElement, d = document.createElement('dialog'); if (this.box) return; this.box = d; this.stop();
    d.className = 'reel-box' + (x.tall ? ' tall' : ''); d.setAttribute('aria-label', this.name(x)); d.innerHTML = '<button type="button" aria-label="' + this.t.close + '">×</button><video controls autoplay playsinline></video>';
    var v = d.querySelector('video'); v.src = this.src(x); v.poster = x.poster || this.src(x).replace(/\.mp4.*$/, '.webp'); document.body.appendChild(d); d.showModal();
    var p = v.play(); if (p && p.catch) p.catch(function () {});
    d.addEventListener('click', function (e) { if (e.target !== v) d.close(); }); d.addEventListener('close', function () { v.pause(); v.removeAttribute('src'); v.load(); d.remove(); me.box = null; if (back && back.focus) back.focus({ preventScroll: true }); me.settle(); });
  };
  P.drag = function () {
    var me = this, st = this.stage, x0, y0, p0, lx, lt, vx, id = null, on = false;
    st.addEventListener('pointerdown', function (e) { if (e.button || id !== null) return; id = e.pointerId; x0 = lx = e.clientX; y0 = e.clientY; lt = e.timeStamp; vx = 0; on = false; });
    st.addEventListener('pointermove', function (e) {
      if (e.pointerId !== id) return; var dx = e.clientX - x0;
      if (!on) { if (Math.abs(dx) < 7 || Math.abs(dx) < Math.abs(e.clientY - y0)) return; on = me.held = true; p0 = me.pos; x0 = e.clientX; dx = 0; try { st.setPointerCapture(id); } catch (x) {} me.stop(); }
      var k = me.size[me.cur()][0] * .8, dt = e.timeStamp - lt; if (dt > 0) { vx = lerp(vx, -(e.clientX - lx) / k / dt * 1000, .5); lx = e.clientX; lt = e.timeStamp; }
      me.pos = me.to = me.lim(p0 - dx / k); me.mark(); me.run(); });
    var end = function (e) { if (e.pointerId !== id) return; id = null; if (!on) return; on = false; me.held = false; me.skip = Date.now(); if (e.timeStamp - lt > 90) vx = 0; me.v = vx; var go = Math.round(me.pos + clamp(vx * .16, -1, 1)), was = Math.round(p0), dp = me.pos - p0;
      if (go === was && Math.abs(dp) > .15 && vx * dp >= 0) go = was + (dp > 0 ? 1 : -1);   // короткого движения пальцем хватает на одну карточку
      me.move(go); };
    st.addEventListener('pointerup', end); st.addEventListener('pointercancel', end);
    st.addEventListener('click', function (e) { if (Date.now() - (me.skip || 0) < 80) return; var c = e.target.closest('[data-i]'); if (!c) return; var i = +c.dataset.i; if (i !== me.cur()) return me.go(i);
      if (!c.classList.contains('run')) { me.stop(); me.live = i; me.start(i); } else me.open(); });   // стоит (автозапуск запрещён) — запускаем; идёт — открываем целиком
    var sum = 0, lock = 0; st.addEventListener('wheel', function (e) { if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return; e.preventDefault(); var now = Date.now(); if (now < lock) return; sum += e.deltaX; if (Math.abs(sum) > 40) { me.step(sum > 0 ? 1 : -1); sum = 0; lock = now + 380; } }, { passive: false });
  };
  window.Films = { F: F, mount: function (el, items, lang) { var f = el._fl || (el._fl = new F(el, items)); f.lang(lang); return f; } };
})();
