// Замер скорости переходов под тестовым учеником ktest (18.12, просьба автора: переходы < 1 с).
// Профили: «ПК» (без ограничений) и «Телефон» (экран 390×844, 4G: 150 мс, 9 Мбит/с, процессор ×4 медленнее).
// Запуск: workflow_dispatch с perf=1 или файл .github/selftest/perf-check.json в main. Итог: таблица в логе + shots/perf.json.
import { chromium } from 'playwright';
import { mkdirSync, writeFileSync } from 'node:fs';
import { call } from './oidc.mjs';
const SITE = process.env.SITE || 'https://alievai.com';
mkdirSync('shots', { recursive: true });
const out = {}; const errs = [];
const html = await (await fetch(SITE + '/kabinet?nocache=' + Date.now())).text();
const cv = (html.match(/const CONSENT_V = '([^']+)'/) || [])[1];
const { token } = await call('/ktest/start', { consentV: cv });
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
const page = await ctx.newPage();
page.on('pageerror', (e) => errs.push(e.message.split('\n')[0]));
const cdp = await ctx.newCDPSession(page);
// лента запросов: что грузится и чего ждёт каждый переход (для первого прогона)
const reqs = []; page.on('request', (r) => { r._t0 = Date.now(); }); page.on('requestfinished', (r) => reqs.push({ u: r.url().replace(/\?.*$/, '').slice(0, 120), a: r._t0, b: Date.now() }));
page.on('requestfailed', (r) => reqs.push({ u: 'FAIL ' + r.url().slice(0, 120), a: r._t0, b: Date.now() }));
const tl = {};
await cdp.send('Network.enable');
await page.goto(SITE + '/kabinet', { waitUntil: 'domcontentloaded' });
await page.waitForFunction(() => !!window._fb, null, { timeout: 30000 });
await page.evaluate(async (t) => {
  const { getApp } = await import('https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js');
  const { getAuth, signInWithCustomToken } = await import('https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js');
  await signInWithCustomToken(getAuth(getApp()), t);
}, token);
await page.waitForFunction(() => document.getElementById('dashboardPage')?.classList.contains('active'), null, { timeout: 40000 });
await page.waitForTimeout(3000);

const KAB = () => document.getElementById('dashboardPage')?.classList.contains('active') && document.querySelectorAll('#modulesGrid > *').length >= 3;
const LESSON = () => !!document.querySelector('#lessonVideo iframe') && !/Загрузка/.test(document.getElementById('lessonTitle')?.textContent || '');
const STUDIO = () => location.pathname.startsWith('/studio') && document.getElementById('app') && !document.getElementById('app').classList.contains('hidden') && !document.body.classList.contains('guest');
const BAL = () => location.pathname.startsWith('/studio') && document.getElementById('app') && !document.getElementById('app').classList.contains('hidden') && !document.body.classList.contains('guest') && !document.getElementById('v-balance').classList.contains('hidden') && document.querySelectorAll('#packs > *').length > 0 && !/…/.test(document.getElementById('balBig').textContent);
const PAY = () => { const m = document.getElementById('payModal'); return m && !m.classList.contains('hidden') && (document.getElementById('pmTo').textContent || '—') !== '—'; };
const QR = () => { const i = document.getElementById('pmQrImg'); return (() => { const m = document.getElementById('payModal'); return m && !m.classList.contains('hidden') && (document.getElementById('pmTo').textContent || '—') !== '—'; })() && i && i.complete && i.naturalWidth > 0 && i.style.display !== 'none'; };

async function t(name, act, ready, extra) {
  const t0 = Date.now();
  await act();
  let ok = true; await page.waitForFunction(ready, null, { timeout: 20000, polling: 25 }).catch(() => { ok = false; });
  const ms = Date.now() - t0; let ms2 = null;
  if (!tl[PROF + ' · ' + name]) tl[PROF + ' · ' + name] = reqs.filter((x) => x.a >= t0 - 50 && x.a <= t0 + ms).map((x) => `${x.a - t0}…${x.b - t0} ${x.u}`);
  if (extra) { await page.waitForFunction(extra, null, { timeout: 15000, polling: 25 }).catch(() => {}); ms2 = Date.now() - t0; }
  return { name, ms: ok ? ms : 'нет (>20 с)', ms2 };
}
async function flows() {
  const r = [];
  r.push(await t('Кабинет: открыть (уже вошёл)', () => page.goto(SITE + '/kabinet', { waitUntil: 'commit' }), KAB));
  await page.waitForTimeout(1500);
  r.push(await t('Кабинет → модуль 1 (урок с плеером)', () => page.evaluate(() => window.openCourse(1)), LESSON));
  await page.waitForTimeout(1000);
  r.push(await t('Урок → «Назад» в кабинет', () => page.locator('#coursePage .btn-back').click({ timeout: 3000 }), KAB));
  await page.waitForTimeout(1000);
  r.push(await t('Кабинет → Студия (экран / баланс)', () => page.locator('.dash-studio-card').click({ timeout: 3000 }).catch(() => page.evaluate(() => window.openStudio()).catch(() => {})), STUDIO, () => !/…/.test(document.getElementById('balTop')?.textContent || '…')));
  await page.waitForTimeout(1500);
  r.push(await t('Студия → Баланс', () => page.evaluate(() => window.go ? go('balance') : (location.hash = '#/balance')), BAL));
  await page.waitForTimeout(1000);
  r.push(await t('Баланс → окно оплаты MBank (реквизиты / QR)', () => page.evaluate(() => openPay(0)), PAY, QR));
  await page.evaluate(() => window.closePay && closePay());
  await page.goto(SITE + '/kabinet', { waitUntil: 'domcontentloaded' }); await page.waitForFunction(KAB, null, { timeout: 30000 }).catch(() => {}); await page.waitForTimeout(1500);
  r.push(await t('Кабинет → «Пополнить баланс» (студия, баланс)', () => page.locator('#dashBalTop').click({ timeout: 3000 }).catch(() => page.evaluate(() => { location.href = 'studio/#/balance'; }).catch(() => {})), BAL));
  return r;
}
let PROF = '';
for (const prof of ['ПК', 'Телефон']) {
  PROF = prof;
  if (prof === 'Телефон') {
    await page.setViewportSize({ width: 390, height: 844 });
    await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 9e6 / 8, uploadThroughput: 1.5e6 / 8 });
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  }
  const runs = [];
  for (let i = 0; i < 3; i++) runs.push(await flows());
  out[prof] = runs[0].map((x, k) => ({ name: x.name, ms: runs.map((r) => r[k].ms), qr: runs.map((r) => r[k].ms2).filter(Boolean) }));
}
await page.screenshot({ path: 'shots/perf-konec.png' });
await browser.close();
writeFileSync('shots/perf.json', JSON.stringify({ sha: process.env.SHA, at: new Date().toISOString(), out, errs, tl }, null, 1));
for (const [prof, rows] of Object.entries(out)) {
  console.log(`\n=== ${prof} (3 прогона, мс) ===`);
  for (const x of rows) console.log(`${x.name}: ${x.ms.join(' / ')}${x.qr.length ? '  · дальше (QR / баланс): ' + x.qr.join(' / ') : ''}`);
}
for (const [k, v] of Object.entries(tl)) { console.log(`\n--- ${k}: запросы (мс от клика) ---`); v.slice(0, 40).forEach((x) => console.log('  ' + x)); }
if (errs.length) console.log('\nОшибки JS:', errs.slice(0, 5).join(' | '));
