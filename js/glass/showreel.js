/* Главная: шоу-рил на первом экране. Постер уже в HTML, видео подключается после первой отрисовки, без звука и по кругу.
   Вне экрана и на скрытой вкладке пауза; при «уменьшении движения» остаётся постер. Со звуком — кнопка «Смотреть шоу-рил» (light.js) */
(function () {
  var box = document.getElementById('heroMedia');
  if (!box || !document.documentElement.classList.contains('light') || matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  var ph = matchMedia('(max-width:760px),(orientation:portrait) and (max-width:900px)').matches, vis = true, v = document.createElement('video');
  v.className = 'sreel'; v.muted = v.defaultMuted = v.loop = v.autoplay = v.playsInline = true;
  ['muted', 'autoplay', 'loop', 'playsinline', 'webkit-playsinline', 'disablepictureinpicture'].forEach(function (a) { v.setAttribute(a, ''); });
  v.preload = 'metadata'; v.tabIndex = -1; v.setAttribute('aria-hidden', 'true');
  v.addEventListener('playing', function () { v.classList.add('on'); });
  function go() { if (vis && !document.hidden && !document.querySelector('.reel-box')) { var p = v.play(); if (p && p.catch) p.catch(function () {}); } else v.pause(); }
  requestAnimationFrame(function () { setTimeout(function () {
    v.src = '/media/shoureel/reel-' + (ph ? 'ph' : 'pc') + '.mp4?v=1'; box.insertBefore(v, box.querySelector('script')); go();
    new IntersectionObserver(function (e) { vis = e[e.length - 1].isIntersecting; go(); }, { threshold: .1 }).observe(box);
    new MutationObserver(go).observe(document.body, { childList: true });   // открыт шоу-рил со звуком — фоновый ждёт
  }, 0); });
  document.addEventListener('visibilitychange', go);
  addEventListener('touchstart', go, { once: true, passive: true });   // энергосбережение на iPhone: старт с первым касанием
})();
