// Cloudflare Worker «aliev-studio»: генерация видео (BytePlus ModelArk / Seedance) и голоса (ElevenLabs) для студии.
//
// Ключи — только в секретах Worker (wrangler secret put), в коде и git их нет:
//   FIREBASE_SA     — JSON сервисного аккаунта Firebase (тот же, что у aliev-admin / aliev-studio-pay)
//   ARK_API_KEY     — API-ключ BytePlus ModelArk
//   ELEVEN_API_KEY  — API-ключ ElevenLabs
//   ANTHROPIC_API_KEY — ключ Claude API (проверка промпта и фото моделью Claude Haiku перед отправкой в BytePlus)
//   TG_BOT_TOKEN, TG_CHAT_ID — (по желанию) Telegram-бот для оповещений админу (баланс BytePlus < $10, сбои)
// Переменные (wrangler.toml [vars]): OPEN = "0" — студия только для админов; SELFTEST = "1" — один раз прогнать тест 5 сек.
// Хранилище роликов и голоса: R2 bucket (binding MEDIA). Данные: Firestore (кредиты studio_users/{uid}.credits — общие с aliev-studio-pay).
//
// Маршруты (браузер студии, с входом Firebase):
//   GET  /me                         → {credits, admin, student, markup, favVoices, myVoice, byteplus?}
//   GET  /prices                     → цены моделей и голоса для этого пользователя
//   POST /jobs   {model, duration, ratio, prompt, tpl, vals, images[], parts, audio, voice?}  → {group, jobs[], charged}
//   GET  /jobs                       → последние ролики пользователя (и обновляет статусы активных)
//   GET  /jobs/:id                   → один ролик (обновляет статус)
//   POST /tts    {text, voice, lang}  → {url, chars, charged}            озвучка (ElevenLabs)
//   GET  /voices/curated             → подборка 20–30 голосов по группам (с превью KY/RU)
//   GET  /voices/library?q=&lang=&gender=&age=&page= → поиск по Voice Library
//   POST /voices/favorite {role, voiceId, name, owner?}  → голос героя на все серии
//   POST /voices/clone (multipart: name, consent=yes, files[])  → «Мой голос» (только свой, с согласием)
//   POST /admin/byteplus-balance {usd}   (админ) → записать текущий баланс BytePlus
//   GET  /m/<key>                    → видео/аудио из R2 (с Range для Safari)
//   GET  /selftest                   → страница с результатами теста 5 сек каждой модели (без личных данных)
// Cron (каждую минуту): доводит активные задачи (скачивает ролик в R2 / возвращает кредиты), тест, проверка баланса.

const PROJECT_ID = 'aliev-ai-lab';
const WEB_API_KEY = 'AIzaSyCbKOt6zzRbrxgNTqBlFzD1eN4ZFv7rODs'; // публичный web-ключ Firebase (он и так есть на сайте)
const ADMIN_EMAILS = ['vashdrugdubai@gmail.com', 'aybek.alliev@gmail.com'];
const ALLOWED_ORIGINS = ['https://vashdrugdubai.github.io', 'https://alievacademy.com', 'https://www.alievacademy.com'];
const IDT = 'https://identitytoolkit.googleapis.com/v1';
const FS = `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents`;
const ARK = 'https://ark.ap-southeast.bytepluses.com/api/v3';
const XI = 'https://api.elevenlabs.io';

/* ───────── цены (источник правды — сервер) ─────────
   BytePlus ModelArk, 720p, проверено 12.12.2026 (docs.byteplus.com/docs/en/modelark/model-pricing.md):
   5 сек 16:9 без видео-референса: Mini $0.38, Fast $0.60, 2.0 $0.76, 2.5 $1.156. 5 сек 720p 24 fps = 108 000 токенов.
   Отсюда цена токена; реальную стоимость задачи считаем по usage.completion_tokens из ответа BytePlus. */
// usd5 — цена 5 сек 16:9 по прайсу BytePlus (12.12.2026); perM — $ за 1 млн токенов (по ним BytePlus реально списывает)
export const MODELS = {
  mini:    { id: 'dreamina-seedance-2-0-mini-260615',  name: 'Seedance 2.0 Mini',       usd5: 0.38,  perM: 0.38 / 0.108,  max: 15, mk: 1.5, res: '720p' },
  fast2:   { id: 'dreamina-seedance-2-0-fast-260128',  name: 'Seedance 2.0 Fast',       usd5: 0.60,  perM: 0.60 / 0.108,  max: 15, mk: 1.5, res: '720p' },
  seed2:   { id: 'dreamina-seedance-2-0-260128',       name: 'Seedance 2.0',            usd5: 0.76,  perM: 0.76 / 0.108,  max: 15, mk: 1.5, res: '720p' },
  flash25: { id: 'dreamina-seedance-2-5-flash-261115', name: 'Seedance 2.5 Flash',      usd5: 0.756, perM: 7.0,           max: 30, mk: 1.4, res: '720p' },
  draft25: { id: 'dreamina-seedance-2-5-260628',       name: 'Seedance 2.5 Draft 480p', usd5: 0.514, perM: 1.156 / 0.108, max: 30, mk: 1.4, res: '480p', draft: true },
  seed25:  { id: 'dreamina-seedance-2-5-260628',       name: 'Seedance 2.5',            usd5: 1.156, perM: 1.156 / 0.108, max: 30, mk: 1.4, res: '720p' },
};
export const USD_RATE = 87.5, FIX = 0.11, STUDENT_MK = 1.3, MIN_LEN = 4;
export const XI_USD_PER_CHAR = 0.00008;  // $0.08 / 1000 символов (eleven_v4/v3), elevenlabs.io/pricing/api, 12.12.2026
export const XI_MODEL = 'eleven_v4';
const round9 = (v) => Math.ceil((v - 9) / 10) * 10 + 9;
export const usdPerSec = (m) => MODELS[m].usd5 / 5;
export function videoPrice(m, sec, student) {
  const M = MODELS[m]; const mk = student ? STUDENT_MK : M.mk;
  return round9((usdPerSec(m) * sec + FIX) * USD_RATE * mk);
}
export function voicePrice(chars, student) {
  if (!chars) return 0;
  return Math.max(9, round9((chars * XI_USD_PER_CHAR + 0.01) * USD_RATE * (student ? STUDENT_MK : 1.5)));
}
export const tokensUsd = (m, tokens) => tokens * MODELS[m].perM / 1e6;

/* ───────── ответы ───────── */
function cors(origin) {
  const ok = ALLOWED_ORIGINS.includes(origin);
  return {
    'Access-Control-Allow-Origin': ok ? origin : ALLOWED_ORIGINS[0],
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Authorization, Content-Type, Range',
    'Access-Control-Expose-Headers': 'Content-Range, Accept-Ranges, Content-Length',
    'Access-Control-Max-Age': '86400', 'Vary': 'Origin',
  };
}
const json = (status, body, origin) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', ...cors(origin) } });
const rand = (n = 16) => [...crypto.getRandomValues(new Uint8Array(n))].map((b) => b.toString(16).padStart(2, '0')).join('');
const newId = (p) => p + Date.now().toString(36) + rand(4);

