/* ───── Резюме: 25 стилей (коллекция автора: 5 особых, 10 классических, 10 креативных) ─────
   Клиент выбирает стиль → заполняет форму (или вставляет старое резюме, ИИ разбирает) → PDF через печать браузера (бесплатно).
   ИИ (разбор и улучшение/перевод) — на сервере aliev-studio, POST /cv/ai, 9 кр. Без входа (?preview) ИИ недоступен.
   Паспорт, ИНН/ПИН, номера документов и дату рождения не спрашиваем. В примерах — выдуманные данные.
   Файл подключается ДО основного скрипта index.html: здесь только объявления, S/t/esc берутся во время вызова. */

const CVX_FONTS = 'https://fonts.googleapis.com/css2?family=Oswald:wght@300;500;700&family=Playfair+Display:wght@500;700;900&family=JetBrains+Mono:wght@400;700&family=Press+Start+2P&family=Caveat:wght@500;700&family=Russo+One&family=Montserrat:wght@400;600;800;900&display=swap';
const CVX_W = (ru, ky, en) => ({ ru, ky, en })[(typeof S !== 'undefined' && S.lang) || 'ru'] || ru;
const CVX_LS = 'studio_cv_v2';

/* подписи внутри резюме — на языке резюме (c.lang), не интерфейса */
const CVL = {
  ru: { about:'О себе', profile:'Профиль', exp:'Опыт работы', edu:'Образование', langs:'Языки', skills:'Навыки', contacts:'Контакты', ach:'Достижения', now:'сейчас',
    yrs:'лет опыта', yrsS:'лет', jobs:'места работы', career:'Карьерный путь', timeline:'Хронология', key:'Ключевые результаты', summary:'Кратко', details:'Личные данные',
    city:'Город', avail:'Готовность', availV:'готов(а) выйти через 2 недели', expertise:'Экспертиза', work:'Опыт', study:'Учёба', contact:'Контакты', sel:'Ключевое', who:'КТО ТАКОЙ ', whoE:'?',
    hello:'Привет, я', cta:'Давайте работать вместе!', worked:'Где я работал(а)', superp:'Суперсилы', learn:'Учёба', sayhi:'Напишите мне', hire:'Нанять', msg:'Написать',
    bp:'ПОСАДОЧНЫЙ ТАЛОН · КЛАСС «КАРЬЕРА»', crew:'ЭКИПАЖ', pass:'ПАССАЖИР', dest:'НАПРАВЛЕНИЕ', from:'ОТКУДА', to:'КУДА', since:'С', seat:'МЕСТО', cls:'КЛАСС', stop:'ОСТАНОВКА', status:'СТАТУС', done:'ПРОЙДЕНО', fly:'В ПОЛЁТЕ', bag:'БАГАЖ',
    mag:'КАРЬЕРА', issue:'ВЫПУСК', hiring:'СПЕЦВЫПУСК: НАЙМ', free:'БЕСПЛАТНО ДЛЯ HR', also:'ТАКЖЕ В НОМЕРЕ',
    red:'Красная линия — карьера', blue:'Синяя линия — учёба', green:'Зелёная линия — навыки', here:'ВЫ ЗДЕСЬ',
    online:'в сети · отвечает быстро', today:'СЕГОДНЯ', q1:'Здравствуйте! Расскажите о себе', q2:'Где работаете сейчас?', q3:'А до этого?', q4:'Ваши сильные стороны?', q5:'Какие языки знаете?', q6:'Где учились?', q7:'Отлично! Как с вами связаться?',
    quests:'ПРОЙДЕННЫЕ КВЕСТЫ', unlocked:'ДОСТИЖЕНИЯ ОТКРЫТЫ', inv:'ИНВЕНТАРЬ', party:'ПРИГЛАСИТЬ В КОМАНДУ', lvl:'УРОВЕНЬ', klass:'КЛАСС', server:'СЕРВЕР', start:'НАЖМИ СТАРТ',
    poster:'ЛЕТ КАРЬЕРЫ НА ЭКРАНЕ', starring:'В ГЛАВНОЙ РОЛИ', as:'—', avNow:'ОТКРЫТ(А) К ПРЕДЛОЖЕНИЯМ',
    store:'*** МАГАЗИН КАРЬЕРЫ ***', date:'ДАТА', cashier:'КАССИР: ОТДЕЛ КАДРОВ', order:'ЗАКАЗ', total:'ИТОГО ОПЫТА', notice:'ВЫХОД НА РАБОТУ', noticeV:'2 НЕДЕЛИ', thanks:'СПАСИБО ЗА НАЙМ!', noret:'ВОЗВРАТ НЕ ПОТРЕБУЕТСЯ' },
  ky: { about:'Өзүм жөнүндө', profile:'Профиль', exp:'Иш тажрыйбасы', edu:'Билими', langs:'Тилдер', skills:'Көндүмдөр', contacts:'Байланыш', ach:'Жетишкендиктер', now:'азыр',
    yrs:'жыл тажрыйба', yrsS:'жыл', jobs:'иш орду', career:'Карьера жолу', timeline:'Хронология', key:'Негизги жыйынтыктар', summary:'Кыскача', details:'Жеке маалымат',
    city:'Шаар', avail:'Даярдык', availV:'2 жумада ишке чыгууга даяр', expertise:'Тажрыйба тармагы', work:'Иш', study:'Окуу', contact:'Байланыш', sel:'Негизгилер', who:'', whoE:' ДЕГЕН КИМ?',
    hello:'Салам, мен', cta:'Келиңиз, чогуу иштейли!', worked:'Кайда иштедим', superp:'Супер күчтөрүм', learn:'Окуу', sayhi:'Жазыңыз', hire:'Ишке алуу', msg:'Жазуу',
    bp:'ОТУРГУЗУУ ТАЛОНУ · «КАРЬЕРА» КЛАССЫ', crew:'ЭКИПАЖ', pass:'ЖҮРГҮНЧҮ', dest:'БАГЫТ', from:'КАЙДАН', to:'КАЙДА', since:'БАШТАП', seat:'ОРУН', cls:'КЛАСС', stop:'АЯЛДАМА', status:'АБАЛЫ', done:'ӨТТҮ', fly:'УЧУУДА', bag:'ЖҮК',
    mag:'КАРЬЕРА', issue:'ЧЫГАРЫЛЫШ', hiring:'АТАЙЫН ЧЫГАРЫЛЫШ: ИШКЕ АЛУУ', free:'HR ҮЧҮН АКЫСЫЗ', also:'БУЛ САНДА',
    red:'Кызыл линия — карьера', blue:'Көк линия — окуу', green:'Жашыл линия — көндүмдөр', here:'СИЗ БУЛ ЖЕРДЕ',
    online:'тармакта · тез жооп берет', today:'БҮГҮН', q1:'Саламатсызбы! Өзүңүз жөнүндө айтып бериңизчи', q2:'Азыр кайда иштейсиз?', q3:'Ага чейинчи?', q4:'Күчтүү жактарыңыз?', q5:'Кайсы тилдерди билесиз?', q6:'Кайда окугансыз?', q7:'Сонун! Сиз менен кантип байланышса болот?',
    quests:'ӨТКӨН КВЕСТТЕР', unlocked:'АЧЫЛГАН ЖЕТИШКЕНДИКТЕР', inv:'ИНВЕНТАРЬ', party:'КОМАНДАГА ЧАКЫРУУ', lvl:'ДЕҢГЭЭЛ', klass:'КЛАСС', server:'СЕРВЕР', start:'СТАРТТЫ БАС',
    poster:'ЖЫЛ ЭКРАНДАГЫ КАРЬЕРА', starring:'БАШКЫ РОЛДО', as:'—', avNow:'СУНУШТАРГА АЧЫК',
    store:'*** КАРЬЕРА ДҮКӨНҮ ***', date:'КҮНҮ', cashier:'КАССИР: КАДРЛАР БӨЛҮМҮ', order:'БУЙРУТМА', total:'ЖАЛПЫ ТАЖРЫЙБА', notice:'ИШКЕ ЧЫГУУ', noticeV:'2 ЖУМА', thanks:'ИШКЕ АЛГАНЫҢЫЗГА РАХМАТ!', noret:'КАЙТАРУУ КЕРЕК БОЛБОЙТ' },
  en: { about:'About me', profile:'Profile', exp:'Experience', edu:'Education', langs:'Languages', skills:'Skills', contacts:'Contact', ach:'Achievements', now:'now',
    yrs:'years of experience', yrsS:'yrs', jobs:'jobs', career:'Career journey', timeline:'Timeline', key:'Key achievements', summary:'Executive summary', details:'Personal details',
    city:'Location', avail:'Availability', availV:'2 weeks notice', expertise:'Expertise', work:'Work', study:'Study', contact:'Contact', sel:'Highlights', who:'WHO IS ', whoE:'?',
    hello:'Hi, I’m', cta:'Let’s work together!', worked:'Where I’ve worked', superp:'Superpowers', learn:'Learning', sayhi:'Say hello', hire:'Hire me', msg:'Message',
    bp:'BOARDING PASS · CAREER CLASS', crew:'CREW', pass:'PASSENGER', dest:'DESTINATION', from:'FROM', to:'TO', since:'SINCE', seat:'SEAT', cls:'CLASS', stop:'STOP', status:'STATUS', done:'COMPLETED', fly:'IN FLIGHT', bag:'BAGGAGE',
    mag:'CAREER', issue:'ISSUE', hiring:'THE HIRING EDITION', free:'FREE TO HIRE', also:'ALSO INSIDE',
    red:'Red line — career', blue:'Blue line — education', green:'Green line — skills', here:'YOU ARE HERE',
    online:'online · usually replies instantly', today:'TODAY', q1:'Hi! Tell me about yourself', q2:'Where do you work now?', q3:'And before that?', q4:'What are your strongest skills?', q5:'Languages?', q6:'Where did you study?', q7:'Great! How can we reach you?',
    quests:'QUESTS COMPLETED', unlocked:'ACHIEVEMENTS UNLOCKED', inv:'INVENTORY', party:'PARTY INVITE', lvl:'LEVEL', klass:'CLASS', server:'SERVER', start:'PRESS START',
    poster:'YEARS OF CAREER ON SCREEN', starring:'STARRING', as:'AS', avNow:'NOW AVAILABLE',
    store:'*** CAREER STORE ***', date:'DATE', cashier:'CASHIER: HR TEAM', order:'ORDER', total:'TOTAL EXPERIENCE', notice:'NOTICE PERIOD', noticeV:'2 WEEKS', thanks:'THANK YOU FOR HIRING!', noret:'NO RETURNS NEEDED' } };

/* выдуманный пример: один человек на трёх языках */
const CVX_DEMO = {
  ru:{name:'Бегимай Асанова', title:'Менеджер по продажам', email:'begimai@example.com', phone:'+996 700 000 000', city:'Бишкек', link:'linkedin.com/in/begimai',
    about:'9 лет в продажах и работе с клиентами. Нахожу общий язык с людьми и довожу сделки до конца.',
    exp:[{role:'Менеджер по продажам', comp:'ОсОО «Тоо Трейд»', years:'2022 — сейчас', desc:'вела 40 ключевых клиентов; подняла продажи на 25 % за год; обучила 3 новых сотрудников'},
         {role:'Специалист колл-центра', comp:'Банк «Ала-Тоо»', years:'2019 — 2022', desc:'отвечала на 80 обращений в день; лучший сотрудник квартала'},
         {role:'Продавец-консультант', comp:'ТЦ «Дордой Плаза»', years:'2017 — 2019', desc:'консультировала покупателей; вела учёт товара'}],
    edu:[{place:'КНУ им. Ж. Баласагына', deg:'Экономика', years:'2015 — 2019'}],
    langs:[{name:'Кыргызский', lvl:'родной'},{name:'Русский', lvl:'свободно'},{name:'Английский', lvl:'B2'}],
    skills:'Переговоры, CRM, Excel, Презентации, Работа с возражениями', ach:'+25 % продаж за год\n40 ключевых клиентов\n3 обученных сотрудника'},
  ky:{name:'Бегимай Асанова', title:'Сатуу боюнча менеджер', email:'begimai@example.com', phone:'+996 700 000 000', city:'Бишкек', link:'linkedin.com/in/begimai',
    about:'Сатууда жана кардарлар менен иштөөдө 9 жыл. Адамдар менен тил табышып, келишимди аягына чейин жеткирем.',
    exp:[{role:'Сатуу боюнча менеджер', comp:'«Тоо Трейд» ЖЧК', years:'2022 — азыр', desc:'40 негизги кардарды алып бардым; сатууну бир жылда 25 %га көтөрдүм; 3 жаңы кызматкерди үйрөттүм'},
         {role:'Колл-борбор адиси', comp:'«Ала-Тоо» банкы', years:'2019 — 2022', desc:'күнүнө 80 кайрылууга жооп бердим; чейректин мыкты кызматкери'},
         {role:'Сатуучу-консультант', comp:'«Дордой Плаза» соода борбору', years:'2017 — 2019', desc:'сатып алуучуларга кеңеш бердим; товардын эсебин жүргүздүм'}],
    edu:[{place:'Ж. Баласагын атындагы КУУ', deg:'Экономика', years:'2015 — 2019'}],
    langs:[{name:'Кыргызча', lvl:'эне тил'},{name:'Орусча', lvl:'эркин'},{name:'Англисче', lvl:'B2'}],
    skills:'Сүйлөшүүлөр, CRM, Excel, Презентациялар, Каршылыктар менен иштөө', ach:'+25 % сатуу бир жылда\n40 негизги кардар\n3 үйрөтүлгөн кызматкер'},
  en:{name:'Begimai Asanova', title:'Sales Manager', email:'begimai@example.com', phone:'+996 700 000 000', city:'Bishkek', link:'linkedin.com/in/begimai',
    about:'9 years in sales and customer service. I build trust with clients and take every deal to the finish line.',
    exp:[{role:'Sales Manager', comp:'Too Trade LLC', years:'2022 — now', desc:'managed 40 key accounts; grew sales 25% in a year; trained 3 new hires'},
         {role:'Call Centre Specialist', comp:'Ala-Too Bank', years:'2019 — 2022', desc:'handled 80 requests a day; employee of the quarter'},
         {role:'Sales Assistant', comp:'Dordoi Plaza Mall', years:'2017 — 2019', desc:'advised customers; kept stock records'}],
    edu:[{place:'Kyrgyz National University', deg:'Economics', years:'2015 — 2019'}],
    langs:[{name:'Kyrgyz', lvl:'native'},{name:'Russian', lvl:'fluent'},{name:'English', lvl:'B2'}],
    skills:'Negotiation, CRM, Excel, Presentations, Handling objections', ach:'+25% sales in a year\n40 key accounts\n3 new hires trained'} };

/* ── помощники для шаблонов ── */
const cvxE = (s) => esc(s == null ? '' : s);
const cvxBul = (d) => (d || '').split(/[;\n•]+/).map((x) => x.trim()).filter(Boolean);
const cvxCap = (x) => x ? x.charAt(0).toUpperCase() + x.slice(1) : x;
const CVX_SIL = '<svg viewBox="0 0 100 100" fill="currentColor" aria-hidden="true"><circle cx="50" cy="37" r="19"/><path d="M12 100c3-25 19-37 38-37s35 12 38 37z"/></svg>';
function cvxModel(c){
  const exp = (c.exp || []).filter((x) => x.role || x.comp || x.desc), edu = (c.edu || []).filter((x) => x.place || x.deg),
    langs = (c.langs || []).filter((x) => x.name);
  const def = [92, 86, 80, 74, 68, 62, 58, 54, 50, 46];
  const skills = (c.skills || '').split(/[,\n]+/).map((x) => x.trim()).filter(Boolean).map((s, i) => {
    const m = /^(.*?)[\s:–-]+(\d{1,3})\s*%?$/.exec(s); return m ? { n: m[1].trim(), v: Math.min(100, +m[2]) } : { n: s, v: def[i % def.length] }; });
  const lvlP = (l) => { l = (l || '').toLowerCase();
    return /родн|эне|native|mother/.test(l) ? 100 : /свобод|эркин|fluent|c1|c2/.test(l) ? 90 : /b2|хорош|жакшы|good|upper/.test(l) ? 75 : /b1|средн|орто|intermed/.test(l) ? 60 : /a1|a2|базов|баштал|basic|начал|elementary/.test(l) ? 40 : 70; };
  langs.forEach((x) => { x.p = lvlP(x.lvl); });
  const ach = (c.ach || '').split(/\n|;/).map((x) => x.trim()).filter(Boolean);
  const ys = exp.map((x) => (String(x.years).match(/(19|20)\d\d/g) || []).map(Number)).flat();
  const yrs = ys.length ? Math.max(1, new Date().getFullYear() - Math.min(...ys)) : 0;
  const parts = (c.name || '').trim().split(/\s+/).filter(Boolean);
  const ini = parts.slice(0, 2).map((p) => p[0]).join('').toUpperCase();
  const ct = [c.city, c.phone, c.email, c.link].filter(Boolean);
  const stat = (a) => { const m = /^([+\-−~]?\s?\d[\d\s.,]*\s?(%|\+|x|×|k|K)?)\s*(.*)$/.exec(a); return m ? { big: m[1].trim(), txt: m[3] } : { big: '★', txt: a }; };
  return { c, exp, edu, langs, skills, ach, yrs, ini, ct, stat, first: parts[0] || '', last: parts.slice(1).join(' '), H: CVL[c.lang] || CVL.ru };
}
const cvxPh = (m, cls = 'ph', sil) => m.c.photo ? `<img class="${cls}" src="${m.c.photo}" alt="">` : sil ? `<div class="${cls} sil">${CVX_SIL}</div>` : `<div class="${cls} ini">${cvxE(m.ini)}</div>`;
const cvxUl = (d, cls = '') => { const b = cvxBul(d); return b.length ? `<ul class="${cls}">${b.map((x) => `<li>${cvxE(cvxCap(x))}</li>`).join('')}</ul>` : ''; };
const cvxBar = (s) => { let h = 0; for (const ch of String(s || 'cv')) h = (h * 31 + ch.charCodeAt(0)) >>> 0; let x = '', px = 0;
  for (let i = 0; i < 46; i++) { h = (h * 1103515245 + 12345) >>> 0; const w = 1 + (h >>> 8) % 3, g = 1 + (h >>> 12) % 3; x += `<rect x="${px}" y="0" width="${w}" height="40"/>`; px += w + g; }
  return `<svg class="bc" viewBox="0 0 ${px} 40" preserveAspectRatio="none" fill="currentColor">${x}</svg>`; };
