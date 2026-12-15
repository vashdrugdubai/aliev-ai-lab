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
  browser = await chromium.launch(); page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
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
  await step('программа: refreshProgram без ошибок', async () => { await page.evaluate(() => Promise.race([window.refreshProgram(), new Promise((_, r) => setTimeout(() => r(new Error('дольше 40 с')), 40000))])); });
  await step('программа: модули и уроки из базы', async () => {
    const r = await page.evaluate(() => ({ cards: document.querySelectorAll('#modulesGrid > *').length, m1: (window._progLessons || {})[1]?.length || 0, m2: (window._progLessons || {})[2]?.length || 0 }));
    must(r.cards >= 3, 'карточек модулей ' + r.cards); must(r.m1 >= 1, 'уроков в модуле 1: ' + r.m1); must(r.m2 >= 1, 'уроков в модуле 2: ' + r.m2);
  });
  await step('домашки загружаются', async () => { await page.evaluate(() => window.loadMyHomework()); });
  await step('сертификат: блок обновляется без ошибок', async () => { await page.evaluate(() => typeof window.updateCert === 'function' ? window.updateCert(false) : Promise.reject(new Error('нет updateCert'))); });
  await step('урок открывается, плеер на месте', async () => {
    await page.evaluate(() => window.openCourse(1));
    await page.waitForSelector('#lessonVideo iframe[src*="mediadelivery.net"]', { timeout: 30000 });
    const title = await page.textContent('#lessonTitle'); must(title && !/Загрузка/.test(title), 'заголовок урока: ' + title);
  });
  await page.screenshot({ path: 'shots/urok.png' });
  await step('нет ошибок JavaScript', async () => must(!errs.length, errs.slice(0, 3).join(' | ')));
} catch (e) { fails.push('сбой проверки: ' + String(e.message || e).slice(0, 200)); }
finally { if (page) await page.screenshot({ path: 'shots/konec.png' }).catch(() => {}); if (browser) await browser.close(); }
let prev = null; try { prev = await call('/ktest/report', { ok: !fails.length, fails, sha: SHA }); } catch (e) { console.log('отчёт не ушёл:', e.message); }
console.log(fails.length ? `\nУПАЛО: ${fails.length}\n` + fails.join('\n') : '\nВсё прошло');
process.exit(fails.length ? 1 : 0);
