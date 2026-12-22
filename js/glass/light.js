/* 22.12 Светлая тема (прототип): появление каруселей и маленькая кнопка помощи вместо гуляющего Домового.
   Кнопка в правом нижнем углу (в студии на телефоне — в шапке); если под ней карточка, кнопка, текст или ролик — прячется и ничего не закрывает. */
(function () {
  var H = document.documentElement; if (!H.classList.contains('light')) return;
  function ready(f) { document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', f) : f(); }
  ready(function () {
    // карусель выезжает один раз, когда до неё долистали
    var seen = {}, io = 'IntersectionObserver' in window && new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { seen[e.target.id] = 1; e.target.classList.remove('wait'); io.unobserve(e.target); } }); }, { threshold: .12 });
    function arm() { if (!io) return; document.querySelectorAll('.cf').forEach(function (c) { if (seen[c.id] || c.classList.contains('wait')) return; c.classList.add('wait'); io.observe(c); }); }
    arm(); ['pop', 'filmsCf'].forEach(function (id) { var e = document.getElementById(id); if (e) new MutationObserver(arm).observe(e, { childList: true }); });

    if (!document.querySelector('script[src*="domovoy"]')) return;
    var b = document.createElement('button'), en = H.lang === 'en'; b.type = 'button'; b.className = 'lh gl off'; b.innerHTML = '<i></i>';
    b.setAttribute('aria-label', en ? 'Questions and WhatsApp' : 'Вопросы и WhatsApp'); document.body.appendChild(b);
    b.addEventListener('click', function () { if (window.DOMOVOY && DOMOVOY.chat) DOMOVOY.chat(); setTimeout(place, 60); });
    var SEL = 'a,button,input,select,textarea,summary,h1,h2,h3,h4,p,li,img,video,iframe,.vt,.mcard,.feat,.plan-card,.cf-panel,.cf-hud,.cf-card,.cur-seg,.cur-sum,.films-v,.hero-media,.welv';
    function place() {
      if (b.classList.contains('dock')) return b.classList.remove('off');
      var chat = document.getElementById('dmvChat'), r = b.getBoundingClientRect(), busy = !!(chat && chat.classList.contains('on'));
      for (var i = 0; i < 9 && !busy; i++) { var x = b.offsetLeft - 6 + (r.width ? b.offsetWidth + 12 : 60) * (i % 3) / 2, y = b.offsetTop - 6 + 60 * Math.floor(i / 3) / 2;
        busy = document.elementsFromPoint(Math.min(x, innerWidth - 1), Math.min(y, innerHeight - 1)).some(function (e) { return e !== b && !b.contains(e) && !e.closest('#dmv,#dmvChat') && e.closest(SEL); }); }
      b.classList.toggle('off', busy);
    }
    // студия на телефоне: внизу меню и сплошные карточки, поэтому кнопка стоит в шапке рядом с логотипом
    var top = document.querySelector('.top-in .logo'), mq = matchMedia('(max-width:720px)');
    function dock() { var d = !!top && mq.matches; b.classList.toggle('dock', d); b.classList.toggle('gl', !d); d ? top.insertAdjacentElement('afterend', b) : document.body.appendChild(b); }
    dock(); mq.addEventListener('change', function () { dock(); place(); });
    var t = 0; function soon() { if (b.classList.contains('dock')) return; b.classList.add('off'); clearTimeout(t); t = setTimeout(place, 260); }
    addEventListener('scroll', soon, { passive: true }); addEventListener('resize', soon); document.addEventListener('click', function () { setTimeout(place, 350); }); setTimeout(place, 900); setTimeout(place, 2500);
  });
})();
