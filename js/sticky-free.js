/* 21.12 (автор): плашка «Хочешь так же? Первый ролик бесплатно» внизу страницы (навигатор, мудборд) → бесплатный урок 1 (/#free-lesson).
   Закрывается крестиком (запоминаем на 3 дня). Язык — как на сайте (localStorage lang). */
(function () {
  if (document.getElementById('stickyFree')) return;
  var T = { ru: ['Хочешь так же?', 'Первый урок бесплатно →'], ky: ['Ушундай кылгың келеби?', 'Биринчи сабак акысыз →'], en: ['Want to make one too?', 'Lesson 1 for free →'] };
  var l = 'ru'; try { l = localStorage.getItem('lang') || 'ru'; } catch (e) {}
  try { var c = +localStorage.getItem('aal_sticky_off') || 0; if (c && Date.now() - c < 3 * 864e5) return; } catch (e) {}
  var t = T[l] || T.ru;
  var st = document.createElement('style');
  st.textContent = '#stickyFree{position:fixed;left:50%;bottom:calc(14px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:880;display:flex;align-items:center;gap:10px;max-width:calc(100vw - 24px);padding:8px 8px 8px 16px;border-radius:999px;background:rgba(12,16,24,.9);border:1px solid rgba(95,225,230,.55);box-shadow:0 10px 30px rgba(0,0,0,.45);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);font:600 14px/1.2 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;color:#fff}'
    + '#stickyFree span{white-space:nowrap}#stickyFree a{white-space:nowrap;text-decoration:none;color:#04210f;background:linear-gradient(135deg,#ffd76e,#7fe7ea);padding:9px 14px;border-radius:999px}'
    + '#stickyFree button{background:none;border:0;color:#a1a1a6;font-size:20px;line-height:1;width:32px;height:32px;cursor:pointer}'
    + '#stickyFree.sfc span{display:none}#stickyFree.sfc{padding:3px 2px 3px 4px;gap:0;font-size:12px}#stickyFree.sfc a{padding:6px 10px}#stickyFree.sfc button{width:26px;height:26px;font-size:17px}'
    + '@media(max-width:420px){#stickyFree{font-size:13px;gap:6px;padding-left:12px}#stickyFree a{padding:8px 11px}}';
  document.head.appendChild(st);
  var d = document.createElement('div'); d.id = 'stickyFree'; d.setAttribute('role', 'region'); d.setAttribute('aria-label', t[1]);
  var s = document.createElement('span'); s.textContent = t[0];
  var a = document.createElement('a'); a.href = '/#free-lesson'; a.textContent = t[1]; a.setAttribute('data-ev', 'sticky_free');
  var x = document.createElement('button'); x.type = 'button'; x.setAttribute('aria-label', '✕'); x.textContent = '×';
  x.onclick = function () { d.remove(); try { localStorage.setItem('aal_sticky_off', String(Date.now())); } catch (e) {} };
  d.appendChild(s); d.appendChild(a); d.appendChild(x);
  // 21.12: если внизу есть свой закреплённый ряд (навигатор: .legend с категориями) — плашка встаёт над ним
  function lift() { var L = document.querySelector('.legend, [data-sticky-above]'); if (!L) return; d.classList.toggle('sfc', innerWidth < 700); d.style.display = innerWidth < 700 && innerHeight < 760 ? 'none' : '';   /* низкий телефон: карта звёзд и так плотная — плашку не показываем */ var r = L.getBoundingClientRect(); if (!r.height) return; d.style.bottom = (window.innerHeight - r.top + 10) + 'px'; }
  function add() { document.body.appendChild(d); lift(); setTimeout(lift, 600); window.addEventListener('resize', lift); }
  if (document.body) add(); else document.addEventListener('DOMContentLoaded', add);
})();
