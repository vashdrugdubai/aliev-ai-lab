/* Кабинет на English для сотрудников Dubai Duty Free (тариф ddf, решение автора 18.12).
   Работает только когда у ученика plan === 'ddf' (с 19.12 и 'free') и выбран язык English (🇬🇧 над плеером, по умолчанию для DDF).
   Переводит готовые надписи кабинета на лету (словарь + шаблоны), названия уроков — по программе с сайта (EN),
   описание/ДЗ/шпаргалка — из полей урока descriptionEn/homeworkEn/cheatsheetEn, если они заполнены.
   Остальным ученикам ничего не меняется. */
(function () {
  // названия уроков по сквозному номеру программы (модуль 1: 1–8, модуль 2: 9–13, бонус: 14) — как на главной alievai.com (EN)
  var TITLES = { 1: 'How the course works: from idea to cartoon', 2: 'What AI can do + signing up for the tools', 3: 'Idea, script and your first prompt',
    4: 'Your hero: cartoon, real person, your own voice', 5: 'Bring your hero to life: first 15-second video', 6: 'Your hero’s voice and sound',
    7: 'Putting the video together: editing, music and titles', 8: 'Export, common mistakes and your 15–30 sec cartoon', 9: 'Episode script: scenes and dialogue',
    10: 'Real characters from a collage: one look in every scene', 11: 'Scenes and motion transfer', 12: 'Voice-over, music and other languages',
    13: 'Editing and your final 1–2 minute film', 14: 'Explainer videos and presentations' };
  var OFFSET = { 1: 0, 2: 8, 3: 13 };
  var D = {
    'Правила курса': 'Course rules',
    '⚠ Внимание:': '⚠ Please note:', 'Внимание:': 'Please note:',
    'все материалы курса защищены авторским правом © 2026 ALIEV AI LAB.': 'all course materials are protected by copyright © 2026 ALIEV AI LAB.',
    'На каждом кадре — ваш личный QR-код и логин. Любая запись экрана, скриншот или перепост будет отслежен до вашего аккаунта за минуты.': 'Every frame carries your personal QR code and login. Any screen recording, screenshot or repost can be traced back to your account within minutes.',
    'Передача доступа, копирование или публикация уроков = блокировка без возврата денег и обращение по закону.': 'Sharing access, copying or publishing the lessons means your access is closed and legal action may follow.',
    'Я прочитал(а) правила и согласен(на)': 'I have read the rules and I agree',
    'Ваше полное ФИО': 'Your full name', 'Подпись — распишитесь пальцем или мышкой': 'Signature: sign with your finger or mouse',
    'Очистить': 'Clear', 'Подробнее — в': 'More details in the', 'договоре-оферте': 'public offer', 'Принимаю': 'I accept', 'Позже': 'Later',
    'Сохраняю…': 'Saving…',
    '🎬 Студия': '🎬 Studio', 'Выйти': 'Log out', 'Лаборатория искусственного интеллекта': 'Artificial Intelligence Laboratory',
    'Продолжай обучение — ты на правильном пути': 'Keep going: you are on the right track',
    'Прогресс курса': 'Course progress', 'Пока ничего не просмотрено': 'Nothing watched yet',
    'Сертификат ALIEV AI LAB': 'ALIEV AI LAB certificate', 'Сертификат ALIEV AI LAB (PDF)': 'ALIEV AI LAB certificate (PDF)',
    'Электронный сертификат (PDF) — после прохождения всех уроков тарифа.': 'Electronic certificate (PDF) after you complete all the lessons.',
    'Выдаётся после прохождения всех уроков тарифа.': 'Issued after you complete all the lessons.',
    'Ваш сертификат готов': 'Your certificate is ready', 'Скачать PDF': 'Download PDF', 'Проверить ↗': 'Verify ↗',
    'Все условия выполнены': 'All done', 'Готовим ваш сертификат…': 'Preparing your certificate…', 'Сертификат пока не выдан': 'Certificate not issued yet',
    'Сервер ещё не видит все пройденные уроки или принятые задания. Обновите страницу чуть позже.': 'The server does not see all completed lessons yet. Please refresh the page a little later.',
    'Не получилось связаться с сервером. Обновите страницу или напишите Айбеку в WhatsApp.': 'Could not reach the server. Refresh the page or message Aibek on WhatsApp.',
    'Создавайте ролики в студии ALIEV AI Studio': 'Make videos in ALIEV AI Studio',
    'Студия открыта для учеников курса: генерация видео, озвучка героев и монтаж, вход тем же логином.': 'The studio is open to course students: video generation, character voices and editing. Same login.',
    'Открыть студию →': 'Open the studio →', 'Программа курса': 'Course program', 'Интро курса': 'Course intro', 'Добро пожаловать': 'Welcome',
    'Начните отсюда': 'Start here', 'Открыт': 'Open', 'Твой первый мультфильм за неделю': 'Your first cartoon in a week',
    'Фильм 1–2 минуты с реальными героями': 'A 1–2 minute film with real characters', '★ Бонус': '★ Bonus', 'Бонус': 'Bonus',
    'Объясняющее видео и презентация': 'Explainer video and presentation', 'Бонусные уроки': 'Bonus lessons', 'Уроки': 'Lessons',
    '🔐 Мои устройства': '🔐 My devices',
    'Курс открыт на 2 устройствах — например, телефон и ноутбук. Чтобы войти с нового, выйдите здесь на одном из старых.': 'The course works on 2 devices, for example a phone and a laptop. To sign in on a new one, log out of an old one here.',
    'Компьютер': 'Computer', 'Телефон': 'Phone', 'Планшет': 'Tablet', 'это устройство': 'this device', 'Выйти на этом устройстве': 'Log out on this device',
    'Свободное место': 'Free slot', 'Совет дня': 'Tip of the day',
    '«Не жди идеального момента — создай первый промпт прямо сейчас. Практика важнее теории.»': '“Don’t wait for the perfect moment: write your first prompt right now. Practice beats theory.”',
    'Ты уже начал!': 'You’ve already started!',
    'Первый шаг сделан. Каждый урок приближает тебя к первому заработку на ИИ. Не останавливайся.': 'The first step is done. Every lesson brings you closer to your own finished film. Keep going.',
    'Как получить максимум': 'How to get the most out of it',
    'Смотри урок → сразу повторяй на практике → делись результатом. Так запоминается в 10 раз лучше.': 'Watch a lesson → practise right away → share the result. You’ll remember it ten times better.',
    'Застрял? Пиши!': 'Stuck? Message me!', 'Отвечаю в течение дня. Нет глупых вопросов — есть неотвеченные.': 'I reply within a day. There are no silly questions, only unanswered ones.',
    '💬 Написать в WhatsApp': '💬 Message on WhatsApp', 'Связаться': 'Contact', 'Соцсети': 'Social media', 'Документы': 'Documents',
    'Публичная оферта': 'Public offer', 'Политика конфиденциальности': 'Privacy policy', '© 2026 ALIEV AI Lab. Все права защищены.': '© 2026 ALIEV AI Lab. All rights reserved.',
    '← Назад': '← Back', '🇷🇺 Русский': '🇷🇺 Russian', 'Русский': 'Russian', 'Кыргызча': 'Kyrgyz',
    '📝 Домашнее задание': '📝 Homework', '✅ Проверено': '✅ Checked', '📝 Выполнено': '📝 Done', '📝 Сдано, ждёт проверки': '📝 Submitted, waiting for review',
    'Ответ Айбека:': 'Aibek’s reply:', '✓ Отметить выполненным': '✓ Mark as done', 'Отправляю…': 'Sending…',
    'Добавьте ссылку на ролик или файл, или комментарий.': 'Add a link to your video or file, or a comment.', 'Ссылка должна начинаться с https://': 'The link must start with https://',
    'клубе учеников в Telegram': 'students’ club on Telegram', 'Вопросы по уроку — в': 'Questions about the lesson: ask in the',
    '📋 Шпаргалка и промпты': '📋 Cheat sheet and prompts', 'Скопировать': 'Copy', 'Скопировано ✓': 'Copied ✓',
    '⛶': '⛶', '✕ Свернуть': '✕ Exit full screen', 'Свернуть': 'Exit full screen', 'Во весь экран': 'Full screen',
    '💬 Оставить отзыв': '💬 Leave a review',
    'Вы прошли 3 урока — расскажите, как вам курс. Отзыв сначала прочитает Айбек, и только после проверки он может появиться на сайте.': 'You have finished 3 lessons: tell us what you think of the course. Aibek reads every review first; only then can it appear on the site.',
    'Разрешаю показать этот отзыв на сайте alievai.com с этим именем': 'I allow this review to be shown on alievai.com with this name',
    'Отправить на проверку': 'Send for review', 'Обновить отзыв': 'Update review', 'Укажите, как подписать отзыв.': 'Tell us how to sign the review.',
    'Отметьте галочку — без неё отзыв нельзя показать на сайте.': 'Tick the box: without it the review cannot be shown on the site.',
    '⏳ Спасибо! Отзыв отправлен Айбеку на проверку. После проверки он может появиться на сайте.': '⏳ Thank you! Your review was sent to Aibek. After review it may appear on the site.',
    '⏳ Отзыв на проверке у Айбека. Можно поправить текст и отправить ещё раз.': '⏳ Aibek is reviewing it. You can edit the text and send it again.',
    '✅ Ваш отзыв опубликован на сайте. Спасибо! Если измените его, он снова уйдёт на проверку.': '✅ Your review is published on the site. Thank you! If you change it, it goes back for review.',
    'только что': 'just now', 'сейчас': 'now', 'Не начат': 'Not started', 'Смотрите': 'Watching', 'Просмотрен': 'Watched', 'Просмотрено': 'Watched',
    'Последний урок': 'Last lesson', 'Курс пройден! 🎉': 'Course completed! 🎉', 'Это задание — для себя.': 'This task is for your own practice.',
    'Оценка': 'Rating',
    '⚠ Запись экрана и передача уроков запрещены': '⚠ Screen recording and sharing the lessons are not allowed', 'подробнее': 'details',
    '← Предыдущий': '← Previous', 'Все уроки': 'All lessons', 'Следующий →': 'Next →',
    'Впишите фамилию и имя — два слова, например «Алиев Айбек»': 'Enter your first and last name: two words, for example “Anna Smith”',
    '📍 Ответьте на запрос геопозиции…': 'Saving…',
    // 19.12: бесплатный урок 1 (тариф free, пришли с английской главной)
    'Продолжить курс →': 'Continue the course →', '▶ Смотреть урок 1 бесплатно': '▶ Watch lesson 1 free', '🆓 Бесплатно · Модуль 1, урок 1': '🆓 Free · Module 1, lesson 1',
    '🆓 Бесплатный урок': '🆓 Free lesson', 'Урок скоро появится': 'The lesson is coming soon', 'Откроется после покупки курса': 'Opens after you buy the course',
    '🔒 Откроется после покупки курса': '🔒 Opens after you buy the course', '✓ Просмотрено': '✓ Watched', 'Курс открыт на 2 устройствах — например, телефон и ноутбук. Одновременно работает один вход: вход на другом устройстве закрывает этот. Чтобы войти с нового, выйдите здесь на одном из старых.': 'The course works on 2 devices, for example a phone and a laptop. One sign-in works at a time: signing in on another device closes this one. To sign in on a new device, log out of an old one here.', 'Выходим…': 'Logging out…', 'Вы вошли на другом устройстве — обновите страницу.': 'You signed in on another device. Please refresh the page.', 'Не получилось. Проверьте интернет и попробуйте ещё раз.': 'Something went wrong. Check your internet connection and try again.', 'Мои устройства': 'My devices', '🔐 Мои устройства': '🔐 My devices', 'Баланс студии:': 'Studio balance:', 'Пополнить баланс': 'Top up', 'кр.': 'cr.', '🔒 Закрыт': '🔒 Locked', 'Тебе открыт': 'You have', 'урок 1 — бесплатно': 'lesson 1 for free', '. Остальные уроки откроются после покупки курса.': '. The other lessons open after you buy the course.', 'Студия': 'Studio', 'ЛАБОРАТОРИЯ ИСКУССТВЕННОГО ИНТЕЛЛЕКТА': 'ARTIFICIAL INTELLIGENCE LABORATORY',
    // 19.12: кабинет на English для всех тарифов — недостающие надписи
    '💬 Клуб': '💬 Club', '💬 Клуб ALIEV AI в Telegram →': '💬 ALIEV AI Club on Telegram →', 'В процессе': 'In progress', '✓ Пройден': '✓ Completed', '🔒 Закрыт': '🔒 Locked',
    '↺ Пересмотреть': '↺ Watch again', 'Откроется после оплаты': 'Opens after payment', '🔒 Откроется после оплаты': '🔒 Opens after payment',
    'Доступно в тарифе Полный курс с разбором / С наставником': 'Available in the Full course with reviews / With a mentor plans', '🔒 Доступно в тарифе Полный курс с разбором / С наставником': '🔒 Available in the Full course with reviews / With a mentor plans',
    'Видео скоро появится': 'The video is coming soon', '📎 Материалы урока': '📎 Lesson materials', 'Урок не найден': 'Lesson not found',
    'Выдаётся после всех уроков тарифа и принятия всех домашних заданий.': 'Issued after you complete all the lessons and all your homework is accepted.',
    'Генерация видео, озвучка героев и монтаж — в одном месте, с тем же логином.': 'Video generation, character voices and editing in one place, with the same login.',
    'Скоро откроется для учеников. Мы сообщим, когда можно будет создавать ролики.': 'Opening to students soon. We will let you know when you can create videos.',
    'Курс открыт на': 'The course is open on', '— телефон, ноутбук и планшет работают вместе, без выхода. Чтобы войти с нового, выйдите здесь на одном из старых.': '— phone, laptop and tablet work together, no need to log out. To sign in on a new one, log out here on one of the old ones.',
    'Безлимит устройств включён': 'Unlimited devices is on', '— входите с любых устройств, все работают одновременно (входит в ваш тариф).': '— sign in on any devices, all work at once (included in your plan).', '— входите с любых устройств, все работают одновременно.': '— sign in on any devices, all work at once.',
    'Без лимита устройств': 'No device limit', '— телефон, ноутбук и планшет работают вместе, без выхода. Входите с любого нового устройства.': '— phone, laptop and tablet work together, no logging out. Sign in on any new device.',
    '📲 Безлимит устройств': '📲 Unlimited devices', 'Без лимита устройств, без выхода на других. Оплата один раз.': 'No device limit, without logging out on others. One-time payment.',
    'Без лимита устройств: телефон, ноутбук и планшет работают вместе, без выхода на других. Оплата один раз.': 'No device limit: phone, laptop and tablet work together, without logging out on others. One-time payment.',
    '1. Отсканируйте QR в приложении MBank': '1. Scan the QR code in the MBank app', '2. Сумма': '2. Amount', 'Получатель': 'Recipient', '3. В комментарии к переводу укажите код': '3. Put this code in the transfer comment',
    'Я оплатил': 'I have paid', 'Не получилось отправить заявку. Проверьте интернет и попробуйте ещё раз.': 'Could not send the request. Check your internet and try again.',
    'Если оплата была — напишите нам в WhatsApp.': 'If you have paid, message us on WhatsApp.',
    '🧾 Подтверждение оплаты': '🧾 Payment confirmation', 'Скачать подтверждение (PDF)': 'Download confirmation (PDF)',
    'Не получилось сделать PDF. Попробуйте ещё раз или откройте кабинет на компьютере.': 'Could not create the PDF. Try again or open your course on a computer.',
    'Ссылка на ролик или файл (Google Drive, YouTube, Telegram…)': 'Link to your video or file (Google Drive, YouTube, Telegram…)', 'Комментарий (необязательно)': 'Comment (optional)',
    'Сдать ДЗ': 'Submit homework', 'Сдать заново': 'Submit again', 'Уходит Айбеку на личный разбор.': 'Goes to Aibek for a personal review.', 'Уходит Айбеку на разбор.': 'Goes to Aibek for review.',
    'Ответ появится здесь, под уроком.': 'The reply will appear here, under the lesson.', 'Уходит Айбеку на личный разбор. Ответ появится здесь, под уроком.': 'Goes to Aibek for a personal review. The reply will appear here, under the lesson.',
    'Уходит Айбеку на разбор. Ответ появится здесь, под уроком.': 'Goes to Aibek for review. The reply will appear here, under the lesson.',
    'Разбор ДЗ есть в тарифах «Полный курс с разбором» и «С наставником».': 'Homework review is included in the Full course with reviews and With a mentor plans.',
    'ДЗ проверено': 'Homework checked', 'ДЗ сдано': 'Homework submitted', 'Язык видео': 'Video language', 'Домовой': 'Domovoy', 'Language': 'Language',
    'Что получилось, что понравилось, что было сложно (от 20 символов)': 'What worked, what you liked, what was hard (20+ characters)', 'Как подписать отзыв (например: Айгуль, Бишкек)': 'How to sign the review (for example: Anna, Dubai)',
    'Добро пожаловать! 🎬': 'Welcome! 🎬', 'Вы вошли с паролем, который вам прислали. Хотите поставить свой? Так надёжнее: новый пароль будете знать только вы.': 'You signed in with the password we sent you. Want to set your own? It is safer: only you will know the new password.',
    'Новый пароль (от 8 символов, буквы и цифры)': 'New password (8+ characters, letters and digits)', 'Повторите новый пароль': 'Repeat the new password', 'Текущий пароль': 'Current password',
    'Сменить пароль': 'Change password', 'Оставить как есть': 'Keep it as is', 'Пароль — минимум 8 символов.': 'The password must be at least 8 characters.',
    'Добавьте в пароль и буквы, и цифры.': 'Use both letters and digits.', 'Пароли не совпадают.': 'The passwords do not match.', 'Пароль не должен совпадать с логином или содержать его.': 'The password must not match or contain your login.',
    'Пароль изменён ✓ Запомните его: в следующий раз входите с новым паролем.': 'Password changed ✓ Remember it: next time sign in with the new password.',
    'Для смены введите ещё и текущий пароль (из сообщения в WhatsApp).': 'To change it, also enter your current password (from the WhatsApp message).',
    'Текущий пароль неверный.': 'The current password is wrong.', 'Слишком простой пароль.': 'The password is too simple.',
    'Выйти на этом устройстве? Место освободится, войти снова можно логином и паролем.': 'Log out on this device? The slot will be freed; you can sign in again with your login and password.',
    'Курс открыт на другом устройстве': 'The course is open on another device', 'Курс уже открыт на другом устройстве или браузере. Откройте в том же браузере или напишите в поддержку.': 'The course is already open on another device or browser. Open it in the same browser or contact support.',
    'Написать администратору': 'Message the administrator', 'Загружаем платформу': 'Loading the platform', 'ДОБРО ПОЖАЛОВАТЬ': 'WELCOME',
    'Откройте курс в Safari или Chrome': 'Open the course in Safari or Chrome', 'Открыть в Chrome': 'Open in Chrome', 'Скопировать ссылку': 'Copy link',
    'Ссылка скопирована ✓': 'Link copied ✓', 'Ссылка скопирована ✓ Вставьте её в Safari или Chrome': 'Link copied ✓ Paste it into Safari or Chrome', 'Скопируйте ссылку ниже': 'Copy the link below',
    'Аккаунт создан. Модули откроются после оплаты —': 'Account created. The modules will open after payment:', 'напишите нам в WhatsApp': 'message us on WhatsApp',
    'Аккаунт не найден. Обратитесь к администратору.': 'Account not found. Please contact the administrator.',
  };
  var MISS = { 'поставьте галочку «Я прочитал(а) правила»': 'tick “I have read the rules”', 'впишите фамилию и имя (два слова)': 'enter your first and last name (two words)', 'распишитесь в белом поле': 'sign in the white box' };
  var P = [
    [/^Привет, (.+?) 👋$/, 'Hi, $1 👋'],
    [/^Просмотрено уроков: (\d+) из (\d+)$/, 'Lessons watched: $1 of $2'],
    [/^Уроки (\d+)–(\d+)$/, 'Lessons $1–$2'],
    [/^(\d+) из (\d+)$/, '$1 of $2'],
    [/^(\d+) урок(?:а|ов)? · (\d+) мин$/, function (m, n, t) { return n + (n === '1' ? ' lesson · ' : ' lessons · ') + t + ' min'; }],
    [/^(\d+:\d+) · Начните отсюда$/, '$1 · Start here'],
    [/^Модуль (\d+) · Урок (\d+)$/, 'Module $1 · Lesson $2'],
    [/^Модуль (\d+) · Добро пожаловать$/, 'Module $1 · Welcome'],
    [/^Бонус, урок (\d+)$/, 'Bonus, lesson $1'], [/^Модуль (\d+), урок (\d+)$/, 'Module $1, lesson $2'],
    [/^Модуль (\d+)$/, 'Module $1'], [/^Урок (\d+)$/, 'Lesson $1'],
    [/^▶ Продолжить: (.+)$/, function (m, x) { return '▶ Continue: ' + tr(x); }],
    [/^Следующий урок: (.+) →$/, function (m, x) { return 'Next lesson: ' + tr(x) + ' →'; }],
    [/^Последний вход: (.+)$/, function (m, x) { return 'Last sign-in: ' + tr(x); }],
    [/^(\d+) мин назад$/, '$1 min ago'], [/^сегодня в (.+)$/, 'today at $1'], [/^вчера в (.+)$/, 'yesterday at $1'],
    [/^№ (.+)$/, 'No. $1'],
    [/^Выдаётся после прохождения всех уроков тарифа\. Осталось: посмотреть (\d+) урок(?:а|ов)?\.$/, function (m, n) { return 'Issued after you complete all the lessons. Left to watch: ' + n + (n === '1' ? ' lesson.' : ' lessons.'); }],
    [/^✓ Отмечено как выполненное\.(.*)$/, function (m, x) { return '✓ Marked as done.' + (x ? ' ' + tr(x.trim()) : ''); }],
    [/^Это задание — для себя\.(.*)$/, function (m, x) { return 'This task is for your own practice.' + (x ? ' ' + tr(x.trim()) : ''); }],
    [/^Результатом можно поделиться в клубе учеников\.$/, 'You can share the result in the students’ club.'],
    [/^Отзыв не прошёл проверку(.*)\. Можно исправить и отправить снова\.$/, 'The review was not approved$1. You can edit it and send it again.'],
    [/^Не получилось отправить: (.+)$/, 'Could not send: $1'],
    [/^Не удалось сохранить, попробуйте ещё раз\. (.+)$/, 'Could not save, please try again. $1'],
    [/^(\d+) устройствах одновременно$/, '$1 devices at once'],
    [/^(\d+:\d+) · ✓ Просмотрено$/, '$1 · ✓ Watched'],
    [/^(\d+:\d+) · 🔒 (.+)$/, function (m, a, x) { return a + ' · 🔒 ' + tr(x); }],
    [/^Выдаётся после (всех уроков тарифа и принятия всех домашних заданий|прохождения всех уроков тарифа)\. Осталось: (.+)\.$/, function (m, a, x) {
      var head = a.indexOf('домашних') >= 0 ? 'Issued after you complete all the lessons and all your homework is accepted.' : 'Issued after you complete all the lessons.';
      return head + ' Left: ' + x.replace(/посмотреть (\d+) урок(?:а|ов)?/, function (q, n) { return 'watch ' + n + (n === '1' ? ' lesson' : ' lessons'); })
        .replace(/сдать на проверку (\d+) (?:домашнее задание|домашних задания|домашних заданий) и дождаться, когда их примут/, function (q, n) { return 'submit ' + n + (n === '1' ? ' homework' : ' homework assignments') + ' and wait until they are accepted'; }) + '.'; }],
    [/^Выйти на устройстве «(.+)»\? Место освободится для нового устройства\.$/, 'Log out on “$1”? The slot will be freed for a new device.'],
    [/^Не получилось, попробуйте ещё раз\. \((.+)\)$/, 'That did not work, please try again. ($1)'],
    [/^Не удалось отправить, попробуйте ещё раз\. \((.+)\)$/, 'Could not send, please try again. ($1)'],
    [/^📲 Безлимит устройств — (\d+) сом$/, '📲 Unlimited devices: $1 KGS'],
    [/^(\d[\d\s ]*) сом$/, '$1 KGS'],
    [/^\) на проверке\. Опция включится сама после подтверждения оплаты\.$/, ') is being checked. The option turns on by itself once the payment is confirmed.'],
    [/^⏳ Заявка на «Безлимит устройств» \((\d+) сом, код$/, '⏳ Request for “Unlimited devices” ($1 KGS, code'],
    [/^Прошлая заявка отклонена(.*)\. Если оплата была — напишите нам в WhatsApp\.$/, 'The previous request was declined$1. If you have paid, message us on WhatsApp.'],
    [/^Оплачено (.+) сом · (.+?)( · код (.+))?\. Получатель платежа в MBank: (.+)$/, function (m, a, d, c, code, r) { return 'Paid ' + a + ' KGS · ' + d + (code ? ' · code ' + code : '') + '. MBank payment recipient: ' + r; }],
    [/^Чтобы продолжить: (.+)\.$/, function (m, x) { return 'To continue: ' + x.split(', ').map(function (y) { return MISS[y] || y; }).join(', ') + '.'; }]
  ];
  function tr(s) {
    if (!s) return s;
    var lead = s.match(/^\s*/)[0], tail = s.match(/\s*$/)[0], t = s.trim();
    if (!t || !/[А-Яа-яЁё]/.test(t)) return s;
    if (Object.prototype.hasOwnProperty.call(D, t)) return lead + D[t] + tail;
    if (RUT[t]) return lead + RUT[t] + tail;
    for (var i = 0; i < P.length; i++) if (P[i][0].test(t)) return lead + t.replace(P[i][0], P[i][1]) + tail;
    return s;
  }
  var RUT = {};   // русское название урока → английское (заполняется из списка уроков)
  var active = false, obs = null;
  function walk(root) {
    if (!root) return;
    if (root.nodeType === 3) { var v = root.nodeValue, n = tr(v); if (n !== v) root.nodeValue = n; return; }
    if (root.nodeType !== 1 || /^(SCRIPT|STYLE)$/.test(root.tagName)) return;
    if (root.tagName === 'TEXTAREA') { var ph = root.getAttribute('placeholder'); if (ph) { var nph = tr(ph); if (nph !== ph) root.setAttribute('placeholder', nph); } return; }
    if (root.closest && root.closest('#consentText, .ken-skip')) return;
    ['placeholder', 'title', 'aria-label'].forEach(function (a) { var v = root.getAttribute && root.getAttribute(a); if (v) { var n = tr(v); if (n !== v) root.setAttribute(a, n); } });
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, null), x;
    while ((x = w.nextNode())) {
      if (x.nodeType === 3) { if (x.parentElement && (/^(SCRIPT|STYLE|TEXTAREA)$/.test(x.parentElement.tagName) || x.parentElement.closest('#consentText, .ken-skip'))) continue; var v2 = x.nodeValue, n2 = tr(v2); if (n2 !== v2) x.nodeValue = n2; }
      else ['placeholder', 'title', 'aria-label'].forEach(function (a) { var v3 = x.getAttribute(a); if (v3) { var n3 = tr(v3); if (n3 !== v3) x.setAttribute(a, n3); } });
    }
  }
  function lang() { try { return localStorage.getItem('kabLang') === 'en' ? 'en' : 'ru'; } catch (e) { return 'ru'; } }
  function isDdf() { var u = window._currentUser; return !!(u && u.data && u.data.plan === 'ddf'); }
  // 19.12: английский кабинет — DDF и бесплатный урок 1 (тариф free) при выбранном English; платные ученики — как раньше (курс на русском)
  // 19.12 (автор): английский кабинет — для всех тарифов, если выбран English (переключатель RU/EN в шапке, EN-главная, ?lang=en)
  function isEnUi() { var u = window._currentUser; return !!(u && u.data); }
  function on() { return isEnUi() && lang() === 'en'; }
  function start() {
    if (!on() || active) return;
    active = true; document.documentElement.lang = 'en'; document.title = 'ALIEV AI LAB · My course';
    walk(document.body);
    obs = new MutationObserver(function (ms) {
      for (var i = 0; i < ms.length; i++) {
        var m = ms[i];
        if (m.type === 'characterData') { var v = m.target.nodeValue, n = tr(v); if (n !== v) m.target.nodeValue = n; }
        else if (m.type === 'attributes') walk(m.target);
        else for (var j = 0; j < m.addedNodes.length; j++) walk(m.addedNodes[j]);
      }
    });
    obs.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['placeholder', 'title', 'aria-label'] });
  }
  // уроки: английские название, описание, ДЗ и шпаргалка (если заполнены у урока)
  function lessons(list) {
    if (!on() || !Array.isArray(list)) return list;
    list.forEach(function (l) {
      if (!l || l._en) return; l._en = 1;
      var intro = l.intro === true || Number(l.num) === 0, g = (OFFSET[Number(l.module)] || 0) + Number(l.num);
      var en = l.titleEn || (intro ? 'Welcome' : TITLES[g]);
      if (en && l.title) { RUT[String(l.title).trim()] = en; l.title = en; }
      if (l.descriptionEn) l.description = l.descriptionEn;
      if (l.homeworkEn) l.homework = l.homeworkEn;
      if (l.cheatsheetEn) l.cheatsheet = l.cheatsheetEn;
    });
    return list;
  }
  window.KabEN = { on: on, isDdf: isDdf, isEnUi: isEnUi, start: start, lessons: lessons, tr: tr };
})();
