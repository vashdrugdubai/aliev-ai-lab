/* 22.12 Светлая тема (прототип): появление каруселей и маленькая кнопка помощи вместо гуляющего Домового.
   Кнопка в правом нижнем углу (в студии на телефоне — в шапке); если под ней карточка, кнопка, текст или ролик — прячется и ничего не закрывает. */
(function () {
  var H = document.documentElement; if (!H.classList.contains('light')) return;
  function ready(f) { document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', f) : f(); }
  ready(function () {
    // язык: глобус и код, список открывается по нажатию
    var lb = document.querySelector('.lang-b'), ls = document.querySelector('.nav .langs');
    if (lb && ls) {
      var lab = function () { lb.querySelector('b').textContent = (H.lang || 'ru').toUpperCase(); }, op = function (v) { ls.classList.toggle('open', v); lb.setAttribute('aria-expanded', v); };
      lab(); new MutationObserver(lab).observe(H, { attributes: true, attributeFilter: ['lang'] });
      lb.addEventListener('click', function (e) { e.stopPropagation(); op(!ls.classList.contains('open')); });
      document.addEventListener('click', function () { op(false); }); document.addEventListener('keydown', function (e) { if (e.key === 'Escape') op(false); });
    }
    // шоу-рил на первом экране: окно создаётся по нажатию, закрывается крестиком, Esc и нажатием мимо
    var rb = document.getElementById('reelBtn');
    if (rb) rb.addEventListener('click', function () {
      var d = document.createElement('dialog'); d.className = 'reel-box'; d.setAttribute('aria-label', rb.textContent.trim());
      d.innerHTML = '<button type="button" aria-label="✕">×</button><video src="/media/shoureel/full.mp4?v=1" poster="/media/shoureel/full.webp?v=1" controls autoplay playsinline></video>';
      document.body.appendChild(d); d.showModal(); var v = d.querySelector('video'), p = v.play(); if (p && p.catch) p.catch(function () {});
      d.addEventListener('click', function (e) { if (e.target !== v) d.close(); }); d.addEventListener('close', function () { v.pause(); d.remove(); rb.focus(); });
    });
    // телефон: «Первый урок бесплатно» закреплён снизу; на первом экране (там свои кнопки) и в тарифах скрыт
    var st = document.getElementById('stick'), pl = document.getElementById('plans'), hb = document.querySelector('.hero-btns.lt'), ph = matchMedia('(max-width:760px)');
    function inPlans() { if (!pl) return false; var r = pl.getBoundingClientRect(); return r.top < innerHeight * .8 && r.bottom > innerHeight * .25; }
    if (st && hb) { var bar = function () { st.classList.toggle('on', hb.getBoundingClientRect().bottom < 60 && !inPlans()); };
      bar(); addEventListener('scroll', bar, { passive: true }); addEventListener('resize', bar); addEventListener('load', bar); }
    // карусель выезжает один раз, когда до неё долистали
    var seen = {}, io = 'IntersectionObserver' in window && new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { seen[e.target.id] = 1; e.target.classList.remove('wait'); io.unobserve(e.target); } }); }, { threshold: .12 });
    function arm() { if (!io) return; document.querySelectorAll('.cf').forEach(function (c) { if (seen[c.id] || c.classList.contains('wait')) return; c.classList.add('wait'); io.observe(c); }); }
    arm(); ['pop', 'filmsCf'].forEach(function (id) { var e = document.getElementById(id); if (e) new MutationObserver(arm).observe(e, { childList: true }); });

    // студия: пока видео первого экрана под шапкой — шапка прозрачная (линия на 35% высоты ещё внутри видео)
    var wel = document.getElementById('welSec');
    if (wel && 'IntersectionObserver' in window) new IntersectionObserver(function (es) { H.classList.toggle('wel-on', es[es.length - 1].isIntersecting); }, { rootMargin: '-35% 0px -64% 0px' }).observe(wel);

    if (!document.querySelector('script[src*="domovoy"]')) return;
    var b = document.createElement('button'), L0 = H.lang; b.type = 'button'; b.className = 'lh gl off'; b.innerHTML = '<i></i>';
    b.setAttribute('aria-label', L0 === 'en' ? 'Questions and WhatsApp' : L0 === 'ky' ? 'Суроолор жана WhatsApp' : 'Вопросы и WhatsApp'); document.body.appendChild(b);
    b.addEventListener('click', function () { if (window.DOMOVOY && DOMOVOY.chat) DOMOVOY.chat(); setTimeout(place, 60); });
    var SEL = 'span,b,small,em,label,td,th,figure,.en-soon,.points,a,button,input,select,textarea,summary,h1,h2,h3,h4,p,li,img,video,iframe,.vt,.mcard,.feat,.plan-card,.cf-panel,.cf-hud,.cf-card,.cur-seg,.cur-sum,.films-v,.hero-media,.welv';
    function place() {
      if (b.classList.contains('dock')) return b.classList.remove('off');
      var chat = document.getElementById('dmvChat'), busy = !!(chat && chat.classList.contains('on')) || (ph.matches && inPlans());   // в тарифах на телефоне Домового нет
      if (!busy) { var z = b.getBoundingClientRect(), L = z.left - 8, T = z.top - 8, R = z.right + 8, B = z.bottom + 8;   // по рамкам: у части текста pointer-events:none, elementsFromPoint его не видит
        busy = [].some.call(document.querySelectorAll(SEL), function (e) { if (b.contains(e) || e.closest('#dmv,#dmvChat')) return false;
          var q = e.getBoundingClientRect(); return q.width && q.left < R && q.right > L && q.top < B && q.bottom > T && (!e.checkVisibility || e.checkVisibility({ visibilityProperty: true })); }); }
      b.classList.toggle('off', busy);
    }
    // студия на телефоне: внизу меню и сплошные карточки, поэтому кнопка стоит в шапке рядом с логотипом
    var top = document.querySelector('.top-in .logo'), mq = matchMedia('(max-width:720px)');
    function dock() { var d = !!top && mq.matches; b.classList.toggle('dock', d); b.classList.toggle('gl', !d); d ? top.insertAdjacentElement('afterend', b) : document.body.appendChild(b); }
    dock(); mq.addEventListener('change', function () { dock(); place(); });
    var t = 0; function soon() { if (b.classList.contains('dock')) return; b.classList.add('off'); clearTimeout(t); t = setTimeout(function () { place(); t = setTimeout(place, 900); }, 260); }
    addEventListener('scroll', soon, { passive: true }); addEventListener('resize', soon); document.addEventListener('click', function () { setTimeout(place, 350); }); setTimeout(place, 900); setTimeout(place, 2500);
  });
})();
