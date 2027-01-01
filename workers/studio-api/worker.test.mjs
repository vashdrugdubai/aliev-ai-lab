// Тесты Worker студии (aliev-studio). Google, Firestore, BytePlus, ElevenLabs, Claude и R2 подменены.
// Проверяем деньги: списание, возврат, бесплатно для админа, ×1.3 для учеников, проверка Haiku до списания, баланс BytePlus.
// Запуск: node worker.test.mjs
import { generateKeyPairSync } from 'node:crypto';
const mod = await import(new URL('./worker.js', import.meta.url));
const W = mod.default;
const { privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
const SA = JSON.stringify({ client_email: 'sa@x.iam.gserviceaccount.com', private_key: privateKey.export({ type: 'pkcs8', format: 'pem' }), token_uri: 'https://oauth2.googleapis.com/token' });

const TOKENS = {
  admin: { localId: 'admin1', email: 'aybek.alliev@gmail.com', emailVerified: true },
  user: { localId: 'u1', email: 'client@example.com', emailVerified: true },
  stu: { localId: 's1', email: 'aigerim@alievacademy.com', emailVerified: false },
  fresh: { localId: 'n1', email: 'new@example.com', emailVerified: false, createdAt: String(Date.now()) },
  freeu: { localId: 'f1', email: 'dana@gmail.com', emailVerified: false },
  ddfu: { localId: 'd1', email: 'omar@ddf.ae', emailVerified: true },
};

/* ── поддельный Firestore ── */
const okOai = () => Response.json({ data: [{ b64_json: Buffer.from('JPEG').toString('base64') }], usage: { input_tokens: 40, input_tokens_details: { image_tokens: 0, text_tokens: 40 }, output_tokens: 1078 } }); let oaiReply = okOai;
let provReply, store, tick, calls, arkReply, arkTask, claudeReply, r2, tg, tgUpdates;
const P = 'projects/aliev-ai-lab/databases/(default)/documents/';
const vOut = (v) => v === null || v === undefined ? { nullValue: null } : Array.isArray(v) ? { arrayValue: { values: v.map((x) => vOut(x)) } } : typeof v === 'number' ? (Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v })
  : typeof v === 'boolean' ? { booleanValue: v } : typeof v === 'object' && !Array.isArray(v) ? { mapValue: { fields: Object.fromEntries(Object.entries(v).map(([a, b]) => [a, vOut(b)])) } } : { stringValue: String(v) };
const vIn = (v) => v.integerValue !== undefined ? Number(v.integerValue) : v.doubleValue ?? v.booleanValue ?? v.timestampValue ?? v.stringValue
  ?? (v.arrayValue ? (v.arrayValue.values || []).map((x) => vIn(x)) : null) ?? (v.mapValue ? Object.fromEntries(Object.entries(v.mapValue.fields || {}).map(([a, b]) => [a, vIn(b)])) : null);
