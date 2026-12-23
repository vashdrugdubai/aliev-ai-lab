/* 22.12 (автор): STORY EXPLORER — раздел «Другие шаблоны» студии по макету автора.
   Данные и запуск — из студии (renderStory в studio/index.html): список шаблонов, цены, модели и вход в создание прежние.
   Обложки коллекций — ч/б кадры наших роликов (media/story/), количество считается по списку. */
(function () {
  var T = {
    ru: { sub: 'Исследователь<br>историй', d: 'Готовые сценарии и идеи для ваших видео. Выбирайте тему, адаптируйте под себя и создавайте уникальные истории с помощью AI.', tr: 'Смотреть трейлер', col: 'Тематические коллекции', all: 'Смотреть все коллекции', less: 'Свернуть', pop: 'Популярные шаблоны', reset: 'Все шаблоны', found: 'Найдено', more: 'Показать ещё', go: 'Создать', prev: 'Назад', next: 'Дальше', close: 'Закрыть', f: ['Все', 'Видео', 'Анимация', 'Кино', 'Реклама'],
      c: { fam: 'Семейные<br>истории', n90: '90-е', fant: 'Фантастика', hist: 'Исторические<br>сцены', biz: 'Бизнес<br>и реклама' }, n: function (n) { var a = n % 10, b = n % 100; return n + ' ' + (a === 1 && b !== 11 ? 'шаблон' : a > 1 && a < 5 && (b < 12 || b > 14) ? 'шаблона' : 'шаблонов'); } },
    ky: { sub: 'Окуялар<br>изилдөөчүсү', d: 'Видеоңуз үчүн даяр сценарийлер жана идеялар. Теманы тандап, өзүңүзгө ылайыктап, AI жардамы менен кайталангыс окуяларды жаратыңыз.', tr: 'Трейлерди көрүү', col: 'Тематикалык жыйнактар', all: 'Бардык жыйнактар', less: 'Жыйноо', pop: 'Популярдуу шаблондор', reset: 'Бардык шаблондор', found: 'Табылды', more: 'Дагы көрсөтүү', go: 'Жаратуу', prev: 'Артка', next: 'Алдыга', close: 'Жабуу', f: ['Баары', 'Видео', 'Анимация', 'Кино', 'Жарнама'],
      c: { fam: 'Үй-бүлө<br>окуялары', n90: '90-жылдар', fant: 'Фантастика', hist: 'Тарыхый<br>көрүнүштөр', biz: 'Бизнес<br>жана жарнама' }, n: function (n) { return n + ' шаблон'; } },
    en: { sub: 'Find your<br>next story', d: 'Ready-made scripts and ideas for your videos. Choose a theme, make it your own and create unique stories with AI.', tr: 'Watch the trailer', col: 'Themed collections', all: 'See all collections', less: 'Show less', pop: 'Popular templates', reset: 'All templates', found: 'Found', more: 'Show more', go: 'Create', prev: 'Back', next: 'Next', close: 'Close', f: ['All', 'Video', 'Animation', 'Cinema', 'Ads'],
      c: { fam: 'Family<br>stories', n90: 'The 90s', fant: 'Fantasy', hist: 'Historical<br>scenes', biz: 'Business<br>and ads' }, n: function (n) { return n + (n === 1 ? ' template' : ' templates'); } }
  };
  var KINDS = ['', 'video', 'anim', 'film', 'ad'], TRAILER = '/media/shoureel/full.mp4', LITE = '/media/story/v/', TOUCH = matchMedia('(hover: none)').matches;
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var ico = function (p) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.600" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>'; };
  var st = { col: '', kind: '', open: false, page: 1 };                    // выбор живёт между перерисовками студии

  // data: { items: [{id,name,model,sec,price,poster,video,pos,kind,cols,badges}], cols: [[key,label]], q }
  function mount(el, data, lang, opt) {
    var t = T[lang] || T.ru, me = el._story;
    if (!me || me.lang !== lang) { build(el, t, lang); me = el._story; }
    me.data = data; me.opt = opt; me.draw();
  }

  function build(el, t, lang) {
    if (el._story) el._story.off();
    el.innerHTML = '<div class="sx"><div class="sx-hero"><i class="sx-pic" aria-hidden="true"></i><div class="sx-ttl"><h2><span>Story</span><span>Explorer<i>/</i></span></h2><p class="sx-sub">' + t.sub + '</p></div>' +
      '<div class="sx-side"><p>' + t.d + '</p><button type="button" class="sx-tr"><i>' + ico('<path d="M9 6.500v11l8.500-5.500z" fill="currentColor"/>') + '</i>' + t.tr + '</button></div></div>' +
      '<div class="sx-cols"><div class="sx-h"><h3>' + t.col + '</h3><button type="button" class="sx-all"></button></div><div class="sx-rail"><button type="button" class="sx-ar l" aria-label="' + t.prev + '">' + ico('<path d="M15 4l-8 8 8 8"/>') + '</button><div class="sx-strip"></div><button type="button" class="sx-ar r" aria-label="' + t.next + '">' + ico('<path d="M9 4l8 8-8 8"/>') + '</button></div></div>' +
      '<div class="sx-pop"><div class="sx-h"><h3></h3><div class="sx-f" role="group">' + KINDS.map(function (k, i) { return '<button type="button" data-k="' + k + '">' + t.f[i] + '</button>'; }).join('') + '</div></div><p class="sx-now"></p><div class="sx-film"></div><button type="button" class="sx-more"></button></div></div>';
    var root = el.firstChild, q = function (s) { return root.querySelector(s); }, strip = q('.sx-strip'), film = q('.sx-film'), sig = '', sigF = '';
    var me = el._story = { lang: lang, draw: draw, off: function () { ro.disconnect(); near.disconnect(); if (vis) vis.disconnect(); if (pre) pre.disconnect(); el._story = null; } };

    function step() { var w = root.clientWidth; return w >= 1180 ? 12 : w > 760 ? 9 : 8; }
    function draw() {
      var d = me.data, all = d.items, qy = !!d.q; root.classList.toggle('find', qy);
      var cols = d.cols.map(function (c) { return { k: c[0], l: t.c[c[0]] || esc(c[1]), n: all.filter(function (x) { return x.cols.indexOf(c[0]) >= 0; }).length }; }).filter(function (c) { return c.n; });
      if (!qy) {
        if (st.col && !cols.some(function (c) { return c.k === st.col; })) st.col = '';
        var s = JSON.stringify(cols); if (s !== sig) { sig = s; strip.innerHTML = cols.map(function (c) { return '<button type="button" class="sx-c c-' + c.k + '" data-c="' + c.k + '"><span class="sx-cut"><img src="/media/story/' + c.k + '.webp" alt="" loading="lazy" decoding="async"></span><span class="sx-ct"><b>' + c.l + '</b><small>' + t.n(c.n) + '</small></span></button>'; }).join(''); }
      }
      [].forEach.call(strip.children, function (c) { var on = c.dataset.c === st.col; c.classList.toggle('on', on); c.setAttribute('aria-pressed', on); });
      strip.classList.toggle('has', !!st.col); root.classList.toggle('open', st.open); q('.sx-all').innerHTML = (st.open ? t.less : t.all) + ' <span aria-hidden="true">' + (st.open ? '↑' : '→') + '</span>';
      var base = qy || !st.col ? all : all.filter(function (x) { return x.cols.indexOf(st.col) >= 0; }), has = function (k) { return !k || base.some(function (x) { return x.kind === k; }); };
      if (!has(st.kind)) st.kind = '';
      [].forEach.call(root.querySelectorAll('.sx-f button'), function (b) { var k = b.dataset.k; b.classList.toggle('on', k === st.kind); b.setAttribute('aria-pressed', k === st.kind); b.disabled = !has(k); });
      var list = st.kind ? base.filter(function (x) { return x.kind === st.kind; }) : base, cur = cols.filter(function (c) { return c.k === st.col; })[0];
      q('.sx-pop h3').innerHTML = (qy ? t.found : cur ? cur.l.replace('<br>', ' ') : t.pop) + '<i>/</i>';
      q('.sx-now').innerHTML = t.n(list.length) + (cur && !qy ? '<button type="button">× ' + t.reset + '</button>' : '');
      var show = list.slice(0, st.page * step()), left = list.length - show.length;
      var f = JSON.stringify(show); if (f !== sigF) { sigF = f; film.innerHTML = show.map(card).join('') || '<p class="sx-no">' + esc(d.empty) + '</p>'; watch(); }
      var m = q('.sx-more'); m.hidden = left <= 0; m.innerHTML = t.more + ' <small>' + left + '</small>';
      arrows();
    }
    function card(x) {
      return '<button type="button" class="sx-v" data-id="' + x.id + '"><span class="sx-fr"' + (x.pos ? ' style="--y:' + x.pos + '"' : '') + '><img src="' + x.poster + '" alt="" loading="lazy" decoding="async"><video muted loop playsinline preload="none" data-src="' + LITE + x.id + '.mp4" data-full="' + x.video + '"></video>' +
        (x.badges.length ? '<span class="sx-b">' + x.badges.map(function (b) { return '<em>' + esc(b) + '</em>'; }).join('') + '</span>' : '') + '<span class="sx-go">' + t.go + ' →</span></span><b>' + esc(x.name) + '</b><span class="sx-m"><span>' + esc(x.model) + ' · ' + esc(x.sec) + '</span><strong>' + esc(x.price) + '</strong></span></button>';
    }
    // ролик: на компьютере по наведению, на телефоне — одна карточка ближе всего к середине экрана
    // 23.12 (автор: «при наведении не играют или через пару секунд»): лёгкие копии (media/story/v/<id>.mp4, 6 с, без звука) качаются заранее, по две, пока карточка у экрана.
    // Нет копии у нового шаблона — берётся его обычный ролик. Общий наблюдатель студии (wireVideos) эти ролики не трогает
    var playing = null, vis = null, pre = null, tm = 0, seen = [], queue = [], going = [], busy = 0, round = 0, save = navigator.connection && navigator.connection.saveData;
    function load(v) { if (v.getAttribute('src')) return; v.preload = 'auto'; v.src = v.dataset.src; }
    function stop() { if (!playing) return; var v = playing.querySelector('video'); playing.classList.remove('run'); playing = null; v.pause(); try { v.currentTime = 0; } catch (e) {} pump(); }
    function run(c) { if (playing === c) return; stop(); playing = c; if (!c) return; var v = c.querySelector('video'); first(v); load(v); v.onplaying = function () { if (playing === c) c.classList.add('run'); }; v.play().catch(function () {}); }
    // навели на карточку, которая ещё не скачалась: весь интернет ей, фоновые загрузки подождут
    function first(v) { if (v.readyState >= 4) return; going.slice().forEach(function (o) { if (o !== v) { o.removeAttribute('src'); o.load(); queue.unshift(o); } }); v.addEventListener('canplaythrough', pump, { once: true }); }
    function pump() {
      if (playing && playing.querySelector('video').readyState < 4) return;
      while (busy < 2 && queue.length) (function (v, my) {
        if (v.getAttribute('src')) return; busy++; going.push(v); var ev = ['canplaythrough', 'suspend', 'error', 'emptied'], t0 = setTimeout(done, 8000);
        function done() { clearTimeout(t0); ev.forEach(function (n) { v.removeEventListener(n, done); }); if (my === round) { busy--; going.splice(going.indexOf(v), 1); pump(); } }
        load(v); setTimeout(function () { ev.forEach(function (n) { v.addEventListener(n, done); }); }, 0);
      })(queue.shift(), round);
    }
    film.addEventListener('error', function (e) { var v = e.target; if (v.tagName !== 'VIDEO' || !v.getAttribute('src') || v.dataset.src === v.dataset.full) return; v.src = v.dataset.src = v.dataset.full; if (playing && playing.contains(v)) v.play().catch(function () {}); }, true);
    function watch() {
      playing = null; seen = []; queue = []; going = []; busy = 0; round++; if (vis) vis.disconnect(); if (pre) pre.disconnect(); if (!('IntersectionObserver' in window)) return;
      if (!save) {
        pre = new IntersectionObserver(function (es) {
          es.forEach(function (e) { var v = e.target.querySelector('video'), i = queue.indexOf(v);
            if (e.isIntersecting) { if (i < 0 && !v.getAttribute('src')) queue.push(v); return; }
            if (i >= 0) queue.splice(i, 1); if (root.offsetParent && v.getAttribute('src') && playing !== e.target) { v.removeAttribute('src'); v.load(); } });   // ушла далеко — освобождаем память; открыли шаблон (раздел скрыт) — оставляем, чтобы после «Назад» играло сразу
          pump();
        }, { rootMargin: '600px 0px' });
        [].forEach.call(film.querySelectorAll('.sx-v'), function (c) { pre.observe(c); });
      }
      if (!TOUCH) return;
      vis = new IntersectionObserver(function (es) {
        es.forEach(function (e) { var i = seen.indexOf(e.target); if (e.intersectionRatio >= .8) { if (i < 0) seen.push(e.target); } else if (i >= 0) seen.splice(i, 1); }); clearTimeout(tm);
        tm = setTimeout(function () { var h = innerHeight * .42, best = null, bd = 1e9; seen.forEach(function (c) { var r = c.getBoundingClientRect(), y = Math.abs(r.top + r.height / 2 - h); if (y < bd - 4) { bd = y; best = c; } }); run(best); }, 180);
      }, { threshold: [0, .8] });
      [].forEach.call(film.querySelectorAll('.sx-v'), function (c) { vis.observe(c); });
    }
    if (!TOUCH) { film.addEventListener('mouseover', function (e) { var c = e.target.closest('.sx-v'); if (c) run(c); }); film.addEventListener('mouseleave', stop); film.addEventListener('focusin', function (e) { var c = e.target.closest('.sx-v'); if (c) run(c); }); }
    document.addEventListener('visibilitychange', function () { if (document.hidden) stop(); });
    film.addEventListener('click', function (e) { var c = e.target.closest('.sx-v'); if (c) { stop(); me.opt.onTry(c.dataset.id); } });

    function pick(k) { st.col = st.col === k ? '' : k; st.kind = ''; st.page = 1; stop(); draw(); if (st.col) { var h = q('.sx-pop'), y = h.getBoundingClientRect().top; if (y > innerHeight * .62 || y < 60) scrollTo({ top: scrollY + y - 96, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); } }
    strip.addEventListener('click', function (e) { var c = e.target.closest('.sx-c'); if (c) pick(c.dataset.c); });
    q('.sx-now').addEventListener('click', function (e) { if (e.target.closest('button')) pick(st.col); });
    q('.sx-f').addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b || b.disabled) return; st.kind = b.dataset.k; st.page = 1; stop(); draw(); });
    q('.sx-more').addEventListener('click', function () { st.page++; draw(); });
    q('.sx-all').addEventListener('click', function () { st.open = !st.open; strip.scrollLeft = 0; draw(); });
    function arrows() { var m = strip.scrollWidth - strip.clientWidth; q('.sx-ar.l').disabled = strip.scrollLeft < 8; q('.sx-ar.r').disabled = strip.scrollLeft > m - 8; }
    function shift(k) { strip.scrollBy({ left: k * strip.clientWidth * .8, behavior: 'smooth' }); }
    q('.sx-ar.l').addEventListener('click', function () { shift(-1); }); q('.sx-ar.r').addEventListener('click', function () { shift(1); });
    strip.addEventListener('scroll', arrows, { passive: true });

    q('.sx-tr').addEventListener('click', function () {                 // трейлер — наш шоу-рил, со звуком
      stop(); var d = document.createElement('div'); d.className = 'sx-dlg'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true');
      d.innerHTML = '<video src="' + TRAILER + '" controls autoplay playsinline></video><button type="button" aria-label="' + t.close + '">' + ico('<path d="M5 5l14 14M19 5L5 19"/>') + '</button>';
      var v = d.firstChild, back = document.activeElement, end = function () { v.pause(); v.removeAttribute('src'); v.load(); d.remove(); document.removeEventListener('keydown', key); document.documentElement.classList.remove('sx-lock'); if (back) back.focus({ preventScroll: true }); }, key = function (e) { if (e.key === 'Escape') end(); };
      d.addEventListener('click', function (e) { if (e.target !== v) end(); }); document.addEventListener('keydown', key); document.body.appendChild(d); document.documentElement.classList.add('sx-lock'); d.lastChild.focus(); v.play().catch(function () {});
    });
    function fit() { var w = root.clientWidth; if (w) { root.style.setProperty('--s', Math.min(w, 1840) / 1536); root.classList.toggle('pc', w > 900); if (me.data && me.step !== step()) { me.step = step(); draw(); } else arrows(); } }
    var ro = new ResizeObserver(fit); ro.observe(root); fit();
    var near = new IntersectionObserver(function (e) { if (e.some(function (x) { return x.isIntersecting; })) { near.disconnect(); root.classList.add('ready'); } }, { rootMargin: '700px' }); near.observe(root);
  }
  window.StoryExplorer = { mount: mount };
})();
