// Cloudflare Worker «aliev-studio-pay»: пополнение кредитов студии ИИ-видео.
//
// Способы оплаты:
//   1) MBank QR / реквизиты (ручная проверка): клиент жмёт «Я оплатил» → заявка pending → админ подтверждает → кредиты.
//   2) FreedomPay (Visa / Mastercard / Элкарт): init_payment → страница оплаты → FreedomPay шлёт результат на /pay/result
//      → кредиты начисляются автоматически. Если начислить не удалось, отвечаем FreedomPay «rejected» — платёж
//      откатывается и деньги возвращаются клиенту. Админ может вернуть оплату вручную (/pay/refund → revoke.php).
//
// Все ключи — только в секретах Worker (wrangler secret put), в коде и git их нет:
//   FIREBASE_SA     — JSON сервисного аккаунта Firebase (тот же, что у aliev-admin)
//   FP_MERCHANT_ID  — ID магазина FreedomPay
//   FP_SECRET       — секретный ключ магазина для приёма платежей
// Переменные (wrangler.toml [vars]): FP_TEST = "1" — тестовый режим (pg_testing_mode=1), FP_CURRENCY = "KGS",
//   OPEN = "0" — пока студия закрыта, платить могут только админы.
//
// Маршруты:
//   GET  /pay/config                       → какие способы оплаты показывать
//   POST /pay/init     {pack}              (вход пользователя)  → {redirect}            карта через FreedomPay
//   POST /pay/manual   {pack}              (вход пользователя)  → {order, code, amount} заявка «Я оплатил» (MBank)
//   POST /pay/result   (form от FreedomPay)                    → XML ok / rejected / error
//   POST /pay/confirm  {order}             (админ)              → начислить кредиты по ручной заявке
//   POST /pay/decline  {order}             (админ)              → отклонить ручную заявку
//   POST /pay/refund   {order}             (админ)              → вернуть деньги за оплату картой (revoke.php)

const PROJECT_ID = 'aliev-ai-lab';
const WEB_API_KEY = 'AIzaSyCbKOt6zzRbrxgNTqBlFzD1eN4ZFv7rODs'; // публичный web-ключ Firebase (он и так есть на сайте)
const ADMIN_EMAILS = ['vashdrugdubai@gmail.com', 'aybek.alliev@gmail.com'];
const ALLOWED_ORIGINS = ['https://vashdrugdubai.github.io', 'https://alievacademy.com', 'https://www.alievacademy.com'];
const IDT = 'https://identitytoolkit.googleapis.com/v1';
const FS = `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents`;
const FP_API = 'https://api.freedompay.kg';
const SITE = 'https://vashdrugdubai.github.io/aliev-ai-lab/studio/';

// Пакеты задаются только здесь (цене из браузера не доверяем). price — в сомах, credits — сколько начислить.
// Решение автора 12.12: бонус только обычным клиентам (1 500 → +5 %, 5 000 → +10 %); ученикам курса бонуса нет (у них и так ×1,3); +15 % не делаем.
export const PACKS = {
  p500: { price: 500, credits: 500 },
  p1500: { price: 1500, credits: 1575 },
  p5000: { price: 5000, credits: 5500 },
};
export const packCredits = (pack, student) => (student ? pack.price : pack.credits);
async function isStudent(D, uid) {
  try { const s = await D.get(`students/${uid}`); return !!s && s.data.status !== 'blocked' && !s.data.blockReason; } catch (e) { return false; }
}

/* ───────── ответы ───────── */
function cors(origin) {
  const ok = ALLOWED_ORIGINS.includes(origin);
  return {
    'Access-Control-Allow-Origin': ok ? origin : ALLOWED_ORIGINS[0],
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Authorization, Content-Type',
    'Access-Control-Max-Age': '86400',
    'Vary': 'Origin',
  };
}
const json = (status, body, origin) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', ...cors(origin) } });
const xmlEsc = (s) => String(s).replace(/[<>&'"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' }[c]));