const docOut = (k, d) => ({ name: P + k, fields: Object.fromEntries(Object.entries(d.data).map(([a, b]) => [a, vOut(b)])), updateTime: d.updateTime });
function fsFetch(url, opt) {
  const u = new URL(url); const rest = decodeURIComponent(u.pathname).split('/documents')[1] || '';
  if (opt.method === 'POST' && u.pathname.endsWith(':commit')) {
    const writes = JSON.parse(opt.body).writes;
    for (const w of writes) {
      if (w.currentDocument?.updateTime) { const d = store[w.update.name.slice(P.length)]; if (!d || d.updateTime !== w.currentDocument.updateTime) return new Response('precondition', { status: 400 }); }
      if (w.currentDocument?.exists === false && store[w.update.name.slice(P.length)]) return new Response('exists', { status: 409 });
    }
    for (const w of writes) {
      if (w.update) { const k = w.update.name.slice(P.length); const old = store[k]?.data || {}; const nu = Object.fromEntries(Object.entries(w.update.fields).map(([a, b]) => [a, vIn(b)]));
        store[k] = { data: w.updateMask ? { ...old, ...nu } : nu, updateTime: 't' + (++tick) }; }
      if (w.transform) { const k = w.transform.document.slice(P.length); const d = store[k] || { data: {} };
        for (const ft of w.transform.fieldTransforms) d.data[ft.fieldPath] = (d.data[ft.fieldPath] || 0) + Number(ft.increment.integerValue);
        store[k] = { data: d.data, updateTime: 't' + (++tick) }; }
      if (w.delete) delete store[w.delete.slice(P.length)];
    }
    return Response.json({ writeResults: [] });
  }
  if (opt.method === 'POST' && u.pathname.endsWith(':runQuery')) {   // группа коллекций: порядок по имени, startAt, limit
    const q = JSON.parse(opt.body).structuredQuery, c = q.from[0].collectionId; (calls.rq ||= []).push(q);
    let ks = Object.keys(store).filter((k) => { const a = k.split('/'); return a.at(-2) === c; }).sort();
    const from = q.startAt?.values?.[0]?.referenceValue; if (from) ks = ks.filter((k) => P + k > from);
    return Response.json([...ks.slice(0, q.limit).map((k) => ({ document: docOut(k, store[k]) })), { readTime: 'x' }]);
  }
  const key = rest.replace(/^\//, '');
  if (store[key]) return Response.json(docOut(key, store[key]));
  const kids = Object.keys(store).filter((k) => k.startsWith(key + '/') && !k.slice(key.length + 1).includes('/'));
  if (kids.length) return Response.json({ documents: kids.map((k) => docOut(k, store[k])) });
  return new Response('{}', { status: 404 });
}
let probeFiles = {};
const FX_OK = () => Response.json({ date: '2026-12-21', kgs: { kzt: 5.32410703, uzs: 139.5724985, rub: 0.95431579, tjs: 0.10614366, usd: 0.0114 } }); let fxReply = FX_OK;
const r2Bytes = async (k) => { const x = r2.m.get(k); return x ? new Uint8Array(x.v) : null; };
globalThis.fetch = async (url, opt = {}) => {
  url = String(url);
  if (url.startsWith('https://raw.githubusercontent.com/vashdrugdubai/aliev-ai-lab/')) { const f = probeFiles[url.split('/').pop()]; return f instanceof Uint8Array ? new Response(f) : f ? Response.json(f) : new Response('?', { status: 404 }); }
  if (url.includes('/accounts:signInWithPassword?key=')) { const b = JSON.parse(opt.body); (calls.pw ||= []).push(b.email);
    const U = { 'aigerim@alievai.com': ['Pass1234', 's1'], 'old@alievacademy.com': ['Old12345', 's2'] }[b.email];
    return U && U[0] === b.password ? Response.json({ localId: U[1] }) : Response.json({ error: { message: U ? 'INVALID_LOGIN_CREDENTIALS' : 'EMAIL_NOT_FOUND' } }, { status: 400 }); }
  if (url.includes('/accounts:lookup?key=')) { const t = JSON.parse(opt.body).idToken; return TOKENS[t] ? Response.json({ users: [TOKENS[t]] }) : Response.json({}, { status: 400 }); }
  if (url === 'https://challenges.cloudflare.com/turnstile/v0/siteverify') { const tk = opt.body.get('response'); (calls.ts ||= []).push({ tk, ip: opt.body.get('remoteip') });
    return Response.json(tk === 'good' ? { success: true, hostname: 'alievai.com' } : tk === 'evil' ? { success: true, hostname: 'evil.example' } : { success: false, 'error-codes': ['invalid-input-response'] }); }
  if (url.includes('currency-api')) { calls.fx = (calls.fx || 0) + 1; return fxReply(); }
  if (url === 'https://oauth2.googleapis.com/token') return Response.json({ access_token: 'AT' });
  if (url.startsWith('https://firestore.googleapis.com/')) return fsFetch(url, opt);
  if (url.startsWith('https://ark.ap-southeast.bytepluses.com/api/v3/contents/generations/tasks')) {
    if (opt.method === 'POST') { calls.ark.push(JSON.parse(opt.body)); return arkReply(); }
    return Response.json(arkTask(url.split('/').pop()));
  }
  if (/^https:\/\/(api\.ltx\.io|api\.minimax\.io|api-singapore\.klingai\.com|queue\.fal\.run)\//.test(url)) { (calls.prov ||= []).push({ url, method: opt.method || 'GET', body: opt.body ? JSON.parse(opt.body) : null }); return provReply(url, opt); }
  if (url.startsWith('https://api.openai.com/v1/')) { (calls.oai ||= []).push({ url, headers: opt.headers, body: opt.body instanceof FormData ? opt.body : JSON.parse(opt.body) }); return oaiReply(); }
  if (url.startsWith('https://api.elevenlabs.io/')) { (calls.xi ||= []).push({ url, method: opt.method || 'GET' });
    if (url.includes('/v1/voices/add/')) return Response.json({ voice_id: 'acc-' + url.split('/').pop() });
    if (url.includes('/v1/text-to-speech/')) return new Response(new Uint8Array([1, 2, 3]), { headers: { 'character-cost': '45' } });
    if (opt.method === 'DELETE') return Response.json({ status: 'ok' });
    return new Response('?', { status: 500 }); }
  if (url.startsWith('https://cdn.example/')) return new Response(new Uint8Array([0, 0, 0, 1, 2, 3]));
  if (url === 'https://alievai.com/previews/boxing.jpg') return new Response(new Uint8Array([255, 216, 255]), { headers: { 'content-type': 'image/jpeg' } });
  if (url === 'https://ark.ap-southeast.bytepluses.com/api/v3/images/generations') { (calls.seedream ||= []).push(JSON.parse(opt.body)); return Response.json({ data: [{ url: 'https://cdn.example/toon.jpg' }] }); }
  if (url === 'https://identitytoolkit.googleapis.com/v1/projects/aliev-ai-lab/accounts') { const b = JSON.parse(opt.body); (calls.idtCreate ||= []).push({ auth: opt.headers.Authorization, body: b });
    return b.email === 'taken@gmail.com' ? Response.json({ error: { message: 'EMAIL_EXISTS' } }, { status: 400 }) : Response.json({ localId: 'nu' + calls.idtCreate.length, email: b.email }); }
  if (url === 'https://identitytoolkit.googleapis.com/v1/accounts:sendOobCode') { const b = JSON.parse(opt.body); (calls.oob ||= []).push({ auth: opt.headers.Authorization, body: b });
    return Response.json({ email: b.email, oobLink: 'https://aliev-ai-lab.firebaseapp.com/__/auth/action?apiKey=AIzaTEST&mode=signIn&oobCode=CODE-1&continueUrl=https://alievai.com/ddf&lang=en' }); }
  if (url === 'https://identitytoolkit.googleapis.com/v1/projects/aliev-ai-lab/accounts:lookup' && JSON.parse(opt.body).email) { const e = JSON.parse(opt.body).email[0]; return Response.json(e === 'known@ddf.ae' ? { users: [{ localId: 'k1', email: e }] } : {}); }
  if (url === 'https://api.resend.com/emails') { const mb = JSON.parse(opt.body); if (String(mb.to).startsWith('busy')) return Response.json({ message: 'rate limit' }, { status: 429 });
    (calls.mail ||= []).push({ auth: opt.headers.Authorization, body: mb }); return Response.json({ id: 'm1' }); }
  if (url === 'https://api.anthropic.com/v1/messages') { calls.claude.push({ headers: opt.headers, body: JSON.parse(opt.body) }); return claudeReply(); }
  if (url.startsWith('https://api.telegram.org/') && url.includes('/getUpdates')) { calls.tgUpd = (calls.tgUpd || 0) + 1; return Response.json({ ok: true, result: tgUpdates }); }
  if (url.startsWith('https://nominatim.openstreetmap.org/reverse')) { (calls.osm ||= []).push(url); return Response.json({ address: { village: 'Кочкор', county: 'Кочкорский район', state: 'Нарынская область', country_code: 'kg' } }); }
  if (url.startsWith('https://api.telegram.org/') && url.includes('/sendPhoto')) { tg.push('PHOTO ' + opt.body.get('caption')); return Response.json({ ok: true }); }
  if (url.startsWith('https://api.telegram.org/')) { const b = JSON.parse(opt.body); tg.push(b.text); (calls.tgTo ||= []).push(b.chat_id); return Response.json({ ok: true }); }
  return new Response('?', { status: 500 });
};
const okArk = () => Response.json({ id: 'cgt-' + (calls.ark.length) });
const verdict = (v, usage = { input_tokens: 5000, output_tokens: 200 }) => () => Response.json({ stop_reason: 'end_turn', usage, content: [{ type: 'text', text: JSON.stringify(v) }] });
const PASS = verdict({ ok: true, code: 'none', reason_ru: '', reason_ky: '' });
const BLOCK = verdict({ ok: false, code: 'celebrity', reason_ru: 'На фото узнаваемая знаменитость.', reason_ky: 'Сүрөттө атактуу адам.' });
const R2 = () => { const m = new Map(); let en = 0; return { m, async put(k, v, o) { if (o?.onlyIf?.etagMatches && m.get(k)?.etag !== o.onlyIf.etagMatches) return null; m.set(k, { v, o, etag: 'e' + (++en) }); return {}; }, async head(k) { return m.has(k) ? { size: 6 } : null; }, async get(k) { const x = m.get(k); return x ? { body: x.v, etag: x.etag, size: 6, httpMetadata: x.o.httpMetadata } : null; }, async delete(k) { m.delete(k); } }; };

const O = 'https://vashdrugdubai.github.io';
const req = (path, body, token = 'admin', method = body ? 'POST' : 'GET') => new Request('https://studio.example' + path, {
  method, headers: { Origin: O, 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) });
let env;
function reset(extra = {}) {
  store = {}; tick = 0; calls = { ark: [], claude: [] }; tg = []; tgUpdates = []; arkReply = okArk; provReply = () => new Response('?', { status: 500 }); claudeReply = PASS; r2 = R2();
  arkTask = () => ({ status: 'running' });
  env = { FIREBASE_SA: SA, ARK_API_KEY: 'ark', ELEVEN_API_KEY: 'xi', ANTHROPIC_API_KEY: 'sk', OPEN: '1', SELFTEST: '0', MEDIA: r2, TG_BOT_TOKEN: 't', TG_CHAT_ID: '1', __REAL_FACE: null, __TPL_ENC: null, __MB_ENC: null, __MB_IMPORT: null, __NO_DOLL: '1', DDF_OPEN: '1', ...extra };
}
const put = (k, data) => { store[k] = { data, updateTime: 't' + (++tick) }; };
const cr = (uid) => store[`studio_users/${uid}`]?.data.credits;
const IMG = 'data:image/jpeg;base64,' + Buffer.from('fakejpeg').toString('base64');
const JOB = { model: 'mini', duration: 15, ratio: '9:16', prompt: 'A grandmother and a girl fly a kite in the mountains', images: [IMG], consent: true };

const mkD = async () => mod.__testDb('AT');
let pass = 0, fail = 0;
const t = async (name, fn) => { try { await fn(); pass++; console.log('✓', name); } catch (e) { fail++; console.log('✗', name, '—', e.message); } };
const eq = (a, b, m = '') => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${m} ждали ${JSON.stringify(b)}, получили ${JSON.stringify(a)}`); };

await t('цены по формуле (Mini 15=169, Fast 259, 2.0 299 (×1,4 с 12.12), 2.5 439, 2.5×30=869, ученик 2.0 15=279)', () => {
  eq([mod.videoPrice('mini', 15), mod.videoPrice('fast2', 15), mod.videoPrice('seed2', 15), mod.videoPrice('seed25', 15), mod.videoPrice('seed25', 30), mod.videoPrice('seed2', 15, true)], [169, 259, 299, 439, 869, 279]);
});
await t('студия закрыта: не-админ при OPEN=0 → 403', async () => {
  reset({ OPEN: '0' }); const r = await W.fetch(req('/me', null, 'user'), env); eq(r.status, 403);
});
await t('клиент: списание 169 за Mini 15 сек, задача ушла в BytePlus', async () => {
  reset(); put('studio_users/u1', { credits: 500 });
  const r = await W.fetch(req('/jobs', JOB, 'user'), env); const j = await r.json();
  eq(r.status, 200); eq(j.charged, 169); eq(cr('u1'), 331); eq(calls.ark.length, 1); eq(j.jobs[0].status, 'queued');
  eq(calls.ark[0].model, 'dreamina-seedance-2-0-mini-260615'); eq(calls.ark[0].duration, 15); eq(calls.ark[0].ratio, '9:16');
});
await t('ученик курса: ×1.3 (2.0 15 сек = 279)', async () => {
  reset(); put('studio_users/s1', { credits: 1000 }); put('students/s1', { status: 'active' });
  const r = await W.fetch(req('/jobs', { ...JOB, model: 'seed2' }, 'stu'), env); eq((await r.json()).charged, 279); eq(cr('s1'), 721);
});
await t('админ: бесплатно, кредиты не трогаем', async () => {
  reset(); put('studio_users/admin1', { credits: 50 });
  const j = await (await W.fetch(req('/jobs', JOB, 'admin'), env)).json(); eq(j.charged, 0); eq(cr('admin1'), 50); eq(calls.ark.length, 1);
});
await t('мало кредитов → 402, в BytePlus ничего не ушло', async () => {
  reset(); put('studio_users/u1', { credits: 100 });
  const r = await W.fetch(req('/jobs', JOB, 'user'), env); eq(r.status, 402); eq(calls.ark.length, 0); eq(cr('u1'), 100);
});
await t('Haiku: запрос с фото и промптом, модель claude-haiku-5-5, JSON-схема', async () => {
  reset(); put('studio_users/u1', { credits: 500 }); await W.fetch(req('/jobs', JOB, 'user'), env);
  const c = calls.claude[0]; eq(c.body.model, 'claude-haiku-5-5'); eq(c.headers['x-api-key'], 'sk');
  eq(c.body.messages[0].content[0].type, 'image'); eq(c.body.messages[0].content[0].source.media_type, 'image/jpeg');
  eq(c.body.output_config.format.type, 'json_schema');
});
await t('блокировка: кредиты не списаны, в BytePlus не ушло, причина клиенту', async () => {
  reset(); put('studio_users/u1', { credits: 500 }); claudeReply = BLOCK;
  const r = await W.fetch(req('/jobs', JOB, 'user'), env); const j = await r.json();
  eq(r.status, 422); eq(j.code, 'celebrity'); eq(j.reason, 'На фото узнаваемая знаменитость.'); eq(j.charged, 0); eq(j.warning, undefined);
  eq(cr('u1'), 500); eq(calls.ark.length, 0); eq(store['studio_users/u1'].data.blockStreak, 1);
  eq(Object.keys(store).filter((k) => k.startsWith('studio_blocks/')).length, 1);
});
await t('3 блокировки подряд → предупреждение с правилами; пропуск сбрасывает счёт', async () => {
  reset(); put('studio_users/u1', { credits: 500 }); claudeReply = BLOCK;
  for (let i = 0; i < 2; i++) await W.fetch(req('/jobs', JOB, 'user'), env);
  const j = await (await W.fetch(req('/jobs', JOB, 'user'), env)).json(); eq(j.streak, 3); eq(j.warning, true); if (!/знаменитост/.test(j.rules)) throw new Error('нет правил');
  claudeReply = PASS; const ok = await W.fetch(req('/jobs', JOB, 'user'), env); eq(ok.status, 200); eq(store['studio_users/u1'].data.blockStreak, 0); eq(cr('u1'), 331);
});
await t('отказ модели (refusal) = блокировка', async () => {
  reset(); put('studio_users/u1', { credits: 500 }); claudeReply = () => Response.json({ stop_reason: 'refusal', usage: { input_tokens: 10, output_tokens: 0 }, content: [] });
  const r = await W.fetch(req('/jobs', JOB, 'user'), env); eq(r.status, 422); eq(cr('u1'), 500);
});
await t('Claude недоступен → не мешаем клиенту (задача уходит)', async () => {
  reset(); put('studio_users/u1', { credits: 500 }); claudeReply = () => Response.json({ error: { message: 'overloaded' } }, { status: 529 });
  const r = await W.fetch(req('/jobs', JOB, 'user'), env); eq(r.status, 200); eq(calls.ark.length, 1);
});
await t('BytePlus отклонил при отправке (модерация) → кредиты назад сразу', async () => {
  reset(); put('studio_users/u1', { credits: 500 }); arkReply = () => Response.json({ error: { code: 'InputTextSensitiveContentDetected', message: 'sensitive' } }, { status: 400 });
  const j = await (await W.fetch(req('/jobs', JOB, 'user'), env)).json(); eq(j.jobs[0].status, 'failed'); eq(cr('u1'), 500);
});
await t('cron: готово → ролик в R2, реальная стоимость, бюджет BytePlus в месяц, оповещение < $5 один раз', async () => {
  const mon = new Date(Date.now() + 6 * 3600e3).toISOString().slice(0, 7);
  reset(); put('studio_users/u1', { credits: 500 }); put('studio_meta/byteplus', { budgetUsd: 50, month: mon, monthUsd: 44, spentUsd: 0 });
  const j = await (await W.fetch(req('/jobs', JOB, 'user'), env)).json();
  arkTask = () => ({ status: 'succeeded', content: { video_url: 'https://cdn.example/v.mp4' }, usage: { completion_tokens: 324000 } });
  await W.scheduled({}, env, {});
  const d = store[`studio_users/u1/jobs/${j.jobs[0].id}`].data; eq(d.status, 'succeeded'); eq(d.costUsd, 1.14); eq(r2.m.has(d.videoKey), true);
  eq(store['studio_meta/byteplus'].data.monthUsd, 45.14); eq(tg.length, 1); eq(/бюджет BytePlus/.test(tg[0]), true); eq(store[`studio_active/${j.jobs[0].id}`], undefined); eq(cr('u1'), 331);
  await W.scheduled({}, env, {}); eq(tg.length, 1);
});
await t('cron: BytePlus failed (модерация результата) → кредиты назад', async () => {
  reset(); put('studio_users/u1', { credits: 500 });
  const j = await (await W.fetch(req('/jobs', JOB, 'user'), env)).json(); eq(cr('u1'), 331);
  arkTask = () => ({ status: 'failed', error: { code: 'OutputVideoSensitiveContentDetected', message: 'sensitive' } });
  await W.scheduled({}, env, {}); eq(cr('u1'), 500); eq(store[`studio_users/u1/jobs/${j.jobs[0].id}`].data.status, 'failed');
  await W.scheduled({}, env, {}); eq(cr('u1'), 500, 'второй возврат');
});
await t('задача без taskId (клиент закрыл вкладку) → через 3 мин cron возвращает кредиты и освобождает слот; свежую не трогает', async () => {
  reset(); put('studio_users/u1', { credits: 331 });
  const old = new Date(Date.now() - 4 * 60e3).toISOString(), fresh = new Date().toISOString();
  put('studio_users/u1/jobs/jold', { uid: 'u1', status: 'submitted', credits: 169, model: 'flash25', createdAt: old }); put('studio_active/jold', { uid: 'u1' });
  put('studio_users/u1/jobs/jnew', { uid: 'u1', status: 'submitted', credits: 169, model: 'flash25', createdAt: fresh }); put('studio_active/jnew', { uid: 'u1' });
  await W.scheduled({}, env, {});
  eq(store['studio_users/u1/jobs/jold'].data.status, 'failed'); eq(cr('u1'), 500); eq(store['studio_active/jold'], undefined);
  eq(store['studio_users/u1/jobs/jnew'].data.status, 'submitted'); eq(!!store['studio_active/jnew'], true);
  await W.scheduled({}, env, {}); eq(cr('u1'), 500, 'второй возврат');
});
await t('задача с taskId: 15 мин в работе у BytePlus → НЕ возвращаем, ждём; возврат только при failed от BytePlus', async () => {
  reset(); put('studio_users/u1', { credits: 331 });
  put('studio_users/u1/jobs/jrun', { uid: 'u1', status: 'running', taskId: 'cgt-9', credits: 169, model: 'seed25', res: '720p', duration: 15, createdAt: new Date(Date.now() - 15 * 60e3).toISOString() });
  put('studio_active/jrun', { uid: 'u1' });
  arkTask = () => ({ status: 'running' });
  await W.scheduled({}, env, {}); eq(store['studio_users/u1/jobs/jrun'].data.status, 'running'); eq(cr('u1'), 331); eq(!!store['studio_active/jrun'], true);
  arkTask = () => ({ status: 'queued' });
  await W.scheduled({}, env, {}); eq(cr('u1'), 331, 'в очереди — тоже ждём');
  arkTask = () => ({ status: 'failed', error: { code: 'InternalServiceError', message: 'x' } });
  await W.scheduled({}, env, {}); eq(store['studio_users/u1/jobs/jrun'].data.status, 'failed'); eq(cr('u1'), 500);
});
await t('админ (бесплатно): сбой отправки и failed от BytePlus → баланс НЕ растёт', async () => {
  reset(); put('studio_users/admin1', { credits: 0 }); arkReply = () => Response.json({ error: { code: 'InputImageSensitiveContentDetected', message: 'real person' } }, { status: 400 });
  const j = await (await W.fetch(req('/jobs', JOB, 'admin'), env)).json(); eq(j.jobs[0].status, 'failed'); eq(cr('admin1'), 0);
  put('studio_users/admin1/jobs/jf', { uid: 'admin1', status: 'running', taskId: 'cgt-5', credits: 169, free: true, model: 'flash25', createdAt: new Date().toISOString() }); put('studio_active/jf', { uid: 'admin1' });
  arkTask = () => ({ status: 'failed', error: { code: 'x', message: 'y' } });
  await W.scheduled({}, env, {}); eq(store['studio_users/admin1/jobs/jf'].data.status, 'failed'); eq(store['studio_users/admin1/jobs/jf'].data.refunded, 0); eq(cr('admin1'), 0);
});
await t('реальные лица: шаблон «Бокс» у клиента → 409 tpl_soon без списания; /me.tplSoon; мультяшный шаблон работает', async () => {
  reset(); put('studio_users/u1', { credits: 500 });
  const r = await W.fetch(req('/jobs', { ...JOB, tpl: 'boxing' }, 'user'), env); eq(r.status, 409); eq((await r.json()).error, 'tpl_soon'); eq(cr('u1'), 500); eq(calls.ark.length, 0);
  const me = await (await W.fetch(req('/me', null, 'user'), env)).json(); eq(me.tplSoon.includes('boxing'), true); eq(me.tplSoon.includes('doctor'), false);
  const r2 = await W.fetch(req('/jobs', { ...JOB, tpl: 'doctor' }, 'user'), env); eq(r2.status, 200);
  put('studio_meta/facetest', { toonOk: false, cases: {} });
  const me2 = await (await W.fetch(req('/me', null, 'user'), env)).json(); eq(me2.tplSoon.includes('doctor'), false, 'мультяшные открыты (нарисованный герой)'); eq(me2.tplDrawn.includes('doctor'), true);
  const r3 = await W.fetch(req('/jobs', { ...JOB, tpl: 'boxing' }, 'admin'), env); eq(r3.status, 200, 'админ может проверять');
});
await t('BytePlus «real person» → понятная причина клиенту и кредиты назад', async () => {
  reset(); put('studio_users/u1', { credits: 500 }); arkReply = () => Response.json({ error: { code: 'InputImageSensitiveContentDetected.PrivacyInformation', message: 'The request failed because the input image may contain real person.' } }, { status: 400 });
  const j = await (await W.fetch(req('/jobs', JOB, 'user'), env)).json(); eq(j.jobs[0].status, 'failed'); eq(/реальный человек/.test(j.jobs[0].error), true); eq(cr('u1'), 500);
});
await t('тест лиц: real отклонён (бесплатно), toon прошёл → мультяшные шаблоны рабочие; Seedream → видео', async () => {
  reset(); env.SELFTEST = '1';
  arkReply = () => /^Realistic cinematic/.test(calls.ark.at(-1).content[0].text) ? Response.json({ error: { code: 'InputImageSensitiveContentDetected.PrivacyInformation', message: 'input image may contain real person' } }, { status: 400 }) : okArk();
  await mod.default.scheduled({}, env, {});
  let f = store['studio_meta/facetest'].data;
  eq([f.cases.real.status, f.cases.real.realPerson, f.cases.toon.status, f.cases.s2t.status, f.seedream.ok], ['rejected', true, 'queued', 'queued', true]);
  const fc = calls.ark.filter((b) => b.duration === 4 && b.resolution === '480p'); eq(fc.length, 3); eq(fc[2].content[1].image_url.url, 'https://cdn.example/toon.jpg'); eq(calls.seedream[0].watermark, false);
  arkTask = () => ({ status: 'succeeded', content: { video_url: 'https://cdn.example/f.mp4' }, usage: { completion_tokens: 40000 } });
  await mod.default.scheduled({}, env, {});
  f = store['studio_meta/facetest'].data; eq([f.cases.toon.status, f.toonOk], ['succeeded', true]);
  const html = await (await W.fetch(req('/selftest'), env)).text(); eq(/Тест лиц/.test(html) && /работают/.test(html), true);
  env.SELFTEST = undefined;
});
await t('POST /jobs: отправка в модель идёт через ctx.waitUntil (не обрывается, если клиент ушёл)', async () => {
  reset(); put('studio_users/u1', { credits: 500 }); const wu = [];
  const r = await W.fetch(req('/jobs', JOB, 'user'), env, { waitUntil: (p) => wu.push(p) }); eq(r.status, 200); eq(wu.length, 1); eq(calls.ark.length, 1);
});
await t('2.5 Flash 15 сек = 299, Draft 480p 15 сек = 209 (ученик 279/189)', () => {
  eq([mod.videoPrice('flash25', 15), mod.videoPrice('draft25', 15), mod.videoPrice('flash25', 15, true), mod.videoPrice('draft25', 15, true)], [299, 209, 279, 189]);
});
await t('Draft: в BytePlus уходит 2.5 с draft=true и 480p; финал из черновика — draft_task, 2.5 720p, без повторной проверки', async () => {
  reset(); put('studio_users/u1', { credits: 1000 });
  const j = await (await W.fetch(req('/jobs', { ...JOB, model: 'draft25' }, 'user'), env)).json();
  eq(calls.ark[0].draft, true); eq(calls.ark[0].resolution, '480p'); eq(calls.ark[0].model, 'dreamina-seedance-2-5-260628'); eq(j.charged, 209);
  arkTask = () => ({ status: 'succeeded', content: { video_url: 'https://cdn.example/d.mp4' }, usage: { completion_tokens: 144000 } });
  await W.scheduled({}, env, {});
  const nClaude = calls.claude.length;
  const f = await (await W.fetch(req('/jobs', { fromDraft: j.jobs[0].id }, 'user'), env)).json();
  eq(f.charged, 439); eq(calls.ark[1].content[0].type, 'draft_task'); eq(calls.ark[1].content[0].draft_task.id, 'cgt-1'); eq(calls.ark[1].resolution, '720p');
  eq(calls.claude.length, nClaude); eq(cr('u1'), 1000 - 209 - 439);
});
await t('шаблон автора: Haiku видит только поля клиента и фото, промпт автора уходит в BytePlus', async () => {
  reset(); put('studio_users/u1', { credits: 1000 }); put('studio_prompts/doctor', { prompt: 'Two famous football stars congratulate {NAME} on birthday' });
  await W.fetch(req('/jobs', { ...JOB, tpl: 'doctor', vals: { NAME: 'Айлин' } }, 'user'), env);
  const txt = calls.claude.at(-1).body.messages[0].content.at(-1).text;
  if (/famous/.test(txt) || !/Айлин/.test(txt)) throw new Error(txt); eq(calls.ark[0].content[0].text, 'Two famous football stars congratulate Айлин on birthday');
});
await t('/health показывает ключи без значений', async () => {
  reset(); const j = await (await W.fetch(new Request('https://studio.example/health'), env)).json(); eq([j.ark, j.eleven, j.claude], [true, true, true]);
});

await t('качество и формат: 2.0 1080p 15 сек дороже 720p; 9:16 и 16:9 почти одна цена; Flash без 1080p', () => {
  eq(mod.videoPrice('seed2', 15, false, '720p', '9:16'), 299); eq(mod.videoPrice('seed2', 15, false, '1080p', '9:16'), 699);
  eq(mod.resOf('flash25', '1080p'), '720p'); eq(mod.durOk('kling26', '720p', 7), false); eq(mod.durOk('ltx23f', '4k', 12), false); eq(mod.maxDur('hailuo23f', '1080p'), 6);
});
await t('POST /jobs: 1080p и 1:1 уходят в BytePlus, цена по качеству; Flash 1080p → 400 bad_res', async () => {
  reset(); put('studio_users/u1', { credits: 2000 });
  const j = await (await W.fetch(req('/jobs', { ...JOB, model: 'seed2', res: '1080p', ratio: '1:1' }, 'user'), env)).json();
  eq([calls.ark[0].resolution, calls.ark[0].ratio, j.charged], ['1080p', '1:1', mod.videoPrice('seed2', 15, false, '1080p', '1:1')]);
  const r = await W.fetch(req('/jobs', { ...JOB, model: 'flash25', res: '1080p' }, 'user'), env); eq(r.status, 400);
});
await t('Kling 3.0 без ключа → 503, ничего не списано', async () => {
  reset(); put('studio_users/u1', { credits: 2000 });
  const r = await W.fetch(req('/jobs', { ...JOB, model: 'kling30' }, 'user'), env); eq(r.status, 503); eq(cr('u1'), 2000);
});
await t('Kling 3.0: фото в R2 → first_frame ссылкой, cron забирает ролик, цена по $/сек', async () => {
  reset({ KLING_API_KEY: 'k' }); put('studio_users/u1', { credits: 2000 });
  provReply = (url, opt) => opt.method === 'POST' ? Response.json({ code: 0, data: { id: 'kt1' } })
    : Response.json({ data: [{ status: 'succeeded', outputs: [{ type: 'video', url: 'https://cdn.example/k.mp4' }] }] });
  const j = await (await W.fetch(req('/jobs', { ...JOB, model: 'kling30', duration: 10 }, 'user'), env)).json();
  const c = calls.prov.find((x) => /image-to-video/.test(x.url)); eq(c.url, 'https://api-singapore.klingai.com/image-to-video/kling-3.0');
  const ff = c.body.contents.find((x) => x.type === 'first_frame').url; if (!/^https:\/\/studio\.example\/m\/tmp\//.test(ff)) throw new Error(ff);
  eq(r2.m.has(decodeURIComponent(ff.split('/m/')[1])), true); eq(c.body.settings.duration, 10); eq(j.charged, mod.videoPrice('kling30', 10));
  await W.scheduled({}, env, {}); const d = store[`studio_users/u1/jobs/${j.jobs[0].id}`].data; eq(d.status, 'succeeded'); eq(d.costUsd, 0.882);
  eq(c.body.settings.audio, 'native'); eq(d.audio, true);
});
await t('шаблон без звука (fashion) на Kling 3.0: audio off, цена и расход по 0,6 units/с; /me отдаёт цены «без звука»', async () => {
  reset({ KLING_API_KEY: 'k' }); put('studio_users/u1', { credits: 2000 });
  provReply = (url, opt) => opt.method === 'POST' ? Response.json({ code: 0, data: { id: 'kt1' } })
    : Response.json({ data: [{ status: 'succeeded', outputs: [{ type: 'video', url: 'https://cdn.example/k.mp4' }] }] });
  const j = await (await W.fetch(req('/jobs', { ...JOB, model: 'kling30', duration: 10, tpl: 'fashion', consent: true }, 'admin'), env)).json();
  eq(calls.prov.find((x) => /image-to-video/.test(x.url)).body.settings.audio, 'off');
  eq(mod.videoPrice('kling30', 15, false, '720p', '9:16', false) < mod.videoPrice('kling30', 15), true);
  await W.scheduled({}, env, {}); const d = store[`studio_users/admin/jobs/${j.jobs[0].id}`]?.data || Object.entries(store).find(([k]) => /jobs\//.test(k))[1].data; eq(d.costUsd, 0.588); eq(d.audio, false); eq(d.credits, mod.videoPrice('kling30', 10, false, '720p', '9:16', false));
  const pr = await (await W.fetch(req('/prices', null, 'user'), env)).json(); eq(pr.video.kling30.mute['720p'][15], mod.videoPrice('kling30', 15, false, '720p', '9:16', false));
});
await t('черновики шаблонов на Seedance: клиенту 409; «Остановка» 2.5 2×15 с 5 фото и промптами по частям; «Танец» 2.0 с видео-образцом; реальное фото → 422 без списания', async () => {
  reset({ KLING_API_KEY: 'k' }); put('studio_users/u1', { credits: 2000 }); put('studio_users/admin1', { credits: 0 });
  put('studio_prompts/busstop', { prompt: 'Bus stop comedy, part one', parts: ['Part one Image 1', 'Part two Image 5'] }); put('studio_prompts/dance', { prompt: 'Man Image 1 woman Image 2 dance like REF_VIDEO' });
  const r = await W.fetch(req('/jobs', { ...JOB, tpl: 'busstop' }, 'user'), env); eq(r.status, 409);
  const me = await (await W.fetch(req('/me', null, 'admin'), env)).json(); eq(me.draftTpl.join(), 'busstop,dance,alpsdance,battle,kidsfilm,celldance,carprank,lezginka,sparring,camodance,weddingdance,parkdance,grannydance,sirena,marbleface,palacepiano,toddance,fireice,indiadance,selfiedance,robedance'); eq(me.tplDrawn.slice(0, 2).join(), 'busstop,dance'); eq(me.tplDrawn.includes('brothers'), false); eq(me.tplDrawn.includes('roof'), true);
  const meU = await (await W.fetch(req('/me', null, 'user'), env)).json(); eq(meU.draftTpl.length, 0);
  const j = await (await W.fetch(req('/jobs', { ...JOB, tpl: 'busstop', images: [IMG, IMG, IMG, IMG, IMG, IMG] }, 'admin'), env)).json(); if (!j.jobs) throw new Error(JSON.stringify(j));
  eq(j.jobs.length, 2); eq(j.jobs[0].model, 'seed25'); eq(j.jobs[0].duration, 15); eq(calls.prov, undefined);
  eq(calls.ark.length, 2); eq(calls.ark[0].model, 'dreamina-seedance-2-5-260628'); eq(calls.ark[0].content.filter((c) => c.type === 'image_url').length, 5);
  eq(calls.ark[0].content[0].text, 'Part one Image 1'); eq(calls.ark[1].content[0].text, 'Part two Image 5'); eq(calls.ark[0].generate_audio, true);
  const d = await (await W.fetch(req('/jobs', { ...JOB, tpl: 'dance', images: [IMG, IMG] }, 'admin'), env)).json();
  const a = calls.ark[2]; eq(a.model, 'dreamina-seedance-2-0-260128'); eq(a.duration, 5); eq(a.generate_audio, false);
  eq(a.content.at(-1), { type: 'video_url', role: 'reference_video', video_url: { url: 'https://studio.example/m/tpl/dance-ref.mp4' } });
  eq(a.content[0].text, 'Man Image 1 woman Image 2 dance like the reference video (Video 1)'); eq(d.jobs[0].duration, 5);
  claudeReply = () => Response.json({ content: [{ type: 'text', text: '{"real_person":true}' }], usage: { input_tokens: 10, output_tokens: 5 } });
  const rr = await W.fetch(req('/jobs', { ...JOB, tpl: 'dance', images: [IMG, IMG] }, 'admin'), env); eq(rr.status, 422); eq((await rr.json()).error, 'real_photo'); eq(calls.ark.length, 3);
  const cp = await (await W.fetch(req('/check-photo', { image: IMG, tpl: 'busstop' }, 'admin'), env)).json(); eq(cp.real, true);
});
await t('Hailuo без фото → 400 needs_photo; LTX текст→видео 9:16 = 720x1280; сбой LTX → кредиты назад', async () => {
  reset({ MINIMAX_API_KEY: 'm', LTX_API_KEY: 'l' }); put('studio_users/u1', { credits: 2000 });
  const r = await W.fetch(req('/jobs', { ...JOB, model: 'hailuo23f', duration: 6, images: [] }, 'user'), env); eq(r.status, 400);
  provReply = (url, opt) => opt.method === 'POST' ? Response.json({ id: 'L1' }, { status: 202 }) : Response.json({ status: 'failed' });
  const j = await (await W.fetch(req('/jobs', { ...JOB, model: 'ltx23f', duration: 10, images: [] }, 'user'), env)).json();
  eq(calls.prov.at(-1).body.resolution, '720x1280'); eq(cr('u1'), 2000 - j.charged);
  await W.scheduled({}, env, {}); eq(cr('u1'), 2000);
});

await t('23.12 Seedance 2.5 4K: 0,914 $/с по прайсу BytePlus, клиент ×1,4, ученик ×1,3, как у остальных качеств 2.5', () => {
  const p = (res, st, r = '9:16') => [5, 10, 15].map((s) => mod.videoPrice('seed25', s, st, res, r));
  eq(p('4k'), [579, 1139, 1699]); eq(p('4k', true), [539, 1059, 1579]); eq(p('4k', false, '16:9'), [579, 1139, 1699]);
  eq(p('720p'), [159, 299, 439]); eq(p('1080p'), [369, 719, 1059]);
  eq(Math.round(mod.tokensUsd('seed25', 972000, '4k') * 100) / 100, 4.57);
});

await t('каталог моделей на странице студии совпадает с сервером', async () => {
  const fs = await import('node:fs'); const cut = (x) => x.slice(x.indexOf('//CATALOG-START'), x.indexOf('//CATALOG-END')).replace('export const', 'const');
  const a = cut(fs.readFileSync(new URL('./worker.js', import.meta.url), 'utf8')), b = cut(fs.readFileSync(new URL('../../studio/index.html', import.meta.url), 'utf8'));
  if (!a.length || a !== b) throw new Error('CATALOG в studio/index.html отличается от сервера');
});

await t('без ключей Kling/MiniMax/LTX: /me отдаёт только Seedance, самотест их пропускает', async () => {
  reset({ SELFTEST: '1' }); const me = await (await W.fetch(req('/me', null, 'admin'), env)).json();
  eq(me.models.join(), 'flash25,draft25,seed25,mini,fast2,seed2');
  await W.scheduled({}, env, {}); eq(Object.keys(store['studio_meta/selftest'].data.models).join(), 'flash25,draft25,seed25,mini,fast2,seed2'); eq(calls.prov, undefined);
});

await t('самотест: модель «not activated» → через 5 минут пробуем снова (без денег)', async () => {
  reset({ SELFTEST: '1' }); arkReply = () => Response.json({ error: { code: 'ModelNotOpen', message: 'not activated' } }, { status: 404 });
  await W.scheduled({}, env, {}); eq(store['studio_meta/selftest'].data.models.mini.status, 'failed');
  arkReply = okArk; await W.scheduled({}, env, {}); eq(store['studio_meta/selftest'].data.models.mini.status, 'failed', 'рано');
  for (const r of Object.values(store['studio_meta/selftest'].data.models)) r.at = new Date(Date.now() - 400e3).toISOString();
  await W.scheduled({}, env, {}); const m = store['studio_meta/selftest'].data.models.mini; eq([m.status === 'failed', m.tries], [false, 1]);
});

await t('примеры голосов: самотест первыми, остальным KY/RU по одному разу, голос потом убираем из аккаунта', async () => {
  reset(); put('studio_meta/selftest', { voices: { a: { key: 'selftest/tts-vF-ky.mp3' }, b: { key: 'selftest/tts-vF-ru.mp3' } } });
  put('studio_meta/voices', { at: new Date().toISOString(), list: [{ id: 'v1', owner: 'o1', name: 'A', g: 'male', previewRu: 'https://x/ru.mp3' }, { id: 'vF', owner: 'o2', name: 'Larisa', g: 'female' }, { id: 'v2', owner: 'o3', name: 'B', g: 'kids' }] });
  put('studio_voices/vF', { accountVoiceId: 'vF' });
  for (let i = 0; i < 3; i++) await W.scheduled({}, env, {});
  const S = store['studio_meta/voice_samples'].data;
  eq([S.map.vF.ky, S.map.v1.ky, S.map.v1.ru, S.map.v2.ru], ['/m/selftest/tts-vF-ky.mp3', '/m/samples/v1-ky.mp3', undefined, '/m/samples/v2-ru.mp3']);
  eq(S.chars, 135); eq(calls.xi.filter((c) => c.method === 'DELETE').length, 2);
  const n = calls.xi.length; await W.scheduled({}, env, {}); eq(calls.xi.length, n, 'второй раз не генерируем');
  const j = await (await W.fetch(req('/voices/curated', null, 'admin'), env)).json(); eq([j.voices[0].id, j.voices[0].top, j.voices[1].sKy], ['vF', 'f', '/m/samples/v1-ky.mp3']);
});

await t('фото людей: без галочки согласия → 400, кредиты не списаны; с галочкой → запись в studio_consents; админ без галочки — можно', async () => {
  reset(); put('studio_users/u1', { credits: 500 });
  const { consent, ...noC } = JOB;
  const r = await W.fetch(req('/jobs', noC, 'user'), env); eq(r.status, 400); eq((await r.json()).error, 'consent_required'); eq(cr('u1'), 500); eq(calls.ark.length, 0);
  const ok = await (await W.fetch(req('/jobs', JOB, 'user'), env)).json();
  const c = store[`studio_consents/u1-${ok.group}`]?.data; eq([c?.kind, c?.photos, c?.uid], ['photo_person', 1, 'u1']);
  const tx = await W.fetch(req('/jobs', { ...noC, images: [] }, 'user'), env); eq(tx.status, 200, 'без фото галочка не нужна');
  put('studio_users/admin1', { credits: 0 }); const a = await W.fetch(req('/jobs', noC, 'admin'), env); eq(a.status, 200);
});

await t('тест мультяшных героев: кадры удалены из репо → новый запуск не стартует, старый результат виден на /selftest', async () => {
  reset(); env.SELFTEST = '1'; put('studio_meta/facetest', { cases: {} }); put('studio_meta/selftest', { models: {} }); put('studio_meta/realtest', { status: 'rejected' }); put('studio_meta/realtest25', { cases: {} });
  await W.scheduled({}, env, {}); eq(calls.ark.filter((b) => b.duration === 5 && b.ratio === '9:16').length, 0); eq(store['studio_meta/cartoontest'], undefined);
  put('studio_meta/cartoontest', { cases: { papa: { status: 'succeeded', key: 'selftest/cartoon-papa-x.mp4', costUsd: 0.7663 } } });
  const html = await (await W.fetch(req('/selftest', null), env)).text(); if (!/Мультяшные герои уроков/.test(html) || !/cartoon-papa-x/.test(html)) throw new Error('нет на странице');
  env.SELFTEST = undefined;
});
await t('Kling: ключ одной строкой → Bearer как есть; пара AccessKey:SecretKey → JWT HS256 (iss = AK)', async () => {
  eq(await mod.klingAuth({ KLING_API_KEY: 'abc' }), 'Bearer abc');
  const h = await mod.klingAuth({ KLING_API_KEY: 'AK1 : SK1' }); const [a, b, c] = h.slice(7).split('.');
  const dec = (x) => JSON.parse(Buffer.from(x.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString());
  eq([dec(a).alg, dec(b).iss], ['HS256', 'AK1']); if (dec(b).exp - dec(b).nbf !== 1805) throw new Error('срок');
  const sig = (await import('node:crypto')).createHmac('sha256', 'SK1').update(a + '.' + b).digest('base64url'); eq(c, sig);
});
await t('проба Kling: 3 шаблона один раз, фото из превью первым кадром, ролики в R2, units на /selftest', async () => {
  reset({ KLING_API_KEY: 'k' }); put('studio_prompts/boxing', { prompt: '{NAME} boxes in the ring' });
  let n = 0; provReply = (url, opt) => opt.method === 'POST' ? Response.json({ code: 0, data: { id: 'kt' + (++n) } })
    : Response.json({ data: [{ status: 'succeeded', outputs: [{ type: 'video', url: 'https://cdn.example/k.mp4' }] }] });
  await W.scheduled({}, env, {});
  const posts = calls.prov.filter((c) => c.method === 'POST'); eq(posts.length, 3); eq(posts.some((p) => /omni-video/.test(p.url)), false, 'все три — Kling 3.0, реальные лица');
  eq(posts[0].body.contents[0].text, 'Aibek boxes in the ring'); eq(posts[0].body.contents[1].url, 'https://alievai.com/previews/boxing.jpg');
  eq([posts[0].body.settings.audio, posts[0].body.options.watermark_info.enabled], ['native', false]);
  await W.scheduled({}, env, {}); const k = store['studio_meta/klingtest'].data;
  eq(Object.values(k.cases).map((c) => [c.status, c.units]), [['succeeded', 4.5], ['succeeded', 3], ['succeeded', 4.5]]); eq(posts[1].body.settings.audio, 'off');
  eq(k.notified, true); eq(tg.some((m) => /проба Kling готова: boxing — ок, fashion — ок, love90 — ок/.test(m)), true);
  await W.scheduled({}, env, {}); eq(calls.prov.filter((c) => c.method === 'POST').length, 3, 'второй раз не запускаем');
  env.SELFTEST = '1'; const html = await (await W.fetch(req('/selftest', null), env)).text(); env.SELFTEST = undefined; if (!/Проба Kling/.test(html) || !/4.5 units/.test(html)) throw new Error('нет на странице');
});

await t('проба Kling: «balance not enough» → повтор через 5 минут, Fashion без звука', async () => {
  reset({ KLING_API_KEY: 'k' }); const old = new Date(Date.now() - 600e3).toISOString();
  put('studio_meta/klingtest', { startedAt: old, model: 'kling30', cases: { boxing: { status: 'rejected', img: 'https://x/b.jpg', error: 'kling 429 Account balance not enough' },
    fashion: { status: 'rejected', img: 'https://x/f.jpg', error: 'kling 429 Account balance not enough' } } });
  let n = 0; provReply = (url, opt) => opt.method === 'POST' ? Response.json({ code: 0, data: { id: 'kr' + (++n) } })
    : Response.json({ data: [{ status: 'succeeded', outputs: [{ type: 'video', url: 'https://cdn.example/k.mp4' }] }] });
  await W.scheduled({}, env, {}); const posts = calls.prov.filter((c) => c.method === 'POST'); eq(posts.length, 2);
  eq([posts[0].body.settings.audio, posts[1].body.settings.audio], ['native', 'off']);
  await W.scheduled({}, env, {}); const k = store['studio_meta/klingtest'].data;
  eq(Object.values(k.cases).map((c) => [c.status, c.units]), [['succeeded', 4.5], ['succeeded', 3]]); eq(tg.length, 1);
});
await t('проба Kling на реальном фото: шифрование ключом сервера, фото в R2 только до ответа Kling, ключ удаляется', async () => {
  reset({ KLING_API_KEY: 'k' });
  const jwk = (await (await W.fetch(req('/facekey', null, null), env)).json()).jwk; eq(jwk.kty, 'RSA'); eq(jwk.d, undefined, 'закрытой части нет');
  const pub = await crypto.subtle.importKey('jwk', jwk, { name: 'RSA-OAEP', hash: 'SHA-256' }, false, ['encrypt']);
  const ak = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, true, ['encrypt']), iv = crypto.getRandomValues(new Uint8Array(12));
  const photo = new TextEncoder().encode('JPEGDATA'), b64 = (u) => Buffer.from(u).toString('base64');
  const enc = { k: b64(new Uint8Array(await crypto.subtle.encrypt({ name: 'RSA-OAEP' }, pub, await crypto.subtle.exportKey('raw', ak)))), iv: b64(iv), ct: b64(new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, ak, photo))) };
  env.__REAL_FACE = enc; let poll = 'running';
  provReply = (url, opt) => opt.method === 'POST' ? Response.json({ code: 0, data: { id: 'rk1' } }) : Response.json({ data: [{ status: poll, outputs: [{ type: 'video', url: 'https://cdn.example/k.mp4' }] }] });
  await W.scheduled({}, env, {}); const rk = store['studio_meta/realkling'].data; eq(rk.status, 'queued');
  const post = calls.prov.find((c) => c.method === 'POST' && /tmp\/real-/.test(JSON.stringify(c.body))); const ff = post.body.contents.find((c) => c.type === 'first_frame').url;
  eq(new TextDecoder().decode(r2.m.get(rk.photoKey).v), 'JPEGDATA'); eq(ff.endsWith('/m/' + rk.photoKey), true); eq(post.body.settings.audio, 'native');
  poll = 'succeeded'; await W.scheduled({}, env, {}); const d = store['studio_meta/realkling'].data;
  eq([d.status, d.photoDeleted, d.keyDeleted, r2.m.has(rk.photoKey), !!store['studio_meta/facekey']], ['succeeded', true, true, false, false]);
  eq(tg.some((m) => /реальном фото: готово/.test(m)), true);
  await W.scheduled({}, env, {}); eq(calls.prov.filter((c) => c.method === 'POST' && /tmp\/real-/.test(JSON.stringify(c.body))).length, 1, 'один раз');
});
await t('шаблон с лицами: с реальным фото → Kling 3.0 720p по цене Kling, без фото → Seedance; без ключа — «Скоро»', async () => {
  reset({ OPEN: 'students' }); put('students/u1', { status: 'active' }); put('studio_users/u1', { credits: 2000 });
  eq((await W.fetch(req('/jobs', { ...JOB, model: 'flash25', duration: 15, tpl: 'boxing' }, 'user'), env)).status, 409, 'без ключа Kling — «Скоро»');
  reset({ OPEN: 'students', KLING_API_KEY: 'k' }); put('students/u1', { status: 'active' }); put('studio_users/u1', { credits: 2000 });
  eq((await (await W.fetch(req('/me', null, 'user'), env)).json()).tplSoon.includes('boxing'), true, 'до KLING_FACES=on клиентам ещё «Скоро»');
  eq((await (await W.fetch(req('/me', null), env)).json()).tplSoon.length, 0, 'админу открыто');
  reset({ OPEN: 'students', KLING_API_KEY: 'k', KLING_FACES: 'on' }); put('students/u1', { status: 'active' }); put('studio_users/u1', { credits: 2000 });
  const me = await (await W.fetch(req('/me', null, 'user'), env)).json(); eq([me.tplSoon, me.tplPhoto.boxing, me.tplModel.onephoto, me.stuMk], [[], 'kling30', 'kling30o', 1.3], '15.12: «Одно фото» открыт на Kling 3.0 Omni');
  provReply = (url, opt) => /billing/.test(url) ? Response.json({ code: 0, data: { result: { detail: [{ task_id: 'x', deduction_time: 1, deduction_amount: 4.5, unit_before_deduction: 88, unit_after_deduction: 83.5 }] } } })
    : /costs/.test(url) ? Response.json({ data: {} }) : opt.method === 'POST' ? Response.json({ code: 0, data: { id: 'kt1' } }) : Response.json({ data: [{ status: 'running' }] });
  const j = await (await W.fetch(req('/jobs', { ...JOB, model: 'flash25', res: '1080p', duration: 15, tpl: 'boxing' }, 'user'), env)).json();
  eq([j.jobs[0].model, j.jobs[0].res, j.charged], ['kling30', '720p', 169]);
  eq(calls.prov.some((c) => /image-to-video\/kling-3\.0/.test(c.url)), true); eq(store['studio_meta/kling'].data.left, 70);
  const n = calls.prov.length, j2 = await (await W.fetch(req('/jobs', { ...JOB, model: 'flash25', duration: 15, tpl: 'boxing', images: [] }, 'user'), env)).json();
  eq(j2.jobs[0].model, 'flash25'); eq(calls.prov.length, n, 'без фото Kling не вызываем');
  // 15.12 «Одно фото — 10 образов»: страница шлёт что угодно (даже Seedance) → сервер ставит Kling 3.0 Omni 720p 16:9, ученик ×1,3
  const c0 = calls.prov.length, j3 = await (await W.fetch(req('/jobs', { ...JOB, model: 'seed25', res: '1080p', duration: 15, ratio: '16:9', tpl: 'onephoto' }, 'user'), env)).json();
  eq([j3.jobs[0].model, j3.jobs[0].res, j3.charged], ['kling30o', '720p', 149]);
  const op = calls.prov.slice(c0).find((c) => c.method === 'POST' && /omni-video\/kling-3\.0-omni/.test(c.url));
  eq([op.body.settings.aspect_ratio, op.body.settings.duration, /@image_1/.test(op.body.contents[0].text), op.body.contents.filter((c) => c.type === 'refer_image').length], ['16:9', 15, true, 1]);
  eq([mod.videoPrice('kling30o', 15, false, '720p', '16:9'), mod.videoPrice('kling30o', 15, true, '720p', '16:9')], [169, 149], 'клиент 169, ученик 149');
  eq(mod.videoPrice('kling30', 5), 79); eq(mod.videoPrice('kling30', 10), 139); eq(mod.videoPrice('kling30', 15), 189);
  eq(mod.videoPrice('kling30', 5, true), 69); eq(mod.videoPrice('kling30', 10, true), 119); eq(mod.videoPrice('kling30', 15, true), 169);
});
await t('15.12 проверка «Одно фото» через заказ тестового клиента: Kling Omni, списано 169 (клиент ×1,5), один раз', async () => {
  reset({ OPEN: '1', KLING_API_KEY: 'k', KLING_FACES: 'on', E2E_ONEPHOTO: '1' }); put('studio_meta/kling', { left: 60, syncAt: new Date().toISOString() });
  provReply = (url, opt) => opt.method === 'POST' ? Response.json({ code: 0, data: { id: 'ko1' } }) : Response.json({ data: [{ status: 'running' }] });
  await W.scheduled({}, env, {});
  const d = Object.entries(store).find(([k]) => /e2e-onephoto/.test(k))?.[1].data;
  eq([d.httpStatus, d.model, d.charged, d.expect], [200, 'kling30o', 169, 169]);
  const n = (calls.prov || []).filter((c) => c.method === 'POST' && /omni-video/.test(c.url)).length; await W.scheduled({}, env, {});
  eq((calls.prov || []).filter((c) => c.method === 'POST' && /omni-video/.test(c.url)).length, n, 'один раз');
});
await t('15.12 «Одно фото» v2: тестовый клиент берёт studio_prompts/onephoto-v2; ONEPHOTO_APPLY=v2 меняет промпт, старый — в onephoto-v1', async () => {
  reset({ OPEN: '1', KLING_API_KEY: 'k', KLING_FACES: 'on', E2E_ONEPHOTO: 'v2' }); put('studio_meta/kling', { left: 60, syncAt: new Date().toISOString() });
  put('studio_prompts/onephoto', { prompt: 'OLD prompt of the template, person from Image 1' });
  provReply = (url, opt) => opt.method === 'POST' ? Response.json({ code: 0, data: { id: 'ko2' } }) : Response.json({ data: [{ status: 'running' }] });
  await W.scheduled({}, env, {}); eq(Object.keys(store).some((k) => /e2e-onephoto-v2/.test(k)), false, 'без промпта v2 не запускаем');
  put('studio_prompts/onephoto-v2', { prompt: 'NEW v2 prompt: the person from @image_1 morphs every 2 seconds' });
  await W.scheduled({}, env, {});
  const d = Object.entries(store).find(([k]) => /e2e-onephoto-v2/.test(k))[1].data; eq([d.httpStatus, d.model, d.charged], [200, 'kling30o', 169]);
  const post = calls.prov.filter((c) => c.method === 'POST' && /omni-video/.test(c.url)).pop(); eq(/NEW v2 prompt/.test(post.body.contents[0].text), true);
  put('studio_users/u1', { credits: 2000 }); const r = await W.fetch(req('/jobs', { ...JOB, model: 'kling30o', duration: 15, ratio: '16:9', tpl: 'onephoto', promptTpl: 'onephoto-v2' }, 'user'), env); eq(r.status, 200);
  const post2 = calls.prov.filter((c) => c.method === 'POST' && /omni-video/.test(c.url)).pop(); eq(/OLD prompt/.test(post2.body.contents[0].text), true, 'обычный клиент v2 не выберет');
  env.ONEPHOTO_APPLY = 'v2'; await W.scheduled({}, env, {});
  eq([store['studio_prompts/onephoto'].data.prompt.startsWith('NEW'), store['studio_prompts/onephoto-v1'].data.prompt.startsWith('OLD')], [true, true]);
});
await t('Kling: мало units → 503 kling_low, кредиты не списаны, Telegram «Kling: мало units» (раз в час); < 30 — оповещение один раз', async () => {
  reset({ KLING_API_KEY: 'k', KLING_FACES: 'on' }); put('studio_users/u1', { credits: 2000 }); put('studio_meta/kling', { left: 10, syncAt: new Date().toISOString() });
  provReply = () => Response.json({ code: 0, data: { id: 'kt1' } });
  const r = await W.fetch(req('/jobs', { ...JOB, model: 'kling30', duration: 15, tpl: 'boxing' }, 'user'), env);
  eq(r.status, 503); eq((await r.json()).error, 'kling_low'); eq(cr('u1'), 2000); eq(tg.filter((m) => /Kling: мало units/.test(m)).length, 1);
  await W.fetch(req('/jobs', { ...JOB, model: 'kling30', duration: 15, tpl: 'boxing' }, 'user'), env); eq(tg.filter((m) => /мало units/.test(m)).length, 1, 'не чаще раза в час');
  eq((calls.prov || []).some((c) => /image-to-video/.test(c.url)), false);
  reset({ KLING_API_KEY: 'k', KLING_FACES: 'on' }); put('studio_users/u1', { credits: 2000 }); put('studio_meta/kling', { left: 40, syncAt: new Date().toISOString() });
  provReply = (url, opt) => opt.method === 'POST' ? Response.json({ code: 0, data: { id: 'kt1' } }) : Response.json({ data: [{ status: 'failed', task_status_msg: 'x' }] });
  await W.fetch(req('/jobs', { ...JOB, model: 'kling30', duration: 15, tpl: 'boxing' }, 'user'), env);
  eq(store['studio_meta/kling'].data.left, 26.5); eq(tg.filter((m) => /меньше 30/.test(m)).length, 1);
  await W.scheduled({}, env, {}); eq(cr('u1'), 2000, 'сбой Kling → кредиты вернулись');
});
await t('бета-тестер: студия закрыта, но ученику с studioBeta открыта; админ ставит галочку и начисляет кредиты; шаблоны с лицами «Скоро»', async () => {
  reset({ OPEN: '0' }); put('students/u1', { status: 'active', name: 'Тест' }); put('studio_meta/facetest', { toonOk: false });
  eq((await W.fetch(req('/me', null, 'user'), env)).status, 403, 'без галочки закрыто');
  eq((await W.fetch(req('/admin/beta', { uid: 'u1', on: true }, 'user'), env)).status, 403, 'не админ не может');
  eq((await W.fetch(req('/admin/beta', { uid: 'nobody', on: true }), env)).status, 404);
  eq((await (await W.fetch(req('/admin/beta', { uid: 'u1', on: true }), env)).json()).studioBeta, true);
  const me = await (await W.fetch(req('/me', null, 'user'), env)).json(); eq([me.beta, me.student, me.credits, me.tplSoon.includes('boxing')], [true, true, 0, true]);
  eq((await W.fetch(req('/admin/credits', { uid: 'u1', amount: 500, note: 'бета' }, 'user'), env)).status, 403);
  eq((await (await W.fetch(req('/admin/credits', { uid: 'u1', amount: 500, note: 'бета' }), env)).json()).credits, 500);
  eq((await (await W.fetch(req('/admin/credits?uid=u1'), env)).json()).credits, 500);
  eq((await W.fetch(req('/admin/credits', { uid: 'u1', amount: -600 }), env)).status, 400, 'в минус нельзя');
  eq(Object.keys(store).filter((k) => k.startsWith('studio_credit_log/')).length, 1);
  eq((await W.fetch(req('/jobs', { ...JOB, tpl: 'boxing' }, 'user'), env)).status, 409, 'лица — «Скоро»');
  eq((await W.fetch(req('/jobs', JOB, 'user'), env)).status, 200);
  put('students/u1', { ...store['students/u1'].data, status: 'blocked' }); eq((await W.fetch(req('/me', null, 'user'), env)).status, 403, 'заблокированному закрыто');
});

await t('дата открытия: /public/status без входа, ставит только админ', async () => {
  reset({ OPEN: '0' }); eq(await (await W.fetch(req('/public/status', null, null), env)).json(), { open: false, mode: 'closed', openDate: null });
  eq((await W.fetch(req('/admin/open-date', { date: '2027-01-15' }, 'user'), env)).status, 403);
  eq((await W.fetch(req('/admin/open-date', { date: '15.01' }), env)).status, 400);
  eq((await W.fetch(req('/admin/open-date', { date: '2027-01-15' }), env)).status, 200);
  eq((await (await W.fetch(req('/public/status', null, null), env)).json()).openDate, '2027-01-15');
});

await t('открытие ученикам: OPEN=students — ученик курса входит, чужой и заблокированный нет; /public/status', async () => {
  reset({ OPEN: 'students' }); put('students/s1', { status: 'active' }); put('studio_users/s1', { credits: 1000 });
  const me = await (await W.fetch(req('/me', null, 'stu'), env)).json(); eq([me.student, me.markup], [true, 1.3]);
  eq((await W.fetch(req('/me', null, 'user'), env)).status, 403, 'не ученик');
  eq((await W.fetch(req('/jobs', { ...JOB, model: 'seed2' }, 'stu'), env)).status, 200);
  put('students/s1', { status: 'blocked' }); eq((await W.fetch(req('/me', null, 'stu'), env)).status, 403, 'заблокирован');
  eq(await (await W.fetch(req('/public/status', null, null), env)).json(), { open: true, mode: 'students', openDate: null });
});

await t('оплата MBank: заявка → админ подтверждает → кредиты; повтор не начисляет; ученику без бонуса; Telegram', async () => {
  reset({ OPEN: 'students' }); put('students/s1', { status: 'active', name: 'Айбек Тест', email: 'aibek@alievai.com' });
  const cfg = await (await W.fetch(req('/pay/config', null, 'stu'), env)).json(); eq(cfg.packs.p1500.credits, 1500, 'ученику без бонуса');
  eq((await W.fetch(req('/pay/manual', { pack: 'p999' }, 'stu'), env)).status, 400);
  const o = await (await W.fetch(req('/pay/manual', { pack: 'p1500' }, 'stu'), env)).json(); eq([o.amount, o.credits, o.code, cfg.code], [1500, 1500, 'ST-S1', 'ST-S1']);
  if (!tg.some((x) => /MBank: 1500 сом/.test(x))) throw new Error('нет оповещения');
  if (!tg.some((x) => /\/dubai → Заявки → Пополнение: https:\/\/alievai\.com\/dubai#topups/.test(x))) throw new Error('нет ссылки на /dubai в оповещении');
  eq((await W.fetch(req('/admin/pay/confirm', { order: o.order }, 'stu'), env)).status, 403, 'не админ');
  { const l = (await (await W.fetch(req('/admin/payments'), env)).json()).list; eq([l.length, l[0].name], [1, 'Айбек Тест'], 'имя из карточки'); }
  eq((await (await W.fetch(req('/admin/pay/confirm', { order: o.order }), env)).json()).credited, 1500); eq(cr('s1'), 1500);
  eq((await W.fetch(req('/admin/pay/confirm', { order: o.order }), env)).status, 409, 'второй раз нельзя'); eq(cr('s1'), 1500);
  eq(store[`studio_users/s1/history/${o.order}`].data.kind, 'topup');
  eq((await (await W.fetch(req('/pay/my', null, 'stu'), env)).json()).list[0].status, 'paid');
  // возврат денег (вручную в MBank) → кредиты обратно, сколько осталось
  put('studio_users/s1', { credits: 1200 });
  eq((await (await W.fetch(req('/admin/pay/refund', { order: o.order, note: 'передумал' }), env)).json()).creditsTaken, 1200); eq(cr('s1'), 0);
  eq(store[`studio_payments/${o.order}`].data.status, 'refunded');
  // отклонить; не больше 3 заявок в ожидании
  const d = await (await W.fetch(req('/pay/manual', { pack: 'p500' }, 'stu'), env)).json();
  eq((await W.fetch(req('/admin/pay/decline', { order: d.order }), env)).status, 200); eq(cr('s1'), 0);
  for (let i = 0; i < 3; i++) await W.fetch(req('/pay/manual', { pack: 'p500' }, 'stu'), env);
  eq((await W.fetch(req('/pay/manual', { pack: 'p500' }, 'stu'), env)).status, 429);
  reset(); eq((await (await W.fetch(req('/pay/config', null, 'user'), env)).json()).packs.p1500.credits, 1575, 'обычному +5 %');
});

await t('QR MBank: админ загружает, клиент видит только с входом; по /m/private/ не отдаётся', async () => {
  reset();
  eq((await W.fetch(req('/admin/mbank', { to: 'Айбек А.', image: IMG }, 'user'), env)).status, 403);
  eq((await W.fetch(req('/pay/qr', null, 'user'), env)).status, 404);
  eq((await W.fetch(req('/admin/mbank', { to: 'Айбек А.', image: IMG }), env)).status, 200);
  const c = await (await W.fetch(req('/pay/config', null, 'user'), env)).json(); eq(c.mbank, { to: 'Айбек А.', acc: '', qr: true });
  eq((await W.fetch(req('/pay/qr', null, 'user'), env)).status, 200);
  eq((await W.fetch(req('/pay/qr', null, null), env)).status, 401);
  eq((await W.fetch(req('/m/private/mbank-qr', null, null), env)).status, 404);
});

await t('лимиты: DAY_JOBS роликов в сутки на человека (если задан), дневной расход студии, пауза при балансе BytePlus < $5; админу можно', async () => {
  reset({ DAY_JOBS: '2' }); put('studio_users/u1', { credits: 5000 });
  eq((await W.fetch(req('/jobs', JOB, 'user'), env)).status, 200); eq((await W.fetch(req('/jobs', JOB, 'user'), env)).status, 200);
  const r = await W.fetch(req('/jobs', JOB, 'user'), env); eq(r.status, 429); eq((await r.json()).error, 'day_limit'); eq(calls.ark.length, 2);
  eq((await W.fetch(req('/jobs', JOB, 'admin'), env)).status, 200, 'админ');
  reset({ DAY_USD: '1' }); put('studio_users/u1', { credits: 5000 });   // Mini 15 с ≈ $1,2 > $1
  const c = await W.fetch(req('/jobs', JOB, 'user'), env); eq(c.status, 503); eq((await c.json()).error, 'day_cap'); eq(cr('u1'), 5000);
  if (!tg.some((x) => /дневной лимит/.test(x))) throw new Error('нет оповещения');
  reset(); put('studio_users/u1', { credits: 5000 }); put('studio_meta/byteplus', { budgetUsd: 50, month: new Date(Date.now() + 6 * 3600e3).toISOString().slice(0, 7), monthUsd: 46 });
  const p = await W.fetch(req('/jobs', JOB, 'user'), env); eq(p.status, 503); eq((await p.json()).error, 'paused'); eq(cr('u1'), 5000);
  reset(); put('studio_users/u1', { credits: 5000 }); await W.fetch(req('/jobs', JOB, 'user'), env);
  const k = Object.keys(store).find((x) => x.startsWith('studio_meta/spend-')); eq(store[k].data.jobs, 1); eq(store['studio_users/u1'].data.dayJobs, 1);
  // 80 % дневного лимита → одно сообщение в Telegram
  reset({ DAY_USD: '1.4' }); put('studio_users/u1', { credits: 5000 }); tg.length = 0;
  eq((await W.fetch(req('/jobs', JOB, 'user'), env)).status, 200);
  if (tg.filter((x) => /80 %/.test(x)).length !== 1) throw new Error('нет сообщения 80 %: ' + tg.join(' | '));
  const k2 = Object.keys(store).find((x) => x.startsWith('studio_meta/spend-')); eq(store[k2].data.warn80, true);
});

await t('27.12 лимита роликов на человека нет (DAY_JOBS 0 или не задан); лимит с одного IP остаётся', async () => {
  const day = new Date(Date.now() + 6 * 3600e3).toISOString().slice(0, 10);
  for (const v of ['0', undefined]) {
    reset({ DAY_JOBS: v }); put('studio_users/u1', { credits: 5000, dayKey: day, dayJobs: 25 });
    eq((await W.fetch(req('/jobs', JOB, 'user'), env)).status, 200, 'DAY_JOBS=' + v); eq(store['studio_users/u1'].data.dayJobs, 26);
  }
  reset({ DAY_JOBS: '0', JOBS_IP_DAY: '1' }); put('studio_users/u1', { credits: 5000 });
  eq((await W.fetch(req('/jobs', JOB, 'user'), env)).status, 200);
  const r = await W.fetch(req('/jobs', JOB, 'user'), env); eq(r.status, 429); eq(await r.json(), { error: 'day_limit', limit: 1, used: 1 });
});

await t('27.12 без кредитов ролик не запускается; 5 запусков разом при балансе на один → один ролик, баланс не в минусе', async () => {
  reset({ DAY_JOBS: '0' }); put('studio_users/u1', { credits: 0 });
  eq((await W.fetch(req('/jobs', JOB, 'user'), env)).status, 402); eq(calls.ark.length, 0);
  reset({ DAY_JOBS: '0' }); put('studio_users/u1', { credits: 5000 }); await W.fetch(req('/jobs', JOB, 'user'), env); const price = 5000 - cr('u1');
  if (!(price > 0)) throw new Error('нет цены');
  reset({ DAY_JOBS: '0' }); put('studio_users/u1', { credits: price });
  const st = (await Promise.all(Array.from({ length: 5 }, () => W.fetch(req('/jobs', JOB, 'user'), env)))).map((r) => r.status);
  eq(st.filter((x) => x === 200).length, 1, st.join()); eq(st.filter((x) => x === 402).length, 4, st.join()); eq(cr('u1'), 0); eq(calls.ark.length, 1);
});

await t('главная: просмотры и повторы шаблонов; витрина только с согласия автора ролика; админ может скрыть', async () => {
  reset(); put('studio_users/u1', { credits: 1000 });
  await W.fetch(req('/stats/tpl-view', { tpl: 'homeland' }, 'user'), env); await W.fetch(req('/stats/tpl-view', { tpl: 'homeland' }, 'user'), env);
  await W.fetch(req('/jobs', { ...JOB, tpl: 'homeland' }, 'user'), env);
  eq([store['studio_meta/tplstats'].data['views.homeland'], store['studio_meta/tplstats'].data['uses.homeland']], [2, 1]);
  eq((await W.fetch(req('/public/trending', null, null), env)).status, 200);
  put('studio_users/u1/jobs/j1', { uid: 'u1', status: 'succeeded', videoKey: 'v/u1/j1.mp4', title: 'Путешествие', tpl: 'homeland' });
  put('studio_users/admin1/jobs/j2', { uid: 'admin1', status: 'succeeded', videoKey: 'v/a/j2.mp4' });
  eq((await (await W.fetch(req('/public/showcase', null, null), env)).json()).list.length, 0, 'пока не отмечен — не видно');
  eq((await W.fetch(req('/jobs/j2/showcase', { on: true, name: 'Айжан' }, 'user'), env)).status, 404, 'чужой ролик нельзя');
  eq((await W.fetch(req('/jobs/j1/showcase', { on: true, name: '' }, 'user'), env)).status, 400, 'нужно имя');
  eq((await W.fetch(req('/jobs/j1/showcase', { on: true, name: 'Айжан' }, 'user'), env)).status, 200);
  const l = (await (await W.fetch(req('/public/showcase', null, null), env)).json()).list; eq([l.length, l[0].name, l[0].video], [1, 'Айжан', '/m/v/u1/j1.mp4']);
  await W.fetch(req('/public/showcase/view', { id: 'j1' }, null), env); eq(store['studio_showcase/j1'].data.views, 1);
  eq(Object.keys(store).some((k) => k.startsWith('studio_consents/u1-show-j1')), true);
  eq((await W.fetch(req('/admin/showcase', { id: 'j1', hidden: true }, 'user'), env)).status, 403);
  await W.fetch(req('/admin/showcase', { id: 'j1', hidden: true }), env); eq((await (await W.fetch(req('/public/showcase', null, null), env)).json()).list.length, 0, 'скрыт админом');
  await W.fetch(req('/admin/showcase', { id: 'j1', hidden: false }), env);
  await W.fetch(req('/jobs/j1/showcase', { on: false }, 'user'), env); eq((await (await W.fetch(req('/public/showcase', null, null), env)).json()).list.length, 0, 'автор убрал');
});

await t('мультяшные шаблоны без Kling: реальное фото (Haiku) → сразу сообщение, генерация не запускается; нарисованный — запускается', async () => {
  reset(); put('studio_users/u1', { credits: 1000 });
  claudeReply = verdict({ real_person: true });
  const c = await (await W.fetch(req('/check-photo', { image: IMG, tpl: 'homeland' }, 'user'), env)).json(); eq([c.real, /реальное фото/.test(c.reason)], [true, true]);
  eq((await (await W.fetch(req('/check-photo', { image: IMG, tpl: 'boxing' }, 'user'), env)).json()).checked, false, 'не мультяшный шаблон не проверяем');
  const r = await W.fetch(req('/jobs', { ...JOB, tpl: 'homeland' }, 'user'), env); eq(r.status, 422); eq((await r.json()).error, 'real_photo'); eq(cr('u1'), 1000); eq(calls.ark.length, 0);
  claudeReply = PASS;   // нарисованный герой (ответ без real_person) → идёт дальше
  eq((await W.fetch(req('/jobs', { ...JOB, tpl: 'homeland' }, 'user'), env)).status, 200);
  reset({ KLING_API_KEY: 'k' }); put('studio_users/u1', { credits: 1000 }); claudeReply = verdict({ real_person: true });
  eq((await (await W.fetch(req('/check-photo', { image: IMG, tpl: 'homeland' }, 'user'), env)).json()).real, false, 'с Kling реальные фото можно');
});

await t('Профиль: /me отдаёт имя из кабинета, /me/history — только пополнения, новые сверху', async () => {
  reset(); put('studio_users/u1', { credits: 100 }); put('students/u1', { name: 'Айбек', status: 'active' });
  put('studio_users/u1/history/a', { kind: 'topup', credits: 1575, amount: 1500, at: '2026-12-10T10:00:00Z' });
  put('studio_users/u1/history/b', { kind: 'generation', credits: -299, at: '2026-12-11T10:00:00Z' });
  put('studio_users/u1/history/c', { kind: 'admin_credit', credits: 500, at: '2026-12-12T10:00:00Z' });
  eq((await (await W.fetch(req('/me', null, 'user'), env)).json()).name, 'Айбек');
  const h = await (await W.fetch(req('/me/history', null, 'user'), env)).json(); eq(h.list.map((x) => x.kind), ['admin_credit', 'topup']);
});
await t('Резюме /cv/ai: 9 кр., разбор PDF уходит в Claude документом, сбой → возврат, админу бесплатно', async () => {
  const CVR = { name: 'Анна', title: 'Бухгалтер', email: '', phone: '', city: 'Бишкек', link: '', about: 'x', skills: 'Excel', ach: '', exp: [{ role: 'Бухгалтер', comp: 'ОсОО «А»', years: '2020 — сейчас', desc: 'вела учёт' }], edu: [], langs: [] };
  reset(); put('studio_users/u1', { credits: 20 });
  claudeReply = () => Response.json({ stop_reason: 'end_turn', usage: { input_tokens: 3000, output_tokens: 800 }, content: [{ type: 'text', text: JSON.stringify(CVR) }] });
  const r = await W.fetch(req('/cv/ai', { mode: 'parse', lang: 'ky', file: 'data:application/pdf;base64,JVBERi0=' }, 'user'), env); eq(r.status, 200);
  const j = await r.json(); eq([j.cv.name, j.charged, j.credits, cr('u1')], ['Анна', 9, 11, 11]);
  const body = calls.claude.at(-1).body; eq(body.messages[0].content[0].type, 'document'); eq(/Kyrgyz/.test(body.system), true);
  eq((await W.fetch(req('/cv/ai', { mode: 'parse', lang: 'ru' }, 'user'), env)).status, 400, 'пусто → 400 без списания'); eq(cr('u1'), 11);
  claudeReply = () => Response.json({ error: { message: 'overloaded' } }, { status: 529 });
  put('studio_users/u1', { credits: 40 }); eq((await W.fetch(req('/cv/ai', { mode: 'improve', lang: 'en', cv: CVR }, 'user'), env)).status, 502); eq(cr('u1'), 40, 'сбой Claude → кредиты вернулись');
  put('studio_users/u1', { credits: 5 }); eq((await W.fetch(req('/cv/ai', { mode: 'parse', text: 'Анна' }, 'user'), env)).status, 402);
  reset(); put('studio_users/admin1', { credits: 0 });
  claudeReply = () => Response.json({ stop_reason: 'end_turn', usage: { input_tokens: 10, output_tokens: 10 }, content: [{ type: 'text', text: JSON.stringify(CVR) }] });
  const a = await (await W.fetch(req('/cv/ai', { mode: 'parse', text: 'Анна, бухгалтер' }, 'admin'), env)).json(); eq([a.charged, a.cv.title], [0, 'Бухгалтер']);
});
await t('Резюме: цены в настройках, письмо 29, под вакансию 49, PDF стиля 49 один раз, админу бесплатно', async () => {
  const CVR = { name: 'Анна', title: 'Бухгалтер', email: '', phone: '', city: '', link: '', about: '', skills: '', ach: '', exp: [], edu: [], langs: [] };
  reset(); put('studio_users/u1', { credits: 200 });
  let p = await (await W.fetch(req('/cv/prices', undefined, 'user'), env)).json();
  eq([p.prices.parse, p.prices.improve, p.prices.letter, p.prices.tailor, p.prices.pdf, p.unlocked.length], [9, 29, 29, 49, 49, 0]);
  eq((await W.fetch(req('/admin/cv-prices', { pdf: 39 }, 'user'), env)).status, 403, 'цены меняет только админ');
  eq((await W.fetch(req('/admin/cv-prices', { pdf: -5 }, 'admin'), env)).status, 400);
  const a = await (await W.fetch(req('/admin/cv-prices', { pdf: 39, letter: 25 }, 'admin'), env)).json(); eq([a.prices.pdf, a.prices.letter, a.prices.tailor], [39, 25, 49]);
  // PDF платного стиля: 39 кр. один раз, повторно бесплатно
  let r = await (await W.fetch(req('/cv/unlock', { style: 'fru' }, 'user'), env)).json(); eq([r.charged, cr('u1')], [39, 161]);
  r = await (await W.fetch(req('/cv/unlock', { style: 'fru' }, 'user'), env)).json(); eq([r.charged, cr('u1')], [0, 161]);
  p = await (await W.fetch(req('/cv/prices', undefined, 'user'), env)).json(); eq(p.unlocked, ['fru']);
  // письмо: своя схема, вакансия уходит в запрос
  claudeReply = () => Response.json({ stop_reason: 'end_turn', usage: { input_tokens: 100, output_tokens: 100 }, content: [{ type: 'text', text: JSON.stringify({ subject: 'Отклик', body: 'Здравствуйте' }) }] });
  r = await (await W.fetch(req('/cv/ai', { mode: 'letter', lang: 'ru', cv: CVR, vacancy: 'Бухгалтер в Dubai' }, 'user'), env)).json();
  eq([r.letter.subject, r.charged, cr('u1')], ['Отклик', 25, 136]);
  let body = calls.claude.at(-1).body; eq(body.output_config.format.schema.required, ['subject', 'body']); eq(/Dubai/.test(body.messages[0].content[0].text), true);
  // под вакансию: без текста вакансии — 400 без списания; с ним — 49
  eq((await W.fetch(req('/cv/ai', { mode: 'tailor', cv: CVR }, 'user'), env)).status, 400); eq(cr('u1'), 136);
  claudeReply = () => Response.json({ stop_reason: 'end_turn', usage: { input_tokens: 100, output_tokens: 100 }, content: [{ type: 'text', text: JSON.stringify(CVR) }] });
  r = await (await W.fetch(req('/cv/ai', { mode: 'tailor', cv: CVR, vacancy: 'Главный бухгалтер' }, 'user'), env)).json(); eq([r.charged, cr('u1')], [49, 87]);
  eq(/vacancy/i.test(calls.claude.at(-1).body.system), true);
  // админ: всё бесплатно
  put('studio_users/admin1', { credits: 0 });
  r = await (await W.fetch(req('/cv/unlock', { style: 'neon' }, 'admin'), env)).json(); eq(r.charged, 0);
  r = await (await W.fetch(req('/cv/ai', { mode: 'tailor', cv: CVR, vacancy: 'x' }, 'admin'), env)).json(); eq(r.charged, 0);
});
await t('18.12 списания только по балансу на сервере: цена и баланс из браузера не учитываются; двойной клик «Резюме» списывает один раз', async () => {
  reset(); put('studio_users/u1', { credits: 100 });
  // два одновременных «Скачать PDF» одного стиля → списано один раз
  const [a, b] = await Promise.all([W.fetch(req('/cv/unlock', { style: 'fru' }, 'user'), env), W.fetch(req('/cv/unlock', { style: 'fru' }, 'user'), env)]);
  const ra = await a.json(), rb = await b.json();
  eq([ra.charged + rb.charged, cr('u1')], [49, 51]);
  // клиент присылает свою «цену» и «баланс» — сервер их игнорирует
  const r = await W.fetch(req('/cv/ai', { mode: 'letter', lang: 'ru', cv: { name: 'A' }, price: 0, credits: 99999, charged: 0 }, 'user'), env);
  eq(cr('u1') <= 51, true);
  put('studio_users/u1', { credits: 5 });
  const j = await W.fetch(req('/cv/unlock', { style: 'neon', price: 0, credits: 99999 }, 'user'), env);
  eq([j.status, cr('u1')], [402, 5], 'мало кредитов на сервере → 402, ничего не списано');
});
await t('бюджет BytePlus: админ ставит лимит и «уже потрачено», /me показывает остаток; новый месяц — счёт с нуля', async () => {
  reset(); put('studio_meta/byteplus', { budgetUsd: 50, month: '2026-11', monthUsd: 49, alertedMonth: '2026-11' });
  eq((await (await W.fetch(req('/me'), env)).json()).byteplus.leftUsd, 50, 'прошлый месяц не считается');
  eq((await W.fetch(req('/admin/byteplus-budget', { usd: 60, spent: 12.5 }, 'user'), env)).status, 403);
  const r = await (await W.fetch(req('/admin/byteplus-budget', { usd: 60, spent: 12.5 }), env)).json(); eq([r.byteplus.budget, r.byteplus.used, r.byteplus.left], [60, 12.5, 47.5]);
  const me = (await (await W.fetch(req('/me'), env)).json()).byteplus; eq([me.budgetUsd, me.monthUsd, me.leftUsd], [60, 12.5, 47.5]);
  await W.fetch(req('/admin/byteplus-budget', { usd: 70 }), env); eq(store['studio_meta/byteplus'].data.monthUsd, 12.5, 'без spent — потраченное сохраняется');
});
await t('Telegram: без TG_CHAT_ID чат находится сам по /start (getUpdates), подтверждение и оповещения идут туда', async () => {
  reset({ TG_CHAT_ID: undefined, OPEN: '0' });
  await W.scheduled({}, env, {}); eq(store['studio_meta/tg'], undefined); eq(tg.length, 0);
  eq((await (await W.fetch(new Request('https://x/health'), env)).json()).tg, 'wait_start');
  tgUpdates = [{ update_id: 1, message: { chat: { id: -100, type: 'group' }, text: '/start' } }, { update_id: 2, message: { chat: { id: 777, type: 'private' }, from: { first_name: 'Aibek' }, text: '/start' } }];
  await W.scheduled({}, env, {}); eq(store['studio_meta/tg'].data.chatId, '777'); eq(calls.tgTo, ['777']); eq(/подключены/.test(tg[0]), true);
  const n = calls.tgUpd; await W.scheduled({}, env, {}); eq(calls.tgUpd, n, 'чат найден — getUpdates больше не дёргаем');
  eq((await (await W.fetch(new Request('https://x/health'), env)).json()).tg, 'ok');
});

await t('устройства: 1-е ок, sessionId, место и история записаны, город из cf', async () => {
  reset({ OPEN: '0' }); put('students/s1', { status: 'active', name: 'Айгерим' });
  const rq = req('/auth/login', { sid: 'A1', k: 'kIPHONE', os: 'iPhone', br: 'Safari' }, 'stu'); Object.defineProperty(rq, 'cf', { value: { city: 'Bishkek', country: 'KG' } });
  const j = await (await W.fetch(rq, env)).json(); eq([j.ok, j.warn, j.n, j.max], [true, false, 1, 2]);
  const d = store['students/s1'].data; eq(d.sessionId, 'A1'); eq(d.sessionDev, 'kIPHONE'); eq(d.slots.length, 1); eq(d.slots[0].t, 'phone'); eq(d.devices[0].k, 'kIPHONE'); eq(d.lastLogin.city, 'Bishkek'); eq(d.status, 'active');
});
await t('устройства: тот же телефон (другой браузер/приватный режим = тот же ключ) — одно место', async () => {
  reset({ OPEN: '0' }); put('students/s1', { status: 'active' });
  for (const sid of ['A1', 'A2', 'A3', 'A4']) { const j = await (await W.fetch(req('/auth/login', { sid, k: 'kIPHONE', os: 'iPhone', br: 'Chrome' }, 'stu'), env)).json(); eq([j.ok, j.warn], [true, false]); }
  eq(store['students/s1'].data.sessionId, 'A4'); eq(store['students/s1'].data.slots.length, 1); eq(store['students/s1'].data.devices[0].n, 4);
  eq(mod.mergeDevices([{ k: 'a', first: new Date().toISOString(), last: new Date().toISOString() }], { k: 'b' }, {})[1].last instanceof Date, true, 'даты остаются датами');
  eq(mod.slotStep([{ k: 'a', first: new Date().toISOString(), last: new Date().toISOString() }], { k: 'b' }, {}).slots[0].first instanceof Date, true);
  eq([mod.devType('', 'Android'), mod.devType('', 'iPad'), mod.devType('', 'Mac'), mod.devType('pc', 'iPhone')], ['phone', 'tablet', 'pc', 'pc']);
});
await t('устройства: 2-е → warn (последнее место); 3-е → limit без блока + Telegram раз в 30 мин; свои 2 входят дальше', async () => {
  reset({ OPEN: '0' }); put('students/s1', { status: 'active', name: 'Айгерим' });
  await W.fetch(req('/auth/login', { sid: 'A', k: 'k1', os: 'iPhone', br: 'Safari' }, 'stu'), env);
  let j = await (await W.fetch(req('/auth/login', { sid: 'B', k: 'k2', os: 'Windows', br: 'Chrome' }, 'stu'), env)).json(); eq([j.ok, j.warn, j.n], [true, true, 2]);
  const rq = req('/auth/login', { sid: 'C', k: 'k3', os: 'Android', br: 'Chrome' }, 'stu'); Object.defineProperty(rq, 'cf', { value: { city: 'Osh', country: 'KG' } });
  j = await (await W.fetch(rq, env)).json(); eq([j.limit, j.max, j.devices.length], [true, 2, 2]); eq(j.devices.map((x) => x.t), ['phone', 'pc']);
  let d = store['students/s1'].data; eq([d.status, d.sessionId, d.blockAuto, d.slots.length], ['active', 'B', undefined, 2], 'не блок, сессия на ноутбуке цела');
  eq(d.limitLog[0].k, 'k3'); eq(d.limitLog[0].city, 'Osh');
  eq(tg.length, 1); eq(/Айгерим/.test(tg[0]) && /aigerim@alievacademy.com/.test(tg[0]) && /3-го устройства/.test(tg[0]) && /Android · Chrome \(Osh\)/.test(tg[0]) && /iPhone · Safari/.test(tg[0]) && /передача аккаунта/.test(tg[0]), true);
  j = await (await W.fetch(req('/auth/login', { sid: 'D', k: 'k4', os: 'Linux', br: 'Firefox' }, 'stu'), env)).json(); eq(j.limit, true);
  eq(tg.length, 1, 'вторую попытку в течение 30 мин в Telegram не шлём'); eq(store['students/s1'].data.limitLog.length, 2);
  store['students/s1'].data.limitTgAt = new Date(Date.now() - 31 * 60e3).toISOString();
  await W.fetch(req('/auth/login', { sid: 'E', k: 'k3', os: 'Android', br: 'Chrome' }, 'stu'), env); eq(tg.length, 2, 'через 30 мин — снова');
  j = await (await W.fetch(req('/auth/login', { sid: 'F', k: 'k1', os: 'iPhone', br: 'Safari' }, 'stu'), env)).json(); eq([j.ok, j.warn], [true, false], 'свой телефон входит');
});
await t('устройства: «Выйти на этом устройстве» — освобождает место; только из активной сессии; своё → sessionId out', async () => {
  reset({ OPEN: '0' }); put('students/s1', { status: 'active' });
  await W.fetch(req('/auth/login', { sid: 'A', k: 'k1', os: 'iPhone', br: 'Safari' }, 'stu'), env);
  await W.fetch(req('/auth/login', { sid: 'B', k: 'k2', os: 'Mac', br: 'Chrome' }, 'stu'), env);
  eq((await W.fetch(req('/auth/release', { sid: 'A', k: 'k2' }, 'stu'), env)).status, 409, 'старая сессия не может');
  let j = await (await W.fetch(req('/auth/release', { sid: 'B', k: 'k1' }, 'stu'), env)).json(); eq([j.ok, j.self, j.devices.length], [true, false, 1]);
  let d = store['students/s1'].data; eq([d.slots.length, d.sessionId, d.releaseLog[0].k], [1, 'B', 'k1']);
  j = await (await W.fetch(req('/auth/login', { sid: 'C', k: 'k3', os: 'Android', br: 'Chrome' }, 'stu'), env)).json(); eq([j.ok, j.warn], [true, true], 'место освободилось — новый телефон входит');
  j = await (await W.fetch(req('/auth/release', { sid: 'C', k: 'k3' }, 'stu'), env)).json(); eq([j.ok, j.self], [true, true]);
  d = store['students/s1'].data; eq([d.sessionId, d.slots.length], ['out', 1]);
  eq((await (await W.fetch(req('/auth/check?sid=C', null, 'stu'), env)).json()).out, true);
  eq((await W.fetch(req('/auth/release', { sid: '', k: '' }, 'stu'), env)).status, 400);
  eq((await W.fetch(req('/auth/release', { sid: 'X', k: 'k1' }, 'user'), env)).status, 404);
});
await t('устройства: сброс админом (slots пуст) — снова 2 места; заблокированный не входит', async () => {
  reset({ OPEN: '0' }); put('students/s1', { status: 'active', slots: [{ k: 'k1', os: 'iPhone' }, { k: 'k2', os: 'Mac' }] });
  eq((await (await W.fetch(req('/auth/login', { sid: 'C', k: 'k3', os: 'Mac', br: 'Safari' }, 'stu'), env)).json()).limit, true);
  delete store['students/s1'].data.slots;
  const j = await (await W.fetch(req('/auth/login', { sid: 'C', k: 'k3', os: 'Mac', br: 'Safari' }, 'stu'), env)).json(); eq([j.ok, j.n], [true, 1]);
  put('students/s1', { status: 'blocked', blockReason: 'x' });
  eq((await (await W.fetch(req('/auth/login', { sid: 'C', k: 'k3' }, 'stu'), env)).json()).blocked, true);
});
await t('один вход: /auth/check — kicked при чужом sessionId; админ и клиент без кабинета не считаются', async () => {
  reset({ OPEN: '0' }); put('students/s1', { status: 'active', sessionId: 'NEW' });
  eq((await (await W.fetch(req('/auth/check?sid=OLD', null, 'stu'), env)).json()).kicked, true);
  eq((await (await W.fetch(req('/auth/check?sid=NEW', null, 'stu'), env)).json()).kicked, false);
  eq((await (await W.fetch(req('/auth/login', { sid: 'X', k: 'k1' }, 'admin'), env)).json()).none, true);
  eq((await (await W.fetch(req('/auth/login', { sid: 'X', k: 'k1' }, 'user'), env)).json()).none, true);
  eq((await W.fetch(req('/auth/login', { sid: '', k: '' }, 'stu'), env)).status, 400);
});

await t('новые шаблоны 14.12 (19:00): черновик; фотореалистичные с лицом → Kling 3.0 Omni, мультяшные → Seedance (реальное фото 422), без фото — Seedance', async () => {
  reset({ OPEN: '1', KLING_API_KEY: 'k', KLING_FACES: 'on' }); put('studio_users/u1', { credits: 2000 });
  put('studio_prompts/lookbook', { prompt: 'PRIMARY PROMPT', byCount: { '0': 'NO PHOTO VARIANT', '2': '@Image1 wears the outfit from @Image2' } });
  put('studio_prompts/stadium', { prompt: '@Product (@Image1) emblem on a stadium' });
  const me = await (await W.fetch(req('/me', null, 'user'), env)).json();
  eq([me.tplDraft.includes('lookbook'), me.tplDraft.includes('brothers'), me.tplPhoto.lookbook, me.tplPhoto.witchwolf, me.tplPhoto.roof, me.tplDrawn.includes('witchwolf'), me.tplDrawn.includes('knitdoll')], [true, true, 'kling30o', 'kling30o', undefined, false, true]);
  put('studio_prompts/knitdoll', { prompt: 'KNIT PRIMARY PROMPT' });
  provReply = (url, opt) => opt.method === 'POST' ? Response.json({ code: 0, data: { id: 'kt1' } }) : new Response('?', { status: 500 });
  eq((await W.fetch(req('/jobs', { ...JOB, model: 'flash25', duration: 5, tpl: 'lookbook' }, 'user'), env)).status, 409, 'клиенту — черновик');
  eq(cr('u1'), 2000);
  eq((await (await W.fetch(req('/me', null), env)).json()).tplDraft.length, 0, 'админу открыто');
  let j = await (await W.fetch(req('/jobs', { ...JOB, model: 'flash25', duration: 5, tpl: 'lookbook', images: [IMG, IMG] }), env)).json();
  eq([j.jobs[0].model, calls.ark.length], ['kling30o', 0], 'лицо → Kling Omni, Seedance не трогаем');
  const kc = calls.prov.find((x) => x.method === 'POST' && /omni-video\/kling-3.0-omni/.test(x.url)); eq(kc.body.contents[0].text, '@image_1 wears the outfit from @image_2'); eq(kc.body.contents.filter((x) => x.type === 'refer_image').length, 2);
  Object.keys(store).filter((k) => k.includes('/jobs/')).forEach((k) => delete store[k]);
  j = await (await W.fetch(req('/jobs', { ...JOB, model: 'flash25', duration: 5, tpl: 'lookbook', images: [IMG] }), env)).json(); eq(j.jobs[0].model, 'kling30o', 'реальное фото на Kling — без проверки «реальный человек»');
  eq(calls.claude.some((c) => /real_person/.test(JSON.stringify(c))), false);
  claudeReply = () => Response.json({ content: [{ type: 'text', text: '{"real_person":true}' }], usage: { input_tokens: 10, output_tokens: 5 } });
  const rr = await W.fetch(req('/jobs', { ...JOB, model: 'flash25', duration: 5, tpl: 'knitdoll', images: [IMG] }), env); if (rr.status !== 422) throw new Error(await rr.text()); eq((await rr.json()).error, 'real_photo');
  claudeReply = PASS;
  Object.keys(store).filter((k) => k.includes('/jobs/')).forEach((k) => delete store[k]);   // лимит 4 активных ролика
  j = await (await W.fetch(req('/jobs', { ...JOB, model: 'flash25', duration: 5, tpl: 'stadium', images: [IMG] }), env)).json(); eq(j.jobs[0].model, 'flash25', 'логотип — Seedance');
  j = await (await W.fetch(req('/jobs', { ...JOB, model: 'flash25', duration: 5, tpl: 'lookbook', images: [] }), env)).json(); eq(j.jobs[0].model, 'flash25'); eq(calls.ark.pop().content[0].text, 'NO PHOTO VARIANT');
  reset({ OPEN: '1', KLING_API_KEY: 'k', HF_TPL: 'on' }); eq((await (await W.fetch(req('/me', null, 'user'), env)).json()).tplDraft.length, 0, 'HF_TPL=on — всем');
  eq([mod.videoPrice('flash25', 5, false, '720p', '9:16'), mod.videoPrice('flash25', 5, true, '720p', '9:16'), mod.videoPrice('seed25', 15), mod.videoPrice('seed25', 15, true), mod.videoPrice('seed25', 10), mod.videoPrice('seed25', 10, true), mod.videoPrice('seed2', 20), mod.videoPrice('seed2', 20, true)],
    [109, 99, 439, 409, 299, 279, 389, 359]);
  eq([mod.videoPrice('kling30o', 5), mod.videoPrice('kling30o', 5, true), mod.videoPrice('kling30o', 15), mod.videoPrice('kling30o', 15, true)], [69, 59, 169, 149]);
});
await t('«Братья»: Kling 3.0 Omni по видео-образцу 1:1 10 с, 2 фото (реальные можно), цена как 15 с Omni; скрытый админом шаблон — клиенту 409', async () => {
  const keepHid = [...mod.TPL_HIDDEN_ALWAYS]; mod.TPL_HIDDEN_ALWAYS.length = 0;   // 14.12: «Братья» скрыт всегда — механику проверяем без этого
  reset({ OPEN: '1', HF_TPL: 'on', KLING_API_KEY: 'k' }); put('studio_users/u1', { credits: 2000 });
  provReply = (url, opt) => opt.method === 'POST' ? Response.json({ code: 0, data: { task_id: 'lt1' } }) : new Response('?', { status: 500 });
  put('studio_prompts/brothers', { prompt: 'Recreate REF_VIDEO exactly: @Image1 younger, @Image2 older' });
  const j = await (await W.fetch(req('/jobs', { ...JOB, model: 'flash25', duration: 5, tpl: 'brothers', images: [IMG, IMG], consent: true }, 'user'), env)).json(); if (!j.jobs) throw new Error(JSON.stringify(j));
  const a = calls.prov.find((x) => x.method === 'POST' && /v1\/videos\/omni-video/.test(x.url)).body;
  eq([a.model_name, a.duration, a.aspect_ratio, a.sound, a.video_list[0].keep_original_sound, j.jobs[0].model, j.jobs[0].credits, j.jobs[0].credits], ['kling-v3-omni', '10', '1:1', 'off', 'yes', 'kling30o', mod.videoPrice('kling30o', 11.25), 139]);
  eq([a.prompt, a.video_list[0].video_url, a.image_list.length], ['Recreate <<<video_1>>> exactly: <<<image_1>>> younger, <<<image_2>>> older', 'https://studio.example/m/tpl/brothers-ref.mp4', 2]);
  eq([mod.klingUnitsFor('kling30o', 11.25, 1, false), mod.videoPrice('kling30o', 11.25, true)], [9, 119]); claudeReply = PASS;
  eq((await W.fetch(req('/admin/tpl-hide', { id: 'brothers', hidden: true }, 'user'), env)).status, 403);
  eq((await (await W.fetch(req('/admin/tpl-hide', { id: 'brothers', hidden: true }), env)).json()).hidden, ['brothers']);
  eq((await (await W.fetch(req('/me', null, 'user'), env)).json()).tplHidden, ['brothers']);
  Object.keys(store).filter((k) => k.includes('/jobs/')).forEach((k) => delete store[k]);
  eq((await W.fetch(req('/jobs', { ...JOB, tpl: 'brothers', images: [IMG, IMG], consent: true }, 'user'), env)).status, 409, 'скрыт — клиенту нельзя');
  await W.fetch(req('/admin/tpl-hide', { id: 'brothers', hidden: false }), env); eq((await (await W.fetch(req('/me', null, 'user'), env)).json()).tplHidden, []);
  mod.TPL_HIDDEN_ALWAYS.push(...keepHid);   // решение автора 14.12: «Братья» скрыт без кнопки админа
  eq((await (await W.fetch(req('/me', null, 'user'), env)).json()).tplHidden, ['brothers']);
  eq((await W.fetch(req('/jobs', { ...JOB, tpl: 'brothers', images: [IMG, IMG], consent: true }, 'user'), env)).status, 409, '«Братья» скрыт всегда');
});
await t('перенос движения (16.12): 5 шаблонов по видео автора — Kling Omni 9:16 10 с, звук образца; клиенту черновик до MOTION_TPL=on', async () => {
  reset({ OPEN: '1', HF_TPL: 'on', KLING_API_KEY: 'k' }); put('studio_users/u1', { credits: 2000 });
  provReply = (url, opt) => opt.method === 'POST' ? Response.json({ code: 0, data: { task_id: 'lt2' } }) : new Response('?', { status: 500 });
  put('studio_prompts/alpsdance', { prompt: 'Man image_1 and woman image_2 dance like REF_VIDEO' });
  eq((await (await W.fetch(req('/me', null, 'user'), env)).json()).draftTpl, []);
  eq((await W.fetch(req('/jobs', { ...JOB, tpl: 'alpsdance', images: [IMG, IMG], consent: true }, 'user'), env)).status, 409, 'клиенту пока нельзя');
  const j = await (await W.fetch(req('/jobs', { ...JOB, model: 'flash25', duration: 5, tpl: 'alpsdance', images: [IMG, IMG], consent: true }), env)).json(); if (!j.jobs) throw new Error(JSON.stringify(j));
  const a = calls.prov.find((x) => x.method === 'POST' && /v1\/videos\/omni-video/.test(x.url)).body;
  eq([a.duration, a.aspect_ratio, a.video_list[0].keep_original_sound, a.video_list[0].video_url, a.prompt, j.jobs[0].model], ['10', '9:16', 'yes', 'https://studio.example/m/tpl/alpsdance-ref.mp4', 'Man <<<image_1>>> and woman <<<image_2>>> dance like <<<video_1>>>', 'kling30o']);
  reset({ OPEN: '1', HF_TPL: 'on', KLING_API_KEY: 'k', MOTION_TPL: 'on' });
  eq((await (await W.fetch(req('/me', null, 'user'), env)).json()).draftTpl, ['alpsdance', 'battle', 'kidsfilm', 'celldance', 'carprank', 'lezginka', 'sparring', 'camodance', 'weddingdance', 'parkdance', 'grannydance', 'sirena', 'marbleface', 'palacepiano', 'toddance', 'fireice', 'indiadance', 'selfiedance', 'robedance'], 'MOTION_TPL=on — всем');
});
await t('промпты новых шаблонов: шифруются ключом /tplkey, cron пишет studio_prompts один раз на версию', async () => {
  reset();
  const jwk = (await (await W.fetch(req('/tplkey', null, null), env)).json()).jwk; eq([jwk.kty, jwk.d], ['RSA', undefined]);
  const pub = await crypto.subtle.importKey('jwk', jwk, { name: 'RSA-OAEP', hash: 'SHA-256' }, false, ['encrypt']);
  const ak = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, true, ['encrypt']), iv = crypto.getRandomValues(new Uint8Array(12)), b64 = (u) => Buffer.from(u).toString('base64');
  const plain = new TextEncoder().encode(JSON.stringify({ stadium: { prompt: 'S1', byCount: { '0': 'S0' } }, 'bad id!': { prompt: 'x' } }));
  env.__TPL_ENC = { k: b64(new Uint8Array(await crypto.subtle.encrypt({ name: 'RSA-OAEP' }, pub, await crypto.subtle.exportKey('raw', ak)))), iv: b64(iv),
    ct: b64(new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, ak, plain))) };
  const viv = crypto.getRandomValues(new Uint8Array(12));
  probeFiles = { 'ref.enc.json': { iv: b64(viv), ct: b64(new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: viv }, ak, new TextEncoder().encode('MP4DATA')))) } };
  env.__TPL_ENC.files = { 'tpl/brothers-ref.mp4': 'ref.enc.json', '../evil.mp4': 'ref.enc.json' };
  await W.scheduled({}, env, {});
  eq(new TextDecoder().decode(await r2Bytes('tpl/brothers-ref.mp4')), 'MP4DATA'); eq(await r2Bytes('../evil.mp4'), null);
  eq([store['studio_prompts/stadium'].data.prompt, store['studio_prompts/stadium'].data.byCount['0'], store['studio_meta/newtplseed'].data.n], ['S1', 'S0', 1]);
  store['studio_prompts/stadium'].data.prompt = 'edited'; await W.scheduled({}, env, {}); eq(store['studio_prompts/stadium'].data.prompt, 'edited', 'повторно не перезаписываем');
});

await t('English: «Notify me» — только номер → список ожидания, Telegram, без дублей; админка видит и отмечает', async () => {
  reset({ OPEN: '0' });
  eq(mod.enPhone('+971 50 123 4567'), '971501234567'); eq(mod.enPhone('00971501234567'), '971501234567'); eq(mod.enPhone('0501234567'), ''); eq(mod.enPhone('12345'), '');
  eq((await W.fetch(req('/course/notify-en', { phone: '050 123 4567' }, null), env)).status, 400, 'без кода страны');
  let r = await W.fetch(req('/course/notify-en', { phone: '+971 50 123 4567', lang: 'en' }, null), env); eq(r.status, 200);
  eq(store['en_waitlist/971501234567'].data.phone, '+971501234567'); eq(tg.length, 1); eq(/English/.test(tg[0]) && /\+971501234567/.test(tg[0]) && /Всего ждут: 1/.test(tg[0]), true);
  r = await (await W.fetch(req('/course/notify-en', { phone: '00971501234567' }, null), env)).json(); eq(r.already, true); eq(tg.length, 1, 'повтор без Telegram');
  eq((await W.fetch(req('/admin/course/en-waitlist', null, 'user'), env)).status, 403);
  const l = await (await W.fetch(req('/admin/course/en-waitlist', null, 'admin'), env)).json(); eq(l.list.map((x) => x.phone), ['+971501234567']);
  eq((await W.fetch(req('/admin/course/en-waitlist', { id: '971501234567', status: 'sent' }, 'admin'), env)).status, 200);
  eq(store['en_waitlist/971501234567'].data.status, 'sent');
});
await t('курс: заявка без входа → цена из plans, код, «Я оплатил» → Telegram, статус', async () => {
  reset({ OPEN: '0' }); put('plans/basic', { price: 4999 }); put('plans/group', { price: 43999, seatsLeft: 3 }); put('studio_meta/mbank', { to: 'Айбек А.', qr: true });
  const cfg = await (await W.fetch(req('/course/config', null, null), env)).json(); eq([cfg.plans.basic.price, cfg.plans.group.seatsLeft, cfg.mbank.qr], [4999, 3, true]);
  eq((await W.fetch(req('/course/order', { plan: 'basic', name: 'А', phone: '0555' }, null), env)).status, 400, 'плохие данные');
  const o = await (await W.fetch(req('/course/order', { plan: 'basic', name: 'Айгерим Т.', phone: '+996 555 123 456', amount: 1 }, null), env)).json();
  eq(o.amount, 4999, 'цена с сервера'); eq(/^AAL-/.test(o.code), true); eq(tg.length, 0, 'до «Я оплатил» в Telegram не пишем');
  eq((await W.fetch(req('/course/status?order=' + o.order + '&key=wrong', null, null), env)).status, 404, 'чужой ключ');
  let r = await (await W.fetch(req('/course/paid', { order: o.order, key: o.key }, null), env)).json(); eq(r.status, 'pending');
  await W.fetch(req('/course/paid', { order: o.order, key: o.key }, null), env); eq(tg.length, 1, 'повтор не дублирует');
  eq(/КУРС/.test(tg[0]) && /4999/.test(tg[0]) && /\+996555123456/.test(tg[0]) && tg[0].includes(o.code), true);
  r = await (await W.fetch(req(`/course/status?order=${o.order}&key=${o.key}`, null, null), env)).json(); eq([r.status, r.access], ['pending', undefined]);
});
await t('курс: подтверждение админом → оплачено, логин/пароль покупателю; «Мини-группа» → кредиты и −1 место', async () => {
  reset({ OPEN: '0' }); put('plans/group', { price: 43999, seatsLeft: 3 });
  const o = await (await W.fetch(req('/course/order', { plan: 'group', name: 'Бакыт', phone: '+996700111222' }, null), env)).json();
  await W.fetch(req('/course/paid', { order: o.order, key: o.key }, null), env);
  const l = await (await W.fetch(req('/admin/course-orders', null, 'admin'), env)).json(); eq(l.list.length, 1); eq(l.list[0].key, undefined, 'ключ админке не отдаём');
  eq((await W.fetch(req('/admin/course-orders', null, 'stu'), env)).status, 403);
  eq((await W.fetch(req('/admin/course/confirm', { order: o.order, uid: 'nouid' }, 'admin'), env)).status, 404, 'без ученика нельзя');
  put('students/s9', { email: 'bakyt@alievacademy.com', plan: 'group', unlockedModules: 3, status: 'active' });
  const c = await (await W.fetch(req('/admin/course/confirm', { order: o.order, uid: 's9', login: 'bakyt@alievacademy.com', password: 'Xy12345678ab' }, 'admin'), env)).json();
  eq([c.status, c.credits], ['paid', 3000]); eq(cr('s9'), 3000); eq(store['plans/group'].data.seatsLeft, 2);
  const r = await (await W.fetch(req(`/course/status?order=${o.order}&key=${o.key}`, null, null), env)).json();
  eq([r.status, r.access.login, r.access.password], ['paid', 'bakyt@alievacademy.com', 'Xy12345678ab']);
  eq((await W.fetch(req('/admin/course/confirm', { order: o.order, uid: 's9' }, 'admin'), env)).status, 409, 'второй раз нельзя'); eq(cr('s9'), 3000);
  eq([mod.COURSE_CREDITS.basic, mod.COURSE_CREDITS.mentor], [1000, 1000]);
});
await t('валюты: курс дня, округление, кэш, сбой источника → последний курс', async () => {
  reset({ OPEN: '0' }); fxReply = FX_OK;
  const get = async () => (await W.fetch(req('/course/fx', null, null), env)).json();
  let j = await get(); eq([j.fx.date, Object.keys(j.fx.rates), j.countries], ['2026-12-21', ['KZT', 'UZS', 'RUB', 'TJS'], {}]);
  const P = Object.values(mod.PAY_COUNTRIES).map((c) => [4999, 17499, 43999].map((k) => mod.localPrice(k, j.fx.rates[c.cur], c.step)));
  eq(P, [[26600, 93200, 234300], [698000, 2442000, 6141000], [4800, 16700, 42000], [530, 1860, 4670]]);
  await get(); eq(calls.fx, 1, 'второй раз из кэша');
  store['studio_meta/fx'].data.at = new Date(Date.now() - 5 * 3600e3); store['studio_meta/fx'].data.tryAt = store['studio_meta/fx'].data.at;
  fxReply = () => new Response('?', { status: 500 }); j = await get(); eq([j.fx.date, j.fx.rates.KZT, calls.fx], ['2026-12-21', 5.32410703, 3], 'старый курс'); await get(); eq(calls.fx, 3, 'повтор не чаще 10 мин');
  reset({ OPEN: '0' }); fxReply = () => Response.json({ date: '2026-12-21', kgs: { kzt: 0.0001, uzs: 139, rub: 0.95, tjs: 0.1 } }); eq((await get()).fx, null, 'мусорный курс не берём'); fxReply = FX_OK;
});
await t('оплата из другой страны: без реквизитов нельзя; с реквизитами — сумма в валюте, Telegram, подтверждение', async () => {
  reset({ OPEN: '0' }); put('plans/basic', { price: 4999 });
  const O1 = { plan: 'basic', name: 'Дана', phone: '+77011234567', country: 'KZ' };
  eq((await W.fetch(req('/course/order', O1, null), env)).status, 409); eq((await W.fetch(req('/course/order', { ...O1, country: 'toString' }, null), env)).status, 400);
  eq((await W.fetch(req('/admin/course/pay-countries', { countries: {} }, 'stu'), env)).status, 403);
  let a = await (await W.fetch(req('/admin/course/pay-countries', { countries: { KZ: { bank: 'Банк', number: '1234', to: 'Имя <b>' }, RU: { bank: 'Сбербанк', number: '', to: '' } } }, 'admin'), env)).json(); eq([a.ready, a.countries.KZ.to], [['KZ'], 'Имя b']);
  eq((await (await W.fetch(req('/admin/course/pay-countries', null, 'admin'), env)).json()).countries.RU.bank, 'Сбербанк');
  const f = await (await W.fetch(req('/course/fx', null, null), env)).json(); eq(f.countries, { KZ: { bank: 'Банк' } }, 'номер карты наружу не отдаём, Россия без номера скрыта');
  const o = await (await W.fetch(req('/course/order', { ...O1, amount: 1 }, null), env)).json(); eq([o.amount, o.pay.amount, o.pay.currency, o.pay.number], [4999, 26600, 'KZT', '1234']);
  await W.fetch(req('/admin/course/pay-countries', { countries: { KZ: { bank: 'Банк', number: '999', to: 'Имя' } } }, 'admin'), env);
  const st = async () => (await W.fetch(req(`/course/status?order=${o.order}&key=${o.key}`, null, null), env)).json();
  eq([(await st()).pay.number, (await st()).pay.amount], ['999', 26600], 'карту сменили — в неоплаченной заявке новая');
  await W.fetch(req('/course/paid', { order: o.order, key: o.key }, null), env); eq(/26 600 тенге \(Казахстан, Банк\)/.test(tg[0]) && !/MBank/.test(tg[0]), true, tg[0]);
  put('students/k1', { email: 'dana@alievai.com', plan: 'basic', status: 'active' });
  eq((await W.fetch(req('/admin/course/confirm', { order: o.order, uid: 'k1', login: 'dana@alievai.com', password: 'Xy12345678ab' }, 'admin'), env)).status, 200);
  eq([store['students/k1'].data.paidAmount, store['students/k1'].data.payLocal.amount], [4999, 26600]);
  eq(mod.payText({ country: 'RU', amount: 4800, bank: '' }), '4 800 ₽ (Россия, перевод на банк «Компаньон»)');
  const kg = await (await W.fetch(req('/course/order', { plan: 'basic', name: 'Дана', phone: '+996700111222' }, null), env)).json(); eq(kg.pay, undefined);
});
await t('курс: отклонение; мест нет → 409; лимит 5 заявок с адреса в сутки; чужой сайт → 403', async () => {
  reset({ OPEN: '0' }); put('plans/basic', { price: 4999 }); put('plans/group', { price: 43999, seatsLeft: 0 });
  eq((await W.fetch(req('/course/order', { plan: 'group', name: 'Дана', phone: '+996700111222' }, null), env)).status, 409);
  const o = await (await W.fetch(req('/course/order', { plan: 'basic', name: 'Дана', phone: '+996700111222' }, null), env)).json();
  await W.fetch(req('/admin/course/decline', { order: o.order, note: 'оплата не пришла' }, 'admin'), env);
  const r = await (await W.fetch(req(`/course/status?order=${o.order}&key=${o.key}`, null, null), env)).json(); eq([r.status, r.note], ['declined', 'оплата не пришла']);
  for (let i = 0; i < 4; i++) await W.fetch(req('/course/order', { plan: 'basic', name: 'Дана', phone: '+996700111222' }, null), env);
  eq((await W.fetch(req('/course/order', { plan: 'basic', name: 'Дана', phone: '+996700111222' }, null), env)).status, 429);
  const bad = new Request('https://studio.example/course/config', { headers: { Origin: 'https://evil.example' } }); eq((await W.fetch(bad, env)).status, 403);
});

await t('правила кабинета: /auth/consent-ip дописывает IP один раз, только при совпадении версии', async () => {
  reset(); put('consents/u1', { v: 'r2-2026-12-15', name: 'Тест', sig: 'data:image/png;base64,iVBORw0KGgo=' }); put('students/u1', { email: 'ivan@alievai.com', plan: 'mentor' });
  const bad = await W.fetch(req('/auth/consent-ip', { v: 'old' }, 'user'), env); eq(bad.status, 409);
  const r = await W.fetch(req('/auth/consent-ip', { v: 'r2-2026-12-15' }, 'user'), env); eq(r.status, 200);
  eq(typeof store['consents/u1'].data.ipAt !== 'undefined', true); eq(store['consents/u1'].data.name, 'Тест');
  const ip1 = store['consents/u1'].data.ip; store['consents/u1'].data.ip = 'x';
  eq((await W.fetch(req('/auth/consent-ip', { v: 'r2-2026-12-15' }, 'user'), env)).status, 200); eq(store['consents/u1'].data.ip, 'x', 'второй раз не перезаписывает');
  void ip1; await new Promise((r) => setTimeout(r, 20));
  const h = store['consents_hist/u1_r2-2026-12-15']; if (!h) throw new Error('нет архива');
  eq(h.data.name, 'Тест'); eq(h.data.email, 'ivan@alievai.com'); eq(h.data.plan, 'mentor'); eq(h.data.v, 'r2-2026-12-15');
  console.log('TG-ДЕМО:', tg.join(' | ')); eq(h.data.nameMismatch, false, 'в карточке нет имени — сравнивать не с чем');
  if (tg.filter((x) => /^PHOTO ✍ Правила подписаны: Тест, логин ivan@alievai.com, тариф Полный курс с разбором/.test(x)).length !== 1) throw new Error('нет TG: ' + tg.join(' | '));
});
await t('ФИО против имени в карточке: латиница/кириллица, опечатки, чужое имя', async () => {
  const { nameMatches } = mod;
  eq(nameMatches('Nurs Artelov', 'Артелов Нурс'), true); eq(nameMatches('Нурсултан Артелов', 'Артелов Нурсултан Бакытович'), true);
  eq(nameMatches('Айбек Алиев', 'Алиев Айбек'), true); eq(nameMatches('Айбек Алиев', 'Алиев Айбэк'), true);
  eq(nameMatches('Айбек Алиев', 'Иванов Пётр Сергеевич'), false); eq(nameMatches('Айбек Алиев', 'Айбек Иванов'), false); eq(nameMatches('', 'Кто Угодно'), true);
  reset(); put('consents/u1', { v: 'r3', name: 'Иванов Пётр', sig: 'data:image/png;base64,iVBORw0KGgo=' }); put('students/u1', { email: 'a@alievai.com', plan: 'basic', name: 'Айбек Алиев' });
  eq((await W.fetch(req('/auth/consent-ip', { v: 'r3' }, 'user'), env)).status, 200); await new Promise((r) => setTimeout(r, 20));
  eq(store['consents/u1'].data.nameMismatch, true); eq(store['consents/u1'].data.cardName, 'Айбек Алиев');
  if (!tg.some((x) => /^PHOTO ⚠ ФИО не совпадает \(в карточке: Айбек Алиев\)/.test(x))) throw new Error('нет ⚠: ' + tg.join(' | '));
});

await t('подпись правил: город/страна/провайдер/IP из Cloudflare + «⚠️ IP из другой страны»', async () => {
  const { homeCountry, geoLine } = mod;
  eq(homeCountry({ country: 'kg' }).cc, 'KG'); eq(homeCountry({ phone: '+996700111222' }).cc, 'KG'); eq(homeCountry({ phone: '+77011234567' }).cc, 'KZ');
  eq(homeCountry({}, 'Mozilla/5.0 (iPhone) | 430×932 | Asia/Bishkek').cc, 'KG'); eq(homeCountry({}, ''), null);
  eq(geoLine({ city: 'Vienna', country: 'AT', isp: 'CDNEXT Datacamp Limited', asn: 212238, ip: '192.132.192.22' }), 'Vienna, AT · провайдер CDNEXT Datacamp Limited (AS212238) · IP 192.132.192.22');
  const withCf = (r, cf, ip) => { const x = new Request(r, { headers: new Headers([...r.headers, ['CF-Connecting-IP', ip]]) }); Object.defineProperty(x, 'cf', { value: cf }); return x; };
  reset(); put('consents/u1', { v: 'r3', name: 'Нурдин Отунчиев', sig: 'data:image/png;base64,iVBORw0KGgo=', device: 'UA | 430×932 | Asia/Bishkek' }); put('students/u1', { email: 'nurdin@alievai.com', plan: 'basic', name: 'NURDIN OTUNCHIEV' });
  eq((await W.fetch(withCf(req('/auth/consent-ip', { v: 'r3' }, 'user'), { city: 'Vienna', country: 'AT', asn: 212238, asOrganization: 'CDNEXT Datacamp Limited' }, '192.132.192.22'), env)).status, 200); await new Promise((r) => setTimeout(r, 20));
  const c = store['consents/u1'].data; eq(c.ip, '192.132.192.22'); eq(c.city, 'Vienna'); eq(c.country, 'AT'); eq(c.isp, 'CDNEXT Datacamp Limited'); eq(c.asn, 212238); eq(c.homeCountry, 'KG'); eq(c.ipOther, true);
  if (!tg.some((x) => /🌐 По IP \(приблизительно\): Vienna, AT · провайдер CDNEXT Datacamp Limited \(AS212238\) · IP 192\.132\.192\.22\n⚠️ IP из другой страны \(в профиле KG\)/.test(x))) throw new Error('нет строки IP: ' + tg.join(' | '));
});

await t('17.12 подпись правил: точная геопозиция телефона (по разрешению) + место по OSM + карта в Telegram; отказ — пометка', async () => {
  const { gpsFromBody } = mod;
  eq(gpsFromBody({ geo: { lat: 'x', lon: 1 } }).gpsStatus, 'none'); eq(gpsFromBody({ geo: { lat: 91, lon: 1 } }).gpsStatus, 'none'); eq(gpsFromBody({ geoErr: '<b>' }).gpsStatus, 'none');
  reset(); put('consents/u1', { v: 'r3', name: 'Абылай уулу Азис', sig: 'data:image/png;base64,iVBORw0KGgo=' }); put('students/u1', { email: 'azis@alievai.com', plan: 'basic' });
  eq((await W.fetch(req('/auth/consent-ip', { v: 'r3', geo: { lat: 42.216712, lon: 75.753301, acc: 14.6 } }, 'user'), env)).status, 200); await new Promise((r) => setTimeout(r, 20));
  const c = store['consents/u1'].data; eq(c.gpsStatus, 'ok'); eq(c.gpsLat, 42.216712); eq(c.gpsLon, 75.753301); eq(c.gpsAcc, 15); eq(c.gpsPlace, 'Кочкор, Кочкорский район, Нарынская область'); eq(c.gpsCountry, 'KG');
  eq(store['consents_hist/u1_r3'].data.gpsPlace, 'Кочкор, Кочкорский район, Нарынская область');
  if (!tg.some((x) => /📍 Геопозиция телефона \(точно, ±15 м\): Кочкор, Кочкорский район, Нарынская область, KG\n🗺 https:\/\/maps\.google\.com\/\?q=42\.216712,75\.753301\n🌐 По IP/.test(x))) throw new Error('нет строки GPS: ' + tg.join(' | '));
  reset(); put('consents/u1', { v: 'r3', name: 'Тест Тестов', sig: 'data:image/png;base64,iVBORw0KGgo=' }); put('students/u1', { email: 't@alievai.com', plan: 'basic' });
  eq((await W.fetch(req('/auth/consent-ip', { v: 'r3', geoErr: 'denied' }, 'user'), env)).status, 200); await new Promise((r) => setTimeout(r, 20));
  eq(store['consents/u1'].data.gpsStatus, 'denied'); eq(store['consents/u1'].data.gpsLat, undefined);
  if (!tg.some((x) => /📍 Геопозиция телефона: ученик не разрешил/.test(x))) throw new Error('нет пометки отказа: ' + tg.join(' | '));
});

await t('ДЗ: /course/homework-notify — только mentor/group, только сданное, одно сообщение на сдачу, не чаще раза в минуту', async () => {
  reset(); put('students/u1', { name: 'Нурс Артелов', email: 'nurs@alievai.com', plan: 'basic' }); put('homework/u1_m1-l5', { status: 'submitted', link: 'https://x/1', comment: 'готово' }); put('homework/u1_m1-l3', { status: 'submitted', link: 'https://x/0' });
  eq((await W.fetch(req('/course/homework-notify', { lessonId: 'm1-l5' }, 'user'), env)).status, 403, 'базовый');
  put('students/u1', { name: 'Нурс Артелов', email: 'nurs@alievai.com', plan: 'mentor' }); put('lessons/m1-l5', { module: 1, num: 5, title: 'Первый герой' });
  eq((await W.fetch(req('/course/homework-notify', { lessonId: 'm1-l3' }, 'user'), env)).status, 403, 'урок 3 — не на разбор');
  eq((await W.fetch(req('/course/homework-notify', { lessonId: 'm1-l5' }, 'user'), env)).status, 200);
  if (!tg.some((x) => /📝 ДЗ на разбор\nУченик: Нурс Артелов · nurs@alievai.com · Полный курс с разбором\nУрок: модуль 1, урок 5 — Первый герой\nСсылка: https:\/\/x\/1/.test(x))) throw new Error('нет TG: ' + tg.join(' | '));
  const n = tg.length; eq((await (await W.fetch(req('/course/homework-notify', { lessonId: 'm1-l5' }, 'user'), env)).json()).already, true); eq(tg.length, n, 'повтор не шлём');
  store['homework/u1_m1-l5'].data.link = 'https://x/2'; eq((await W.fetch(req('/course/homework-notify', { lessonId: 'm1-l5' }, 'user'), env)).status, 429, 'раз в минуту');
  put('homework/u1_m2-l1', { status: 'draft' }); eq((await W.fetch(req('/course/homework-notify', { lessonId: 'm2-l1' }, 'user'), env)).status, 409);
  put('lessons/m1-l4', { hwReview: true }); put('homework/u1_m1-l4', { status: 'submitted', link: 'y' }); delete store['hw_notify/u1'];
  eq((await W.fetch(req('/course/homework-notify', { lessonId: 'm1-l4' }, 'user'), env)).status, 200, 'флаг review главнее списка');
});

await t('мудборд: промпты и полные картинки только вошедшим, заливка PNG только админ и один раз, /m/ private не отдаёт', async () => {
  reset();
  const jwk = (await (await W.fetch(req('/tplkey', null, null), env)).json()).jwk;
  const pub = await crypto.subtle.importKey('jwk', jwk, { name: 'RSA-OAEP', hash: 'SHA-256' }, false, ['encrypt']);
  const ak = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, true, ['encrypt']), iv = crypto.getRandomValues(new Uint8Array(12)), b64 = (u) => Buffer.from(u).toString('base64');
  const J = '11111111-2222-3333-4444-555555555555', list = [1, 2, 3].map((k) => ({ n: '00' + k, p: 'prompt ' + k, a: '--v 7', j: J, i: k })).concat([{ n: 'bad', p: 'x', j: J, i: 0 }]);
  env.__MB_ENC = { k: b64(new Uint8Array(await crypto.subtle.encrypt({ name: 'RSA-OAEP' }, pub, await crypto.subtle.exportKey('raw', ak)))), iv: b64(iv),
    ct: b64(new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, ak, new TextEncoder().encode(JSON.stringify({ list }))))) };
  eq((await W.fetch(req('/moodboard/data', null, 'user'), env)).status, 503, 'до cron — не готово');
  await W.scheduled({}, env, {}); eq([store['studio_meta/moodboard'].data.total, store['studio_meta/moodboard'].data.full], [3, 0]);
  const png = new Uint8Array(3000); png.set([0x89, 0x50, 0x4e, 0x47]);
  const upl = (n, tok, body = png) => W.fetch(new Request('https://studio.example/moodboard/upload/' + n, { method: 'POST', headers: { Origin: O, 'Content-Type': 'image/png', ...(tok ? { Authorization: 'Bearer ' + tok } : {}) }, body }), env);
  eq((await upl('001', null)).status, 401, 'без входа'); eq((await upl('001', 'user')).status, 403, 'не админ');
  eq((await W.fetch(req('/moodboard/src', null, 'user'), env)).status, 403, 'адреса CDN — только админу');
  const src = await (await W.fetch(req('/moodboard/src', null, 'admin'), env)).json(); eq([src.total, src.need.length, src.need[0].url], [3, 3, `https://cdn.midjourney.com/${J}/0_1.png`]);
  eq((await upl('001', 'admin', new Uint8Array(3000))).status, 400, 'не PNG'); eq((await upl('009', 'admin')).status, 404);
  eq((await upl('001', 'admin')).status, 200); eq((await upl('001', 'admin')).status, 409, 'второй раз не перезаписать');
  eq([store['studio_meta/moodboard'].data.full, (await (await W.fetch(req('/moodboard/src', null, 'admin'), env)).json()).need.length], [1, 2]);
  eq((await W.fetch(req('/moodboard/data', null, null), env)).status, 401, 'без входа промптов нет');
  eq((await W.fetch(req('/moodboard/full/001', null, null), env)).status, 401, 'без входа картинки нет');
  const d = await (await W.fetch(req('/moodboard/data', null, 'stu'), env)).json();
  eq([d.list.length, d.list[0], JSON.stringify(d).includes(J)], [3, { n: '001', p: 'prompt 1', a: '--v 7' }, false], 'ученик видит промпт, адрес CDN не отдаём');
  const f = await W.fetch(req('/moodboard/full/001', null, 'user'), env); eq([f.status, f.headers.get('Content-Type'), (await f.arrayBuffer()).byteLength], [200, 'image/png', 3000], 'клиент студии скачивает');
  eq((await W.fetch(req('/moodboard/full/002', null, 'user'), env)).status, 404, 'ещё не залита');
  eq((await W.fetch(req('/m/private/moodboard/full/001.png', null, null), env)).status, 404, '/m/ не отдаёт private');
  eq((await W.fetch(req('/m/private/moodboard/data.json', null, null), env)).status, 404);
  eq((await (await W.fetch(req('/moodboard/status', null, null), env)).json()), { total: 3, full: 1, err: null });
  // зашифрованные PNG из probe-media (те, что браузер не залил): новая версия шифротекста → cron кладёт недостающие в R2, существующие не трогает
  const viv = crypto.getRandomValues(new Uint8Array(12)), viv2 = crypto.getRandomValues(new Uint8Array(12));
  probeFiles = { 'mb-002.png.enc.json': { iv: b64(viv), ct: b64(new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: viv }, ak, png))) },
    'mb-001.png.enc.json': { iv: b64(viv2), ct: b64(new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: viv2 }, ak, new Uint8Array(5000).fill(0x89)))) } };
  const iv2 = crypto.getRandomValues(new Uint8Array(12));
  env.__MB_ENC = { ...env.__MB_ENC, iv: b64(iv2), ct: b64(new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv2 }, ak, new TextEncoder().encode(JSON.stringify({ list }))))),
    files: { '002': 'mb-002.png.enc.json', '001': 'mb-001.png.enc.json', '../x': 'mb-002.png.enc.json' } };
  await W.scheduled({}, env, {});
  eq([store['studio_meta/moodboard'].data.full, (await r2Bytes('private/moodboard/full/002.png')).length, (await r2Bytes('private/moodboard/full/001.png')).length], [2, 3000, 3000], '002 из probe-media, 001 не перезаписан');
  // 22.12: автор сам удаляет, возвращает и добавляет картинки; остальным нельзя
  const J2 = (r) => r.json(), get = (p, tok) => W.fetch(req(p, null, tok), env), post = (p, b, tok) => W.fetch(req(p, b, tok), env);
  const form = (o = {}) => { const f = new FormData(), v = { p: 'a new hero --ar 9:16 --v 7', c: 'epic', w: '900', h: '1600', full: png, big: jpg, small: jpg, ...o };
    for (const [k, x] of Object.entries(v)) if (x !== null) f.append(k, x instanceof Uint8Array ? new Blob([x]) : x); return f; };
  const jpg = new Uint8Array(500); jpg.set([0xff, 0xd8, 0xff]);
  const add = (tok, o) => W.fetch(new Request('https://studio.example/moodboard/admin/add', { method: 'POST', headers: { Origin: O, ...(tok ? { Authorization: 'Bearer ' + tok } : {}) }, body: form(o) }), env);
  eq(await J2(await get('/moodboard/list', null)), { removed: [], added: [] }, 'до правок');
  for (const tok of ['user', 'stu']) { eq((await post('/moodboard/admin/remove', { n: '001' }, tok)).status, 403); eq((await post('/moodboard/admin/restore', { n: '001' }, tok)).status, 403); eq((await add(tok)).status, 403); eq((await get('/moodboard/admin/list', tok)).status, 403); }
  eq((await post('/moodboard/admin/remove', { n: '001' }, null)).status, 401); eq((await add(null)).status, 401);
  eq((await post('/moodboard/admin/remove', { n: '777' }, 'admin')).status, 404);
  eq((await post('/moodboard/admin/remove', { n: '001' }, 'admin')).status, 200); eq((await J2(await post('/moodboard/admin/remove', { n: '001' }, 'admin'))).removed, ['001'], 'повтор не дублирует');
  eq((await J2(await get('/moodboard/list', null))).removed, ['001']);
  eq((await J2(await get('/moodboard/data', 'user'))).list.map((x) => x.n), ['002', '003'], 'промпт удалённой ученику не отдаём'); eq((await J2(await get('/moodboard/data', 'admin'))).list.length, 3);
  eq([(await get('/moodboard/full/001', 'user')).status, (await get('/moodboard/full/001', 'admin')).status], [404, 200]);
  eq([(await add('admin', { p: ' ' })).status, (await add('admin', { p: '--ar 1:1' })).status, (await add('admin', { c: 'x' })).status, (await add('admin', { full: new Uint8Array(500) })).status, (await add('admin', { small: null })).status, (await add('admin', { w: '0' })).status], [400, 400, 400, 400, 400, 400]);
  eq((await J2(await add('admin'))).item, { n: '004', c: 'epic', w: 900, h: 1600, u: 1 });
  const pub2 = await J2(await get('/moodboard/list', null)); eq(pub2.added, [{ n: '004', c: 'epic', w: 900, h: 1600, u: 1 }], 'публично — без промпта');
  eq((await J2(await get('/moodboard/data', 'user'))).list[0], { n: '004', p: 'a new hero', a: '--ar 9:16 --v 7' });
  eq([(await get('/m/moodboard/004.jpg', null)).status, (await get('/m/moodboard/004-s.jpg', null)).status, (await get('/moodboard/full/004', null)).status, (await get('/moodboard/full/004', 'user')).status, (await get('/m/private/moodboard/edits.json', null)).status], [200, 200, 401, 200, 404]);
  await post('/moodboard/admin/remove', { n: '004' }, 'admin'); eq((await J2(await get('/moodboard/list', null))).added, []); eq((await J2(await get('/moodboard/admin/list', 'admin'))).added.length, 1);
  eq((await J2(await add('admin', { full: jpg }))).item.n, '005', 'номер не повторяется'); eq((await get('/moodboard/full/005', 'user')).headers.get('Content-Type'), 'image/jpeg');
  await post('/moodboard/admin/restore', { n: '001' }, 'admin'); await post('/moodboard/admin/restore', { n: '004' }, 'admin');
  const back = await J2(await get('/moodboard/list', null)); eq([back.removed, back.added.map((x) => x.n)], [[], ['005', '004']], 'вернули');
  // новый посев (cron) правки автора не стирает
  await post('/moodboard/admin/remove', { n: '002' }, 'admin'); delete store['studio_meta/moodboard']; await W.scheduled({}, env, {}); eq((await J2(await get('/moodboard/list', null))).removed, ['002']);
  // пачка картинок: по 4 за минуту, без повторов, скрытое автором не возвращается
  const u32 = (n) => { const b = new Uint8Array(4); new DataView(b.buffer).setUint32(0, n); return b; }, items = [];
  for (let k = 0; k < 6; k++) { const v = crypto.getRandomValues(new Uint8Array(12)), body = new Uint8Array(Buffer.concat([u32(png.length), u32(jpg.length), png, jpg, jpg]));
    probeFiles[k + '.bin'] = new Uint8Array(Buffer.concat([v, new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: v }, ak, body))])); items.push({ s: 'job_' + k, f: k + '.bin', p: 'imp ' + k, a: '--v 7', c: 'anim', w: 816, h: 1456 }); }
  const iv3 = crypto.getRandomValues(new Uint8Array(12));
  env.__MB_IMPORT = { k: env.__MB_ENC.k, base: 'https://raw.githubusercontent.com/vashdrugdubai/aliev-ai-lab/abc/mb/', iv: b64(iv3), ct: b64(new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv3 }, ak, new TextEncoder().encode(JSON.stringify({ list: items }))))) };
  await W.scheduled({}, env, {}); eq((await J2(await get('/moodboard/list', null))).added.map((x) => x.n), ['009', '008', '007', '006', '005', '004']);
  await post('/moodboard/admin/remove', { n: '007' }, 'admin'); await W.scheduled({}, env, {}); await W.scheduled({}, env, {});
  const imp = await J2(await get('/moodboard/list', null)); eq([imp.added.map((x) => x.n), imp.removed], [['011', '010', '009', '008', '006', '005', '004'], ['002', '007']]);
  eq((await J2(await get('/moodboard/data', 'user'))).list.find((x) => x.n === '011'), { n: '011', p: 'imp 5', a: '--v 7' });
  eq([(await r2Bytes('private/moodboard/full/011.png')).length, (await r2Bytes('moodboard/011-s.jpg')).length, (await J2(await add('admin'))).item.n], [3000, 500, '012']);
  // 26.12: пачка с hide — размытые скрываются один раз; вернул автор — больше не прячем
  const iv4 = crypto.getRandomValues(new Uint8Array(12)); env.__MB_IMPORT = { ...env.__MB_IMPORT, per: 8, iv: b64(iv4), ct: b64(new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv4 }, ak, new TextEncoder().encode(JSON.stringify({ hide: ['001', '002'], list: items.map((x) => ({ ...x, s: 'b' + x.s })) }))))) };
  await W.scheduled({}, env, {}); const h1 = await J2(await get('/moodboard/list', null)); eq([h1.added.slice(0, 6).map((x) => x.n), h1.removed], [['018', '017', '016', '015', '014', '013'], ['002', '007', '001']]);
  await post('/moodboard/admin/restore', { n: '001' }, 'admin'); await W.scheduled({}, env, {}); const h2 = await J2(await get('/moodboard/list', null)); eq([h2.added.length, h2.removed], [h1.added.length, ['002', '007']]);
});

