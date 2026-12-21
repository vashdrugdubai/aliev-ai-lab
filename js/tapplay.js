/* 19.12 (автор): интро на всех страницах (главная, студия, кабинет, /ddf). Если iPhone не запустил ролик сам
   (режим энергосбережения, запрет автозапуска) — запускаем от первого нажатия в любое место страницы/видео, без кнопки ▶.
   Видео без звука (muted) — так Safari разрешает play() в обработчике нажатия. Работает, пока ролики не пошли. */
(function () {
  var SEL = '#heroVideo,#welV,#dVid,video.pm-bg';
  function vis(v) { if (!v.getClientRects().length) return false; var r = v.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight && r.width > 0; }
  function kick() {
    if (document.hidden) return;
    var vs = document.querySelectorAll(SEL);
    for (var i = 0; i < vs.length; i++) { var v = vs[i];
      if (!v.paused || !v.hasAttribute('autoplay') || !(v.currentSrc || v.getAttribute('src')) || !vis(v)) continue;
      if (v.dataset.userPaused) continue;
      v.muted = true; v.defaultMuted = true;
      try { var p = v.play(); if (p && p.catch) p.catch(function () {}); } catch (e) {}
    }
  }
  /* 21.12: ролики-примеры (лента «Мои ролики» на главной, карточки студии) — тоже запускаем от первого нажатия, если iPhone в энергосбережении
     не дал им стартовать сами. Только уже загруженные (есть src), видимые и без звука. */
  var SEL2 = '#reel video, .vt video, .mcard video, .kurs-works video, .biz-works video';
  function kick2() {
    if (document.hidden) return;
    var vs = document.querySelectorAll(SEL2);
    for (var i = 0; i < vs.length; i++) { var v = vs[i];
      if (!v.paused || v.dataset.userPaused || !(v.currentSrc || v.getAttribute('src')) || !vis(v)) continue;
      v.muted = true; try { var p = v.play(); if (p && p.catch) p.catch(function () {}); } catch (e) {}
    }
  }
  window.__tapPlay = function () { kick(); kick2(); };
  ['touchend', 'click'].forEach(function (t) { document.addEventListener(t, window.__tapPlay, { capture: true, passive: true }); });
})();