const cvxCode = (s) => { const w = String(s || '').replace(/[«»"'“”.,]/g, ' ').replace(/(^|\s)(ОсОО|ООО|ТОО|ЖЧК|LLC|Ltd|Inc|ТЦ|ТРЦ|СБ|Банк|банкы)(?=\s|$)/gi, ' ').split(/\s+/).filter(Boolean).sort((a, b) => b.length - a.length)[0] || '—'; return w.slice(0, 3).toUpperCase(); };
const cvxNow = (y) => /now|сейчас|азыр|present|н\.в\./i.test(y || '');

/* ── 35 стилей: id, группа, название, отрисовка ── */
const CVX_STYLES = [
/* ОСОБЫЕ 1–5 */
{ id:'neon', g:'sp', n:['Неон','Неон','Neon tech'], r(m){ const {c,H}=m; return `
  <div class="hd">${cvxPh(m,'ph',1)}<div><h1>${cvxE(c.name)}</h1><div class="tt">${cvxE(c.title)}</div><p>${cvxE(c.about)}</p>
  <div class="tags">${m.skills.slice(0,5).map(s=>`<span>${cvxE(s.n)}</span>`).join('')}</div></div></div>
  <div class="g2"><div class="bx"><h2>${cvxE(H.about)}</h2><p>${cvxE(m.ach.join(' · ')||c.about)}</p></div>
  <div class="bx"><h2 class="pk">${cvxE(H.contacts)}</h2>${m.ct.map(x=>`<div class="ln">${cvxE(x)}</div>`).join('')}</div></div>
  <div class="bx"><h2>${cvxE(H.exp)}</h2>${m.exp.map(x=>`<div class="it"><b>${cvxE(x.role)}</b> — <i>${cvxE(x.comp)}</i><div class="mt">${cvxE(x.years)}</div>${cvxUl(x.desc)}</div>`).join('')}</div>
  <div class="g2"><div class="bx"><h2>${cvxE(H.skills)}</h2>${m.skills.slice(0,6).map(s=>`<div class="sk"><span>${cvxE(s.n)}</span><i><u style="width:${s.v}%"></u></i></div>`).join('')}</div>
  <div class="bx"><h2 class="pk">${cvxE(H.edu)}</h2>${m.edu.map(x=>`<div class="it"><b>${cvxE(x.deg)}</b><div class="mt">${cvxE(x.place)} · ${cvxE(x.years)}</div></div>`).join('')}
  <h2 class="pk" style="margin-top:22px">${cvxE(H.langs)}</h2><p>${m.langs.map(l=>cvxE(l.name)+(l.lvl?' ('+cvxE(l.lvl)+')':'')).join(' · ')}</p></div></div>`; } },
{ id:'info', g:'sp', n:['Инфографика','Инфографика','Infographic'], r(m){ const {c,H}=m; const tl=[...m.exp.slice().reverse().map(x=>({y:x.years,t:x.role,s:x.comp,k:'a'})),...m.edu.map(x=>({y:x.years,t:x.deg,s:x.place,k:'b'}))].sort((a,b)=>(String(a.y).match(/\d{4}/)||[0])[0]-(String(b.y).match(/\d{4}/)||[0])[0]);
  const ring=(p,i)=>{const C=2*Math.PI*34, col=['#e8675c','#3a9d8f','#e8675c','#3a9d8f'][i%4]; return `<svg viewBox="0 0 80 80"><circle cx="40" cy="40" r="34" fill="none" stroke="#e9ecea" stroke-width="9"/><circle cx="40" cy="40" r="34" fill="none" stroke="${col}" stroke-width="9" stroke-dasharray="${C*p/100} ${C}" transform="rotate(-90 40 40)"/><text x="40" y="45" text-anchor="middle" fill="${col}">${p}%</text></svg>`;};
  return `<div class="hd"><div class="rg">${cvxPh(m,'ph',1)}</div><div><h1>${cvxE(m.first)}<br>${cvxE(m.last)}</h1><div class="tt">${cvxE(c.title)}</div><div class="ct">${m.ct.map(cvxE).join(' · ')}</div></div></div>
  <h2>${cvxE(H.profile)}</h2><p>${cvxE(c.about)}</p>
  <h2>${cvxE(H.timeline)}</h2><div class="tl">${tl.map((x,i)=>`<div class="tp ${i%2?'dn':'up'} ${x.k}"><b>${cvxE(x.y)}</b><span>${cvxE(x.t)}</span><small>${cvxE(x.s)}</small></div>`).join('')}</div>
  <div class="g2"><div><h2>${cvxE(H.skills)}</h2>${m.skills.slice(0,6).map(s=>`<div class="bar"><i style="width:${s.v}%">${cvxE(s.n)}</i></div>`).join('')}</div>
  <div><h2>${cvxE(H.langs)}</h2><div class="rings">${m.langs.slice(0,3).map((l,i)=>`<div>${ring(l.p,i)}<small>${cvxE(l.name)}</small></div>`).join('')}</div></div></div>
  ${m.ach.length?`<h2>${cvxE(H.ach)}</h2><div class="dots">${m.ach.slice(0,4).map((a,i)=>`<div class="d${i%3}"><b>${cvxE(m.stat(a).big)}</b><span>${cvxE(m.stat(a).txt)}</span></div>`).join('')}</div>`:''}`; } },
{ id:'edit', g:'sp', n:['Журнальный разворот','Журнал барагы','Editorial'], r(m){ const {c,H}=m; const ab=c.about||''; return `
  <div class="top"><div class="tg">“${cvxE(ab.split(/[.!?]/)[0])}”</div><div class="sk"><b>${cvxE(H.skills)}</b>${m.skills.slice(0,4).map(s=>cvxE(s.n)).join(' · ')}</div><div class="yr">${cvxE(c.title)}${m.yrs?`<br>${m.yrs} ${cvxE(H.yrsS)}`:''}</div></div>
  <h1>${cvxE(H.who)}${cvxE((c.name||'').toUpperCase())}${cvxE(H.whoE)}</h1><div class="tt">${cvxE(c.title)} · ${cvxE(c.city)}</div>
  <div class="g"><div><div class="pb">${cvxPh(m,'ph',1)}</div><div class="cols"><p><span class="dc">${cvxE(ab.charAt(0))}</span>${cvxE(ab.slice(1))}</p>${m.exp[0]?`<p>${cvxE(cvxBul(m.exp[0].desc).map(cvxCap).join('. '))}.</p>`:''}</div></div>
  <div><div class="pd"><h3>${cvxE(H.details)}</h3>${[c.city,c.email,c.phone,c.link,m.langs.map(l=>l.name).join(', ')].filter(Boolean).map((x,i)=>`<div><b>${i+1}</b>${cvxE(x)}</div>`).join('')}</div>
  ${m.ach[0]?`<div class="qt">“${cvxE(m.ach[0])}”</div>`:''}
  <div class="pd"><h3>${cvxE(H.exp)}</h3>${m.exp.map(x=>`<div class="ex"><b>${cvxE((String(x.years).match(/\d{4}/)||[''])[0])}</b><span>${cvxE(x.role)} — ${cvxE(x.comp)}</span></div>`).join('')}</div>
  <div class="pd"><h3>${cvxE(H.edu)}</h3>${m.edu.map(x=>`<div class="ex"><b>${cvxE((String(x.years).match(/\d{4}/g)||['']).pop())}</b><span>${cvxE(x.deg)} — ${cvxE(x.place)}</span></div>`).join('')}</div></div></div>
  ${m.ach.length?`<div class="res">${m.ach.slice(0,3).map((a,i)=>`<div><h4>0${i+1} ${cvxE(m.stat(a).big)}</h4><p>${cvxE(m.stat(a).txt||a)}</p></div>`).join('')}</div>`:''}`; } },
{ id:'navy', g:'sp', n:['Синий и золото','Көк жана алтын','Navy & gold'], r(m){ const {c,H}=m; return `
  <aside>${cvxPh(m)}<h3>${cvxE(H.contacts)}</h3>${m.ct.map(x=>`<p>${cvxE(x)}</p>`).join('')}
  <h3>${cvxE(H.skills)}</h3>${m.skills.slice(0,6).map(s=>`<div class="ks">${cvxE(s.n)}<i><u style="width:${s.v}%"></u></i></div>`).join('')}
  <h3>${cvxE(H.langs)}</h3>${m.langs.map(l=>`<p>${cvxE(l.name)}${l.lvl?` <span>· ${cvxE(l.lvl)}</span>`:''}</p>`).join('')}</aside>
  <main><h1>${cvxE(m.first)}<br>${cvxE(m.last)}</h1><div class="tt">${cvxE(c.title)}</div><div class="rule"></div><p class="lead">${cvxE(c.about)}</p>
  ${m.ach.length?`<h2>${cvxE(H.ach)}</h2>${cvxUl(m.ach.join(';'))}`:''}
  <h2>${cvxE(H.exp)}</h2>${m.exp.map(x=>`<div class="it"><div class="rw"><b>${cvxE(x.role)}</b><span>${cvxE(x.years)}</span></div><div class="cm">${cvxE(x.comp)}</div>${cvxUl(x.desc)}</div>`).join('')}
  <h2>${cvxE(H.edu)}</h2>${m.edu.map(x=>`<div class="it"><div class="rw"><b>${cvxE(x.deg)}</b><span>${cvxE(x.years)}</span></div><div class="cm">${cvxE(x.place)}</div></div>`).join('')}</main>`; } },
{ id:'mini', g:'sp', n:['Минимализм','Минимализм','Minimal'], r(m){ const {c,H}=m; return `
  <header>${c.photo?cvxPh(m):''}<h1>${cvxE(c.name)}</h1><div class="tt">${cvxE(c.title)}</div></header>
  <div class="g"><div><h2>${cvxE(H.contacts)}</h2>${m.ct.map(x=>`<p>${cvxE(x)}</p>`).join('')}
  <h2>${cvxE(H.edu)}</h2>${m.edu.map(x=>`<p><b>${cvxE(x.deg)}</b><br>${cvxE(x.place)} · ${cvxE(x.years)}</p>`).join('')}
  <h2>${cvxE(H.expertise)}</h2>${m.skills.map(s=>`<p class="ck">✓ ${cvxE(s.n)}</p>`).join('')}
  <h2>${cvxE(H.langs)}</h2>${m.langs.map(l=>`<p>${cvxE(l.name)} — ${cvxE(l.lvl)}</p>`).join('')}</div>
  <div><h2>${cvxE(H.profile)}</h2><p>${cvxE(c.about)}</p><h2>${cvxE(H.exp)}</h2>${m.exp.map(x=>`<div class="it"><div class="rw"><b>${cvxE(x.role)}</b><span>${cvxE(x.years)}</span></div><div class="cm">${cvxE(x.comp)}</div>${cvxUl(x.desc)}</div>`).join('')}
  ${m.ach.length?`<h2>${cvxE(H.ach)}</h2>${cvxUl(m.ach.join(';'))}`:''}</div></div>`; } },
/* КЛАССИЧЕСКИЕ 6–15 */
{ id:'ats', g:'cl', n:['Для ATS-роботов','ATS-роботтор үчүн','ATS-friendly'], r(m){ const {c,H}=m; const s=(h,b)=>b?`<h2>${cvxE(h)}</h2>${b}`:''; return `
  <h1>${cvxE(c.name)}</h1><div class="ct">${cvxE(c.title)}${m.ct.length?' | '+m.ct.map(cvxE).join(' | '):''}</div>
  ${s(H.summary,c.about?`<p>${cvxE(c.about)}</p>`:'')}
  ${s(H.exp,m.exp.map(x=>`<div class="it"><div class="rw"><b>${cvxE(x.role)}, ${cvxE(x.comp)}</b><span>${cvxE(x.years)}</span></div>${cvxUl(x.desc)}</div>`).join(''))}
  ${s(H.edu,m.edu.map(x=>`<div class="rw"><span><b>${cvxE(x.deg)}</b> — ${cvxE(x.place)}</span><span>${cvxE(x.years)}</span></div>`).join(''))}
  ${s(H.skills,m.skills.length?`<p>${m.skills.map(x=>cvxE(x.n)).join(', ')}</p>`:'')}
  ${s(H.langs,m.langs.length?`<p>${m.langs.map(l=>cvxE(l.name)+(l.lvl?' ('+cvxE(l.lvl)+')':'')).join(', ')}</p>`:'')}
  ${s(H.ach,m.ach.length?`<p>${m.ach.map(cvxE).join('; ')}</p>`:'')}`; } },
{ id:'exec', g:'cl', n:['Руководитель','Жетекчи','Executive'], r(m){ const {c,H}=m; return `
  <header><h1>${cvxE(c.name)}</h1><div class="tt">${cvxE(c.title)}</div><div class="ct">${m.ct.map(cvxE).join('<i></i>')}</div></header>
  <div class="bd"><h2>${cvxE(H.summary)}</h2><p>${cvxE(c.about)}</p>
  ${m.ach.length?`<h2>${cvxE(H.key)}</h2><div class="kpi">${m.ach.slice(0,4).map(a=>`<div><b>${cvxE(m.stat(a).big)}</b><small>${cvxE(m.stat(a).txt)}</small></div>`).join('')}</div>`:''}
  <h2>${cvxE(H.exp)}</h2>${m.exp.map(x=>`<div class="it"><div class="rw"><b>${cvxE(x.role)}</b><span>${cvxE(x.years)}</span></div><div class="cm">${cvxE(x.comp)}</div>${cvxUl(x.desc)}</div>`).join('')}
  <h2>${cvxE(H.edu)}</h2>${m.edu.map(x=>`<p><b>${cvxE(x.deg)}</b> — ${cvxE(x.place)}, ${cvxE(x.years)}</p>`).join('')}
  <h2>${cvxE(H.skills)} · ${cvxE(H.langs)}</h2><p>${m.skills.map(s=>cvxE(s.n)).join(' · ')}</p><p>${m.langs.map(l=>cvxE(l.name)+' — '+cvxE(l.lvl)).join(' · ')}</p></div>`; } },
{ id:'corp', g:'cl', n:['Корпоративный','Корпоративдик','Corporate'], r(m){ const {c,H}=m; return `
  <aside>${cvxPh(m,'ph',1)}<h3>${cvxE(H.contacts)}</h3>${m.ct.map(x=>`<p>${cvxE(x)}</p>`).join('')}
  <h3>${cvxE(H.skills)}</h3><div class="chips">${m.skills.map(s=>`<span>${cvxE(s.n)}</span>`).join('')}</div>
  <h3>${cvxE(H.langs)}</h3>${m.langs.map(l=>`<p>${cvxE(l.name)} — ${cvxE(l.lvl)}</p>`).join('')}
  ${m.ach.length?`<h3>${cvxE(H.ach)}</h3>${m.ach.map(a=>`<p>${cvxE(a)}</p>`).join('')}`:''}</aside>
  <main><h1>${cvxE(c.name)}</h1><div class="tt">${cvxE(c.title)}</div><h2>${cvxE(H.profile)}</h2><p>${cvxE(c.about)}</p>
  <h2>${cvxE(H.exp)}</h2>${m.exp.map(x=>`<div class="it"><div class="rw"><b>${cvxE(x.role)}</b><span>${cvxE(x.years)}</span></div><div class="cm">${cvxE(x.comp)}</div>${cvxUl(x.desc)}</div>`).join('')}
  <h2>${cvxE(H.edu)}</h2>${m.edu.map(x=>`<p><b>${cvxE(x.deg)}</b><br>${cvxE(x.place)} · ${cvxE(x.years)}</p>`).join('')}</main>`; } },
{ id:'accent', g:'cl', n:['Современный акцент','Заманбап акцент','Modern accent'], r(m){ const {c,H}=m; return `
  <header><div><h1>${cvxE(m.first)}<br><em>${cvxE(m.last)}</em></h1><div class="tt">${cvxE(c.title)}</div></div><div class="ct">${m.ct.map(x=>`<div>${cvxE(x)}</div>`).join('')}</div></header>
  <div class="g"><div><h2>${cvxE(H.about)}</h2><p>${cvxE(c.about)}</p><h2>${cvxE(H.exp)}</h2>${m.exp.map(x=>`<div class="it"><b>${cvxE(x.role)}</b><div class="cm">${cvxE(x.comp)} · ${cvxE(x.years)}</div>${cvxUl(x.desc)}</div>`).join('')}</div>
  <div><h2>${cvxE(H.skills)}</h2><div class="pills">${m.skills.map(s=>`<span>${cvxE(s.n)}</span>`).join('')}</div>
  <h2>${cvxE(H.edu)}</h2>${m.edu.map(x=>`<p><b>${cvxE(x.deg)}</b><br>${cvxE(x.place)} · ${cvxE(x.years)}</p>`).join('')}
  <h2>${cvxE(H.langs)}</h2><p>${m.langs.map(l=>cvxE(l.name)).join(' · ')}</p>${m.ach.length?`<h2>${cvxE(H.ach)}</h2>${m.ach.map(a=>`<p>${cvxE(a)}</p>`).join('')}`:''}</div></div>`; } },
{ id:'tline', g:'cl', n:['Хронология','Хронология','Timeline'], r(m){ const {c,H}=m; const it=[...m.exp.map(x=>({y:x.years,a:x.role,b:x.comp,d:x.desc})),...m.edu.map(x=>({y:x.years,a:x.deg,b:x.place,d:''}))]; return `
  <header>${cvxPh(m,'ph',1)}<div><h1>${cvxE(c.name)}</h1><div class="tt">${cvxE(c.title)}</div><div class="ct">${m.ct.map(cvxE).join(' · ')}</div></div></header>
  <p class="lead">${cvxE(c.about)}</p><h2>${cvxE(H.career)}</h2>
  <div class="tl">${it.map(x=>`<div class="r"><b>${cvxE((String(x.y).match(/\d{4}/)||[x.y])[0])}</b><div><h4>${cvxE(x.a)}</h4><small>${cvxE(x.b)} · ${cvxE(x.y)}</small>${cvxUl(x.d)}</div></div>`).join('')}</div>
  <div class="g2"><div><h2>${cvxE(H.skills)}</h2><p>${m.skills.map(s=>cvxE(s.n)).join(' · ')}</p></div><div><h2>${cvxE(H.langs)}</h2><p>${m.langs.map(l=>cvxE(l.name)+' — '+cvxE(l.lvl)).join(' · ')}</p></div></div>`; } },
{ id:'compact', g:'cl', n:['Компактный','Компакттуу','Compact one-page'], r(m){ const {c,H}=m; return `
  <header><div><h1>${cvxE(c.name)}</h1><div class="tt">${cvxE(c.title)}</div></div><div class="ct">${m.ct.map(x=>`<div>${cvxE(x)}</div>`).join('')}</div></header>
  <div class="g"><div><h2>${cvxE(H.profile)}</h2><p>${cvxE(c.about)}</p><h2>${cvxE(H.exp)}</h2>${m.exp.map(x=>`<div class="it"><b>${cvxE(x.role)}</b><div class="cm">${cvxE(x.comp)} · ${cvxE(x.years)}</div>${cvxUl(x.desc)}</div>`).join('')}
  <h2>${cvxE(H.edu)}</h2>${m.edu.map(x=>`<div class="it"><b>${cvxE(x.deg)}</b><div class="cm">${cvxE(x.place)} · ${cvxE(x.years)}</div></div>`).join('')}</div>
  <div><h2>${cvxE(H.skills)}</h2>${cvxUl(m.skills.map(s=>s.n).join(';'))}${m.ach.length?`<h2>${cvxE(H.ach)}</h2>${cvxUl(m.ach.join(';'))}`:''}<h2>${cvxE(H.langs)}</h2>${cvxUl(m.langs.map(l=>l.name+' — '+l.lvl).join(';'))}</div></div>`; } },
{ id:'folio', g:'cl', n:['Портфолио','Портфолио','Portfolio'], r(m){ const {c,H}=m; const tiles=[...m.ach,...m.exp.map(x=>x.role+' · '+x.years),...m.skills.map(s=>s.n)].slice(0,6); return `
  <header>${cvxPh(m,'ph',1)}<div><h1>${cvxE(c.name)}</h1><div class="tt">${cvxE(c.title)}</div><div class="ct">${m.ct.map(cvxE).join(' · ')}</div></div></header>
  <p class="lead">${cvxE(c.about)}</p><h2>${cvxE(H.sel)}</h2><div class="tiles">${tiles.map((x,i)=>`<div class="t${i}"><span>${cvxE(x)}</span></div>`).join('')}</div>
  <div class="g"><div><h2>${cvxE(H.exp)}</h2>${m.exp.map(x=>`<div class="it"><b>${cvxE(x.role)}</b><div class="cm">${cvxE(x.comp)} · ${cvxE(x.years)}</div>${cvxUl(x.desc)}</div>`).join('')}</div>
  <div><h2>${cvxE(H.edu)}</h2>${m.edu.map(x=>`<p><b>${cvxE(x.deg)}</b><br>${cvxE(x.place)}</p>`).join('')}<h2>${cvxE(H.langs)}</h2><p>${m.langs.map(l=>cvxE(l.name)).join(' · ')}</p></div></div>`; } },
{ id:'bold', g:'cl', n:['Крупный шрифт','Ири шрифт','Bold type'], r(m){ const {c,H}=m; return `
  <h1>${cvxE(m.first)}<br><em>${cvxE(m.last)}</em></h1><div class="rule"></div><div class="tt">${cvxE(c.title)}</div><p class="lead">${cvxE(c.about)}</p>
  <div class="g"><div><h2>${cvxE(H.work)}</h2>${m.exp.map(x=>`<div class="it"><b>${cvxE(x.role)}</b><div class="cm">${cvxE(x.comp)} · ${cvxE(x.years)}</div>${cvxUl(x.desc)}</div>`).join('')}</div>
  <div><h2>${cvxE(H.skills)}</h2><p>${m.skills.map(s=>cvxE(s.n)).join(' · ')}</p><h2>${cvxE(H.study)}</h2>${m.edu.map(x=>`<p>${cvxE(x.deg)} — ${cvxE(x.place)}, ${cvxE(x.years)}</p>`).join('')}
  <h2>${cvxE(H.contact)}</h2>${m.ct.map(x=>`<p>${cvxE(x)}</p>`).join('')}<p>${m.langs.map(l=>cvxE(l.name)).join(' · ')}</p></div></div>`; } },
{ id:'pastel', g:'cl', n:['Пастель','Пастель','Pastel soft'], r(m){ const {c,H}=m; return `
  <header>${cvxPh(m,'ph',1)}<h1>${cvxE(c.name)}</h1><div class="tt">${cvxE(c.title)}</div><div class="ct">${m.ct.map(cvxE).join(' · ')}</div></header>
  <div class="cd"><h2>${cvxE(H.about)}</h2><p>${cvxE(c.about)}</p></div>
  <div class="g"><div class="cd"><h2>${cvxE(H.exp)}</h2>${m.exp.map(x=>`<div class="it"><b>${cvxE(x.role)}</b><div class="cm">${cvxE(x.comp)} · ${cvxE(x.years)}</div>${cvxUl(x.desc)}</div>`).join('')}</div>
  <div class="cd"><h2>${cvxE(H.skills)}</h2>${m.skills.map(s=>`<p>♡ ${cvxE(s.n)}</p>`).join('')}${m.ach.length?`<h2>${cvxE(H.ach)}</h2>${m.ach.map(a=>`<p>✦ ${cvxE(a)}</p>`).join('')}`:''}</div>
  <div class="cd"><h2>${cvxE(H.edu)}</h2>${m.edu.map(x=>`<p><b>${cvxE(x.deg)}</b><br>${cvxE(x.place)} · ${cvxE(x.years)}</p>`).join('')}</div>
  <div class="cd"><h2>${cvxE(H.langs)}</h2><p>${m.langs.map(l=>cvxE(l.name)+' — '+cvxE(l.lvl)).join('<br>')}</p></div></div>`; } },
{ id:'gulf', g:'cl', n:['Деловой Дубай','Дубай стили','Gulf professional'], r(m){ const {c,H}=m; const d=[[H.city,c.city],[H.avail,H.availV]]; return `
  <aside>${cvxPh(m,'ph',1)}<h3>${cvxE(H.details)}</h3>${d.filter(x=>x[1]).map(([a,b])=>`<small>${cvxE(a)}</small><p>${cvxE(b)}</p>`).join('')}
  <h3>${cvxE(H.contacts)}</h3>${[c.phone,c.email,c.link].filter(Boolean).map(x=>`<p>${cvxE(x)}</p>`).join('')}
  <h3>${cvxE(H.langs)}</h3>${m.langs.map(l=>`<p>${cvxE(l.name)} (${cvxE(l.lvl)})</p>`).join('')}</aside>
  <main><h1>${cvxE(c.name)}</h1><div class="tt">${cvxE(c.title)}</div><h2>${cvxE(H.profile)}</h2><p>${cvxE(c.about)}</p>
  <h2>${cvxE(H.exp)}</h2>${m.exp.map(x=>`<div class="it"><div class="rw"><b>${cvxE(x.role)}</b><span>${cvxE(x.years)}</span></div><div class="cm">${cvxE(x.comp)}</div>${cvxUl(x.desc)}</div>`).join('')}
  <h2>${cvxE(H.edu)}</h2>${m.edu.map(x=>`<p><b>${cvxE(x.deg)}</b><br>${cvxE(x.place)} · ${cvxE(x.years)}</p>`).join('')}
  <h2>${cvxE(H.skills)}</h2><p>${m.skills.map(s=>cvxE(s.n)).join(' · ')}</p></main>`; } },
/* КРЕАТИВНЫЕ 16–25 */
{ id:'ticket', g:'cr', n:['Посадочный талон','Отургузуу талону','Boarding pass'], r(m){ const {c,H}=m; const ex=m.exp, last=ex[ex.length-1]||{}, y0=(String(last.years).match(/\d{4}/)||[''])[0]; return `
  <div class="tk"><div class="th"><span>${cvxE(H.bp)}</span><span>✈ ${cvxE(H.crew)}</span></div><div class="tb"><div class="tm">
  <small>${cvxE(H.pass)}</small><h1>${cvxE((c.name||'').toUpperCase())}</h1><small>${cvxE(H.dest)}</small><b>${cvxE((c.title||'').toUpperCase())}</b>
  <div class="rt"><span>${cvxE(cvxCode(last.comp))}</span><i></i><span>${cvxE(cvxCode(c.city))}</span></div>
  <div class="fx"><div><small>${cvxE(H.from)}</small><b>${cvxE(last.comp||'—')}</b></div><div><small>${cvxE(H.to)}</small><b>${cvxE(c.city||'—')}</b></div><div><small>${cvxE(H.since)}</small><b>${cvxE(y0)}</b></div></div></div>
  <div class="ts"><small>${cvxE(H.seat)}</small><b class="big">1A</b><small>${cvxE(H.cls)}</small><b>${m.yrs?m.yrs+' '+cvxE(H.yrsS).toUpperCase():'—'}</b>${cvxBar(c.name)}</div></div></div>
  ${ex.map((x,i)=>`<div class="st"><div><small>${cvxE(H.stop)} ${i+1} · ${cvxE(x.years)}</small><h3>${cvxE(x.role)}</h3><p><b>${cvxE(x.comp)}</b> — ${cvxE(cvxBul(x.desc).join(', '))}</p></div>
  <div class="ss"><small>${cvxE(H.status)}</small><b class="${cvxNow(x.years)?'fl':'ok'}">${cvxNow(x.years)?'✈ '+cvxE(H.fly):'✓ '+cvxE(H.done)}</b><small>${cvxE(H.bag)}</small><p>${m.skills.slice(i,i+3).map(s=>cvxE(s.n)).join(' · ')}</p></div></div>`).join('')}
  <div class="st ft"><div><small>${cvxE(H.contacts)} · ${cvxE(H.langs)} · ${cvxE(H.edu)}</small><p>${m.ct.map(cvxE).join(' · ')}</p><p>${m.langs.map(l=>cvxE(l.name)).join(', ')} · ${m.edu.map(x=>cvxE(x.deg+', '+x.place)).join('; ')}</p></div></div>`; } },
{ id:'insta', g:'cr', n:['Instagram-профиль','Instagram-профиль','Instagram profile'], r(m){ const {c,H}=m; const handle=(c.link&&/instagram|linkedin|github/.test(c.link)?c.link.split('/').pop():(c.name||'me').toLowerCase().replace(/\s+/g,'.')); const ic=['💼','⭐','🎯','💬','🎓','🌍'];
  const tiles=[...m.exp.map(x=>[x.years,x.role,x.comp]),...m.ach.map(a=>[m.stat(a).big,m.stat(a).txt||a,'']),[H.skills,m.skills.slice(0,3).map(s=>s.n).join(' · '),''],[H.langs,m.langs.map(l=>l.name).join(' · '),''],...m.edu.map(x=>[H.edu,x.deg,x.place])].slice(0,9); return `
  <div class="hd">${cvxPh(m,'ph',1)}<div><h1>${cvxE(handle)}</h1><div class="nums"><div><b>${m.yrs||'—'}</b><small>${cvxE(H.yrsS)}</small></div><div><b>${m.exp.length}</b><small>${cvxE(H.jobs)}</small></div><div><b>${m.langs.length}</b><small>${cvxE(H.langs)}</small></div></div>
  <p><b>${cvxE(c.name)}</b> · ${cvxE(c.title)}<br>${cvxE(c.about)}<br>📍 ${cvxE(c.city)}</p></div></div>
  <div class="btns"><span class="b1">${cvxE(H.hire)}</span><span>${cvxE(H.msg)}</span><span>${cvxE(c.email||c.phone)}</span></div>
  <div class="hl">${m.skills.slice(0,6).map((s,i)=>`<div><i>${ic[i]}</i><small>${cvxE(s.n)}</small></div>`).join('')}</div>
  <div class="grid">${tiles.map((x,i)=>`<div class="g${i}"><b>${cvxE(x[0])}</b><span>${cvxE(x[1])}</span><small>${cvxE(x[2])}</small></div>`).join('')}</div>`; } },
{ id:'mag', g:'cr', n:['Обложка журнала','Журналдын мукабасы','Magazine cover'], r(m){ const {c,H}=m; const lines=[...m.ach.map(a=>[m.stat(a).big,m.stat(a).txt]),...m.exp.slice(0,3).map(x=>[x.role,x.comp+' · '+x.years])].slice(0,4); return `
  <h1>${cvxE(H.mag)}</h1><div class="bar"><span>${cvxE(H.issue)} № 12 · ${new Date().getFullYear()}</span><span>${cvxE(H.hiring)}</span><span>${cvxE(H.free)}</span></div>
  <h2><mark>${cvxE((c.name||'').toUpperCase())}</mark> — ${cvxE(c.title)}${c.city?', '+cvxE(c.city):''}</h2>
  ${m.yrs?`<div class="stk">${m.yrs}+<br><small>${cvxE(H.yrs)}</small></div>`:''}
  <div class="cl">${lines.map(([a,b])=>`<h3>${cvxE(a)}</h3><p>${cvxE(b)}</p>`).join('')}
  <h3 class="al">${cvxE(H.also)}</h3><p>${m.skills.slice(0,4).map(s=>cvxE(s.n)).join(' · ')}<br>${m.langs.map(l=>cvxE(l.name)).join(', ')} · ${cvxE(c.email)}</p></div>
  <div class="hero">${cvxPh(m,'ph',1)}</div>`; } },
{ id:'metro', g:'cr', n:['Схема метро','Метро картасы','Metro map'], r(m){ const {c,H}=m;
  const along=(pts,n)=>{ const seg=[];let L=0; for(let i=1;i<pts.length;i++){const d=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);seg.push(d);L+=d;} return Array.from({length:n},(_,k)=>{let t=n===1?0:L*k/(n-1),i=0;while(i<seg.length-1&&t>seg[i]){t-=seg[i];i++;}const f=seg[i]?t/seg[i]:0;return [pts[i][0]+(pts[i+1][0]-pts[i][0])*f,pts[i][1]+(pts[i+1][1]-pts[i][1])*f];}); };
  const R=[[40,70],[330,70],[400,140],[400,250],[460,310],[690,310]], B=[[40,560],[330,560],[400,490],[400,370],[460,310]], G=[[150,190],[150,420],[220,490],[690,490]];
  const pl=(p,col)=>`<polyline points="${p.map(x=>x.join(',')).join(' ')}" fill="none" stroke="${col}" stroke-width="12" stroke-linejoin="round" stroke-linecap="round"/>`;
  const ex=m.exp.slice().reverse().slice(0,6), rs=along(R,Math.max(ex.length,1)), ed=m.edu.slice(0,3), bs=along(B,Math.max(ed.length,1)), sk=m.skills.slice(0,5), gs=along(G,Math.max(sk.length,1));
  const st=(p,t,s,dy,anc='start')=>`<circle cx="${p[0]}" cy="${p[1]}" r="9" fill="#fff" stroke="#111" stroke-width="4"/><text x="${p[0]+(anc==='end'?-14:14)}" y="${p[1]+dy}" text-anchor="${anc}" class="sn">${cvxE(t)}</text>${s?`<text x="${p[0]+(anc==='end'?-14:14)}" y="${p[1]+dy+15}" text-anchor="${anc}" class="ss">${cvxE(s)}</text>`:''}`;
  const lp=rs[rs.length-1]; return `
  <h1>${cvxE(c.name)}</h1><div class="tt">${cvxE(c.title)} · ${m.ct.map(cvxE).join(' · ')}</div>
  <svg class="map" viewBox="0 0 730 610">${pl(G,'#22a45a')}${pl(B,'#2563eb')}${pl(R,'#e0262b')}
  ${ex.map((x,i)=>st(rs[i],(String(x.years).match(/\d{4}/)||[''])[0]+' · '+x.role,x.comp,i%2?24:-24,rs[i][0]>560?'end':'start')).join('')}
  ${ed.map((x,i)=>st(bs[i],x.deg,x.place,-22)).join('')}${sk.map((s,i)=>st(gs[i],s.n,'',i%2?28:-18,gs[i][0]>600?'end':'start')).join('')}
  ${ex.length?`<rect x="${lp[0]-112}" y="${lp[1]-62}" width="104" height="24" rx="4" fill="#111"/><text x="${lp[0]-60}" y="${lp[1]-45}" text-anchor="middle" class="yh">${cvxE(H.here)}</text>`:''}</svg>
  <p class="lead">${cvxE(c.about)}</p>
  <div class="lg"><div class="r"><b>${cvxE(H.red)}</b><span>${ex.length?cvxE(ex[0].role)+' → '+cvxE(ex[ex.length-1].role):''}${m.yrs?' · '+m.yrs+' '+cvxE(H.yrsS):''}</span></div>
  <div class="b"><b>${cvxE(H.blue)}</b><span>${m.edu.map(x=>cvxE(x.deg)).join(', ')}</span></div><div class="g"><b>${cvxE(H.green)}</b><span>${m.skills.map(s=>cvxE(s.n)).join(', ')}</span></div></div>
  <div class="ln">${cvxE(H.langs)}: ${m.langs.map(l=>cvxE(l.name)+' ('+cvxE(l.lvl)+')').join(' · ')}</div>`; } },
{ id:'chat', g:'cr', n:['Чат WhatsApp','WhatsApp чаты','WhatsApp chat'], r(m){ const {c,H}=m; let tm=9*60+12; const T=()=>{tm+=3;return String(Math.floor(tm/60)).padStart(2,'0')+':'+String(tm%60).padStart(2,'0');};
  const q=(x)=>`<div class="q">${cvxE(x)}<small>${T()} ✓✓</small></div>`, a=(x)=>`<div class="a">${x}<small>${T()}</small></div>`; const e0=m.exp[0], rest=m.exp.slice(1); return `
  <header>${cvxPh(m,'ph',1)}<div><b>${cvxE(c.name)} — ${cvxE(c.title)}</b><small>${cvxE(H.online)}</small></div></header>
  <div class="body"><div class="day">${cvxE(H.today)}</div>${q(H.q1)}${a(cvxE(c.about))}
  ${e0?q(H.q2)+a(`<b>${cvxE(e0.role)}</b> — ${cvxE(e0.comp)} (${cvxE(e0.years)}). ${cvxE(cvxBul(e0.desc).map(cvxCap).join('. '))}.`):''}
  ${rest.length?q(H.q3)+a(rest.map(x=>`<b>${cvxE(x.role)}</b> — ${cvxE(x.comp)} (${cvxE(x.years)})`).join('<br>')):''}
  ${m.skills.length?q(H.q4)+a(m.skills.map(s=>'✅ '+cvxE(s.n)).join('<br>')+(m.ach.length?'<br>'+m.ach.map(x=>'🏆 '+cvxE(x)).join('<br>'):'')):''}
  ${m.langs.length?q(H.q5)+a(m.langs.map(l=>cvxE(l.name)+' ('+cvxE(l.lvl)+')').join(', ')+' 🌍'):''}
  ${m.edu.length?q(H.q6)+a(m.edu.map(x=>'🎓 '+cvxE(x.deg)+' — '+cvxE(x.place)+', '+cvxE(x.years)).join('<br>')):''}
  ${q(H.q7)}${a([c.phone&&'📞 '+cvxE(c.phone),c.email&&'✉️ '+cvxE(c.email),c.link&&'🔗 '+cvxE(c.link),c.city&&'📍 '+cvxE(c.city)].filter(Boolean).join('<br>'))}</div>`; } },
{ id:'term', g:'cr', n:['Терминал','Терминал','Terminal'], r(m){ const {c,H}=m; const p='<span class="p">$</span> '; const slug=(c.name||'me').split(/\s+/)[0].toLowerCase(); return `
  <div class="bar"><i></i><i></i><i></i><span>~/cv — bash</span></div><div class="sc">
  <p>${p}whoami</p><h1>${cvxE((c.name||'').toUpperCase())}</h1><p class="g">${cvxE(c.title)} · ${cvxE(c.city)}</p>
  <p>${p}cat about.txt</p><p>${cvxE(c.about)}</p>
  <p>${p}git log --career</p>${m.exp.map(x=>`<p><span class="y">commit ${cvxE(x.years)}</span> <span class="o">${cvxE(x.role)} @ ${cvxE(x.comp)}</span></p>${cvxBul(x.desc).map(d=>`<p class="d">+ ${cvxE(cvxCap(d))}</p>`).join('')}`).join('')}
  ${m.ach.length?`<p>${p}cat achievements.log</p>${m.ach.map(a=>`<p class="d">★ ${cvxE(a)}</p>`).join('')}`:''}
  <p>${p}ls skills/</p><p class="g">${m.skills.map(s=>cvxE(s.n.replace(/\s+/g,'_'))).join('&nbsp;&nbsp; ')}</p>
  <p>${p}cat education.txt</p>${m.edu.map(x=>`<p>${cvxE(x.deg)} — ${cvxE(x.place)}, ${cvxE(x.years)}</p>`).join('')}
  <p>${p}echo $LANG</p><p>${m.langs.map(l=>cvxE(l.name)+' ('+cvxE(l.lvl)+')').join(' · ')}</p>
  <p>${p}./contact --now</p><p class="y">${m.ct.map(cvxE).join(' · ')}</p><p>${p}hire --candidate ${cvxE(slug)} <span class="cur"></span></p></div>`; } },
{ id:'game', g:'cr', n:['Игровой персонаж','Оюн каарманы','Game character'], r(m){ const {c,H}=m; const col=['#f97316','#22c55e','#3b82f6','#ec4899','#14b8a6','#eab308']; const ic=['⚔️','🛡️','🧪','🗝️','📜','💎']; return `
  <div class="fr"><h1>${cvxE((c.name||'').toUpperCase())}</h1><div class="cl">${cvxE(H.klass)}: ${cvxE(c.title)} · ${cvxE(H.lvl)} ${m.yrs||1} · ${cvxE(c.city)} ${cvxE(H.server)}</div>
  <div class="top">${cvxPh(m,'av',1)}<div class="stats">${m.skills.slice(0,6).map((s,i)=>`<div><span>${cvxE(s.n.toUpperCase())}</span><b>${s.v}</b><i><u style="width:${s.v}%;background:${col[i]}"></u></i></div>`).join('')}</div></div>
  <h2>▸ ${cvxE(H.quests)}</h2>${m.exp.map(x=>`<div class="q"><span>${cvxE(x.role)} — ${cvxE(x.comp)}</span><b>${cvxE(x.years)}</b></div>`).join('')}
  ${m.ach.length?`<h2>▸ ${cvxE(H.unlocked)}</h2><div class="q ach">${m.ach.map(a=>'🏆 '+cvxE(a)).join(' &nbsp; ')}</div>`:''}
  <h2>▸ ${cvxE(H.inv)}</h2><div class="inv">${[...m.edu.map(x=>x.deg),...m.langs.map(l=>l.name)].slice(0,6).map((x,i)=>`<div><i>${ic[i]}</i><small>${cvxE(x)}</small></div>`).join('')}</div>
  <h2>▸ ${cvxE(H.party)}</h2><div class="q"><span>${m.ct.map(cvxE).join(' · ')}</span><b class="ps">${cvxE(H.start)}</b></div></div>`; } },
{ id:'poster', g:'cr', n:['Киноафиша','Кино афиша','Movie poster'], r(m){ const {c,H}=m; const qs=m.ach.slice(0,2); return `
  <div class="tag">${m.yrs?m.yrs+' ':''}${cvxE(H.poster)}</div><div class="glow">${cvxPh(m,'ph',1)}</div>
  <div class="qs">${qs[0]?`<div>“${cvxE(qs[0])}”</div>`:''}<div class="st">★★★★★</div>${qs[1]?`<div>“${cvxE(qs[1])}”</div>`:''}</div>
  <h1>${cvxE((c.name||'').toUpperCase())}</h1><div class="tt">${cvxE(c.title)}</div>
  <div class="cr">${cvxE(H.starring)} <b>${cvxE((c.name||'').toUpperCase())}</b> ${m.exp.map(x=>`${cvxE(H.as)} ${cvxE(x.role.toUpperCase())} · ${cvxE(x.comp.toUpperCase())} (${cvxE(x.years)})`).join(' · ')} · ${m.skills.map(s=>cvxE(s.n.toUpperCase())).join(' · ')} · ${m.edu.map(x=>cvxE((x.deg+' — '+x.place).toUpperCase())).join(' · ')} · ${m.langs.map(l=>cvxE(l.name.toUpperCase())).join(' · ')} · <b>${cvxE(H.avNow)}</b><br><b>${m.ct.map(x=>cvxE(x.toUpperCase())).join(' · ')}</b></div>`; } },
{ id:'receipt', g:'cr', n:['Чек','Чек','Receipt'], r(m){ const {c,H}=m; const row=(a,b)=>`<div class="rw"><span>${a}</span><span>${b}</span></div>`; return `
  <div class="rc"><div class="c">${cvxE(H.store)}</div><h1>${cvxE((c.name||'').toUpperCase())}</h1><div class="c">${cvxE(c.title)}<br>${[c.city,c.phone].filter(Boolean).map(cvxE).join(' · ')}<br>${cvxE(c.email)}</div>
  <hr>${row(cvxE(H.date)+': '+new Date().getFullYear(),cvxE(H.cashier))}${row(cvxE(H.order)+': #CV-'+String(m.exp.length).padStart(4,'0'),'')}<hr>
  <b>${cvxE(H.exp.toUpperCase())}</b>${m.exp.map(x=>row(cvxE(x.role)+' · '+cvxE(x.comp),cvxE(x.years))+cvxBul(x.desc).map(d=>row('  '+cvxE(cvxCap(d)),'✓')).join('')).join('')}
  ${m.ach.length?`<hr><b>${cvxE(H.ach.toUpperCase())}</b>${m.ach.map(a=>row(cvxE(a),'★')).join('')}`:''}
  <hr><b>${cvxE(H.skills.toUpperCase())}</b>${m.skills.map(s=>row(cvxE(s.n),'x1')).join('')}
  <hr>${m.edu.map(x=>row(cvxE(H.edu.toUpperCase()),cvxE(x.deg))).join('')}${row(cvxE(H.langs.toUpperCase()),m.langs.map(l=>cvxE(l.name.slice(0,2).toUpperCase())).join(' · '))}
  <hr class="d">${row('<b>'+cvxE(H.total)+'</b>','<b>'+(m.yrs||'—')+' '+cvxE(H.yrsS).toUpperCase()+'</b>')}${row(cvxE(H.notice),cvxE(H.noticeV))}
  ${cvxBar(c.email||c.name)}<div class="c">${cvxE(H.thanks)}<br>${cvxE(H.noret)} ☺</div></div>`; } },
{ id:'stick', g:'cr', n:['Стикеры','Стикерлер','Sticker board'], r(m){ const {c,H}=m; return `
  <h1>${cvxE(H.hello)} ${cvxE(m.first)}!</h1><div class="tt">${cvxE(c.title)} ♡ ${cvxE(c.city)}</div>
  <div class="pol">${cvxPh(m,'ph',1)}<span>${cvxE(m.first)} ✿</span></div>
  <div class="n y"><h3>${cvxE(H.about)}</h3><p>${cvxE(c.about)}</p></div>
  <div class="n g"><h3>${cvxE(H.worked)}</h3>${m.exp.map(x=>`<p><b>${cvxE(x.role)}</b> — ${cvxE(x.comp)} (${cvxE(x.years)})</p>`).join('')}</div>
  <div class="n b"><h3>${cvxE(H.superp)} ✨</h3>${m.skills.map(s=>`<p>✎ ${cvxE(s.n)}</p>`).join('')}</div>
  <div class="n p"><h3>${cvxE(H.learn)}</h3>${m.edu.map(x=>`<p>${cvxE(x.deg)} — ${cvxE(x.place)}</p>`).join('')}${m.ach.map(a=>`<p>★ ${cvxE(a)}</p>`).join('')}</div>
  <div class="n w"><h3>${cvxE(H.sayhi)}!</h3>${m.ct.map(x=>`<p>${cvxE(x)}</p>`).join('')}<p>🗣 ${m.langs.map(l=>cvxE(l.name)).join(' · ')}</p></div>
  <div class="cta">★ ${cvxE(H.cta)} ★</div>`; } },
/* НОВЫЕ КРЕАТИВНЫЕ 26–35 (13.12): только идея формата, без чужих логотипов и фирменных цветов */
{ id:'chan', g:'cr', n:['Канал-лента','Канал-тасма','Channel feed'], r(m){ const {c,H}=m; let v=1200; const post=(t,b,pin)=>{v=Math.round(v*0.83);return `<div class="po${pin?' pin':''}">${pin?`<small class="pn">📌 ${cvxE(H.pinned)}</small>`:''}${t?`<b>${t}</b>`:''}<div>${b}</div><small class="mt">👁 ${(v/1000).toFixed(1)}K · ${cvxE(H.edited)}</small></div>`;}; return `
  <header>${cvxPh(m,'ph',1)}<div><h1>${cvxE(c.name)}</h1><small>${m.yrs?m.yrs+' '+cvxE(H.yrs)+' · ':''}${cvxE(c.title)}</small></div></header>
  <div class="feed">${post('👋 '+cvxE(c.title),cvxE(c.about),1)}
  ${m.exp.map(x=>post('💼 '+cvxE(x.role)+' — '+cvxE(x.comp),`<i>${cvxE(x.years)}</i><br>${cvxBul(x.desc).map(d=>'▫️ '+cvxE(cvxCap(d))).join('<br>')}`)).join('')}
  ${m.ach.length?post('🏆 '+cvxE(H.ach),m.ach.map(a=>'🔥 '+cvxE(a)).join('<br>')):''}
  ${post('🛠 '+cvxE(H.skills),m.skills.map(s=>'#'+cvxE(s.n.replace(/\s+/g,'_'))).join(' '))}
  ${post('🎓 '+cvxE(H.edu)+' · 🌍 '+cvxE(H.langs),m.edu.map(x=>cvxE(x.deg+' — '+x.place+', '+x.years)).join('<br>')+'<br>'+m.langs.map(l=>cvxE(l.name+' ('+l.lvl+')')).join(' · '))}
  ${post('📩 '+cvxE(H.contacts),m.ct.map(cvxE).join('<br>'))}</div>`; } },
{ id:'orn', g:'cr', n:['Кыргызский орнамент','Кыргыз оймосу','Kyrgyz ornament'], r(m){ const {c,H}=m; return `
  <div class="bd"></div><div class="in"><header>${cvxPh(m,'ph',1)}<h1>${cvxE(c.name)}</h1><div class="tt">${cvxE(c.title)}</div><div class="ct">${m.ct.map(cvxE).join(' ◆ ')}</div></header>
  <div class="dv"></div><p class="lead">${cvxE(c.about)}</p>
  <div class="g"><div><h2>${cvxE(H.exp)}</h2>${m.exp.map(x=>`<div class="it"><div class="rw"><b>${cvxE(x.role)}</b><span>${cvxE(x.years)}</span></div><div class="cm">${cvxE(x.comp)}</div>${cvxUl(x.desc)}</div>`).join('')}</div>
  <div><h2>${cvxE(H.skills)}</h2>${m.skills.map(s=>`<p>◆ ${cvxE(s.n)}</p>`).join('')}<h2>${cvxE(H.edu)}</h2>${m.edu.map(x=>`<p><b>${cvxE(x.deg)}</b><br>${cvxE(x.place)} · ${cvxE(x.years)}</p>`).join('')}
  <h2>${cvxE(H.langs)}</h2>${m.langs.map(l=>`<p>${cvxE(l.name)} — ${cvxE(l.lvl)}</p>`).join('')}${m.ach.length?`<h2>${cvxE(H.ach)}</h2>${m.ach.map(a=>`<p>◆ ${cvxE(a)}</p>`).join('')}`:''}</div></div></div>`; } },
{ id:'fru', g:'cr', n:['Бишкек → Дубай','Бишкек → Дубай','Bishkek → Dubai'], r(m){ const {c,H}=m; const IATA={'бишкек':'FRU','bishkek':'FRU','ош':'OSS','osh':'OSS','алматы':'ALA','almaty':'ALA','ташкент':'TAS','tashkent':'TAS','москва':'MOW','moscow':'MOW','дубай':'DXB','dubai':'DXB'}; const from=(c.city||'Бишкек').trim(), fc=IATA[from.toLowerCase().split(/[ ,]/)[0]]||cvxCode(from); return `
  <div class="tk"><div class="l"><div class="hd"><span>${cvxE(H.bp2)}</span><span>${cvxE(H.gate)} 2026 · ${cvxE(H.seat)} 1A</span></div>
  <div class="rt"><div><b>${cvxE(fc)}</b><small>${cvxE(from)}</small></div><i>✈</i><div><b>DXB</b><small>${cvxE(H.dubai)}</small></div></div>
  <div class="ps"><small>${cvxE(H.pass)}</small><h1>${cvxE((c.name||'').toUpperCase())}</h1><small>${cvxE(H.dest)}</small><p>${cvxE(c.title)}</p></div>
  <div class="fx"><div><small>${cvxE(H.cls)}</small><b>${m.yrs?m.yrs+' '+cvxE(H.yrsS):'—'}</b></div><div><small>${cvxE(H.langs)}</small><b>${m.langs.map(l=>cvxE(l.name.slice(0,2).toUpperCase())).join(' · ')}</b></div><div><small>${cvxE(H.avail)}</small><b>${cvxE(H.noticeV)}</b></div></div></div>
  <div class="r">${cvxPh(m,'ph',1)}${cvxBar(c.name+'dxb')}<small>${cvxE(c.phone)}<br>${cvxE(c.email)}</small></div></div>
  <p class="lead">${cvxE(c.about)}</p>
  <div class="g"><div><h2>${cvxE(H.exp)}</h2>${m.exp.map(x=>`<div class="it"><div class="rw"><b>${cvxE(x.role)}</b><span>${cvxE(x.years)}</span></div><div class="cm">${cvxE(x.comp)}</div>${cvxUl(x.desc)}</div>`).join('')}</div>
  <div><h2>${cvxE(H.skills)}</h2><div class="tags">${m.skills.map(s=>`<span>${cvxE(s.n)}</span>`).join('')}</div><h2>${cvxE(H.edu)}</h2>${m.edu.map(x=>`<p><b>${cvxE(x.deg)}</b><br>${cvxE(x.place)} · ${cvxE(x.years)}</p>`).join('')}
  ${m.ach.length?`<h2>${cvxE(H.ach)}</h2>${m.ach.map(a=>`<p>✦ ${cvxE(a)}</p>`).join('')}`:''}<h2>${cvxE(H.contacts)}</h2>${m.ct.map(x=>`<p>${cvxE(x)}</p>`).join('')}</div></div>`; } },
{ id:'series', g:'cr', n:['Сериал','Сериал','TV series'], r(m){ const {c,H}=m; const ep=m.exp.slice().reverse(); return `
  <div class="hero">${cvxPh(m,'ph',1)}<div class="ov"><small>${cvxE(H.original)}</small><h1>${cvxE((c.name||'').toUpperCase())}</h1>
  <div class="meta"><b>${cvxE(H.match)}</b><span>${new Date().getFullYear()}</span><span class="bx">16+</span><span>${ep.length} ${cvxE(H.seasons)}</span></div>
  <p>${cvxE(c.about)}</p><div class="btn"><span class="pl">▶ ${cvxE(H.hire)}</span><span>＋ ${cvxE(H.save)}</span></div>
  <small class="gn">${cvxE(H.genre)}: ${m.skills.slice(0,4).map(s=>cvxE(s.n)).join(' · ')}</small></div></div>
  <h2>${cvxE(H.episodes)}</h2>${ep.map((x,i)=>`<div class="ep"><b>${i+1}</b><div class="th"><span>${cvxE((String(x.years).match(/\d{4}/)||[''])[0])}</span></div><div><h3>${cvxE(H.season)} ${i+1}: ${cvxE(x.role)}</h3><small>${cvxE(x.comp)} · ${cvxE(x.years)}</small><p>${cvxE(cvxBul(x.desc).map(cvxCap).join('. '))}.</p></div></div>`).join('')}
  <div class="g"><div><h2>${cvxE(H.cast)}</h2><p>${m.edu.map(x=>cvxE(x.deg+' — '+x.place)).join('<br>')}</p><p>${m.langs.map(l=>cvxE(l.name+' ('+l.lvl+')')).join(' · ')}</p></div>
  <div><h2>${cvxE(H.contacts)}</h2><p>${m.ct.map(cvxE).join('<br>')}</p></div></div>`; } },
{ id:'play', g:'cr', n:['Плейлист','Плейлист','Playlist'], r(m){ const {c,H}=m; const tr=[...m.exp.map(x=>[x.role,x.comp,x.years]),...m.ach.map(a=>[a,H.ach,'★']),...m.edu.map(x=>[x.deg,x.place,x.years])]; const dur=(i)=>`${2+i%3}:${String((i*17+23)%60).padStart(2,'0')}`; return `
  <header>${cvxPh(m,'cv',1)}<div><small>${cvxE(H.plist)}</small><h1>${cvxE(c.name)}</h1><p>${cvxE(c.about)}</p><small>${cvxE(c.title)} · ${tr.length} ${cvxE(H.tracks)}${m.yrs?' · '+m.yrs+' '+cvxE(H.yrsS):''}</small></div></header>
  <div class="ctl"><span class="pl">▶</span><span>♡</span><span>⤓</span><span>⋯</span></div>
  <div class="hd"><span>#</span><span>${cvxE(H.title)}</span><span>${cvxE(H.album)}</span><span>⏱</span></div>
  ${tr.map((x,i)=>`<div class="tr ${i===0?'on':''}"><span>${i===0?'♫':i+1}</span><span><b>${cvxE(x[0])}</b><small>${cvxE(c.name)}</small></span><span>${cvxE(x[1])}</span><span>${cvxE(x[2]==='★'?'★':dur(i))}</span></div>`).join('')}
  <h2>${cvxE(H.genres)}</h2><div class="tags">${m.skills.map(s=>`<span>${cvxE(s.n)}</span>`).join('')}${m.langs.map(l=>`<span>${cvxE(l.name)}</span>`).join('')}</div>
  <div class="ft">${m.ct.map(cvxE).join(' · ')}</div>`; } },
{ id:'search', g:'cr', n:['Поисковая выдача','Издөө жыйынтыгы','Search results'], r(m){ const {c,H}=m; const slug=(c.link||c.email||'cv').replace(/^https?:\/\//,''); return `
  <div class="top"><b class="lg">${cvxE(H.searchW)}</b><div class="sb">${cvxE(c.name)} ${cvxE((c.title||'').toLowerCase())}<i>🔍</i></div></div>
  <div class="tabs"><span class="on">${cvxE(H.all)}</span><span>${cvxE(H.images)}</span><span>${cvxE(H.newsW)}</span><span>${cvxE(H.jobsW)}</span></div>
  <small class="cnt">${cvxE(H.found)}: ${m.exp.length+m.edu.length+m.ach.length} (0,42 ${cvxE(H.secs)})</small>
  <div class="g"><div>
  <div class="res"><small>${cvxE(slug)} › ${cvxE(H.about)}</small><h3>${cvxE(c.name)} — ${cvxE(c.title)}</h3><p>${cvxE(c.about)}</p></div>
  ${m.exp.map(x=>`<div class="res"><small>${cvxE(slug)} › ${cvxE(H.exp)} › ${cvxE((String(x.years).match(/\d{4}/)||[''])[0])}</small><h3>${cvxE(x.role)} · ${cvxE(x.comp)}</h3><p><i>${cvxE(x.years)}</i> — ${cvxE(cvxBul(x.desc).join('; '))}.</p></div>`).join('')}
  <div class="paa"><b>${cvxE(H.ask)}</b>${[[H.q4,m.skills.map(s=>s.n).join(', ')],[H.q5,m.langs.map(l=>l.name+' ('+l.lvl+')').join(', ')],[H.q6,m.edu.map(x=>x.deg+' — '+x.place).join('; ')]].map(([q,a])=>`<div><span>${cvxE(q)}</span><small>${cvxE(a)}</small></div>`).join('')}</div></div>
  <aside>${cvxPh(m,'ph',1)}<h2>${cvxE(c.name)}</h2><small>${cvxE(c.title)}</small><p>${cvxE(c.about)}</p>
  ${[[H.city,c.city],[H.yrsW,m.yrs?m.yrs+' '+H.yrsS:''],[H.langs,m.langs.map(l=>l.name).join(', ')],[H.contacts,[c.phone,c.email].filter(Boolean).join(', ')]].filter(x=>x[1]).map(([a,b])=>`<p><b>${cvxE(a)}:</b> ${cvxE(b)}</p>`).join('')}
  ${m.ach.length?`<h3>${cvxE(H.ach)}</h3>${m.ach.map(a=>`<p>• ${cvxE(a)}</p>`).join('')}`:''}</aside></div>`; } },
{ id:'route', g:'cr', n:['Карта пути','Жол картасы','Journey map'], r(m){ const {c,H}=m; const st=[...m.edu.map(x=>({y:x.years,a:x.deg,b:x.place,k:'e'})),...m.exp.slice().reverse().map(x=>({y:x.years,a:x.role,b:x.comp,k:'w'}))];
  const n=Math.max(st.length,1), pts=st.map((_,i)=>[i%2?520:180, 120+i*(560/Math.max(n-1,1))]);
  const path=pts.map((p,i)=>i?`C ${pts[i-1][0]} ${p[1]-60}, ${p[0]} ${pts[i-1][1]+60}, ${p[0]} ${p[1]}`:`M ${p[0]} ${p[1]}`).join(' '); return `
  <h1>${cvxE(c.name)}</h1><div class="tt">${cvxE(c.title)} · ${cvxE(c.city)}</div>
  <svg class="map" viewBox="0 0 700 760"><path d="M60 80 q80-40 160 0 t180 10 t200-20 v120 q-60 40-120 10 t-160 30 t-220-10z" class="land"/><path d="M40 420 q100-50 220-10 t220 0 t200 20 v170 q-80 30-200 0 t-240 20 t-200-30z" class="land"/>
  <path d="${path}" class="rt"/>${pts.map((p,i)=>`<g><circle cx="${p[0]}" cy="${p[1]}" r="17" class="${st[i].k}"/><text x="${p[0]}" y="${p[1]+5}" text-anchor="middle" class="nm">${i+1}</text>
  <text x="${p[0]+(i%2?-30:30)}" y="${p[1]-6}" text-anchor="${i%2?'end':'start'}" class="t1">${cvxE(st[i].a)}</text><text x="${p[0]+(i%2?-30:30)}" y="${p[1]+12}" text-anchor="${i%2?'end':'start'}" class="t2">${cvxE(st[i].b)} · ${cvxE(st[i].y)}</text></g>`).join('')}
  ${pts.length?`<text x="${pts[pts.length-1][0]}" y="${pts[pts.length-1][1]+48}" text-anchor="middle" class="fl">🚩 ${cvxE(H.nextStop)}</text>`:''}</svg>
  <p class="lead">${cvxE(c.about)}</p><div class="g"><div><h2>${cvxE(H.skills)}</h2><p>${m.skills.map(s=>cvxE(s.n)).join(' · ')}</p></div><div><h2>${cvxE(H.langs)}</h2><p>${m.langs.map(l=>cvxE(l.name+' — '+l.lvl)).join(' · ')}</p></div><div><h2>${cvxE(H.contacts)}</h2><p>${m.ct.map(cvxE).join('<br>')}</p></div></div>`; } },
{ id:'note', g:'cr', n:['Тетрадь в клетку','Чакмак дептер','Grid notebook'], r(m){ const {c,H}=m; return `
  <div class="mg"></div><div class="in"><div class="dt">${new Date().toLocaleDateString(c.lang==='en'?'en-GB':'ru-RU')}</div><h1>${cvxE(c.name)}</h1><div class="tt">${cvxE(c.title)}</div>
  ${c.photo?`<div class="ph-w">${cvxPh(m)}</div>`:''}
  <h2>${cvxE(H.about)}</h2><p>${cvxE(c.about)}</p>
  <h2>${cvxE(H.exp)}</h2>${m.exp.map(x=>`<p><u>${cvxE(x.role)}</u> — ${cvxE(x.comp)} <span class="y">(${cvxE(x.years)})</span></p>${cvxBul(x.desc).map(d=>`<p class="d">— ${cvxE(d)}</p>`).join('')}`).join('')}
  ${m.ach.length?`<h2>${cvxE(H.ach)} <span class="st">✓</span></h2>${m.ach.map(a=>`<p><span class="hl">${cvxE(a)}</span></p>`).join('')}`:''}
  <h2>${cvxE(H.skills)}</h2><p>${m.skills.map(s=>cvxE(s.n)).join(', ')}</p>
  <h2>${cvxE(H.edu)}</h2>${m.edu.map(x=>`<p>${cvxE(x.deg)} — ${cvxE(x.place)} (${cvxE(x.years)})</p>`).join('')}
  <h2>${cvxE(H.langs)}</h2><p>${m.langs.map(l=>cvxE(l.name+' — '+l.lvl)).join('; ')}</p>
  <h2>${cvxE(H.contacts)}</h2><p>${m.ct.map(cvxE).join(' · ')}</p><div class="mk">5+</div></div>`; } },
{ id:'card', g:'cr', n:['Карточка футболиста','Футболчунун карточкасы','Player card'], r(m){ const {c,H}=m; const ov=Math.round(m.skills.slice(0,6).reduce((a,s)=>a+s.v,0)/Math.max(1,Math.min(6,m.skills.length)))||80; const ab=(s)=>s.replace(/[^A-Za-zА-Яа-яЁёӨөҮүҢң]/g,'').slice(0,3).toUpperCase(); return `
  <div class="wrap"><div class="cd"><div class="tl"><b>${ov}</b><small>${cvxE(ab(c.title||'PRO'))}</small><small>${cvxE((c.city||'').slice(0,3).toUpperCase())}</small></div>
  <div class="pic">${cvxPh(m,'ph',1)}</div><h1>${cvxE((m.last||m.first).toUpperCase())}</h1>
  <div class="sts">${m.skills.slice(0,6).map(s=>`<div><b>${s.v}</b> ${cvxE(ab(s.n))}</div>`).join('')}</div></div>
  <div class="bk"><h2>${cvxE(c.name)}</h2><div class="tt">${cvxE(c.title)}</div><p>${cvxE(c.about)}</p>
  <h3>${cvxE(H.clubs)}</h3>${m.exp.map(x=>`<div class="rw"><span><b>${cvxE(x.comp)}</b> · ${cvxE(x.role)}</span><span>${cvxE(x.years)}</span></div>`).join('')}
  ${m.ach.length?`<h3>${cvxE(H.trophies)}</h3>${m.ach.map(a=>`<p>🏆 ${cvxE(a)}</p>`).join('')}`:''}
  <h3>${cvxE(H.skills)}</h3>${m.skills.map(s=>`<div class="sk"><span>${cvxE(s.n)}</span><i><u style="width:${s.v}%"></u></i><b>${s.v}</b></div>`).join('')}
  <h3>${cvxE(H.academy)}</h3>${m.edu.map(x=>`<p>${cvxE(x.deg)} — ${cvxE(x.place)}, ${cvxE(x.years)}</p>`).join('')}<p>${m.langs.map(l=>cvxE(l.name+' ('+l.lvl+')')).join(' · ')}</p>
  <h3>${cvxE(H.transfer)}</h3><p>${m.ct.map(cvxE).join(' · ')}</p></div></div>`; } },
{ id:'app', g:'cr', n:['Страница приложения','Тиркеме барагы','App page'], r(m){ const {c,H}=m; return `
  <header><div class="ic">${c.photo?cvxPh(m):`<span>${cvxE(m.ini)}</span>`}</div><div><h1>${cvxE(c.name)}</h1><small>${cvxE(c.title)}</small><div class="gb"><span class="get">${cvxE(H.get)}</span><span class="sh">⇪</span></div></div></header>
  <div class="info">${[[m.yrs||'—',H.yrsS2],[m.exp.length,H.jobs],[m.langs.length,H.langs],[c.city,H.city]].map(([a,b])=>`<div><b>${cvxE(a)}</b><small>${cvxE(b)}</small></div>`).join('')}</div>
  <h2>${cvxE(H.preview)}</h2><div class="shots">${(m.ach.length?m.ach:m.skills.map(s=>s.n)).slice(0,3).map((a,i)=>`<div class="s${i}"><b>${cvxE(m.stat(a).big)}</b><span>${cvxE(m.stat(a).txt||a)}</span></div>`).join('')}</div>
  <p class="lead">${cvxE(c.about)}</p>
  ${m.exp[0]?`<h2>${cvxE(H.whatsnew)}</h2><div class="wn"><div class="rw"><b>${cvxE(m.exp[0].role)} — ${cvxE(m.exp[0].comp)}</b><small>${cvxE(m.exp[0].years)}</small></div>${cvxUl(m.exp[0].desc)}</div>`:''}
  <h2>${cvxE(H.history)}</h2>${m.exp.slice(1).map(x=>`<div class="rw ln"><span><b>${cvxE(x.role)}</b> — ${cvxE(x.comp)}</span><small>${cvxE(x.years)}</small></div>`).join('')}
  <h2>${cvxE(H.infoT)}</h2><div class="tbl">${[[H.skills,m.skills.map(s=>s.n).join(', ')],[H.edu,m.edu.map(x=>x.deg+' — '+x.place).join('; ')],[H.langs,m.langs.map(l=>l.name+' ('+l.lvl+')').join(', ')],[H.contacts,m.ct.join(' · ')]].map(([a,b])=>`<div class="rw ln"><span>${cvxE(a)}</span><span class="v">${cvxE(b)}</span></div>`).join('')}</div>`; } },
];
CVX_STYLES.forEach((s, i) => { s.no = i + 1; });
/* подписи новых стилей 26–35 */
Object.assign(CVL.ru, { pinned:'Закреплено', edited:'изменено', bp2:'ПОСАДОЧНЫЙ ТАЛОН · НА РАБОТУ МЕЧТЫ', gate:'ВЫЛЕТ', dubai:'Дубай', original:'ОРИГИНАЛЬНЫЙ СЕРИАЛ', match:'98 % совпадение', seasons:'сезона', save:'Сохранить', genre:'Жанры', episodes:'Сезоны и эпизоды', season:'Сезон', cast:'В ролях',
  plist:'ПЛЕЙЛИСТ', tracks:'треков', title:'Название', album:'Где', genres:'Жанры', searchW:'Поиск', all:'Все', images:'Картинки', newsW:'Новости', jobsW:'Вакансии', found:'Результатов', secs:'сек.', ask:'Похожие вопросы', yrsW:'Опыт', nextStop:'Следующая остановка — ваша компания',
  clubs:'Клубы', trophies:'Трофеи', academy:'Академия и языки', transfer:'Трансфер', get:'НАНЯТЬ', yrsS2:'лет опыта', preview:'Главное', whatsnew:'Что нового', history:'История версий', infoT:'Информация' });
Object.assign(CVL.ky, { pinned:'Бекитилген', edited:'өзгөртүлдү', bp2:'ОТУРГУЗУУ ТАЛОНУ · КЫЯЛДАГЫ ИШКЕ', gate:'УЧУУ', dubai:'Дубай', original:'ОРИГИНАЛДУУ СЕРИАЛ', match:'98 % дал келет', seasons:'сезон', save:'Сактоо', genre:'Жанрлар', episodes:'Сезондор жана эпизоддор', season:'Сезон', cast:'Ролдордо',
  plist:'ПЛЕЙЛИСТ', tracks:'трек', title:'Аталышы', album:'Кайда', genres:'Жанрлар', searchW:'Издөө', all:'Баары', images:'Сүрөттөр', newsW:'Жаңылыктар', jobsW:'Вакансиялар', found:'Жыйынтык', secs:'сек.', ask:'Окшош суроолор', yrsW:'Тажрыйба', nextStop:'Кийинки аялдама — сиздин компания',
  clubs:'Клубдар', trophies:'Сыйлыктар', academy:'Академия жана тилдер', transfer:'Трансфер', get:'ИШКЕ АЛУУ', yrsS2:'жыл тажрыйба', preview:'Негизгиси', whatsnew:'Эмне жаңы', history:'Версиялар тарыхы', infoT:'Маалымат' });
Object.assign(CVL.en, { pinned:'Pinned', edited:'edited', bp2:'BOARDING PASS · TO A DREAM JOB', gate:'DEPARTURE', dubai:'Dubai', original:'ORIGINAL SERIES', match:'98% match', seasons:'seasons', save:'My list', genre:'Genres', episodes:'Seasons & episodes', season:'Season', cast:'Cast',
  plist:'PLAYLIST', tracks:'tracks', title:'Title', album:'Where', genres:'Genres', searchW:'Search', all:'All', images:'Images', newsW:'News', jobsW:'Jobs', found:'Results', secs:'sec', ask:'People also ask', yrsW:'Experience', nextStop:'Next stop — your company',
  clubs:'Clubs', trophies:'Trophies', academy:'Academy & languages', transfer:'Transfer', get:'HIRE', yrsS2:'years exp.', preview:'Highlights', whatsnew:'What’s new', history:'Version history', infoT:'Information' });
/* категории галереи (решение автора 13.12): один стиль может быть в нескольких; uae — метка «Подходит для ОАЭ» */
const CVX_CATS = [['classic',['Классика','Классика','Classic']],['sales',['Сервис и продажи','Тейлөө жана сатуу','Service & sales']],['creative',['Креатив','Креатив','Creative']],['it',['IT','IT','IT']],
  ['nofx',['Без опыта','Тажрыйбасыз','No experience']],['bright',['Яркие и необычные','Ачык жана өзгөчө','Bold & unusual']],['kg',['Наше','Биздики','Kyrgyz']],['uae',['🇦🇪 Для ОАЭ','🇦🇪 БАЭ үчүн','🇦🇪 For UAE']]];
const CVX_TAGS = { neon:'it bright', info:'creative sales', edit:'creative bright', navy:'classic uae', mini:'classic nofx uae', ats:'classic it nofx uae', exec:'classic uae', corp:'classic sales uae',
  accent:'classic creative', tline:'classic sales', compact:'classic nofx uae', folio:'creative', bold:'creative bright', pastel:'sales creative', gulf:'classic sales uae',
  ticket:'sales creative bright', insta:'creative sales bright', mag:'creative bright', metro:'creative it', chat:'sales nofx bright', term:'it', game:'it bright', poster:'creative bright', receipt:'sales bright', stick:'nofx creative bright',
  chan:'creative sales nofx', orn:'kg classic', fru:'kg uae sales bright', series:'creative bright', play:'creative bright nofx', search:'it creative', route:'creative sales', note:'nofx creative', card:'sales bright nofx', app:'it creative' };
CVX_STYLES.forEach((s) => { s.tags = (CVX_TAGS[s.id] || '').split(' ').filter(Boolean); });


/* ── CSS всех стилей (лист 794×1123 = A4 при 96 dpi) ── */
const CVX_CSS = `
.cvx{width:794px;min-height:1123px;box-sizing:border-box;position:relative;overflow:hidden;font:13px/1.5 Inter,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;color:#1d2530;background:#fff;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.cvx *{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}.cvx h1,.cvx h2,.cvx h3,.cvx h4,.cvx p{margin:0}.cvx ul{margin:4px 0 0 17px;padding:0}.cvx li{margin:2px 0}
.cvx img.ph,.cvx .ph{object-fit:cover;display:flex;align-items:center;justify-content:center;overflow:hidden;flex:none}.cvx .sil svg{width:78%;height:78%;margin-top:22%}.cvx .bc{display:block;width:100%;height:46px}
.cvx .wm{position:absolute;inset:0;z-index:60;pointer-events:none;background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='360' height='240'%3E%3Ctext x='180' y='130' text-anchor='middle' transform='rotate(-30 180 120)' font-family='Arial' font-size='26' font-weight='700' fill='%23888' fill-opacity='.30'%3E%D0%9E%D0%91%D0%A0%D0%90%D0%97%D0%95%D0%A6 · ALIEV STUDIO%3C/text%3E%3C/svg%3E") repeat}
.cvx .rw{display:flex;justify-content:space-between;gap:12px}.cvx .rw span{white-space:nowrap}
/* 1 neon */
.s-neon{background:#0a0f1f;color:#c9d6f0;padding:40px 38px}.s-neon .hd{display:flex;gap:28px;align-items:center;margin-bottom:26px}
.s-neon .ph{width:150px;height:150px;border-radius:50%;border:3px solid #22d3ee;box-shadow:0 0 24px #22d3ee,inset 0 0 18px rgba(34,211,238,.4);color:#22d3ee;background:#0d1730}
.s-neon h1{font:400 40px/1.05 "Russo One",sans-serif;color:#e8fbff;text-shadow:0 0 14px #22d3ee;text-transform:uppercase}.s-neon .tt{font:400 15px "Russo One";letter-spacing:.18em;color:#22d3ee;text-transform:uppercase;margin:6px 0 10px}
.s-neon .tags span{display:inline-block;border:1px solid #f0abfc;color:#f5d0fe;border-radius:20px;padding:2px 11px;margin:8px 6px 0 0;font-size:11.5px;box-shadow:0 0 8px rgba(240,171,252,.4)}
.s-neon .bx{border:1px solid rgba(34,211,238,.35);border-radius:14px;padding:16px 18px;margin-bottom:16px;background:rgba(13,23,48,.7)}.s-neon .g2{display:grid;grid-template-columns:1fr 1fr;gap:16px}.s-neon .g2 .bx{margin-bottom:16px}
.s-neon h2{font:400 14px "Russo One";letter-spacing:.2em;color:#22d3ee;text-transform:uppercase;margin-bottom:10px;text-shadow:0 0 8px #22d3ee}.s-neon h2.pk{color:#f0abfc;text-shadow:0 0 8px #f0abfc}
.s-neon .it{margin-bottom:10px}.s-neon .it b{color:#fff}.s-neon .it i{color:#f5d0fe;font-style:normal}.s-neon .mt{font-size:11.5px;color:#7dd3fc}.s-neon .ln{margin-bottom:3px}
.s-neon .sk{margin-bottom:8px}.s-neon .sk span{font-size:12px}.s-neon .sk i{display:block;height:6px;border-radius:4px;background:#1e293b;margin-top:3px}.s-neon .sk u{display:block;height:100%;border-radius:4px;background:linear-gradient(90deg,#22d3ee,#f0abfc);box-shadow:0 0 8px #22d3ee}
/* 2 infographic */
.s-info{padding:44px 48px;color:#333}.s-info .hd{display:flex;gap:30px;align-items:center}.s-info .rg{width:170px;height:170px;border-radius:50%;padding:12px;background:conic-gradient(#3a9d8f 0 55%,#e8675c 55% 100%);flex:none}
.s-info .ph{width:146px;height:146px;border-radius:50%;background:#e9ecea;color:#9aa;border:5px solid #fff}.s-info h1{font:300 44px/1.05 Oswald,sans-serif;color:#222;text-transform:uppercase}
.s-info .tt{font:500 14px Oswald;letter-spacing:.22em;color:#3a9d8f;text-transform:uppercase;margin:8px 0}.s-info .ct{font-size:12px;color:#777}
.s-info h2{font:500 15px Oswald;letter-spacing:.12em;text-transform:uppercase;margin:26px 0 10px;color:#222;border-bottom:2px solid #eee;padding-bottom:4px}
.s-info .tl{position:relative;display:flex;justify-content:space-between;height:150px;margin:4px 0}.s-info .tl:before{content:"";position:absolute;left:0;right:0;top:74px;height:3px;background:#e8675c}
.s-info .tp{position:relative;flex:1;padding:0 4px;font-size:11px;text-align:center}.s-info .tp.up{align-self:flex-start}.s-info .tp.dn{align-self:flex-end}
.s-info .tp b{display:inline-block;color:#fff;background:#3a9d8f;padding:2px 7px;border-radius:3px;font-size:10.5px}.s-info .tp.b b{background:#e8675c}.s-info .tp span{display:block;font-weight:600;margin-top:3px;line-height:1.2}.s-info .tp small{color:#888;display:block;line-height:1.2}
.s-info .g2{display:grid;grid-template-columns:1.2fr 1fr;gap:34px}.s-info .bar{background:#f3f4f3;margin-bottom:7px}.s-info .bar i{display:block;background:#e8675c;color:#fff;font:500 11px/22px Oswald;letter-spacing:.06em;text-transform:uppercase;padding-left:10px;font-style:normal;white-space:nowrap}
.s-info .rings{display:flex;gap:14px}.s-info .rings div{text-align:center;width:96px}.s-info .rings svg{width:92px;height:92px}.s-info .rings text{font:700 15px Oswald}.s-info .rings small{display:block;font-size:11px;color:#666}
.s-info .dots{display:flex;gap:18px}.s-info .dots div{width:150px;height:150px;border-radius:50%;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;color:#fff;padding:14px}.s-info .dots b{font:700 26px Oswald}.s-info .dots span{font-size:11px;line-height:1.25}
.s-info .d0{background:#3a9d8f}.s-info .d1{background:#e8675c}.s-info .d2{background:#2f6f66}
/* 3 editorial */
.s-edit{background:#efe9e1;padding:38px 44px;color:#222}.s-edit .top{display:grid;grid-template-columns:1.3fr 1fr 1fr;gap:20px;font-size:12px;border-bottom:1px solid #222;padding-bottom:12px}
.s-edit .tg{font:italic 500 17px/1.25 "Playfair Display",serif}.s-edit .sk b{display:block;font-size:10px;letter-spacing:.2em;text-transform:uppercase}.s-edit .yr{font:700 16px/1.2 "Playfair Display";color:#d9534f;text-align:right}
.s-edit h1{font:900 46px/1 "Playfair Display",serif;margin:22px 0 6px;letter-spacing:-.01em}.s-edit .tt{font-size:11px;letter-spacing:.3em;text-transform:uppercase;color:#555;margin-bottom:20px}
.s-edit .g{display:grid;grid-template-columns:1.25fr 1fr;gap:26px}.s-edit .pb{background:#d9534f;height:260px;display:flex;align-items:flex-end;justify-content:center;overflow:hidden}
.s-edit .pb .ph{width:100%;height:100%;color:#f1b0ad}.s-edit .pb .sil svg{width:70%;height:90%;margin-top:30%}
.s-edit .cols{column-count:2;column-gap:18px;margin-top:16px;font-size:12.5px;text-align:justify}.s-edit .cols p{margin-bottom:8px}.s-edit .dc{float:left;font:900 46px/.85 "Playfair Display";color:#d9534f;margin:4px 6px 0 0}
.s-edit .pd{border:1.5px solid #222;padding:10px 14px;margin-bottom:14px}.s-edit h3{font-size:10.5px;letter-spacing:.22em;text-transform:uppercase;margin-bottom:6px}
.s-edit .pd>div{display:flex;gap:12px;border-top:1px solid #bbb;padding:5px 0;font-size:12px}.s-edit .pd>div b{font:700 15px "Playfair Display";min-width:16px}.s-edit .ex b{color:#d9534f!important;min-width:44px!important}
.s-edit .qt{font:italic 500 17px/1.3 "Playfair Display";border-left:3px solid #d9534f;padding:4px 12px;margin-bottom:14px}
.s-edit .res{display:grid;grid-template-columns:repeat(3,1fr);gap:20px;border-top:2px solid #222;margin-top:22px;padding-top:12px}.s-edit .res h4{font:900 22px "Playfair Display"}.s-edit .res p{font-size:12px}
/* 4 navy & gold */
.s-navy{display:grid;grid-template-columns:250px 1fr;background:#f7f5f0}.s-navy aside{background:#2f3a56;color:#d9dfea;padding:44px 26px;min-height:1123px}
.s-navy .ph{width:130px;height:130px;border-radius:50%;margin:0 auto 26px;background:#45506c;color:#fff;font:500 40px "Playfair Display";border:2px solid #c8a45d}
.s-navy h3{font-size:11px;letter-spacing:.28em;text-transform:uppercase;color:#fff;margin:24px 0 10px}.s-navy aside p{font-size:12px;margin-bottom:4px}.s-navy aside p span{color:#c8a45d}
.s-navy .ks{font-size:12px;margin-bottom:9px}.s-navy .ks i{display:block;height:3px;background:#45506c;margin-top:4px}.s-navy .ks u{display:block;height:100%;background:#c8a45d}
.s-navy main{padding:54px 46px}.s-navy h1{font:500 46px/1.02 "Playfair Display",serif;color:#2f3a56}.s-navy .tt{font-size:12px;letter-spacing:.34em;text-transform:uppercase;color:#7a7f8c;margin-top:12px}
.s-navy .rule{width:60px;height:3px;background:#c8a45d;margin:20px 0}.s-navy .lead{color:#444}.s-navy h2{font-size:12px;letter-spacing:.3em;text-transform:uppercase;color:#2f3a56;margin:26px 0 10px;border-bottom:1px solid #ddd;padding-bottom:5px}
.s-navy .it{margin-bottom:12px}.s-navy .it b{font:700 15px "Playfair Display";color:#2f3a56}.s-navy .cm{color:#8a7346;font-size:12px}.s-navy .rw span{font-size:12px;color:#777}
/* 5 minimal */
.s-mini{padding:60px 56px;color:#222}.s-mini header{text-align:center;margin-bottom:36px}.s-mini .ph{width:96px;height:96px;border-radius:50%;margin:0 auto 14px}
.s-mini h1{font:500 40px Oswald,sans-serif;letter-spacing:.12em;text-transform:uppercase}.s-mini .tt{font-size:12px;letter-spacing:.34em;text-transform:uppercase;color:#888;margin-top:8px}
.s-mini .g{display:grid;grid-template-columns:230px 1fr;gap:44px;border-top:1px solid #222;padding-top:26px}.s-mini h2{font:500 13px Oswald;letter-spacing:.24em;text-transform:uppercase;margin:0 0 10px}
.s-mini p{font-size:12.5px;margin-bottom:6px;color:#444}.s-mini .g>div>h2:not(:first-child){margin-top:26px}.s-mini .ck{margin-bottom:3px}.s-mini .it{margin-bottom:14px}.s-mini .it b{font-size:13px;text-transform:uppercase;letter-spacing:.04em}.s-mini .cm{color:#888;font-size:12px}
/* 6 ats */
.s-ats{padding:50px 56px;font-family:Arial,Helvetica,sans-serif;color:#111}.s-ats h1{font-size:26px;font-weight:700}.s-ats .ct{font-size:12px;margin:4px 0 6px}
.s-ats h2{font-size:13px;font-weight:700;text-transform:uppercase;border-bottom:1.5px solid #111;margin:18px 0 8px;padding-bottom:2px}.s-ats .it{margin-bottom:10px}.s-ats p{font-size:12.5px}
/* 7 executive */
.s-exec header{background:#161616;color:#fff;padding:46px 52px 34px}.s-exec h1{font:700 40px "Playfair Display",serif;letter-spacing:.02em}.s-exec .tt{letter-spacing:.38em;text-transform:uppercase;font-size:12px;margin:10px 0 14px;color:#cfcfcf}
.s-exec .ct{font-size:11.5px;color:#aaa;display:flex;flex-wrap:wrap;gap:6px 18px}.s-exec .ct i{display:none}.s-exec .bd{padding:30px 52px 40px}
.s-exec h2{font-size:12px;letter-spacing:.3em;text-transform:uppercase;border-left:3px solid #161616;padding-left:10px;margin:22px 0 10px}.s-exec .kpi{display:flex;gap:14px}.s-exec .kpi div{flex:1;border:1.5px solid #161616;padding:14px;text-align:center}
.s-exec .kpi b{display:block;font:700 26px "Playfair Display"}.s-exec .kpi small{font-size:10.5px;color:#666;line-height:1.25;display:block}.s-exec .it{margin-bottom:12px}.s-exec .cm{font-size:12px;color:#666}
/* 8 corporate */
.s-corp{display:grid;grid-template-columns:240px 1fr}.s-corp aside{background:#eef1f5;padding:44px 24px;min-height:1123px}.s-corp .ph{width:140px;height:140px;border-radius:50%;margin:0 auto 24px;background:#d3d9e2;color:#9aa6b6}
.s-corp h3{font-size:11px;letter-spacing:.24em;text-transform:uppercase;color:#1f4f8f;margin:22px 0 8px}.s-corp aside p{font-size:12px;margin-bottom:4px}
.s-corp .chips span{display:inline-block;background:#dbe6f6;color:#1f4f8f;border-radius:4px;padding:2px 8px;margin:0 5px 5px 0;font-size:11.5px}.s-corp main{padding:52px 42px}
.s-corp h1{font:700 34px Montserrat,sans-serif;color:#1f4f8f}.s-corp .tt{color:#3b82c4;font-weight:600;font-size:15px;margin:4px 0 6px}.s-corp h2{font-size:12.5px;letter-spacing:.22em;text-transform:uppercase;margin:24px 0 10px;color:#1f2937}
.s-corp .it{margin-bottom:12px}.s-corp .it b{color:#1f4f8f}.s-corp .cm{font-size:12px;color:#3b82c4}.s-corp .rw span{font-size:12px;color:#1f4f8f}
/* 9 modern accent */
.s-accent{padding:52px 50px}.s-accent header{display:flex;justify-content:space-between;gap:20px;border-bottom:3px solid #f26b1d;padding-bottom:22px}.s-accent h1{font:800 46px/1 Montserrat,sans-serif;text-transform:uppercase;color:#141414}
.s-accent h1 em{font-style:normal;color:#f26b1d}.s-accent .tt{font-size:15px;color:#444;margin-top:12px}.s-accent .ct{text-align:right;font-size:12px;color:#555}
.s-accent .g{display:grid;grid-template-columns:1.45fr 1fr;gap:38px;margin-top:22px}.s-accent h2{font:700 15px Montserrat;margin:20px 0 10px;display:flex;align-items:center;gap:8px}.s-accent h2:before{content:"";width:10px;height:10px;background:#f26b1d;border-radius:2px}
.s-accent .it{margin-bottom:12px}.s-accent .cm{color:#f26b1d;font-size:12px}.s-accent .pills span{display:inline-block;border:1.5px solid #f26b1d;color:#c2410c;border-radius:20px;padding:2px 10px;margin:0 6px 7px 0;font-size:11.5px}.s-accent p{font-size:12.5px;margin-bottom:6px}
/* 10 timeline */
.s-tline{padding:48px 50px}.s-tline header{display:flex;gap:24px;align-items:center}.s-tline .ph{width:120px;height:120px;border-radius:50%;border:5px solid #6d3fd1;background:#ede7fb;color:#b9a7ec}
.s-tline h1{font:900 40px Montserrat,sans-serif;color:#5a2bc0;text-transform:uppercase}.s-tline .tt{color:#6d3fd1;font-weight:600;font-size:15px}.s-tline .ct{font-size:12px;color:#777}.s-tline .lead{margin:20px 0 6px}
.s-tline h2{font:800 14px Montserrat;letter-spacing:.24em;text-transform:uppercase;margin:24px 0 12px}.s-tline .r{display:grid;grid-template-columns:70px 1fr;gap:18px;padding-bottom:14px;border-left:2px solid #d9cdf6;margin-left:60px;padding-left:20px;position:relative}
.s-tline .r>b{position:absolute;left:-80px;color:#6d3fd1;font:800 16px Montserrat}.s-tline .r:before{content:"";position:absolute;left:-7px;top:3px;width:12px;height:12px;border-radius:50%;background:#6d3fd1}.s-tline .r>div{grid-column:1/-1}
.s-tline h4{font-size:14px;color:#2b1a59}.s-tline small{color:#888}.s-tline .g2{display:grid;grid-template-columns:1fr 1fr;gap:30px}
/* 11 compact */
.s-compact{padding:36px 40px}.s-compact header{background:#0f766e;color:#fff;border-radius:10px;padding:24px 28px;display:flex;justify-content:space-between;gap:20px}
.s-compact h1{font:800 34px Montserrat,sans-serif;text-transform:uppercase}.s-compact .tt{opacity:.9}.s-compact .ct{text-align:right;font-size:12px}.s-compact .g{display:grid;grid-template-columns:1.4fr 1fr;gap:32px;margin-top:10px}
.s-compact h2{font:800 13px Montserrat;letter-spacing:.2em;text-transform:uppercase;color:#0f766e;margin:18px 0 8px;border-bottom:1.5px solid #ccebe7;padding-bottom:3px}.s-compact .it{margin-bottom:10px}.s-compact .cm{color:#0f766e;font-size:12px}
/* 12 portfolio */
.s-folio{padding:46px 48px}.s-folio header{display:flex;gap:24px;align-items:center}.s-folio .ph{width:110px;height:110px;border-radius:50%;background:#fde2ea;color:#f9a8c0}
.s-folio h1{font:800 34px Montserrat,sans-serif}.s-folio .tt{color:#e11d74;font-weight:600}.s-folio .ct{font-size:12px;color:#777}.s-folio .lead{margin:18px 0}.s-folio h2{font:800 14px Montserrat;margin:18px 0 10px}
.s-folio .tiles{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}.s-folio .tiles div{height:120px;border-radius:10px;display:flex;align-items:flex-end;padding:12px;color:#fff;font-weight:600;font-size:12.5px;line-height:1.25}
.s-folio .t0{background:linear-gradient(135deg,#fb7185,#e11d74)}.s-folio .t1{background:linear-gradient(135deg,#60a5fa,#4f46e5)}.s-folio .t2{background:linear-gradient(135deg,#4ade80,#16a34a)}.s-folio .t3{background:linear-gradient(135deg,#a78bfa,#7c3aed)}.s-folio .t4{background:linear-gradient(135deg,#fb923c,#ea580c)}.s-folio .t5{background:linear-gradient(135deg,#f472b6,#a855f7)}
.s-folio .g{display:grid;grid-template-columns:1.5fr 1fr;gap:32px}.s-folio .it{margin-bottom:10px}.s-folio .cm{color:#e11d74;font-size:12px}
/* 13 bold type */
.s-bold{padding:50px 52px}.s-bold h1{font:900 82px/.92 Montserrat,sans-serif;text-transform:uppercase;letter-spacing:-.02em;color:#111}.s-bold h1 em{font-style:normal;color:#2563eb}
.s-bold .rule{height:4px;background:#111;margin:20px 0 12px}.s-bold .tt{font-size:14px;letter-spacing:.36em;text-transform:uppercase;font-weight:600}.s-bold .lead{font-size:15px;margin:18px 0 10px}
.s-bold .g{display:grid;grid-template-columns:1fr 1fr;gap:40px}.s-bold h2{font:900 34px Montserrat;text-transform:uppercase;margin:20px 0 8px}.s-bold .it{margin-bottom:12px}.s-bold .cm{color:#2563eb;font-size:12px}.s-bold p{margin-bottom:4px}
/* 14 pastel */
.s-pastel{background:#fdf4f6;padding:44px 46px}.s-pastel header{text-align:center}.s-pastel .ph{width:120px;height:120px;border-radius:50%;margin:0 auto 12px;background:#fbd5e0;color:#f3a6bd;border:5px solid #fff;box-shadow:0 6px 20px rgba(240,150,180,.3)}
.s-pastel h1{font:500 38px "Playfair Display",serif;color:#a8476a}.s-pastel .tt{letter-spacing:.3em;text-transform:uppercase;font-size:11.5px;color:#a88;margin:6px 0}.s-pastel .ct{font-size:11.5px;color:#999}
.s-pastel .cd{background:#fff;border-radius:16px;padding:16px 20px;margin-top:16px;box-shadow:0 4px 18px rgba(200,140,170,.12)}.s-pastel .g{display:grid;grid-template-columns:1.2fr 1fr;gap:0 16px}
.s-pastel h2{font:500 17px "Playfair Display";color:#a8476a;margin-bottom:8px}.s-pastel .it{margin-bottom:10px}.s-pastel .cm{font-size:12px;color:#c07}.s-pastel p{font-size:12.5px;margin-bottom:4px}
/* 15 gulf */
.s-gulf{display:grid;grid-template-columns:230px 1fr}.s-gulf aside{background:#1f4a3a;color:#d9e8e0;padding:44px 24px;min-height:1123px}.s-gulf .ph{width:140px;height:160px;border-radius:8px;margin:0 auto 22px;background:#2c5e4b;color:#6f9a87}
.s-gulf h3{font-size:11px;letter-spacing:.24em;text-transform:uppercase;color:#d8b25a;margin:22px 0 8px}.s-gulf small{display:block;font-size:10px;letter-spacing:.14em;text-transform:uppercase;color:#d8b25a}.s-gulf aside p{font-size:12px;margin-bottom:6px}
.s-gulf main{padding:50px 42px}.s-gulf h1{font:800 36px Montserrat,sans-serif;color:#1f4a3a;text-transform:uppercase}.s-gulf .tt{color:#b88a2c;letter-spacing:.3em;text-transform:uppercase;font-size:12px;font-weight:600;margin-top:6px}
.s-gulf h2{font:800 13px Montserrat;letter-spacing:.2em;text-transform:uppercase;color:#1f4a3a;margin:24px 0 8px}.s-gulf .it{margin-bottom:12px}.s-gulf .cm{color:#b88a2c;font-size:12px}.s-gulf li::marker{color:#d8b25a}
/* 16 boarding pass */
.s-ticket{background:#e8f0fb;padding:40px 44px;color:#0f172a}.s-ticket .tk{background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 6px 18px rgba(30,64,175,.12);margin-bottom:18px}
.s-ticket .th{background:#1d4ed8;color:#fff;display:flex;justify-content:space-between;padding:11px 22px;font-size:11px;font-weight:700;letter-spacing:.18em}.s-ticket .tb{display:grid;grid-template-columns:1fr 190px}
.s-ticket .tm{padding:18px 22px}.s-ticket .ts{border-left:2px dashed #cbd5e1;padding:18px 20px}.s-ticket small{display:block;font-size:9px;letter-spacing:.2em;color:#64748b;text-transform:uppercase;margin-top:6px}
.s-ticket h1{font:800 26px Montserrat,sans-serif;margin-bottom:4px}.s-ticket .big{font:800 26px Montserrat}.s-ticket .rt{display:flex;align-items:center;gap:14px;margin:12px 0 6px;font:800 34px Montserrat;color:#1d4ed8}.s-ticket .rt i{flex:1;border-top:2px dotted #1d4ed8}
.s-ticket .fx{display:grid;grid-template-columns:1fr 1fr 1fr;gap:10px}.s-ticket .fx b{font-size:12.5px}.s-ticket .bc{margin-top:14px;color:#0f172a}
.s-ticket .st{background:#fff;border-radius:14px;padding:16px 22px;display:grid;grid-template-columns:1fr 190px;gap:16px;margin-bottom:14px}.s-ticket .st h3{font-size:16px;margin:2px 0}.s-ticket .st p{font-size:12px}
.s-ticket .ss{border-left:2px dashed #cbd5e1;padding-left:16px}.s-ticket .ok{color:#16a34a;font-size:12px}.s-ticket .fl{color:#1d4ed8;font-size:12px}.s-ticket .ft{grid-template-columns:1fr}
/* 17 instagram */
.s-insta{padding:40px 60px;background:#fafafa}.s-insta .hd{display:flex;gap:34px;align-items:center}.s-insta .ph{width:140px;height:140px;border-radius:50%;border:4px solid #fff;outline:3px solid #e1306c;background:#eee;color:#bbb}
.s-insta h1{font-size:22px;font-weight:600}.s-insta .nums{display:flex;gap:30px;margin:8px 0}.s-insta .nums b{display:block;font-size:18px}.s-insta .nums small{color:#777;font-size:11.5px}.s-insta .hd p{font-size:12.5px}
.s-insta .btns{display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;margin:20px 0}.s-insta .btns span{background:#efefef;border-radius:8px;text-align:center;padding:7px;font-size:12px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.s-insta .btns .b1{background:#0095f6;color:#fff}
.s-insta .hl{display:flex;gap:18px;margin-bottom:18px;border-bottom:1px solid #ddd;padding-bottom:16px}.s-insta .hl div{width:70px;text-align:center}.s-insta .hl i{display:flex;width:60px;height:60px;border-radius:50%;border:2px solid #ddd;align-items:center;justify-content:center;font-size:24px;font-style:normal;margin:0 auto 4px;background:#fff}.s-insta .hl small{font-size:10.5px;line-height:1.2;display:block}
.s-insta .grid{display:grid;grid-template-columns:repeat(3,1fr);gap:4px}.s-insta .grid div{aspect-ratio:1;display:flex;flex-direction:column;justify-content:flex-end;padding:12px;color:#fff;font-size:11.5px;line-height:1.25}.s-insta .grid b{font-size:14px}.s-insta .grid small{opacity:.85}
.s-insta .g0{background:linear-gradient(160deg,#f472b6,#be185d)}.s-insta .g1{background:linear-gradient(160deg,#a78bfa,#6d28d9)}.s-insta .g2{background:linear-gradient(160deg,#60a5fa,#1d4ed8)}.s-insta .g3{background:linear-gradient(160deg,#34d399,#047857)}.s-insta .g4{background:linear-gradient(160deg,#fbbf24,#b45309)}.s-insta .g5{background:linear-gradient(160deg,#fb7185,#be123c)}.s-insta .g6{background:linear-gradient(160deg,#38bdf8,#0369a1)}.s-insta .g7{background:linear-gradient(160deg,#c084fc,#7e22ce)}.s-insta .g8{background:linear-gradient(160deg,#4ade80,#15803d)}
/* 18 magazine */
.s-mag{background:linear-gradient(170deg,#ffb347 0%,#ffcc33 45%,#ff8a1f 100%);padding:34px 40px;color:#111}.s-mag h1{font:700 150px/0.9 Oswald,sans-serif;color:#c81e1e;letter-spacing:-.01em}
.s-mag .bar{display:flex;justify-content:space-between;border-top:2px solid #111;border-bottom:2px solid #111;padding:4px 0;font:500 11px Oswald;letter-spacing:.14em;margin:8px 0 18px}
.s-mag h2{font:900 34px/1.12 "Playfair Display",serif;max-width:560px;position:relative;z-index:2}.s-mag mark{background:#111;color:#fff;padding:0 6px;box-decoration-break:clone;-webkit-box-decoration-break:clone}
.s-mag .stk{position:absolute;right:46px;top:300px;width:130px;height:130px;border-radius:50%;background:#ffe600;border:3px solid #111;display:flex;flex-direction:column;align-items:center;justify-content:center;font:700 30px/1 Oswald;transform:rotate(-12deg);text-align:center;z-index:3}.s-mag .stk small{font-size:12px;line-height:1.1;padding:0 12px}
.s-mag .cl{position:relative;z-index:2;max-width:360px;margin-top:22px}.s-mag h3{font:700 22px Oswald;color:#c81e1e;text-transform:uppercase;margin-top:12px}.s-mag .cl p{font-size:12px;font-weight:600}.s-mag .al{color:#111}
.s-mag .hero{position:absolute;right:-30px;bottom:-10px;width:430px;height:560px;z-index:1}.s-mag .hero .ph{width:100%;height:100%;color:#a3430f;border-radius:200px 200px 0 0}.s-mag .hero .sil svg{width:100%;height:100%;margin:0}
/* 19 metro */
.s-metro{padding:44px 40px}.s-metro h1{font:800 32px Montserrat,sans-serif;text-transform:uppercase}.s-metro .tt{font-size:12.5px;color:#555}.s-metro .map{width:100%;height:auto;margin:10px 0}
.s-metro .sn{font:700 12.5px Inter,sans-serif;fill:#111}.s-metro .ss{font:400 11px Inter;fill:#777}.s-metro .yh{font:700 11px Inter;fill:#fff;letter-spacing:.08em}.s-metro .lead{font-size:13px;margin-bottom:14px}
.s-metro .lg{display:grid;grid-template-columns:repeat(3,1fr);gap:16px}.s-metro .lg div{border-left:5px solid;padding-left:10px;font-size:11.5px}.s-metro .lg b{display:block;font-size:12px}.s-metro .lg .r{border-color:#e0262b}.s-metro .lg .b{border-color:#2563eb}.s-metro .lg .g{border-color:#22a45a}.s-metro .ln{font-size:12px;margin-top:14px;color:#444}
/* 20 chat */
.s-chat{background:#ece5dd}.s-chat header{background:#075e54;color:#fff;display:flex;gap:14px;align-items:center;padding:16px 26px}.s-chat .ph{width:52px;height:52px;border-radius:50%;background:#cfd8dc;color:#90a4ae}.s-chat header b{font-size:16px;display:block}.s-chat header small{opacity:.8;font-size:11.5px}
.s-chat .body{padding:12px 30px 20px;display:flex;flex-direction:column}.s-chat .day{align-self:center;background:#e1f3fb;color:#555;font-size:11px;padding:3px 12px;border-radius:8px;margin-bottom:10px}
.s-chat .q,.s-chat .a{max-width:76%;padding:6px 11px 3px;border-radius:10px;margin:3px 0;font-size:12px;line-height:1.4;box-shadow:0 1px 1px rgba(0,0,0,.12)}.s-chat .q{align-self:flex-end;background:#dcf8c6}.s-chat .a{align-self:flex-start;background:#fff}
.s-chat small{display:block;text-align:right;font-size:9.5px;color:#8a9a8a;margin-top:0}
/* 21 terminal */
.s-term{background:#0b0f0c;color:#c8f7c5;font:13px/1.65 "JetBrains Mono",ui-monospace,monospace;padding:28px}.s-term .bar{display:flex;gap:7px;align-items:center;background:#1a1f1b;border-radius:8px 8px 0 0;padding:9px 12px;color:#7a8a7c;font-size:11px}
.s-term .bar i{width:11px;height:11px;border-radius:50%;background:#ff5f56}.s-term .bar i:nth-child(2){background:#ffbd2e}.s-term .bar i:nth-child(3){background:#27c93f}.s-term .bar span{margin-left:8px}
.s-term .sc{border:1px solid #1f2a21;border-top:0;padding:18px 22px;min-height:1000px}.s-term p{margin:0}.s-term .p{color:#4ade80}.s-term h1{font:700 20px "JetBrains Mono";color:#fff}.s-term .g{color:#4ade80}.s-term .y{color:#facc15}.s-term .o{color:#fb923c}.s-term .d{color:#a3e3a0;padding-left:16px}
.s-term .sc>p:has(.p){margin-top:12px}.s-term .cur{display:inline-block;width:9px;height:16px;background:#4ade80;vertical-align:-3px}
/* 22 game */
.s-game{background:#1e1036;padding:34px;color:#e9e3ff}.s-game .fr{border:4px solid #f5b80b;border-radius:10px;padding:22px 24px;min-height:1050px;box-shadow:0 0 0 4px #1e1036,0 0 0 7px #8b5cf6}
.s-game h1{font:400 24px "Press Start 2P",monospace;color:#f5b80b;line-height:1.3}.s-game .cl{font:400 9px/1.6 "Press Start 2P";color:#c4b5fd;margin:8px 0 16px}
.s-game .top{display:grid;grid-template-columns:170px 1fr;gap:20px}.s-game .av{width:170px;height:200px;border:3px solid #8b5cf6;border-radius:6px;background:#2e1a55;color:#8b5cf6}
.s-game .stats div{display:grid;grid-template-columns:1fr 40px;font:400 9px "Press Start 2P";margin-bottom:9px}.s-game .stats b{text-align:right;color:#f5b80b;font-weight:400}.s-game .stats i{grid-column:1/-1;height:8px;background:#3b2470;margin-top:5px}.s-game .stats u{display:block;height:100%}
.s-game h2{font:400 11px "Press Start 2P";color:#f5b80b;margin:20px 0 10px}.s-game .q{display:flex;justify-content:space-between;gap:12px;border:2px solid #4c2f8f;background:#2a1650;padding:10px 12px;margin-bottom:7px;font-size:12.5px}.s-game .q b{color:#f5b80b;font:400 9px "Press Start 2P";white-space:nowrap;align-self:center}
.s-game .ach{display:block}.s-game .inv{display:grid;grid-template-columns:repeat(6,1fr);gap:8px}.s-game .inv div{border:2px solid #4c2f8f;background:#2a1650;text-align:center;padding:8px 4px;height:84px}.s-game .inv i{display:block;font-size:24px;font-style:normal}.s-game .inv small{font-size:10px;line-height:1.2;display:block}.s-game .ps{color:#f87171!important}
/* 23 poster */
.s-poster{background:radial-gradient(ellipse at 50% 38%,#5a0b0b 0%,#1a0505 45%,#050505 75%);color:#eee;text-align:center;padding:40px 50px}.s-poster .tag{font-size:11px;letter-spacing:.5em;color:#ccc}
.s-poster .glow{width:430px;height:430px;margin:40px auto 0;border-radius:50%;box-shadow:0 0 90px 20px rgba(220,38,38,.55);overflow:hidden}.s-poster .glow .ph{width:100%;height:100%;background:#2a0808;color:#000}.s-poster .glow .sil svg{width:100%;height:100%;margin:0;color:#000}
.s-poster .qs{display:grid;grid-template-columns:1fr auto 1fr;gap:24px;align-items:center;font:italic 14px "Playfair Display",serif;color:#f3c1c1;margin:26px 0 6px;min-height:40px}.s-poster .st{color:#fbbf24;font-style:normal;letter-spacing:.2em}
.s-poster h1{font:700 76px/1 Oswald,sans-serif;letter-spacing:.02em;margin-top:18px}.s-poster .tt{color:#ef4444;letter-spacing:.55em;font-size:14px;text-transform:uppercase;margin:12px 0 40px}
.s-poster .cr{font:400 12.5px/1.55 Oswald,sans-serif;letter-spacing:.06em;color:#cfcfcf;border-top:1px solid #333;padding-top:18px}.s-poster .cr b{color:#fff;font-weight:700}
/* 24 receipt */
.s-receipt{background:#d8d4cc;padding:46px 0}.s-receipt .rc{width:440px;margin:0 auto;background:#fffefb;font:12px/1.55 "JetBrains Mono",monospace;color:#222;padding:30px 28px 36px;box-shadow:0 8px 24px rgba(0,0,0,.15)}
.s-receipt h1{font:700 22px "JetBrains Mono";text-align:center;margin:4px 0}.s-receipt .c{text-align:center}.s-receipt hr{border:0;border-top:1.5px dashed #999;margin:12px 0}.s-receipt hr.d{border-top-style:double;border-top-width:4px}
.s-receipt .rw{white-space:pre-wrap}.s-receipt .rw span:first-child{white-space:pre-wrap}.s-receipt .bc{margin:16px 0 10px;height:54px}
/* 25 stickers */
.s-stick{background:#f1e9dc;background-image:radial-gradient(#e6dccb 1px,transparent 1px);background-size:14px 14px;padding:44px 46px}.s-stick h1{font:700 52px/1.05 Caveat,cursive;color:#1e2a5a;max-width:480px}
.s-stick .tt{font:600 24px Caveat;color:#dc2626}.s-stick .pol{position:absolute;right:56px;top:40px;width:220px;background:#fff;padding:12px 12px 36px;transform:rotate(4deg);box-shadow:0 6px 18px rgba(0,0,0,.18)}
.s-stick .pol .ph{width:196px;height:196px;background:#dbeafe;color:#60a5fa}.s-stick .pol span{position:absolute;bottom:8px;left:0;right:0;text-align:center;font:600 20px Caveat}
.s-stick .pol:before,.s-stick .n:before{content:"";position:absolute;top:-10px;left:50%;width:70px;height:20px;background:rgba(250,220,100,.75);transform:translateX(-50%) rotate(-3deg)}
.s-stick .n{position:relative;padding:18px 18px 14px;box-shadow:0 4px 12px rgba(0,0,0,.12);margin-top:26px;font-size:12px}.s-stick .n h3{font:700 26px Caveat;margin-bottom:4px;color:#1e2a5a}.s-stick .n p{margin-bottom:3px}
.s-stick .y{background:#fef3a7;width:380px;transform:rotate(-2deg);margin-top:120px}.s-stick .g{background:#d6f5d6;width:350px;margin-left:340px;transform:rotate(2deg);margin-top:-40px}.s-stick .b{background:#dbeafe;width:300px;transform:rotate(-3deg);margin-top:-30px}
.s-stick .p{background:#fbd5e6;width:340px;margin-left:360px;transform:rotate(-2deg);margin-top:-70px}.s-stick .w{background:#fff;width:330px;transform:rotate(2deg);margin-left:20px;margin-top:-10px}
.s-stick .cta{font:700 30px Caveat;color:#dc2626;text-align:center;margin-top:40px}
/* 26 канал-лента */
.s-chan{background:#dfe7d8;background-image:radial-gradient(rgba(80,110,70,.08) 2px,transparent 2px);background-size:22px 22px}.s-chan header{display:flex;gap:14px;align-items:center;background:#fff;padding:16px 30px;border-bottom:1px solid #d5dccf}
.s-chan .ph{width:56px;height:56px;border-radius:50%;background:#7aa3c8;color:#e3eef8}.s-chan h1{font-size:18px}.s-chan header small{color:#7b8a99}.s-chan .feed{padding:18px 60px 24px;display:flex;flex-direction:column;gap:12px}
.s-chan .po{background:#fff;border-radius:14px 14px 14px 4px;padding:12px 16px 8px;box-shadow:0 1px 2px rgba(0,0,0,.12);font-size:12.5px;line-height:1.5}.s-chan .po>b{display:block;font-size:13.5px;margin-bottom:3px;color:#1f5b8a}
.s-chan .pin{border-left:4px solid #3b82c4}.s-chan .pn{display:block;color:#3b82c4;font-size:10.5px;margin-bottom:3px}.s-chan .mt{display:block;text-align:right;color:#9aa5b1;font-size:10px;margin-top:4px}
/* 27 орнамент */
.s-orn{background:#fbf6ec;padding:30px}.s-orn .bd{position:absolute;inset:14px;border:14px solid transparent;border-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='42' height='42' viewBox='0 0 42 42'%3E%3Crect width='42' height='42' fill='%23b91c1c'/%3E%3Cpath d='M21 6c-6 0-9 5-6 9 2 3 6 2 6-1M21 6c6 0 9 5 6 9-2 3-6 2-6-1M21 36c-6 0-9-5-6-9 2-3 6-2 6 1M21 36c6 0 9-5 6-9-2-3-6-2-6 1M6 21c0-6 5-9 9-6 3 2 2 6-1 6M36 21c0-6-5-9-9-6-3 2-2 6 1 6M6 21c0 6 5 9 9 6 3-2 2-6-1-6M36 21c0 6-5 9-9 6-3-2-2-6 1-6' fill='none' stroke='%23f5c542' stroke-width='2.2' stroke-linecap='round'/%3E%3C/svg%3E") 14 round}
.s-orn .in{position:relative;padding:34px 40px}.s-orn header{text-align:center}.s-orn .ph{width:110px;height:110px;border-radius:50%;margin:0 auto 12px;background:#f3e3c4;color:#c99a4a;border:4px solid #b91c1c}
.s-orn h1{font:700 36px "Playfair Display",serif;color:#7f1d1d}.s-orn .tt{letter-spacing:.3em;text-transform:uppercase;font-size:12px;color:#b45309;margin:6px 0}.s-orn .ct{font-size:11.5px;color:#6b4f2a}
.s-orn .dv{height:24px;margin:16px auto;width:72%;border-radius:4px;background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='42' height='42' viewBox='0 0 42 42'%3E%3Crect width='42' height='42' fill='%23b91c1c'/%3E%3Cpath d='M21 6c-6 0-9 5-6 9 2 3 6 2 6-1M21 6c6 0 9 5 6 9-2 3-6 2-6-1M21 36c-6 0-9-5-6-9 2-3 6-2 6 1M21 36c6 0 9-5 6-9-2-3-6-2-6 1M6 21c0-6 5-9 9-6 3 2 2 6-1 6M36 21c0-6-5-9-9-6-3 2-2 6 1 6M6 21c0 6 5 9 9 6 3-2 2-6-1-6M36 21c0 6-5 9-9 6-3-2-2-6 1-6' fill='none' stroke='%23f5c542' stroke-width='2.2' stroke-linecap='round'/%3E%3C/svg%3E") repeat-x center/24px 24px}
.s-orn .lead{text-align:center;font-size:13px;color:#3f2a14;max-width:600px;margin:0 auto 6px}.s-orn .g{display:grid;grid-template-columns:1.4fr 1fr;gap:34px}
.s-orn h2{font:700 15px "Playfair Display";color:#b91c1c;margin:18px 0 8px;border-bottom:2px solid #f5c542;padding-bottom:3px}.s-orn .it{margin-bottom:10px}.s-orn .cm{color:#b45309;font-size:12px}.s-orn p{font-size:12.5px;margin-bottom:4px}
/* 28 Бишкек → Дубай */
.s-fru{background:#0f1b2d;color:#e6ecf5;padding:40px 44px}.s-fru .tk{display:grid;grid-template-columns:1fr 200px;background:linear-gradient(135deg,#f8e7b5,#e0b75c);color:#1b1405;border-radius:18px;overflow:hidden}
.s-fru .l{padding:20px 26px}.s-fru .hd{display:flex;justify-content:space-between;font-size:10.5px;font-weight:700;letter-spacing:.2em}.s-fru .rt{display:flex;align-items:center;gap:20px;margin:14px 0}.s-fru .rt b{font:800 52px/1 Montserrat,sans-serif}.s-fru .rt small{display:block;font-size:11px;letter-spacing:.1em;text-transform:uppercase}.s-fru .rt i{font-style:normal;font-size:28px;flex:1;text-align:center;border-bottom:2px dashed #1b1405;line-height:.4}
.s-fru small{font-size:9.5px;letter-spacing:.18em;text-transform:uppercase;opacity:.75}.s-fru h1{font:800 24px Montserrat;margin:2px 0 4px}.s-fru .ps p{font-weight:600}.s-fru .fx{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-top:12px}.s-fru .fx b{display:block;font-size:13px}
.s-fru .r{border-left:2px dashed rgba(27,20,5,.5);padding:20px 18px;text-align:center}.s-fru .r .ph{width:110px;height:110px;border-radius:50%;margin:0 auto 10px;background:#1b1405;color:#e0b75c}.s-fru .r .bc{color:#1b1405;margin-bottom:8px}.s-fru .r small{text-transform:none;letter-spacing:0;font-size:10.5px}
.s-fru .lead{margin:22px 0 4px;color:#c9d4e4}.s-fru .g{display:grid;grid-template-columns:1.4fr 1fr;gap:30px}.s-fru h2{font:700 13px Montserrat;letter-spacing:.2em;text-transform:uppercase;color:#e0b75c;margin:18px 0 8px}
.s-fru .it{margin-bottom:10px}.s-fru .cm{color:#e0b75c;font-size:12px}.s-fru p{font-size:12.5px;margin-bottom:4px}.s-fru .tags span{display:inline-block;border:1px solid #e0b75c;color:#f8e7b5;border-radius:20px;padding:2px 10px;margin:0 5px 6px 0;font-size:11.5px}
/* 29 сериал */
.s-series{background:#0b0b10;color:#e8e8ee}.s-series .hero{position:relative;height:470px;overflow:hidden}.s-series .hero>.ph{position:absolute;right:0;top:0;width:470px;height:470px;background:linear-gradient(135deg,#3b2a55,#1b1426);color:#4b3a68}
.s-series .ov{position:absolute;inset:0;padding:44px 46px;background:linear-gradient(90deg,#0b0b10 45%,rgba(11,11,16,.6) 70%,transparent)}.s-series .ov>small{letter-spacing:.35em;color:#f5a524;font-size:11px;font-weight:700}
.s-series h1{font:700 58px/1 Oswald,sans-serif;margin:10px 0 14px;max-width:470px}.s-series .meta{display:flex;gap:12px;align-items:center;font-size:12.5px}.s-series .meta b{color:#4ade80}.s-series .bx{border:1px solid #888;padding:0 5px;font-size:11px}
.s-series .ov p{max-width:420px;margin:12px 0 16px;font-size:13.5px}.s-series .btn{display:flex;gap:10px}.s-series .btn span{background:rgba(255,255,255,.18);padding:8px 18px;border-radius:5px;font-weight:600;font-size:13px}.s-series .btn .pl{background:#fff;color:#000}.s-series .gn{display:block;margin-top:14px;color:#aaa;font-size:11.5px}
.s-series h2{font:600 18px Montserrat,sans-serif;margin:22px 46px 10px}.s-series .ep{display:grid;grid-template-columns:30px 150px 1fr;gap:16px;align-items:center;margin:0 46px;padding:12px 0;border-bottom:1px solid #26262e}.s-series .ep>b{font-size:22px;color:#888}
.s-series .th{height:84px;border-radius:6px;background:linear-gradient(135deg,#f5a524,#8b2c6e);display:flex;align-items:flex-end;padding:8px;font:700 18px Oswald}.s-series .ep:nth-of-type(2n) .th{background:linear-gradient(135deg,#2563eb,#7c3aed)}.s-series h3{font-size:14px}.s-series .ep small{color:#999}.s-series .ep p{font-size:12px;color:#c8c8d0;margin-top:3px}
.s-series .g{display:grid;grid-template-columns:1fr 1fr;gap:30px;margin:0 46px 30px}.s-series .g p{font-size:12.5px;color:#c8c8d0;margin-bottom:6px}
/* 30 плейлист */
.s-play{background:linear-gradient(180deg,#5b3fa8 0,#2a1f4f 330px,#14111f 600px);color:#eee;padding:40px 40px 30px}.s-play header{display:flex;gap:26px;align-items:flex-end}.s-play .cv{width:210px;height:210px;border-radius:6px;box-shadow:0 10px 30px rgba(0,0,0,.5);background:linear-gradient(135deg,#f472b6,#7c3aed);color:rgba(255,255,255,.55)}
.s-play header small{font-size:11.5px;font-weight:600}.s-play h1{font:900 50px/1.02 Montserrat,sans-serif;margin:6px 0 10px}.s-play header p{font-size:13px;color:#d8d0ee;margin-bottom:6px}.s-play .ctl{display:flex;gap:22px;align-items:center;margin:24px 0 14px;font-size:24px;color:#bbb}
.s-play .ctl .pl{width:56px;height:56px;border-radius:50%;background:#a78bfa;color:#14111f;display:flex;align-items:center;justify-content:center;font-size:22px}.s-play .hd,.s-play .tr{display:grid;grid-template-columns:34px 1.4fr 1fr 60px;gap:12px;align-items:center;padding:7px 10px;font-size:12.5px}
.s-play .hd{color:#aaa;border-bottom:1px solid #3a3150;font-size:11px;letter-spacing:.1em;text-transform:uppercase}.s-play .tr span:first-child{color:#aaa;text-align:center}.s-play .tr b{display:block;font-size:13.5px;color:#fff}.s-play .tr small{color:#aaa}.s-play .tr span:nth-child(3){color:#bbb}.s-play .tr span:last-child{color:#aaa;text-align:right}
.s-play .tr.on b,.s-play .tr.on span:first-child{color:#c4b5fd}.s-play h2{font:700 16px Montserrat;margin:22px 0 10px}.s-play .tags span{display:inline-block;background:#2f2745;border-radius:20px;padding:4px 12px;margin:0 6px 7px 0;font-size:12px}.s-play .ft{margin-top:18px;color:#aaa;font-size:12px}
/* 31 поиск */
.s-search{padding:30px 36px;font-family:Arial,Helvetica,sans-serif;color:#202124}.s-search .top{display:flex;gap:22px;align-items:center}.s-search .lg{font:700 26px Montserrat,sans-serif;color:#3b5bdb}.s-search .sb{flex:1;border:1px solid #dfe1e5;border-radius:24px;padding:10px 20px;font-size:15px;display:flex;justify-content:space-between;box-shadow:0 1px 4px rgba(32,33,36,.18)}.s-search .sb i{font-style:normal}
.s-search .tabs{display:flex;gap:22px;margin:16px 0 0 0;font-size:13px;color:#5f6368;border-bottom:1px solid #ebebeb}.s-search .tabs span{padding-bottom:8px}.s-search .tabs .on{color:#3b5bdb;border-bottom:3px solid #3b5bdb}.s-search .cnt{display:block;margin:10px 0 0 0;color:#70757a;font-size:12px}
.s-search .g{display:grid;grid-template-columns:1fr 230px;gap:28px;margin-top:12px}.s-search .res{margin-bottom:18px}.s-search .res small{color:#4d5156;font-size:12px}.s-search .res h3{color:#1a0dab;font-size:17px;font-weight:400;margin:2px 0 3px}.s-search .res p{font-size:12.5px;color:#4d5156;line-height:1.55}
.s-search .paa{border:1px solid #dadce0;border-radius:8px;padding:12px 14px}.s-search .paa>b{font-size:15px;font-weight:400}.s-search .paa div{border-top:1px solid #ebebeb;padding:9px 0}.s-search .paa span{display:block;font-size:13.5px}.s-search .paa small{color:#4d5156;font-size:12px}
.s-search aside{border:1px solid #dadce0;border-radius:8px;padding:14px}.s-search aside .ph{width:100%;height:170px;border-radius:6px;background:#e8eaed;color:#bdc1c6;margin-bottom:10px}.s-search aside h2{font-size:20px;font-weight:400}.s-search aside small{color:#70757a}.s-search aside p{font-size:12px;margin:6px 0}.s-search aside h3{font-size:14px;margin-top:10px;font-weight:400}
/* 32 карта пути */
.s-route{background:#f4efe3;padding:40px 44px}.s-route h1{font:700 34px "Playfair Display",serif;color:#1e3a5f}.s-route .tt{font-size:12px;letter-spacing:.24em;text-transform:uppercase;color:#a0522d}.s-route .map{width:100%;height:auto;margin:6px 0}
.s-route .land{fill:#e6dcc4;stroke:#d2c4a3;stroke-width:2}.s-route .rt{fill:none;stroke:#c0392b;stroke-width:4;stroke-dasharray:10 8;stroke-linecap:round}.s-route circle.w{fill:#c0392b}.s-route circle.e{fill:#1e3a5f}.s-route .nm{font:700 14px Inter,sans-serif;fill:#fff}
.s-route .t1{font:700 14px Inter,sans-serif;fill:#1e2a38}.s-route .t2{font:400 11.5px Inter;fill:#6b5b45}.s-route .fl{font:700 14px Inter;fill:#c0392b}.s-route .lead{font-size:13px;margin-bottom:6px}.s-route .g{display:grid;grid-template-columns:1fr 1fr 1fr;gap:24px}
.s-route h2{font:700 14px "Playfair Display";color:#a0522d;margin:12px 0 6px}.s-route p{font-size:12px}
/* 33 тетрадь */
.s-note{background:#fff;background-image:linear-gradient(#d9e5f2 1px,transparent 1px),linear-gradient(90deg,#d9e5f2 1px,transparent 1px);background-size:20px 20px;color:#1e3a8a;font-family:Caveat,cursive}.s-note .mg{position:absolute;left:96px;top:0;bottom:0;border-left:2px solid #ef4444}
.s-note .in{padding:40px 50px 40px 120px;font-size:21px;line-height:1.25}.s-note .dt{text-align:right;font-size:20px;color:#475569}.s-note h1{font:700 46px Caveat;color:#0f172a}.s-note .tt{font-size:26px;color:#dc2626;margin-bottom:6px}
.s-note .ph-w{position:absolute;right:60px;top:70px;transform:rotate(3deg);background:#fff;padding:8px;box-shadow:0 3px 10px rgba(0,0,0,.2)}.s-note .ph{width:130px;height:150px}.s-note h2{font:700 27px Caveat;color:#0f172a;margin:12px 0 2px;text-decoration:underline wavy #f59e0b}
.s-note p{margin:1px 0}.s-note .d{padding-left:22px}.s-note .y{color:#64748b}.s-note .hl{background:linear-gradient(transparent 55%,#fde68a 55%)}.s-note .st{color:#16a34a}.s-note .mk{position:absolute;right:28px;bottom:22px;font:700 50px Caveat;color:#dc2626;transform:rotate(-12deg);border:4px solid #dc2626;border-radius:50%;width:92px;height:92px;display:flex;align-items:center;justify-content:center}
/* 34 карточка игрока */
.s-card{background:radial-gradient(circle at 30% 20%,#1f6f5c,#0b2b26 70%);color:#eafff6;padding:46px 40px}.s-card .wrap{display:grid;grid-template-columns:300px 1fr;gap:34px}
.s-card .cd{height:450px;border-radius:24px 24px 120px 120px/24px 24px 70px 70px;background:linear-gradient(160deg,#e9f7ef,#9ad9bf 45%,#2f8f74);color:#062e25;padding:22px 20px;position:relative;box-shadow:0 14px 30px rgba(0,0,0,.4);border:3px solid #c9f2e0}
.s-card .tl{position:absolute;left:24px;top:26px;text-align:center}.s-card .tl b{display:block;font:800 50px/1 Montserrat,sans-serif}.s-card .tl small{display:block;font:700 15px Montserrat;margin-top:4px}
.s-card .pic{width:190px;height:190px;margin:6px 0 0 70px}.s-card .pic .ph{width:100%;height:100%;border-radius:50%;background:rgba(6,46,37,.12);color:rgba(6,46,37,.35)}.s-card h1{font:800 24px Montserrat;text-align:center;border-bottom:2px solid rgba(6,46,37,.35);margin:8px 10px;padding-bottom:6px;letter-spacing:.04em}
.s-card .sts{display:grid;grid-template-columns:1fr 1fr;gap:3px 18px;padding:0 24px;font:700 15px Montserrat}.s-card .sts b{font-weight:800;margin-right:4px}
.s-card .bk h2{font:800 30px Montserrat}.s-card .tt{color:#7ee2bd;font-weight:600;margin-bottom:8px}.s-card .bk p{font-size:12.5px;margin-bottom:4px}.s-card h3{font:700 12.5px Montserrat;letter-spacing:.2em;text-transform:uppercase;color:#7ee2bd;margin:16px 0 6px}
.s-card .rw{font-size:12.5px;border-bottom:1px solid rgba(255,255,255,.12);padding:4px 0}.s-card .sk{display:grid;grid-template-columns:1fr 120px 30px;gap:8px;align-items:center;font-size:12px;margin-bottom:4px}.s-card .sk i{height:6px;background:rgba(255,255,255,.15);border-radius:3px}.s-card .sk u{display:block;height:100%;background:#7ee2bd;border-radius:3px}
/* 35 страница приложения */
.s-app{padding:40px 50px;color:#1c1c1e}.s-app header{display:flex;gap:24px;align-items:center}.s-app .ic{width:130px;height:130px;border-radius:30px;overflow:hidden;background:linear-gradient(135deg,#06b6d4,#6366f1);display:flex;align-items:center;justify-content:center;box-shadow:0 6px 18px rgba(99,102,241,.35)}
.s-app .ic span{font:800 48px Montserrat,sans-serif;color:#fff}.s-app .ic .ph{width:100%;height:100%}.s-app h1{font:700 30px Montserrat}.s-app header small{color:#8e8e93;font-size:14px}.s-app .gb{display:flex;gap:12px;align-items:center;margin-top:12px}
.s-app .get{background:#2563eb;color:#fff;border-radius:20px;padding:5px 24px;font-weight:700;font-size:14px}.s-app .sh{color:#2563eb;font-size:18px}.s-app .info{display:grid;grid-template-columns:repeat(4,1fr);margin:24px 0 8px;border-top:1px solid #e5e5ea;border-bottom:1px solid #e5e5ea}
.s-app .info div{text-align:center;padding:10px 4px;border-right:1px solid #e5e5ea}.s-app .info div:last-child{border:0}.s-app .info b{display:block;font-size:18px;color:#3a3a3c}.s-app .info small{font-size:10.5px;color:#8e8e93;text-transform:uppercase;letter-spacing:.06em}
.s-app h2{font:700 18px Montserrat;margin:20px 0 10px}.s-app .shots{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}.s-app .shots div{height:210px;border-radius:18px;padding:18px;display:flex;flex-direction:column;justify-content:center;color:#fff}
.s-app .shots b{font:800 34px Montserrat}.s-app .shots span{font-size:13px}.s-app .s0{background:linear-gradient(160deg,#06b6d4,#0e7490)}.s-app .s1{background:linear-gradient(160deg,#6366f1,#4338ca)}.s-app .s2{background:linear-gradient(160deg,#f59e0b,#b45309)}
.s-app .lead{margin:16px 0 4px;font-size:13.5px}.s-app .wn{background:#f2f2f7;border-radius:12px;padding:12px 14px}.s-app .ln{border-bottom:1px solid #e5e5ea;padding:8px 0;font-size:12.5px}.s-app .ln small,.s-app .wn small{color:#8e8e93}.s-app .v{text-align:right;white-space:normal!important;max-width:65%;color:#3a3a3c}
@media print{.cvx{width:210mm!important;min-height:297mm;transform:none!important}}
`;
/* интерфейс раздела — в документе; листы резюме живут в Shadow DOM, чтобы стили студии их не задевали */
const CVX_UI_CSS = `
.cvx-gal{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:.9rem;margin-top:1rem}.cvx-card{cursor:pointer;border-radius:14px;border:1px solid var(--line);background:rgba(6,13,20,.45);padding:.5rem;transition:transform .3s var(--ease),border-color .3s var(--ease)}
.cvx-card:hover{transform:translateY(-3px);border-color:rgba(115,236,255,.45)}.cvx-card.on{border-color:var(--cyan2);box-shadow:0 0 0 1px var(--cyan2)}
.cvx-th{position:relative;overflow:hidden;border-radius:8px;background:#fff;aspect-ratio:794/1123}.cvx-th{pointer-events:none;contain:strict}.cvx-card{min-width:0}.cvx-card{pointer-events:auto}
.cvx-card b{display:block;font-size:13px;margin:.45rem .2rem .1rem}.cvx-card small{color:var(--muted);font-size:11.5px;margin:0 .2rem}
.cvx-grp{display:flex;gap:.4rem;flex-wrap:wrap;margin-top:.4rem}.cvx-grp i{font-style:normal;opacity:.55;font-size:.85em}.cvx-card{position:relative}.cvx-uae{display:inline-block;margin:.1rem .2rem .25rem;color:var(--gold,#e6c36a);border:1px solid rgba(230,195,106,.45);border-radius:20px;padding:0 .5rem;font-size:11px}.cvx-strip{display:flex;gap:.45rem;overflow-x:auto;padding:.2rem 0 .7rem;scrollbar-width:thin}.cvx-strip .cvx-card{flex:0 0 74px;padding:.25rem}.cvx-strip .cvx-card b{font-size:10.5px;margin:.25rem 0 0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.cvx-step{font-size:12px;letter-spacing:.14em;text-transform:uppercase;color:var(--cyan2);margin:1.4rem 0 .2rem}.cvx-bar{display:flex;align-items:center;gap:.8rem;flex-wrap:wrap;margin-bottom:.6rem}.cvx-bar b{font-size:15px}
.cvx-pr{position:absolute;top:.85rem;right:.85rem;z-index:2;font-size:10.5px;font-weight:700;padding:.1rem .45rem;border-radius:20px;background:rgba(0,0,0,.72);color:#fff}.cvx-pr.fr{background:#1f9d55}.cvx-pr.ok{background:#2a6df4}.cvx-strip .cvx-pr{top:.3rem;right:.3rem;font-size:9px;padding:0 .3rem}
.cvx-more{margin-top:1rem;padding:1.2rem 1.3rem}.cvx-x label{display:block;margin:.9rem 0 .35rem;font-size:13px;color:var(--muted)}.cvx-x input,.cvx-x textarea{display:block;width:100%;box-sizing:border-box;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.14);color:#f5f5f7;border-radius:12px;padding:.7rem .9rem;font:inherit;font-size:14px;line-height:1.55;outline:none}.cvx-x input:focus,.cvx-x textarea:focus{border-color:var(--cyan)}.cvx-more .btn{font-size:14px}.cvx-more .cv-acts{flex-wrap:wrap}.cvx-x{margin-top:.7rem}.cvx-x textarea{min-height:140px;width:100%}.cvx-let textarea{min-height:300px;width:100%;font:14px/1.55 inherit}
.cvx-imp textarea{min-height:190px}.cvx-file{display:flex;gap:.6rem;align-items:center;flex-wrap:wrap;margin:.6rem 0}.cvx-busy{opacity:.6;pointer-events:none}
@media (max-width:1100px){.cvx-gal{grid-template-columns:repeat(4,minmax(0,1fr))}}
@media (max-width:900px){.cvx-grp{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none}.cvx-grp button{white-space:nowrap;flex:none}.cvx-gal{grid-template-columns:repeat(3,minmax(0,1fr));gap:.55rem}.cv-wrap .cv-prev{order:-1}}
@media (max-width:560px){.cvx-gal{grid-template-columns:repeat(2,minmax(0,1fr))}.cvx-card b{font-size:12px}}
`;

/* ───── цены и оплата (сервер /cv/prices; админ меняет в Профиле) ───── */
let CVX_PR = { parse: 9, improve: 29, letter: 29, tailor: 49, pdf: 49 }, CVX_UN = [], CVX_ADM = false, CVX_PRT = 0;
const cvxFree = (s) => s.tags.includes('classic');   // классические стили — бесплатно (решение автора 13.12)
const cvxPaid = (s) => !cvxFree(s) && !CVX_ADM && !CVX_UN.includes(s.id);   // платный и ещё не оплачен → водяной знак
const cvxPrTag = (s) => cvxFree(s) ? `<span class="cvx-pr fr">${esc(CVX_W('Бесплатно','Акысыз','Free'))}</span>` : !cvxPaid(s) ? `<span class="cvx-pr ok">✓</span>` : `<span class="cvx-pr">${CVX_PR.pdf} ${esc(t('cr'))}</span>`;
async function cvxPrices(force){
  if (!(window.LIVE && LIVE.on && LIVE.api) || (!force && Date.now() - CVX_PRT < 60000)) return;
  try { const j = await LIVE.api('/cv/prices'); CVX_PR = Object.assign(CVX_PR, j.prices || {}); CVX_UN = j.unlocked || []; CVX_ADM = !!j.admin; CVX_PRT = Date.now(); if (S.view === 'cv') cvxDraw(); } catch (e) {}
}

/* ───── состояние и интерфейс ───── */
function cvxInit(){
  if (!document.getElementById('cvxCss')) { const st = document.createElement('style'); st.id = 'cvxCss'; st.textContent = CVX_UI_CSS; document.head.appendChild(st);
    const ln = document.createElement('link'); ln.rel = 'stylesheet'; ln.href = CVX_FONTS; document.head.appendChild(ln); }
  if (S.cv) return;
  let saved = null; try { saved = JSON.parse(localStorage.getItem(CVX_LS) || 'null'); } catch (e) {}
  S.cv = saved && saved.exp && !saved._demo ? saved : Object.assign(cvNew(S.lang), saved && saved.tpl ? { tpl: saved.tpl } : {});   // пример всегда свежий
  S.cvStep = S.cvStep || 'pick'; S.cvGrp = S.cvGrp || 'all'; S.cvMode = S.cvMode || 'form';
}
const cvNew = (l) => Object.assign(JSON.parse(JSON.stringify(CVX_DEMO[l] || CVX_DEMO.ru)), { lang: l, tpl: 'neon', photo: null, _demo: true });
function cvxSave(){ try { localStorage.setItem(CVX_LS, JSON.stringify(S.cv)); } catch (e) { try { localStorage.setItem(CVX_LS, JSON.stringify({ ...S.cv, photo: null })); } catch (_) {} } }
const cvxStyle = (id) => CVX_STYLES.find((s) => s.id === id) || CVX_STYLES[0];
const cvxName = (s) => s.n[{ ru: 0, ky: 1, en: 2 }[S.lang] || 0];
const CVX_GRP = { sp: ['Особые', 'Өзгөчө', 'Special'], cl: ['Классические', 'Классикалык', 'Classic'], cr: ['Креативные', 'Креативдүү', 'Creative'] };
function cvxSheet(c, styleId){ const s = cvxStyle(styleId); return `<div class="cvx s-${s.id}">${s.r(cvxModel(c))}</div>`; }
let CVX_SHEET = null;
function cvxMount(host, c, styleId){   // лист в Shadow DOM → возвращает корневой .cvx
  const root = host.shadowRoot || host.attachShadow({ mode: 'open' });
  if (root.adoptedStyleSheets !== undefined && typeof CSSStyleSheet === 'function' && 'replaceSync' in CSSStyleSheet.prototype) {
    if (!CVX_SHEET) { CVX_SHEET = new CSSStyleSheet(); CVX_SHEET.replaceSync(CVX_CSS); } root.adoptedStyleSheets = [CVX_SHEET]; root.innerHTML = cvxSheet(c, styleId);
  } else root.innerHTML = `<style>${CVX_CSS}</style>` + cvxSheet(c, styleId);
  return root.querySelector('.cvx'); }

function renderCV(){
  if (!$('cvTop')) return; cvxInit();
  if (S.cv._demo && S.cv.lang !== S.lang && !S.cv._touched) S.cv = Object.assign(cvNew(S.lang), { tpl: S.cv.tpl, photo: S.cv.photo });
  const vz = TEMPLATES.find((z) => z.id === 'vizitka');
  $('cvTop').innerHTML = [['build','📄','cv_c1',CVX_W('35 стилей: от классики до «посадочного талона». Заполните форму или вставьте старое резюме — ИИ разберёт сам. Классические стили — бесплатно.','35 стиль: классикадан «отургузуу талонуна» чейин. Форманы толтуруңуз же эски резюмени коюңуз — ИИ өзү ажыратат. Классикалык стилдер — акысыз.','35 styles, from classic to a boarding pass. Fill in the form or paste your old CV and AI sorts it out. Classic styles are free.'),CVX_W('Классика бесплатно','Классика акысыз','Classic is free')],
    ['photo','📸','cv_c2',t('cv_c2d'),t('from_cr',{n:CVP.photo(2)})],
    ['video','🎬','cv_c3',t('cv_c3d'),vz ? t('from_cr',{n:fromPrice(vz)}) : '']].map(([tb,ic,a,b,pr]) =>
    `<div class="cv-card rv in ${S.cvTab===tb?'on':''}" data-tb="${tb}" onclick="${tb==='video'?"useTpl('vizitka')":`cvTab('${tb}')`}"><span class="ic">${ic}</span><b>${esc(t(a))}</b><small>${esc(b)}</small><em>${esc(pr)}</em></div>`).join('');
  cvxDraw(); cvPhotoUI(); cvTab(S.cvTab); cvxPrices();
}
function cvxDraw(){
  const box = $('cvApp'); if (!box) return;
  if (S.cvStep === 'pick') {
    const grp = S.cvGrp, list = CVX_STYLES.filter((s) => grp === 'all' || s.tags.includes(grp));
    box.innerHTML = `<div class="cvx-step">1 · ${esc(CVX_W('Выберите стиль','Стилди тандаңыз','Choose a style'))}</div>
      <div class="cvx-grp seg">${[['all',[`Все ${CVX_STYLES.length}`,`Баары ${CVX_STYLES.length}`,`All ${CVX_STYLES.length}`]],...CVX_CATS].map(([k,l]) => `<button class="${grp===k?'on':''}" onclick="S.cvGrp='${k}';cvxDraw()">${esc(CVX_W(...l))} <i>${k==='all'?'':CVX_STYLES.filter((x)=>x.tags.includes(k)).length}</i></button>`).join('')}</div>
      <div class="cvx-gal">${list.map((s) => `<div class="cvx-card ${S.cv.tpl===s.id?'on':''}" onclick="cvxPick('${s.id}')">${cvxPrTag(s)}<div class="cvx-th" data-th="${s.id}"></div><b>${s.no}. ${esc(cvxName(s))}</b>${s.tags.includes('uae')?`<span class="cvx-uae">🇦🇪 ${esc(CVX_W('Подходит для ОАЭ','БАЭ үчүн ылайыктуу','Good for the UAE'))}</span>`:''}<small>${esc(s.tags.filter((x)=>x!=='uae').map((x)=>CVX_W(...CVX_CATS.find((c)=>c[0]===x)[1])).join(' · '))}</small></div>`).join('')}</div>`;
    cvxThumbs(box); return;
  }
  const s = cvxStyle(S.cv.tpl);
  box.innerHTML = `<div class="cvx-bar"><button class="nback" style="margin:0" onclick="S.cvStep='pick';cvxDraw();scrollTo({top:0,behavior:'smooth'})">← ${esc(CVX_W('Назад','Артка','Back'))}</button>
      <b>${s.no}. ${esc(cvxName(s))}</b></div>
    <div class="cv-wrap"><div class="panel cv-form" id="cvForm"></div>
      <div class="cv-prev"><div class="cvx-strip" id="cvxStrip">${CVX_STYLES.map((x) => `<div class="cvx-card ${x.id===s.id?'on':''}" onclick="cvxPick('${x.id}')" title="${esc(cvxName(x))}">${cvxPrTag(x)}<div class="cvx-th" data-th="${x.id}"></div><b>${x.no}. ${esc(cvxName(x))}</b></div>`).join('')}</div>
        <div class="sheet-box" id="sheetBox"><div id="cvSheet"></div></div>
        <div class="cv-acts"><button class="btn" id="cvxImpB" onclick="cvImprove()">✦ ${esc(CVX_W('Улучшить и перевести с ИИ','ИИ менен жакшыртуу жана которуу','Polish & translate with AI'))} — ${cvxCr(CVX_PR.improve)}</button><button class="btn btn-main" id="cvxPdfB" onclick="cvxDownload()">↓ ${esc(t('cv_pdf'))}${cvxPaid(s) ? ' — ' + CVX_PR.pdf + ' ' + esc(t('cr')) : ''}</button></div>
        <div class="lnote">${cvxFree(s) ? esc(CVX_W('Классический стиль — PDF бесплатно.','Классикалык стиль — PDF акысыз.','Classic style — the PDF is free.')) : cvxPaid(s) ? esc(CVX_W(`Просмотр бесплатно. Оплата ${CVX_PR.pdf} кр. открывает этот стиль навсегда — водяной знак уйдёт, скачивать можно сколько угодно.`,`Көрүү акысыз. ${CVX_PR.pdf} кр. төлөсөңүз, бул стиль түбөлүккө ачылат — суу белгиси кетет, каалагандай жүктөй аласыз.`,`Preview is free. Paying ${CVX_PR.pdf} cr. unlocks this style forever: no watermark, download as often as you like.`)) : esc(CVX_W('Стиль открыт — скачивайте сколько угодно.','Стиль ачык — каалагандай жүктөңүз.','Style unlocked — download as often as you like.'))} ${esc(CVX_W('В окне печати выберите «Сохранить как PDF». На iPhone: «Поделиться» → «Сохранить в Файлы».','Басып чыгаруу терезесинде «PDF катары сактоо» тандаңыз. iPhone’до: «Бөлүшүү» → «Файлдарга сактоо».','In the print window choose “Save as PDF”. On iPhone: Share → Save to Files.'))}</div>
        <div class="panel cvx-more" id="cvxMore"></div></div></div>`;
  cvForm(); cvRender(); cvxMore(); cvxThumbs($('cvxStrip'));
  const on = $('cvxStrip').querySelector('.on'); if (on) $('cvxStrip').scrollLeft = on.offsetLeft - 80;
}
function cvxThumbs(root){ requestAnimationFrame(() => root.querySelectorAll('[data-th]').forEach((el) => {
  const x = cvxMount(el, S.cv, el.dataset.th); x.style.cssText = 'position:absolute;left:0;top:0;transform-origin:0 0'; x.style.transform = `scale(${el.offsetWidth / 794})`; })); }
function cvxPick(id){ S.cv.tpl = id; cvxSave(); const was = S.cvStep; S.cvStep = 'edit'; cvxDraw(); if (was === 'pick') scrollTo({ top: $('cvApp').offsetTop - 80, behavior: 'smooth' }); }

function cvForm(){
  const c = S.cv, box = $('cvForm'); if (!box) return;
  const inp = (k, l) => `<label>${esc(typeof l === 'string' && l.startsWith('cv_') ? t(l) : l)}</label><input value="${esc(c[k]||'')}" oninput="S.cv.${k}=this.value;cvRender()">`;
  const sub = (arr, i, k, l, ta) => ta ? `<label>${esc(t(l))}</label><textarea oninput="S.cv.${arr}[${i}].${k}=this.value;cvRender()">${esc(c[arr][i][k]||'')}</textarea>` : `<label>${esc(t(l))}</label><input value="${esc(c[arr][i][k]||'')}" oninput="S.cv.${arr}[${i}].${k}=this.value;cvRender()">`;
  const del = (arr, i) => `<button class="x" onclick="S.cv.${arr}.splice(${i},1);cvForm();cvRender()" aria-label="remove">×</button>`;
  const mode = S.cvMode;
  const head = `<div class="vo-row" style="margin-top:0"><span class="lbl" style="margin:0">${esc(t('cv_lang'))}</span><div class="seg">${['ky','ru','en'].map((l) => `<button class="${c.lang===l?'on':''}" onclick="cvLang('${l}')">${l.toUpperCase()}</button>`).join('')}</div></div>
    <div class="seg" style="margin:.8rem 0 .2rem;flex-wrap:wrap"><button class="${mode==='form'?'on':''}" onclick="S.cvMode='form';cvForm()">✍ ${esc(CVX_W('Заполнить','Толтуруу','Fill in'))}</button><button class="${mode==='paste'?'on':''}" onclick="S.cvMode='paste';cvForm()">📋 ${esc(CVX_W('Вставить старое резюме','Эски резюмени коюу','Paste my old CV'))}</button></div>`;
  if (mode === 'paste') {
    box.innerHTML = head + `<div class="cvx-imp"><div class="lnote" style="margin:.6rem 0">${esc(CVX_W('Вставьте текст старого резюме или загрузите файл (PDF или фото). ИИ разложит всё по полям на выбранном языке — вы проверите и поправите.','Эски резюменин текстин коюңуз же файл жүктөңүз (PDF же сүрөт). ИИ баарын тандалган тилде талааларга бөлүп берет — сиз текшерип, оңдойсуз.','Paste the text of your old CV or upload a file (PDF or photo). AI puts everything into the fields in the chosen language — you check and fix.'))}</div>
      <textarea id="cvxPaste" placeholder="${esc(CVX_W('Например: Иванова Анна, бухгалтер, 2018–2024 ОсОО «…»','Мисалы: Асанова Айпери, бухгалтер, 2018–2024 «…» ЖЧК','e.g. Anna Ivanova, accountant, 2018–2024 … LLC'))}">${esc(S.cvPaste||'')}</textarea>
      <div class="cvx-file"><label class="cv-add" style="margin:0">📎 ${esc(CVX_W('Загрузить PDF или фото','PDF же сүрөт жүктөө','Upload PDF or photo'))}<input type="file" accept="application/pdf,image/*,.txt" hidden onchange="cvxFile(this)"></label><span id="cvxFn" class="lnote" style="margin:0">${esc(S.cvFile?S.cvFile.name:'')}</span></div>
      <div class="cv-warn">${esc(t('cv_warn'))}</div>
      <div class="cv-acts"><button class="btn btn-main" id="cvxParseB" onclick="cvxParse()">✦ ${esc(CVX_W('Разобрать с ИИ','ИИ менен ажыратуу','Sort out with AI'))} — ${cvxCr(CVX_PR.parse)}</button></div></div>`;
    return;
  }
  box.innerHTML = head + `<div class="vo-row" style="margin:.4rem 0 0"><button class="cv-add" style="margin:0 0 0 auto" onclick="cvClear()">${esc(t('cv_clear'))}</button></div>
    <div class="cv-warn">${esc(t('cv_warn'))}</div>
    <div class="f2"><div>${inp('name','cv_name')}</div><div>${inp('title','cv_title')}</div></div>
    <div class="f2"><div>${inp('email','cv_email')}</div><div>${inp('phone','cv_phone')}</div></div>
    <div class="f2"><div>${inp('city','cv_city')}</div><div>${inp('link','cv_link')}</div></div>
    <label>${esc(t('cv_about'))}</label><textarea oninput="S.cv.about=this.value;cvRender()">${esc(c.about||'')}</textarea>
    <div class="cv-h">${esc(t('cv_exp'))}</div>
    ${c.exp.map((e,i) => `<div class="cv-blk">${del('exp',i)}<div class="f2"><div>${sub('exp',i,'role','cv_role')}</div><div>${sub('exp',i,'comp','cv_comp')}</div></div>${sub('exp',i,'years','cv_years')}${sub('exp',i,'desc','cv_desc',1)}</div>`).join('')}
    <button class="cv-add" onclick="S.cv.exp.push({role:'',comp:'',years:'',desc:''});cvForm()">${esc(t('cv_add'))}</button>
    <div class="cv-h">${esc(t('cv_edu'))}</div>
    ${c.edu.map((e,i) => `<div class="cv-blk">${del('edu',i)}<div class="f2"><div>${sub('edu',i,'place','cv_place')}</div><div>${sub('edu',i,'deg','cv_deg')}</div></div>${sub('edu',i,'years','cv_years')}</div>`).join('')}
    <button class="cv-add" onclick="S.cv.edu.push({place:'',deg:'',years:''});cvForm()">${esc(t('cv_add'))}</button>
    <div class="cv-h">${esc(t('cv_langs'))}</div>
    ${c.langs.map((e,i) => `<div class="cv-blk">${del('langs',i)}<div class="f2"><div>${sub('langs',i,'name','cv_lname')}</div><div>${sub('langs',i,'lvl','cv_lvl')}</div></div></div>`).join('')}
    <button class="cv-add" onclick="S.cv.langs.push({name:'',lvl:''});cvForm()">${esc(t('cv_add'))}</button>
    <div class="cv-h">${esc(t('cv_skills'))}</div><textarea oninput="S.cv.skills=this.value;cvRender()">${esc(c.skills||'')}</textarea>
    <div class="cv-h">${esc(CVX_W('Достижения и цифры (каждое с новой строки)','Жетишкендиктер жана сандар (ар бири жаңы саптан)','Achievements and numbers (one per line)'))}</div><textarea oninput="S.cv.ach=this.value;cvRender()">${esc(c.ach||'')}</textarea>
    <div class="cv-h">${esc(t('cv_photo'))}</div>
    <div class="vo-row"><label class="cv-add" style="margin:0">${esc(t('cv_photo_add'))}<input type="file" accept="image/*" hidden onchange="cvxPhoto(this)"></label>
      <button class="cv-add" style="margin:0" onclick="cvTab('photo');scrollTo({top:0,behavior:'smooth'})">${esc(t('cv_photo_mk'))}</button>
      ${c.photo?`<img src="${c.photo}" alt="" style="width:44px;height:44px;border-radius:50%;object-fit:cover"><button class="cv-add" style="margin:0" onclick="S.cv.photo=null;cvForm();cvRender()">× ${esc(CVX_W('Без фото','Сүрөтсүз','No photo'))}</button>`:''}</div>`;
}
document.addEventListener('input', (e) => { if (S.cv && e.target.closest && e.target.closest('#cvForm')) { S.cv._touched = true; if (e.target.id === 'cvxPaste') S.cvPaste = e.target.value; } });
function cvLang(l){ const keep = { tpl: S.cv.tpl, photo: S.cv.photo };
  if (S.cv._demo && !S.cv._touched) S.cv = Object.assign(cvNew(l), keep); else S.cv.lang = l;   // свой текст переводит ИИ (кнопка «Улучшить и перевести»)
  cvxSave(); cvForm(); cvRender(); }
function cvClear(){ const keep = { tpl: S.cv.tpl, lang: S.cv.lang, photo: null };
  S.cv = Object.assign({ name:'', title:'', email:'', phone:'', city:'', link:'', about:'', exp:[{role:'',comp:'',years:'',desc:''}], edu:[], langs:[], skills:'', ach:'', _demo:false, _touched:true }, keep); cvxSave(); cvForm(); cvRender(); }
function cvFile(inp, cb){ const f = inp.files && inp.files[0]; if (!f) return; const r = new FileReader(); r.onload = () => cb(r.result); r.readAsDataURL(f); }
function cvxShrink(url, max, cb){ const im = new Image(); im.onload = () => { const k = Math.min(1, max / Math.max(im.width, im.height)); const cv = document.createElement('canvas');
  cv.width = Math.round(im.width * k); cv.height = Math.round(im.height * k); cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height); cb(cv.toDataURL('image/jpeg', .86)); }; im.onerror = () => cb(url); im.src = url; }
function cvxPhoto(inp){ cvFile(inp, (u) => cvxShrink(u, 700, (s) => { S.cv.photo = s; S.cv._touched = true; cvxSave(); cvForm(); cvRender(); })); }
function cvxFile(inp){ const f = inp.files && inp.files[0]; if (!f) return;
  if (f.size > 8e6) { toast(CVX_W('Файл больше 8 МБ','Файл 8 МБдан чоң','File is over 8 MB')); return; }
  if (/text\/plain/.test(f.type) || /\.txt$/i.test(f.name)) { const r = new FileReader(); r.onload = () => { S.cvPaste = String(r.result).slice(0, 20000); S.cvFile = null; cvForm(); }; r.readAsText(f); return; }
  cvFile(inp, (u) => { const done = (d) => { S.cvFile = { name: f.name, data: d }; $('cvxFn').textContent = '✓ ' + f.name; };
    if (/^data:image\//.test(u)) cvxShrink(u, 1800, done); else done(u); }); }
function cvRender(){
  const sh = $('cvSheet'); if (!sh || !S.cv) return; const x = cvxMount(sh, S.cv, S.cv.tpl); if (cvxPaid(cvxStyle(S.cv.tpl))) x.insertAdjacentHTML('beforeend', '<div class="wm"></div>'); cvxSave(); cvScale();
  clearTimeout(cvRender.tt); cvRender.tt = setTimeout(() => { const st = $('cvxStrip'); if (st && S.cvStep === 'edit') cvxThumbs(st); }, 900);
}
function cvScale(){ const b = $('sheetBox'), sh = $('cvSheet'); if (!b || !sh || !b.offsetWidth) return; const k = b.offsetWidth / 794;
  sh.style.transform = `scale(${k})`; b.style.height = Math.ceil(Math.max(1123, sh.scrollHeight) * k) + 'px'; }
window.addEventListener('resize', () => { if (typeof S !== 'undefined' && S.view === 'cv') { cvScale(); clearTimeout(cvScale.tt); cvScale.tt = setTimeout(() => { const r = $('cvApp'); if (r) cvxThumbs(r); }, 300); } });

/* ── ИИ на сервере: разбор старого резюме и улучшение/перевод. 9 кр., админу бесплатно ── */
async function cvxAI(mode, payload, btn){
  if (!(window.LIVE && LIVE.on && LIVE.api)) { toast(CVX_W('ИИ работает после входа в студию','ИИ студияга киргенден кийин иштейт','AI works after you sign in to the studio')); return null; }
  const b = btn && $(btn); if (b) b.classList.add('cvx-busy'); toast(CVX_W('ИИ работает… 10–30 сек','ИИ иштеп жатат… 10–30 сек','AI is working… 10–30 sec'));
  try { const j = await LIVE.api('/cv/ai', { body: { mode, lang: S.cv.lang, ...payload } });
    if (typeof j.credits === 'number') { if (LIVE.setBal) LIVE.setBal(j.credits); else { S.bal = j.credits; if (LIVE.me) LIVE.me.credits = j.credits; renderBal(); } }
    return j;
  } catch (e) {
    toast(e.message === 'low_balance' ? CVX_W('Не хватает кредитов — пополните баланс','Кредит жетпейт — балансты толуктаңыз','Not enough credits — top up') : e.message === 'no_vacancy' ? CVX_W('Вставьте текст вакансии','Вакансиянын текстин коюңуз','Paste the vacancy text') : e.message === 'empty' ? CVX_W('Вставьте текст или загрузите файл','Текст коюңуз же файл жүктөңүз','Paste text or upload a file') : CVX_W('ИИ не ответил, кредиты вернулись. Попробуйте ещё раз','ИИ жооп берген жок, кредиттер кайтты. Дагы аракет кылыңыз','AI did not answer, credits returned. Try again'));
    return null;
  } finally { if (b) b.classList.remove('cvx-busy'); }
}
function cvxApply(r){ const keep = { tpl: S.cv.tpl, lang: S.cv.lang, photo: S.cv.photo };
  const arr = (a, f) => Array.isArray(a) ? a.map((x) => Object.fromEntries(f.map((k) => [k, String(x[k] || '')]))) : [];
  S.cv = Object.assign({ name:'', title:'', email:'', phone:'', city:'', link:'', about:'', skills:'', ach:'' },
    Object.fromEntries(['name','title','email','phone','city','link','about','skills','ach'].map((k) => [k, String(r[k] || '')])),
    { exp: arr(r.exp, ['role','comp','years','desc']), edu: arr(r.edu, ['place','deg','years']), langs: arr(r.langs, ['name','lvl']) }, keep, { _demo: false, _touched: true });
  if (!S.cv.exp.length) S.cv.exp.push({ role:'', comp:'', years:'', desc:'' }); cvxSave(); }
async function cvxParse(){
  const text = ($('cvxPaste') && $('cvxPaste').value || '').trim();
  if (!text && !S.cvFile) { toast(CVX_W('Вставьте текст или загрузите файл','Текст коюңуз же файл жүктөңүз','Paste text or upload a file')); return; }
  const r = await cvxAI('parse', { text: text.slice(0, 20000), file: S.cvFile ? S.cvFile.data : undefined }, 'cvxParseB'); if (!r || !r.cv) return;
  cvxApply(r.cv); S.cvMode = 'form'; S.cvPaste = ''; S.cvFile = null; cvForm(); cvRender();
  toast(CVX_W('Готово! Проверьте поля — ИИ мог ошибиться','Даяр! Талааларды текшериңиз — ИИ жаңылышы мүмкүн','Done! Check the fields — AI can make mistakes')); }
async function cvImprove(){
  const r = await cvxAI('improve', { cv: cvxData() }, 'cvxImpB'); if (!r || !r.cv) return; S.cvBak = JSON.parse(JSON.stringify(S.cv)); cvxApply(r.cv); cvForm(); cvRender(); cvxMore();
  toast(CVX_W('Текст улучшен. Проверьте цифры и названия','Текст жакшыртылды. Сандарды жана аталыштарды текшериңиз','Text polished. Check numbers and names')); }
function cvPdfPrep(){ let box = $('cvPrint'); if (!box) { box = document.createElement('div'); box.id = 'cvPrint'; document.body.appendChild(box); }
  box.innerHTML = '<div id="cvSheetP"></div>'; cvxMount($('cvSheetP'), S.cv, S.cv.tpl);
  const x = $('cvSheetP').shadowRoot.querySelector('.cvx'); document.body.style.setProperty('background', getComputedStyle(x).backgroundColor, 'important');   /* 2-я страница длинного резюме — тем же цветом фона */
  document.body.classList.add('cvprint'); }
function cvPdf(){ cvPdfPrep(); const old = document.title; document.title = 'CV — ' + (S.cv.name || 'resume');
  const go = () => setTimeout(() => { window.print(); setTimeout(() => { document.body.classList.remove('cvprint'); document.body.style.removeProperty('background'); document.title = old; }, 400); }, 80);
  (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(go); }

/* ── 13.12 монетизация: оплата PDF платного стиля, сопроводительное письмо, резюме под вакансию ── */
function cvxCr(n){ return CVX_ADM ? esc(CVX_W('бесплатно (админ)','акысыз (админ)','free (admin)')) : n + ' ' + esc(t('cr')); }
function cvxData(){ const c = S.cv; return { name:c.name, title:c.title, email:c.email, phone:c.phone, city:c.city, link:c.link, about:c.about, skills:c.skills, ach:c.ach, exp:c.exp, edu:c.edu, langs:c.langs }; }
async function cvxDownload(){
  const s = cvxStyle(S.cv.tpl);
  if (!cvxPaid(s)) { cvPdf(); return; }
  if (!(window.LIVE && LIVE.on && LIVE.api)) { toast(CVX_W('Оплата работает после входа в студию','Төлөм студияга киргенден кийин иштейт','Payment works after you sign in')); return; }
  const b = $('cvxPdfB'); if (b) b.classList.add('cvx-busy');
  try { const j = await LIVE.api('/cv/unlock', { body: { style: s.id } });
    if (typeof j.credits === 'number') { if (LIVE.setBal) LIVE.setBal(j.credits); else { S.bal = j.credits; if (LIVE.me) LIVE.me.credits = j.credits; renderBal(); } }
    if (!CVX_UN.includes(s.id)) CVX_UN.push(s.id);
    toast(j.charged ? CVX_W(`Стиль открыт: −${j.charged} кр.`,`Стиль ачылды: −${j.charged} кр.`,`Style unlocked: −${j.charged} cr.`) : CVX_W('Стиль уже открыт','Стиль мурунтан ачык','Style already unlocked'));
    cvxDraw(); cvPdf();
  } catch (e) { toast(e.message === 'low_balance' ? CVX_W('Не хватает кредитов — пополните баланс','Кредит жетпейт — балансты толуктаңыз','Not enough credits — top up') : CVX_W('Не получилось, кредиты не списаны. Попробуйте ещё раз','Болгон жок, кредит алынган жок. Дагы аракет кылыңыз','Failed, no credits taken. Try again')); }
  finally { if (b) b.classList.remove('cvx-busy'); }
}
function cvxMore(){
  const box = $('cvxMore'); if (!box) return; const x = S.cvExtra || '';
  const vac = `<textarea id="cvxVac" placeholder="${esc(CVX_W('Вставьте текст вакансии: должность, компания, требования','Вакансиянын текстин коюңуз: кызмат, компания, талаптар','Paste the vacancy: job title, company, requirements'))}" oninput="S.cvVac=this.value">${esc(S.cvVac||'')}</textarea>`;
  box.innerHTML = `<div class="lbl" style="margin:0">${esc(CVX_W('Ещё для отклика','Ыргытуу үчүн дагы','More for your application'))}</div>
    <div class="cv-acts" style="margin-top:.5rem"><button class="btn ${x==='letter'?'btn-main':''}" onclick="S.cvExtra=S.cvExtra==='letter'?'':'letter';cvxMore()">✉ ${esc(CVX_W('Сопроводительное письмо','Коштомо кат','Cover letter'))} — ${cvxCr(CVX_PR.letter)}</button>
      <button class="btn ${x==='tailor'?'btn-main':''}" onclick="S.cvExtra=S.cvExtra==='tailor'?'':'tailor';cvxMore()">🎯 ${esc(CVX_W('Резюме под вакансию','Вакансияга ылайык резюме','CV for a vacancy'))} — ${cvxCr(CVX_PR.tailor)}</button>
      ${S.cvBak ? `<button class="cv-add" style="margin:0" onclick="S.cv=S.cvBak;S.cvBak=null;cvxSave();cvForm();cvRender();cvxMore()">↶ ${esc(CVX_W('Вернуть как было','Мурункудай кылуу','Undo AI changes'))}</button>` : ''}</div>
    ${x === 'letter' ? `<div class="cvx-x"><div class="lnote" style="margin:0 0 .5rem">${esc(CVX_W('ИИ напишет письмо по вашему резюме. Вакансию можно не вставлять, но с ней письмо точнее.','ИИ резюмеңиз боюнча кат жазат. Вакансияны койбосоңуз да болот, бирок аны менен кат так болот.','AI writes the letter from your CV. The vacancy is optional, but it makes the letter sharper.'))}</div>${vac}
      <div class="cv-acts"><button class="btn btn-main" id="cvxLetB" onclick="cvxLetter()">✦ ${esc(CVX_W('Написать письмо','Кат жазуу','Write the letter'))} — ${cvxCr(CVX_PR.letter)}</button></div>
      ${S.cvLetter ? `<div class="cvx-let"><label>${esc(CVX_W('Тема письма','Каттын темасы','Subject'))}</label><input value="${esc(S.cvLetter.subject)}" oninput="S.cvLetter.subject=this.value"><label>${esc(CVX_W('Текст — можно править','Текст — оңдосо болот','Text — you can edit it'))}</label><textarea oninput="S.cvLetter.body=this.value">${esc(S.cvLetter.body)}</textarea>
        <div class="cv-acts"><button class="btn" onclick="cvxLetCopy()">⧉ ${esc(CVX_W('Копировать','Көчүрүү','Copy'))}</button><button class="btn btn-main" onclick="cvxLetPdf()">↓ ${esc(CVX_W('Письмо в PDF','Кат PDF','Letter as PDF'))}</button></div></div>` : ''}</div>` : ''}
    ${x === 'tailor' ? `<div class="cvx-x"><div class="lnote" style="margin:0 0 .5rem">${esc(CVX_W('ИИ перестроит резюме под вакансию: заголовок, «о себе», нужный опыт и навыки — вперёд. Ничего не выдумывает. Можно вернуть как было.','ИИ резюмени вакансияга ылайыктайт: аталыш, «өзүм жөнүндө», керектүү тажрыйба жана көндүмдөр — алдыга. Эч нерсе ойлоп чыгарбайт. Мурункудай кайтарса болот.','AI reshapes the CV for the vacancy: title, summary, the relevant experience and skills first. It invents nothing. You can undo.'))}</div>${vac}
      <div class="cv-acts"><button class="btn btn-main" id="cvxTaiB" onclick="cvxTailor()">🎯 ${esc(CVX_W('Подогнать резюме','Резюмени ылайыктоо','Tailor my CV'))} — ${cvxCr(CVX_PR.tailor)}</button></div></div>` : ''}`;
}
async function cvxLetter(){
  const r = await cvxAI('letter', { cv: cvxData(), vacancy: (S.cvVac || '').slice(0, 15000) }, 'cvxLetB'); if (!r || !r.letter) return;
  S.cvLetter = { subject: String(r.letter.subject || ''), body: String(r.letter.body || '') }; cvxMore();
  toast(CVX_W('Письмо готово. Проверьте и поправьте','Кат даяр. Текшерип, оңдоңуз','Letter ready. Check and edit it')); }
async function cvxTailor(){
  if (!(S.cvVac || '').trim()) { toast(CVX_W('Вставьте текст вакансии','Вакансиянын текстин коюңуз','Paste the vacancy text')); return; }
  const r = await cvxAI('tailor', { cv: cvxData(), vacancy: S.cvVac.slice(0, 15000) }, 'cvxTaiB'); if (!r || !r.cv) return;
  S.cvBak = JSON.parse(JSON.stringify(S.cv)); cvxApply(r.cv); S.cvExtra = ''; cvForm(); cvRender(); cvxMore();
  toast(CVX_W('Резюме подогнано под вакансию. Проверьте','Резюме вакансияга ылайыкталды. Текшериңиз','CV tailored to the vacancy. Check it')); }
function cvxLetCopy(){ const L = S.cvLetter; if (!L) return; const tx = (L.subject ? L.subject + '\n\n' : '') + L.body;
  (navigator.clipboard ? navigator.clipboard.writeText(tx) : Promise.reject()).then(() => toast(CVX_W('Скопировано','Көчүрүлдү','Copied')), () => toast(CVX_W('Выделите текст и скопируйте','Текстти белгилеп көчүрүңүз','Select the text and copy'))); }
const CVX_LET_CSS = `.cvx{padding:70px 78px;font:14.5px/1.65 Inter,-apple-system,"Segoe UI",Roboto,Arial,sans-serif}.lt-h{border-bottom:2px solid #1d2530;padding-bottom:16px;margin-bottom:34px}.lt-h h1{font:800 28px/1.15 Montserrat,Inter,sans-serif;letter-spacing:-.01em}.lt-h p{color:#5b6675;margin-top:6px;font-size:13px}.lt-d{color:#5b6675;font-size:13px;margin-bottom:22px}.lt-s{font-weight:700;margin-bottom:18px}.lt-b p{margin:0 0 14px;white-space:pre-line}`;
function cvxLetHtml(){ const c = S.cv, L = S.cvLetter || { subject: '', body: '' };
  const ct = [c.phone, c.email, c.city, c.link].filter(Boolean).map(cvxE).join(' · ');
  const d = new Date().toLocaleDateString({ ky: 'ky-KG', en: 'en-GB' }[c.lang] || 'ru-RU', { day: 'numeric', month: 'long', year: 'numeric' });
  return `<style>${CVX_LET_CSS}</style><div class="cvx"><div class="lt-h"><h1>${cvxE(c.name)}</h1><p>${cvxE(c.title)}${ct ? ' · ' + ct : ''}</p></div><div class="lt-d">${cvxE(d)}</div>${L.subject ? `<div class="lt-s">${cvxE(L.subject)}</div>` : ''}<div class="lt-b">${String(L.body).split(/\n{2,}/).map((p) => `<p>${cvxE(p.trim())}</p>`).join('')}</div></div>`; }
function cvxLetPdf(){ if (!S.cvLetter) return; let box = $('cvPrint'); if (!box) { box = document.createElement('div'); box.id = 'cvPrint'; document.body.appendChild(box); }
  box.innerHTML = '<div id="cvSheetP"></div>'; const h = $('cvSheetP'); const root = h.attachShadow({ mode: 'open' });
  root.innerHTML = `<style>${CVX_CSS}</style>` + cvxLetHtml();
  document.body.style.setProperty('background', '#fff', 'important'); document.body.classList.add('cvprint');
  const old = document.title; document.title = (S.cvLetter.subject || 'Cover letter') + ' — ' + (S.cv.name || '');
  (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(() => setTimeout(() => { window.print(); setTimeout(() => { document.body.classList.remove('cvprint'); document.body.style.removeProperty('background'); document.title = old; }, 400); }, 80)); }
