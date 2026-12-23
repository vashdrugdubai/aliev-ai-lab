/* Главная: шоу-рил на первом экране. Постер уже в HTML, видео подключается после первой отрисовки, без звука и по кругу.
   22.12 (автор): играет само и без остановки, значка Play нет нигде. Если браузер запретил автозапуск видео (энергосбережение на iPhone,
   «Никогда не воспроизводить» в Safari на Mac), вместо него идёт тот же ролик живой картинкой WebP: её запрет не касается.
   Вне экрана и на скрытой вкладке пауза. Со звуком — кнопка «Смотреть шоу-рил» (light.js) */
(function () {
  var box = document.getElementById('heroMedia');
  if (!box || !document.documentElement.classList.contains('light')) return;
  var ph = matchMedia('(max-width:760px),(orientation:portrait) and (max-width:900px)').matches,
    base = '/media/shoureel/reel-' + (ph ? 'ph' : 'pc'), vis = true, pic = null, v = document.createElement('video');
  v.className = 'sreel'; v.muted = v.defaultMuted = v.loop = v.autoplay = v.playsInline = true;
  ['muted', 'autoplay', 'loop', 'playsinline', 'webkit-playsinline', 'disablepictureinpicture', 'disableremoteplayback'].forEach(function (a) { v.setAttribute(a, ''); });
  v.preload = 'metadata'; v.tabIndex = -1; v.setAttribute('aria-hidden', 'true');

  function want() { return vis && !document.hidden && !document.querySelector('.reel-box'); }
  // видео видно, только пока оно действительно идёт: остановленное Safari рисует со своим значком Play
  v.addEventListener('timeupdate', function () { if (v.paused || !v.currentTime) return; v.classList.add('on'); if (pic) { pic.remove(); pic = null; } });
  function live() {
    v.classList.remove('on'); if (pic) return;
    pic = new Image(); pic.className = 'sreel on'; pic.alt = ''; pic.src = base + '.webp?v=2'; box.insertBefore(pic, v);
  }
  function go() {
    if (!want()) { v.pause(); return; }
    if (!v.paused) return;
    var p = v.play(); if (p && p.catch) p.catch(function (e) { if (e && e.name === 'NotAllowedError' && want()) live(); });
  }
  // 23.12: сначала страница, потом ролик: видео не отбирает интернет у первого экрана
  function later(f) { var g = function () { window.requestIdleCallback ? requestIdleCallback(f, { timeout: 1500 }) : setTimeout(f, 300); }; document.readyState === 'complete' ? g() : addEventListener('load', g, { once: true }); }
  later(function () {
    v.src = base + '.mp4?v=1'; box.insertBefore(v, box.querySelector('script')); go();
    new IntersectionObserver(function (e) { vis = e[e.length - 1].isIntersecting; go(); }, { threshold: .1 }).observe(box);
    new MutationObserver(go).observe(document.body, { childList: true });   // открыт шоу-рил со звуком — фоновый ждёт
    setInterval(function () { if (!pic) go(); }, 2000);                     // система остановила ролик — запускаем снова
  });
  document.addEventListener('visibilitychange', go);
  addEventListener('pageshow', go);
  // касание снимает запрет на автозапуск: дальше идёт само видео
  ['touchend', 'click', 'keydown'].forEach(function (n) { addEventListener(n, go, { passive: true }); });
})();
