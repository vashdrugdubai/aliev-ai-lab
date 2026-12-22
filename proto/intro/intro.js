/* Прототип: ?v=a|b — вариант, ?i=studio|owner — какое интро. На телефоне 960×540, на ПК 1280×720, второй файл не запрашивается */
(function () {
  var q = new URLSearchParams(location.search), V = q.get('v') === 'b' ? 'b' : 'a', I = q.get('i') === 'owner' ? 'owner' : 'studio', H = document.documentElement;
  H.classList.add('ih', 'ih-' + V);
  /* где в кадре лица (доля ширины) и когда сцена сменяется: на телефоне в варианте Б кадр уже 16:9 */
  var STEP = 2.55, FOCUS = I === 'studio' ? [50, 45, 50, 66, 57, 50, 62] : null;
  var T = { ru: ['Твоё воображение\u00a0—', 'твоё кино'], ky: ['Сенин кыялың\u00a0—', 'сенин киноң'], en: ['Your imagination,', 'your film'] };
  document.addEventListener('DOMContentLoaded', function () {
    var m = document.getElementById('heroMedia'), box = document.createElement('div'), ph = matchMedia('(max-width:760px),(orientation:portrait) and (max-width:900px)').matches;
    var P = '/proto/intro/' + I, img = new Image(); img.alt = ''; img.src = P + '-poster.jpg'; box.className = 'iv'; box.appendChild(img); m.appendChild(box);
    if (!matchMedia('(prefers-reduced-motion:reduce)').matches) {
      var v = document.createElement('video'); v.muted = v.defaultMuted = v.loop = v.autoplay = v.playsInline = true;
      ['muted', 'autoplay', 'loop', 'playsinline', 'webkit-playsinline', 'disablepictureinpicture'].forEach(function (a) { v.setAttribute(a, ''); });
      v.preload = 'metadata'; v.setAttribute('aria-hidden', 'true'); v.tabIndex = -1;
      v.addEventListener('playing', function () { v.classList.add('on'); });
      if (V === 'b' && ph && FOCUS) { var f = -1; img.style.objectPosition = FOCUS[0] + '% 50%'; v.addEventListener('timeupdate', function () { var n = Math.floor((v.currentTime + .4) / STEP) % 7; if (n !== f) { f = n; v.style.objectPosition = FOCUS[n] + '% 50%'; } }); }
      var vis = true, go = function () { if (vis && !document.hidden) v.play().catch(function () {}); else v.pause(); };
      requestAnimationFrame(function () { setTimeout(function () { v.src = P + (ph ? '-960.mp4' : '-1280.mp4'); box.appendChild(v); go(); }, 0); });
      new IntersectionObserver(function (e) { vis = e[e.length - 1].isIntersecting; go(); }, { threshold: .1 }).observe(box);
      document.addEventListener('visibilitychange', go);
    }
    if (V === 'b') {
      new IntersectionObserver(function (e) { H.classList.toggle('ih-past', !e[e.length - 1].isIntersecting); }, { rootMargin: '-64px 0px 0px 0px' }).observe(document.getElementById('heroMedia'));
      var h = document.querySelector('.hero-copy .h-xl .lt'), b = document.querySelector('.hero-btns.lt'); h.removeAttribute('data-i18n');
      b.innerHTML = '<a class="btn btn-p only-ru" href="#free-lesson" data-free-lesson data-ev="cta_main"><span data-i18n="free_btn">Первый урок бесплатно</span></a><a class="btn btn-p only-en" href="#notify" data-ev="cta_main"><span>Notify me</span></a>';
      var set = function () { var l = 'ru'; try { l = localStorage.getItem('lang') || 'ru'; } catch (e) {} var t = T[l] || T.ru; h.innerHTML = '<em>' + t[0] + '</em> <em>' + t[1] + '</em>'; var fb = b.querySelector('[data-i18n]'); if (typeof i18n !== 'undefined' && i18n[l]) fb.textContent = i18n[l].free_btn; };
      set(); new MutationObserver(set).observe(H, { attributes: true, attributeFilter: ['lang'] });
    }
  });
})();
