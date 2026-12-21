// Автопроверка кабинета alievai.com/kabinet под тестовым учеником ktest (план «С наставником», все модули).
// Проверяем: вход и дашборд, программа (модули и уроки), refreshProgram, домашки, сертификат, открытие урока (плеер),
// блоки подтверждения оплаты/отзыва не ломают страницу, нет ошибок JS. Итог → сервер (/ktest/report → Telegram при падении).
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
import { call } from './oidc.mjs';
const SITE = process.env.SITE || 'https://alievai.com', SHA = String(process.env.SHA || '').slice(0, 7);
const fails = [], step = async (name, fn) => { try { await fn(); console.log('✓', name); } catch (e) { fails.push(`${name}: ${String(e.message || e).split('\n')[0].slice(0, 200)}`); console.log('✗', name, '—', e.message); } };
const must = (c, m) => { if (!c) throw new Error(m); };
mkdirSync('shots', { recursive: true });
let browser, page; const errs = [];
try {
  const html = await (await fetch(SITE + '/kabinet?nocache=' + Date.now())).text();
  const cv = (html.match(/const CONSENT_V = '([^']+)'/) || [])[1];
  await step('версия правил в кабинете', async () => must(cv, 'не нашёл CONSENT_V'));
  const { token } = await call('/ktest/start', { consentV: cv });
  browser = await chromium.launch(); page = await browser.newPage({ viewport: { width: 1280, height: 900 }, locale: 'ru-RU' });   // 19.12: язык сайта по браузеру — проверяем русский кабинет, English отдельно ниже
  page.on('pageerror', (e) => errs.push(e.message.split('\n')[0]));
  await page.goto(SITE + '/kabinet?nocache=' + Date.now(), { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => !!window._fb, null, { timeout: 30000 });
  await step('вход тестового ученика', async () => {
    await page.evaluate(async (t) => {
      const { getApp } = await import('https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js');
      const { getAuth, signInWithCustomToken } = await import('https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js');
      await signInWithCustomToken(getAuth(getApp()), t);
    }, token);
    await page.waitForFunction(() => document.getElementById('dashboardPage')?.classList.contains('active') && window._currentUser?.data, null, { timeout: 40000 });
  });
  await page.waitForTimeout(5000);
  await step('нет окон поверх кабинета (правила, пароль, лимит устройств)', async () => {
    const vis = await page.evaluate(() => ['consentBtn', 'pwNew', 'olBox'].filter((id) => { const e = document.getElementById(id); return e && e.offsetParent; }));
    must(!vis.length, 'видно: ' + vis.join(', '));
  });
  await step('«Мои устройства»: лимит 2 устройства на всех тарифах, безлимита за 990 нет (21.12)', async () => {
    await page.waitForFunction(() => /из 2$/.test(document.getElementById('devCount')?.textContent || ''), null, { timeout: 15000 });
    const r = await page.evaluate(() => ({ dp: document.getElementById('devPlus')?.textContent || '', sub: document.getElementById('devSub')?.textContent || '' }));
    must(!/990|Безлимит/.test(r.dp), 'в кабинете видно предложение безлимита: ' + r.dp);
    must(/2 устройствах/.test(r.sub), 'нет «2 устройствах»: ' + r.sub);
  });
  await step('программа: refreshProgram без ошибок', async () => { await page.evaluate(() => Promise.race([window.refreshProgram(), new Promise((_, r) => setTimeout(() => r(new Error('дольше 40 с')), 40000))])); });
  await step('программа: модули и уроки из базы', async () => {
    const r = await page.evaluate(() => ({ cards: document.querySelectorAll('#modulesGrid > *').length, m1: (window._progLessons || {})[1]?.length || 0, m2: (window._progLessons || {})[2]?.length || 0 }));
    console.log('бонус-уроки:', JSON.stringify(await page.evaluate(() => ((window._progLessons || {})[3] || []).map((l) => [l.title || l.t || l.name || '', /capcut/i.test(JSON.stringify(l)) ? 'CapCut!' : '']))));   // 21.12: проверка бонус-урока Higgsfield/Muse
    must(r.cards >= 3, 'карточек модулей ' + r.cards); must(r.m1 >= 1, 'уроков в модуле 1: ' + r.m1); must(r.m2 >= 1, 'уроков в модуле 2: ' + r.m2);
  });
  await step('домашки загружаются', async () => { await page.evaluate(() => window.loadMyHomework()); });
  await step('сертификат: блок обновляется без ошибок', async () => { await page.evaluate(() => typeof window.updateCert === 'function' ? window.updateCert(false) : Promise.reject(new Error('нет updateCert'))); });
  await step('баланс студии и «Пополнить баланс» в кабинете (18.12)', async () => {
    await page.waitForFunction(() => { const n = document.getElementById('dashBalN'); return n && n.textContent !== '…'; }, null, { timeout: 20000 });
    const r = await page.evaluate(() => ({ n: document.getElementById('dashBalN').textContent, box: getComputedStyle(document.getElementById('dashBal')).display, btn: !!document.getElementById('dashBalTop') }));
    must(r.box !== 'none' && r.btn && /^\d[\d\s\u00a0]*$/.test(r.n), 'баланс: ' + JSON.stringify(r));
  });
  await step('урок открывается, плеер на месте', async () => {
    await page.evaluate(() => window.openCourse(1));
    await page.waitForSelector('#lessonVideo iframe[src*="mediadelivery.net"]', { timeout: 30000 });
    const title = await page.textContent('#lessonTitle'); must(title && !/Загрузка/.test(title), 'заголовок урока: ' + title);
  });
  // 19.12: переключатель языка (🇷🇺/🇬🇧 над плеером и RU/EN в шапке) переводит весь кабинет — страница перезагружается
  await step('язык кабинета: English (видео, шапка) и обратно', async () => {
    const l = await page.evaluate(() => { const x = window._lessons[window._lessonIdx]; return { mod: window._currentModule, idx: window._lessonIdx, videoId: x.videoId, videoEn: x.videoEn || '' }; });
    const reopen = async () => {
      await page.waitForFunction(() => document.querySelector('#modulesGrid > *'), null, { timeout: 30000 });
      await page.evaluate(({ mod, idx }) => window.goLesson ? window.goLesson(mod, idx) : window.openCourse(mod), l);
      await page.waitForSelector('#lessonVideo iframe[src*="mediadelivery.net"]', { timeout: 30000 }); await page.waitForTimeout(800);
      return page.evaluate(() => ({ src: document.querySelector('#lessonVideo iframe')?.src || '', note: document.getElementById('langNote').textContent, on: document.querySelector('#langBar button.on')?.dataset.l,
        out: document.querySelector('.fu-logout-btn')?.textContent.trim(), hdr: [...document.querySelectorAll('.kab-lang button.on')].map((b) => b.dataset.l).join() }));
    };
    await Promise.all([page.waitForNavigation({ timeout: 30000 }), page.evaluate(() => window.setKabLang('en'))]);
    const en = await reopen();
    must(en.on === 'en' && en.hdr === 'en' && en.out === 'Log out', 'English: кнопки ' + en.on + '/' + en.hdr + ', «' + en.out + '»');
    if (l.videoEn) must(en.src.includes(l.videoEn), 'English: не английское видео');
    else must(en.src.includes(l.videoId) && /captions=en/.test(en.src) && /coming soon/.test(en.note), 'English без EN-видео: нет русского видео/пометки');
    await Promise.all([page.waitForNavigation({ timeout: 30000 }), page.evaluate(() => window.setKabLang('ru'))]);
    const ru = await reopen();
    must(ru.on === 'ru' && ru.hdr === 'ru' && ru.out === 'Выйти', 'Русский: кнопки ' + ru.on + '/' + ru.hdr + ', «' + ru.out + '»');
    must(ru.src.includes(l.videoId) && !/captions=en/.test(ru.src) && !ru.note, 'Русский: не то видео или осталась пометка');
  });
  await page.screenshot({ path: 'shots/urok.png' });
  await step('нет ошибок JavaScript', async () => must(!errs.length, errs.slice(0, 3).join(' | ')));
} catch (e) { fails.push('сбой проверки: ' + String(e.message || e).slice(0, 200)); }
finally { if (page) await page.screenshot({ path: 'shots/konec.png' }).catch(() => {}); if (browser) await browser.close(); }
let prev = null; try { prev = await call('/ktest/report', { ok: !fails.length, fails, sha: SHA }); } catch (e) { console.log('отчёт не ушёл:', e.message); }
console.log(fails.length ? `\nУПАЛО: ${fails.length}\n` + fails.join('\n') : '\nВсё прошло');
process.exit(fails.length ? 1 : 0);
