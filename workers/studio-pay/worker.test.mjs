// Тесты Worker оплаты студии. Google, Firestore и FreedomPay подменены; проверяем деньги и доступ.
// Запуск: node worker.test.mjs
import { generateKeyPairSync, createHash } from 'node:crypto';

// В Cloudflare Workers crypto.subtle умеет MD5, в Node — нет: добавляем для тестов
const origDigest = crypto.subtle.digest.bind(crypto.subtle);
crypto.subtle.digest = async (alg, data) => (alg === 'MD5' ? createHash('md5').update(Buffer.from(data)).digest().buffer : origDigest(alg, data));

const mod = await import(new URL('./worker.js', import.meta.url));
const W = mod.default, fpSign = mod.fpSign;
const { privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
const SA = JSON.stringify({ client_email: 'sa@aliev-ai-lab.iam.gserviceaccount.com', private_key: privateKey.export({ type: 'pkcs8', format: 'pem' }), token_uri: 'https://oauth2.googleapis.com/token' });
const SECRET = 'test-secret-xyz';
const baseEnv = { FIREBASE_SA: SA, FP_MERCHANT_ID: '555', FP_SECRET: SECRET, FP_TEST: '1', FP_CURRENCY: 'KGS', OPEN: '0' };
let env;

const TOKENS = {
  admin: { localId: 'admin1', email: 'vashdrugdubai@gmail.com', emailVerified: true },
  student: { localId: 'stu1', email: 'aigerim@alievacademy.com', emailVerified: false },
};

/* ── поддельный Firestore: документы, updateTime, условия и increment ── */
let store, tick, failCommit, fpCalls, fpReply;
const P = 'projects/aliev-ai-lab/databases/(default)/documents/';
const vOut = (v) => typeof v === 'number' ? { integerValue: String(v) } : typeof v === 'boolean' ? { booleanValue: v } : { stringValue: String(v) };
const vIn = (v) => v.integerValue !== undefined ? Number(v.integerValue) : v.booleanValue ?? v.timestampValue ?? v.stringValue ?? null;
function fsFetch(url, opt) {
  const u = new URL(url);
  const rest = decodeURIComponent(u.pathname).split('/documents')[1] || '';
  if (opt.method === 'POST' && u.pathname.endsWith(':commit')) {
    if (failCommit) return new Response('boom', { status: 500 });
    const writes = JSON.parse(opt.body).writes;
    for (const w of writes) {   // сначала проверяем все условия (атомарность)
      if (w.currentDocument?.updateTime) { const d = store[w.update.name.slice(P.length)]; if (!d || d.updateTime !== w.currentDocument.updateTime) return new Response('precondition', { status: 400 }); }
    }
    for (const w of writes) {
      if (w.update) { const k = w.update.name.slice(P.length); const old = store[k]?.data || {}; const nu = Object.fromEntries(Object.entries(w.update.fields).map(([a, b]) => [a, vIn(b)]));
        store[k] = { data: w.updateMask ? { ...old, ...nu } : nu, updateTime: 't' + (++tick) }; }
      if (w.transform) { const k = w.transform.document.slice(P.length); const d = store[k] || { data: {} };
        for (const ft of w.transform.fieldTransforms) d.data[ft.fieldPath] = (d.data[ft.fieldPath] || 0) + Number(ft.increment.integerValue);
        store[k] = { data: d.data, updateTime: 't' + (++tick) }; }
    }
    return Response.json({ writeResults: [] });
  }
  if (opt.method === 'POST') { const col = rest.replace(/^\//, ''); const id = u.searchParams.get('documentId');
    store[`${col}/${id}`] = { data: Object.fromEntries(Object.entries(JSON.parse(opt.body).fields).map(([a, b]) => [a, vIn(b)])), updateTime: 't' + (++tick) };
    return Response.json({}); }
  const d = store[rest.replace(/^\//, '')];
  if (!d) return new Response('{}', { status: 404 });
  return Response.json({ fields: Object.fromEntries(Object.entries(d.data).map(([a, b]) => [a, vOut(b)])), updateTime: d.updateTime });
}
globalThis.fetch = async (url, opt = {}) => {
  url = String(url);
  if (url.includes('/accounts:lookup?key=')) { const t = JSON.parse(opt.body).idToken; return TOKENS[t] ? Response.json({ users: [TOKENS[t]] }) : Response.json({}, { status: 400 }); }
  if (url === 'https://oauth2.googleapis.com/token') return Response.json({ access_token: 'AT' });
  if (url.startsWith('https://firestore.googleapis.com/')) { if (opt.headers?.Authorization !== 'Bearer AT') return new Response('', { status: 401 }); return fsFetch(url, opt); }
  if (url.startsWith('https://api.freedompay.kg/')) {
    const script = url.split('/').pop(); const p = Object.fromEntries(new URLSearchParams(opt.body));
    fpCalls.push({ script, p, sigOk: p.pg_sig === await fpSign(script, p, SECRET) });
    return new Response(fpReply(script, p), { headers: { 'Content-Type': 'text/xml' } });
  }
  return new Response('?', { status: 500 });
};
const defaultFp = (script, p) => script === 'init_payment.php'
  ? `<?xml version="1.0"?><response><pg_status>ok</pg_status><pg_payment_id>9001</pg_payment_id><pg_redirect_url>https://customer.freedompay.kg/pay?id=9001</pg_redirect_url></response>`
  : `<?xml version="1.0"?><response><pg_status>ok</pg_status></response>`;

const O = 'https://vashdrugdubai.github.io';
const api = (path, body, token = 'admin', origin = O) => new Request('https://pay.example.workers.dev' + path, {
  method: 'POST', headers: { Origin: origin, 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) }, body: JSON.stringify(body || {}),
});
async function callback(fields, secret = SECRET) {
  const p = { pg_salt: 'abc', ...fields }; p.pg_sig = await fpSign('result', p, secret);
  return new Request('https://pay.example.workers.dev/pay/result', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(p).toString() });
}
const xmlStatus = async (res) => ((await res.text()).match(/<pg_status>(.*?)<\/pg_status>/) || [])[1];
const credits = (uid = 'admin1') => store[`studio_users/${uid}`]?.data.credits || 0;
const order = (id) => store[`studio_payments/${id}`]?.data;

let pass = 0, fail = 0;
function ok(name, cond, info = '') { cond ? pass++ : fail++; console.log(cond ? '  ✓' : '  ✗', name, cond ? '' : info); }
function reset() { store = {}; tick = 0; failCommit = false; fpCalls = []; fpReply = defaultFp; env = { ...baseEnv }; }
async function initCard(token = 'admin', pack = 'p1500') { const r = await W.fetch(api('/pay/init', { pack, lang: 'ru' }, token), env); return { r, j: await r.json() }; }

// 1. подпись
{
  const s = await fpSign('init_payment.php', { pg_order_id: '23', pg_merchant_id: '1', pg_amount: '25', pg_description: 'test', pg_salt: 'molbulak' }, 'sk');
  ok('подпись: md5(скрипт;значения по алфавиту ключей;секрет)', s === createHash('md5').update('init_payment.php;25;test;1;23;molbulak;sk').digest('hex'));
}
// 2. конфиг
reset();
{ const j = await (await W.fetch(new Request('https://x/pay/config', { headers: { Origin: O } }), env)).json(); ok('config: карта в тестовом режиме', j.card === 'test' && j.manual === true); }
{ env.FP_SECRET = ''; const j = await (await W.fetch(new Request('https://x/pay/config', { headers: { Origin: O } }), env)).json(); ok('config: без ключей карта выключена', j.card === 'off'); }

// 3. оплата картой: init
reset();
let { r, j } = await initCard();
const id = j.order;
ok('init: админ получает ссылку на оплату', r.status === 200 && j.redirect.startsWith('https://customer.freedompay.kg/'), JSON.stringify(j));
ok('init: запрос в FreedomPay подписан верно, тестовый режим', fpCalls[0]?.sigOk && fpCalls[0].p.pg_testing_mode === '1' && fpCalls[0].p.pg_amount === '1500' && fpCalls[0].p.pg_currency === 'KGS');
ok('init: result_url ведёт на /pay/result', fpCalls[0]?.p.pg_result_url === 'https://pay.example.workers.dev/pay/result');
ok('init: заявка создана, сумма и кредиты с сервера', order(id)?.status === 'new' && order(id).amount === 1500 && order(id).credits === 1575 && order(id).test === true);
({ r } = await initCard('admin', 'p999')); ok('init: несуществующий пакет — 400', r.status === 400);
({ r } = await initCard('student')); ok('init: студия закрыта — ученик не может платить', r.status === 403);
env.OPEN = '1'; ({ r, j } = await initCard('student')); ok('init: тестовый режим картой — только админам, даже когда студия открыта', r.status === 403 && j.error === 'card_unavailable');
env.FP_TEST = '0'; ({ r } = await initCard('student')); ok('init: боевой режим — ученик может платить картой', r.status === 200);
env = { ...baseEnv };
({ r } = await initCard(null)); ok('init: без входа — 401', r.status === 401);
{ const r2 = await W.fetch(api('/pay/init', { pack: 'p500' }, 'admin', 'https://evil.example'), env); ok('init: чужой сайт — 403', r2.status === 403); }
fpReply = () => '<response><pg_status>error</pg_status><pg_error_description>bad merchant</pg_error_description></response>';
({ r, j } = await initCard()); ok('init: ошибка FreedomPay — 502 с причиной', r.status === 502 && j.detail === 'bad merchant');

// 4. результат оплаты
reset();
({ j } = await initCard());
const oid = j.order;
r = await W.fetch(await callback({ pg_order_id: oid, pg_payment_id: '9001', pg_amount: '1500', pg_currency: 'KGS', pg_result: '1', pg_can_reject: '1' }), env);
ok('result: успешная оплата → ok и +1575 кредитов', (await xmlStatus(r)) === 'ok' && credits() === 1575 && order(oid).status === 'paid' && order(oid).pgPaymentId === '9001', JSON.stringify(store));
ok('result: запись в истории', store[`studio_users/admin1/history/${oid}`]?.data.credits === 1575);
r = await W.fetch(await callback({ pg_order_id: oid, pg_payment_id: '9001', pg_amount: '1500', pg_currency: 'KGS', pg_result: '1', pg_can_reject: '1' }), env);
ok('result: повтор того же уведомления не начисляет второй раз', (await xmlStatus(r)) === 'ok' && credits() === 1575);
r = await W.fetch(await callback({ pg_order_id: oid, pg_amount: '1500', pg_result: '1' }, 'wrong-secret'), env);
ok('result: поддельная подпись — error, ничего не начислено', (await xmlStatus(r)) === 'error' && credits() === 1575);
({ j } = await initCard());
r = await W.fetch(await callback({ pg_order_id: j.order, pg_payment_id: '9002', pg_amount: '15', pg_currency: 'KGS', pg_result: '1', pg_can_reject: '1' }), env);
ok('result: сумма не совпала — rejected (деньги вернутся), кредиты не начислены', (await xmlStatus(r)) === 'rejected' && credits() === 1575);
({ j } = await initCard());
r = await W.fetch(await callback({ pg_order_id: j.order, pg_payment_id: '9003', pg_amount: '1500', pg_currency: 'KGS', pg_result: '0', pg_can_reject: '0' }), env);
ok('result: неуспешная оплата — ok, заявка failed, без кредитов', (await xmlStatus(r)) === 'ok' && order(j.order).status === 'failed' && credits() === 1575);
({ j } = await initCard());
failCommit = true;
r = await W.fetch(await callback({ pg_order_id: j.order, pg_payment_id: '9004', pg_amount: '1500', pg_currency: 'KGS', pg_result: '1', pg_can_reject: '1' }), env);
ok('result: начислить не удалось → rejected, FreedomPay вернёт деньги', (await xmlStatus(r)) === 'rejected' && credits() === 1575);
({ j } = await initCard()); failCommit = true;
r = await W.fetch(await callback({ pg_order_id: j.order, pg_payment_id: '9005', pg_amount: '1500', pg_currency: 'KGS', pg_result: '1', pg_can_reject: '0' }), env);
ok('result: начислить не удалось и отменить нельзя → 503, FreedomPay повторит', r.status === 503 && credits() === 1575);
failCommit = false;
r = await W.fetch(await callback({ pg_order_id: j.order, pg_payment_id: '9005', pg_amount: '1500', pg_currency: 'KGS', pg_result: '1', pg_can_reject: '0' }), env);
ok('result: повтор после сбоя — кредиты начислены', (await xmlStatus(r)) === 'ok' && credits() === 3150);
r = await W.fetch(await callback({ pg_order_id: 'stnosuchorder1', pg_amount: '1500', pg_result: '1' }), env);
ok('result: неизвестная заявка — error', (await xmlStatus(r)) === 'error');

// 5. возврат картой (админ)
r = await W.fetch(api('/pay/refund', { order: oid }), env); j = await r.json();
ok('refund: админ возвращает оплату → revoke.php, кредиты списаны', r.status === 200 && fpCalls.at(-1).script === 'revoke.php' && fpCalls.at(-1).p.pg_payment_id === '9001' && fpCalls.at(-1).sigOk && credits() === 1575 && order(oid).status === 'refunded', JSON.stringify(j));
r = await W.fetch(api('/pay/refund', { order: oid }), env); ok('refund: второй раз нельзя', r.status === 409);
r = await W.fetch(api('/pay/refund', { order: oid }, 'student'), env); ok('refund: не админ — 403', r.status === 403);

// 6. MBank «Я оплатил»
reset();
r = await W.fetch(api('/pay/manual', { pack: 'p500' }), env); j = await r.json();
ok('manual: заявка pending с кодом для назначения платежа', r.status === 200 && order(j.order).status === 'pending' && order(j.order).method === 'mbank' && j.code.length === 6 && credits() === 0);
const mid = j.order;
r = await W.fetch(api('/pay/confirm', { order: mid }, 'student'), env); ok('confirm: не админ — 403', r.status === 403 && credits() === 0);
r = await W.fetch(api('/pay/confirm', { order: mid }), env); ok('confirm: админ подтвердил → +500 кредитов', r.status === 200 && credits() === 500 && order(mid).status === 'paid');
r = await W.fetch(api('/pay/confirm', { order: mid }), env); ok('confirm: повторно — 409, без второго начисления', r.status === 409 && credits() === 500);
r = await W.fetch(api('/pay/manual', { pack: 'p500' }), env); j = await r.json();
r = await W.fetch(api('/pay/decline', { order: j.order }), env); ok('decline: заявка отклонена, кредитов нет', r.status === 200 && order(j.order).status === 'declined' && credits() === 500);
r = await W.fetch(await callback({ pg_order_id: mid, pg_payment_id: '1', pg_amount: '500', pg_currency: 'KGS', pg_result: '1', pg_can_reject: '1' }), env);
ok('result: уведомление FreedomPay по MBank-заявке не начисляет', credits() === 500);
r = await W.fetch(api('/pay/confirm', { order: '../x' }), env); ok('confirm: кривой номер заявки — 400', r.status === 400);
{ const r2 = await W.fetch(new Request('https://x/pay/hack', { method: 'POST', headers: { Origin: O } }), env); ok('другой адрес — 404', r2.status === 404); }

// бонус: обычным +10 % на 5 000, ученикам без бонуса (решение 12.12)
reset(); env.OPEN = '1';
{ const j1 = await (await W.fetch(api('/pay/manual', { pack: 'p5000' }, 'admin'), env)).json(); ok('пакет 5 000: обычному клиенту 5 500', j1.credits === 5500, JSON.stringify(j1)); }
store['students/stu1'] = { data: { status: 'active' }, updateTime: 't0' };
{ const j2 = await (await W.fetch(api('/pay/manual', { pack: 'p5000' }, 'student'), env)).json(); ok('пакет 5 000: ученику без бонуса 5 000', j2.credits === 5000, JSON.stringify(j2)); }
{ const j3 = await (await W.fetch(api('/pay/manual', { pack: 'p1500' }, 'student'), env)).json(); ok('пакет 1 500: ученику 1 500', j3.credits === 1500, JSON.stringify(j3)); }

console.log(`\n${pass} ✓, ${fail} ✗`);
process.exit(fail ? 1 : 0);
