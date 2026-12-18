// 18.12 живая проверка «Безлимита устройств» на alievai.com/kabinet (по запросу файлом .github/selftest/devplus-check.json).
// ktest переводим в «Базовый» → кнопка 990 сом → окно MBank QR → «Я оплатил» → заявка → подтверждение как из /dubai →
// 3 устройства одновременно (никого не выбивает) → 4-е — окно лимита → «Выйти на этом устройстве» → выключение (остаётся один вход).
// В конце заявки ktest удаляются; следующий шаг (kabinet.mjs) возвращает ktest в «С наставником». Telegram для ktest не шлётся.
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
import { call } from './oidc.mjs';
const SITE = process.env.SITE || 'https://alievai.com';
const fails = [], step = async (name, fn) => { try { await fn(); console.log('✓', name); } catch (e) { fails.push(`${name}: ${String(e.message || e).split('\n')[0].slice(0, 300)}`); console.log('✗', name, '—', e.message); } };
const must = (c, m) => { if (!c) throw new Error(m); };
mkdirSync('shots', { recursive: true });
let browser; const errs = [];
async function device(name, viewport, token) {
  const ctx = await browser.newContext({ viewport, deviceScaleFactor: 1 });
  const page = await ctx.newPage(); page.on('pageerror', (e) => errs.push(name + ': ' + e.message.split('\n')[0])); page.on('dialog', (d) => d.accept());
  await page.goto(SITE + '/kabinet?nocache=' + Date.now(), { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => !!window._fb, null, { timeout: 30000 });
  await page.evaluate(async (t) => {
    const { getApp } = await import('https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js');
    const { getAuth, signInWithCustomToken } = await import('https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js');
    await signInWithCustomToken(getAuth(getApp()), t);
  }, token);
  return page;
}
const onDash = (p) => p.evaluate(() => document.getElementById('dashboardPage')?.classList.contains('active') && !!window._currentUser && (document.getElementById('olBox')?.dataset.kind || 'warn') === 'warn');   // окно «N-е устройство из N» — подсказка, не выход
const waitDash = (p) => p.waitForFunction(() => document.getElementById('dashboardPage')?.classList.contains('active') && window._currentUser?.data, null, { timeout: 40000 });
const box = (p) => p.evaluate(() => document.getElementById('olBox')?.dataset.kind || '');
const txt = (p, id) => p.evaluate((i) => document.getElementById(i)?.textContent || '', id);
try {
  const html = await (await fetch(SITE + '/kabinet?nocache=' + Date.now())).text();
  const cv = (html.match(/const CONSENT_V = '([^']+)'/) || [])[1];
  must(/onelogin\.js\?v=1218p/.test(html), 'на сайте ещё старая версия кабинета');
  await call('/ktest/devplus', { act: 'cleanup' });
  const { token } = await call('/ktest/start', { consentV: cv, plan: 'basic' });
  browser = await chromium.launch();
  const A = await device('A', { width: 1280, height: 900 }, token);
  await step('A (компьютер): вход «Базовый», 1 из 2, кнопка «Безлимит устройств — 990 сом»', async () => {
    await waitDash(A); await A.waitForSelector('#dpBuy', { timeout: 20000 });
    must(/990/.test(await txt(A, 'dpBuy')), 'текст кнопки: ' + await txt(A, 'dpBuy'));
    must(/1 из 2/.test(await txt(A, 'devCount')), 'счётчик: ' + await txt(A, 'devCount'));
  });
  await A.evaluate(() => document.getElementById('devicesSection').scrollIntoView()); await A.screenshot({ path: 'shots/1-bazovyj-knopka.png' });
  await step('окно оплаты: QR MBank, 990 сом, код DV-…', async () => {
    await A.click('#dpBuy'); await A.waitForSelector('#dpModal .dp-code');
    const r = await A.evaluate(() => ({ code: document.querySelector('#dpModal .dp-code').textContent, sum: document.querySelector('#dpModal').textContent, qr: (() => { const i = document.querySelector('#dpModal .dp-qr'); return i ? i.complete && i.naturalWidth : -1; })() }));
    await A.waitForTimeout(1500);
    const qr = await A.evaluate(() => { const i = document.querySelector('#dpModal .dp-qr'); return i ? i.naturalWidth : -1; });
    must(/^DV-/.test(r.code), 'код: ' + r.code); must(/990 сом/.test(r.sum), 'нет суммы'); must(qr > 0, 'QR не загрузился (' + qr + ')');
  });
  await A.screenshot({ path: 'shots/2-okno-oplaty.png' });
  await step('«Я оплатил» → заявка на проверке', async () => {
    await A.click('#dpPaid'); await A.waitForFunction(() => !document.getElementById('dpModal') && /на проверке/.test(document.getElementById('devPlus').textContent), null, { timeout: 20000 });
    const st = await call('/ktest/devplus', { act: 'state' }); must(st.orders.includes('pending'), 'заявки нет: ' + JSON.stringify(st));
  });
  await A.screenshot({ path: 'shots/3-zayavka.png' });
  await step('подтверждение (как в /dubai) → в кабинете «включён», 1 из 3', async () => {
    const c = await call('/ktest/devplus', { act: 'confirm' }); must(c.ok && c.devplus, JSON.stringify(c));
    await A.waitForFunction(() => /Безлимит устройств включён/.test(document.getElementById('devPlus').textContent) && /из 3/.test(document.getElementById('devCount').textContent), null, { timeout: 20000 });
  });
  const B = await device('B', { width: 390, height: 844 }, (await call('/ktest/token')).token);
  await step('B (телефон) входит — A не выбило', async () => { await waitDash(B); await A.waitForTimeout(4000); must(await onDash(A), 'A выбило: ' + await box(A)); });
  const C = await device('C', { width: 820, height: 1180 }, (await call('/ktest/token')).token);
  await step('C (планшет) входит — A и B живы, 3 из 3', async () => {
    await waitDash(C); await A.waitForTimeout(4000);
    must(await onDash(A), 'A выбило: ' + await box(A)); must(await onDash(B), 'B выбило: ' + await box(B));
    must(/3 из 3/.test(await txt(A, 'devCount')), 'счётчик A: ' + await txt(A, 'devCount'));
  });
  await A.evaluate(() => document.getElementById('devicesSection').scrollIntoView()); await A.screenshot({ path: 'shots/4-tri-ustrojstva.png' });
  await B.evaluate(() => document.getElementById('devicesSection').scrollIntoView()); await B.screenshot({ path: 'shots/4b-telefon.png' });
  const D4 = await device('D', { width: 1440, height: 900 }, (await call('/ktest/token')).token);
  await step('4-е устройство — окно «У вас уже 3 устройства», остальные живы', async () => {
    await D4.waitForSelector('#olBox[data-kind="limit"]', { timeout: 30000 });
    must(/3 устройства/.test(await D4.textContent('#olBox')), 'текст окна: ' + (await D4.textContent('#olBox')).slice(0, 80));
    await A.waitForTimeout(3000); must(await onDash(A) && await onDash(B) && await onDash(C), 'кого-то выбило');
  });
  await D4.screenshot({ path: 'shots/5-chetvertoe.png' });
  await step('A: «Выйти» на планшете → C закрыт, A и B живы', async () => {
    const k = await C.evaluate(() => window.OneLogin.deviceKey());
    await A.click(`.dd-out[data-k="${k}"]`);
    await C.waitForFunction(() => !!document.getElementById('olBox'), null, { timeout: 20000 });
    await A.waitForTimeout(3000); must(await onDash(A) && await onDash(B), 'A/B выбило');
    must(/2 из 3/.test(await txt(A, 'devCount')), 'счётчик: ' + await txt(A, 'devCount'));
  });
  await C.screenshot({ path: 'shots/6-planshet-vyshel.png' });
  await step('выключение (как в /dubai): остаётся один вход, 2 места, снова кнопка 990', async () => {
    await call('/ktest/devplus', { act: 'off' }); await A.waitForTimeout(6000);
    const a = await onDash(A), b = await onDash(B); must(a !== b, `живы A=${a} B=${b} (нужен ровно один)`);
    const P = a ? A : B; must(/из 2/.test(await txt(P, 'devCount')), 'счётчик: ' + await txt(P, 'devCount'));
    await P.waitForSelector('#dpBuy', { timeout: 15000 });
  });
  await step('нет ошибок JavaScript', async () => must(!errs.length, errs.slice(0, 3).join(' | ')));
} catch (e) { fails.push('сбой проверки: ' + String(e.message || e).slice(0, 300)); }
finally { if (browser) await browser.close(); try { console.log('уборка заявок:', JSON.stringify(await call('/ktest/devplus', { act: 'cleanup' }))); } catch (e) { console.log('уборка:', e.message); } }
console.log(fails.length ? `\nУПАЛО: ${fails.length}\n` + fails.join('\n') : '\nБезлимит устройств: всё прошло');
process.exit(fails.length ? 1 : 0);
