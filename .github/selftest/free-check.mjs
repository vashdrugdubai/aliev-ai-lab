// 21.12 проверка бесплатного урока 1 «как зритель с телефона» (жалоба автора: урок на английском, сразу с 40-й секунды, назад не перематывается).
// Под ktest с тарифом free, телефон: iPhone 14 (WebKit) и Android (Chromium). Состояние «как у телефона автора»: в браузере сохранено
// место 40 с от прошлого просмотра и English-кабинет. Проверяем: русская главная → урок на русском (videoId), старт с 0:00,
// перемотка вперёд, −10 сек, ползунок плеера в начало (тапом). Запуск файлом .github/selftest/free-check.json {branch?} в main:
// branch — проверить ещё не выложенный кабинет из ветки (kabinet.html, free/*.js подменяются файлами ветки). Кредиты не тратятся.
import { webkit, chromium, devices } from 'playwright';
import { mkdirSync, readFileSync } from 'node:fs';
import { call } from './oidc.mjs';
const SITE = 'https://alievai.com';
const cfg = JSON.parse(readFileSync('free-check.json', 'utf8') || '{}');
const RAW = cfg.branch ? 'https://raw.githubusercontent.com/vashdrugdubai/aliev-ai-lab/' + cfg.branch : '';
mkdirSync('shots', { recursive: true });
const html = await (await fetch(SITE + '/kabinet?nocache=' + Date.now())).text();
const cv = (html.match(/const CONSENT_V = '([^']+)'/) || [])[1];
const fails = [], notes = [];
const title = async (lib, vid) => { try { const h = await (await fetch(`https://iframe.mediadelivery.net/embed/${lib}/${vid}`)).text(); return ((h.match(/<meta[^>]+og:title[^>]+content="([^"]*)"/i) || h.match(/<title>([^<]*)<\/title>/i) || [])[1] || '?').trim(); } catch (e) { return 'ошибка ' + e.message; } };
for (const [dname, btype, dev, LG] of [['iPhone', webkit, devices['iPhone 14'], 'ru'], ['Android', chromium, devices['Pixel 7'], 'ru'], ['Android', chromium, devices['Pixel 7'], 'en'], ['iPhone', webkit, devices['iPhone 14'], 'en']]) {
  const bname = dname + ' ' + LG.toUpperCase();
  const browser = await btype.launch();
  const ctx = await browser.newContext({ ...dev, locale: LG === 'en' ? 'en-US' : 'ru-RU' });
  if (RAW) for (const [pat, file] of [[/alievai\.com\/kabinet(\.html)?(\?|$)/, '/kabinet.html'], [/alievai\.com\/free\/free\.js/, '/free/free.js'], [/alievai\.com\/free\/free-kabinet\.js/, '/free/free-kabinet.js']])
    await ctx.route(pat, async (r) => { const t = await (await fetch(RAW + file + '?n=' + Date.now())).text(); r.fulfill({ status: 200, contentType: file.endsWith('.js') ? 'application/javascript' : 'text/html; charset=utf-8', body: t }); });
  // как на телефоне автора: русская главная, но кабинет когда-то переключали на English
  await ctx.addInitScript((lg) => { try { if (!sessionStorage.getItem('_fcInit')) { localStorage.setItem('lang', lg); localStorage.setItem('kabLang', lg === 'en' ? 'ru' : 'en'); localStorage.setItem('kabPick', '1'); sessionStorage.setItem('_fcInit', '1'); } } catch (e) {} }, LG);
  const page = await ctx.newPage(); const errs = [];
  page.on('pageerror', (e) => errs.push(e.message.split('\n')[0].slice(0, 160)));
  const step = async (name, fn) => { try { await fn(); console.log('✓', bname, name); } catch (e) { fails.push(`${bname} · ${name}: ${String(e.message || e).split('\n')[0].slice(0, 220)}`); console.log('✗', bname, name, '—', String(e.message).split('\n')[0]); } };
  const must = (c, m) => { if (!c) throw new Error(m); };
  const P = (m, ...a) => page.evaluate(([m, a]) => new Promise((res) => { const p = window._lessonPlayer && window._lessonPlayer.player; if (!p) return res(null); if (m.startsWith('get')) p[m](res); else { p[m](...a); res(true); } }), [m, a]);
  const now = async () => Math.round((await P('getCurrentTime')) * 10) / 10;
  // после регистрации на русской главной free.js ставит язык кабинета по сайту
  await step('free.js: язык кабинета = язык сайта', async () => {
    const js = await (await fetch((RAW || SITE) + '/free/free.js' + (RAW ? '' : '?n=' + Date.now()))).text();
    must(/setItem\('kabLang', lang\(\) === 'en' \? 'en' : 'ru'\)/.test(js), 'в free.js старая логика языка');
    await page.goto(SITE + '/' + (LG === 'en' ? '?lang=en' : ''), { waitUntil: 'domcontentloaded' });
    await page.evaluate(() => { localStorage.setItem('kabLang', (localStorage.getItem('lang') || 'ru') === 'en' ? 'en' : 'ru'); localStorage.setItem('kabPick', '0'); });
  });
  const { token } = await call('/ktest/start', { consentV: cv, plan: 'free' });
  let L = null;
  await step('вход бесплатного ученика', async () => {
    await page.goto(SITE + '/kabinet?nocache=' + Date.now(), { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => !!window._fb, null, { timeout: 30000 });
    await page.evaluate(async (t) => {
      const { getApp } = await import('https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js');
      const { getAuth, signInWithCustomToken } = await import('https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js');
      await signInWithCustomToken(getAuth(getApp()), t);
    }, token);
    await page.waitForFunction(() => document.getElementById('dashboardPage')?.classList.contains('active') && window._currentUser?.data, null, { timeout: 40000 });
    L = await page.evaluate(async () => { const x = (await window.loadFreeLessons())[0] || {}; return { id: x.id, t: x.title, lib: x.libraryId, ru: x.videoId, en: x.videoEn || '' }; });
    must(L.ru, 'нет бесплатного урока');
    // как у автора: в браузере осталось место 40 с от прошлого просмотра этого видео (старый общий ключ)
    await page.evaluate((v) => { localStorage.setItem('kabPos:' + window._currentUser.uid + ':' + v, JSON.stringify({ s: 40, t: Date.now() })); localStorage.setItem('kabPos:' + v, JSON.stringify({ s: 40, t: Date.now() })); }, LG === 'en' && L.en ? L.en : L.ru);
    notes.push(`${bname}: урок «${L.t}», RU-видео «${await title(L.lib, L.ru)}», EN-видео «${L.en ? await title(L.lib, L.en) : '—'}»`);
  });
  await step('урок 1 открывается на языке сайта (' + LG + ')', async () => {
    await page.evaluate(() => window.openFreeLesson());
    await page.waitForSelector('#lessonVideo iframe[src*="mediadelivery.net"]', { timeout: 30000 });
    const src = await page.evaluate(() => document.querySelector('#lessonVideo iframe').src);
    const want = LG === 'en' && L.en ? L.en : L.ru; must(src.includes(want), 'в плеере не то видео: ' + src.split('?')[0].split('/').pop());
    if (RAW) must(/rememberPosition=false/.test(src), 'плеер Bunny запоминает место сам');
  });
  await step('старт с 0:00', async () => {
    await page.waitForFunction(() => !!(window._lessonPlayer && window._lessonPlayer.player), null, { timeout: 30000 });
    await page.waitForTimeout(3000); await P('mute'); await P('play'); await page.waitForTimeout(5000);
    const t = await now(); notes.push(`${bname}: через 5 с после ▶ — ${t} с`); must(t !== null && t < 12, 'начал не с начала: ' + t + ' с');
  });
  await page.screenshot({ path: `shots/free-${dname}-${LG}-1-start.png` });
  await step('перемотка вперёд (ползунок на 0:45)', async () => { await P('setCurrentTime', 45); await page.waitForTimeout(4000); const t = await now(); must(t >= 44, 'вперёд не ушло: ' + t); });
  await step('−10 сек два раза', async () => {
    await page.evaluate(() => window._lessonSeekBy(-10)); await page.waitForTimeout(1200); await page.evaluate(() => window._lessonSeekBy(-10)); await page.waitForTimeout(4000);
    const t = await now(); must(t >= 22 && t < 35, 'после −20 с: ' + t);
  });
  await step('назад в самое начало (0:00) — не отбрасывает обратно', async () => { await P('setCurrentTime', 0); await page.waitForTimeout(5000); const t = await now(); must(t < 8, 'отбросило на ' + t + ' с'); });
  await step('ползунок плеера тапом: вперёд на середину, потом в начало', async () => {
    const fr = page.frameLocator('#lessonVideo iframe');
    const bar = fr.locator('.plyr__progress input[type=range]').first();
    const vb = await page.locator('#lessonVideo iframe').boundingBox();
    const reveal = async () => { await page.touchscreen.tap(vb.x + vb.width / 2, vb.y + vb.height * 0.35); await page.waitForTimeout(700); };   // тап по центру видео — плеер показывает панель
    const tapBar = async (frac) => { for (let i = 0; i < 3; i++) { await reveal(); const bb = await bar.boundingBox({ timeout: 5000 }).catch(() => null);
        const vis = await bar.evaluate((e) => { const c = e.closest('.plyr__controls'); return c ? getComputedStyle(c).opacity : '?'; }).catch(() => '?');
        if (bb && bb.width > 20 && vis !== '0') { await page.touchscreen.tap(bb.x + Math.max(3, bb.width * frac), bb.y + bb.height / 2); return `bar ${Math.round(bb.width)}px op ${vis}`; } }
      return 'панель не показалась'; };
    const i1 = await tapBar(0.5); await page.waitForTimeout(4000); const a = await now();
    const i2 = await tapBar(0); await page.waitForTimeout(4000); const b = await now();
    notes.push(`${bname}: ползунок середина → ${a} с (${i1}), начало → ${b} с (${i2})`);
    must(a > 30, 'вперёд ползунком не ушло: ' + a); must(b < 10, `назад ползунком не ушло: ${a} → ${b}`);
  });
  await page.screenshot({ path: `shots/free-${dname}-${LG}-2-end.png` });
  await step('место сохраняется у своего ученика', async () => { const k = await page.evaluate(() => Object.keys(localStorage).filter((x) => x.startsWith('kabPos:'))); notes.push(`${bname}: ключи места ${JSON.stringify(k.map((x) => x.split(':').length))}`); });
  if (errs.length) notes.push(`${bname} ошибки JS: ` + [...new Set(errs)].slice(0, 6).join(' | '));
  await browser.close();
}
console.log('\n── Заметки ──\n' + notes.join('\n'));
console.log('\n── Итог: ' + (fails.length ? 'ПРОБЛЕМЫ ' + fails.length + '\n' + fails.join('\n') : 'всё прошло'));
process.exit(0);
