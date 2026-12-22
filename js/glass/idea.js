/* 22.12 (автор): блок «Одна идея — бесконечно возможностей» в студии, вместо «Ваша история любви в 90-х».
   Зал и зритель — картинки idea-hall.webp и idea-man.webp (из макета автора), на экране — наши видео.
   Видео в блоке одно на все форматы: при смене прежнее останавливается и выгружается, поэтому играть может только выбранное. */
(function () {
  var W = 1672, H = 941, SW = 900, SH = 383;                          // размеры макета и плоского экрана
  var QUAD = [[632, 171], [1513, 49], [1523, 452], [631, 456]];       // углы экрана на картинке зала
  var IC = {
    film: '<path d="M4 10h16v9.500a1.500 1.500 0 0 1-1.500 1.500h-13A1.500 1.500 0 0 1 4 19.500zM4 10l-.7-3.200L18.900 3.300l.8 3.300zM8 9l1.400-3.600M13 7.900l1.400-3.600M10.500 13.500v4l3.500-2z"/>',
    anim: '<path d="M12 3.500l1.700 4.800 4.800 1.700-4.800 1.700L12 16.500l-1.700-4.800L5.500 10l4.800-1.700zM18.500 15l.8 2.200 2.200.8-2.200.8-.8 2.200-.8-2.200-2.200-.8 2.200-.8zM5 16v3M3.500 17.500h3"/>',
    ad: '<path d="M4 10v4a1 1 0 0 0 1 1h3l8 4V5L8 9H5a1 1 0 0 0-1 1zM8 15l1.200 4.500M19 9.500a4 4 0 0 1 0 5"/>',
    fant: '<circle cx="12" cy="12" r="5"/><path d="M7.600 9.700C4.500 9.900 2.500 10.700 2.500 12c0 1.900 4.300 3.300 9.500 3.300s9.500-1.400 9.500-3.300c0-1.300-2-2.100-5.100-2.300M19 3.500v3M17.500 5h3"/>'
  };
  var ITEMS = [
    { k: 'film', video: '/media/film/pismo.mp4', y: '14%' },
    { k: 'anim', video: '/previews/ar/ozhivshaya.mp4', y: '46%' },
    { k: 'ad', video: '/media/film/remen.mp4', y: '17%' },
    { k: 'fant', video: '/media/film/saki.mp4', y: '30%' }
  ];
  var T = {
    ru: { eye: 'Одна идея —', h: 'Бесконечно<br>возможностей', go: 'Попробовать идею', on: 'Включить звук', off: 'Выключить звук', fs: 'На весь экран', pl: 'Смотреть', ps: 'Пауза', prev: 'Предыдущий формат', next: 'Следующий формат',
      film: ['Фильм', 'Письмо', 'Превратите личную историю, идею или воспоминание в фильм, анимацию, рекламу или арт-проект с помощью AI.'],
      anim: ['Анимация', 'Ожившая картина', 'Оживите картину, рисунок или детскую фантазию: герои начнут двигаться и проживут свою историю.'],
      ad: ['Реклама', 'Пристегнись', 'Расскажите о своём деле, товаре или важной мысли коротким роликом с героем и сюжетом.'],
      fant: ['Фантастика', 'Саки и пришельцы', 'Придумайте мир, которого нет: другая эпоха, пришельцы, легенды. AI покажет его как кино.'] },
    ky: { eye: 'Бир идея —', h: 'Чексиз<br>мүмкүнчүлүктөр', go: 'Идеяны сынап көрүү', on: 'Үндү күйгүзүү', off: 'Үндү өчүрүү', fs: 'Толук экран', pl: 'Көрүү', ps: 'Тыныгуу', prev: 'Мурунку формат', next: 'Кийинки формат',
      film: ['Фильм', 'Кат', 'Жеке окуяңызды, идеяңызды же эскерүүңүздү AI жардамы менен фильмге, анимацияга, жарнамага же арт-долбоорго айлантыңыз.'],
      anim: ['Анимация', 'Жанданган сүрөт', 'Картинаны, сүрөттү же балалык кыялды жандандырыңыз: каармандар кыймылдап, өз окуясын баштан өткөрөт.'],
      ad: ['Жарнама', 'Курду тагын', 'Ишиңиз, товарыңыз же маанилүү ой жөнүндө каарманы жана сюжети бар кыска ролик менен айтып бериңиз.'],
      fant: ['Фантастика', 'Сактар жана келгиндер', 'Жок дүйнөнү ойлоп табыңыз: башка доор, келгиндер, уламыштар. AI аны кинодой көрсөтөт.'] },
    en: { eye: 'One idea —', h: 'Endless<br>possibilities', go: 'Try your idea', on: 'Sound on', off: 'Sound off', fs: 'Full screen', pl: 'Play', ps: 'Pause', prev: 'Previous format', next: 'Next format',
      film: ['Film', 'The letter', 'Turn a personal story, an idea or a memory into a film, an animation, an ad or an art project with AI.'],
      anim: ['Animation', 'The living painting', 'Bring a painting, a drawing or a childhood fantasy to life: the characters move and live their own story.'],
      ad: ['Advertising', 'Buckle up', 'Tell people about your business, product or an important message in a short video with a hero and a plot.'],
      fant: ['Sci-fi', 'The Saka and the visitors', 'Imagine a world that does not exist: another era, visitors, legends. AI shows it like cinema.'] }
  };
  var svg = function (p, f) { return '<svg viewBox="0 0 24 24" fill="' + (f ? 'currentColor' : 'none') + '" stroke="' + (f ? 'none' : 'currentColor') + '" stroke-width="1.700" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>'; };
  var PLAY = svg('<path d="M8 5.200v13.600a.8.800 0 0 0 1.200.7l10.600-6.800a.8.800 0 0 0 0-1.400L9.200 4.500a.8.800 0 0 0-1.200.7z"/>', 1), PAUSE = svg('<path d="M7 5h3.500v14H7zM13.500 5H17v14h-3.500z"/>', 1);
  var SND = { on: svg('<path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM15.500 9a4 4 0 0 1 0 6M18 6.500a7.500 7.500 0 0 1 0 11"/>'), off: svg('<path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM16 9.500l5 5M21 9.500l-5 5"/>') };

  // плоский прямоугольник SW×SH -> четырёхугольник экрана
  function quad(q) {
    var x0 = q[0][0], y0 = q[0][1], x1 = q[1][0], y1 = q[1][1], x2 = q[2][0], y2 = q[2][1], x3 = q[3][0], y3 = q[3][1];
    var dx1 = x1 - x2, dx2 = x3 - x2, dx3 = x0 - x1 + x2 - x3, dy1 = y1 - y2, dy2 = y3 - y2, dy3 = y0 - y1 + y2 - y3, d = dx1 * dy2 - dx2 * dy1;
    var g = (dx3 * dy2 - dx2 * dy3) / d, h = (dx1 * dy3 - dx3 * dy1) / d;
    return 'matrix3d(' + [(x1 - x0 + g * x1) / SW, (y1 - y0 + g * y1) / SW, 0, g / SW, (x3 - x0 + h * x3) / SH, (y3 - y0 + h * y3) / SH, 0, h / SH, 0, 0, 1, 0, x0, y0, 0, 1].map(function (n) { return +n.toFixed(8); }).join(',') + ')';
  }

  function mount(el, lang, opt) {
    if (el._idea) { if (el._idea.lang === lang) return; el._idea.off(); }
    var t = T[lang] || T.ru, cur = 0, seen = false, held = false, loud = false;
    el.innerHTML = '<section class="ideah" aria-label="' + (t.eye + ' ' + t.h.replace('<br>', ' ')) + '"><div class="id-win"><div class="id-stage">' +
      '<i class="id-hall"></i><div class="id-scr"><video muted loop playsinline webkit-playsinline preload="none"></video><img class="id-b" alt="" decoding="async"><span></span></div><i class="id-man"></i></div>' +
      '<button class="id-hit" type="button"></button></div>' +
      '<div class="id-tx"><p class="id-eye">' + svg(IC.film) + '<span>' + t.eye + '</span></p><h2>' + t.h + '</h2><p class="id-lead"></p>' +
      '<button class="id-go" type="button"><i>' + PLAY + '</i><span>' + t.go + '</span><b aria-hidden="true">→</b></button></div>' +
      '<div class="id-bar"><p><b></b><span></span></p><button class="id-snd" type="button"></button><button class="id-fs" type="button" aria-label="' + t.fs + '">' + svg('<path d="M4 9V5a1 1 0 0 1 1-1h4M15 4h4a1 1 0 0 1 1 1v4M20 15v4a1 1 0 0 1-1 1h-4M9 20H5a1 1 0 0 1-1-1v-4"/>') + '</button></div>' +
      '<div class="id-row"><button class="id-ar l" type="button" aria-label="' + t.prev + '">' + svg('<path d="M14.500 6l-6 6 6 6"/>') + '</button><div class="id-cards">' +
      ITEMS.map(function (x, i) { return '<button type="button" class="id-c" data-i="' + i + '"><img loading="lazy" decoding="async" alt="" src="/media/idea/' + x.k + '-s.webp"><span>' + svg(IC[x.k]) + t[x.k][0] + '</span></button>'; }).join('') +
      '</div><button class="id-ar r" type="button" aria-label="' + t.next + '">' + svg('<path d="M9.500 6l6 6-6 6"/>') + '</button></div><div class="id-dots" aria-hidden="true">' + ITEMS.map(function () { return '<i></i>'; }).join('') + '</div></section>';
    var root = el.firstChild, q = function (s) { return root.querySelector(s); }, all = function (s) { return [].slice.call(root.querySelectorAll(s)); };
    var win = q('.id-win'), stage = q('.id-stage'), scr = q('.id-scr'), v = q('video'), B = q('.id-b'), hit = q('.id-hit'), snd = q('.id-snd'), cards = all('.id-c'), dots = all('.id-dots i');
    scr.style.transform = quad(QUAD);

    function fit() {                                                   // телефон и планшет: окно на зрителя и экран, компьютер: весь зал
      var w = root.clientWidth; if (!w) return;
      var pc = w >= 1060, x0 = pc ? 0 : 596, y0 = pc ? 0 : 26, u = w / (pc ? W : 962);
      root.classList.toggle('pc', pc); root.style.setProperty('--u', u);
      win.style.height = (pc ? H : 650) * u + 'px'; stage.style.transform = 'scale(' + u + ') translate(' + -x0 + 'px,' + -y0 + 'px)';
    }
    function ui() {
      var p = !v.paused; root.classList.toggle('play', p); hit.innerHTML = p ? '' : '<i>' + PLAY + '</i>'; hit.setAttribute('aria-label', p ? t.ps : t.pl);
      snd.innerHTML = v.muted ? SND.off : SND.on; snd.setAttribute('aria-label', v.muted ? t.on : t.off); snd.classList.toggle('on', !v.muted);
    }
    function play() {
      if (!seen || held) return; var x = ITEMS[cur];
      if (v.getAttribute('src') !== x.video) { v.setAttribute('src', x.video); v.load(); }
      v.muted = !loud;
      var p = v.play(); if (p) p.catch(function (e) { if (e && e.name === 'NotAllowedError' && !v.muted) { v.muted = true; loud = false; v.play().catch(function () {}); } ui(); });
    }
    function show(i, first) {
      cur = (i + ITEMS.length) % ITEMS.length; var x = ITEMS[cur], s = t[x.k], src = '/media/idea/' + x.k + '.webp';
      v.pause(); if (!first) { v.removeAttribute('src'); v.load(); }
      B.classList.remove('hide'); B.style.objectPosition = v.style.objectPosition = '50% ' + x.y;
      if (seen) B.src = src; B._s = src;
      cards.forEach(function (c, n) { c.classList.toggle('on', n === cur); c.setAttribute('aria-pressed', n === cur); }); dots.forEach(function (d, n) { d.classList.toggle('on', n === cur); });
      q('.id-bar b').textContent = s[0]; q('.id-bar span').textContent = lang === 'en' ? '“' + s[1] + '”' : '«' + s[1] + '»';
      var l = q('.id-lead'); l.textContent = s[2]; if (!first) { l.classList.remove('in'); void l.offsetWidth; l.classList.add('in'); scr.classList.remove('flip'); void scr.offsetWidth; scr.classList.add('flip'); }
      held = false; ui(); play();
    }
    v.addEventListener('playing', function () { B.classList.add('hide'); ui(); }); v.addEventListener('pause', ui); v.addEventListener('volumechange', function () { if (document.fullscreenElement === v || v.webkitDisplayingFullscreen) loud = !v.muted; ui(); });
    hit.addEventListener('click', function () { if (drag) return; if (v.paused) { held = false; play(); } else { held = true; v.pause(); } });
    snd.addEventListener('click', function () { loud = v.muted; v.muted = !loud; if (v.paused) { held = false; play(); } ui(); });
    q('.id-fs').addEventListener('click', function () {
      held = false; play(); var f = v.requestFullscreen || v.webkitRequestFullscreen;
      if (f) { var r = f.call(v); if (r && r.catch) r.catch(function () {}); } else if (v.webkitEnterFullscreen) { if (v.readyState) v.webkitEnterFullscreen(); else v.addEventListener('loadedmetadata', function () { v.webkitEnterFullscreen(); }, { once: true }); }
    });
    q('.id-go').addEventListener('click', function () { v.pause(); opt.onTry(ITEMS[cur].k); });
    cards.forEach(function (c, n) { c.addEventListener('click', function () { if (n !== cur) show(n); else if (v.paused) { held = false; play(); } }); });
    q('.id-ar.l').addEventListener('click', function () { show(cur - 1); }); q('.id-ar.r').addEventListener('click', function () { show(cur + 1); });
    root.addEventListener('keydown', function (e) { if (e.key === 'ArrowLeft') show(cur - 1); else if (e.key === 'ArrowRight') show(cur + 1); });
    var x0 = null, y0 = 0, drag = false;                               // свайп по экрану и карточкам
    [win, q('.id-cards')].forEach(function (z) {
      z.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; drag = false; }, { passive: true });
      z.addEventListener('touchend', function (e) { if (x0 === null) return; var dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; x0 = null; if (Math.abs(dx) > 44 && Math.abs(dx) > Math.abs(dy) * 1.4) { drag = true; show(cur + (dx < 0 ? 1 : -1)); setTimeout(function () { drag = false; }, 350); } }, { passive: true });
    });
    var near = new IntersectionObserver(function (e) { if (e.some(function (x) { return x.isIntersecting; })) { near.disconnect(); root.classList.add('ready'); if (!B.src) B.src = B._s; } }, { rootMargin: '600px' }); near.observe(root);
    var io = new IntersectionObserver(function (e) { seen = e[e.length - 1].intersectionRatio >= .4; if (seen) { if (!B.src) B.src = B._s; play(); } else if (!(document.fullscreenElement === v || v.webkitDisplayingFullscreen)) v.pause(); }, { threshold: [0, .4, .7] }); io.observe(win);
    var vis = function () { if (document.hidden) v.pause(); else play(); }; document.addEventListener('visibilitychange', vis);
    var ro = new ResizeObserver(fit); ro.observe(root); fit(); show(0, true);
    el._idea = { lang: lang, off: function () { near.disconnect(); io.disconnect(); ro.disconnect(); document.removeEventListener('visibilitychange', vis); v.pause(); v.removeAttribute('src'); v.load(); el._idea = null; } };
  }
  window.IdeaHall = { mount: mount };
})();
