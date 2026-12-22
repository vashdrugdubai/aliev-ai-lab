/* 22.12 Стеклянная панель плеера урока (прототип, ждёт «ок» автора).
   GlassPlayer.mount(box, player, {lang, fs}): player — объект с методами player.js (play, pause, setCurrentTime, mute, unmute, setVolume,
   setPlaybackRate, on) — то есть плеер Bunny как есть; для обычного <video> есть обёртка GlassPlayer.fromVideo(video).
   Качество и субтитры player.js не отдаёт, поэтому таких кнопок здесь нет. */
(function () {
  if (window.GlassPlayer) return;
  var T = {
    ru: { play: 'Смотреть', pause: 'Пауза', back: 'Назад на 10 секунд', fwd: 'Вперёд на 10 секунд', mute: 'Звук', vol: 'Громкость', seek: 'Перемотка', spd: 'Скорость', fs: 'Во весь экран', s: 'сек' },
    en: { play: 'Play', pause: 'Pause', back: 'Back 10 seconds', fwd: 'Forward 10 seconds', mute: 'Sound', vol: 'Volume', seek: 'Seek', spd: 'Speed', fs: 'Full screen', s: 'sec' } };
  var ln = function (p) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>'; };
  var ten = '<text x="12" y="15.6" text-anchor="middle" font-size="7.6" font-weight="700" fill="currentColor" stroke="none">10</text>';
  var IC = { play: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.3v13.4c0 .9 1 1.4 1.7.9l9.6-6.7c.6-.4.6-1.4 0-1.8L9.7 4.4C9 3.9 8 4.4 8 5.3z"/></svg>',
    pause: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="4.5" width="4.2" height="15" rx="1.4"/><rect x="13.8" y="4.5" width="4.2" height="15" rx="1.4"/></svg>',
    back: ln('<path d="M8.2 4.2 5 6.9l3.2 2.7M5.2 6.9H12a7 7 0 1 1-7 7"/>' + ten.replace('x="12" y="15.6"', 'x="12" y="16.6"')), fwd: ln('<path d="M15.8 4.2 19 6.9l-3.2 2.7M18.8 6.9H12a7 7 0 1 0 7 7"/>' + ten.replace('x="12" y="15.6"', 'x="12" y="16.6"')),
    snd: ln('<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.8 7.8 0 0 1 0 11"/>'), off: ln('<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM16 9.8l4.5 4.4M20.5 9.8 16 14.2"/>'),
    fs: ln('<path d="M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5"/>') };
  var RATES = [0.75, 1, 1.25, 1.5, 2];
  var tm = function (s) { s = Math.max(0, Math.floor(s || 0)); return Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); };

  function mount(box, pl, o) {
    var t = T[o.lang] || T.ru, g = document.createElement('div'), touch = matchMedia('(hover: none)').matches;
    var b = function (c, ic, l) { return '<button type="button" class="' + c + '" aria-label="' + l + '">' + ic + '</button>'; };
    g.className = 'gp show';
    g.innerHTML = '<div class="gp-tap"></div><div class="gp-flash l">−10 ' + t.s + '</div><div class="gp-flash r">+10 ' + t.s + '</div>' +
      '<div class="gp-ui gp-top gl">' + b('gp-mute', IC.snd, t.mute) + b('gp-spd', '1×', t.spd) + '</div>' +
      '<div class="gp-ui gp-mid">' + b('gp-b gl', IC.back, t.back) + b('gp-play gl', IC.play, t.play) + b('gp-f gl', IC.fwd, t.fwd) + '</div>' +
      '<div class="gp-ui gp-menu gl" role="group" aria-label="' + t.spd + '">' + RATES.map(function (r) { return '<button type="button" data-r="' + r + '">' + r + '×</button>'; }).join('') + '</div>' +
      '<div class="gp-ui gp-bar gl">' + b('gp-b pc', IC.back, t.back) + b('gp-play pc', IC.play, t.play) + b('gp-f pc', IC.fwd, t.fwd) +
      '<span class="gp-t gp-cur">0:00</span><input class="gp-seek" type="range" min="0" max="1000" value="0" step="1" aria-label="' + t.seek + '"><span class="gp-t gp-dur">0:00</span>' +
      b('gp-mute pc', IC.snd, t.mute) + '<input class="gp-vol pc" type="range" min="0" max="100" value="100" aria-label="' + t.vol + '">' + b('gp-spd pc', '1×', t.spd) + b('gp-fs', IC.fs, t.fs) + '</div>';
    box.appendChild(g);
    var q = function (s) { return g.querySelector(s); }, all = function (s, f) { [].forEach.call(g.querySelectorAll(s), f); }, on = function (s, f) { all(s, function (e) { e.addEventListener('click', f); }); };
    var playing = false, pos = 0, dur = 0, muted = false, sliding = false, hideT = 0, seek = q('.gp-seek'), vol = q('.gp-vol');
    var size = function () { g.classList.toggle('sm', box.clientWidth < 620); }; size(); new ResizeObserver(size).observe(box);
    var show = function () { g.classList.add('show'); clearTimeout(hideT); if (playing) hideT = setTimeout(function () { if (!sliding && !g.classList.contains('menu')) g.classList.remove('show'); }, 2500); };
    var paint = function () { var p = dur ? pos / dur : 0; if (!sliding) { seek.value = Math.round(p * 1000); seek.style.setProperty('--v', (p * 100).toFixed(2)); } q('.gp-cur').textContent = tm(pos); q('.gp-dur').textContent = tm(dur); seek.setAttribute('aria-valuetext', tm(pos) + ' / ' + tm(dur)); };
    var to = function (s) { pos = Math.max(0, Math.min((dur || s + 1) - .5, s)); pl.setCurrentTime(pos); paint(); show(); };
    var flash = function (d) { var f = q(d < 0 ? '.gp-flash.l' : '.gp-flash.r'); f.classList.add('on'); clearTimeout(f._t); f._t = setTimeout(function () { f.classList.remove('on'); }, 600); };
    var toggle = function () { playing ? pl.pause() : pl.play(); };
    var snd = function (m) { muted = m; m ? pl.mute() : pl.unmute(); all('.gp-mute', function (e) { e.innerHTML = m ? IC.off : IC.snd; }); vol.style.setProperty('--v', m ? 0 : vol.value); };
    pl.on('play', function () { playing = true; all('.gp-play', function (e) { e.innerHTML = IC.pause; e.setAttribute('aria-label', t.pause); }); show(); });
    var idle = function () { playing = false; all('.gp-play', function (e) { e.innerHTML = IC.play; e.setAttribute('aria-label', t.play); }); show(); };
    pl.on('pause', idle); pl.on('ended', idle);
    pl.on('timeupdate', function (x) { dur = x.duration || dur; if (sliding) return; pos = x.seconds || 0; paint(); });
    on('.gp-play', function () { toggle(); }); on('.gp-b', function () { to(pos - 10); }); on('.gp-f', function () { to(pos + 10); });
    on('.gp-mute', function () { snd(!muted); show(); }); on('.gp-fs', function () { o.fs && o.fs(); show(); });
    on('.gp-spd', function () { g.classList.toggle('menu'); show(); });
    var rate = function (r) { pl.setPlaybackRate(r); all('.gp-spd', function (e) { e.textContent = r + '×'; }); all('.gp-menu button', function (e) { e.classList.toggle('on', +e.dataset.r === r); }); };
    on('.gp-menu button', function (e) { rate(+e.currentTarget.dataset.r); g.classList.remove('menu'); show(); });
    all('.gp-menu button', function (e) { e.classList.toggle('on', +e.dataset.r === 1); });
    seek.addEventListener('input', function () { sliding = true; pos = seek.value / 1000 * dur; seek.style.setProperty('--v', seek.value / 10); q('.gp-cur').textContent = tm(pos); show(); });
    seek.addEventListener('change', function () { sliding = false; to(seek.value / 1000 * dur); });
    vol.style.setProperty('--v', 100); vol.addEventListener('input', function () { pl.setVolume(+vol.value); if (muted !== (+vol.value === 0)) snd(+vol.value === 0); vol.style.setProperty('--v', vol.value); show(); });
    // касание: показать или спрятать панель, двойное по краям — ±10 секунд; мышь: клик — пауза
    var last = 0, tap = 0; q('.gp-tap').addEventListener('click', function (e) {
      if (g.classList.contains('menu')) { g.classList.remove('menu'); return show(); }
      var r = g.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, now = Date.now(), edge = x < .33 ? -10 : x > .67 ? 10 : 0;
      if (edge && now - last < 320) { clearTimeout(tap); last = 0; flash(edge); return to(pos + edge); }
      last = now; clearTimeout(tap); var act = function () { if (!touch) toggle(); else if (g.classList.contains('show') && playing) g.classList.remove('show'); else show(); };
      edge ? tap = setTimeout(act, 330) : act(); });
    g.addEventListener('pointermove', function (e) { if (e.pointerType === 'mouse') show(); });
    g.addEventListener('focusin', show);
    g.addEventListener('keydown', function (e) { if (e.target.matches('input')) return; if (e.key === 'ArrowLeft') to(pos - 10); else if (e.key === 'ArrowRight') to(pos + 10); else return; e.preventDefault(); });
    paint(); return { show: show, el: g };
  }
  function fromVideo(v) {
    return { play: function () { var p = v.play(); if (p && p.catch) p.catch(function () {}); }, pause: function () { v.pause(); }, setCurrentTime: function (s) { v.currentTime = s; }, mute: function () { v.muted = true; }, unmute: function () { v.muted = false; },
      setVolume: function (n) { v.volume = n / 100; }, setPlaybackRate: function (r) { v.playbackRate = r; },
      on: function (n, f) { var ev = function () { f({ seconds: v.currentTime, duration: v.duration || 0 }); }; v.addEventListener(n, ev); if (n === 'timeupdate') { v.addEventListener('loadedmetadata', ev); if (v.duration) ev(); } } };
  }
  window.GlassPlayer = { mount: mount, fromVideo: fromVideo };
})();