await t('Домовой: Haiku по базе знаний, лимит 20 в сутки, потолок $3, вопросы без ответа — в админку', async () => {
  reset(); put('plans/basic', { name: { ru: 'Базовый' }, price: 4999, features: { ru: ['14 уроков'] } });
  const ask = (q, dev = 'd1', extra = {}) => W.fetch(new Request('https://studio.example/assistant', { method: 'POST', headers: { Origin: 'https://alievai.com', 'Content-Type': 'application/json', 'CF-Connecting-IP': '1.2.3.4' }, body: JSON.stringify({ q, lang: 'ru', page: '/', dev, ...extra }) }), env);
  claudeReply = verdict({ answer: 'Базовый стоит 4 999 сом.', known: true, off_topic: false }, { input_tokens: 4000, output_tokens: 100 });
  let r = await ask('Сколько стоит базовый?', 'd1', { hist: [{ q: 'Привет', a: 'Привет!' }] }); let j = await r.json();
  eq([r.status, j.a, j.left], [200, 'Базовый стоит 4 999 сом.', 19]);
  const c = calls.claude[0].body; eq([c.model, c.output_config.format.type, c.messages.length, c.messages[2].content], ['claude-haiku-5-5', 'json_schema', 3, 'Сколько стоит базовый?']);
  eq([c.system[0].text.includes('4 999 сом'), c.system[0].text.includes('MBank')], [true, true], 'тарифы из plans + база знаний');
  claudeReply = verdict({ answer: '', known: true, off_topic: true });
  j = await (await ask('Кто выиграл чемпионат мира?')).json(); eq(j.a, 'Я помогаю только по курсу и студии.');
  claudeReply = verdict({ answer: 'Не уверен, напишите Айбеку.', known: false, off_topic: false });
  j = await (await ask('Будет ли курс по монтажу в Premiere?')).json(); eq(j.wa, 1);
  const un = Object.keys(store).filter((k) => k.startsWith('dmv_unanswered/')); eq(un.length, 1); eq(store[un[0]].data.q, 'Будет ли курс по монтажу в Premiere?');
  const ad = await (await W.fetch(req('/admin/domovoy', null, 'admin'), env)).json(); eq([ad.list.length, ad.today.n, ad.perUser, ad.capUsd], [1, 3, 20, 3]);
  eq((await W.fetch(req('/admin/domovoy', null, 'user'), env)).status, 403, 'список — только админу');
  await W.fetch(req('/admin/domovoy/del', { ids: [ad.list[0].id] }, 'admin'), env); eq(Object.keys(store).filter((k) => k.startsWith('dmv_unanswered/')).length, 0);
  // 20 в сутки на человека
  const rl = Object.keys(store).find((k) => k.startsWith('dmv_rl/')); store[rl].data.n = 20; const before = calls.claude.length;
  j = await (await ask('ещё вопрос')).json(); eq([j.limit, j.left, calls.claude.length], [true, 0, before], 'лимит — без вызова Haiku');
  j = await (await ask('другой браузер', 'd2')).json(); eq(j.left, 19, 'другой id браузера — свой счёт');
  // общий потолок $3
  store[Object.keys(store).find((k) => k.startsWith('studio_meta/dmv-'))].data.usd = 3.01;
  j = await (await ask('вопрос', 'd3')).json(); eq([j.limit, j.cap], [true, true]);
  eq((await W.fetch(new Request('https://studio.example/assistant', { method: 'POST', headers: { Origin: 'https://evil.example' }, body: '{"q":"hi"}' }), env)).status, 403, 'чужой сайт');
});