/* ───────── Firebase ───────── */
async function whoAmI(idToken) {
  if (!idToken) return null;
  const r = await fetch(`${IDT}/accounts:lookup?key=${WEB_API_KEY}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ idToken }),
  });
  if (!r.ok) return null;
  const u = (await r.json()).users?.[0];
  if (!u) return null;
  const email = String(u.email || '').toLowerCase();
  return { uid: u.localId, email, admin: u.emailVerified === true && ADMIN_EMAILS.includes(email) };
}
const b64url = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const b64urlStr = (s) => b64url(new TextEncoder().encode(s));
let tokCache = null;
async function googleAccessToken(sa) {
  if (tokCache && tokCache.exp > Date.now() + 60000) return tokCache.t;
  const now = Math.floor(Date.now() / 1000);
  const head = b64urlStr(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claims = b64urlStr(JSON.stringify({ iss: sa.client_email, aud: sa.token_uri || 'https://oauth2.googleapis.com/token',
    scope: 'https://www.googleapis.com/auth/datastore', iat: now, exp: now + 3600 }));
  const pem = sa.private_key.replace(/-----[^-]+-----/g, '').replace(/\s+/g, '');
  const der = Uint8Array.from(atob(pem), (c) => c.charCodeAt(0));
  const key = await crypto.subtle.importKey('pkcs8', der, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, new TextEncoder().encode(`${head}.${claims}`));
  const r = await fetch(sa.token_uri || 'https://oauth2.googleapis.com/token', {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: `grant_type=${encodeURIComponent('urn:ietf:params:oauth:grant-type:jwt-bearer')}&assertion=${head}.${claims}.${b64url(sig)}`,
  });
  if (!r.ok) throw new Error('google token ' + r.status);
  const t = (await r.json()).access_token; tokCache = { t, exp: Date.now() + 3300000 }; return t;
}
const toV = (v) => typeof v === 'number' ? (Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v })
  : typeof v === 'boolean' ? { booleanValue: v } : v instanceof Date ? { timestampValue: v.toISOString() }
  : v === null || v === undefined ? { nullValue: null }
  : Array.isArray(v) ? { arrayValue: { values: v.map(toV) } }
  : typeof v === 'object' ? { mapValue: { fields: toFields(v) } } : { stringValue: String(v) };
const toFields = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, toV(v)]));
const fromV = (v) => v.integerValue !== undefined ? Number(v.integerValue) : v.doubleValue ?? v.booleanValue ?? v.timestampValue ?? v.stringValue
  ?? (v.mapValue ? fromFields(v.mapValue.fields) : v.arrayValue ? (v.arrayValue.values || []).map(fromV) : null);
const fromFields = (f = {}) => Object.fromEntries(Object.entries(f).map(([k, v]) => [k, fromV(v)]));
const docName = (path) => `projects/${PROJECT_ID}/databases/(default)/documents/${path}`;
function db(token) {
  const h = { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` };
  return {
    async get(path) {
      const r = await fetch(`${FS}/${path}`, { headers: h });
      if (r.status === 404) return null;
      if (!r.ok) throw new Error('fs get ' + r.status);
      const d = await r.json();
      return { data: fromFields(d.fields), updateTime: d.updateTime, id: d.name.split('/').pop() };
    },
    async list(path, q = '') {
      const r = await fetch(`${FS}/${path}${q}`, { headers: h });
      if (r.status === 404) return [];
      if (!r.ok) throw new Error('fs list ' + r.status);
      return ((await r.json()).documents || []).map((d) => ({ data: fromFields(d.fields), updateTime: d.updateTime, id: d.name.split('/').pop() }));
    },
    async commit(writes) {
      const r = await fetch(`${FS}:commit`, { method: 'POST', headers: h, body: JSON.stringify({ writes }) });
      if (!r.ok) { const e = new Error('fs commit ' + r.status); e.status = r.status; throw e; }
      return r.json();
    },
  };
}
const upd = (path, fields, opts = {}) => ({ update: { name: docName(path), fields: toFields(fields) },
  ...(opts.merge ? { updateMask: { fieldPaths: Object.keys(fields) } } : {}),
  ...(opts.updateTime ? { currentDocument: { updateTime: opts.updateTime } } : {}),
  ...(opts.mustNotExist ? { currentDocument: { exists: false } } : {}) });
const inc = (path, field, n) => ({ transform: { document: docName(path), fieldTransforms: [{ fieldPath: field, increment: { integerValue: String(n) } }] } });
const del = (path) => ({ delete: docName(path) });

// Ученик курса = есть в базе кабинета (students/{uid}) и не заблокирован → наценка ×1.3
async function isStudent(D, uid) {
  try { const s = await D.get(`students/${uid}`); return !!s && s.data.status !== 'blocked' && !s.data.blockReason; } catch (e) { return false; }
}

/* ───────── проверка промпта и фото до списания (Claude Haiku) ─────────
   Решение автора 12.12: знаменитости, бренды, насилие, 18+ — не отправляем в BytePlus, кредиты не списываем,
   пишем клиенту причину. После 3 блокировок подряд — предупреждение с правилами. */
export const MOD_MODEL = 'claude-haiku-5-5';
export const MOD_RULES_RU = 'Правила студии: 1) без знаменитостей и реальных публичных людей (только вы, ваша семья и друзья с их согласия); 2) без логотипов и брендов; 3) без насилия, крови и оружия, направленного на людей; 4) без 18+ и откровенных сцен; 5) без детей в недетских сценах. Повторные нарушения могут закрыть доступ к генерации.';
export const MOD_RULES_KY = 'Студиянын эрежелери: 1) атактуу адамдарсыз (өзүңүз, үй-бүлөңүз жана макулдугу бар досторуңуз гана); 2) логотип жана брендсиз; 3) зордук-зомбулуксуз, кансыз, адамга мелженген куралсыз; 4) 18+ жана ачык көрүнүштөрсүз; 5) балдар балдарга ылайыксыз көрүнүштө болбосун. Кайталанган бузуулар генерацияны жаап коюшу мүмкүн.';
const MOD_SYSTEM = `You are the content gate of a family-friendly AI video studio (Seedance video model). You receive the user's video prompt and up to 4 reference photos. Decide if the request may be sent to the video model.
Block (ok=false) only for:
- celebrity: a recognizable real famous person (actor, singer, athlete, politician, influencer) named in the text or clearly shown in a photo. Ordinary private people in user photos are FINE — the studio animates users' own family photos.
- brand: a request to show a real trademark, logo or branded product prominently (e.g. Nike logo, Coca-Cola can, Mickey Mouse, Marvel heroes). Generic objects are fine.
- violence: graphic violence, gore, blood, torture, weapons aimed at people, self-harm, terrorism. Cartoon slapstick, sports, a dragon fight in a fairy tale are fine.
- adult: nudity, sexual content, lingerie/fetish focus, or any sexualisation; any child in a non-child-appropriate scene is always adult.
When unsure and the content is ordinary family, travel, fashion, holiday or fairy-tale material, allow it.
Reply with JSON only: ok, code (none|celebrity|brand|violence|adult), reason_ru (one short sentence in Russian for the customer, no lecturing), reason_ky (the same in Kyrgyz).`;
const MOD_SCHEMA = { type: 'object', additionalProperties: false, required: ['ok', 'code', 'reason_ru', 'reason_ky'],
  properties: { ok: { type: 'boolean' }, code: { type: 'string', enum: ['none', 'celebrity', 'brand', 'violence', 'adult'] },
    reason_ru: { type: 'string' }, reason_ky: { type: 'string' } } };