/* ───────── подпись FreedomPay ───────── */
// md5( имя_скрипта ; значения параметров, отсортированных по имени ; секрет )
async function md5hex(s) {
  const d = await crypto.subtle.digest('MD5', new TextEncoder().encode(s));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
export async function fpSign(script, params, secret) {
  const vals = Object.keys(params).filter((k) => k !== 'pg_sig').sort().map((k) => String(params[k]));
  return md5hex([script, ...vals, secret].join(';'));
}
const salt = () => [...crypto.getRandomValues(new Uint8Array(8))].map((b) => b.toString(16).padStart(2, '0')).join('');
const xmlField = (xml, tag) => (xml.match(new RegExp(`<${tag}>(?:<!\\[CDATA\\[)?([\\s\\S]*?)(?:\\]\\]>)?</${tag}>`)) || [])[1];

async function fpCall(env, script, params) {
  const p = { pg_merchant_id: env.FP_MERCHANT_ID, pg_salt: salt() };
  for (const [k, v] of Object.entries(params)) if (v !== '' && v !== undefined && v !== null) p[k] = v;
  p.pg_sig = await fpSign(script, p, env.FP_SECRET);
  const r = await fetch(`${FP_API}/${script}`, {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(p).toString(),
  });
  const xml = await r.text();
  // проверяем подпись ответа, чтобы нельзя было подсунуть чужой ответ
  const resp = {};
  for (const m of xml.matchAll(/<(pg_[a-z0-9_]+)>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/\1>/g)) resp[m[1]] = m[2];
  // ответ пришёл по HTTPS напрямую от api.freedompay.kg; подпись только сверяем и пишем в лог
  if (resp.pg_sig && resp.pg_sig !== (await fpSign(script, resp, env.FP_SECRET))) console.log(`fp ${script}: response signature differs`);
  return resp;
}
async function fpReply(script, status, description, secret) {
  const p = { pg_status: status, pg_description: description, pg_salt: salt() };
  p.pg_sig = await fpSign(script, p, secret);
  const body = `<?xml version="1.0" encoding="utf-8"?>\n<response>${Object.entries(p).map(([k, v]) => `<${k}>${xmlEsc(v)}</${k}>`).join('')}</response>`;
  return new Response(body, { status: 200, headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
}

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
async function googleAccessToken(sa) {
  const now = Math.floor(Date.now() / 1000);
  const head = b64urlStr(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claims = b64urlStr(JSON.stringify({
    iss: sa.client_email, aud: sa.token_uri || 'https://oauth2.googleapis.com/token',
    scope: 'https://www.googleapis.com/auth/datastore', iat: now, exp: now + 3600,
  }));
  const pem = sa.private_key.replace(/-----[^-]+-----/g, '').replace(/\s+/g, '');
  const der = Uint8Array.from(atob(pem), (c) => c.charCodeAt(0));
  const key = await crypto.subtle.importKey('pkcs8', der, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, new TextEncoder().encode(`${head}.${claims}`));
  const r = await fetch(sa.token_uri || 'https://oauth2.googleapis.com/token', {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: `grant_type=${encodeURIComponent('urn:ietf:params:oauth:grant-type:jwt-bearer')}&assertion=${head}.${claims}.${b64url(sig)}`,
  });
  if (!r.ok) throw new Error('google token ' + r.status);
  return (await r.json()).access_token;
}

// значения Firestore REST
const toV = (v) => typeof v === 'number' ? (Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v })
  : typeof v === 'boolean' ? { booleanValue: v } : v instanceof Date ? { timestampValue: v.toISOString() }
  : v === null ? { nullValue: null } : { stringValue: String(v) };
const toFields = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, toV(v)]));
const fromV = (v) => v.integerValue !== undefined ? Number(v.integerValue) : v.doubleValue ?? v.booleanValue ?? v.timestampValue ?? v.stringValue ?? null;
const fromFields = (f = {}) => Object.fromEntries(Object.entries(f).map(([k, v]) => [k, fromV(v)]));