await t('15.12: Telegram — новый ученик вручную, подтверждение оплаты; смена пароля при первом входе', async () => {
  reset({ OPEN: '0' });
  put('students/s5', { name: 'Тест Тестов', email: 'test5@alievai.com', plan: 'mentor', unlockedModules: 3, payType: 'free', phone: '+996555000111' });
  eq((await W.fetch(req('/admin/student-notify', { uid: 's5' }, 'stu'), env)).status, 403, 'только админ');
  eq((await W.fetch(req('/admin/student-notify', { uid: 'nope' }, 'admin'), env)).status, 404);
  let j = await (await W.fetch(req('/admin/student-notify', { uid: 's5' }, 'admin'), env)).json(); eq(j.sent, true);
  eq(tg.length, 1); eq(/Новый ученик/.test(tg[0]) && tg[0].includes('test5@alievai.com') && tg[0].includes('Полный курс с разбором') && tg[0].includes('бесплатно'), true, tg[0]);
  j = await (await W.fetch(req('/admin/student-notify', { uid: 's5' }, 'admin'), env)).json(); eq([j.already, tg.length], [true, 1], 'не дублирует');
  // подтверждение оплаты → «✅ Оплата курса подтверждена», тариф group = «С наставником»
  put('plans/group', { price: 43999, seatsLeft: 3 });
  const o = await (await W.fetch(req('/course/order', { plan: 'group', name: 'Бакыт', phone: '+996700111222' }, null), env)).json();
  await W.fetch(req('/course/paid', { order: o.order, key: o.key }, null), env);
  put('students/s9', { email: 'bakyt@alievai.com', plan: 'group', unlockedModules: 3, status: 'active' });
  await W.fetch(req('/admin/course/confirm', { order: o.order, uid: 's9', login: 'bakyt@alievai.com', password: 'Xy12345678ab' }, 'admin'), env);
  const last = tg[tg.length - 1]; eq(/Оплата курса подтверждена/.test(last) && last.includes('С наставником') && last.includes('43999') && last.includes('bakyt@alievai.com'), true, last);
  // ученик: «сменил пароль» / «оставить»
  put('students/s1', { name: 'Айгерим', email: 'aigerim@alievacademy.com', plan: 'basic' }); put('credentials/s1', { password: 'Old12345678' });
  eq((await W.fetch(req('/auth/pw', { changed: true }, 'stu'), env)).status, 200);
  eq([store['students/s1'].data.pwAsked, !!store['students/s1'].data.pwChangedAt, store['credentials/s1'].data.password, !!store['credentials/s1'].data.selfChangedAt], [true, true, '', true]);
  eq((await W.fetch(req('/auth/pw', { changed: false }, 'user'), env)).status, 404, 'не ученик');
  eq(mod.newStudentText({ name: 'А', email: 'a@alievai.com', plan: 'group', unlockedModules: 1, payType: 'paid' }, 'x').includes('С наставником · Модуль 1 · оплатил'), true);
});