export const HAIKU_USD_IN = 0.10 / 1e6, HAIKU_USD_OUT = 0.50 / 1e6;   // claude-haiku-5-5, до 100K токенов, 12.12.2026

// → {ok, code, reason_ru, reason_ky, usd, skipped?}. Нет ключа или сбой Claude → пропускаем (BytePlus сам не берёт деньги за отклонённые).
export async function moderate(env, prompt, images = []) {
  if (!env.ANTHROPIC_API_KEY) return { ok: true, code: 'none', skipped: 'no_key', usd: 0 };
  const content = images.map((u) => { const m = /^data:(image\/(?:jpeg|png|webp));base64,(.+)$/.exec(u);
    return m && { type: 'image', source: { type: 'base64', media_type: m[1], data: m[2] } }; }).filter(Boolean);
  content.push({ type: 'text', text: `Video prompt:\n<prompt>\n${prompt}\n</prompt>\nPhotos attached: ${content.length}.` });
  try {
    const r = await fetch('https://api.anthropic.com/v1/messages', { method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-api-key': env.ANTHROPIC_API_KEY, 'anthropic-version': '2026-10-21' },
      body: JSON.stringify({ model: MOD_MODEL, max_tokens: 2000, system: MOD_SYSTEM,
        output_config: { effort: 'low', format: { type: 'json_schema', schema: MOD_SCHEMA } },
        messages: [{ role: 'user', content }] }) });
    const j = await r.json();
    if (!r.ok) throw new Error(j?.error?.message || 'http ' + r.status);
    const usd = (j.usage?.input_tokens || 0) * HAIKU_USD_IN + (j.usage?.output_tokens || 0) * HAIKU_USD_OUT;
    // отказ самой модели (stop_reason refusal) почти всегда значит опасный запрос → блокируем как 18+/насилие
    if (j.stop_reason === 'refusal') return { ok: false, code: 'adult', reason_ru: 'Запрос нарушает правила студии.', reason_ky: 'Суроо студиянын эрежелерин бузат.', usd };
    const t = (j.content || []).find((c) => c.type === 'text')?.text || '';
    const v = JSON.parse(t);
    return { ok: !!v.ok || v.code === 'none', code: v.ok ? 'none' : v.code, reason_ru: v.reason_ru, reason_ky: v.reason_ky, usd };
  } catch (e) { console.log('moderate fail', e.message); return { ok: true, code: 'none', skipped: 'error', usd: 0 }; }
}

/* ───────── оповещения ───────── */
async function notify(env, text) {
  console.log('NOTIFY', text);
  if (!env.TG_BOT_TOKEN || !env.TG_CHAT_ID) return;
  try {
    await fetch(`https://api.telegram.org/bot${env.TG_BOT_TOKEN}/sendMessage`, { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: env.TG_CHAT_ID, text: 'ALIEV Studio: ' + text }) });
  } catch (e) {}
}
// Баланс BytePlus: админ записывает текущий баланс, сервер вычитает реальную стоимость каждой готовой задачи.
// Ниже $10 — оповещение (один раз до следующего пополнения). API баланса у BytePlus для ключа ModelArk нет —
// поэтому дополнительно включите оповещение о балансе в консоли BytePlus (Billing → Alerts).
async function spendByteplus(env, D, usd) {
  try {
    const m = await D.get('studio_meta/byteplus'); if (!m) return;
    const left = Math.round((Number(m.data.balanceUsd || 0) - usd) * 10000) / 10000;
    const alert = left < 10 && !m.data.alerted;
    await D.commit([upd('studio_meta/byteplus', { balanceUsd: left, spentUsd: Math.round((Number(m.data.spentUsd || 0) + usd) * 10000) / 10000,
      ...(alert ? { alerted: true } : {}) }, { merge: true })]);
    if (alert) await notify(env, `баланс BytePlus примерно $${left.toFixed(2)} (меньше $10). Пополните ModelArk.`);
  } catch (e) { console.log('spend', e.message); }
}
const isBalanceError = (err) => /balance|overdue|arrear|insufficient|quota|account.?(?:suspend|frozen)/i.test(String(err?.code || '') + ' ' + String(err?.message || ''));