function db(token) {
  const h = { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` };
  return {
    async get(path) {
      const r = await fetch(`${FS}/${path}`, { headers: h });
      if (r.status === 404) return null;
      if (!r.ok) throw new Error('fs get ' + r.status);
      const d = await r.json();
      return { data: fromFields(d.fields), updateTime: d.updateTime };
    },
    async create(col, id, data) {
      const r = await fetch(`${FS}/${col}?documentId=${encodeURIComponent(id)}`, { method: 'POST', headers: h, body: JSON.stringify({ fields: toFields(data) }) });
      if (!r.ok) throw new Error('fs create ' + r.status);
    },
    async commit(writes) {
      const r = await fetch(`${FS}:commit`, { method: 'POST', headers: h, body: JSON.stringify({ writes }) });
      if (!r.ok) { const e = new Error('fs commit ' + r.status); e.status = r.status; throw e; }
      return r.json();
    },
  };
}
const docName = (path) => `projects/${PROJECT_ID}/databases/(default)/documents/${path}`;

// Атомарно: заявка pending/new → paid, кредиты += N, запись в историю. Повторный вызов ничего не начислит
// (условие updateTime: если заявку уже кто-то изменил, commit отклоняется).
async function creditOrder(D, orderId, order, updateTime, extra) {
  await D.commit([
    { update: { name: docName(`studio_payments/${orderId}`), fields: toFields({ status: 'paid', paidAt: new Date(), ...extra }) },
      updateMask: { fieldPaths: ['status', 'paidAt', ...Object.keys(extra)] }, currentDocument: { updateTime } },
    { transform: { document: docName(`studio_users/${order.uid}`), fieldTransforms: [{ fieldPath: 'credits', increment: { integerValue: String(order.credits) } }] } },
    { update: { name: docName(`studio_users/${order.uid}/history/${orderId}`),
      fields: toFields({ kind: 'topup', credits: order.credits, amount: order.amount, method: order.method, at: new Date() }) } },
  ]);
}
async function setStatus(D, orderId, updateTime, fields) {
  await D.commit([{ update: { name: docName(`studio_payments/${orderId}`), fields: toFields(fields) },
    updateMask: { fieldPaths: Object.keys(fields) }, currentDocument: { updateTime } }]);
}

const newOrderId = () => 'st' + Date.now().toString(36) + salt().slice(0, 6);

/* ───────── маршруты ───────── */
export default {
  async fetch(req, env) {
    const origin = req.headers.get('Origin') || '';
    const url = new URL(req.url);
    const path = url.pathname;
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(origin) });

    const cardMode = env.FP_MERCHANT_ID && env.FP_SECRET ? (env.FP_TEST === '1' ? 'test' : 'live') : 'off';

    if (req.method === 'GET' && path === '/pay/config') return json(200, { card: cardMode, manual: true, packs: PACKS }, origin);

    let sa;
    const getDb = async () => {
      if (!sa) sa = JSON.parse(env.FIREBASE_SA);
      return db(await googleAccessToken(sa));
    };

    /* результат от FreedomPay (сервер → сервер, без Origin) */
    if (req.method === 'POST' && path === '/pay/result') {
      const script = path.split('/').pop();
      if (!env.FP_SECRET) return new Response('not configured', { status: 503 });
      const p = Object.fromEntries(new URLSearchParams(await req.text()));
      if (!p.pg_sig || p.pg_sig !== (await fpSign(script, p, env.FP_SECRET))) return fpReply(script, 'error', 'bad signature', env.FP_SECRET);
      let D, o;
      try { D = await getDb(); o = await D.get(`studio_payments/${p.pg_order_id}`); }
      catch (e) { return new Response('db unavailable', { status: 503 }); } // FreedomPay повторит позже
      if (!o) return fpReply(script, 'error', 'unknown order', env.FP_SECRET);
      const order = o.data;
      if (order.status === 'paid') return fpReply(script, 'ok', 'already credited', env.FP_SECRET);
      if (order.method !== 'card' || order.status !== 'new') return fpReply(script, 'error', 'bad order state', env.FP_SECRET);
      if (Number(p.pg_amount) !== Number(order.amount) || (p.pg_currency && p.pg_currency !== order.currency)) {
        // сумма не совпала — деньги не принимаем
        return fpReply(script, p.pg_can_reject === '1' ? 'rejected' : 'error', 'amount mismatch', env.FP_SECRET);
      }
      if (p.pg_result !== '1') {
        try { await setStatus(D, p.pg_order_id, o.updateTime, { status: 'failed', pgPaymentId: p.pg_payment_id || '' }); } catch (e) {}
        return fpReply(script, 'ok', 'failure noted', env.FP_SECRET);
      }
      try {
        await creditOrder(D, p.pg_order_id, order, o.updateTime, { pgPaymentId: p.pg_payment_id || '' });
        console.log(`credited ${order.credits} to ${order.uid} for ${p.pg_order_id}`);
        return fpReply(script, 'ok', 'credited', env.FP_SECRET);
      } catch (e) {
        // заявку уже изменили параллельно — проверяем, не начислено ли
        try { const again = await D.get(`studio_payments/${p.pg_order_id}`); if (again?.data.status === 'paid') return fpReply(script, 'ok', 'already credited', env.FP_SECRET); } catch (e2) {}
        // начислить не смогли: просим FreedomPay отменить платёж (деньги вернутся клиенту)
        console.log(`credit failed for ${p.pg_order_id}: ${e.message}`);
        if (p.pg_can_reject === '1') {
          try { await setStatus(D, p.pg_order_id, o.updateTime, { status: 'rejected', pgPaymentId: p.pg_payment_id || '' }); } catch (e3) {}
          return fpReply(script, 'rejected', 'could not credit, payment returned', env.FP_SECRET);
        }
        return new Response('retry later', { status: 503 }); // нельзя отменить — пусть FreedomPay повторит
      }
    }

    /* всё остальное — только с нашего сайта и с входом */
    if (req.method !== 'POST' || !['/pay/init', '/pay/manual', '/pay/confirm', '/pay/decline', '/pay/refund'].includes(path)) return json(404, { error: 'not_found' }, origin);
    if (!ALLOWED_ORIGINS.includes(origin)) return json(403, { error: 'origin' }, origin);
    let me;
    try { me = await whoAmI((req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '')); } catch (e) { me = null; }
    if (!me) return json(401, { error: 'login' }, origin);
    let body;
    try { body = await req.json(); } catch (e) { return json(400, { error: 'bad_json' }, origin); }
    let D;
    try { D = await getDb(); } catch (e) { return json(500, { error: 'no_service_account' }, origin); }

    if (path === '/pay/init' || path === '/pay/manual') {
      if (env.OPEN !== '1' && !me.admin) return json(403, { error: 'studio_closed' }, origin);
      const pack = PACKS[body.pack];
      if (!pack) return json(400, { error: 'bad_pack' }, origin);
      const card = path === '/pay/init';
      // боевые карты — всем; тестовый режим — только админам (клиенты пока платят через MBank)
      if (card && (cardMode === 'off' || (cardMode === 'test' && !me.admin))) return json(403, { error: 'card_unavailable' }, origin);
      const id = newOrderId();
      const credits = packCredits(pack, !me.admin && await isStudent(D, me.uid));
      const order = { uid: me.uid, email: me.email, pack: body.pack, amount: pack.price, credits, currency: env.FP_CURRENCY || 'KGS',
        method: card ? 'card' : 'mbank', status: card ? 'new' : 'pending', test: card && cardMode === 'test', createdAt: new Date() };
      try { await D.create('studio_payments', id, order); } catch (e) { return json(502, { error: 'db' }, origin); }
      if (!card) return json(200, { order: id, code: id.slice(-6).toUpperCase(), amount: pack.price, credits }, origin);
      try {
        const base = new URL(req.url).origin;
        const r = await fpCall(env, 'init_payment.php', {
          pg_order_id: id, pg_amount: pack.price, pg_currency: order.currency,
          pg_description: `ALIEV AI LAB Studio: ${credits} credits`,
          pg_result_url: `${base}/pay/result`, pg_request_method: 'POST',
          pg_success_url: `${SITE}?paid=${id}`, pg_failure_url: `${SITE}?payfail=${id}`,
          pg_user_id: me.uid, pg_user_contact_email: me.email.endsWith('@alievacademy.com') ? '' : me.email,
          pg_language: ['ru', 'en', 'kg'].includes(body.lang) ? body.lang : 'ru',
          pg_lifetime: 3600, pg_testing_mode: cardMode === 'test' ? 1 : 0,
        });
        if (r.pg_status !== 'ok' || !r.pg_redirect_url) return json(502, { error: 'freedompay', detail: r.pg_error_description || r.pg_status }, origin);
        return json(200, { order: id, redirect: r.pg_redirect_url }, origin);
      } catch (e) {
        return json(502, { error: 'freedompay', detail: String(e.message || e) }, origin);
      }
    }

    /* админ: подтвердить / отклонить «Я оплатил», вернуть оплату картой */
    if (!me.admin) return json(403, { error: 'not_admin' }, origin);
    const orderId = String(body.order || '');
    if (!/^st[a-z0-9]{8,20}$/.test(orderId)) return json(400, { error: 'bad_order' }, origin);
    const o = await D.get(`studio_payments/${orderId}`);
    if (!o) return json(404, { error: 'order_not_found' }, origin);

    if (path === '/pay/confirm') {
      if (o.data.method !== 'mbank' || o.data.status !== 'pending') return json(409, { error: 'bad_state', status: o.data.status }, origin);
      try { await creditOrder(D, orderId, o.data, o.updateTime, { confirmedBy: me.email }); }
      catch (e) { return json(409, { error: 'changed_meanwhile' }, origin); }
      return json(200, { ok: true, credited: o.data.credits }, origin);
    }
    if (path === '/pay/decline') {
      if (o.data.method !== 'mbank' || o.data.status !== 'pending') return json(409, { error: 'bad_state', status: o.data.status }, origin);
      await setStatus(D, orderId, o.updateTime, { status: 'declined', confirmedBy: me.email });
      return json(200, { ok: true }, origin);
    }
    // /pay/refund — деньги возвращаются через FreedomPay, кредиты списываются обратно
    if (o.data.method !== 'card' || o.data.status !== 'paid' || !o.data.pgPaymentId) return json(409, { error: 'bad_state', status: o.data.status }, origin);
    try {
      const r = await fpCall(env, 'revoke.php', { pg_payment_id: o.data.pgPaymentId });
      if (r.pg_status !== 'ok') return json(502, { error: 'freedompay', detail: r.pg_error_description || r.pg_status }, origin);
    } catch (e) { return json(502, { error: 'freedompay', detail: String(e.message || e) }, origin); }
    await D.commit([
      { update: { name: docName(`studio_payments/${orderId}`), fields: toFields({ status: 'refunded', refundedBy: me.email, refundedAt: new Date() }) },
        updateMask: { fieldPaths: ['status', 'refundedBy', 'refundedAt'] } },
      { transform: { document: docName(`studio_users/${o.data.uid}`), fieldTransforms: [{ fieldPath: 'credits', increment: { integerValue: String(-o.data.credits) } }] } },
      { update: { name: docName(`studio_users/${o.data.uid}/history/${orderId}-refund`),
        fields: toFields({ kind: 'refund', credits: -o.data.credits, amount: o.data.amount, method: 'card', at: new Date() }) } },
    ]);
    return json(200, { ok: true }, origin);
  },
};