await t('15.12: живая проверка пополнения PAY_TEST — отклонить / подтвердить / повтор, Telegram, удаление', async () => {
  reset({ OPEN: '1', PAY_TEST: '1' });
  await W.scheduled({}, env, {});
  const r = store['studio_meta/paytest'].data;
  if (!r.ok) throw new Error('paytest: ' + JSON.stringify(r));
  eq(r.cleaned, true); eq(Object.keys(store).some((k) => k.startsWith('studio_payments/') || k.startsWith('studio_users/e2e-paytest')), false, 'тестовые удалены');
  if (!tg.some((x) => /пополнение подтверждено/.test(x)) || !tg.some((x) => /пополнение отклонено/.test(x))) throw new Error('нет Telegram: ' + tg.join(' | '));
  await W.scheduled({}, env, {}); eq(store['studio_meta/paytest'].data.doneAt, r.doneAt, 'один прогон');
});

await t('15.12 защита от ботов: Turnstile, «человек» для новых аккаунтов, лимиты по IP/аккаунту, Telegram', async () => {
  const rq = (path, body, token, ip = '9.9.9.9') => new Request('https://studio.example' + path, { method: body ? 'POST' : 'GET', headers: { Origin: O, 'Content-Type': 'application/json', 'CF-Connecting-IP': ip, ...(token ? { Authorization: 'Bearer ' + token } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) });
  // без секрета — всё как раньше
  reset(); put('plans/basic', { price: 4999 });
  eq((await W.fetch(rq('/course/order', { plan: 'basic', name: 'Айгерим', phone: '+996555123456' }), env)).status, 200, 'без TURNSTILE_SECRET проверки нет');
  eq((await W.fetch(rq('/auth/human', { kind: 'register' }, 'fresh'), env)).status, 200); eq(!!store['bot_human/n1'], true, 'отметка ставится и без секрета');
  // с секретом
  reset({ TURNSTILE_SECRET: 's', HUMAN_SINCE: '2020-01-01T00:00:00Z' }); put('plans/basic', { price: 4999 });
  eq((await W.fetch(rq('/course/order', { plan: 'basic', name: 'Айгерим', phone: '+996555123456' }), env)).status, 403, 'без токена — бот');
  eq((await W.fetch(rq('/course/order', { plan: 'basic', name: 'Айгерим', phone: '+996555123456', ts: 'bad' }), env)).status, 403);
  eq((await W.fetch(rq('/course/order', { plan: 'basic', name: 'Айгерим', phone: '+996555123456', ts: 'evil' }), env)).status, 403, 'чужой домен');
  eq((await W.fetch(rq('/course/order', { plan: 'basic', name: 'Айгерим', phone: '+996555123456', ts: 'good' }), env)).status, 200);
  eq(calls.ts.at(-1).ip, '9.9.9.9');
  // новый аккаунт без /auth/human — ни роликов, ни пополнения, ни промптов мудборда; старые аккаунты не трогаем
  eq((await (await W.fetch(rq('/pay/manual', { pack: 'p500', ts: 'good' }, 'fresh'), env)).json()).error, 'human');
  eq((await W.fetch(rq('/moodboard/full/001', null, 'fresh'), env)).status, 403);
  eq((await W.fetch(rq('/pay/manual', { pack: 'p500', ts: 'good' }, 'user'), env)).status, 200, 'старый аккаунт (без createdAt) — как раньше');
  { const r = await W.fetch(rq('/auth/human', { ts: 'bad' }, 'fresh'), env); eq(r.status, 200, 'вход не блокируем'); eq((await r.json()).human, false); }
  eq((await (await W.fetch(rq('/pay/manual', { pack: 'p500', ts: 'good' }, 'fresh'), env)).json()).error, 'human', 'провал при входе — отметки нет');
  eq((await W.fetch(rq('/auth/human', { ts: 'good' }, 'fresh'), env)).status, 200);
  eq((await W.fetch(rq('/pay/manual', { pack: 'p500' }, 'fresh'), env)).status, 403, 'пополнение — тоже с токеном');
  eq((await W.fetch(rq('/pay/manual', { pack: 'p500', ts: 'good' }, 'fresh'), env)).status, 200, 'после проверки — можно');
  // лимит входов: 10 за 10 мин с IP
  reset();
  for (let i = 0; i < 10; i++) eq((await W.fetch(rq('/auth/human', {}, i % 2 ? 'user' : 'stu', '5.5.5.5'), env)).status, 200);
  eq((await W.fetch(rq('/auth/human', {}, 'user', '5.5.5.5'), env)).status, 429, '11-й вход за 10 мин');
  eq((await W.fetch(rq('/auth/human', {}, 'user', '6.6.6.6'), env)).status, 200, 'другой IP');
  eq(tg.filter((x) => /Подозрительно.*входов/.test(x)).length, 1, 'TG один раз');
  await W.fetch(rq('/auth/human', {}, 'user', '5.5.5.5'), env); eq(tg.filter((x) => /Подозрительно.*входов/.test(x)).length, 1, 'не чаще раза в час');
  // много регистраций с одного IP → TG
  reset();
  for (const id of ['r1', 'r2', 'r3']) { TOKENS[id] = { localId: id, email: id + '@x.com', createdAt: String(Date.now()) }; await W.fetch(rq('/auth/human', {}, id, '7.7.7.7'), env); }
  eq(tg.some((x) => /3 регистраций с одного IP/.test(x) && x.includes('7.7.7.7')), true, tg.join('|'));
  // пополнение: 5 в час с IP
  reset();
  for (let i = 0; i < 5; i++) { put(`studio_payments/x${i}`, {}); await W.fetch(rq('/pay/manual', { pack: 'p500' }, i % 2 ? 'user' : 'stu', '8.8.8.8'), env); for (const k of Object.keys(store)) if (k.startsWith('studio_payments/')) delete store[k]; }
  eq((await W.fetch(rq('/pay/manual', { pack: 'p500' }, 'user', '8.8.8.8'), env)).status, 429, '6-я заявка за час');
  eq(tg.some((x) => /заявок на пополнение с одного IP/.test(x)), true);
  // заявки на курс: 3 за час → TG
  reset(); put('plans/basic', { price: 4999 });
  for (let i = 0; i < 3; i++) await W.fetch(rq('/course/order', { plan: 'basic', name: 'Бот', phone: '+996555000' + (100 + i) }, null, '4.4.4.4'), env);
  eq(tg.some((x) => /3 заявок на курс с одного IP/.test(x)), true);
  // Домовой: общий потолок на IP, даже если менять id браузера; 20 на вошедший аккаунт
  reset(); claudeReply = verdict({ answer: 'Да.', known: true, off_topic: false });
  const ask = (dev, token, ip = '3.3.3.3') => W.fetch(new Request('https://studio.example/assistant', { method: 'POST', headers: { Origin: O, 'Content-Type': 'application/json', 'CF-Connecting-IP': ip, ...(token ? { Authorization: 'Bearer ' + token } : {}) }, body: JSON.stringify({ q: 'вопрос', lang: 'ru', dev }) }), env);
  const ipk = Object.keys(store); await ask('a1'); const k = Object.keys(store).find((x) => x.startsWith('rl/dmvip_') && !ipk.includes(x)); store[k].data.n = 60;
  let j = await (await ask('a2')).json(); eq(j.limit, true, 'потолок IP');
  for (let i = 0; i < 20; i++) await ask('b' + i, 'user', '2.2.2.' + i);
  j = await (await ask('zz', 'user', '1.1.1.1')).json(); eq(j.limit, true, '20 в сутки на аккаунт');
  // cron чистит просроченные окна
  put('rl/old', { n: 1, exp: new Date(Date.now() - 1000).toISOString() }); put('rl/new', { n: 1, exp: new Date(Date.now() + 1e6).toISOString() });
  const RD = Date.prototype.getUTCMinutes; Date.prototype.getUTCMinutes = () => 7; try { await W.scheduled({}, env, {}); } finally { Date.prototype.getUTCMinutes = RD; }
  eq([!!store['rl/old'], !!store['rl/new']], [false, true]);
});

await t('15.12 сертификат: условия тарифа, номер, Telegram, проверка по номеру', async () => {
  const rq = (path, body, token) => new Request('https://studio.example' + path, { method: body ? 'POST' : 'GET', headers: { Origin: O, 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) });
  const issue = async (tk = 'stu') => { const r = await W.fetch(rq('/course/cert-issue', {}, tk), env); return { st: r.status, j: await r.json() }; };
  reset();
  put('lessons/m1-l0', { module: 1, num: 0, intro: true, hidden: false, title: 'Интро' });
  put('lessons/m1-l1', { module: 1, num: 1, hidden: false });
  put('lessons/m1-l5', { module: 1, num: 5, hidden: false, hwReview: true });
  put('lessons/m1-l9', { module: 1, num: 9, hidden: true });
  put('lessons/m2-l1', { module: 2, num: 1, hidden: false, hwReview: true });
  // Базовый: модуль 1, без интро и скрытых, ДЗ не нужны
  put('students/s1', { plan: 'basic', unlockedModules: 1, email: 'aigerim@alievai.com', name: 'Айгерим', consentName: 'Асанова Айгерим Маратовна', viewedLessons: ['m1-l1'] });
  let r = await issue(); eq([r.st, r.j.error, r.j.lessonsLeft], [409, 'not_ready', 1]);
  eq((await W.fetch(rq('/course/cert-issue', {}), env)).status, 401, 'без входа');
  store['students/s1'].data.viewedLessons = ['m1-l1', 'm1-l5'];
  r = await issue(); eq(r.st, 200); eq(mod.CERT_RE.test(r.j.no), true, r.j.no); eq(r.j.name, 'Асанова Айгерим Маратовна', 'ФИО из подписанных правил');
  eq(store['certificates/' + r.j.no].data.status, 'valid'); eq(store['students/s1'].data.certNo, r.j.no);
  eq(tg.filter((x) => /Сертификат выдан/.test(x) && x.includes(r.j.no)).length, 1, 'Telegram');
  const again = await issue(); eq([again.st, again.j.no, !!again.j.new], [200, r.j.no, false], 'повтор — тот же номер, без нового TG');
  eq(tg.filter((x) => /Сертификат выдан/.test(x)).length, 1);
  // проверка по номеру
  let p = await (await W.fetch(rq('/public/cert?n=' + r.j.no.toLowerCase()), env)).json(); eq([p.found, p.valid, p.planName, p.name], [true, true, 'Старт', 'Асанова Айгерим Маратовна']);
  eq(p.email, undefined, 'почта наружу не уходит'); eq(p.uid, undefined);
  eq((await W.fetch(rq('/public/cert?n=AAL-26-ZZZZZZ'), env)).status, 404); eq((await W.fetch(rq('/public/cert?n=hack'), env)).status, 404);
  store['certificates/' + r.j.no].data.status = 'revoked'; p = await (await W.fetch(rq('/public/cert?n=' + r.j.no), env)).json(); eq(p.valid, false, 'отозван');
  // С наставником: все модули + все ДЗ на разбор приняты
  reset();
  put('lessons/m1-l1', { module: 1, num: 1, hidden: false }); put('lessons/m1-l5', { module: 1, num: 5, hidden: false, hwReview: true }); put('lessons/m2-l1', { module: 2, num: 1, hidden: false, hwReview: true });
  put('students/s1', { plan: 'group', unlockedModules: 3, email: 'aigerim@alievai.com', name: 'Айгерим Асанова', viewedLessons: ['m1-l1', 'm1-l5', 'm2-l1'] });
  put('homework/s1_m1-l5', { uid: 's1', lessonId: 'm1-l5', status: 'checked' }); put('homework/s1_m2-l1', { uid: 's1', lessonId: 'm2-l1', status: 'submitted' });
  r = await issue(); eq([r.st, r.j.hwLeft, r.j.lessonsLeft], [409, 1, 0], 'ДЗ ещё не принято');
  store['homework/s1_m2-l1'].data.status = 'checked';
  r = await issue(); eq(r.st, 200); eq(r.j.name, 'Айгерим Асанова', 'без подписи правил — имя из карточки'); eq(r.j.plan, 'group');
  eq(tg.some((x) => /С наставником/.test(x) && /ДЗ приняты/.test(x)), true);
  // заблокированный — нет
  reset(); put('students/s1', { plan: 'basic', unlockedModules: 1, status: 'blocked' }); eq((await issue()).st, 403);
});


await t('15.12 бесплатный урок: регистрация → students free + Telegram; повтор не дублирует; ученик/админ — отказ; цены студии обычные', async () => {
  reset();
  eq((await W.fetch(req('/free/register', { name: 'Д', phone: '+996555123456' }, 'freeu'), env)).status, 400, 'короткое имя');
  eq((await W.fetch(req('/free/register', { name: 'Дана Т.', phone: '0555' }, 'freeu'), env)).status, 400, 'короткий номер');
  eq((await W.fetch(req('/free/register', { name: 'Дана Т.', phone: '+996555123456' }, null), env)).status, 401, 'без входа');
  const r = await W.fetch(req('/free/register', { name: 'Дана Т.', phone: '+996 555 123 456' }, 'freeu'), env); eq(r.status, 200);
  const st = store['students/f1'].data;
  eq([st.plan, st.unlockedModules, st.status, st.email, st.phone, st.payType, st.pwAsked], ['free', 0, 'active', 'dana@gmail.com', '+996555123456', 'free', true]);
  eq(tg.length, 1); eq(tg[0].startsWith('🆓 Бесплатная регистрация: Дана Т., WhatsApp +996555123456'), true, tg[0]);
  eq((await (await W.fetch(req('/free/register', { name: 'Дана Т.', phone: '+996555123456' }, 'freeu'), env)).json()).already, true); eq(tg.length, 1, 'второй раз не пишем');
  put('students/s1', { plan: 'basic', status: 'active' });
  eq((await W.fetch(req('/free/register', { name: 'Айгерим', phone: '+996555123456' }, 'stu'), env)).status, 409, 'уже ученик');
  eq((await W.fetch(req('/free/register', { name: 'Админ', phone: '+996555123456' }, 'admin'), env)).status, 409, 'админ');
  put('studio_users/f1', { credits: 1000 });
  eq((await (await W.fetch(req('/jobs', { ...JOB, model: 'seed2' }, 'freeu'), env)).json()).charged, 299, 'бесплатный урок — цена клиента, не ×1,3');
});
await t('21.12 регистрация без пароля: сервер создаёт учётку, отдаёт токен и пароль; пароль не уходит в Telegram и не хранится', async () => {
  reset({ TURNSTILE_SECRET: 's', FIREBASE_SA: SA }); calls.idtCreate = [];
  eq((await W.fetch(req('/free/signup', { name: 'Дана Т.', phone: '+996555123456', email: 'dana2@gmail.com' }, null), env)).status, 403, 'без капчи');
  eq((await W.fetch(req('/free/signup', { name: 'Д', phone: '+996555123456', email: 'dana2@gmail.com', ts: 'good' }, null), env)).status, 400, 'короткое имя');
  eq((await W.fetch(req('/free/signup', { name: 'Дана Т.', phone: '+996555123456', email: 'x@alievai.com', ts: 'good' }, null), env)).status, 400, 'служебная почта');
  const r = await W.fetch(req('/free/signup', { name: 'Дана Т.', phone: '+996 555 123 456', email: ' Dana2@Gmail.com ', ts: 'good' }, null), env); eq(r.status, 200);
  const j = await r.json(); eq([j.ok, /^[A-Za-z0-9]{10}$/.test(j.pw), j.token.split('.').length], [true, true, 3]);
  eq([calls.idtCreate.length, calls.idtCreate[0].body.email, calls.idtCreate[0].body.password, calls.idtCreate[0].auth], [1, 'dana2@gmail.com', j.pw, 'Bearer AT']);
  const st = store['students/nu1'].data; eq([st.plan, st.email, st.phone, st.pwAsked], ['free', 'dana2@gmail.com', '+996555123456', true]);
  eq(JSON.stringify(store).includes(j.pw), false, 'пароль в базе не хранится');
  eq(tg.some((x) => x.includes(j.pw)), false, 'пароль не уходит в Telegram'); eq(tg.some((x) => /🆓 Бесплатная регистрация: Дана Т\./.test(x)), true);
  const e = await W.fetch(req('/free/signup', { name: 'Дана Т.', phone: '+996555123456', email: 'taken@gmail.com', ts: 'good' }, null), env); eq([e.status, (await e.json()).error], [409, 'exists']);
});
await t('15.12 бесплатный урок: лимит 5 регистраций в сутки с IP; Turnstile при секрете', async () => {
  reset();
  for (let i = 0; i < 5; i++) { TOKENS['fx' + i] = { localId: 'fx' + i, email: `fx${i}@gmail.com` }; eq((await W.fetch(req('/free/register', { name: 'Гость ' + i, phone: '+996555000111' }, 'fx' + i), env)).status, 200); }
  TOKENS.fx9 = { localId: 'fx9', email: 'fx9@gmail.com' };
  eq((await W.fetch(req('/free/register', { name: 'Гость 9', phone: '+996555000111' }, 'fx9'), env)).status, 429);
  reset({ TURNSTILE_SECRET: 's' });
  eq((await W.fetch(req('/free/register', { name: 'Дана', phone: '+996555123456' }, 'freeu'), env)).status, 403, 'без токена');
  eq((await W.fetch(req('/free/register', { name: 'Дана', phone: '+996555123456', ts: 'good' }, 'freeu'), env)).status, 200, 'с токеном');
});
await t('18.12 быстрая регистрация: отметка «человек» сразу, замеры в лиде и Telegram, лимит одной записью', async () => {
  reset({ TURNSTILE_SECRET: 's' });
  const r = await W.fetch(req('/free/register', { name: 'Дана Т.', phone: '+996555123456', ts: 'good', tm: { wait: 0, acct: 900, ts: 0, pre: 1000, bad: 5 } }, 'freeu'), env);
  eq(r.status, 200); eq((await r.json()).human, true); eq(/total;dur=\d+/.test(r.headers.get('Server-Timing') || ''), true);
  eq(!!store['bot_human/f1'], true, 'человек');
  const tm = store['free_leads/f1'].data.tm; eq([tm.acct, tm.pre, tm.bad, typeof tm.srv], [900, 1000, undefined, 'number']);
  eq(/⏱ до кнопки «в урок» ≈ /.test(tg[0]), true, tg[0]);
  eq(Object.keys(store).some((k) => k.startsWith('rl/freereg_')), true, 'счётчик лимита записан');
  reset({ TURNSTILE_SECRET: 's', TS_MODE: 'soft' });
  const r2 = await W.fetch(req('/free/register', { name: 'Дана Т.', phone: '+996555123456' }, 'freeu'), env);
  eq([r2.status, (await r2.json()).human, !!store['bot_human/f1']], [200, false, false], 'soft без капчи — без отметки');
});
await t('15.12 бесплатный урок: просмотр → через 24 ч письмо (раз), без ключа — только отметка; купивших не трогаем', async () => {
  reset({ RESEND_API_KEY: 'rk', MAIL_FROM: 'ALIEV AI LAB <hello@alievai.com>' });
  await W.fetch(req('/free/register', { name: 'Дана Т.', phone: '+996555123456' }, 'freeu'), env);
  const v = await (await W.fetch(req('/free/viewed', {}, 'freeu'), env)).json(); eq(!!v.viewedAt, true);
  const at = Date.parse(store['students/f1'].data.freeViewedAt);
  const v2 = await (await W.fetch(req('/free/viewed', {}, 'freeu'), env)).json(); eq(Date.parse(v2.viewedAt), at, 'время не сдвигается');
  const ten = (ms) => Math.ceil(ms / 600e3) * 600e3;
  eq(await mod.freeRemindTick(env, await mkD(), ten(at + 23 * 3600e3)), 0, 'рано');
  const runAt = ten(at + 24 * 3600e3 + 60e3);
  eq(await mod.freeRemindTick(env, await mkD(), runAt), 1);
  eq(calls.mail.length, 1); eq(calls.mail[0].body.to, ['dana@gmail.com']); eq(calls.mail[0].body.subject, 'Продолжим? Следующий шаг — твой герой');
  eq(store['students/f1'].data.freeRemindMail, 'sent');
  eq(await mod.freeRemindTick(env, await mkD(), runAt + 600e3), 0, 'второй раз не шлём'); eq(calls.mail.length, 1);
  // без ключа и с логином @alievai.com — письмо не уходит
  reset(); TOKENS.fa = { localId: 'fa', email: 'x@alievai.com' };
  await W.fetch(req('/free/register', { name: 'Логин', phone: '+996555123456' }, 'fa'), env); await W.fetch(req('/free/viewed', {}, 'fa'), env);
  const at2 = Date.parse(store['students/fa'].data.freeViewedAt);
  eq(await mod.freeRemindTick(env, await mkD(), ten(at2 + 25 * 3600e3)), 1); eq(store['students/fa'].data.freeRemindMail, 'no_mail'); eq(calls.mail, undefined);
});
await t('15.12 бесплатный урок: разово ставим free уроку 1 модуля 1 (не интро), второй раз не трогаем', async () => {
  reset(); put('lessons/m1-l0', { module: 1, num: 0, intro: true }); put('lessons/m1-l1', { module: 1, num: 1 }); put('lessons/m1-l2', { module: 1, num: 2 }); put('lessons/m2-l1', { module: 2, num: 1 });
  eq(await mod.freeSeedTick(await mkD()), 'm1-l1'); eq(store['lessons/m1-l1'].data.free, true); eq(store['lessons/m2-l1'].data.free, undefined);
  store['lessons/m1-l1'].data.free = false; eq(await mod.freeSeedTick(await mkD()), null); eq(store['lessons/m1-l1'].data.free, false, 'админ снял — не возвращаем');
});
await t('15.12 бесплатный урок → покупка из кабинета: в заявке uid, подтверждение — тот же ученик, Telegram с пометкой', async () => {
  reset(); put('plans/basic', { price: 4999 });
  await W.fetch(req('/free/register', { name: 'Дана Т.', phone: '+996555123456' }, 'freeu'), env);
  const o = await (await W.fetch(req('/course/order', { plan: 'basic', name: 'Дана Т.', phone: '+996555123456' }, 'freeu'), env)).json();
  const od = store['course_orders/' + o.order].data; eq([od.uid, od.email, od.fromFree], ['f1', 'dana@gmail.com', true]);
  const o2 = await (await W.fetch(req('/course/order', { plan: 'basic', name: 'Аноним', phone: '+996555123456' }, null), env)).json();
  eq(store['course_orders/' + o2.order].data.uid, undefined, 'без входа — без uid');
  const L = await (await W.fetch(req('/admin/course-orders?status=all', null, 'admin'), env)).json(); eq(L.list.find((x) => x.order === o.order).uid, 'f1');
  store['students/f1'].data.plan = 'basic'; store['students/f1'].data.unlockedModules = 1;   // админка подняла тариф
  tg.length = 0;
  eq((await W.fetch(req('/admin/course/confirm', { order: o.order, uid: 'f1', login: 'dana@gmail.com', password: '' }, 'admin'), env)).status, 200);
  eq(store['free_leads/f1'].data.converted, true); eq(tg.some((x) => x.includes('🆓 Пришёл с бесплатного урока 1')), true, tg.join('|'));
  const s = await (await W.fetch(req(`/course/status?order=${o.order}&key=${o.key}`, null, null), env)).json(); eq([s.status, s.own, s.access.login], ['paid', true, 'dana@gmail.com']);
});
await t('15.12 автопроверка кабинета: вход только по OIDC GitHub этого workflow из main; карточка тестового ученика; кто входил в окно', async () => {
  const { privateKey: gk, publicKey: gp } = generateKeyPairSync('rsa', { modulusLength: 2048 });
  const jwk = { ...gp.export({ format: 'jwk' }), kid: 'k1' }, keys = async () => ({ keys: [jwk] });
  const { createSign } = await import('node:crypto');
  const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
  const mk = (cl, key = gk, kid = 'k1') => { const hp = b64({ alg: 'RS256', kid }) + '.' + b64(cl); const s = createSign('RSA-SHA256'); s.update(hp); return hp + '.' + s.sign(key).toString('base64url'); };
  const now = Date.now(), good = { iss: 'https://token.actions.githubusercontent.com', aud: 'aliev-ktest', repository: 'vashdrugdubai/aliev-ai-lab', ref: 'refs/heads/main',
    job_workflow_ref: 'vashdrugdubai/aliev-ai-lab/.github/workflows/kabinet-selftest.yml@refs/heads/main', exp: Math.floor(now / 1000) + 300, nbf: Math.floor(now / 1000) - 10, run_id: '42' };
  const rq = (tok) => new Request('https://x/ktest/start', { method: 'POST', headers: { Authorization: 'Bearer ' + tok } });
  eq(!!(await mod.ghOidcOk(rq(mk(good)), now, keys)), true, 'верный токен');
  const { privateKey: evil } = generateKeyPairSync('rsa', { modulusLength: 2048 });
  for (const [why, tok] of [['чужой ключ', mk(good, evil)], ['чужой репозиторий', mk({ ...good, repository: 'evil/aliev-ai-lab' })], ['другой workflow', mk({ ...good, job_workflow_ref: 'vashdrugdubai/aliev-ai-lab/.github/workflows/x.yml@refs/heads/main' })],
    ['ветка не main', mk({ ...good, ref: 'refs/heads/claude/x', job_workflow_ref: 'vashdrugdubai/aliev-ai-lab/.github/workflows/kabinet-selftest.yml@refs/heads/claude/x' })], ['другой aud', mk({ ...good, aud: 'x' })], ['просрочен', mk({ ...good, exp: Math.floor(now / 1000) - 5 })], ['мусор', 'abc']])
    eq(await mod.ghOidcOk(rq(tok), now, keys), null, why);
  const s = mod.ktStudent('r3-2026-12-15', new Date(0));
  eq([s.plan, s.unlockedModules, s.selftest, s.consentV, s.pwAsked, s.status, s.slots.length], ['group', 3, true, 'r3-2026-12-15', true, 'active', 0]);
  const sf = mod.ktStudent('r3', new Date(0), 'free'); eq([sf.plan, sf.unlockedModules], ['free', 0], 'ktest free');
  eq(mod.ktStudent('r3', new Date(0), 'admin').plan, 'group', 'чужой тариф → group');
  const L = mod.loginsIn([
    { id: 'a', data: { name: 'Айгерим', email: 'aigerim@alievai.com', plan: 'basic', lastLoginAt: '2026-12-15T16:40:00Z' } },
    { id: 'b', data: { name: 'Бакыт', email: 'bakyt@alievacademy.com', plan: 'group', lastLoginAt: '2026-12-15T10:00:00Z', devices: [{ k: 'x', last: '2026-12-15T16:50:00Z' }] } },
    { id: 'c', data: { name: 'Вне окна', email: 'c@alievai.com', lastLoginAt: '2026-12-15T17:30:00Z' } },
    { id: 'ktest-bot', data: { name: 'Автотест', selftest: true, lastLoginAt: '2026-12-15T16:45:00Z' } },
    { id: 'd', data: { name: 'Удалён', status: 'deleted', lastLoginAt: '2026-12-15T16:45:00Z' } }], Date.parse('2026-12-15T16:32:00Z'), Date.parse('2026-12-15T16:57:00Z'));
  eq(L.map((x) => [x.login, x.plan]), [['aigerim', 'Старт'], ['bakyt', 'С наставником']]);
  reset(); const r = await W.fetch(new Request('https://x/ktest/start', { method: 'POST', headers: { Authorization: 'Bearer abc' } }), env);
  eq(r.status, 401, 'без OIDC — 401');
});

await t('16.12: /admin/bunny-upload — видео в Bunny + подпись TUS, только админ, ключ не уходит в браузер', async () => {
  reset();
  eq((await W.fetch(req('/admin/bunny-upload', { libraryId: '123', title: 'x' }, 'admin'), env)).status, 503, 'без ключа — 503');
  const env2 = { ...env, BUNNY_STREAM_KEY: 'BKEY' }, seen = [], prev = globalThis.fetch;
  globalThis.fetch = async (url, opt = {}) => {
    if (String(url).startsWith('https://video.bunnycdn.com/')) { seen.push({ url: String(url), key: opt.headers.AccessKey, body: JSON.parse(opt.body) }); return Response.json({ guid: 'g-1', title: 'x' }); }
    return prev(url, opt);
  };
  try {
    eq((await W.fetch(req('/admin/bunny-upload', { libraryId: '123', title: 'x' }, 'stu'), env2)).status, 403, 'ученик — 403');
    eq((await W.fetch(req('/admin/bunny-upload', { libraryId: '12a', title: 'x' }, 'admin'), env2)).status, 400, 'кривой libraryId');
    const r = await W.fetch(req('/admin/bunny-upload', { libraryId: '123', title: 'EN · Урок 2' }, 'admin'), env2); const j = await r.json();
    eq([r.status, j.videoId, j.libraryId, seen.length, seen[0].url, seen[0].key, seen[0].body.title], [200, 'g-1', '123', 1, 'https://video.bunnycdn.com/library/123/videos', 'BKEY', 'EN · Урок 2']);
    const want = (await import('node:crypto')).createHash('sha256').update('123' + 'BKEY' + j.expire + 'g-1').digest('hex');
    eq([j.signature, JSON.stringify(j).includes('BKEY'), j.expire > Date.now() / 1000 + 3600], [want, false, true], 'подпись TUS верная, ключа в ответе нет');
  } finally { globalThis.fetch = prev; }
});

await t('16.12: проба Kling 4.5 — черновик 480p 5 сек, один раз, units из ответа, ролик в R2', async () => {
  reset({ KLING45_PROBE: '1', KLING_API_KEY: 'ak:sk' });
  let st = 'processing';
  provReply = (url, opt) => {
    if (url.includes('/image-to-video/kling-4.5-preview')) return Response.json({ code: 0, data: { id: 'T45', status: 'submitted' } });
    if (url.includes('/tasks?task_ids=T45')) return Response.json({ code: 0, data: [{ id: 'T45', status: st, outputs: st === 'succeeded' ? [{ type: 'video', id: 'D1', url: 'https://cdn.example/k45.mp4', duration: '5.0', expires_at: 1 }] : [], usage: { output_duration: '5' }, billing: [{ charge_type: 'unit', amount: '1.55', package_type: 'video' }] }] });
    return new Response('?', { status: 500 });
  };
  await mod.kling45ProbeTick(env, await mkD());
  const post = calls.prov.find((c) => c.method === 'POST');
  eq([post.body.settings, post.body.contents.map((c) => c.type)], [{ duration: 5, resolution: '480p' }, ['prompt', 'first_frame']]);
  eq(store['studio_meta/kling45probe'].data.status, 'queued');
  await mod.kling45ProbeTick(env, await mkD()); eq(store['studio_meta/kling45probe'].data.status, 'running');
  st = 'succeeded'; await mod.kling45ProbeTick(env, await mkD());
  const r = store['studio_meta/kling45probe'].data;
  eq([r.status, r.units, r.draftId, !!r.key && r2.m.has(r.key)], ['succeeded', 1.55, 'D1', true]);
  const n = calls.prov.length; await mod.kling45ProbeTick(env, await mkD()); eq(calls.prov.length, n, 'второй раз не запускается');
  if (!tg.some((x) => /Kling 4\.5/.test(x))) throw new Error('нет Telegram');
  reset({ KLING_API_KEY: 'ak:sk' }); await mod.kling45ProbeTick(env, await mkD()); eq(calls.prov, undefined, 'без флага — ничего');
});

await t('20.12 вход DDF закрыт до согласия HR: новый сотрудник не регистрируется, ссылку не шлём; уже зарегистрированный — вход как был', async () => {
  reset({ DDF_OPEN: '0', RESEND_API_KEY: 're' });
  TOKENS.ddfNew = { localId: 'dn', email: 'new@ddf.ae', emailVerified: true };
  TOKENS.ddfOld = { localId: 'do', email: 'old@ddf.ae', emailVerified: true };
  put('students/do', { plan: 'ddf', status: 'active', email: 'old@ddf.ae' });
  const r1 = await W.fetch(req('/ddf/register', { name: 'New Person' }, 'ddfNew'), env); eq(r1.status, 403); eq((await r1.json()).error, 'closed');
  eq(store['students/dn'], undefined, 'карточка не создана');
  const r2 = await W.fetch(req('/ddf/register', { name: 'Old Person' }, 'ddfOld'), env); eq(r2.status, 200); eq((await r2.json()).already, true, 'старый входит');
  eq(store['students/do'].data.status, 'active', 'данные не тронуты');
  const r3 = await W.fetch(req('/ddf/link', { email: 'new@ddf.ae', ts: 'err:x' }, null), env); eq(r3.status, 403); eq((await r3.json()).error, 'closed');
});
await t('30.12 личное приглашение DDF: при закрытом входе проходит только приглашённый адрес', async () => {
  reset({ DDF_OPEN: '0', RESEND_API_KEY: 're', DDF_INVITE: 'cd7294ab1fdc86ee4a43c372dea5cf1bffc5c9c266e860560642fc9646d66aad' });
  TOKENS.ddfInv = { localId: 'di', email: 'Invited@ddf.ae', emailVerified: true };
  TOKENS.ddfInvPw = { localId: 'dj', email: 'invited@ddf.ae', emailVerified: false };
  TOKENS.ddfNot = { localId: 'dk', email: 'other@ddf.ae', emailVerified: true };
  eq((await W.fetch(req('/ddf/link', { email: 'invited@ddf.ae', ts: 'err:x' }, null), env)).status, 200, 'ссылка уходит');
  eq((await W.fetch(req('/ddf/link', { email: 'other@ddf.ae', ts: 'err:x' }, null), env)).status, 403, 'другим — нет');
  eq((await W.fetch(req('/ddf/register', { name: 'In Vited' }, 'ddfInvPw'), env)).status, 403, 'почта не подтверждена');
  eq((await W.fetch(req('/ddf/register', { name: 'Ot Her' }, 'ddfNot'), env)).status, 403, 'другим — нет');
  eq((await W.fetch(req('/ddf/register', { name: 'In Vited' }, 'ddfInv'), env)).status, 200);
  eq([store['students/di'].data.plan, store['students/di'].data.unlockedModules, store['students/dk']], ['ddf', 3, undefined]);
});

await t('18.12/19.12 DDF Staff: только подтверждённая почта @ddf.ae или @dubaidutyfree.com → тариф ddf, все модули, без кредитов (19.12), TG со счётчиком; без города/IP/GPS', async () => {
  reset();
  TOKENS.ddf1 = { localId: 'd1', email: 'Anna.Smith@dubaidutyfree.com', emailVerified: true };
  TOKENS.ddf2 = { localId: 'd2', email: 'raj@dubaidutyfree.com', emailVerified: true };
  TOKENS.ddfPw = { localId: 'dp', email: 'fake@dubaidutyfree.com', emailVerified: false };
  TOKENS.ddfOther = { localId: 'dx', email: 'anna@gmail.com', emailVerified: true };
  TOKENS.ddfSub = { localId: 'ds', email: 'x@mail.dubaidutyfree.com.evil.io', emailVerified: true };
  eq((await W.fetch(req('/ddf/register', { name: 'Anna Smith' }, null), env)).status, 401, 'без входа');
  eq((await W.fetch(req('/ddf/register', { name: 'Anna Smith' }, 'ddfPw'), env)).status, 403, 'почта не подтверждена ссылкой (аккаунт с паролем)');
  eq((await W.fetch(req('/ddf/register', { name: 'Anna Smith' }, 'ddfOther'), env)).status, 403, 'чужой домен');
  eq((await W.fetch(req('/ddf/register', { name: 'Anna Smith' }, 'ddfSub'), env)).status, 403, 'похожий домен');
  eq((await W.fetch(req('/ddf/register', { name: 'A' }, 'ddf1'), env)).status, 400, 'короткое имя');
  const r = await W.fetch(req('/ddf/register', { name: 'Anna Smith' }, 'ddf1'), env); eq(r.status, 200);
  const st = store['students/d1'].data;
  eq([st.plan, st.unlockedModules, st.status, st.email, st.payType, st.lang, st.noGeo, st.pwAsked], ['ddf', 3, 'active', 'anna.smith@dubaidutyfree.com', 'free', 'en', true, true]);
  eq(store['studio_users/d1']?.data?.credits ?? 0, 0, '19.12: кредиты DDF не начисляются');
  eq(Object.keys(store).some((k) => k.startsWith('studio_users/d1/history/')), false, 'нет записи начисления');
  eq(!!store['bot_human/d1'], true, 'отметка «человек»');
  eq(tg.at(-1), '🛍 DDF Staff: новый сотрудник\nAnna Smith · anna.smith@dubaidutyfree.com\nВсего зарегистрировались: 1');
  eq((await (await W.fetch(req('/ddf/register', { name: 'Anna Smith' }, 'ddf1'), env)).json()).already, true, 'повтор'); eq(store['studio_users/d1']?.data?.credits ?? 0, 0, 'и при повторе');
  // 19.12: основной домен DDF — @ddf.ae; похожие домены не проходят
  TOKENS.ddfAe = { localId: 'da', email: 'Omar.K@DDF.ae', emailVerified: true };
  TOKENS.ddfAeSub = { localId: 'db', email: 'x@ddf.ae.evil.io', emailVerified: true };
  TOKENS.ddfAeSub2 = { localId: 'dc', email: 'x@mail.ddf.ae', emailVerified: true };
  eq((await W.fetch(req('/ddf/register', { name: 'X Y' }, 'ddfAeSub'), env)).status, 403, 'ddf.ae.evil.io');
  eq((await W.fetch(req('/ddf/register', { name: 'X Y' }, 'ddfAeSub2'), env)).status, 403, 'поддомен ddf.ae');
  eq((await W.fetch(req('/ddf/register', { name: 'Omar K' }, 'ddfAe'), env)).status, 200, '@ddf.ae принят');
  // тестовый вход автора удалён (19.12 «удаляй»): +ddf и любые gmail — нет
  eq([mod.isDdfMail('Aybek.Alliev+ddf@gmail.com'), mod.isDdfMail('aybek.alliev@gmail.com'), mod.isDdfMail('aybek.alliev+x@gmail.com'), mod.isDdfMail('a@gmail.com')], [false, false, false, false]);
  eq([store['students/da'].data.plan, store['students/da'].data.email], ['ddf', 'omar.k@ddf.ae']);
  eq((await W.fetch(req('/ddf/register', { name: 'Raj Kumar' }, 'ddf2'), env)).status, 200); eq(/Всего зарегистрировались: 3/.test(tg.at(-1)), true, 'счётчик 3');
  store['students/d2'].data.status = 'blocked'; eq((await W.fetch(req('/ddf/register', { name: 'Raj Kumar' }, 'ddf2'), env)).status, 403, 'отключён админом');
  // уже ученик с другим тарифом
  TOKENS.ddf3 = { localId: 's7', email: 'b@dubaidutyfree.com', emailVerified: true }; put('students/s7', { plan: 'basic', status: 'active' });
  eq((await W.fetch(req('/ddf/register', { name: 'B B' }, 'ddf3'), env)).status, 409);
  // студия: цены ученика ×1,3
  const pr = await (await W.fetch(req('/prices', null, 'ddf1'), env)).json(); eq(pr.student, true, 'DDF — цены ученика');
  // вход: город/страна по IP не пишутся
  const rq = req('/auth/login', { sid: 'S1', k: 'kD', os: 'iPhone', br: 'Safari' }, 'ddf1'); Object.defineProperty(rq, 'cf', { value: { city: 'Dubai', country: 'AE', asOrganization: 'Etisalat', asn: 5384 } });
  eq((await (await W.fetch(rq, env)).json()).ok, true);
  const d = store['students/d1'].data; eq([d.lastLogin.city, d.lastLogin.country, d.lastLogin.isp, d.slots[0].city, d.devices[0].city], [undefined, undefined, undefined, undefined, undefined], 'без места при входе');
  // подпись правил: ни IP, ни города, ни GPS; Telegram без места; повтор не шлёт второй раз
  put('consents/d1', { v: 'r3', name: 'Anna Smith', sig: 'data:image/png;base64,iVBORw0KGgo=', device: 'UA | 390×844' });
  const n0 = tg.length, cq = req('/auth/consent-ip', { v: 'r3', geo: { lat: 25.25, lon: 55.36, acc: 10 } }, 'ddf1'); Object.defineProperty(cq, 'cf', { value: { city: 'Dubai', country: 'AE' } });
  eq((await W.fetch(cq, env)).status, 200); await new Promise((r) => setTimeout(r, 20));
  const c = store['consents/d1'].data; eq([c.ip, c.city, c.country, c.gpsLat, c.gpsStatus, c.isp, c.homeCountry, c.ipOther], [undefined, undefined, undefined, undefined, undefined, undefined, '', false]); eq(!!c.ipAt, true);
  const h = store['consents_hist/d1_r3'].data; eq([h.city, h.gpsLat, h.plan], [undefined, undefined, 'ddf']);
  const cap = tg.slice(n0).join('\n'); eq(/DDF Staff: место не определяется/.test(cap) && !/По IP|Геопозиция|Dubai/.test(cap), true, cap);
  eq((await W.fetch(req('/auth/consent-ip', { v: 'r3' }, 'ddf1'), env)).status, 200); await new Promise((r) => setTimeout(r, 20)); eq(tg.length, n0 + 1, 'второй раз не шлём');
});

await t('18.12 Домовой для DDF Staff: только по входу с тарифом ddf — English, база DDF, без тарифов/MBank; флаг без входа ничего не включает', async () => {
  reset(); put('plans/basic', { name: { ru: 'Базовый' }, price: 4999, features: { ru: ['14 уроков'] } });
  TOKENS.ddfA = { localId: 'dA', email: 'a@dubaidutyfree.com', emailVerified: true }; put('students/dA', { plan: 'ddf', status: 'active' });
  const ask = (token, extra) => W.fetch(new Request('https://studio.example/assistant', { method: 'POST', headers: { Origin: 'https://alievai.com', 'Content-Type': 'application/json', 'CF-Connecting-IP': '5.5.5.5', ...(token ? { Authorization: 'Bearer ' + token } : {}) }, body: JSON.stringify({ q: 'How much does it cost?', lang: 'ru', dev: 'x' + Math.random(), ...extra }) }), env);
  claudeReply = verdict({ answer: 'For DDF staff the course is free.', known: true, off_topic: false });
  let j = await (await ask('ddfA', { ddf: 1 })).json(); eq(j.a, 'For DDF staff the course is free.');
  let sys = calls.claude.at(-1).body.system[0].text;
  eq([sys.includes('KNOWLEDGE BASE (DDF STAFF)'), sys.includes('4 999'), sys.includes('Write in English')], [true, false, true], 'DDF: своя база, без тарифов');
  eq(sys.includes('Тарифов три'), false, 'общей базы знаний нет');
  await ask(null, { ddf: 1 }); sys = calls.claude.at(-1).body.system[0].text; eq(sys.includes('DDF STAFF'), false, 'флаг без входа — обычный Домовой');
  put('students/dA', { plan: 'basic', status: 'active' }); await ask('ddfA', { ddf: 1 }); eq(calls.claude.at(-1).body.system[0].text.includes('DDF STAFF'), false, 'не DDF — обычный');
});

await t('18.12 English уроков для DDF: Haiku переводит описание/ДЗ/шпаргалку из базы; повтор не трогает; изменили русский — заново; enManual — не трогаем', async () => {
  reset({ ANTHROPIC_API_KEY: 'k' });
  put('lessons/m1-l1', { module: 1, num: 1, description: 'Что будем делать', homework: 'Придумайте героя', cheatsheet: '' });
  put('lessons/m1-l2', { module: 1, num: 2, description: 'Описание', homework: '', enManual: true });
  put('lessons/m1-l3', { module: 1, num: 3 });
  claudeReply = verdict({ description: 'What we will do', homework: 'Come up with a hero', cheatsheet: '' });
  const D = await mkD();
  eq(await mod.lessonsEnTick(env, D, true), 1, 'переведён один урок (ручной и пустой пропущены)');
  const l = store['lessons/m1-l1'].data; eq([l.descriptionEn, l.homeworkEn, l.cheatsheetEn], ['What we will do', 'Come up with a hero', '']);
  const sent = JSON.parse(calls.claude.at(-1).body.messages[0].content); eq(sent.homework, 'Придумайте героя');
  eq(await mod.lessonsEnTick(env, D, true), 0, 'второй раз — ничего');
  store['lessons/m1-l1'].data.homework = 'Придумайте двух героев'; claudeReply = verdict({ description: 'What we will do', homework: 'Come up with two heroes', cheatsheet: '' });
  eq(await mod.lessonsEnTick(env, D, true), 1, 'русский изменился — перевод заново'); eq(store['lessons/m1-l1'].data.homeworkEn, 'Come up with two heroes');
  eq(store['lessons/m1-l2'].data.descriptionEn, undefined, 'enManual не тронут');
  reset({}); eq(await mod.lessonsEnTick(env, await mkD(), true), 0, 'без ключа — ничего');
});

await t('18.12 смена тарифа в /dubai → кредиты по тарифу ОДИН раз; подтверждение заявки после смены не дублирует; старые начисления узнаём; аудит', async () => {
  reset({ OPEN: '0' });
  put('students/ak', { email: 'akusha@alievai.com', name: 'Акуша', plan: 'group', unlockedModules: 3, status: 'active', payType: 'paid' });
  let r = await (await W.fetch(req('/admin/plan-credits', { uid: 'ak', plan: 'group' }, 'admin'), env)).json();
  eq([r.credits, r.already, r.balance], [3000, false, 3000]); eq(cr('ak'), 3000);
  r = await (await W.fetch(req('/admin/plan-credits', { uid: 'ak', plan: 'group' }, 'admin'), env)).json();
  eq([r.credits, r.already, r.balance], [0, true, 3000], 'повторно не начисляем'); eq(cr('ak'), 3000);
  eq((await W.fetch(req('/admin/plan-credits', { uid: 'ak', plan: 'group' }, 'stu'), env)).status, 403, 'только админ');
  eq((await W.fetch(req('/admin/plan-credits', { uid: 'ak', plan: 'basic' }, 'admin'), env)).status, 409, 'тариф в базе другой');
  eq((await W.fetch(req('/admin/plan-credits', { uid: 'nobody', plan: 'group' }, 'admin'), env)).status, 404);
  // заявка на тот же тариф после ручной смены → кредитов второй раз нет
  put('plans/group', { price: 43999, seatsLeft: 3 });
  const o = await (await W.fetch(req('/course/order', { plan: 'group', name: 'Акуша', phone: '+996700111333' }, null), env)).json();
  await W.fetch(req('/course/paid', { order: o.order, key: o.key }, null), env);
  const c = await (await W.fetch(req('/admin/course/confirm', { order: o.order, uid: 'ak', login: 'akusha@alievai.com', password: '' }, 'admin'), env)).json();
  eq([c.status, c.credits], ['paid', 0]); eq(cr('ak'), 3000);
  // старое начисление (до метки) при подтверждении заявки → смена тарифа не дублирует
  put('students/old', { email: 'old@alievai.com', plan: 'mentor', status: 'active' }); put('studio_users/old', { credits: 400 });
  put('studio_users/old/history/c123', { kind: 'admin_credit', credits: 1000, note: 'Курс, тариф «Мини-группа»: кредиты студии' });
  r = await (await W.fetch(req('/admin/plan-credits', { uid: 'old', plan: 'mentor' }, 'admin'), env)).json();
  eq([r.credits, r.already, r.legacy], [0, true, 'c123']); eq(cr('old'), 400);
  // повышение тарифа: mentor → group даёт кредиты group один раз
  store['students/old'].data.plan = 'group';
  r = await (await W.fetch(req('/admin/plan-credits', { uid: 'old', plan: 'group' }, 'admin'), env)).json(); eq([r.credits, cr('old')], [3000, 3400]);
  put('students/nocr', { email: 'n@alievai.com', name: 'Н', plan: 'basic', status: 'active' });
  const a = await (await W.fetch(req('/admin/plan-credits/audit', null, 'admin'), env)).json();
  const by = Object.fromEntries(a.list.map((x) => [x.uid, x]));
  eq([by.ak.got, by.ak.balance, by.old.got, by.nocr.got, by.nocr.due], [true, 3000, true, false, 1000]);
});
await t('18.12 «Кредиты по тарифу»: статус «Уже начислено» — после заявки, после «Изменить», после ручного начисления на ту же сумму', async () => {
  reset({ OPEN: '0' });
  put('students/a', { email: 'a@alievai.com', plan: 'group', status: 'active' });
  let g = await (await W.fetch(req('/admin/plan-credits?uid=a', null, 'admin'), env)).json(); eq([g.got, g.due, g.plan], [false, 3000, 'group']);
  await W.fetch(req('/admin/plan-credits', { uid: 'a', plan: 'group' }, 'admin'), env);
  g = await (await W.fetch(req('/admin/plan-credits?uid=a', null, 'admin'), env)).json(); eq([g.got, g.how], [true, 'mark']);
  // как у Акуши: «Начислить кредиты» вручную 3000 без тарифа в комментарии
  put('students/ak', { email: 'akusha@alievai.com', plan: 'group', status: 'active' });
  await W.fetch(req('/admin/credits', { uid: 'ak', amount: 3000, note: 'оплатила' }, 'admin'), env); eq(cr('ak'), 3000);
  g = await (await W.fetch(req('/admin/plan-credits?uid=ak', null, 'admin'), env)).json(); eq([g.got, g.how], [true, 'manual_same_sum']);
  const r = await (await W.fetch(req('/admin/plan-credits', { uid: 'ak', plan: 'group' }, 'admin'), env)).json(); eq([r.credits, r.already], [0, true]); eq(cr('ak'), 3000, 'второй раз нет');
  // подарок на другую сумму — не считается начислением по тарифу
  put('students/b', { email: 'b@alievai.com', plan: 'basic', status: 'active' });
  await W.fetch(req('/admin/credits', { uid: 'b', amount: 100, note: 'подарок' }, 'admin'), env);
  g = await (await W.fetch(req('/admin/plan-credits?uid=b', null, 'admin'), env)).json(); eq(g.got, false);
  eq((await W.fetch(req('/admin/plan-credits?uid=b', null, 'stu'), env)).status, 403);
});
await t('21.12 лимит 2 устройства на ВСЕХ тарифах: mentor/group без авто-безлимита, безлимит за 990 не продаётся', async () => {
  for (const plan of ['basic', 'mentor', 'group']) {
    reset({ OPEN: '0' }); put('students/s1', { status: 'active', plan, name: 'Айгерим', email: 'aigerim@alievacademy.com' });
    eq(mod.devPlusOn(store['students/s1'].data), false, plan);
    await W.fetch(req('/auth/login', { sid: 'A', k: 'k1' }, 'stu'), env);
    const j = await (await W.fetch(req('/auth/login', { sid: 'B', k: 'k2' }, 'stu'), env)).json(); eq([j.max, j.plus], [2, false], plan);
    eq((await (await W.fetch(req('/auth/login', { sid: 'C', k: 'k3' }, 'stu'), env)).json()).limit, true, plan + ': 3-е устройство');
    const i = await (await W.fetch(req('/devplus/info', null, 'stu'), env)).json(); eq([i.on, i.canBuy, i.max], [false, false, 2], plan);
    eq((await W.fetch(req('/devplus/order', {}, 'stu'), env)).status, 403, plan + ': заявку 990 не принимаем');
  }
});
await t('18.12/20.12 «Безлимит устройств» (включён вручную в /dubai): все входы живут одновременно, лимита нет; release не выбивает остальных', async () => {
  reset({ OPEN: '0' }); put('students/s1', { status: 'active', plan: 'group', devPlus: true, name: 'Айгерим', email: 'aigerim@alievacademy.com' });
  let j = await (await W.fetch(req('/auth/login', { sid: 'A', k: 'k1', os: 'iPhone', br: 'Safari' }, 'stu'), env)).json(); eq([j.ok, j.max, j.plus], [true, 20, true]);
  j = await (await W.fetch(req('/auth/login', { sid: 'B', k: 'k2', os: 'Mac', br: 'Chrome' }, 'stu'), env)).json(); eq([j.ok, j.warn], [true, false]);
  j = await (await W.fetch(req('/auth/login', { sid: 'C', k: 'k3', os: 'iPad', br: 'Safari' }, 'stu'), env)).json(); eq([j.ok, j.warn, j.n], [true, false, 3]);
  const n0 = tg.length;
  j = await (await W.fetch(req('/auth/login', { sid: 'D', k: 'k4', os: 'Windows', br: 'Edge' }, 'stu'), env)).json(); eq([j.ok, j.limit, j.warn, j.n], [true, undefined, false, 4], '4-е устройство пускаем');
  for (let i = 5; i <= 24; i++) eq((await (await W.fetch(req('/auth/login', { sid: 'X' + i, k: 'k' + i }, 'stu'), env)).json()).ok, true, 'вход ' + i);
  eq(tg.length, n0, 'без Telegram «Лимит устройств»');
  for (const sid of ['X24', 'X10']) eq((await (await W.fetch(req('/auth/check?sid=' + sid, null, 'stu'), env)).json()).kicked, false, 'жив: ' + sid);
  eq(store['students/s1'].data.slots.length, mod.DEV_MAX_PLUS, 'хранится не больше 20 устройств');
  // дальше — прежние проверки на 3 устройствах
  put('students/s1', { status: 'active', plan: 'group', devPlus: true, name: 'Айгерим', email: 'aigerim@alievacademy.com', slots: [], sessions: {}, sessionId: '', sessionDev: '' });
  for (const [sid, k] of [['A', 'k1'], ['B', 'k2'], ['C', 'k3']]) await W.fetch(req('/auth/login', { sid, k, os: 'Mac', br: 'Safari' }, 'stu'), env);
  for (const sid of ['A', 'B', 'C']) eq((await (await W.fetch(req('/auth/check?sid=' + sid, null, 'stu'), env)).json()).kicked, false, 'все три живы: ' + sid);
  // тот же телефон, другой браузер — заменяет вход этого телефона
  await W.fetch(req('/auth/login', { sid: 'A2', k: 'k1', os: 'iPhone', br: 'Chrome' }, 'stu'), env);
  eq((await (await W.fetch(req('/auth/check?sid=A', null, 'stu'), env)).json()).kicked, true);
  eq((await (await W.fetch(req('/auth/check?sid=B', null, 'stu'), env)).json()).kicked, false);
  eq(mod.sessAlive(store['students/s1'].data, 'C'), true);
  // ноутбук выходит на iPad: iPad закрыт, остальные живы
  j = await (await W.fetch(req('/auth/release', { sid: 'B', k: 'k3' }, 'stu'), env)).json(); eq([j.ok, j.self, j.devices.length], [true, false, 2]);
  eq((await (await W.fetch(req('/auth/check?sid=C', null, 'stu'), env)).json()).kicked, true);
  eq((await (await W.fetch(req('/auth/check?sid=A2', null, 'stu'), env)).json()).kicked, false);
  // сам на себе
  j = await (await W.fetch(req('/auth/release', { sid: 'B', k: 'k2' }, 'stu'), env)).json(); eq([j.ok, j.self], [true, true]);
  eq((await (await W.fetch(req('/auth/check?sid=B', null, 'stu'), env)).json()).kicked, true);
  eq((await (await W.fetch(req('/auth/check?sid=A2', null, 'stu'), env)).json()).kicked, false);
  // basic — как раньше (2 места, один вход)
  put('students/s1', { status: 'active', plan: 'basic' });
  await W.fetch(req('/auth/login', { sid: 'A', k: 'k1' }, 'stu'), env); j = await (await W.fetch(req('/auth/login', { sid: 'B', k: 'k2' }, 'stu'), env)).json(); eq([j.max, j.plus, j.warn], [2, false, true]);
  eq((await (await W.fetch(req('/auth/check?sid=A', null, 'stu'), env)).json()).kicked, true);
  eq((await (await W.fetch(req('/auth/login', { sid: 'C', k: 'k3' }, 'stu'), env)).json()).limit, true);
});
await t('19.12 DDF: без лимита устройств — любое число входов, никто не выбит, Telegram о лимите нет', async () => {
  reset({ OPEN: '0' }); put('students/s1', { status: 'active', plan: 'ddf', name: 'Omar', email: 'omar@ddf.ae', devPlusOff: true });
  const n0 = tg.length;
  for (let i = 1; i <= 25; i++) { const j = await (await W.fetch(req('/auth/login', { sid: 'S' + i, k: 'k' + i, os: 'iPhone', br: 'Safari' }, 'stu'), env)).json(); eq([j.ok, j.limit, j.warn, j.nolimit], [true, undefined, false, true], 'вход ' + i); }
  for (const sid of ['S1', 'S5', 'S25']) eq((await (await W.fetch(req('/auth/check?sid=' + sid, null, 'stu'), env)).json()).kicked, false, 'жив ' + sid);
  eq(store['students/s1'].data.slots.length, mod.DEV_MAX_DDF, 'хранится не больше 20 устройств');
  eq(tg.length, n0, 'без Telegram «Лимит устройств»');
  // обычный ученик — как было
  put('students/s1', { status: 'active', plan: 'basic', slots: [], sessions: {} });
  await W.fetch(req('/auth/login', { sid: 'A', k: 'k1' }, 'stu'), env); await W.fetch(req('/auth/login', { sid: 'B', k: 'k2' }, 'stu'), env);
  eq((await (await W.fetch(req('/auth/login', { sid: 'C', k: 'k3' }, 'stu'), env)).json()).limit, true);
});
await t('18.12 «Безлимит устройств»: старая заявка 990 (до 21.12) → подтверждение в /dubai → опция; выключить; возврат', async () => {
  reset({ OPEN: '0' }); put('students/s1', { status: 'active', plan: 'basic', name: 'Айгерим', email: 'aigerim@alievacademy.com' });
  let i = await (await W.fetch(req('/devplus/info', null, 'stu'), env)).json(); eq([i.on, i.canBuy, i.price, i.max, i.pending], [false, false, 990, 2, null]);
  eq((await W.fetch(req('/devplus/order', {}, 'stu'), env)).status, 403, '21.12: новые заявки не принимаем');
  const o = { order: 'stdvold1234' }; put('studio_payments/stdvold1234', { uid: 's1', email: 'aigerim@alievacademy.com', kind: 'devplus', pack: 'devplus', amount: 990, credits: 0, currency: 'KGS', method: 'mbank', status: 'pending', code: 'DV-S1', student: true, createdAt: new Date() });
  eq(store['studio_payments/' + o.order].data.kind, 'devplus');
  eq((await (await W.fetch(req('/pay/my', null, 'stu'), env)).json()).list?.length ?? 0, 0, 'в студии заявка не видна');
  i = await (await W.fetch(req('/devplus/info', null, 'stu'), env)).json(); eq(i.pending.order, o.order);
  eq((await W.fetch(req('/admin/pay/confirm', { order: o.order }, 'stu'), env)).status, 403);
  const c = await (await W.fetch(req('/admin/pay/confirm', { order: o.order }, 'admin'), env)).json(); eq([c.ok, c.devplus, c.credited], [true, true, 0]);
  eq([store['students/s1'].data.devPlus, store['studio_payments/' + o.order].data.status], [true, 'paid']); eq(store['studio_users/s1'], undefined, 'кредиты не начисляются');
  eq((await (await W.fetch(req('/admin/pay/confirm', { order: o.order }, 'admin'), env)).json()).ok, false, 'повтор');
  i = await (await W.fetch(req('/devplus/info', null, 'stu'), env)).json(); eq([i.on, i.max, i.canBuy], [true, 20, false]);
  // вход, сделанный ещё без опции (A0 на k1), не выбивается входом с другого устройства после включения
  put('students/s1', { ...store['students/s1'].data, sessionId: 'A0', sessionDev: 'k1', slots: [{ k: 'k1', last: new Date().toISOString() }], sessions: {} });
  eq((await (await W.fetch(req('/auth/login', { sid: 'B0', k: 'k2' }, 'stu'), env)).json()).ok, true);
  eq([mod.sessAlive(store['students/s1'].data, 'A0'), mod.sessAlive(store['students/s1'].data, 'B0')], [true, true], 'старый вход перенесён');
  put('students/s1', { ...store['students/s1'].data, slots: [], sessions: {}, sessionId: '', sessionDev: '' });
  for (const [sid, k] of [['A', 'k1'], ['B', 'k2'], ['C', 'k3']]) eq((await (await W.fetch(req('/auth/login', { sid, k }, 'stu'), env)).json()).ok, true);
  store['students/s1'].data.slots.forEach((d, i) => { d.last = new Date(Date.now() - (3 - i) * 60e3).toISOString(); });   // C — самый свежий
  // выключить в /dubai: остаются 2 последних устройства и один вход
  eq((await W.fetch(req('/devplus/admin', { uid: 's1', on: false }, 'stu'), env)).status, 403);
  let a = await (await W.fetch(req('/devplus/admin', { uid: 's1', on: false }, 'admin'), env)).json(); eq([a.ok, a.on, a.max], [true, false, 2]);
  let d = store['students/s1'].data; eq([d.devPlus, d.devPlusOff, d.slots.length, d.sessionId], [false, true, 2, 'C']);
  eq((await (await W.fetch(req('/auth/check?sid=A', null, 'stu'), env)).json()).kicked, true);
  eq((await (await W.fetch(req('/auth/check?sid=C', null, 'stu'), env)).json()).kicked, false);
  // включить снова вручную; group с devPlusOff — выключено, включение снимает
  a = await (await W.fetch(req('/devplus/admin', { uid: 's1', on: true }, 'admin'), env)).json(); eq([a.on, a.max], [true, 20]);
  put('students/g', { status: 'active', plan: 'mentor', devPlusOff: true }); eq(mod.devPlusOn(store['students/g'].data), false);
  a = await (await W.fetch(req('/devplus/admin', { uid: 'g', on: true }, 'admin'), env)).json(); eq([a.on, store['students/g'].data.devPlus], [true, true]);   // 21.12: авто-безлимита нет — включение ставит devPlus
  // возврат денег → опция выключена
  const r = await (await W.fetch(req('/admin/pay/refund', { order: o.order }, 'admin'), env)).json(); eq([r.ok, r.devplusOff], [true, true]);
  eq([store['students/s1'].data.devPlus, store['studio_payments/' + o.order].data.status], [false, 'refunded']);
  put('students/s1', { status: 'active', plan: 'free' }); eq((await W.fetch(req('/devplus/order', {}, 'stu'), env)).status, 403);
});
await t('19.12 DDF: кредиты больше не даём — один раз список уже получивших автору в Telegram, балансы не трогаем', async () => {
  reset();
  put('students/a1', { plan: 'ddf', name: 'Anna Smith', email: 'anna@dubaidutyfree.com', status: 'active' });
  put('studio_users/a1', { credits: 60 }); put('studio_users/a1/history/c1', { kind: 'admin_credit', credits: 100, by: 'ddf' });
  put('students/a2', { plan: 'ddf', name: 'Omar K', email: 'omar@ddf.ae', status: 'active' });
  put('students/a3', { plan: 'basic', name: 'Not Ddf', email: 'n@x.com' }); put('studio_users/a3/history/c3', { credits: 100, by: 'admin' });
  const D = await mkD();
  const r = await mod.ddfCreditsReportTick(env, D);
  eq([r.total, r.rows.length, r.rows[0].email, r.rows[0].got, r.rows[0].bal], [2, 1, 'anna@dubaidutyfree.com', 100, 60]);
  eq(store['studio_users/a1'].data.credits, 60, 'баланс не обнулён');
  eq(/Anna Smith · anna@dubaidutyfree.com — начислено 100, сейчас 60 \(потрачено 40\)/.test(tg.at(-1)), true, 'TG список');
  const n = tg.length; eq(await mod.ddfCreditsReportTick(env, D), null, 'второй раз не шлёт'); eq(tg.length, n);
  eq(mod.ddfCreditsText({ total: 3, rows: [] }), '🛍 DDF Staff: 100 кредитов больше не начисляем. Сотрудников DDF: 3, кредиты ранее не получал никто.');
});
await t('19.12 вход паролем через сервер: после 3 неверных — капча, после 10 — блок 15 мин + Telegram', async () => {
  const rq = (body, ip = '7.7.7.7') => new Request('https://studio.example/auth/pwlogin', { method: 'POST', headers: { Origin: O, 'Content-Type': 'application/json', 'CF-Connecting-IP': ip }, body: JSON.stringify(body) });
  const go = async (b, ip) => { const r = await W.fetch(rq(b, ip), env); return { s: r.status, j: await r.json() }; };
  reset({ TURNSTILE_SECRET: 's' });
  { const r = await go({ login: 'aigerim', password: 'Pass1234' }); eq(r.s, 200); eq(typeof r.j.token, 'string'); eq(r.j.dom, 'alievai.com');
    eq(JSON.parse(Buffer.from(r.j.token.split('.')[1], 'base64url')).uid, 's1', 'custom token на uid ученика'); }
  { const r = await go({ login: 'old', password: 'Old12345' }); eq([r.s, r.j.dom], [200, 'alievacademy.com'], 'старый домен'); }
  for (let i = 1; i <= 3; i++) { const r = await go({ login: 'aigerim', password: 'x' + i }); eq([r.s, r.j.error, r.j.captcha], [401, 'wrong', i >= 3]); }
  { const r = await go({ login: 'aigerim', password: 'Pass1234' }); eq([r.s, r.j.error], [403, 'captcha'], '4-я попытка без капчи — нет'); }
  { const r = await go({ login: 'aigerim@alievai.com', password: 'Pass1234', ts: 'bad' }); eq(r.s, 403, 'плохая капча; логин с доменом = тот же'); }
  { const r = await go({ login: 'aigerim', password: 'Pass1234', ts: 'good' }); eq(r.s, 200, 'с капчей и верным паролем'); }
  { const r = await go({ login: 'aigerim', password: 'Pass1234' }, '8.8.8.8'); eq(r.s, 200, 'удачный вход обнулил счёт логина'); }
  // 10 неверных → блок и TG
  reset({ TURNSTILE_SECRET: 's' });
  for (let i = 1; i <= 10; i++) { const r = await go({ login: 'aigerim', password: 'bad', ts: 'good' }); eq(r.s, 401); if (i === 10) eq(r.j.locked, true); }
  eq(tg.filter((x) => /неверных паролей.*логин aigerim.*закрыт на 15 мин/.test(x)).length, 1, 'Telegram');
  { const n = calls.pw.length, r = await go({ login: 'aigerim', password: 'Pass1234', ts: 'good' }); eq([r.s, r.j.error], [429, 'locked']); eq(r.j.wait > 800, true); eq(calls.pw.length, n, 'при блоке пароль даже не проверяем'); }
  { const r = await go({ login: 'aigerim', password: 'Pass1234', ts: 'good' }, '1.2.3.4'); eq(r.s, 429, 'логин закрыт и с другого IP'); }
  // перебор разных логинов с одного IP
  reset({ TURNSTILE_SECRET: 's' });
  for (let i = 1; i <= 10; i++) await go({ login: 'user' + i, password: 'bad', ts: 'good' }, '3.3.3.3');
  { const r = await go({ login: 'old', password: 'Old12345', ts: 'good' }, '3.3.3.3'); eq(r.s, 429, 'IP закрыт'); }
  { const r = await go({ login: 'old', password: 'Old12345' }, '4.4.4.4'); eq(r.s, 200, 'другой IP, другой логин — можно'); }
  // окно 15 мин истекло — счёт заново
  { const k = Object.keys(store).find((x) => x.startsWith('rl/pwf_i_')); store[k].data.first = new Date(Date.now() - 20 * 60e3).toISOString(); store[k].data.lockUntil = new Date(Date.now() - 60e3).toISOString();
    const r = await go({ login: 'old', password: 'Old12345' }, '3.3.3.3'); eq(r.s, 200, 'через 15 мин'); }
  eq((await go({ login: '', password: 'x' })).s, 400);
});
await t('19.12 DDF: ссылка входа своим письмом (Resend) от noreply@alievai.com, ссылка на alievai.com/ddf; без ключа — mail_off', async () => {
  reset({ TURNSTILE_SECRET: 's' });
  const rq = (body) => { const r = req('/ddf/link', body, null); return r; };
  eq((await W.fetch(rq({ email: 'a@ddf.ae', ts: 'good' }), env)).status, 503, 'нет ключа Resend → mail_off');
  env.RESEND_API_KEY = 're_x';
  eq((await W.fetch(rq({ email: 'a@gmail.com', ts: 'good' }), env)).status, 403, 'чужой домен');
  eq((await W.fetch(rq({ email: 'a@ddf.ae', ts: 'bad' }), env)).status, 403, 'капча не прошла');
  const r = await W.fetch(rq({ email: ' Omar.K@DDF.ae ', ts: 'good' }), env); eq(r.status, 200);
  const o = calls.oob.at(-1); eq([o.body.email, o.body.requestType, o.body.returnOobLink, o.body.continueUrl, o.auth], ['omar.k@ddf.ae', 'EMAIL_SIGNIN', true, 'https://alievai.com/ddf', 'Bearer AT']);
  const m = calls.mail.at(-1).body; eq([m.from, m.to[0]], ['ALIEV AI LAB <noreply@alievai.com>', 'omar.k@ddf.ae']);
  const L = 'https://alievai.com/ddf?apiKey=AIzaTEST&oobCode=CODE-1&mode=signIn&lang=en&new=1';
  eq([m.text.includes(L), m.html.includes(L), /firebaseapp/.test(m.text + m.html)], [true, true, false], 'ссылка только на alievai.com');
  for (let i = 0; i < 2; i++) eq((await W.fetch(rq({ email: 'omar.k@ddf.ae', ts: 'good' }), env)).status, 200, '3 письма за 10 мин на адрес — можно');
  eq((await W.fetch(rq({ email: 'omar.k@ddf.ae', ts: 'good' }), env)).status, 429, '4-е за 10 мин — нет');
  eq((await W.fetch(rq({ email: 'a@dubaidutyfree.com', ts: 'good' }), env)).status, 200, '@dubaidutyfree.com тоже (19.12, вход с главной)');
  eq((await W.fetch(rq({ email: 'a@x.ddf.ae', ts: 'good' }), env)).status, 403, 'поддомен — нет');
  // 10 в сутки на адрес: окно 10 мин сбросили, суточный счёт = 10
  { const ks = (p) => Object.keys(store).filter((x) => x.startsWith(p));
    ks('rl/ddflm10_').forEach((k) => { store[k].data.n = 0; }); eq(ks('rl/ddflmday_').length >= 1, true); ks('rl/ddflmday_').forEach((k) => { store[k].data.n = mod.DDF_LINK_MAIL_DAY; });
    const r2 = await W.fetch(rq({ email: 'omar.k@ddf.ae', ts: 'good' }), env); eq([r2.status, (await r2.json()).wait], [429, 1440], '11-е в сутки — нет');
    ks('rl/ddflmday_').forEach((k) => { store[k].data.n = 0; }); }
  // IP-лимита нет: с одного IP много разных адресов
  for (let i = 0; i < 12; i++) eq((await W.fetch(rq({ email: 'ip' + i + '@ddf.ae', ts: 'good' }), env)).status, 200, 'один IP — разные адреса');
  // общий лимит 300/сутки на всех
  { const key = Object.keys(store).find((x) => x.startsWith('rl/ddflinkall_')); store[key].data.n = mod.DDF_LINK_ALL_DAY;
    const r3 = await W.fetch(rq({ email: 'last@ddf.ae', ts: 'good' }), env); eq([r3.status, (await r3.json()).error], [503, 'mail_busy'], '300 в сутки на всех DDF'); store[key].data.n = 0; }
  eq((await W.fetch(rq({ email: 'aybek.alliev+ddf@gmail.com', ts: 'good' }), env)).status, 403, 'тестовый адрес автора удалён');
  eq((await W.fetch(rq({ email: 'zara@ddf.ae', ts: 'err:load' }), env)).status, 200, 'виджет капчи не загрузился у человека — письмо всё равно уходит');
  eq((await W.fetch(rq({ email: 'zara@ddf.ae', ts: 'bad' }), env)).status, 403, 'поддельный токен — отказ');
  eq((await W.fetch(rq({ email: 'zara2@ddf.ae' }), env)).status, 200, 'капча вообще не загрузилась (нет токена) — письмо уходит');
  // 19.12 скорость: письмо уходит в фоне — страница сразу получает 200, сбой Resend → отметка на /health + Telegram автору
  const b = await W.fetch(rq({ email: 'busy@ddf.ae', ts: 'good' }), env); eq(b.status, 200, 'ответ сразу, письмо в фоне');
  eq(typeof store['studio_meta/ddflink-last'].data.ms?.resend, 'number', 'замер шагов (мс) сохранён');
  eq(/^resend fail 429/.test(store['studio_meta/ddflink-last'].data.step + ' ' + store['studio_meta/ddflink-last'].data.code), true, 'причина видна на /health');
});
await t('19.12 DDF: обнуление подаренных кредитов по «ок» автора — разово, купленное не трогаем, TG', async () => {
  reset();
  put('students/a1', { plan: 'ddf', name: 'Anna Smith', email: 'anna@dubaidutyfree.com', status: 'active' });
  put('studio_users/a1', { credits: 60 }); put('studio_users/a1/history/c1', { credits: 100, by: 'ddf' });
  put('students/a2', { plan: 'ddf', name: 'Raj', email: 'raj@ddf.ae', status: 'active' });
  put('studio_users/a2', { credits: 150 }); put('studio_users/a2/history/c2', { credits: 100, by: 'ddf' });
  put('students/a3', { plan: 'basic', name: 'X', email: 'x@x.com' }); put('studio_users/a3', { credits: 100 }); put('studio_users/a3/history/c3', { credits: 100, by: 'admin' });
  const D = await mkD(); const r = await mod.ddfCreditsZeroTick(env, D);
  eq([cr('a1'), cr('a2'), cr('a3')], [0, 50, 100], 'снято только подаренное');
  eq(r.length, 2); eq(/Anna Smith · anna@dubaidutyfree.com — снято 60, осталось 0/.test(tg.at(-1)), true);
  eq(Object.keys(store).filter((k) => k.startsWith('studio_credit_log/')).length, 2, 'журнал');
  eq(await mod.ddfCreditsZeroTick(env, D), null, 'второй раз не трогает'); eq(cr('a2'), 50);
});
await t('19.12 «удаляй»: тестовый DDF-вход +ddf удаляется целиком и разово, остальных не трогаем', async () => {
  reset();
  put('students/t1', { plan: 'ddf', name: 'Test', email: 'aybek.alliev+ddf@gmail.com', status: 'active' }); put('consents/t1', { name: 'Test' }); put('studio_users/t1', { credits: 0 });
  put('students/o1', { plan: 'ddf', name: 'Omar', email: 'omar@ddf.ae', status: 'active' }); put('consents/o1', { name: 'Omar' });
  put('students/a1', { plan: 'basic', name: 'A', email: 'aybek.alliev@gmail.com' });
  const gone = []; const D = await mkD(); const r = await mod.ddfTestDelTick(env, D, async (uid) => { gone.push(uid); });
  eq([r.length, gone], [1, ['t1']]);
  eq([!!store['students/t1'], !!store['consents/t1'], !!store['studio_users/t1'], !!store['students/o1'], !!store['consents/o1'], !!store['students/a1']], [false, false, false, true, true, true]);
  eq(/тестовый вход aybek.alliev\+ddf@gmail.com удалён/.test(tg.at(-1)), true);
  eq(await mod.ddfTestDelTick(env, D, async () => {}), null, 'второй раз ничего');
});
await t('19.12 DDF: общий офисный IP — /auth/human не режет по IP (только на аккаунт), обычных — как раньше', async () => {
  reset();
  const rq = (tok) => new Request('https://studio.example/auth/human', { method: 'POST', headers: { Origin: O, 'Content-Type': 'application/json', 'CF-Connecting-IP': '5.5.5.5', Authorization: 'Bearer ' + tok }, body: '{}' });
  for (let i = 0; i < 12; i++) await W.fetch(rq('user'), env);
  eq((await W.fetch(rq('user'), env)).status, 429, 'обычный: лимит IP/аккаунта');
  eq((await W.fetch(rq('ddfu'), env)).status, 200, 'DDF с того же IP — пускаем');
});
await t('19.12 DDF: в ссылке имя и «новый» — /ddf в другом браузере спрашивает только почту', async () => {
  reset({ RESEND_API_KEY: 're_x' }); put('students/k1', { plan: 'ddf', email: 'known@ddf.ae', status: 'active' });
  const rq = (body) => req('/ddf/link', body, null);
  eq((await W.fetch(rq({ email: 'new1@ddf.ae', name: 'Omar  Khan' }), env)).status, 200);
  eq(/&new=1&n=Omar%20Khan$/.test(calls.mail.at(-1).body.text.split('\n').find((x) => x.startsWith('https://alievai.com/ddf'))), true, 'новый с именем');
  await W.fetch(rq({ email: 'new2@ddf.ae' }), env); eq(/lang=en&new=1$/m.test(calls.mail.at(-1).body.text), true, 'новый без имени');
  await W.fetch(rq({ email: 'known@ddf.ae', name: 'X Y' }), env); eq(/lang=en$/m.test(calls.mail.at(-1).body.text), true, 'уже есть — без new и имени');
});
await t('21.12 Muse Video 2 (fal.ai): открыта всем, /me отдаёт; цена ×1,5/×1,3; очередь fal и проба 5 сек', async () => {
  reset({ FAL_KEY: 'fk' }); put('studio_users/u1', { credits: 2000 }); put('studio_users/admin1', { credits: 0 });
  eq([mod.videoPrice('muse2', 5), mod.videoPrice('muse2', 5, true), mod.videoPrice('muse2', 30), mod.videoPrice('muse2', 30, true)], [69, 59, 339, 289]);
  eq([mod.durOk('muse2', '720p', 30), mod.durOk('muse2', '720p', 31), mod.durOk('muse2', '720p', 3)], [true, false, false]);
  eq((await (await W.fetch(req('/me', null, 'user'), env)).json()).models.includes('muse2'), true, 'с 21.12 клиент видит');
  eq((await (await W.fetch(req('/me', null, 'admin'), env)).json()).models.includes('muse2'), true, 'админ видит');
  let n = 0; provReply = (url, opt) => opt.method === 'POST' ? Response.json({ request_id: 'rq1', response_url: 'https://queue.fal.run/meta/muse-video-2/requests/rq1' })
    : /\/status$/.test(url) ? Response.json({ status: ++n > 1 ? 'COMPLETED' : 'IN_PROGRESS' }) : Response.json({ video: { url: 'https://cdn.example/m.mp4' } });
  const j = await (await W.fetch(req('/jobs', { ...JOB, model: 'muse2', duration: 5, images: [] }, 'admin'), env)).json();
  const c = calls.prov.find((x) => x.method === 'POST'); eq(c.url, 'https://queue.fal.run/meta/muse-video-2/text-to-video');
  eq([c.body.duration, c.body.resolution, c.body.aspect_ratio], [5, '720p', '9:16']);
  await W.scheduled({}, env, {}); await W.scheduled({}, env, {});
  const d = Object.entries(store).find(([k]) => /jobs\//.test(k))[1].data; eq(d.status, 'succeeded'); eq(d.costUsd, 0.4);
  reset({ FAL_KEY: 'fk', MUSE_OPEN: 'on' }); put('studio_users/u1', { credits: 2000 });
  provReply = (url, opt) => opt.method === 'POST' ? Response.json({ request_id: 'rq2' }) : Response.json({ status: 'IN_QUEUE' });
  eq((await W.fetch(req('/jobs', { ...JOB, model: 'muse2', duration: 5 }, 'user'), env)).status, 200, 'после «ок» (MUSE_OPEN=on) клиенту можно');
  eq(cr('u1'), 2000 - 69);
  eq(calls.prov.find((x) => x.method === 'POST').url, 'https://queue.fal.run/meta/muse-video-2/image-to-video', 'с фото → image-to-video');
  reset({ FAL_KEY: 'fk', MUSE_PROBE: '1' }); const D = await mkD(); n = 0;
  provReply = (url, opt) => opt.method === 'POST' ? Response.json({ request_id: 'p1' }) : /\/status$/.test(url) ? Response.json({ status: 'COMPLETED' }) : Response.json({ video: { url: 'https://cdn.example/p.mp4' } });
  await mod.museProbeTick(env, D); eq(store['studio_meta/museprobe'].data.status, 'queued');
  await mod.museProbeTick(env, D); const pr = store['studio_meta/museprobe'].data; eq([pr.status, pr.listUsd, pr.promoUsd], ['succeeded', 0.4, 0.2]);
  eq(/Muse Video 2: проба 5 сек готова/.test(tg.at(-1)), true);
  reset({ FAL_KEY: 'fk', MUSE_PROBE: '1' });
  provReply = (url, opt) => opt.method === 'POST' ? Response.json({ request_id: 'p2' }) : /\/status$/.test(url) ? Response.json({ status: 'COMPLETED' }) : Response.json({ detail: [{ msg: 'content policy' }] }, { status: 422 });
  const D2 = await mkD(); await mod.museProbeTick(env, D2); await mod.museProbeTick(env, D2); eq(store['studio_meta/museprobe'].data.error, 'content policy');
});
await t('21.12 пробы автора Muse Video 2: фото шифротекстом → R2 → fal reference-to-video 2×15 с; блок лица = код ошибки; фото удаляется; склейка в TG', async () => {
  reset({ FAL_KEY: 'fk', MUSE_PROBE2: '1', MUSE_SPLICE: '1' });
  const jwk = (await (await W.fetch(req('/facekey', null, null), env)).json()).jwk;
  const pub = await crypto.subtle.importKey('jwk', jwk, { name: 'RSA-OAEP', hash: 'SHA-256' }, false, ['encrypt']);
  const b64 = (u) => Buffer.from(u).toString('base64');
  const enc = async (bytes) => { const ak = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, true, ['encrypt']), iv = crypto.getRandomValues(new Uint8Array(12));
    return { k: b64(new Uint8Array(await crypto.subtle.encrypt({ name: 'RSA-OAEP' }, pub, await crypto.subtle.exportKey('raw', ak)))), iv: b64(iv), ct: b64(new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, ak, bytes))) }; };
  probeFiles = { 'muse-ref.enc.json': await enc(new TextEncoder().encode('JPEGDATA')) };
  let n = 0; provReply = (url, opt) => {
    if (opt.method === 'POST') return ++n === 1 ? Response.json({ request_id: 'a1', response_url: 'https://queue.fal.run/meta/muse-video-2/requests/a1' }) : Response.json({ detail: 'face not allowed' }, { status: 422 });
    return /\/status$/.test(url) ? Response.json({ status: 'COMPLETED' }) : Response.json({ video: { url: 'https://cdn.example/a.mp4' } }); };
  const D = await mkD(); await mod.museProbe2Tick(env, D);
  const posts = calls.prov.filter((x) => x.method === 'POST'); eq(posts.length, 2);
  eq(posts[0].url, 'https://queue.fal.run/meta/muse-video-2/reference-to-video');
  eq([posts[0].body.duration, posts[0].body.aspect_ratio, posts[0].body.reference_image_urls], [15, '16:9', ['https://api.alievai.com/m/probe/muse-ref.jpg']]);
  eq(posts[0].body.prompt, mod.MUSE_CASES.c1.prompt); eq(r2.m.has('probe/muse-ref.jpg'), true, 'фото в R2');
  const k0 = store['studio_meta/museprobe2'].data; eq([k0.cases.c1.status, k0.cases.c2.status], ['queued', 'rejected']); eq(/fal 422 .*face not allowed/.test(k0.cases.c2.error), true, k0.cases.c2.error);
  await mod.museProbe2Tick(env, D); const k = store['studio_meta/museprobe2'].data;
  eq([k.cases.c1.status, k.cases.c1.usd.list, k.notified], ['succeeded', 1.2, true]); eq(r2.m.has('probe/muse-ref.jpg'), false, 'фото удалено');
  eq(/пробы готовы 1\/2/.test(tg.at(-1)), true, JSON.stringify(tg));
  probeFiles['muse-splice.enc.json'] = await enc(new Uint8Array([0, 0, 0, 9]));
  await mod.museSpliceTick(env, D); eq(!!store['studio_meta/museprobe2'].data.splice, true);
});
await t('21.12 «Мама» и «Письмо» на Muse Video 2: свои референсы, 2×15 с, фото удаляются, итог в TG', async () => {
  reset({ FAL_KEY: 'fk', MUSE_PROBE3: '1' });
  const jwk = (await (await W.fetch(req('/facekey', null, null), env)).json()).jwk;
  const pub = await crypto.subtle.importKey('jwk', jwk, { name: 'RSA-OAEP', hash: 'SHA-256' }, false, ['encrypt']);
  const b64 = (u) => Buffer.from(u).toString('base64');
  const enc = async (bytes) => { const ak = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, true, ['encrypt']), iv = crypto.getRandomValues(new Uint8Array(12));
    return { k: b64(new Uint8Array(await crypto.subtle.encrypt({ name: 'RSA-OAEP' }, pub, await crypto.subtle.exportKey('raw', ak)))), iv: b64(iv), ct: b64(new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, ak, bytes))) }; };
  probeFiles = { 'muse-mother.enc.json': await enc(new TextEncoder().encode('M')), 'muse-letter.enc.json': await enc(new TextEncoder().encode('L')) };
  provReply = (url, opt) => opt.method === 'POST' ? Response.json({ request_id: 'x' + calls.prov.length }) : /\/status$/.test(url) ? Response.json({ status: 'COMPLETED' }) : Response.json({ video: { url: 'https://cdn.example/v.mp4' } });
  const D = await mkD(); await mod.museProbe3Tick(env, D);
  const posts = calls.prov.filter((x) => x.method === 'POST'); eq(posts.map((p) => p.body.reference_image_urls[0]), ['https://api.alievai.com/m/probe/muse-mother.jpg', 'https://api.alievai.com/m/probe/muse-letter.jpg']);
  eq(posts.every((p) => p.body.duration === 15 && p.body.aspect_ratio === '16:9'), true); eq(/She said yes/.test(posts[1].body.prompt), true);
  await mod.museProbe3Tick(env, D); const k = store['studio_meta/museprobe3'].data;
  eq([k.cases.mother.status, k.cases.letter.status, k.notified], ['succeeded', 'succeeded', true]);
  eq([r2.m.has('probe/muse-mother.jpg'), r2.m.has('probe/muse-letter.jpg')], [false, false]); eq(/готовы 2\/2, всего \$2\.4/.test(tg.at(-1)), true, tg.at(-1));
});
await t('21.12 Muse Video 2 открыта (MUSE_OPEN=on): заказ тестового клиента через /jobs — 69 кр., fal text-to-video, ролик и себестоимость', async () => {
  reset({ FAL_KEY: 'fk', MUSE_OPEN: 'on', MUSE_E2E: '1' }); claudeReply = PASS;
  provReply = (url, opt) => opt.method === 'POST' ? Response.json({ request_id: 'e1' }) : /\/status$/.test(url) ? Response.json({ status: 'COMPLETED' }) : Response.json({ video: { url: 'https://cdn.example/e.mp4' } });
  const D = await mkD(); await mod.museE2ETick(env, D, W);
  const e = store['studio_meta/e2e-muse'].data; eq([e.httpStatus, e.charged, e.expect], [200, 69, 69], e.resp);
  eq(calls.prov.find((x) => x.method === 'POST').url, 'https://queue.fal.run/meta/muse-video-2/text-to-video');
  await W.scheduled({}, env, {}); await mod.museE2ETick(env, D, W);
  const e2 = store['studio_meta/e2e-muse'].data; eq([e2.status, e2.costUsd, e2.creditsAfter], ['succeeded', 0.4, 31]);
});
/* ── 22.12 GPT Image 2.6 ── */
const PIC = { prompt: 'Нарисованный мальчик-космонавт у юрты', ratio: '9:16', quality: 'std' };
const IMGENV = { OPENAI_API_KEY: 'ok', IMG_OPEN: 'on' };
await t('GPT Image: токены как в калькуляторе OpenAI, цены 9/19 и доплата за фото', () => {
  eq([mod.imgOutTokens('std', '1:1'), mod.imgOutTokens('std', '9:16'), mod.imgOutTokens('std', '16:9')], [1756, 1078, 1078]);
  const p = (q, r, st) => [0, 1, 2, 3, 4].map((n) => mod.imagePrice(q, r, n, st)); console.log('  std', p('std', '1:1'), p('std', '9:16'), 'high', p('high', '1:1'), p('high', '9:16'), 'ученик', p('std', '1:1', true), p('std', '9:16', true), p('high', '1:1', true), p('high', '9:16', true));
  for (const q of Object.keys(mod.IMG_Q)) for (const r of Object.keys(mod.IMG_Q[q].px)) { const [w, h] = mod.IMG_Q[q].px[r]; eq([w % 16, h % 16], [0, 0]); const [a, b] = r.split(':').map(Number); eq(w * b, h * a, q + r);
    for (const st of [false, true]) for (let n = 0; n < 5; n++) if (mod.imagePrice(q, r, n, st) < mod.imgCostUsd(q, r, n) * 87.5 * (st ? 1.3 : 1.5)) throw new Error('ниже наценки'); }
});
await t('GPT Image: пока только админ (IMG_OPEN=0): клиенту 409 и нет раздела в /me; админу бесплатно', async () => {
  reset({ OPENAI_API_KEY: 'ok', IMG_OPEN: '0' }); oaiReply = okOai; put('studio_users/u1', { credits: 100 });
  eq((await W.fetch(req('/images', PIC, 'user'), env)).status, 409); eq((await (await W.fetch(req('/me', null, 'user'), env)).json()).image, undefined); eq(calls.oai, undefined); eq(cr('u1'), 100);
  const me = await (await W.fetch(req('/me', null, 'admin'), env)).json(); eq([me.image.ready, me.image.open, me.image.prices.std['1:1'][0]], [true, false, 9]);
  const j = await (await W.fetch(req('/images', PIC, 'admin'), env)).json(); eq([j.job.status, j.charged, j.job.kind, j.job.costUsd], ['succeeded', 0, 'image', 0.03254]);
});
await t('GPT Image: IMG_UIDS открывает раздел одному аккаунту: списание обычное, себестоимость видна только у картинок; остальным закрыто', async () => {
  reset({ OPENAI_API_KEY: 'ok', IMG_OPEN: '0', IMG_UIDS: ' x9, u1 ' }); oaiReply = okOai; put('studio_users/u1', { credits: 100 });
  put('studio_users/u1/jobs/v1', { uid: 'u1', kind: 'video', status: 'succeeded', costUsd: 1, tokens: 5, createdAt: '2026-12-01T00:00:00Z' });
  const me = await (await W.fetch(req('/me', null, 'user'), env)).json(); eq([me.admin, me.image.ready, me.image.open, me.image.stuPrices], [false, true, false, undefined]);
  const j = await (await W.fetch(req('/images', PIC, 'user'), env)).json(); eq([j.job.status, j.charged, cr('u1'), j.job.costUsd], ['succeeded', 9, 91, 0.03254]);
  const l = (await (await W.fetch(req('/jobs', null, 'user'), env)).json()).jobs; eq([l.find((x) => x.kind === 'image').costUsd, l.find((x) => x.id === 'v1').costUsd], [0.03254, undefined]);
  for (const v of ['', 'u', 'u11', undefined]) { reset({ OPENAI_API_KEY: 'ok', IMG_OPEN: '0', IMG_UIDS: v }); eq((await W.fetch(req('/images', PIC, 'user'), env)).status, 409, String(v)); }
});
await t('GPT Image: нет ключа → 503, у админа ready=false', async () => {
  reset({ IMG_OPEN: '0' }); eq((await W.fetch(req('/images', PIC, 'admin'), env)).status, 503); eq((await (await W.fetch(req('/me', null, 'admin'), env)).json()).image.ready, false);
});
await t('GPT Image: текст → картинка: generations, модель, размер, списание, файл в R2, себестоимость не видна клиенту', async () => {
  reset(IMGENV); oaiReply = okOai; put('studio_users/u1', { credits: 100 });
  const j = await (await W.fetch(req('/images', PIC, 'user'), env)).json(), c = calls.oai[0];
  eq([c.url, c.body.model, c.body.size, c.body.quality, c.headers.Authorization], ['https://api.openai.com/v1/images/generations', 'gpt-image-2.6-sunburst', '864x1536', 'high', 'Bearer ok']);
  eq([j.charged, j.credits, cr('u1'), j.job.costUsd], [9, 91, 91, undefined]); eq(r2.m.has(j.job.image.slice(3)), true); eq(Object.keys(store).some((k) => k.startsWith('studio_active/')), false);
  eq((await (await W.fetch(req('/jobs', null, 'user'), env)).json()).jobs[0].kind, 'image');
});
await t('GPT Image: фото + текст → правка: edits, multipart с фото; без согласия 400; плохое фото 400', async () => {
  reset(IMGENV); oaiReply = okOai; put('studio_users/u1', { credits: 100 });
  eq((await W.fetch(req('/images', { ...PIC, images: [IMG] }, 'user'), env)).status, 400); eq((await W.fetch(req('/images', { ...PIC, images: ['data:image/gif;base64,AA'], consent: true }, 'user'), env)).status, 400); eq(calls.oai, undefined);
  const j = await (await W.fetch(req('/images', { ...PIC, quality: 'high', images: [IMG, IMG], consent: true }, 'user'), env)).json(), c = calls.oai[0];
  eq([c.url, c.body.getAll('image[]').length, c.body.get('quality'), c.body.get('size'), c.body.getAll('image[]')[0].type], ['https://api.openai.com/v1/images/edits', 2, 'xhigh', '1152x2048', 'image/jpeg']);
  eq(j.charged, mod.imagePrice('high', '9:16', 2)); eq(!!store['studio_consents/u1-' + j.job.id], true);
});
await t('GPT Image: ошибка OpenAI, отказ модерации, пустой ответ → кредиты назад один раз', async () => {
  for (const [rep, re] of [[() => new Response('x', { status: 500 }), /GPT Image/], [() => Response.json({ error: { code: 'moderation_blocked', message: 'rejected by safety system' } }, { status: 400 }), /правилам/], [() => Response.json({ data: [] }), /не смогла/]]) {
    reset(IMGENV); oaiReply = rep; put('studio_users/u1', { credits: 100 });
    const j = await (await W.fetch(req('/images', PIC, 'user'), env)).json(); eq([j.job.status, j.charged, j.credits, cr('u1')], ['failed', 0, 100, 100]); eq(re.test(j.job.error), true, j.job.error);
    await W.scheduled({}, env, {}); eq(cr('u1'), 100);
  }
});
await t('GPT Image: нет денег на счёте OpenAI → возврат + Telegram', async () => {
  reset(IMGENV); oaiReply = () => Response.json({ error: { code: 'insufficient_quota', message: 'You exceeded your current quota' } }, { status: 429 }); put('studio_users/u1', { credits: 100 });
  await (await W.fetch(req('/images', PIC, 'user'), env)).json(); eq(cr('u1'), 100); eq(tg.some((x) => /OpenAI/.test(x)), true); eq(tg.some((x) => /BytePlus/.test(x)), false);
});
await t('GPT Image: код причины для страницы, без текста OpenAI; «insufficient permissions» — это доступ, а не баланс; /health показывает коды', async () => {
  for (const [st, er, code] of [[429, { code: 'insufficient_quota', message: 'quota org-SECRET' }, 'quota'], [400, { code: 'billing_hard_limit_reached', message: 'Billing hard limit has been reached' }, 'quota'], [401, { message: 'You have insufficient permissions org-SECRET' }, 'access'],
    [403, { message: 'Your organization must be verified org-SECRET' }, 'access'], [429, { code: 'rate_limit_exceeded', message: 'slow down' }, 'busy'], [500, { message: 'oops org-SECRET' }, 'failed']]) {
    reset(IMGENV); oaiReply = () => Response.json({ error: er }, { status: st }); put('studio_users/u1', { credits: 100 });
    const txt = await (await W.fetch(req('/images', PIC, 'user'), env)).text(), j = JSON.parse(txt); eq([j.job.errorCode, cr('u1'), /SECRET/.test(txt)], [code, 100, false]);
    const h = await (await W.fetch(req('/health', null), env)).text(); eq([JSON.parse(h).openai.startsWith('image ' + code + ': ' + st), /SECRET/.test(h)], [true, false]);
  }
});
await t('GPT Image: проба IMG_PROBE — один раз на номер', async () => {
  reset({ ...IMGENV, IMG_PROBE: '1' }); oaiReply = okOai; await W.scheduled({}, env, {}); await W.scheduled({}, env, {}); eq([calls.oai.length, calls.oai[0].body.quality], [1, 'low']);
  env.IMG_PROBE = '2'; await W.scheduled({}, env, {}); eq(calls.oai.length, 2); eq(store['studio_meta/openai-last'].data.why.startsWith('ok'), true);
  oaiReply = () => Response.json({ error: { code: 'x', message: 'Bad key sk-proj-SECRET in org-SECRET, a@SECRET.com' } }, { status: 401 }); env.IMG_PROBE = '3'; await W.scheduled({}, env, {});
  const y = store['studio_meta/openai-last'].data.why; eq([/Bad key \*\*\* in \*\*\*/.test(y), /SECRET/.test(y)], [true, false], y);
});
await t('GPT Image: cron уже вернул кредиты по таймауту → поздняя картинка не отдаётся, двойного возврата нет', async () => {
  reset(IMGENV); put('studio_users/u1', { credits: 100 });
  oaiReply = async () => { const k = Object.keys(store).find((x) => /^studio_users\/u1\/jobs\//.test(x)); store[k].data.createdAt = new Date(Date.now() - 4 * 60e3).toISOString(); await W.scheduled({}, env, {}); return okOai(); };
  const j = await (await W.fetch(req('/images', PIC, 'user'), env)).json(); eq([j.job.status, cr('u1')], ['failed', 100]); eq([...r2.m.keys()].some((k) => k.startsWith('i/')), false); oaiReply = okOai;
});
await t('GPT Image: проверка Haiku до списания, мало кредитов 402, лимит в сутки 429', async () => {
  reset(IMGENV); put('studio_users/u1', { credits: 100 }); claudeReply = BLOCK; eq((await W.fetch(req('/images', PIC, 'user'), env)).status, 422); eq([cr('u1'), calls.oai], [100, undefined]);
  reset(IMGENV); put('studio_users/u1', { credits: 5 }); eq((await W.fetch(req('/images', PIC, 'user'), env)).status, 402); eq(calls.oai, undefined);
  reset({ ...IMGENV, DAY_IMGS: '1' }); put('studio_users/u1', { credits: 100 }); await (await W.fetch(req('/images', PIC, 'user'), env)).text(); eq((await W.fetch(req('/images', PIC, 'user'), env)).status, 429); eq(cr('u1'), 91);
});
await t('25.12: разовая арабская озвучка — один прогон на номер, 2 mp3 в R2, голос не остаётся в аккаунте, /m/ отдаёт итог', async () => {
  reset({ AR_TTS: '1' });
  const prev = globalThis.fetch, bodies = [];
  globalThis.fetch = async (url, opt = {}) => {
    if (String(url).includes('/v1/shared-voices')) return Response.json({ voices: String(url).includes('search=emirati') ? [] : [{ voice_id: 'v1', public_owner_id: 'o1', name: 'Test', use_case: 'conversational' }] });
    if (String(url).includes('/v1/text-to-speech/')) bodies.push(JSON.parse(opt.body));
    return prev(url, opt);
  };
  try { await W.scheduled({}, env, {}); await W.scheduled({}, env, {}); } finally { globalThis.fetch = prev; }
  eq(bodies.map((b) => [b.model_id, b.language_code]), [['eleven_v3', 'ar'], ['eleven_v3', 'ar']]);
  eq(calls.xi.filter((x) => x.method === 'DELETE').length, 1);
  const j = await (await W.fetch(req('/m/tts-once/ar-1.json', null), env)).json(); eq([j.error, j.files.length, j.chars], [undefined, 2, 90]);
});
await t('30.12: доклад следователя — один прогон, голос из библиотеки убран, без него Brian', async () => {
  for (const found of [true, false]) {
    reset({ DOC_TTS: '1' }); const prev = globalThis.fetch, urls = [];
    globalThis.fetch = async (url, opt = {}) => {
      if (String(url).includes('/v1/shared-voices')) return Response.json({ voices: found ? [{ voice_id: 'CVP7d0EDsPO8YR2fweYp', public_owner_id: 'o1', name: 'Victor Hale' }] : [] });
      if (String(url).includes('/v1/text-to-speech/')) urls.push([String(url), JSON.parse(opt.body)]);
      return prev(url, opt);
    };
    try { await W.scheduled({}, env, {}); await W.scheduled({}, env, {}); } finally { globalThis.fetch = prev; }
    eq([urls.length, urls[0][1].model_id, urls[0][1].language_code, urls[0][0].includes('nPczCjzI2devNBz1zQrb')], [1, 'eleven_v4', 'ru', !found]);
    eq(calls.xi.filter((x) => x.method === 'DELETE').length, found ? 1 : 0);
    const j = await (await W.fetch(req('/m/tts-once/doc-1.json', null), env)).json(); eq([j.error, j.voice, j.file], [undefined, found ? 'Victor Hale' : 'Brian', '/m/tts-once/doc-1.mp3']);
  }
});
await t('01.01: реплики фильма — точные голоса, 2 дубля, повтор без тегов при чужом языке, один прогон', async () => {
  reset({ FILM_TTS: '1:polkovnik_kenty,polkovnik_molodec,204_ne_videla,318_blya' }); const prev = globalThis.fetch, says = []; let stt = 0;
  globalThis.fetch = async (url, opt = {}) => {
    url = String(url);
    if (url.includes('/v1/user/subscription')) return Response.json({ character_count: 1000, character_limit: 100000 });
    if (url.endsWith('/v1/voices')) return Response.json({ voices: [{ voice_id: 'a1', name: 'AKMARAL KYRGYZ' }, { voice_id: 'a2', name: 'AKMARAL KYRGYZ 2' }] });
    if (url.includes('/v1/shared-voices')) return Response.json({ voices: [{ voice_id: 'x', public_owner_id: 'o', name: 'Yu Bi - Soft' }] });
    if (url.includes('/v1/speech-to-text')) return Response.json(stt++ === 0 ? { text: 'You saw nothing', language_code: 'eng' } : { text: says.at(-1)[1].text.replace(/\[.*?\]/g, ''), language_code: 'rus' });
    if (url.includes('/v1/text-to-speech/')) says.push([url, JSON.parse(opt.body)]);
    return prev(url, opt);
  };
  try { await W.scheduled({}, env, {}); await W.scheduled({}, env, {}); } finally { globalThis.fetch = prev; }
  const j = await (await W.fetch(req('/m/tts-once/film-1.json', null), env)).json();
  eq([j.error, j.files.length, says.length, j.missing.map((m) => [m.name, m.lib])], [undefined, 4, 5, [['Yu Bi - Deep', ['Yu Bi - Soft']]]]);
  eq(says.every(([u, b]) => b.model_id === 'eleven_v4' && b.language_code === 'ru' && u.includes(/Бля/.test(b.text) ? '/a1?' : '/a2?')), true);
  eq(says.filter(([, b]) => !b.text.includes('[')).length, 1);
});
await t('28.12: разовая музыка — 21 с по кускам, один прогон на номер', async () => {
  reset({ MUSIC_ONCE: '1' }); const prev = globalThis.fetch, posts = [];
  globalThis.fetch = async (url, opt = {}) => String(url).includes('/v1/user/subscription') ? Response.json({ character_count: 1000, character_limit: 100000 })
    : String(url).includes('/v1/music') ? (posts.push(JSON.parse(opt.body)), new Response(new Uint8Array([1, 2]))) : prev(url, opt);
  try { await W.scheduled({}, env, {}); await W.scheduled({}, env, {}); } finally { globalThis.fetch = prev; }
  eq([posts.length, posts[0].model_id, posts[0].composition_plan.chunks.reduce((a, c) => a + c.duration_ms, 0), posts[0].composition_plan.chunks.every((c) => c.duration_ms >= 3000)], [1, 'music_v2_5', 21000, true]);
  const j = await (await W.fetch(req('/m/tts-once/music-1.json', null), env)).json(); eq([j.error, j.file], [undefined, '/m/tts-once/music-1.mp3']);
});
await t('28.12 «Замена компрессора», повтор Г (отказ по звуку — один раз без звука) и сцена 4 (720p, два кадра), фото и ключ удаляются', async () => {
  reset({ KOMPR: 'g2,s4' }); const jwk = (await (await W.fetch(req('/facekey', null, null), env)).json()).jwk;
  const pub = await crypto.subtle.importKey('jwk', jwk, { name: 'RSA-OAEP', hash: 'SHA-256' }, false, ['encrypt']), b64 = (u) => Buffer.from(u).toString('base64');
  const enc = async (bytes) => { const ak = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, true, ['encrypt']), iv = crypto.getRandomValues(new Uint8Array(12));
    return { k: b64(new Uint8Array(await crypto.subtle.encrypt({ name: 'RSA-OAEP' }, pub, await crypto.subtle.exportKey('raw', ak)))), iv: b64(iv), ct: b64(new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, ak, bytes))) }; };
  probeFiles = {}; for (const n of ['geng2_start', 'gen4_start', 'gen4_end']) probeFiles[`kompr-${n}.enc.json`] = await enc(new TextEncoder().encode(n));
  const D = await mkD(), refsN = () => [...r2.m.keys()].filter((x) => x.startsWith('probe/kompr-')).length;
  await mod.komprTick(env, D); eq(refsN(), 3);
  const row = (b) => [b.draft, b.resolution, b.generate_audio, b.duration, b.content.slice(1).map((c) => c.role).join()];
  eq(calls.ark.map(row), [[true, '480p', true, 5, 'first_frame'], [undefined, '720p', true, 5, 'first_frame,last_frame']]);
  arkTask = () => ({ status: 'failed', error: { message: 'The request failed because the output audio may be related to copyright restrictions.' } });
  await mod.komprTick(env, D); eq([calls.ark.length, row(calls.ark[2]), refsN()], [3, [true, '480p', false, 5, 'first_frame'], 1]);
  arkTask = () => ({ status: 'succeeded', content: { video_url: 'https://cdn.example/v.mp4' }, usage: { completion_tokens: 50000 } });
  await mod.komprTick(env, D); await mod.komprTick(env, D);
  eq([calls.ark.length, refsN(), !!store['studio_meta/facekey']], [3, 0, false]);
  const s = await (await W.fetch(req('/kompr/status', null, null), env)).json(); eq([s.g2.status, s.g2.muted, s.s4.status], ['succeeded', true, 'failed']);
});
await t('30.12 «Кредиты» в /dubai: баланс, потрачено, возвраты, модели, себестоимость; подробно по одному; только админ', async () => {
  reset();
  put('students/ak', { name: 'Акуша', email: 'ak@alievai.com', plan: 'group', status: 'active' }); put('studio_users/ak', { credits: 3181 });
  put('students/no', { name: 'Пусто', email: 'no@alievai.com', plan: 'basic', status: 'active' });
  put('students/fr', { name: 'Free', email: 'fr@x.com', plan: 'free' }); put('studio_users/e2e-kling', { credits: 5 });
  put('studio_users/ak/history/course-group', { kind: 'admin_credit', credits: 3000, note: 'тариф', at: '2026-12-18T00:00:00Z' });
  put('studio_users/ak/history/p1', { kind: 'topup', credits: 500, amount: 500, at: '2026-12-19T00:00:00Z' });
  put('studio_users/ak/history/p2', { kind: 'topup', credits: 100, amount: 100, at: '2026-12-19T01:00:00Z' });
  put('studio_users/ak/history/c9', { kind: 'admin_credit', credits: -100, note: 'возврат оплаты p2', at: '2026-12-19T02:00:00Z' });
  const J = (id, d) => put('studio_users/ak/jobs/' + id, { status: 'succeeded', createdAt: '2026-12-20T00:00:0' + id.at(-1) + 'Z', ...d });
  J('j1', { model: 'mini', duration: 15, res: '720p', credits: 139, costUsd: 1.14, title: 'Змей' });
  J('j2', { model: 'mini', duration: 5, credits: 59, status: 'failed', refunded: 59, errorText: 'failed: x' });
  J('j3', { model: 'kling30', duration: 5, credits: 69, costUsd: 0.441 });
  J('j4', { kind: 'tts', credits: 9, chars: 40, costUsd: 0.0032 });
  J('j5', { model: 'seed25', duration: 5, credits: 102, status: 'running' });
  for (const [id, c] of [['g1', -139], ['g2', -59], ['g3', -69], ['g4', -9], ['g5', -102]]) put('studio_users/ak/history/' + id, { kind: 'generation', credits: c });
  put('studio_users/ak/history/j2-refund', { kind: 'refund', credits: 59, job: 'j2' });
  put('studio_users/admin1/jobs/a1', { model: 'mini', duration: 5, credits: 69, free: true, status: 'succeeded', costUsd: 0.38 });
  put('studio_users/cl/history/p9', { kind: 'topup', credits: 1575, amount: 1500 }); put('studio_users/cl', { credits: 1575, email: 'c@x.com' });
  const r = await (await W.fetch(req('/admin/usage', null, 'admin'), env)).json(), by = Object.fromEntries(r.list.map((x) => [x.uid, x])), a = by.ak;
  eq(Object.keys(by).sort(), ['admin1', 'ak', 'cl', 'no'], 'без e2e и без «бесплатных» без действий');
  eq([a.type, a.balance, a.gifted, a.bought, a.removed, a.paidSom, a.spent, a.refunded, a.hold, a.ok, a.failed, a.active, a.diff], ['student', 3181, 3000, 600, 100, 500, 217, 59, 102, 3, 1, 1, 0]);
  eq(a.gifted + a.bought - a.removed - a.spent - a.hold, a.balance, 'баланс сходится');
  eq(a.models.map((m) => [m.name, m.ok, m.failed, m.spent, m.refunded, m.usd]), [['Seedance 2.0 Mini', 1, 1, 139, 59, 1.14], ['Kling 3.0', 1, 0, 69, 0, 0.441], ['Озвучка ElevenLabs', 1, 0, 9, 0, 0.0032], ['Seedance 2.5', 0, 0, 0, 0, 0]]);
  eq([by.admin1.type, by.admin1.spent, by.admin1.freeOk, by.admin1.usd], ['admin', 0, 1, 0.38], 'ролики админа без списания, но стоят денег');
  eq([by.cl.type, by.cl.paidSom, by.no.balance], ['client', 1500, 0]);
  eq(calls.rq.every((q) => !q.select.fields.some((f) => f.fieldPath === 'prompt')), true, 'тексты промптов не читаем');
  const d = await (await W.fetch(req('/admin/usage?uid=ak', null, 'admin'), env)).json();
  eq([d.jobs.length, d.jobs[0].status, d.jobs.at(-1).title, d.jobs.find((x) => x.id === 'j2').refunded, d.grants.length, d.sum.spent], [5, 'active', 'Змей', 59, 4, 217]);
  eq((await W.fetch(req('/admin/usage', null, 'stu'), env)).status, 403); eq((await W.fetch(req('/admin/usage?uid=ak', null, 'stu'), env)).status, 403);
  const pg = await mod.groupDocs('AT', 'jobs', ['model'], 2); eq([pg.docs.length, pg.cut], [6, false], 'страницы без потерь и повторов');
  eq((await mod.groupDocs('AT', 'jobs', ['model'], 2, 1)).cut, true);
});
console.log(`\n${pass} прошло, ${fail} упало`);
process.exit(fail ? 1 : 0);
