/* 22.12 «И мультики тоже» по второму макету автора: наклонённые карточки стоят дугой, центральная самая большая, в золотой рамке.
   Toons.mount(el, items, lang). items — массив TOONS из index.html: { video, poster, cap, k }, k — разделы через пробел (family, fun, mood).
   Пружина, листание пальцем, звук и окно «целиком» — общие с «Моими роликами» (films.js подключается раньше). Центральный — полный ролик со звуком по кнопке; видимые соседи играют без звука лёгкими копиями 360×640 (x.lite). */
(function () {
  if (window.Toons || !window.Films) return;
  var T = {
    ru: { on: 'Включить звук', off: 'Выключить звук', prev: 'Предыдущий мультик', next: 'Следующий мультик', close: 'Закрыть', all: 'Все мультики', reg: 'Мультики', full: '', f: { family: 'Папа и дочка', fun: 'Смешные', mood: 'Атмосферные' } },
    ky: { on: 'Үндү күйгүзүү', off: 'Үндү өчүрүү', prev: 'Мурунку мультфильм', next: 'Кийинки мультфильм', close: 'Жабуу', all: 'Бардык мультфильмдер', reg: 'Мультфильмдер', full: '', f: { family: 'Ата жана кызы', fun: 'Күлкүлүү', mood: 'Атмосфералуу' } },
    en: { on: 'Sound on', off: 'Sound off', prev: 'Previous cartoon', next: 'Next cartoon', close: 'Close', all: 'All cartoons', reg: 'Cartoons', full: '', f: { family: 'Dad and daughter', fun: 'Funny', mood: 'Atmospheric' } }
  };
  var svg = function (d) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>'; };
  var IC = {
    family: svg('<circle cx="9" cy="7" r="3.500"/><path d="M3 20v-2a6 6 0 0 1 9-5.200"/><circle cx="17" cy="13" r="2.500"/><path d="M12.500 20a4.500 4.500 0 0 1 9 0"/>'),
    fun: svg('<circle cx="12" cy="12" r="9"/><path d="M8 14a4.500 4.500 0 0 0 8 0M9 9.500h.01M15 9.500h.01"/>'),
    mood: svg('<path d="M12 3l2.200 6.300L20.500 12l-6.300 2.500L12 21l-2.200-6.500L3.500 12l6.300-2.700z"/>')
  };
  var KINDS = ['family', 'fun', 'mood'], F = window.Films.F, RAD = Math.PI / 180;
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); };
  var clamp = function (x, a, b) { return Math.max(a, Math.min(b, x)); };
  var has = function (x, k) { return !k || x.k.split(' ').indexOf(k) >= 0; };

  function G(el, all) { F.call(this, el, all); }
  var P = G.prototype = Object.create(F.prototype);
  P.cls = 'fl tn'; P.T = T; P.vis = .1;
  P.build = function (at) {
    var me = this, t = this.t, l = Math.max(0, ['ru', 'ky', 'en'].indexOf(this.l)); this.stop(); cancelAnimationFrame(this.raf); this.raf = 0; this.held = false;
    (this.sv || []).forEach(function (s) { s.pause(); s.removeAttribute('src'); s.load(); }); this.sv = [];
    var it = this.items = this.all.filter(function (x) { return has(x, me.kind); }); this.n = it.length; this.name = function (x) { return x.cap[l]; };
    this.el.setAttribute('aria-label', t.reg); this.el.querySelector('.fl-prev').setAttribute('aria-label', t.prev); this.el.querySelector('.fl-next').setAttribute('aria-label', t.next);
    this.stage.innerHTML = it.map(function (x, i) {
      return '<div class="tn-card" data-i="' + i + '"><div class="tn-in"><div class="tn-pic"><img alt="" decoding="async" draggable="false" data-img="' + esc(x.poster) + '">' +
        '<video class="sv" muted loop playsinline webkit-playsinline preload="none" disablepictureinpicture tabindex="-1" aria-hidden="true"></video>' +
        '<video class="mv" muted loop playsinline webkit-playsinline preload="none" disablepictureinpicture tabindex="-1" aria-hidden="true"></video></div>' +
        '<div class="fl-play">' + this.IC.play + '</div></div><button type="button" class="fl-snd" tabindex="-1">' + this.IC.mute + '</button></div>'; }, this).join('');
    this.cards = [].slice.call(this.stage.children); this.vids = this.cards.map(function (c) { return c.querySelector('.mv'); }); this.sv = this.cards.map(function (c) { return c.querySelector('.sv'); });
    this.cards.forEach(function (c, i) {
      var v = me.vids[i]; v.muted = true;
      v.addEventListener('timeupdate', function () { if (i === me.live && !v.paused && v.currentTime && !c.classList.contains('run')) { c.classList.add('run'); setTimeout(function () { if (c.classList.contains('run')) me.sv[i].pause(); }, 450); } });
      me.sv[i].muted = true; me.sv[i].addEventListener('timeupdate', function () { if (this.currentTime) c.classList.add('srun'); });
      c.querySelector('.fl-snd').addEventListener('click', function (e) { e.stopPropagation(); me.sound(v.muted); });
    });
    // раздел без мультиков не показываем
    var have = KINDS.filter(function (k) { return me.all.some(function (x) { return has(x, k); }); });
    this.tabs.innerHTML = [''].concat(have).map(function (k) { return '<button type="button" data-k="' + k + '" aria-pressed="' + (k === me.kind) + '">' + (k ? IC[k] + esc(t.f[k]) : esc(t.all)) + '</button>'; }).join('');
    if (at < 0) at = 0; else if (!at && this.kind && this.n > 2) at = 1;   // «Все» открываются с первого, в разделе по центру второй: соседи видны с обеих сторон
    this.pos = this.to = clamp(at, 0, this.n - 1); this.v = 0; this.shown = -1; this.layout(); this.mark(); this.settle();
  };
  // 23.12 (автор: «мультики сами должны играть все»): играет каждая карточка, которая видна на экране, при любой ширине окна; за краем, вне экрана и под окном «целиком» — пауза
  P.shows = function (d) { var a = Math.abs(d), w = this.size[0][0], step = this.ph ? 22 : 20; return a < (this.ph ? 2.4 : 3.6) && (a < .5 || Math.sin(a * step * RAD) * w / (step * RAD) + w * .15 - w * .75 < this.W / 2); };
  P.can = function () { return this.sv && this.n && this.W && !window.AAL_CLICK_VIDEO && !matchMedia('(prefers-reduced-motion: reduce)').matches && !(navigator.connection && navigator.connection.saveData); };
  P.warm = function () {   // блок ещё ниже экрана: лёгкие копии видимых карточек качаются заранее, центральная тоже — играет, пока грузится её полный ролик
    if (!this.can()) return; var k = this.cur();
    this.sv.forEach(function (s, i) { if (this.shows(this.near(i, k)) && this.items[i].lite && !s.getAttribute('src')) { s.preload = 'auto'; s.src = this.items[i].lite; } }, this);
  };
  P.sides = function () {
    if (!this.sv || !this.n || window.AAL_CLICK_VIDEO) return;
    var on = this.seen && !document.hidden && !this.box && this.can(), k = this.cur();
    this.sv.forEach(function (s, i) {
      if (!on || !this.shows(this.near(i, k)) || this.cards[i].classList.contains('run')) { s.pause(); return; }
      if (!s.getAttribute('src')) { if (i === k || !this.items[i].lite) return; s.preload = 'auto'; s.src = this.items[i].lite; }   // центральному копия не нужна: сразу грузится полный ролик
      if (s.paused) { var p = s.play(); if (p && p.catch) p.catch(function () {}); }
    }, this);
  };
  P.start = function (i) {   // полный ролик подхватывает с того места, где идёт лёгкая копия
    var v = this.vids[i], s = this.sv[i], fresh = !v.getAttribute('src'); F.prototype.start.call(this, i);
    if (fresh) v.addEventListener('loadedmetadata', function () { if (v.muted && s.currentTime > .3 && s.currentTime < v.duration - 1) try { v.currentTime = s.currentTime; } catch (e) {} }, { once: true });
  };
  P.src = function (x) { return this.box && x.full || F.prototype.src.call(this, x); };   // full — горизонтальный оригинал для окна «целиком», в карточке идёт кадр под её формат
  P.settle = function () { F.prototype.settle.call(this); if (!this.raf && !this.held) this.sides(); };
  P.stop = function () {   // ролик уходит из центра: копия продолжает с того же места
    var i = this.live, v = this.vids && this.vids[i], s = this.sv && this.sv[i];
    if (v && s && s.getAttribute('src') && v.currentTime) try { s.currentTime = v.currentTime; } catch (e) {}
    F.prototype.stop.call(this); this.sides();
  };
  // меньше семи карточек круг не замыкают: стоят от первой до последней
  P.lim = function (p) { return this.n < 7 ? clamp(p, 0, this.n - 1) : p; };
  P.near = function (i, p) { return this.n < 7 ? i - p : F.prototype.near.call(this, i, p); };
  P.layout = function () {
    var W = this.W = this.el.clientWidth; if (!W || !this.n) return; this.ph = W <= 760;
    var h = this.ph ? Math.min(W * .86, innerHeight * .48) : Math.min(W * .335, innerHeight * .5, 560), w = h * (this.ph ? .68 : .71);
    this.size = this.items.map(function () { return [w, h]; }); this.el.classList.toggle('ph', this.ph);
    this.cards.forEach(function (c) { c.style.width = 2 * Math.round(w / 2) + 'px'; c.style.height = 2 * Math.round(h / 2) + 'px'; }); this.stageH(); this.draw();
  };
  P.draw = function () {
    if (!this.W || !this.n) return;
    var w = this.size[0][0], step = this.ph ? 22 : 20, R = w * 1.0 / (step * RAD), per = w * 4.2, far = this.ph ? 2.4 : 3.6;
    for (var i = 0; i < this.n; i++) {
      var c = this.cards[i], d = this.near(i, this.pos), a = Math.abs(d), t = Math.min(a, 1), g = d * step * RAD;
      if (a >= far) { c.style.visibility = 'hidden'; continue; }
      c.style.visibility = 'visible'; c.style.zIndex = 50 - Math.round(a * 10);
      // карточка стоит на барабане: чем дальше от центра, тем глубже и сильнее повёрнута
      c.style.transform = 'translate(-50%,-50%) perspective(' + per.toFixed(0) + 'px) translate3d(' + (Math.sin(g) * R + (d < 0 ? -1 : 1) * t * w * .15).toFixed(1) + 'px,0,' + ((Math.cos(g) - 1) * R - t * w * .32).toFixed(1) + 'px) rotateY(' + (d * step).toFixed(2) + 'deg)';
      c.style.opacity = clamp((far - a) / 1.1, 0, 1); c.style.setProperty('--c', (1 - t).toFixed(3)); c.style.setProperty('--d', clamp((a - .4) * .17, 0, .5).toFixed(3));
      if (this.near1) { var im = c.querySelector('img'); if (im.dataset.img) { im.src = im.dataset.img; im.removeAttribute('data-img'); } }
    }
    this.el.classList.toggle('first', this.n < 7 && this.cur() === 0); this.el.classList.toggle('last', this.n < 7 && this.cur() === this.n - 1);
  };
  window.Toons = { mount: function (el, items, lang) { var f = el._fl || (el._fl = new G(el, items)); f.lang(lang); return f; } };
})();
