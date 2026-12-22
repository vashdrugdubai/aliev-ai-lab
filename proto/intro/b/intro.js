/* Главная: интро-видео на первом экране. Текст и постер уже в HTML, видео подключается после первой отрисовки.
   Телефон получает только 960×540, ПК только 1280×720; вне экрана и на скрытой вкладке пауза; при «уменьшении движения» остаётся постер */
(function () {
  var H = document.documentElement, box = document.getElementById('introV');
  if (!box || !H.classList.contains('light')) return;
  new IntersectionObserver(function (e) { H.classList.toggle('intro-past', !e[e.length - 1].isIntersecting); }, { rootMargin: '-64px 0px 0px 0px' }).observe(box);
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  var narrow = matchMedia('(max-width:760px),(orientation:portrait) and (max-width:900px)');
  /* на телефоне кадр уже 16:9: держим в нём лица. Сцена длится STEP секунд, числа — положение кадра в процентах */
  var STEP = 2.55, FOCUS = [50, 45, 50, 66, 57, 50, 62], cur = -1, vis = true, v = document.createElement('video');
  v.muted = v.defaultMuted = v.loop = v.autoplay = v.playsInline = true;
  ['muted', 'autoplay', 'loop', 'playsinline', 'webkit-playsinline', 'disablepictureinpicture'].forEach(function (a) { v.setAttribute(a, ''); });
  v.preload = 'metadata'; v.tabIndex = -1; v.setAttribute('aria-hidden', 'true');
  v.addEventListener('playing', function () { v.classList.add('on'); });
  function focus() { var n = narrow.matches ? Math.floor((v.currentTime + .4) / STEP) % FOCUS.length : -1; if (n !== cur) { cur = n; v.style.objectPosition = n < 0 ? '' : FOCUS[n] + '% 50%'; } }
  v.addEventListener('timeupdate', focus);
  function go() { if (vis && !document.hidden) { var p = v.play(); if (p && p.catch) p.catch(function () {}); } else v.pause(); }
  requestAnimationFrame(function () { setTimeout(function () { v.src = '/media/intro/intro-' + (narrow.matches ? '960' : '1280') + '.mp4?v=1'; box.appendChild(v); go();
    new IntersectionObserver(function (e) { vis = e[e.length - 1].isIntersecting; go(); }, { threshold: .1 }).observe(box); }, 0); });
  document.addEventListener('visibilitychange', go);
  /* энергосбережение на iPhone запрещает автозапуск: остаётся постер, видео пойдёт с первым касанием */
  addEventListener('touchstart', go, { once: true, passive: true });
})();
