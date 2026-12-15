// OIDC-токен GitHub (aud aliev-ktest) и вызов сервера aliev-studio /ktest/*
export const API = 'https://aliev-studio.aliev-ai-lab.workers.dev';
export async function oidc() {
  const u = process.env.ACTIONS_ID_TOKEN_REQUEST_URL, t = process.env.ACTIONS_ID_TOKEN_REQUEST_TOKEN;
  if (!u || !t) throw new Error('нет OIDC (нужно permissions: id-token: write)');
  const r = await fetch(u + '&audience=aliev-ktest', { headers: { Authorization: 'bearer ' + t } });
  if (!r.ok) throw new Error('OIDC ' + r.status); return (await r.json()).value;
}
export async function call(path, body) {
  const r = await fetch(API + path, { method: 'POST', headers: { Authorization: 'Bearer ' + await oidc(), 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}) });
  const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(`${path} → ${r.status} ${j.error || ''} ${j.msg || ''}`); return j;
}
