// 19.12 итоговая проверка перед запуском: путь нового ученика на iPhone (WebKit, эмуляция iPhone 14), RU и EN.
// Главная → «Смотреть урок 1 бесплатно» (окно регистрации, без отправки) → кабинет под ktest с тарифом free → урок 1 →
// «Продолжить курс» (тарифы) → окно оплаты MBank с QR (без заявки, «Я оплатил» не нажимаем) → студия → баланс → окно пополнения
// с QR (не оплачиваем) → «Назад» → «Выйти». Кредиты не тратятся, заявок нет. Запуск: файл .github/selftest/put-check.json в main.
// Итог — в логе (без личных данных) и скрины shots/put-*.png. После проверки kabinet.mjs возвращает ktest тариф «С наставником».
import { webkit, devices } from 'playwright';
import { mkdirSync } from 'node:fs';
import { call } from './oidc.mjs';
const SITE = process.env.SITE || 'https://alievai.com';
mkdirSync('shots', { recursive: true });
const html = await (await fetch(SITE + '/kabinet?nocache=' + Date.now())).text();
const cv = (html.match(/const CONSENT_V = '([^']+)'/) || [])[1];
const fails = [], notes = [];
const browser = await webkit.launch();
for (const lang of ['ru', 'en']) {
  const ctx = await browser.newContext({ ...devices['iPhone 14'], locale: lang === 'en' ? 'en-US' : 'ru-RU' });
  await ctx.addInitScript((l) => { try { if (!sessionStorage.getItem('_putInit')) { localStorage.setItem('lang', l); localStorage.setItem('kabLang', l); sessionStorage.setItem('_putInit', '1'); } } catch (e) {} }, lang);
  const page = await ctx.newPage();
  const errs = [];
  page.on('pageerror', (e) => errs.push(page.url().replace(SITE, '') + ' ' + e.message.split('\n')[0].slice(0, 160)));
  page.on('dialog', (d) => { notes.push(`${lang} окно-вопрос: ${d.message().slice(0, 80)}`); d.accept().catch(() => {}); });
  page.on('response', (r) => { const u = r.url(); if (r.status() >= 400 && /alievai\.com|workers\.dev|mediadelivery|b-cdn/.test(u) && !/cdn-cgi|favicon/.test(u)) errs.push(`HTTP ${r.status()} ${u.replace(/\?.*/, '').slice(0, 120)}`); });
  let n = 0;
  const shot = async (name) => { await page.screenshot({ path: `shots/put-${lang}-${String(++n).padStart(2, '0')}-${name}.png` }).catch(() => {}); };
  const over = async (name) => { const o = await page.evaluate(() => [document.documentElement.scrollWidth, innerWidth]); if (o[0] > o[1] + 2) notes.push(`${lang} ${name}: страница шире экрана ${o[0]}>${o[1]}`); };
  const step = async (name, fn) => { try { await fn(); console.log('✓', lang, name); } catch (e) { fails.push(`${lang} · ${name}: ${String(e.message || e).split('\n')[0].slice(0, 220)}`); console.log('✗', lang, name, '—', e.message.split('\n')[0]); } await over(name).catch(() => {}); await shot(name.replace(/[^a-zа-я0-9]+/gi, '-').slice(0, 30)); };
  const must = (c, m) => { if (!c) throw new Error(m); };
  const txt = (sel) => page.evaluate((s) => (document.querySelector(s)?.innerText || '').replace(/\s+/g, ' ').trim(), sel);
  const cyr = (s) => /[а-яё]{4,}/i.test(s);

  await step('главная', async () => { await page.goto(SITE + '/' + (lang === 'en' ? '?lang=en' : ''), { waitUntil: 'load', timeout: 45000 }); await page.waitForTimeout(2500); });
  await step('«урок 1 бесплатно» → окно регистрации', async () => {
    await page.locator('[data-free-lesson]:visible').first().click(); await page.waitForSelector('#freeBox', { timeout: 10000 });
    const t = await txt('#freeBox'); must(/WhatsApp/.test(t), 'нет поля WhatsApp'); if (lang === 'en') must(!cyr(t), 'русский текст в EN: ' + t.slice(0, 120));
    await page.evaluate(() => document.getElementById('freeBox')?.remove());
  });
  await step('тарифы на главной', async () => {
    await page.locator('#plans').scrollIntoViewIfNeeded(); await page.waitForTimeout(800);
    const t = await txt('#plans'); if (lang === 'ru') must(/4 999/.test(t) && /17 499/.test(t) && /43 999/.test(t), 'цены: ' + t.slice(0, 200)); else must(/coming soon/i.test(t), 'EN: ' + t.slice(0, 160));
  });
  // вход в кабинет как новый бесплатный ученик
  const { token } = await call('/ktest/start', { consentV: cv, plan: 'free' });
  await step('кабинет: вход бесплатного ученика', async () => {
    await page.goto(SITE + '/kabinet?nocache=' + Date.now(), { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => !!window._fb, null, { timeout: 30000 });
    await page.evaluate(async (t) => {
      const { getApp } = await import('https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js');
      const { getAuth, signInWithCustomToken } = await import('https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js');
      await signInWithCustomToken(getAuth(getApp()), t);
    }, token);
    await page.waitForFunction(() => document.getElementById('dashboardPage')?.classList.contains('active') && window._currentUser?.data, null, { timeout: 40000 });
    await page.waitForTimeout(4000);
    const vis = await page.evaluate(() => ['consentBtn', 'pwNew', 'olBox'].filter((id) => { const e = document.getElementById(id); return e && e.offsetParent; }));
    must(!vis.length, 'поверх кабинета: ' + vis.join(', '));
    must(await page.evaluate(() => window._currentUser.data.plan === 'free'), 'тариф не free');
    if (lang === 'en') { const t = await txt('#dashboardPage'); const ru = (t.match(/[а-яё]{5,}/gi) || []).slice(0, 8); if (ru.length) notes.push('en кабинет, русские слова: ' + ru.join(' ')); }
  });
  await step('урок 1 бесплатно: плеер', async () => {
    const card = page.locator('.pm-free:visible').first();
    if (await card.count()) await card.click(); else await page.evaluate(() => window.openFreeLesson());
    await page.waitForSelector('#lessonVideo iframe[src*="mediadelivery.net"]', { timeout: 30000 });
    const t = await txt('#lessonTitle'); must(t && !/Загрузка|Loading|скоро/i.test(t), 'заголовок: ' + t);
    notes.push(`${lang} урок 1: «${t.slice(0, 60)}», видео: ${(await page.evaluate(() => document.querySelector('#lessonVideo iframe').src.split('/').slice(-1)[0].slice(0, 8)))}…`);
    if (lang === 'en') notes.push('en плашка языка: ' + (await txt('#langNote')).slice(0, 120));
  });
  await step('под уроком: «Что дальше» + «Продолжить курс»', async () => {
    await page.waitForSelector('#freeNext .fn-go', { timeout: 10000 }); await page.locator('#freeNext').scrollIntoViewIfNeeded();
    const t = await txt('#freeNext'); if (lang === 'en') must(!cyr(t), 'русский в EN: ' + t.slice(0, 100));
  });
  await step('«Продолжить курс» → тарифы', async () => {
    await page.locator('#freeNext .fn-go').click(); await page.waitForSelector('#tarBox', { timeout: 8000 }); await page.waitForTimeout(2500);
    const t = await txt('#tarBox');
    if (lang === 'ru') must(await page.locator('#tarBox [data-buy]').count() >= 2, 'кнопок «Купить» мало: ' + t.slice(0, 160));
    else must(!cyr(t) && /coming soon/i.test(t), 'EN тарифы: ' + t.slice(0, 160));
  });
  if (lang === 'ru') {
    await step('тариф → форма оплаты (имя подставлено)', async () => {
      await page.locator('#tarBox [data-buy]').first().click(); await page.waitForSelector('#buyBox #bName', { timeout: 15000 });
      must((await page.inputValue('#buyBox #bName')).length > 1, 'имя не подставилось');
    });
    await step('окно оплаты MBank: QR и сумма (без заявки)', async () => {
      await page.evaluate(() => { document.getElementById('buyBox')?.remove(); localStorage.setItem('aal_order', JSON.stringify({ order: 'x', key: 'x', code: 'AAL-PROBA', amount: 4999, plan: 'basic', name: 'Проба', status: 'new' })); window.AALBuy.start('basic'); });
      await page.waitForSelector('#buyBox #bQr', { timeout: 15000 });
      await page.waitForFunction(() => { const i = document.getElementById('bQr'); return i && i.complete && i.naturalWidth > 0; }, null, { timeout: 15000 });
      const t = await txt('#buyBox'); must(/4 999/.test(t) && /AAL-PROBA/.test(t), 'сумма/код: ' + t.slice(0, 160));
      await page.evaluate(() => { localStorage.removeItem('aal_order'); document.getElementById('buyBox')?.remove(); });
    });
  } else await page.evaluate(() => document.getElementById('tarBox')?.remove());
  await step('урок → «Назад» в кабинет', async () => {
    await page.evaluate(() => document.getElementById('tarBox')?.remove());
    await page.locator('#coursePage .btn-back').first().click({ timeout: 5000 });
    await page.waitForFunction(() => document.getElementById('dashboardPage')?.classList.contains('active'), null, { timeout: 10000 });
  });
  await step('кабинет → «Пополнить баланс» → студия, баланс', async () => {
    await page.waitForFunction(() => { const n = document.getElementById('dashBalN'); return n && n.textContent !== '…'; }, null, { timeout: 20000 });
    await page.locator('#dashBalTop').click({ timeout: 5000 });
    await page.waitForFunction(() => location.pathname.startsWith('/studio') && !document.getElementById('v-balance')?.classList.contains('hidden') && document.querySelectorAll('#packs > *').length > 0 && !/…/.test(document.getElementById('balBig')?.textContent || '…'), null, { timeout: 30000 });
    must(await page.evaluate(() => !document.body.classList.contains('guest')), 'студия считает гостем');
    const t = await txt('#v-balance'); if (lang === 'en') { const ru = (t.match(/[а-яё]{4,}/gi) || []).slice(0, 6); if (ru.length) notes.push('en баланс, русские слова: ' + ru.join(' ')); }
  });
  await step('пополнение → окно MBank с QR (без оплаты)', async () => {
    await page.evaluate(() => openPay(0));
    await page.waitForFunction(() => { const m = document.getElementById('payModal'); return m && !m.classList.contains('hidden') && (document.getElementById('pmTo').textContent || '—') !== '—'; }, null, { timeout: 15000 });
    await page.waitForFunction(() => { const i = document.getElementById('pmQrImg'); return i && i.complete && i.naturalWidth > 0; }, null, { timeout: 15000 }).catch(() => notes.push(lang + ' QR пополнения не показался (возможно, режим «по реквизитам»)'));
    if (lang === 'en') { const t = await txt('#payModal'); const ru = (t.match(/[а-яё]{4,}/gi) || []).slice(0, 6); if (ru.length) notes.push('en окно пополнения, русские слова: ' + ru.join(' ')); }
    await page.evaluate(() => closePay());
  });
  await step('баланс → «Назад» (пришли из кабинета → кабинет)', async () => {
    await page.locator('#v-balance .vback:visible').first().click({ timeout: 5000 });
    await page.waitForFunction(() => location.pathname.startsWith('/kabinet') || location.hash !== '#/balance', null, { timeout: 15000 });
    notes.push(`${lang} после «Назад»: ${await page.evaluate(() => location.pathname + location.hash)}`);
  });
  await step('студия: открыть и «Выйти»', async () => {
    await page.goto(SITE + '/studio/#/profile', { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => !document.getElementById('app')?.classList.contains('hidden') && !document.body.classList.contains('guest'), null, { timeout: 30000 });
    await page.waitForTimeout(1500);
    await page.evaluate(() => { setTimeout(() => doLogout(), 0); }).catch(() => {});   // «Выйти» перезагружает страницу
    await page.waitForTimeout(1500);
    await page.waitForLoadState('domcontentloaded'); await page.waitForTimeout(4000);
    const left = await page.evaluate(() => Object.keys(localStorage).filter((k) => /^firebase:|^st_bal|^_asid|^aal_order/.test(k)));
    must(!left.length, 'после «Выйти» остались ключи: ' + left.join(', '));
    must(await page.evaluate(() => document.body.classList.contains('guest') || !window._fb?.auth?.currentUser), 'после «Выйти» всё ещё вошли');
  });
  await step('кабинет после «Выйти» — окно входа', async () => {
    await page.goto(SITE + '/kabinet', { waitUntil: 'domcontentloaded' }); await page.waitForTimeout(5000);
    must(await page.evaluate(() => document.getElementById('loginPage')?.classList.contains('active') && !document.getElementById('dashboardPage')?.classList.contains('active')), 'кабинет открыт без входа');
  });
  if (errs.length) notes.push(`${lang} ошибки: ` + [...new Set(errs)].slice(0, 10).join(' | '));
  await ctx.close();
}
await browser.close();
console.log('\n── Заметки ──\n' + notes.join('\n'));
console.log('\n── Итог: ' + (fails.length ? 'ПРОБЛЕМЫ ' + fails.length + '\n' + fails.join('\n') : 'всё прошло'));
process.exit(0);
