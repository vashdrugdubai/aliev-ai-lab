// 19.12 превью «общий космический фон» ДО выкладки: страницы сайта берутся с ветки BRANCH (raw.githubusercontent), остальное — с alievai.com.
// Скрины Mac (1440×900, Chromium) и iPhone 14 (WebKit) под ktest: главная, кабинет, урок, студия, баланс, окно оплаты MBank.
// Запуск: файл .github/selftest/kosmos-check.json {"branch":"..."} в main. Без заявок и списаний (окно оплаты только открываем).
import { chromium, webkit, devices } from 'playwright';
import { mkdirSync, readFileSync, readdirSync } from 'node:fs';
import { call } from './oidc.mjs';
const SITE = 'https://alievai.com';
const BRANCH = JSON.parse(readFileSync('kosmos-check.json', 'utf8')).branch;
const RAW = `https://raw.githubusercontent.com/vashdrugdubai/aliev-ai-lab/${BRANCH}/`;
const MAP = { '/': 'index.html', '/kabinet': 'kabinet.html', '/kabinet.html': 'kabinet.html', '/student.html': 'kabinet.html', '/studio/': 'studio/index.html', '/studio/index.html': 'studio/index.html', '/ddf': 'ddf.html', '/kosmos.css': 'kosmos.css' };
const TYPE = { html: 'text/html; charset=utf-8', css: 'text/css', webp: 'image/webp' };
mkdirSync('shots', { recursive: true });
const html = await (await fetch(SITE + '/kabinet?nocache=' + Date.now())).text();
const cv = (html.match(/const CONSENT_V = '([^']+)'/) || [])[1];
async function route(ctx) {
  await ctx.route(/^https:\/\/(www\.)?alievai\.com\//, async (r) => {
    const u = new URL(r.request().url()); const f = MAP[u.pathname] || (u.pathname.startsWith('/bg/') ? u.pathname.slice(1) : null);
    if (!f || r.request().method() !== 'GET') return r.continue();
    const res = await fetch(RAW + f + '?t=' + Date.now()); if (!res.ok) return r.continue();
    await r.fulfill({ status: 200, contentType: TYPE[f.split('.').pop()] || 'application/octet-stream', body: Buffer.from(await res.arrayBuffer()) });
  });
}
const fails = [];
for (const [name, bt, opt] of [['mac', chromium, { viewport: { width: 1440, height: 900 } }], ['iphone', webkit, { ...devices['iPhone 14'] }]]) {
  const browser = await bt.launch();
  const ctx = await browser.newContext({ ...opt, locale: 'ru-RU' });
  await ctx.addInitScript(() => { try { localStorage.setItem('lang', 'ru'); localStorage.setItem('kabLang', 'ru'); } catch (e) {} });
  await route(ctx);
  const page = await ctx.newPage();
  page.on('pageerror', (e) => fails.push(name + ' JS: ' + e.message.split('\n')[0].slice(0, 160)));
  const shot = async (n) => { await page.waitForTimeout(1500); await page.screenshot({ path: `shots/kosmos-${name}-${n}.jpg`, type: 'jpeg', quality: 70 }).catch(() => {}); };
  const step = async (n, fn) => { try { await fn(); } catch (e) { fails.push(`${name} ${n}: ${String(e.message).split('\n')[0].slice(0, 200)}`); } await shot(n); };
  await step('1-glavnaya', async () => { await page.goto(SITE + '/?lang=ru', { waitUntil: 'load', timeout: 45000 }); await page.waitForTimeout(2000); await page.evaluate(() => document.getElementById('program')?.scrollIntoView()); });
  await step('2-glavnaya-tarify', async () => { await page.evaluate(() => document.getElementById('plans')?.scrollIntoView()); });
  const { token } = await call('/ktest/start', { consentV: cv });
  await step('3-kabinet', async () => {
    await page.goto(SITE + '/kabinet?nocache=' + Date.now(), { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => !!window._fb, null, { timeout: 30000 });
    await page.evaluate(async (t) => {
      const { getApp } = await import('https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js');
      const { getAuth, signInWithCustomToken } = await import('https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js');
      await signInWithCustomToken(getAuth(getApp()), t);
    }, token);
    await page.waitForFunction(() => document.getElementById('dashboardPage')?.classList.contains('active') && document.querySelectorAll('#modulesGrid > *').length >= 3, null, { timeout: 40000 });
  });
  await step('4-urok', async () => { await page.evaluate(() => window.openCourse(1)); await page.waitForFunction(() => !!document.querySelector('#lessonVideo iframe'), null, { timeout: 20000 }); await page.waitForTimeout(2500); });
  await step('5-studiya', async () => { await page.goto(SITE + '/studio/', { waitUntil: 'load', timeout: 45000 }); await page.waitForTimeout(3000); });
  await step('6-studiya-shablony', async () => { await page.evaluate(() => window.go && go('library')); });
  await step('7-balans', async () => { await page.evaluate(() => window.go ? go('balance') : (location.hash = '#/balance')); await page.waitForFunction(() => document.querySelectorAll('#packs > *').length > 0, null, { timeout: 20000 }); });
  await step('8-oplata-mbank', async () => { await page.evaluate(() => openPay(0)); await page.waitForFunction(() => { const m = document.getElementById('payModal'); return m && !m.classList.contains('hidden'); }, null, { timeout: 15000 }); await page.waitForTimeout(2000); });
  await page.evaluate(() => window.closePay && closePay()).catch(() => {});
  await browser.close();
}
// скрины в лог (base64) — артефакты из облака недоступны
for (const f of readdirSync('shots').filter((x) => x.startsWith('kosmos-'))) { const b = readFileSync('shots/' + f).toString('base64'); for (let i = 0; i < b.length; i += 8000) console.log(`KSHOT ${f} ${i} ${b.slice(i, i + 8000)}`); }
console.log(fails.length ? 'Замечания:\n' + fails.join('\n') : 'Скрины без ошибок');