/* ───────── BytePlus ModelArk ───────── */
async function arkCreate(env, body) {
  const r = await fetch(`${ARK}/contents/generations/tasks`, { method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${env.ARK_API_KEY}` }, body: JSON.stringify(body) });
  const t = await r.text(); let j = {}; try { j = JSON.parse(t); } catch (e) {}
  if (!r.ok || !j.id) { const e = new Error('ark create ' + r.status + ' ' + (j.error?.message || t.slice(0, 200))); e.ark = j.error || { message: t.slice(0, 200) }; e.status = r.status; throw e; }
  return j.id;
}
async function arkGet(env, id) {
  const r = await fetch(`${ARK}/contents/generations/tasks/${encodeURIComponent(id)}`, { headers: { Authorization: `Bearer ${env.ARK_API_KEY}` } });
  if (!r.ok) throw new Error('ark get ' + r.status);
  return r.json();
}
export function arkBody({ model, prompt, duration, ratio, images = [], audio = true, lastFrame = false, draftTask = null }) {
  // финал из черновика 2.5: модель сама берёт сцену, движение и настройки черновика (ModelArk: content type draft_task)
  if (draftTask) return { model: MODELS[model].id, content: [{ type: 'draft_task', draft_task: { id: draftTask } }], resolution: '720p', watermark: false, return_last_frame: lastFrame };
  const content = [{ type: 'text', text: prompt }];
  images.slice(0, 9).forEach((u) => content.push({ type: 'image_url', role: 'reference_image', image_url: { url: u } }));
  return { model: MODELS[model].id, content, resolution: MODELS[model].res, ...(MODELS[model].draft ? { draft: true } : {}), ratio: ratio === '9:16' ? '9:16' : ratio === '1:1' ? '1:1' : '16:9',
    duration, generate_audio: audio !== false, watermark: false, return_last_frame: lastFrame };
}

/* ───────── задачи ───────── */
const ACTIVE = ['queued', 'running', 'submitted'];
const jobPath = (uid, id) => `studio_users/${uid}/jobs/${id}`;
const pubJob = (j, id) => ({ id, kind: j.kind || 'video', audio: j.audioKey ? '/m/' + j.audioKey : null, group: j.group, part: j.part, parts: j.parts, model: j.model, duration: j.duration, ratio: j.ratio,
  title: j.title, tpl: j.tpl, status: j.status, credits: j.credits, createdAt: j.createdAt, video: j.videoKey ? '/m/' + j.videoKey : null,
  lastFrame: j.frameKey ? '/m/' + j.frameKey : null, error: j.status === 'failed' ? (j.errorText || 'error') : null,
  ...(j.costUsd !== undefined ? { costUsd: j.costUsd, tokens: j.tokens } : {}) });

// Довести одну задачу: спросить BytePlus; готово → ролик в R2 + реальная стоимость; ошибка → вернуть кредиты.
export async function advanceJob(env, D, uid, id, doc) {
  const j = doc.data;
  if (!ACTIVE.includes(j.status) || !j.taskId) return j;
  let t;
  try { t = await arkGet(env, j.taskId); } catch (e) { return j; }
  if (t.status === 'queued' || t.status === 'running') {
    if (t.status !== j.status) { try { await D.commit([upd(jobPath(uid, id), { status: t.status }, { merge: true, updateTime: doc.updateTime })]); } catch (e) {} j.status = t.status; }
    return j;
  }
  if (t.status === 'succeeded' && t.content?.video_url) {
    const key = `v/${uid}/${id}-${rand(8)}.mp4`;
    const vr = await fetch(t.content.video_url);
    if (!vr.ok) return j; // попробуем в следующий раз (ссылка живёт 24 ч)
    await env.MEDIA.put(key, await vr.arrayBuffer(), { httpMetadata: { contentType: 'video/mp4' } });
    let frameKey = null;
    if (t.content.last_frame_url) { try { const fr = await fetch(t.content.last_frame_url); if (fr.ok) { frameKey = `f/${uid}/${id}-${rand(6)}.jpg`; await env.MEDIA.put(frameKey, await fr.arrayBuffer(), { httpMetadata: { contentType: 'image/jpeg' } }); } } catch (e) {} }
    const tokens = Number(t.usage?.completion_tokens || 0), costUsd = Math.round(tokensUsd(j.model, tokens) * 10000) / 10000;
    const fields = { status: 'succeeded', videoKey: key, frameKey, tokens, costUsd, doneAt: new Date() };
    try { await D.commit([upd(jobPath(uid, id), fields, { merge: true, updateTime: doc.updateTime }), del(`studio_active/${id}`)]); }
    catch (e) { await env.MEDIA.delete(key); return j; } // кто-то уже довёл задачу параллельно
    await spendByteplus(env, D, costUsd);
    return { ...j, ...fields };
  }
  // failed / expired / cancelled → кредиты назад
  const err = t.error || { message: t.status };
  return refundJob(env, D, uid, id, doc, `${t.status}: ${err.code || ''} ${err.message || ''}`.trim(), err);
}
async function refundJob(env, D, uid, id, doc, reason, err) {
  const j = doc.data;
  const w = [upd(jobPath(uid, id), { status: 'failed', errorText: String(reason).slice(0, 300), refunded: j.credits || 0, doneAt: new Date() }, { merge: true, updateTime: doc.updateTime }),
    del(`studio_active/${id}`)];
  if (j.credits > 0) w.push(inc(`studio_users/${uid}`, 'credits', j.credits),
    upd(`studio_users/${uid}/history/${id}-refund`, { kind: 'refund', credits: j.credits, job: id, at: new Date() }));
  try { await D.commit(w); } catch (e) { return j; }
  if (isBalanceError(err)) await notify(env, `BytePlus отказал из-за баланса: ${reason}`);
  return { ...j, status: 'failed', errorText: reason };
}

// Списать кредиты и создать документы задач атомарно (условие updateTime на документе пользователя).
async function chargeAndCreate(D, uid, total, jobs, free) {
  for (let attempt = 0; attempt < 4; attempt++) {
    const u = await D.get(`studio_users/${uid}`);
    const credits = Number(u?.data.credits || 0);
    if (!free && credits < total) { const e = new Error('low_balance'); e.code = 'low_balance'; e.credits = credits; throw e; }
    const w = [];
    if (!free) w.push(u ? upd(`studio_users/${uid}`, { credits: credits - total }, { merge: true, updateTime: u.updateTime })
                        : upd(`studio_users/${uid}`, { credits: credits - total }, { mustNotExist: true }));
    jobs.forEach(({ id, data }) => { w.push(upd(jobPath(uid, id), data), upd(`studio_active/${id}`, { uid, at: new Date() })); });
    if (!free) w.push(upd(`studio_users/${uid}/history/${jobs[0].data.group}`, { kind: 'generation', credits: -total, group: jobs[0].data.group, at: new Date() }));
    try { await D.commit(w); return free ? credits : credits - total; } catch (e) { if (e.status !== 400 && e.status !== 409) throw e; }
  }
  throw new Error('busy');
}

/* ───────── ElevenLabs ───────── */
async function xi(env, path, opt = {}) {
  const r = await fetch(XI + path, { ...opt, headers: { 'xi-api-key': env.ELEVEN_API_KEY, ...(opt.headers || {}) } });
  return r;
}
// Группы подборки: что ищем в Voice Library (язык ru или ky, сортировка по популярности)
export const VOICE_GROUPS = [
  { g: 'male',     q: { gender: 'male', age: 'middle_aged' }, n: 6 },
  { g: 'female',   q: { gender: 'female', age: 'young' }, n: 6 },
  { g: 'kids',     q: { search: 'child' }, n: 4 },
  { g: 'old',      q: { age: 'old' }, n: 4 },
  { g: 'narrator', q: { use_cases: 'narrative_story' }, n: 5 },
  { g: 'cartoon',  q: { use_cases: 'characters_animation' }, n: 5 },
];
const pubVoice = (v, g) => {
  const vl = v.verified_languages || [];
  const pv = (l) => (vl.find((x) => x.language === l && x.preview_url) || {}).preview_url || null;
  return { id: v.voice_id, owner: v.public_owner_id || null, name: v.name, g, gender: v.gender, age: v.age, accent: v.accent,
    desc: v.descriptive || v.description || '', preview: v.preview_url || null, previewRu: pv('ru'), previewKy: pv('ky'),
    langs: [...new Set(vl.map((x) => x.language).concat(v.language ? [v.language] : []))], uses: v.usage_character_count_1y || 0 };
};
async function libSearch(env, params) {
  const q = new URLSearchParams({ page_size: '30', sort: 'usage_character_count_1y', ...params });
  const r = await xi(env, '/v1/shared-voices?' + q);
  if (!r.ok) throw new Error('xi library ' + r.status);
  return r.json();
}
async function buildCurated(env) {
  const out = [], seen = new Set();
  for (const G of VOICE_GROUPS) {
    let got = 0;
    for (const lang of ['ky', 'ru']) {
      if (got >= G.n) break;
      let res; try { res = await libSearch(env, { ...G.q, language: lang, page_size: '20' }); } catch (e) { continue; }
      for (const v of res.voices || []) { if (got >= G.n || seen.has(v.voice_id)) continue; seen.add(v.voice_id); out.push(pubVoice(v, G.g)); got++; }
    }
  }
  return out;
}
// Голос из библиотеки надо добавить в аккаунт, прежде чем озвучивать им (делаем один раз, запоминаем).
async function ensureVoice(env, D, voiceId, owner, name) {
  if (!owner) return voiceId;
  const k = `studio_voices/${voiceId}`;
  try { const d = await D.get(k); if (d?.data.accountVoiceId) return d.data.accountVoiceId; } catch (e) {}
  const r = await xi(env, `/v1/voices/add/${encodeURIComponent(owner)}/${encodeURIComponent(voiceId)}`, { method: 'POST',
    headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ new_name: String(name || voiceId).slice(0, 60) }) });
  if (!r.ok) { const t = await r.text(); if (/already/i.test(t)) return voiceId; throw new Error('xi add ' + r.status); }
  const id = (await r.json()).voice_id || voiceId;
  try { await D.commit([upd(k, { accountVoiceId: id, name: String(name || ''), at: new Date() })]); } catch (e) {}
  return id;
}
export async function tts(env, voiceId, text, lang) {
  const r = await xi(env, `/v1/text-to-speech/${encodeURIComponent(voiceId)}?output_format=mp3_44100_128`, { method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text, model_id: XI_MODEL, ...(lang ? { language_code: lang } : {}) }) });
  if (!r.ok) { const e = new Error('xi tts ' + r.status + ' ' + (await r.text()).slice(0, 200)); e.status = r.status; throw e; }
  const chars = Number(r.headers.get('character-cost') || r.headers.get('x-character-count') || text.length);
  return { audio: await r.arrayBuffer(), chars };
}

/* ───────── медиа из R2 (Range для Safari) ───────── */
async function serveMedia(env, key, req, origin) {
  const range = req.headers.get('Range');
  let obj;
  if (range) {
    const m = /bytes=(\d*)-(\d*)/.exec(range);
    const head = await env.MEDIA.head(key); if (!head) return new Response('not found', { status: 404, headers: cors(origin) });
    const size = head.size; let start = m && m[1] ? Number(m[1]) : 0; let end = m && m[2] ? Number(m[2]) : size - 1;
    if (m && !m[1] && m[2]) { start = size - Number(m[2]); end = size - 1; }
    end = Math.min(end, size - 1);
    obj = await env.MEDIA.get(key, { range: { offset: start, length: end - start + 1 } });
    return new Response(obj.body, { status: 206, headers: { ...cors(origin), 'Content-Type': head.httpMetadata?.contentType || 'application/octet-stream',
      'Content-Range': `bytes ${start}-${end}/${size}`, 'Content-Length': String(end - start + 1), 'Accept-Ranges': 'bytes', 'Cache-Control': 'private, max-age=86400' } });
  }
  obj = await env.MEDIA.get(key); if (!obj) return new Response('not found', { status: 404, headers: cors(origin) });
  return new Response(obj.body, { headers: { ...cors(origin), 'Content-Type': obj.httpMetadata?.contentType || 'application/octet-stream',
    'Content-Length': String(obj.size), 'Accept-Ranges': 'bytes', 'Cache-Control': 'private, max-age=86400' } });
}

/* ───────── тест 5 сек каждой модели (один раз после выкладки, SELFTEST="1") ───────── */
export const SELFTEST_PROMPT = 'A red paper kite flies over green mountains and a turquoise lake in Kyrgyzstan, gentle wind, soft morning light, slow cinematic camera.';
const SELFTEST_TTS = { ky: 'Саламатсызбы! Бул ALIEV AI LAB студиясынын үнүн текшерүү.', ru: 'Здравствуйте! Это проверка голоса студии ALIEV AI LAB.' };
async function selftestTick(env, D) {
  if (env.SELFTEST !== '1' || !env.ARK_API_KEY) return;
  let st = await D.get('studio_meta/selftest');
  if (!st) {
    const models = {};
    for (const m of Object.keys(MODELS)) {
      try { models[m] = { task: await arkCreate(env, arkBody({ model: m, prompt: SELFTEST_PROMPT, duration: 5, ratio: '16:9' })), status: 'queued' }; }
      catch (e) { models[m] = { status: 'failed', error: e.message.slice(0, 200) }; if (isBalanceError(e.ark)) await notify(env, 'BytePlus: ' + e.message); }
    }
    await D.commit([upd('studio_meta/selftest', { startedAt: new Date(), models, voices: {} })]);
    return;
  }
  const s = st.data; let changed = false;
  for (const [m, r] of Object.entries(s.models || {})) {
    if (r.status !== 'queued' && r.status !== 'running') continue;
    let t; try { t = await arkGet(env, r.task); } catch (e) { continue; }
    if (t.status === 'succeeded' && t.content?.video_url) {
      const key = `selftest/${m}-${rand(6)}.mp4`; const vr = await fetch(t.content.video_url);
      if (!vr.ok) continue;
      await env.MEDIA.put(key, await vr.arrayBuffer(), { httpMetadata: { contentType: 'video/mp4' } });
      const tokens = Number(t.usage?.completion_tokens || 0); const usd = tokensUsd(m, tokens);
      s.models[m] = { ...r, status: 'succeeded', key, tokens, costUsd: Math.round(usd * 10000) / 10000, priceKgs: videoPrice(m, 5), seconds: t.duration || 5 };
      await spendByteplus(env, D, usd); changed = true;
    } else if (!['queued', 'running'].includes(t.status)) { s.models[m] = { ...r, status: t.status, error: JSON.stringify(t.error || {}).slice(0, 200) }; changed = true; }
    else if (t.status !== r.status) { s.models[m].status = t.status; changed = true; }
  }
  // голоса: подборка + 2 пробные фразы (KY и RU) на первом голосе-дикторе и первом женском
  if (env.ELEVEN_API_KEY && !s.voicesDone) {
    try {
      const cur = await buildCurated(env);
      await D.commit([upd('studio_meta/voices', { list: cur, at: new Date() })]);
      const pick = [cur.find((v) => v.g === 'narrator'), cur.find((v) => v.g === 'female')].filter(Boolean);
      const voices = {};
      for (const v of pick) for (const lang of ['ky', 'ru']) {
        try { const vid = await ensureVoice(env, D, v.id, v.owner, v.name); const r = await tts(env, vid, SELFTEST_TTS[lang], lang);
          const key = `selftest/tts-${v.id}-${lang}.mp3`; await env.MEDIA.put(key, r.audio, { httpMetadata: { contentType: 'audio/mpeg' } });
          voices[`${v.id}_${lang}`] = { name: v.name, lang, key, chars: r.chars, costUsd: Math.round(r.chars * XI_USD_PER_CHAR * 10000) / 10000 };
        } catch (e) { voices[`${v.id}_${lang}`] = { name: v.name, lang, error: e.message.slice(0, 160) }; }
      }
      s.voices = voices; s.voicesDone = true; s.curatedCount = cur.length; changed = true;
    } catch (e) { s.voicesError = e.message.slice(0, 200); s.voicesDone = true; changed = true; }
  }
  if (changed) await D.commit([upd('studio_meta/selftest', s)]);
}
function selftestPage(s, base) {
  const esc = (x) => String(x ?? '').replace(/[<>&"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c]));
  const rows = Object.entries(s?.models || {}).map(([m, r]) => `<tr><td>${esc(MODELS[m]?.name || m)}</td><td>${esc(r.status)}</td><td>${r.tokens ?? ''}</td><td>${r.costUsd !== undefined ? '$' + r.costUsd : ''}</td><td>${r.priceKgs ?? ''}</td><td>${r.key ? `<a href="${base}/m/${r.key}">mp4</a><br><video src="${base}/m/${r.key}" controls muted playsinline width="220"></video>` : esc(r.error || '')}</td></tr>`).join('');
  const vr = Object.values(s?.voices || {}).map((v) => `<tr><td>${esc(v.name)}</td><td>${esc(v.lang)}</td><td>${v.chars ?? ''}</td><td>${v.costUsd !== undefined ? '$' + v.costUsd : ''}</td><td>${v.key ? `<audio src="${base}/m/${v.key}" controls></audio>` : esc(v.error || '')}</td></tr>`).join('');
  return `<!doctype html><meta charset="utf-8"><meta name="robots" content="noindex"><title>Studio selftest</title><style>body{font:14px system-ui;margin:20px;background:#0b141b;color:#dde}td,th{border:1px solid #345;padding:6px;vertical-align:top}table{border-collapse:collapse;margin-bottom:20px}a{color:#7fe0ea}</style>
<h2>Тест 5 сек каждой модели (720p, 16:9)</h2><p>Промпт: ${esc(SELFTEST_PROMPT)}<br>Начат: ${esc(s?.startedAt || '—')}</p>
<table><tr><th>Модель</th><th>Статус</th><th>Токены</th><th>Списано BytePlus</th><th>Цена в студии, кр.</th><th>Ролик</th></tr>${rows || '<tr><td colspan=6>ещё не запускался</td></tr>'}</table>
<h2>ElevenLabs (${esc(XI_MODEL)}): пробные фразы</h2><p>Подборка голосов: ${s?.curatedCount ?? '—'} ${esc(s?.voicesError || '')}</p>
<table><tr><th>Голос</th><th>Язык</th><th>Символы</th><th>Стоимость</th><th>Звук</th></tr>${vr || '<tr><td colspan=5>—</td></tr>'}</table>`;
}

/* ───────── маршруты ───────── */
export default {
  async scheduled(event, env, ctx) {
    if (!env.FIREBASE_SA) return;
    const D = db(await googleAccessToken(JSON.parse(env.FIREBASE_SA)));
    const act = await D.list('studio_active', '?pageSize=50');
    for (const a of act) {
      try { const doc = await D.get(jobPath(a.data.uid, a.id)); if (!doc) { await D.commit([del(`studio_active/${a.id}`)]); continue; }
        await advanceJob(env, D, a.data.uid, a.id, doc); } catch (e) { console.log('cron job', a.id, e.message); }
    }
    try { await selftestTick(env, D); } catch (e) { console.log('selftest', e.message); }
  },

  async fetch(req, env, ctx) {
    const origin = req.headers.get('Origin') || '';
    const url = new URL(req.url), path = url.pathname, base = url.origin;
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(origin) });
    if (req.method === 'GET' && path.startsWith('/m/')) return serveMedia(env, decodeURIComponent(path.slice(3)), req, origin);
    let D;
    const getDb = async () => D || (D = db(await googleAccessToken(JSON.parse(env.FIREBASE_SA))));
    if (req.method === 'GET' && path === '/selftest') {
      let s = null; try { s = (await (await getDb()).get('studio_meta/selftest'))?.data; } catch (e) {}
      return new Response(selftestPage(s, base), { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
    }
    if (req.method === 'GET' && path === '/health') return json(200, { ok: true, ark: !!env.ARK_API_KEY, eleven: !!env.ELEVEN_API_KEY, claude: !!env.ANTHROPIC_API_KEY, media: !!env.MEDIA, fs: !!env.FIREBASE_SA, open: env.OPEN === '1' }, origin);

    if (!ALLOWED_ORIGINS.includes(origin)) return json(403, { error: 'origin' }, origin);
    let me; try { me = await whoAmI((req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '')); } catch (e) { me = null; }
    if (!me) return json(401, { error: 'login' }, origin);
    if (env.OPEN !== '1' && !me.admin) return json(403, { error: 'studio_closed' }, origin);
    try { await getDb(); } catch (e) { return json(500, { error: 'no_service_account' }, origin); }
    const student = !me.admin && await isStudent(D, me.uid);

    try {
      if (req.method === 'GET' && path === '/me') {
        const u = await D.get(`studio_users/${me.uid}`);
        const out = { credits: Number(u?.data.credits || 0), admin: me.admin, student, markup: student ? STUDENT_MK : 1.5,
          favVoices: u?.data.favVoices || {}, myVoice: u?.data.myVoice || null };
        if (me.admin) { const b = await D.get('studio_meta/byteplus'); out.byteplus = b ? { balanceUsd: b.data.balanceUsd, spentUsd: b.data.spentUsd || 0 } : null; }
        return json(200, out, origin);
      }
      if (req.method === 'GET' && path === '/prices') {
        const out = {}; for (const m of Object.keys(MODELS)) { out[m] = {}; for (const s of [5, 10, 15, 20, 25, 30]) if (s <= MODELS[m].max) out[m][s] = videoPrice(m, s, student); }
        return json(200, { video: out, voice: { per1000: voicePrice(1000, student), min: 9 }, student }, origin);
      }

      if (req.method === 'POST' && path === '/jobs') {
        if (!env.ARK_API_KEY) return json(503, { error: 'ark_not_configured' }, origin);
        const b = await req.json();
        // «Сделать финал» из готового черновика 2.5 Draft 480p → Seedance 2.5 720p той же длины
        let draft = null;
        if (b.fromDraft) {
          draft = await D.get(jobPath(me.uid, String(b.fromDraft).replace(/[^\w-]/g, '')));
          if (!draft || draft.data.model !== 'draft25' || draft.data.status !== 'succeeded' || !draft.data.taskId) return json(400, { error: 'bad_draft' }, origin);
          Object.assign(b, { model: 'seed25', duration: draft.data.duration, parts: 1, ratio: draft.data.ratio, prompt: draft.data.prompt, title: draft.data.title, tpl: '', images: [] });
        }
        const m = b.model; if (!MODELS[m]) return json(400, { error: 'bad_model' }, origin);
        const parts = draft ? 1 : Math.min(Math.max(1, Number(b.parts) || 1), 4);
        const dur = Math.round(Number(b.duration));
        if (!(dur >= MIN_LEN && dur <= MODELS[m].max)) return json(400, { error: 'bad_duration', max: MODELS[m].max }, origin);
        let prompt = String(b.prompt || '').trim().slice(0, 2500);
        // настоящий промпт шаблона — из закрытой базы (в публичном коде его нет)
        let modText = prompt;   // что проверяет Haiku: свой текст клиента целиком; у шаблона автора — только поля клиента и фото
        if (b.tpl) { try { const tp = await D.get(`studio_prompts/${String(b.tpl).replace(/[^a-z0-9_-]/gi, '')}`);
          if (tp?.data.prompt) modText = 'Template fields filled in by the customer: ' + Object.entries(b.vals || {}).map(([k, v]) => `${k}=${String(v).slice(0, 80)}`).join('; ');
          if (tp?.data.prompt) prompt = String(tp.data.prompt).replace(/\{(\w+)\}/g, (_, k) => String((b.vals || {})[k] ?? '').replace(/[{}<>]/g, '').slice(0, 80)); } catch (e) {} }
        if (prompt.length < 10) return json(400, { error: 'empty_prompt' }, origin);
        const images = (Array.isArray(b.images) ? b.images : []).filter((u) => typeof u === 'string' && /^data:image\/(jpeg|png|webp);base64,/.test(u) && u.length < 6e6).slice(0, 4);
        const act = (await D.list(`studio_users/${me.uid}/jobs`, '?pageSize=30&orderBy=createdAt%20desc')).filter((j) => ACTIVE.includes(j.data.status));
        if (act.length + parts > 4) return json(429, { error: 'too_many_active', active: act.length }, origin);
        // проверка до списания: запрещённое не уходит в BytePlus и не стоит клиенту ни кредита
        const mv = draft ? { ok: true, code: 'none', usd: 0 } : await moderate(env, modText, images);   // черновик уже прошёл проверку
        const u0 = await D.get(`studio_users/${me.uid}`), streak = Number(u0?.data.blockStreak || 0);
        if (!mv.ok) {
          const n = streak + 1;
          await D.commit([upd(`studio_users/${me.uid}`, { blockStreak: n, lastBlockAt: new Date(), lastBlockCode: mv.code }, { merge: true }),
            upd(`studio_blocks/${newId('b')}`, { uid: me.uid, code: mv.code, reason: mv.reason_ru || '', prompt: prompt.slice(0, 500), photos: images.length, usd: mv.usd, at: new Date() })]);
          return json(422, { error: 'blocked', code: mv.code, reason: mv.reason_ru, reasonKy: mv.reason_ky, streak: n, charged: 0,
            ...(n >= 3 ? { warning: true, rules: MOD_RULES_RU, rulesKy: MOD_RULES_KY } : {}) }, origin);
        }
        if (streak) await D.commit([upd(`studio_users/${me.uid}`, { blockStreak: 0 }, { merge: true })]);
        const each = videoPrice(m, dur, student), total = each * parts;
        const group = newId('g'), title = String(b.title || '').slice(0, 80), ratio = b.ratio === '9:16' ? '9:16' : '16:9';
        const jobs = Array.from({ length: parts }, (_, i) => ({ id: newId('j'), data: { uid: me.uid, group, part: i + 1, parts, model: m, duration: dur, ratio,
          title, tpl: String(b.tpl || ''), ...(draft ? { fromDraft: draft.id } : {}), status: 'submitted', credits: each, free: me.admin, createdAt: new Date(),
          prompt: (parts > 1 ? `Part ${i + 1} of ${parts}${i ? ', continuing the same story and the same characters' : ''}. ` : '') + prompt } }));
        let left;
        try { left = await chargeAndCreate(D, me.uid, total, jobs, me.admin); }
        catch (e) { if (e.code === 'low_balance') return json(402, { error: 'low_balance', need: total, credits: e.credits }, origin); throw e; }
        // отправляем в BytePlus; ошибка отправки → сразу возврат
        for (const J of jobs) {
          try {
            const taskId = await arkCreate(env, arkBody({ model: m, prompt: J.data.prompt, duration: dur, ratio, images, audio: b.audio !== false, lastFrame: parts > 1, draftTask: draft ? draft.data.taskId : null }));
            const d = await D.get(jobPath(me.uid, J.id));
            await D.commit([upd(jobPath(me.uid, J.id), { taskId, status: 'queued' }, { merge: true, updateTime: d.updateTime })]);
            J.data.status = 'queued';
          } catch (e) {
            const d = await D.get(jobPath(me.uid, J.id));
            const r = await refundJob(env, D, me.uid, J.id, d, 'submit: ' + e.message, e.ark); J.data.status = r.status; J.data.errorText = r.errorText;
          }
        }
        return json(200, { group, jobs: jobs.map((J) => pubJob(J.data, J.id)), charged: me.admin ? 0 : total, credits: left }, origin);
      }

      if (req.method === 'GET' && (path === '/jobs' || path.startsWith('/jobs/'))) {
        const one = path.startsWith('/jobs/') ? path.slice(6) : null;
        const docs = one ? [await D.get(jobPath(me.uid, one))].filter(Boolean) : await D.list(`studio_users/${me.uid}/jobs`, '?pageSize=40&orderBy=createdAt%20desc');
        if (one && !docs.length) return json(404, { error: 'not_found' }, origin);
        const out = [];
        for (const d of docs) {
          let j = d.data;
          if (ACTIVE.includes(j.status) && env.ARK_API_KEY) { try { j = await advanceJob(env, D, me.uid, d.id, d); } catch (e) {} }
          const pj = pubJob(j, d.id); if (!me.admin) { delete pj.costUsd; delete pj.tokens; } out.push(pj);
        }
        const u = await D.get(`studio_users/${me.uid}`);
        return json(200, { jobs: one ? undefined : out, job: one ? out[0] : undefined, credits: Number(u?.data.credits || 0) }, origin);
      }

      if (req.method === 'POST' && path === '/tts') {
        if (!env.ELEVEN_API_KEY) return json(503, { error: 'eleven_not_configured' }, origin);
        const b = await req.json();
        const text = String(b.text || '').trim().slice(0, 2500); if (!text) return json(400, { error: 'empty_text' }, origin);
        const lang = ['ky', 'ru', 'en'].includes(b.lang) ? b.lang : undefined;
        const price = voicePrice(text.length, student);
        const id = newId('t');
        // списываем заранее по длине текста; при ошибке возвращаем
        const fakeJob = [{ id, data: { uid: me.uid, group: id, kind: 'tts', status: 'submitted', credits: price, free: me.admin, createdAt: new Date() } }];
        try { await chargeAndCreate(D, me.uid, price, fakeJob, me.admin); }
        catch (e) { if (e.code === 'low_balance') return json(402, { error: 'low_balance', need: price, credits: e.credits }, origin); throw e; }
        try {
          const vid = await ensureVoice(env, D, String(b.voice || ''), b.owner || null, b.name);
          const r = await tts(env, vid, text, lang);
          const key = `a/${me.uid}/${id}-${rand(6)}.mp3`;
          await env.MEDIA.put(key, r.audio, { httpMetadata: { contentType: 'audio/mpeg' } });
          const d = await D.get(jobPath(me.uid, id));
          await D.commit([upd(jobPath(me.uid, id), { status: 'succeeded', audioKey: key, chars: r.chars, costUsd: Math.round(r.chars * XI_USD_PER_CHAR * 10000) / 10000 }, { merge: true, updateTime: d.updateTime }), del(`studio_active/${id}`)]);
          return json(200, { url: '/m/' + key, chars: r.chars, charged: me.admin ? 0 : price, ...(me.admin ? { costUsd: r.chars * XI_USD_PER_CHAR } : {}) }, origin);
        } catch (e) {
          const d = await D.get(jobPath(me.uid, id)); await refundJob(env, D, me.uid, id, d, 'tts: ' + e.message);
          return json(502, { error: 'tts_failed', detail: e.message.slice(0, 200) }, origin);
        }
      }

      if (req.method === 'GET' && path === '/voices/curated') {
        let c = await D.get('studio_meta/voices');
        const fresh = c && Date.now() - Date.parse(c.data.at) < 7 * 864e5;
        if (!fresh && env.ELEVEN_API_KEY) { const list = await buildCurated(env); await D.commit([upd('studio_meta/voices', { list, at: new Date() })]); c = { data: { list } }; }
        return json(200, { voices: c?.data.list || [] }, origin);
      }
      if (req.method === 'GET' && path === '/voices/library') {
        if (!env.ELEVEN_API_KEY) return json(503, { error: 'eleven_not_configured' }, origin);
        const p = {}; const q = url.searchParams;
        if (q.get('q')) p.search = q.get('q').slice(0, 60);
        for (const k of ['gender', 'age']) if (q.get(k)) p[k] = q.get(k);
        if (['ky', 'ru', 'en'].includes(q.get('lang'))) p.language = q.get('lang');
        p.page = String(Math.max(0, Number(q.get('page')) || 0));
        const r = await libSearch(env, p);
        return json(200, { voices: (r.voices || []).map((v) => pubVoice(v, 'library')), more: !!r.has_more }, origin);
      }
      if (req.method === 'POST' && path === '/voices/favorite') {
        const b = await req.json(); const role = String(b.role || 'narrator').replace(/[^\wа-яё -]/gi, '').slice(0, 40) || 'narrator';
        const fav = b.voiceId ? { id: String(b.voiceId).slice(0, 40), name: String(b.name || '').slice(0, 60), owner: b.owner ? String(b.owner).slice(0, 80) : null } : null;
        const u = await D.get(`studio_users/${me.uid}`); const favVoices = { ...(u?.data.favVoices || {}) };
        if (fav) favVoices[role] = fav; else delete favVoices[role];
        await D.commit([upd(`studio_users/${me.uid}`, { favVoices }, { merge: true })]);
        return json(200, { favVoices }, origin);
      }
      if (req.method === 'POST' && path === '/voices/clone') {
        if (!env.ELEVEN_API_KEY) return json(503, { error: 'eleven_not_configured' }, origin);
        const f = await req.formData();
        if (f.get('consent') !== 'yes') return json(400, { error: 'consent_required' }, origin);
        const files = f.getAll('files').filter((x) => x && typeof x === 'object' && x.size > 0);
        const bytes = files.reduce((a, x) => a + x.size, 0);
        if (!files.length || bytes > 20e6) return json(400, { error: 'bad_files' }, origin);
        const u = await D.get(`studio_users/${me.uid}`);
        const fd = new FormData();
        fd.append('name', `studio-${me.uid.slice(0, 8)}`); fd.append('description', 'Own voice, consent given in ALIEV Studio'); fd.append('remove_background_noise', 'true');
        files.forEach((x, i) => fd.append('files', x, x.name || `sample${i}.webm`));
        if (u?.data.myVoice?.id) { try { await xi(env, `/v1/voices/${u.data.myVoice.id}`, { method: 'DELETE' }); } catch (e) {} } // один свой голос на человека
        const r = await xi(env, '/v1/voices/add', { method: 'POST', body: fd });
        if (!r.ok) return json(502, { error: 'clone_failed', detail: (await r.text()).slice(0, 200) }, origin);
        const voiceId = (await r.json()).voice_id;
        const myVoice = { id: voiceId, consentAt: new Date().toISOString(), email: me.email };
        await D.commit([upd(`studio_users/${me.uid}`, { myVoice }, { merge: true }),
          upd(`studio_consents/${me.uid}-${Date.now()}`, { uid: me.uid, email: me.email, kind: 'voice_clone_own', voiceId, at: new Date(), ua: String(req.headers.get('User-Agent') || '').slice(0, 200) })]);
        return json(200, { myVoice }, origin);
      }

      if (req.method === 'POST' && path === '/admin/byteplus-balance') {
        if (!me.admin) return json(403, { error: 'admin_only' }, origin);
        const b = await req.json(); const usd = Number(b.usd);
        if (!(usd >= 0 && usd < 100000)) return json(400, { error: 'bad_usd' }, origin);
        await D.commit([upd('studio_meta/byteplus', { balanceUsd: usd, setAt: new Date(), setBy: me.email, alerted: usd < 10 }, { merge: true })]);
        if (usd < 10) await notify(env, `баланс BytePlus $${usd} — меньше $10.`);
        return json(200, { ok: true }, origin);
      }
    } catch (e) {
      console.log('error', path, e.message);
      return json(500, { error: 'server', detail: e.message.slice(0, 200) }, origin);
    }
    return json(404, { error: 'not_found' }, origin);
  },
};
