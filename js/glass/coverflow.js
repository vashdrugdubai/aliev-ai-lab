/* 22.12 Карусель шаблонов Cover Flow (прототип, ждёт «ок» автора). Чистый JS + CSS 3D transforms.
   CoverFlow.mount(el, items, {lang, onOpen}): items — {id, name, price (html), model, sec, tag, video, img, ratio (ширина/высота)}.
   Для роликов со звуком: {wide: true, sound: {on, off}} — карточки 16:9, кнопка на панели включает звук центрального ролика.
   Ролик грузится и играет только у центральной карточки и только пока карусель на экране; у боковых — обложка. */
(function () {
  if (window.CoverFlow) return;
  var T = {
    ru: { reg: 'Шаблоны студии', prev: 'Предыдущий шаблон', next: 'Следующий шаблон', go: 'Попробовать', show: 'Показать шаблон' },
    ky: { reg: 'Студиянын шаблондору', prev: 'Мурунку шаблон', next: 'Кийинки шаблон', go: 'Сынап көрүү', show: 'Шаблонду көрсөтүү' },
    en: { reg: 'Studio templates', prev: 'Previous template', next: 'Next template', go: 'Try it', show: 'Show template' }
  };
  var CLOCK = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="8" cy="8" r="6"/><path d="M8 4.8V8l2.2 1.5"/></svg>';
  var chev = function (d) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + d + '"/></svg>'; };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); };
  var lerp = function (a, b, t) { return a + (b - a) * t; };
  var calm = matchMedia('(prefers-reduced-motion: reduce)');

  function mark() { document.documentElement.classList.toggle('cf-seen', [].some.call(document.querySelectorAll('.cf'), function (e) { return e._cf && e._cf.pv; })); }   // на телефоне Домовой не закрывает кнопку
  function CF(el, items, o) {
    var me = this, n = items.length, t = T[o.lang] || T.ru;
    this.el = el; this.items = items; this.o = o; this.n = n; this.pos = 0; this.to = 0; this.v = 0; this.seen = false; this.live = -1; this.dead = false;
    el.className = 'cf'; el.style.height = ''; el.setAttribute('role', 'region'); el.setAttribute('aria-roledescription', 'carousel'); el.setAttribute('aria-label', o.label || t.reg);
    el.innerHTML = '<div class="cf-amb"></div><div class="cf-amb"></div><div class="cf-stage" tabindex="0">' + items.map(function (x, i) {
      return '<div class="cf-card" data-k="' + i + '"><img alt="" decoding="async" draggable="false" data-img="' + esc(x.img) + '">' +
        (x.video ? '<video muted playsinline webkit-playsinline loop preload="none" disablepictureinpicture tabindex="-1" aria-hidden="true"></video>' : '') +
        '<div class="cf-chips"><span>' + CLOCK + esc(x.sec) + '</span>' + (x.tag ? '<span>' + esc(x.tag) + '</span>' : '') + '</div><div class="cf-shade"></div></div>'; }).join('') +
      '</div><div class="cf-panel gl"><div class="cf-info" aria-live="polite"><div class="cf-name"></div><div class="cf-meta"></div></div><button type="button" class="cf-go">' + (o.sound ? o.sound.on : t.go) + '</button></div>' +
      '<div class="cf-hud"><button type="button" class="cf-arr gl" aria-label="' + t.prev + '">' + chev('M14.5 5.5 8 12l6.5 6.5') + '</button><div class="cf-nodes gl">' +
      items.map(function (x, i) { return '<button type="button" class="cf-node" data-n="' + i + '" aria-label="' + t.show + ': ' + esc(x.name) + '"><i></i></button>'; }).join('') +
      '</div><button type="button" class="cf-arr gl" aria-label="' + t.next + '">' + chev('M9.5 5.5 16 12l-6.5 6.5') + '</button></div>';
    var q = function (s) { return el.querySelector(s); };
    this.stage = q('.cf-stage'); this.cards = [].slice.call(el.querySelectorAll('.cf-card')); this.nodes = [].slice.call(el.querySelectorAll('.cf-node'));
    this.amb = [].slice.call(el.querySelectorAll('.cf-amb')); this.panel = q('.cf-panel');
    this.shades = this.cards.map(function (c) { return c.querySelector('.cf-shade'); }); this.vids = this.cards.map(function (c) { return c.querySelector('video'); });
    this.vids.forEach(function (v, i) { if (!v) return;
      v.muted = true;
      v.addEventListener('playing', function () { if (i === me.live) v.classList.add('on'); });
      v.addEventListener('timeupdate', function () { if (i === me.live && v.duration) me.nodes[i].style.setProperty('--p', (v.currentTime / v.duration).toFixed(3)); }); });
    var arr = el.querySelectorAll('.cf-arr');
    arr[0].addEventListener('click', function () { me.step(-1); }); arr[1].addEventListener('click', function () { me.step(1); });
    this.nodes.forEach(function (b, i) { b.addEventListener('click', function () { me.go(i); }); });
    this.goB = q('.cf-go'); if (o.sound) this.goB.classList.add('cf-snd'); this.goB.addEventListener('click', function () { me.open(me.cur()); });
    this.stage.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') me.step(-1); else if (e.key === 'ArrowRight') me.step(1); else if (e.key === 'Enter') me.open(me.cur()); else return; e.preventDefault(); });
    this.drag(); this.layout(); this.panelFor(0, true);
    this.ro = new ResizeObserver(function () { if (el.clientWidth !== me.W) me.layout(); }); this.ro.observe(el);
    this.io = new IntersectionObserver(function (es) { es.forEach(function (e) {
      if (e.target === me.panel) { me.pv = e.isIntersecting; return mark(); }
      me.seen = e.isIntersecting && e.intersectionRatio >= .35; me.seen ? me.settle() : me.stop(); }); }, { threshold: [0, .35] });
    this.io.observe(this.stage); this.io.observe(this.panel);
    this.onVis = function () { document.hidden ? me.stop() : me.settle(); }; document.addEventListener('visibilitychange', this.onVis);
  }
  var P = CF.prototype;
  P.cur = function () { return ((Math.round(this.to) % this.n) + this.n) % this.n; };
  P.open = function (i) { if (!this.o.sound) return this.o.onOpen(this.items[i].id); this.sound(this.vids[i].muted); };
  P.sound = function (on) { var v = this.vids[this.cur()]; if (!v || !this.o.sound) return; if (on && this.live !== this.cur()) this.settle(); if (on && v.muted) { try { v.currentTime = 0; } catch (e) {} } v.muted = !on; this.goB.textContent = on ? this.o.sound.off : this.o.sound.on; this.goB.setAttribute('aria-pressed', on ? 'true' : 'false'); };
  P.near = function (i, p) { var n = this.n, d = (i - p) % n; if (d > n / 2) d -= n; if (d < -n / 2) d += n; return d; };   // кратчайшее расстояние по кругу
  P.layout = function () {
    var me = this, W = this.W = this.el.clientWidth; if (!W) return;
    var ph = this.ph = W <= 720, H = Math.round(ph ? Math.min(420, innerHeight * .48, W * 1.08) : Math.max(380, Math.min(560, innerHeight * .56)));
    var ww = this.o.wide ? (ph ? W - 60 : Math.min(800, W * .52, innerHeight * .56 * 16 / 9)) : Math.min(W - 32, H * 1.3); if (this.o.wide) H = Math.round(ww * 9 / 16);
    this.pw = this.o.wide ? ww * .75 : H * 9 / 16; this.H = H; this.stage.style.height = H + (ph ? 14 : 24) + 'px';
    // рамка всегда по пропорциям самого ролика — без обрезки и полос (правило автора 14.12)
    this.w = this.items.map(function (x, i) { var r = x.ratio || 9 / 16, w = r < 1 ? H * r : ww, h = w / r, c = me.cards[i];
      c.style.width = w + 'px'; c.style.height = h + 'px'; c.style.margin = -h / 2 + 'px 0 0 ' + -w / 2 + 'px'; return w; });
    this.draw();
  };
  P.draw = function () {
    var ph = this.ph, n = this.n, A = ph ? 56 : 50, cos = Math.cos(A * Math.PI / 180), f = Math.floor(this.pos), m = function (k) { return ((k % n) + n) % n; };
    var cw = lerp(this.w[m(f)], this.w[m(f + 1)], this.pos - f), far = ph ? 1.55 : Math.min(3.6, n / 2 - .05), seenN = ph ? 1.05 : far - .8;
    for (var i = 0; i < n; i++) {
      var d = this.near(i, this.pos), a = Math.abs(d), s = d < 0 ? -1 : 1, c = this.cards[i], t = Math.min(a, 1), w = this.w[i];
      if (a >= far) { if (c.style.visibility !== 'hidden') c.style.visibility = 'hidden'; continue; }
      var side = (ph ? .8 : .84) * Math.min(1, this.pw * 1.35 / w), sc = lerp(1, side, t) * (1 - Math.max(0, a - 1) * .07), proj = w * side * cos / 2;
      var x1 = cw / 2 + proj + (ph ? -2 : 26); x1 = Math.min(x1, (this.W / 2 - (ph ? 8 : 20)) * (1 - w * side * Math.sin(A * Math.PI / 180) / 3000) - w * side * cos / 2);   // соседние карточки целиком на экране
      var x = s * (a <= 1 ? x1 * a : x1 + (a - 1) * this.pw * (ph ? .3 : .56));
      c.style.visibility = 'visible'; c.style.zIndex = 100 - Math.round(a * 10);
      c.style.transform = 'translate3d(' + x.toFixed(2) + 'px,0,0) rotateY(' + (-s * t * A).toFixed(2) + 'deg) scale(' + sc.toFixed(4) + ')';
      c.style.opacity = a <= seenN ? 1 : Math.max(0, 1 - (a - seenN) / (far - seenN)).toFixed(3);
      c.children[c.children.length - 2].style.opacity = Math.max(0, 1 - a * 1.6).toFixed(2);   // подписи — только у центральной
      this.shades[i].style.opacity = Math.min(.72, t * .34 + Math.max(0, a - 1) * .16).toFixed(3);
      var im = c.firstChild; if (im.dataset.img) { im.src = im.dataset.img; im.removeAttribute('data-img'); }
    }
  };
  P.run = function () {
    var me = this; if (this.raf) return; this.last = 0;
    this.raf = requestAnimationFrame(function f(now) {
      if (me.dead) return;
      var dt = Math.min(.12, me.last ? (now - me.last) / 1000 : .016), k = Math.ceil(dt / .008); me.last = now; dt /= k;   // мелкие шаги: на слабом телефоне кадров меньше, но время то же
      if (!me.held) while (k--) { me.v += ((me.to - me.pos) * 150 - me.v * 22) * dt; me.pos += me.v * dt; }
      if (!me.held && Math.abs(me.to - me.pos) < .002 && Math.abs(me.v) < .02) { me.pos = me.to = me.cur(); me.v = 0; me.raf = 0; me.draw(); me.settle(); return; }
      me.draw(); me.raf = requestAnimationFrame(f);
    });
  };
  P.move = function (to) { this.to = to; this.panelFor(this.cur()); if (this.live !== this.cur()) this.stop(); if (calm.matches) { this.pos = this.to = this.cur(); this.v = 0; this.draw(); this.settle(); } else this.run(); };
  P.step = function (k) { this.move(Math.round(this.to) + k); };
  P.go = function (i) { this.move(Math.round(this.to) + this.near(i, Math.round(this.to))); };
  P.panelFor = function (i, now) {
    var me = this, x = this.items[i]; if (this.shown === i) return; this.shown = i;
    this.nodes.forEach(function (b, k) { b.classList.toggle('on', k === i); b.style.setProperty('--p', 0); if (k === i) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
    this.cards.forEach(function (c, k) { c.classList.toggle('is-on', k === i); });
    var a = this.amb[0].classList.contains('on') ? 1 : 0; this.amb[a].style.backgroundImage = 'url("' + x.img + '")'; this.amb[a].classList.add('on'); this.amb[1 - a].classList.remove('on');
    var fill = function () { me.panel.querySelector('.cf-name').textContent = x.name; me.panel.querySelector('.cf-meta').innerHTML = (x.price ? '<span>' + x.price + '</span>' : '') + (x.model ? '<span class="cf-mdl"><i></i>' + esc(x.model) + '</span>' : ''); me.panel.classList.remove('sw'); };
    clearTimeout(this.pt); if (now) fill(); else { this.panel.classList.add('sw'); this.pt = setTimeout(fill, 150); }
  };
  P.settle = function () {   // остановились: играет только центральный ролик
    var i = this.cur(), v = this.vids[i]; if (this.dead || !this.seen || document.hidden || this.raf || this.held) return;
    if (this.live !== i) { this.stop(); this.live = i; }
    if (!v) return; if (!v.getAttribute('src')) { v.preload = 'auto'; v.src = this.items[i].video; }
    var p = v.play(); if (p && p.catch) p.catch(function () {});
  };
  P.stop = function () {   // ролик ушёл из центра: пауза, обложка; недокачанный — обрываем загрузку
    var v = this.vids[this.live]; this.live = -1; if (!v) return; v.pause(); v.classList.remove('on'); if (this.o.sound) { v.muted = true; this.goB.textContent = this.o.sound.on; this.goB.setAttribute('aria-pressed', 'false'); }
    try { var b = v.buffered; if (!(b.length && v.duration && b.end(b.length - 1) >= v.duration - .3)) { v.removeAttribute('src'); v.load(); } } catch (e) {}
  };
  P.drag = function () {
    var me = this, st = this.stage, x0, y0, p0, lx, lt, vx, id = null, on = false;
    st.addEventListener('pointerdown', function (e) { if (e.button || id !== null) return; id = e.pointerId; x0 = lx = e.clientX; y0 = e.clientY; lt = e.timeStamp; vx = 0; on = false; });
    st.addEventListener('pointermove', function (e) {
      if (e.pointerId !== id) return; var dx = e.clientX - x0;
      if (!on) { if (Math.abs(dx) < 7 || Math.abs(dx) < Math.abs(e.clientY - y0)) return; on = me.held = true; p0 = me.pos; x0 = e.clientX; dx = 0; st.classList.add('drag'); try { st.setPointerCapture(id); } catch (x) {} me.stop(); }
      var k = me.pw * (me.ph ? .8 : .7), dt = e.timeStamp - lt; if (dt > 0) { vx = lerp(vx, -(e.clientX - lx) / k / dt * 1000, .5); lx = e.clientX; lt = e.timeStamp; }
      me.pos = p0 - dx / k; me.to = me.pos; me.panelFor(me.cur()); me.run();
    });
    var end = function (e) { if (e.pointerId !== id) return; id = null; if (!on) return; on = false; me.held = false; st.classList.remove('drag'); me.skip = Date.now();
      if (e.timeStamp - lt > 90) vx = 0; me.v = vx; me.move(Math.round(me.pos + Math.max(-2, Math.min(2, vx * .16)))); };
    st.addEventListener('pointerup', end); st.addEventListener('pointercancel', end);
    st.addEventListener('click', function (e) { if (Date.now() - (me.skip || 0) < 80) return; var c = e.target.closest('.cf-card'); if (!c) return; var i = +c.dataset.k; i === me.cur() ? me.open(i) : me.go(i); });
    // тачпад: горизонтальная прокрутка листает по одной карточке
    var sum = 0, lock = 0; st.addEventListener('wheel', function (e) { if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return; e.preventDefault(); var now = Date.now(); if (now < lock) return; sum += e.deltaX; if (Math.abs(sum) > 40) { me.step(sum > 0 ? 1 : -1); sum = 0; lock = now + 380; } }, { passive: false });
  };
  P.destroy = function () { this.stop(); this.dead = true; this.ro.disconnect(); this.io.disconnect(); clearTimeout(this.pt); document.removeEventListener('visibilitychange', this.onVis); this.pv = false; mark(); };

  window.CoverFlow = { mount: function (el, items, o) {
    var key = JSON.stringify([o.lang, items]); if (el._cf && el._cfKey === key) return el._cf;   // список не изменился — не перерисовываем
    var at = el._cf ? el._cf.items[el._cf.cur()].id : null; if (el._cf) el._cf.destroy();
    el._cf = null; if (!items.length) { el.innerHTML = ''; return null; }
    el._cfKey = key; var cf = el._cf = new CF(el, items, o), k = items.findIndex(function (x) { return x.id === at; });
    if (k > 0) { cf.pos = cf.to = k; cf.panelFor(k, true); cf.draw(); } return cf; } };
})();
