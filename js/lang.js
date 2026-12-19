/* 19.12 (автор): язык сайта при первом входе — по языку браузера/телефона.
   ru и языки СНГ (uk, kk, uz, tg, be) → RU; ky → KY; остальные → EN.
   Выбор переключателем запоминается (langPick=1), ссылка ?lang=ru|ky|en — тоже выбор.
   Кабинет (kabLang: ru|en) — свой выбор 🇷🇺/🇬🇧 (kabPick=1); пока не выбран — от языка сайта (EN → en, иначе ru).
   /ddf этот файл не подключает: там всегда English. Подключать в <head> до остальных скриптов. */
(function () {
  var ls; try { ls = window.localStorage; ls.getItem('lang'); } catch (e) { return; }
  function get(k) { try { return ls.getItem(k); } catch (e) { return null; } }
  function set(k, v) { try { ls.setItem(k, v); } catch (e) {} }
  function detect() {
    var l = String((navigator.languages && navigator.languages[0]) || navigator.language || '').toLowerCase();
    var p = l.split(/[-_]/)[0];
    if (p === 'ky') return 'ky';
    if (['ru', 'uk', 'kk', 'uz', 'tg', 'be'].indexOf(p) >= 0) return 'ru';
    return 'en';
  }
  // переход со старой схемы: раньше 'ru' писалось само по умолчанию, а ky/en — только выбором или ссылкой
  if (get('langPick') === null) { var o = get('lang'); set('langPick', (o === 'ky' || o === 'en') ? '1' : '0'); }
  if (get('kabPick') === null) set('kabPick', get('kabLang') ? '1' : '0');
  var m = /[?&]lang=(ru|ky|en)\b/.exec(location.search);
  if (m) {
    set('lang', m[1]); set('langPick', '1');
    set('kabLang', m[1] === 'en' ? 'en' : 'ru'); set('kabPick', '1');
  } else {
    var cur = get('lang');
    if (get('langPick') !== '1' || ['ru', 'ky', 'en'].indexOf(cur) < 0) { cur = detect(); set('lang', cur); }
    if (get('kabPick') !== '1') set('kabLang', cur === 'en' ? 'en' : 'ru');
  }
  // ручной выбор: кнопки RU/KY/EN сайта и студии, окна входа; 🇷🇺/🇬🇧 кабинета
  document.addEventListener('click', function (e) {
    var t = e.target && e.target.closest ? e.target : null; if (!t) return;
    if (t.closest('[onclick*="setLang("], .ol-l [data-l]')) set('langPick', '1');
    if (t.closest('[onclick*="setKabLang("]')) set('kabPick', '1');
  }, true);
  window.AALLang = { detect: detect };
})();
