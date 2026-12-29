/* Домовой — помощник ALIEV AI LAB (главная, студия, кабинет, мудборд). 15.12.
   Подключение: <script src="/domovoy/domovoy.js" defer></script>
   Сервер: aliev-studio /assistant (POST {q, lang, page, hist, dev} → {a, left, limit, wa, off}); Claude Haiku, 20 вопросов в сутки на человека, $3 в сутки на всех.
   window.DOMOVOY_API — другой адрес сервера (для превью); 'demo' — демо-ответы без сервера.
   Частые вопросы — кнопки с готовыми ответами (без ИИ). Ролики v-*.webp (Dreamina, фон вырезан), «выглядывает» и «показывает на чат» — статичные позы. */
(function () {
  if (window.__domovoy) return; window.__domovoy = 1;
  var BASE = window.DOMOVOY_BASE || (function () { var s = document.currentScript && document.currentScript.src; return s ? s.replace(/[^/]*$/, '') : '/domovoy/'; })();
  var WA = 'https://wa.me/971589300286?text=' + encodeURIComponent('Здравствуйте! Вопрос по ALIEV AI LAB');
  var LIMIT = 20, IDLE_TONGUE = 30000 + Math.random() * 30000;   // 30–60 сек без действий
  var API = window.DOMOVOY_API || 'https://api.alievai.com/assistant';
  function devId() { try { var d = localStorage.getItem('dmv_dev'); if (!d) { d = Math.random().toString(36).slice(2, 12) + Date.now().toString(36); localStorage.setItem('dmv_dev', d); } return d; } catch (e) { return ''; } }
  // v-*.webp — анимированные ролики (Dreamina, зелёный фон вырезан), остальное — позы с листа
  var STATIC = { stand: 'v-stand.webp', walk: 'v-walk.webp', run: 'v-run.webp', wave: 'v-wave.webp', thumbs: 'v-thumbs.webp', dance: 'v-dance.webp', what: 'v-what.webp', tongue: 'v-tongue.webp', beard: 'v-beard.webp', look: 'v-look.webp', turn: 'v-turn.webp', hat: 'v-surprise.webp', hop: 'v-what1.webp', sit: 'v-sit.webp', doze: 'v-doze.webp', sleep: 'v-sleep.webp', yawn: 'v-yawn.webp', ball: 'v-ball.webp', shy: 'v-shy.webp', joy: 'v-joy.webp', peek: 'vyglyadyvaet.webp', stumble: 'idet.webp', point: 'pokazyvaet.webp' };
  var KCLIP = 1.174; // холст ролика выше персонажа
  var CLIPS = window.DOMOVOY_CLIPS || {};
  function src(a) { return BASE + (CLIPS[a] || STATIC[a]); }
  // 23.12: в светлой теме гуляющий Домовой скрыт (light.css), поэтому его ролики (~5 МБ) не качаем
  var HID = document.documentElement.classList.contains('light');
  if (!HID) ['stand', 'walk', 'peek'].forEach(function (k) { var i = new Image(); i.src = src(k); });
  // остальные ролики (~5 МБ) — по одному раз в 2,5 сек, частые первыми; при «экономии трафика» — только по мере надобности
  (function () { var q = ['wave', 'what', 'run', 'sit', 'thumbs', 'look', 'yawn', 'beard', 'turn', 'joy', 'dance', 'hop', 'hat', 'tongue', 'doze', 'sleep', 'shy', 'stumble', 'point', 'ball'];
    if (HID || (navigator.connection && navigator.connection.saveData)) return;
    setTimeout(function nx() { var k = q.shift(); if (!k) return; var i = new Image(); i.src = src(k); setTimeout(nx, 2500); }, 3500); })();
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  function lang() { try { var l = localStorage.getItem('lang');
    if (/^\/kabinet/.test(location.pathname)) return localStorage.getItem('kabLang') === 'en' ? 'en' : (l === 'ky' ? 'ky' : 'ru');   // 19.12: в кабинете — язык кабинета
    return (l === 'ky' || l === 'en') ? l : 'ru'; } catch (e) { return 'ru'; } }
  // 18.12 DDF Staff: сотрудник Dubai Duty Free (тариф ddf) — Домовой на English, без тарифов, оплаты и MBank.
  // Флаг aal_ddf ставит кабинет (kab-en.js) и страница /ddf; на сервере тариф проверяется по входу (токен), флаг только для текстов.
  function ddf() { try { var u = window._currentUser; if (u && u.data && u.data.plan) return u.data.plan === 'ddf'; return localStorage.getItem('aal_ddf') === '1'; } catch (e) { return false; } }
  function L() { return ddf() ? T.ddf : T[lang()]; }
  function idTok() {
    var F = 'https://www.gstatic.com/firebasejs/10.12.0/';
    return import(F + 'firebase-app.js').then(function (A) { if (!A.getApps().length) return ''; return import(F + 'firebase-auth.js').then(function (U) { var u = U.getAuth(A.getApp()).currentUser; return u ? u.getIdToken() : ''; }); }).catch(function () { return ''; });
  }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function one(a) { return Array.isArray(a) ? a[Math.floor(Math.random() * a.length)] : a; }

  var T = {
    ru: { title: 'Домовой', sub: 'помощник ALIEV AI LAB', hi: ["О, новенький! Ну давай, удиви меня…", "Опять смотришь и ничего не покупаешь? Я всё вижу 👀", "Чего стоишь? Курс сам себя не пройдёт!", "Я тут 300 лет живу, а ты всё думаешь… Спрашивай уже!", "Видео нейросетью? Да я научу даже деда. Ну, почти."], idle: ["Эй, ты там уснул?", "Я тоже так умею 😴", "Нажми уже что-нибудь, мне скучно"], what: 'Что тебе?', tongue: 'Бе-бе-бе! 😛 Спроси меня что-нибудь', oops: 'Ой… 😳', yawn: 'А-а-ах… 🥱', hmm: 'Хм-м…', dance: '♪ ♫',
      first: 'Ну, здравствуй! Я Домовой, 300 лет тут живу и всё про курс знаю. Жми на вопрос или пиши свой — про тарифы, оплату, вход и студию.',
      ph: 'Напишите вопрос…', send: 'Отправить', hide: 'Скрыть Домового', wa: 'Написать Айбеку в WhatsApp',
      left: 'Осталось сообщений сегодня: {n}', limit: 'На сегодня лимит вопросов закончился. Напишите Айбеку в WhatsApp — он ответит лично.',
      off: 'Я помогаю только по курсу и студии.', think: 'Домовой думает…', err: 'Не получилось ответить. Напишите Айбеку в WhatsApp.', show: 'Показать тарифы',
      chips: [["Тарифы и цены", "Тарифов три. «Старт» — 4 999 сом: модуль 1, 8 уроков, мультик 15–30 сек, 1 000 кредитов студии. «Полный курс с разбором» — 17 499 сом: все 14 уроков, фильм 1–2 минуты, разбор домашек в клубе, 1 000 кредитов. «С наставником» — 43 999 сом: всё из полного курса + Zoom в группе до 3 человек и личный разбор проекта, 3 000 кредитов. Сейчас покажу.", "plans"], ["Когда старт?", "Первый поток стартует 11 января 2027, но ждать не нужно: уроки открываются сразу после оплаты. Живой мастер-класс — 24 января 2027 в 19:00 по Бишкеку, онлайн."], ["Как оплатить через MBank?", "Нажмите «Купить» у тарифа, впишите имя и WhatsApp и оплатите по QR в MBank. Платёж проверяем вручную — обычно до часа, с 9:00 до 22:00."], ["Что будет после оплаты?", "Мы проверяем платёж, присылаем логин и пароль на сайт и в WhatsApp — и вы сразу на первом уроке. Доступ личный, максимум на 2 устройствах."], ["Можно вернуть деньги?", "После открытия доступа деньги не возвращаются. Исключение — если вы технически не можете получить доступ по нашей вине: тогда полный возврат в течение 7 дней. Подробно — в публичной оферте, раздел 6."], ["На каком языке курс?", "Уроки, шпаргалки и домашки — на русском и английском, язык переключается в кабинете. Сайт, студия и я, Домовой, работаем на русском, кыргызском и английском."], ["Нужен ли опыт?", "Нет. Курс начинается с нуля: каждый инструмент показан на записи экрана. Хватит телефона."], ["Сертификат", "Да, электронный сертификат ALIEV AI LAB (PDF) с вашим ФИО и подписью автора — после всех уроков тарифа (в тарифах с разбором — и после принятия домашек)."], ["Что такое студия?", "ALIEV AI Studio — наша студия ИИ-видео прямо на сайте: шаблоны, свои герои, голоса. 1 кредит = 1 сом. Если генерация не удалась — кредиты вернутся автоматически."], ["Сложный вопрос — в WhatsApp", "Напишите Айбеку в WhatsApp — ответит лично.", "wa"]] },
    ky: { title: 'Домовой', sub: 'ALIEV AI LAB жардамчысы', hi: ["О, жаңы келдиңби! Кана, таң калтырчы…", "Дагы карап турасың, бирок эч нерсе албайсыңбы? Мен баарын көрүп турам 👀", "Эмне турасың? Курс өзүнөн өзү өтүлбөйт!", "Мен бул жерде 300 жылдан бери жашайм, а сен дагы эле ойлонуп жатасың… Сура эми!", "Нейросеть менен видеобу? Чоң атаңды да үйрөтөм. Дээрлик."], idle: ["Эй, уктап калдыңбы?", "Мен да ушинтип алам 😴", "Бир нерсени бас эми, мага кызык эмес болуп калды"], what: 'Эмне керек?', tongue: 'Бе-бе-бе! 😛 Менден бир нерсе сура', oops: 'Ой… 😳', yawn: 'А-а-ах… 🥱', hmm: 'Хм-м…', dance: '♪ ♫',
      first: 'Кел, саламатсыңбы! Мен Домовоймун, бул жерде 300 жыл жашайм, курс жөнүндө баарын билем. Суроону бас же өзүң жаз — тарифтер, төлөм, кирүү жана студия боюнча.',
      ph: 'Сурооңузду жазыңыз…', send: 'Жөнөтүү', hide: 'Домовойду жашыруу', wa: 'Айбекке WhatsApp аркылуу жазуу',
      left: 'Бүгүн калган билдирүүлөр: {n}', limit: 'Бүгүнкү суроолор лимити бүттү. Айбекке WhatsApp аркылуу жазыңыз — өзү жооп берет.',
      off: 'Мен курс жана студия боюнча гана жардам берем.', think: 'Домовой ойлонуп жатат…', err: 'Жооп бере албадым. Айбекке WhatsApp аркылуу жазыңыз.', show: 'Тарифтерди көрсөтүү',
      chips: [["Тарифтер жана баалар", "Үч тариф бар. «Старт» — 4 999 сом: 1-модуль, 8 сабак, 15–30 сек мультфильм, студиянын 1 000 кредити. «Толук курс жана талдоо» — 17 499 сом: бардык 14 сабак, 1–2 мүнөттүк фильм, үй тапшырмаларын клубда талдоо, 1 000 кредит. «Устат менен» — 43 999 сом: толук курстун баары + 3 кишиге чейинки топто Zoom жана долбоорду жеке талдоо, 3 000 кредит. Азыр көрсөтөм.", "plans"], ["Курс качан башталат?", "Биринчи агым 2027-жылдын 11-январында башталат, бирок күтүүнүн кереги жок: сабактар төлөмдөн кийин дароо ачылат. Жандуу мастер-класс — 2027-жылдын 24-январы, Бишкек убактысы боюнча 19:00, онлайн."], ["MBank менен кантип төлөйм?", "Тарифтеги «Сатып алуу» баскычын басып, атыңызды жана WhatsApp номериңизди жазып, MBankта QR менен төлөңүз. Төлөмдү кол менен текшеребиз — адатта бир саатка чейин, 9:00дөн 22:00гө чейин."], ["Төлөгөндөн кийин эмне болот?", "Төлөмдү текшерип, логин менен сырсөздү сайтка жана WhatsApp’ка жиберебиз — сиз дароо биринчи сабактасыз. Кирүү жеке, эң көп дегенде 2 түзмөктө."], ["Акчаны кайтарса болобу?", "Кирүү ачылгандан кийин акча кайтарылбайт. Өзгөчө учур — биздин күнөөбүз менен кирүүгө техникалык мүмкүнчүлүк болбосо: анда 7 күндүн ичинде толук кайтарылат. Толугураак — ачык оферта, 6-бөлүм."], ["Курс кайсы тилде?", "Сабактар, шпаргалкалар жана үй тапшырмалары орус жана англис тилдеринде, тилди кабинетте которосуз. Сайт, студия жана мен, Домовой, орусча, кыргызча жана англисче иштейбиз."], ["Тажрыйба керекпи?", "Жок. Курс нөлдөн башталат: ар бир курал экран жазуусунда көрсөтүлөт. Телефон жетиштүү."], ["Күбөлүк", "Ооба, аты-жөнүңүз жана автордун колу коюлган ALIEV AI LAB электрондук күбөлүгү (PDF) — тарифтин бардык сабактарынан кийин (талдоосу бар тарифтерде — үй тапшырмалары кабыл алынгандан кийин)."], ["Студия деген эмне?", "ALIEV AI Studio — сайттагы ИИ-видео студиябыз: шаблондор, өз каармандарыңыз, үндөр. 1 кредит = 1 сом. Генерация ийгиликсиз болсо — кредиттер автоматтык түрдө кайтат."], ["Татаал суроо — WhatsApp’ка", "Айбекке WhatsApp аркылуу жазыңыз — өзү жооп берет.", "wa"]] },
    en: { title: 'Domovoy', sub: 'ALIEV AI LAB helper', hi: ["Oh, a new face! Go on, surprise me…", "Looking again and not buying? I see everything 👀", "Why just stand there? The course won’t finish itself!", "I’ve lived here for 300 years and you’re still thinking… Just ask!", "AI video? I could teach even grandpa. Well, almost."], idle: ["Hey, did you fall asleep?", "I can do that too 😴", "Click something already, I’m bored"], what: 'What do you need?', tongue: 'Bleh! 😛 Ask me something', oops: 'Oops… 😳', yawn: 'Ahh… 🥱', hmm: 'Hmm…', dance: '♪ ♫',
      first: 'Well, hello! I’m Domovoy — 300 years in this house, I know everything about the course. Tap a question or type your own: plans, payment, login, the studio.',
      ph: 'Type your question…', send: 'Send', hide: 'Hide Domovoy', wa: 'Message Aibek on WhatsApp',
      left: 'Messages left today: {n}', limit: 'You’ve reached today’s question limit. Message Aibek on WhatsApp — he’ll reply personally.',
      off: 'I only help with the course and the studio.', think: 'Domovoy is thinking…', err: 'Couldn’t answer. Please message Aibek on WhatsApp.', show: 'Show plans',
      chips: [["Plans and prices", "There are three plans. Start, $57: module 1, 8 lessons, a 15–30 sec cartoon, 1,000 studio credits. Full course with reviews, $199: all 14 lessons, a 1–2 minute film, homework reviews in the club, 1,000 credits. With a mentor, $500: the full course + Zoom in a group of up to 3 and a personal project review, 3,000 credits. Let me show you.", "plans"], ["When does it start?", "Right after you join: all the lessons are ready in English. The first cohort starts on January 11, 2027, no need to wait for it; the live master class is on January 24, 2027 at 19:00 Bishkek time, online. We open your access and you go straight to lesson one. Access stays for as long as the platform runs."], ["How do I pay?", "Tap “Buy on WhatsApp” on a plan and message us: we will tell you how to pay from your country. We check payments by hand, usually within an hour, 9:00–22:00 Bishkek time."], ["What happens after payment?", "We check the payment and send your login and password on WhatsApp, and you go straight to lesson one. Access is personal, on 2 devices at most."], ["Can I get a refund?", "Once access is opened, payments are not refunded. The exception: if you technically cannot get access through our fault, you get a full refund within 7 days. Details are in section 6 of the public offer."], ["What language is the course in?", "The lessons, cheat sheets and homework are in English and Russian: you switch the language in your account. The site, the studio and I, Domovoy, work in English, Russian and Kyrgyz."], ["Do I need experience?", "No. The course starts from zero: every tool is shown on a screen recording. A phone is enough."], ["Certificate", "Yes, an electronic ALIEV AI LAB certificate (PDF) with your name and the author’s signature, after all lessons of your plan (in plans with reviews, also once your homework is accepted)."], ["What is the studio?", "ALIEV AI Studio is our AI video studio right on the site: templates, your own characters, voices. 1 credit = 1 KGS. If a generation fails, the credits come back automatically."], ["Tricky question? WhatsApp", "Message Aibek on WhatsApp and he will reply personally.", "wa"]] }
  };
  T.ddf = Object.assign({}, T.en, {
    hi: ['Oh, a new face from Dubai Duty Free! Go on, surprise me…', 'Why just stand there? Your cartoon won’t make itself!', 'I’ve lived here for 300 years and you’re still thinking… Just ask!', 'AI video? I could teach even grandpa. Well, almost.', 'Lesson 1 is waiting. I’ll keep an eye on you 👀'],
    first: 'Well, hello! I’m Domovoy: 300 years in this house, I know everything about the course. Tap a question or type your own: lessons, the studio, signing in, language.',
    chips: [
      ['What do I get?', 'For Dubai Duty Free staff the course is free: all 14 lessons (a 15–30 sec cartoon, a 1–2 minute film and a bonus on explainer videos) and a certificate after all lessons.'],
      ['How do I sign in?', 'Go to alievai.com/ddf, enter your DDF work email (@ddf.ae) and open the login link we send you. No password needed. Open the link on the same device; if it’s not in your inbox, check Junk. The course works on up to 2 devices.'],
      ['How do I change the language?', 'Open any lesson and tap 🇬🇧 English or 🇷🇺 Russian above the video. The lessons and the account switch together.'],
      ['What is the studio?', 'ALIEV AI Studio is our AI video studio right on the site: templates, your own characters and voices. Tap “Studio” at the top of your account. Same login.'],
      ['Do I need experience?', 'No. The course starts from zero: every tool is shown on a screen recording.'],
      ['Is it really free?', 'Yes. For DDF staff the course is free: no payment, no card.']] });

  var css = '\
#dmv{position:fixed;left:0;bottom:calc(6px + var(--dmvb,0px));z-index:900;--h:150px;height:var(--h);font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;-webkit-tap-highlight-color:transparent;will-change:transform}\
#dmv .who{position:relative;height:100%;width:calc(var(--h) * .74);cursor:pointer;display:block;transform-origin:50% 100%;transition:transform .25s cubic-bezier(.3,1.6,.5,1)}\
#dmv .who img{position:absolute;bottom:0;left:-50%;right:-50%;margin:0 auto;height:calc(var(--h) * var(--k,1));width:auto;display:block;filter:drop-shadow(0 8px 14px rgba(0,0,0,.55));transform-origin:50% 100%;user-select:none;-webkit-user-drag:none}\
#dmv.flip .who img{transform:scaleX(-1)}\
#dmv.big .who{transform:scale(1.18)}\
#dmv.breathe .who img{animation:dB 3.6s ease-in-out infinite}@keyframes dB{0%,100%{transform:scale(1,1)}50%{transform:scale(1.015,.985)}}\
#dmv.st.walk .who img{animation:dS .45s ease-in-out infinite}#dmv.st.walk.flip .who img{animation:dSf .45s ease-in-out infinite}\
@keyframes dS{0%,100%{transform:translateY(0) rotate(-1.5deg)}50%{transform:translateY(-6px) rotate(1.5deg)}}\
@keyframes dSf{0%,100%{transform:scaleX(-1) translateY(0) rotate(-1.5deg)}50%{transform:scaleX(-1) translateY(-6px) rotate(1.5deg)}}\
#dmv.st.wave .who img{animation:dW 1.1s ease-in-out infinite}@keyframes dW{0%,100%{transform:rotate(0)}25%{transform:rotate(-4deg)}75%{transform:rotate(3deg)}}\
#dmv.st.sleep .who img{animation:dZ 4.5s ease-in-out infinite;filter:drop-shadow(0 8px 14px rgba(0,0,0,.55)) brightness(.85)}@keyframes dZ{0%,100%{transform:rotate(-7deg) scale(1,1)}50%{transform:rotate(-7deg) scale(1.03,.97)}}\
#dmv.st.yawn .who img{animation:dY 2.2s ease-in-out}@keyframes dY{0%{transform:none}35%,60%{transform:scale(.97,1.09) rotate(-2deg)}100%{transform:none}}\
#dmv.st.beard .who img{animation:dBr .6s ease-in-out 4}@keyframes dBr{0%,100%{transform:rotate(0)}50%{transform:rotate(-3deg) translateY(-2px)}}\
#dmv.st.dance .who img{animation:dD .5s ease-in-out infinite}@keyframes dD{0%,100%{transform:translateY(0) rotate(-6deg)}50%{transform:translateY(-12px) rotate(6deg)}}\
#dmv.trip .who img{animation:dT 1.1s cubic-bezier(.3,.7,.4,1)}@keyframes dT{0%{transform:none}25%{transform:rotate(28deg) translateY(4px)}45%{transform:rotate(20deg) translateY(8px)}100%{transform:none}}\
#dmv.trip.flip .who img{animation:dTf 1.1s cubic-bezier(.3,.7,.4,1)}@keyframes dTf{0%{transform:scaleX(-1)}25%{transform:scaleX(-1) rotate(-28deg) translateY(4px)}45%{transform:scaleX(-1) rotate(-20deg) translateY(8px)}100%{transform:scaleX(-1)}}\
#dmv.st.nod .who img{animation:dN .32s ease-in-out 3}@keyframes dN{0%,100%{transform:none}50%{transform:translateY(4px) rotate(2deg)}}\
#dmv.tongue .who img{animation:dTg .4s ease-in-out 5}@keyframes dTg{0%,100%{transform:rotate(-3deg)}50%{transform:rotate(3deg) scale(1.03)}}\
#dmv.pop .who img{animation:dP .5s cubic-bezier(.3,1.6,.5,1)}@keyframes dP{0%{transform:scale(.85) translateY(12px)}100%{transform:none}}\
#dmv.peek .who img{left:auto;right:0;margin:0;animation:dK 1.1s cubic-bezier(.2,.8,.3,1) both;filter:none}@keyframes dK{0%{transform:translateX(100%)}100%{transform:none}}\
#dmv .z{position:absolute;left:62%;top:6%;font:700 18px/1 sans-serif;color:#cfe8ff;opacity:0;pointer-events:none;text-shadow:0 2px 6px rgba(0,0,0,.6)}\
#dmv.sleep .z{animation:dZz 2.4s ease-out infinite}#dmv.sleep .z.z2{animation-delay:.8s;font-size:14px}#dmv.sleep .z.z3{animation-delay:1.6s;font-size:11px}\
#dmv.lying .z{left:28%;top:48%}\
@keyframes dZz{0%{opacity:0;transform:translate(0,0)}20%{opacity:1}100%{opacity:0;transform:translate(26px,-46px) rotate(12deg)}}\
#dmv .x{position:absolute;top:-6px;right:-4px;width:26px;height:26px;border-radius:50%;border:0;background:rgba(20,18,40,.88);color:#cfc9ff;font-size:15px;line-height:26px;text-align:center;cursor:pointer;opacity:0;transition:opacity .2s;padding:0;box-shadow:0 2px 8px rgba(0,0,0,.4)}\
#dmv:hover .x,#dmv.touch .x{opacity:1}#dmv.peek .x,#dmv.moving .x{display:none}\
#dmv .bub{position:absolute;z-index:2;bottom:calc(100% - 26px);right:60%;background:#fff;color:#1a1530;font-size:14px;line-height:1.35;padding:9px 13px;border-radius:16px;width:max-content;max-width:220px;box-shadow:0 10px 30px rgba(0,0,0,.35);opacity:0;transform:translateY(6px) scale(.96);transition:opacity .3s,transform .3s;pointer-events:none}\
#dmv.bubR .bub{right:auto;left:60%}#dmv .bub.on{opacity:1;transform:none}\
#dmvTab{position:fixed;right:-10px;bottom:calc(22px + var(--dmvb,0px));z-index:900;width:58px;height:58px;border-radius:50% 0 0 50%;background:rgba(24,20,52,.92) url(' + BASE + 'golova.webp) 8px 50%/48px no-repeat;border:1px solid rgba(160,150,255,.35);cursor:pointer;display:none;box-shadow:0 6px 20px rgba(0,0,0,.45);transition:right .25s}\
#dmvTab:hover{right:0}\
#dmvChat{position:fixed;right:calc(14px + var(--cw,150px));bottom:calc(14px + var(--dmvb,0px));z-index:901;width:360px;max-height:min(560px,calc(100vh - 90px));display:none;flex-direction:column;background:#151229;color:#ece9ff;border:1px solid rgba(160,150,255,.22);border-radius:20px;box-shadow:0 24px 60px rgba(0,0,0,.55);overflow:hidden;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;transform-origin:100% 100%;animation:dIn .3s cubic-bezier(.2,.9,.3,1)}\
@keyframes dIn{0%{opacity:0;transform:scale(.92) translateY(10px)}100%{opacity:1;transform:none}}\
#dmvChat.on{display:flex}\
#dmvChat .hd{display:flex;align-items:center;gap:10px;padding:12px 12px 12px 14px;background:linear-gradient(180deg,#221c48,#1a1638);border-bottom:1px solid rgba(160,150,255,.15)}\
#dmvChat .av{width:38px;height:38px;border-radius:50%;background:#2c2560 url(' + BASE + 'golova.webp) 50% 30%/44px no-repeat;flex:none}\
#dmvChat .hd b{display:block;font-size:15px}#dmvChat .hd small{color:#a9a3d6;font-size:12px}\
#dmvChat .cl{margin-left:auto;width:36px;height:36px;border-radius:50%;border:0;background:rgba(255,255,255,.08);color:#ddd;font-size:18px;cursor:pointer}\
#dmvChat .ms{flex:1 1 auto;overflow:auto;padding:14px;display:flex;flex-direction:column;gap:8px;min-height:70px}#dmvChat .hd,#dmvChat .ch,#dmvChat form,#dmvChat .ft{flex-shrink:0}\
#dmvChat .m{max-width:86%;padding:9px 12px;border-radius:14px;font-size:14px;line-height:1.45;white-space:pre-wrap;word-wrap:break-word}\
#dmvChat .m.b{background:#262051;align-self:flex-start;border-bottom-left-radius:4px}\
#dmvChat .m.u{background:#6d5cff;color:#fff;align-self:flex-end;border-bottom-right-radius:4px}\
#dmvChat .m.t{opacity:.7;font-style:italic}\
#dmvChat .act{display:inline-block;margin-top:8px;padding:7px 12px;border-radius:999px;background:#25d366;color:#04210f;font-weight:600;text-decoration:none;font-size:13px}\
#dmvChat .act.g{background:#6d5cff;color:#fff;border:0;cursor:pointer}\
#dmvChat .ch{display:flex;flex-wrap:wrap;gap:6px;padding:0 14px 10px}\
#dmvChat .ch button{border:1px solid rgba(160,150,255,.35);background:rgba(109,92,255,.12);color:#e3defe;border-radius:999px;padding:7px 11px;font-size:13px;cursor:pointer;transition:.15s}\
#dmvChat .ch button:hover,#dmvChat .ch button.hl{background:#6d5cff;color:#fff;border-color:#6d5cff}\
#dmvChat form{display:flex;gap:6px;padding:10px 12px;border-top:1px solid rgba(160,150,255,.15)}\
#dmvChat input{flex:1;min-width:0;background:#0e0c1e;border:1px solid rgba(160,150,255,.25);color:#fff;border-radius:12px;padding:10px 12px;font-size:16px;outline:none}\
#dmvChat input:focus{border-color:#6d5cff}\
#dmvChat form button{border:0;background:#6d5cff;color:#fff;border-radius:12px;padding:0 15px;font-size:18px;cursor:pointer}\
#dmvChat .ft{padding:0 14px 10px;font-size:11.5px;color:#8f89c0;display:flex;justify-content:space-between;gap:8px}\
#dmvChat .ft a{color:#8fe8b0;text-decoration:none}\
@media (max-width:640px){#dmvChat .ch{flex-wrap:nowrap;overflow-x:auto;-webkit-overflow-scrolling:touch;scrollbar-width:none}#dmvChat .ch::-webkit-scrollbar{display:none}#dmvChat .ch button{flex:0 0 auto}#dmvChat input{font-size:16px}#dmv{--h:84px}#dmv .bub{font-size:13px;max-width:170px}#dmvChat{left:8px;right:8px;width:auto;bottom:calc(var(--ch,84px) + 12px + var(--dmvb,0px));max-height:calc(100dvh - 190px - var(--dmvb,0px));border-radius:18px}#dmvTab{width:48px;height:48px;background-size:40px;bottom:calc(14px + var(--dmvb,0px))}}\
';
  css += '#dmv,#dmvTab{transition:opacity .25s}#dmv.cov,#dmvTab.cov{opacity:0;pointer-events:none}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  var root = document.createElement('div'); root.id = 'dmv';
  root.innerHTML = '<div class="bub"></div><a class="who" role="button" tabindex="0" aria-label="Домовой"><img alt="" draggable="false"></a><span class="z">z</span><span class="z z2">z</span><span class="z z3">z</span><button class="x" type="button">×</button>';
  var tab = document.createElement('button'); tab.id = 'dmvTab'; tab.type = 'button'; tab.setAttribute('aria-label', 'Домовой');
  var chat = document.createElement('div'); chat.id = 'dmvChat'; chat.setAttribute('role', 'dialog');
  chat.innerHTML = '<div class="hd"><span class="av"></span><div><b></b><small></small></div><button class="cl" type="button" aria-label="×">×</button></div><div class="ms"></div><div class="ch"></div><form><input maxlength="300" autocomplete="off"><button type="submit">➤</button></form><div class="ft"><span class="lf"></span><a target="_blank" rel="noopener"></a></div>';
  document.body.appendChild(root); document.body.appendChild(tab); document.body.appendChild(chat);

  var img = root.querySelector('img'), bub = root.querySelector('.bub'), who = root.querySelector('.who');
  var ms = chat.querySelector('.ms'), chips = chat.querySelector('.ch'), form = chat.querySelector('form'), inp = chat.querySelector('input');
  var isTouch = matchMedia('(hover: none)').matches; if (isTouch) root.classList.add('touch');
  var open = false, busy = false, hist = [], hidden = false, x = 0, y = 0, perchEl = null, w = 120, act = 'idle', tmr = [], ivs = [], lastUser = Date.now(), tongued = false, busyHover = false;
  var MODES = ['wave', 'walk', 'breathe', 'pop', 'peek', 'sleep', 'yawn', 'beard', 'dance', 'trip', 'nod', 'tongue', 'big'];

  function later(f, ms) { tmr.push(setTimeout(f, ms)); }
  function clear() { tmr.forEach(clearTimeout); tmr = []; ivs.forEach(clearInterval); ivs = []; }
  var rs = 0;
  function pose(a, restart) { if (HID) return; var f = CLIPS[a] || STATIC[a], clip = /^v-/.test(f) || !!CLIPS[a], s = BASE + f; if (restart && clip) s += '#' + (++rs); if (img.getAttribute('src') !== s) img.src = s; img.style.setProperty('--k', clip ? KCLIP : 1); root.classList.toggle('st', !clip); }
  function mode(list) { MODES.forEach(function (c) { root.classList.remove(c); }); (list || []).forEach(function (c) { root.classList.add(c); }); }
  function face(left) { root.classList.toggle('flip', !!left); }
  function width() { var r = who.getBoundingClientRect().width; if (r) w = r; return w; }
  function home() { return innerWidth - width() - (innerWidth < 640 ? 6 : 14); }
  function place(px, dur, ease) { x = Math.max(0, Math.min(px, innerWidth - width())); root.style.transition = dur ? 'transform ' + dur + 'ms ' + (ease || 'linear') : 'none'; root.style.transform = 'translate(' + x + 'px,' + (-y) + 'px)'; root.classList.toggle('bubR', x < innerWidth / 2); }
  function say(txt, ms) { if (innerWidth <= 720 && act !== 'what') return; /* 21.12: на телефоне сам не болтает — пузырь закрывал текст и тарифы */ bub.textContent = txt; bub.classList.add('on'); clearTimeout(say.t); say.t = setTimeout(function () { bub.classList.remove('on'); }, ms || 3000); }

  // не закрывать кнопки и тексты
  var BUSY_SEL = 'a,button,input,select,textarea,label,summary,[role=button],h1,h2,h3,h4,p,li,img,video,iframe,canvas';
  // нижняя панель страницы (position:fixed у низа экрана) — Домовой стоит над ней
  var floorPx = 0, skipEl = null;
  function own(e) { return root.contains(e) || chat.contains(e) || e === tab; }
  function fixedOf(e) { for (; e && e !== document.body && e !== document.documentElement; e = e.parentElement) { var p = getComputedStyle(e).position; if (p === 'fixed' || p === 'sticky') return e; } return null; }
  function measureFloor() {
    var y = innerHeight - 2, fx = [innerWidth - 24, innerWidth / 2, 24], out = 0;
    for (var n = 0; n < 3; n++) {
      var top = null;
      fx.forEach(function (xx) { (document.elementsFromPoint(xx, y) || []).some(function (e) { if (own(e)) return false; var f = fixedOf(e); if (!f) return false;
        var r = f.getBoundingClientRect(); if (r.top > innerHeight * 0.55 && r.width > innerWidth * 0.5) { top = top == null ? r.top : Math.min(top, r.top); return true; } return false; }); });
      if (top == null) break; out = innerHeight - top; y = top - 2;
    }
    return Math.round(out);
  }
  // окно на весь экран (оплата, вход, просмотр ролика) — Домовой прячется, чтобы не мешать
  function covered() {
    var els = document.elementsFromPoint(innerWidth / 2, innerHeight / 2) || [];
    for (var i = 0; i < els.length; i++) { var e = els[i]; if (own(e)) continue; var f = fixedOf(e); if (!f) return false; var r = f.getBoundingClientRect(); return r.width >= innerWidth * 0.9 && r.height >= innerHeight * 0.9; }
    return false;
  }
  function layout() {
    var fl = measureFloor(); if (fl !== floorPx) { floorPx = fl; document.documentElement.style.setProperty('--dmvb', fl + 'px'); }
    var c = !open && covered(); root.classList.toggle('cov', c); tab.classList.toggle('cov', c);
  }
  function freeAt(px, bottomY) {
    var h = root.getBoundingClientRect().height || 150, y0 = (bottomY != null ? bottomY : innerHeight - floorPx - 6) - h, ww = width();
    for (var i = 0; i < 3; i++) for (var j = 0; j < 3; j++) {
      var els = document.elementsFromPoint(px + ww * (0.2 + 0.3 * i), y0 + h * (0.15 + 0.35 * j));
      for (var k = 0; k < els.length; k++) {
        var e = els[k]; if (own(e)) continue;
        if (e === document.body || e === document.documentElement) break;
        var c = e.closest && e.closest(BUSY_SEL);
        if (c && c !== skipEl && !(skipEl && skipEl.contains(c))) { var r = c.getBoundingClientRect(); if (r.height < innerHeight * 0.8 && r.width < innerWidth * 0.95) return false; }
      }
    }
    return true;
  }
  function freeSpots() { var out = [], ww = width(), step = Math.max(40, ww * 0.6); for (var px = 0; px <= innerWidth - ww; px += step) if (freeAt(px)) out.push(px); if (freeAt(home())) out.push(home()); return out; }
  function speed() { return innerWidth < 640 ? 60 : 110; }

  function walkTo(px, then, fast) {
    px = Math.max(0, Math.min(px, innerWidth - width()));
    var d = Math.abs(px - x); if (d < 8) { then ? then() : idle(); return; }
    act = 'walk'; root.classList.add('moving'); face(px < x); pose(fast ? 'run' : 'walk'); mode(['walk']);
    var dur = fast ? Math.min(1100, d / speed() * 300) : d / speed() * 1000; place(px, dur);
    later(function () { root.classList.remove('moving'); then ? then() : idle(); }, dur + 30);
  }
  function idle() { if (perchEl && act !== 'perch') unperch(true); act = 'idle'; root.classList.remove('moving', 'lying'); if (open) { pose('point'); face(true); mode(['pop']); } else { pose('stand'); face(false); mode(['breathe']); } }

  var B = {
    walk: function () { var s = freeSpots().filter(function (p) { return Math.abs(p - x) > 60; }); if (!s.length) return idle(); walkTo(s[Math.floor(Math.random() * s.length)], function () { Math.random() < .5 ? B.stand() : idle(); }); },
    stand: function () { act = 'stand'; pose('stand'); mode([]); face(false); later(idle, 2500); },
    sit: function () { act = 'sit'; pose('sit'); face(false); mode([]); later(idle, rnd(5000, 9000)); },
    sleep: function () { act = 'sleep'; face(false); pose('doze', 1); mode([]); later(function () { pose('sleep'); root.classList.add('lying'); mode(['sleep']); }, 2600); later(function () { root.classList.remove('lying'); idle(); }, rnd(11000, 16000)); },
    yawn: function () { act = 'yawn'; face(false); pose('yawn', 1); mode([]); say(L().yawn, 1800); later(idle, 1800); },
    ball: function () { act = 'ball'; lastBall = Date.now(); face(false); pose('ball', 1); mode([]); later(function () { pose('joy', 1); }, 3050); later(idle, 4550); },
    joy: function () { act = 'joy'; face(false); pose('joy', 1); mode([]); later(idle, 1550); },
    beard: function () { act = 'beard'; face(false); pose('beard', 1); mode([]); say(L().hmm, 2000); later(idle, 3000); },
    look: function () { act = 'look'; face(false); pose('look', 1); mode([]); later(idle, 2050); },
    turn: function () { act = 'turn'; face(false); pose('turn', 1); mode([]); later(idle, 1900); },
    hat: function () { act = 'hat'; face(false); pose('hat', 1); mode([]); later(function () { say(L().oops, 1500); }, 500); later(idle, 1300); },
    hop: function () { act = 'hop'; face(false); pose('hop', 1); mode([]); later(idle, 1350); },
    dance: function () { act = 'dance'; face(false); pose('dance', 1); mode(['dance']); say(L().dance, 2000); later(idle, 2100); },
    trip: function () { var s = freeSpots().filter(function (p) { return Math.abs(p - x) > 160; }); if (!s.length) return B.walk(); var t = s[Math.floor(Math.random() * s.length)];
      walkTo((x + t) / 2, function () { act = 'trip'; pose('stumble'); face(t < x); mode(['trip']); later(function () { say(L().oops, 1500); face(false); pose('shy', 1); mode([]); later(function () { walkTo(t); }, 1350); }, 1100); }); },
    wave: function () { act = 'wave'; face(false); pose('wave', 1); mode(['wave']); later(idle, 2600); },
    perch: function () { var c = perchCand(); if (!c) return B.sit(); walkTo(c.px, function () { jumpUp(c.el); }); },
    tongue: function () { act = 'tongue'; face(false); pose('tongue', 1); mode([]); say(one(L().idle), 3200); later(function () { pose('stand'); }, 1750); later(function () { act = 'idle'; B.walk(); }, 3000); }
  };
  // между прогулками — мелочи на месте
  var PLAN = [['look', 22], ['beard', 14], ['yawn', 10], ['turn', 10], ['hat', 8], ['hop', 8], ['joy', 8], ['dance', 10], ['trip', 6], ['wave', 4]];
  // где остановиться после прогулки
  var STOPS = [['sit', 24], ['wave', 18], ['sleep', 14], ['perch', 22], ['ball', 8], ['dance', 8], ['yawn', 6]];
  function pickFrom(L) { var t = 0, i; for (i = 0; i < L.length; i++) t += L[i][1]; var r = Math.random() * t; for (i = 0; i < L.length; i++) { r -= L[i][1]; if (r < 0) return L[i][0]; } return L[0][0]; }
  var phone = function () { return innerWidth < 640; };
  var nextStroll = Date.now() + rnd(10000, 20000);
  function stroll() {
    act = 'stroll'; var ww = width(), maxX = innerWidth - ww, s = freeSpots();
    // цель — у противоположного края; если там всё занято, самое дальнее свободное место
    var far = s.filter(function (p) { return x > maxX / 2 ? p < maxX * 0.3 : p > maxX * 0.7; });
    var pool = far.length ? far : s.filter(function (p) { return Math.abs(p - x) > maxX * 0.35; });
    var stop = pickFrom(STOPS);
    if (stop === 'perch') { var c = perchCand(); if (c) return walkTo(c.px, function () { jumpUp(c.el); }); stop = 'sit'; }
    if (!pool.length) { act = 'idle'; return B[stop === 'ball' ? 'wave' : stop](); }
    var t = pool[Math.floor(Math.random() * pool.length)];
    // иногда по пути останавливается посередине и оглядывается
    var mid = (x + t) / 2;
    if (Math.random() < 0.35 && freeAt(mid)) walkTo(mid, function () { act = 'stroll'; pose('look', 1); face(false); mode([]); later(function () { walkTo(t, function () { act = 'idle'; B[stop](); }); }, 2000); });
    else walkTo(t, function () { act = 'idle'; if (stop === 'ball') lastBall = Date.now(); B[stop](); });
  }

  // --- «запрыгнул на край блока»: картинка/карточка в середине экрана, над её краем нет текста и кнопок
  var PERCH_SEL = 'img,video,canvas,figure,picture,div,section,article,aside,details,li,a';
  // у блока должен быть видимый край: картинка/видео, фон, рамка или тень
  function hasEdge(e) {
    if (/^(IMG|VIDEO|CANVAS|PICTURE)$/.test(e.tagName)) return true;
    var cs = getComputedStyle(e), bg = cs.backgroundColor.match(/[\d.]+/g);
    return (bg && (bg.length < 4 || +bg[3] > 0.06) && cs.backgroundColor !== 'rgba(0, 0, 0, 0)') || cs.backgroundImage !== 'none' || parseFloat(cs.borderTopWidth) > 0 || cs.boxShadow !== 'none';
  }
  function perchCand() {
    if (phone() && Math.random() < 0.5) return null;
    var hpx = root.getBoundingClientRect().height || 150, ww = width(), out = [];
    var els = document.querySelectorAll(PERCH_SEL);
    for (var i = 0; i < els.length && out.length < 12; i++) {
      var e = els[i]; if (own(e) || fixedOf(e)) continue;
      var r = e.getBoundingClientRect();
      if (r.width < ww * 1.4 || r.width > innerWidth * 0.9 || r.height < 70 || r.top < hpx + 70 || r.top > innerHeight - floorPx - 60 || r.left < 0 || r.right > innerWidth || !hasEdge(e)) continue;
      var px = r.left + rnd(0.05, 0.75) * (r.width - ww);
      skipEl = e; var ok = freeAt(px, r.top); skipEl = null;
      if (ok) out.push({ el: e, px: px });
    }
    return out.length ? out[Math.floor(Math.random() * out.length)] : null;
  }
  function edgeY(el) { var r = el.getBoundingClientRect(); return innerHeight - floorPx - 6 - r.top + 3; }
  function jumpUp(el) {
    if (!el || !document.contains(el)) return idle();
    var ty = edgeY(el); if (ty < 40) return idle();
    act = 'perch'; perchEl = el; face(false); mode([]); pose('hop', 1);
    later(function () { y = edgeY(el); place(x, 420, 'cubic-bezier(.3,1.4,.5,1)'); }, 250);
    later(function () { if (perchEl !== el) return; pose('sit'); say(L().hmm, 1500); }, 750);
    later(function () { if (perchEl === el) jumpDown(); }, rnd(9000, 16000));
  }
  function jumpDown() { if (!perchEl) return; perchEl = null; act = 'stroll'; pose('hop', 1); y = 0; place(x, 420, 'cubic-bezier(.5,0,.7,.4)'); later(function () { act = 'idle'; idle(); }, 600); }
  function unperch(now) { perchEl = null; y = 0; if (now) place(x); }
  // при прокрутке сидит на том же блоке; блок уехал — спрыгивает
  function followPerch() {
    if (!perchEl || act !== 'perch') return;
    var hpx = root.getBoundingClientRect().height || 150, r = perchEl.getBoundingClientRect();
    if (!document.contains(perchEl) || r.top < hpx * 0.6 || r.top > innerHeight - floorPx - 30) { clear(); return jumpDown(); }
    y = edgeY(perchEl); root.style.transition = 'none'; root.style.transform = 'translate(' + x + 'px,' + (-y) + 'px)';
  }
  addEventListener('scroll', function () { if (perchEl) requestAnimationFrame(followPerch); }, { passive: true });
  addEventListener('resize', function () { if (perchEl) { clear(); jumpDown(); } });
  var lastBall = Date.now();
  setInterval(function () { if (!hidden && !open && !busyHover && !document.hidden && !reduce && act === 'idle' && Date.now() - lastBall > rnd(150000, 240000)) { clear(); B.ball(); } }, 15000);
  var lastSmall = Date.now();
  function tick() {
    if (hidden || open || busyHover || document.hidden || reduce) return;
    if (!tongued && Date.now() - lastUser > IDLE_TONGUE && act === 'idle') { tongued = true; clear(); return B.tongue(); }
    var now = Date.now();
    if (now >= nextStroll && (act === 'idle' || act === 'sit' || act === 'sleep')) { nextStroll = now + (phone() ? rnd(45000, 90000) : rnd(30000, 60000)); clear(); root.classList.remove('lying'); return stroll(); }
    if (act !== 'idle' || now - lastSmall < (phone() ? 16000 : 9000)) return;
    lastSmall = now; if (Math.random() < 0.35) return;   // иногда просто стоит и дышит
    var a = pickFrom(PLAN); if (phone() && a === 'dance') a = 'look';
    B[a]();
  }
  setInterval(tick, 1000);
  // встал на кнопку/текст (прокрутили страницу) — отходит
  setInterval(function () { layout(); if (hidden || open || perchEl || act !== 'idle' || freeAt(x)) return; var s = freeSpots(); if (!s.length) return; s.sort(function (a, b) { return Math.abs(a - x) - Math.abs(b - x); }); clear(); walkTo(s[0]); }, 1500);
  ['mousemove', 'scroll', 'keydown', 'touchstart', 'click'].forEach(function (e) { addEventListener(e, function () { lastUser = Date.now(); if (tongued) IDLE_TONGUE = 30000 + Math.random() * 30000; tongued = false; }, { passive: true }); });

  root.addEventListener('mouseenter', function () { busyHover = true; if (!open && /idle|sit|sleep|stand|look/.test(act) && !perchEl) { clear(); act = 'idle'; root.classList.remove('lying'); pose('wave'); face(false); mode(['wave']); } });
  root.addEventListener('mouseleave', function () { busyHover = false; if (!open && act === 'idle') idle(); });

  function day() { var d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  function used() { try { var o = JSON.parse(localStorage.getItem('dmv_used') || '{}'); return o.d === day() ? o.n : 0; } catch (e) { return 0; } }
  function setUsed(n) { try { localStorage.setItem('dmv_used', JSON.stringify({ d: day(), n: n })); } catch (e) {} }
  var serverLeft = null; function left() { return serverLeft != null ? serverLeft : Math.max(0, LIMIT - used()); }

  function texts() {
    var t = L();
    chat.querySelector('.hd b').textContent = t.title; chat.querySelector('.hd small').textContent = t.sub;
    inp.placeholder = t.ph; form.querySelector('button').setAttribute('aria-label', t.send);
    var a = chat.querySelector('.ft a'); a.href = WA; a.textContent = 'WhatsApp';
    chat.querySelector('.lf').textContent = t.left.replace('{n}', left());
    var xb = root.querySelector('.x'); xb.setAttribute('aria-label', t.hide); xb.title = t.hide;
    chips.innerHTML = '';
    t.chips.forEach(function (c, i) { var b = document.createElement('button'); b.type = 'button'; b.textContent = c[0]; b.onclick = function () { ask(c[0], i); }; chips.appendChild(b); });
  }
  function msg(txt, cls, extra) {
    var d = document.createElement('div'); d.className = 'm ' + cls; d.textContent = txt;
    if (extra === 'wa' || extra === 'limit') { var a = document.createElement('a'); a.className = 'act'; a.href = WA; a.target = '_blank'; a.rel = 'noopener'; a.textContent = L().wa; d.appendChild(document.createElement('br')); d.appendChild(a); }
    if (extra === 'plans' && document.getElementById('plans')) { var b = document.createElement('button'); b.className = 'act g'; b.textContent = L().show; b.onclick = function () { closeChat(); document.getElementById('plans').scrollIntoView({ behavior: 'smooth' }); }; d.appendChild(document.createElement('br')); d.appendChild(b); }
    ms.appendChild(d); ms.scrollTop = ms.scrollHeight; return d;
  }
  function thumbs() { clear(); face(false); mode([]); var j = Math.random() < .35; pose(j ? 'joy' : 'thumbs', 1); later(function () { if (open) idle(); }, j ? 1550 : 2600); }
  function ask(q, ci) {
    if (busy) return; var t = L(); msg(q, 'u');
    if (ci != null) { var c = t.chips[ci]; setTimeout(function () { msg(c[1], 'b', c[2]); thumbs(); }, 350); return; }
    if (left() <= 0) { msg(t.limit, 'b', 'limit'); return; }
    busy = true; var th = msg(t.think, 'b t');
    var done = function (r) {
      busy = false; th.remove(); if (r.left != null) serverLeft = r.left; else if (r.a && !r.wa) setUsed(used() + 1);
      chat.querySelector('.lf').textContent = t.left.replace('{n}', left());
      if (r.limit) { msg(t.limit, 'b', 'limit'); return; }
      msg(r.a || t.err, 'b', r.wa ? 'wa' : null); if (r.a && !r.off) { hist.push({ q: q, a: r.a }); if (hist.length > 3) hist.shift(); }
      if (r.a && !r.wa && !r.off) thumbs();
    };
    if (API !== 'demo') (ddf() ? idTok() : Promise.resolve('')).then(function (tk) { var h = { 'Content-Type': 'application/json' }; if (tk) h.Authorization = 'Bearer ' + tk; return fetch(API, { method: 'POST', headers: h, body: JSON.stringify({ q: q, lang: ddf() ? 'en' : lang(), page: location.pathname, hist: hist, dev: devId(), ddf: ddf() ? 1 : 0 }) }); }).then(function (r) { return r.json(); }).then(function (r) { if (r.error && !r.a && !r.limit) r = { a: t.err, wa: 1 }; done(r); }).catch(function () { done({ a: t.err, wa: 1 }); });
    else setTimeout(function () { done(demo(q)); }, 900);
  }
  function demo(q) {
    var s = q.toLowerCase();
    if (/(курс|урок|тариф|студи|оплат|mbank|кабинет|вход|оферт|сертиф|кредит|шаблон|course|lesson|plan|studio|pay|login|offer|сабак|төлө|кир)/.test(s))
      return { a: lang() === 'en' ? '(Demo) Here Claude Haiku answers in 3–4 sentences using the site, offer and FAQ texts.' : lang() === 'ky' ? '(Демо) Бул жерде Claude Haiku сайттын, оферттин жана FAQ тексттери боюнча 3–4 сүйлөм менен жооп берет.' : '(Демо) Здесь ответит Claude Haiku в 3–4 предложениях по текстам сайта, оферты и FAQ.' };
    return { a: L().off, off: 1 };
  }

  // нажатие: увеличивается, кивает «Что тебе?», бежит в угол, открывает чат
  function click() {
    if (open) return closeChat();
    clear(); act = 'what'; root.classList.remove('moving'); unperch();
    place(x); pose('what', 1); face(false); mode(['big', 'nod']); say(L().what, 1400);
    later(function () { mode([]); walkTo(home(), openChat, true); }, 1350);
  }
  function openChat() {
    open = true; texts(); width(); chat.style.setProperty('--cw', (w + 6) + 'px'); chat.style.setProperty('--ch', (root.getBoundingClientRect().height || 84) + 'px');
    chat.classList.add('on'); if (!ms.children.length) msg(L().first, 'b'); idle();
    chips.querySelectorAll('button').forEach(function (b, i) { setTimeout(function () { b.classList.add('hl'); setTimeout(function () { b.classList.remove('hl'); }, 380); }, 300 + i * 160); });
    if (!isTouch) setTimeout(function () { inp.focus(); }, 50);
  }
  function closeChat() { open = false; chat.classList.remove('on'); clear(); idle(); nextStroll = Date.now() + rnd(10000, 20000); }
  who.addEventListener('click', function (e) { e.preventDefault(); click(); });
  who.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); click(); } });
  chat.querySelector('.cl').onclick = closeChat;
  form.onsubmit = function (e) { e.preventDefault(); var q = inp.value.trim(); if (!q) return; inp.value = ''; ask(q); };

  function hide() { closeChat(); clear(); unperch(); hidden = true; root.style.display = 'none'; tab.style.display = 'block'; try { localStorage.setItem('dmv_hidden', '1'); } catch (e) {} }
  function unhide() { hidden = false; tab.style.display = 'none'; root.style.display = ''; try { localStorage.removeItem('dmv_hidden'); } catch (e) {} place(home()); idle(); }
  root.querySelector('.x').onclick = function (e) { e.stopPropagation(); hide(); };
  tab.onclick = unhide;
  window.DOMOVOY = { chat: function () { open ? closeChat() : openChat(); }, run: function (a) { clear(); if (open) closeChat(); if (perchEl) unperch(true); act = 'idle'; a === 'stroll' ? stroll() : B[a](); }, stroll: stroll, perchCand: perchCand, B: B, walkTo: walkTo, idle: idle, click: click, home: home, show: unhide };

  // старт: выглядывает из-за правого края
  texts(); layout();
  try { hidden = localStorage.getItem('dmv_hidden') === '1'; } catch (e) {}
  if (hidden) { root.style.display = 'none'; tab.style.display = 'block'; }
  else if (reduce) { pose('sit'); img.onload = function () { place(home()); }; }
  else {
    act = 'peek'; pose('peek'); mode(['peek']);
    img.onload = function () { img.onload = null; place(innerWidth - width()); };
    later(function () {
      pose('sit'); img.onload = function () { img.onload = null; place(home()); };
      idle();
      var seen = false; try { seen = sessionStorage.getItem('dmv_hi') === '1'; sessionStorage.setItem('dmv_hi', '1'); } catch (e) {}
      if (!seen) later(function () { act = 'hi'; pose('wave', 1); mode(['wave']); say(one(L().hi), 5000); later(idle, 2600); }, 400);
    }, 2600);
  }
  var lastLang = lang(); setInterval(function () { var l = lang(); if (l !== lastLang) { lastLang = l; texts(); } }, 1000);
  addEventListener('resize', function () { if (!hidden && act === 'idle') place(Math.min(x, home())); });

  /* 21.12 (автор): на телефоне Домовой и его пузырь не закрывают главные кнопки и текст.
     Если фигурка или пузырь задевают кнопку/заголовок (.hero-btns, .btn-buy, .btn-p, h1, [data-dmv-avoid]) — прячем Домового (html.dmv-hit), язычок справа остаётся. */
  (function () {
    var st = document.createElement('style');
    st.textContent = '@media (max-width:720px){html.dmv-hit #dmv{opacity:0!important;visibility:hidden!important;pointer-events:none!important;transition:opacity .25s}}';
    document.head.appendChild(st);
    var SEL = '.hero-btns,.hero-badge,.btn-buy,.btn-p,.btn-free,h1,[data-dmv-avoid],#stickyFree';
    function hit(a, b) { return a.width && b.width && a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top; }
    function check() {
      var de = document.documentElement;
      if (innerWidth > 720 || hidden) { de.classList.remove('dmv-hit'); return; }
      var rs = [who.getBoundingClientRect()]; if (bub.classList.contains('on')) rs.push(bub.getBoundingClientRect());
      var bad = Array.prototype.some.call(document.querySelectorAll(SEL), function (el) {
        if (root.contains(el) || (el.closest && el.closest('#dmvChat'))) return false;
        var r = el.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return false;
        return rs.some(function (x) { return hit(x, r); });
      });
      de.classList.toggle('dmv-hit', bad);
    }
    var tm = 0; function soon() { if (tm) return; tm = setTimeout(function () { tm = 0; check(); }, 120); }
    addEventListener('scroll', soon, { passive: true }); addEventListener('resize', soon);
    setInterval(check, 700); setTimeout(check, 300);
  })();
})();
