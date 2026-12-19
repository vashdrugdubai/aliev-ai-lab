// Замер входа в кабинет по шагам под ktest (19.12, просьба автора: вход за 1–2 с).
// Вместо пароля — вход по токену ktest (по времени это тот же запрос в Firebase). Каждый прогон — чистый браузер, как новый вход.
// «Старый порядок» (до 19.12): вход → капча+сервер «человек» → карточка ученика → сервер «один вход» → карточка ещё раз → кабинет — всё по очереди.
// Новый порядок: если на странице есть window._kabLoginFlow — меряем его (шаги пишет сам кабинет в window._loginT).
import { chromium } from 'playwright';
import { mkdirSync, writeFileSync } from 'node:fs';
import { call } from './oidc.mjs';
const SITE = process.env.SITE || 'https://alievai.com';
mkdirSync('shots', { recursive: true });
const html = await (await fetch(SITE + '/kabinet?nocache=' + Date.now())).text();
const cv = (html.match(/const CONSENT_V = '([^']+)'/) || [])[1];
const { token } = await call('/ktest/start', { consentV: cv });
const browser = await chromium.launch();
const out = {};
for (const prof of ['ПК', 'Телефон']) {
  out[prof] = [];
  for (let i = 0; i < 3; i++) {
    const ctx = await browser.newContext({ viewport: prof === 'ПК' ? { width: 1280, height: 900 } : { width: 390, height: 844 } });
    const page = await ctx.newPage(); const errs = []; page.on('pageerror', (e) => errs.push(e.message.split('\n')[0]));
    if (prof === 'Телефон') { const cdp = await ctx.newCDPSession(page); await cdp.send('Network.enable');
      await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 9e6 / 8, uploadThroughput: 1.5e6 / 8 });
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 }); }
    await page.goto(SITE + '/kabinet?nocache=' + Date.now(), { waitUntil: 'load' });
    await page.waitForFunction(() => !!window._fb && document.getElementById('loginPage')?.classList.contains('active'), null, { timeout: 30000 });
    await page.waitForTimeout(3000);   // человек вводит логин и пароль
    const r = await page.evaluate(async (tk) => {
      const { getAuth, signInWithCustomToken } = await import('https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js');
      const { getApp } = await import('https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js');
      const auth = getAuth(getApp()), fb = window._fb, T = {}, t0 = performance.now(); let last = t0;
      const lap = (k) => { const n = performance.now(); T[k] = Math.round(n - last); last = n; };
      const dash = () => new Promise((res) => { const ch = () => document.getElementById('dashboardPage')?.classList.contains('active') && window._currentUser?.data && document.querySelectorAll('#modulesGrid > *').length >= 3 ? res() : setTimeout(ch, 20); ch(); });
      if (window._kabLoginFlow) {
        await Promise.race([window._kabLoginFlow(() => signInWithCustomToken(auth, tk)), new Promise((r) => setTimeout(r, 30000))]);
        await Promise.race([dash(), new Promise((r) => setTimeout(r, 30000))]);
        return { mode: 'новый', total: Math.round(performance.now() - t0), steps: window._loginT || {} };
      }
      window._loginInProgress = true;
      const cred = await signInWithCustomToken(auth, tk); lap('вход Firebase');
      if (window.AALGuard) { await window.AALGuard.human(cred.user, 'login'); lap('капча + сервер «человек»'); }
      const ref = fb.doc(fb.db, 'students', cred.user.uid); await fb.getDoc(ref); lap('карточка ученика');
      await window.OneLogin.login(cred.user); lap('сервер «один вход»');
      await fb.getDoc(ref); lap('карточка ещё раз');
      return { mode: 'старый (без показа кабинета)', total: Math.round(performance.now() - t0), steps: T };
    }, token).catch((e) => ({ err: e.message }));
    r.errs = errs; out[prof].push(r);
    console.log(prof, i + 1, JSON.stringify(r));
    await page.screenshot({ path: `shots/perf-login-${prof === 'ПК' ? 'pk' : 'tel'}-${i + 1}.png` });
    await ctx.close();
  }
}
await browser.close();
writeFileSync('shots/perf-login.json', JSON.stringify({ sha: process.env.SHA, at: new Date().toISOString(), out }, null, 1));
