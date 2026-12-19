// 20.12: список видео уроков (RU videoId и EN videoEn) из Firestore под тестовым учеником ktest и ссылки HLS из плеера Bunny.
// Только чтение: ничего не меняет ни в базе, ни в Bunny. Итог → lessons.json для check.py.
import { writeFileSync } from 'node:fs';
import { call } from '../selftest/oidc.mjs';
const SITE = 'https://alievai.com', KEY = 'AIzaSyCbKOt6zzRbrxgNTqBlFzD1eN4ZFv7rODs', PRJ = 'aliev-ai-lab';
const html = await (await fetch(SITE + '/kabinet?nocache=' + Date.now())).text();
const cv = (html.match(/const CONSENT_V = '([^']+)'/) || [])[1];
const { token } = await call('/ktest/start', { consentV: cv });
const si = await (await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:signInWithCustomToken?key=${KEY}`, { method: 'POST', headers: { 'Content-Type': 'application/json', Referer: SITE + '/' }, body: JSON.stringify({ token, returnSecureToken: true }) })).json();
if (!si.idToken) { console.log('✗ вход ktest', JSON.stringify(si).slice(0, 300)); process.exit(1); }
const val = (v) => v == null ? null : v.stringValue ?? (v.integerValue != null ? Number(v.integerValue) : v.doubleValue ?? v.booleanValue ?? null);
const out = [];
for (let m = 0; m <= 6; m++) {
  const r = await fetch(`https://firestore.googleapis.com/v1/projects/${PRJ}/databases/(default)/documents:runQuery`, { method: 'POST', headers: { Authorization: 'Bearer ' + si.idToken, 'Content-Type': 'application/json' },
    body: JSON.stringify({ structuredQuery: { from: [{ collectionId: 'lessons' }], where: { compositeFilter: { op: 'AND', filters: [
      { fieldFilter: { field: { fieldPath: 'module' }, op: 'EQUAL', value: { integerValue: String(m) } } },
      { fieldFilter: { field: { fieldPath: 'hidden' }, op: 'EQUAL', value: { booleanValue: false } } }] } } } }) });
  const j = await r.json(); if (!r.ok) { console.log('модуль', m, r.status, JSON.stringify(j).slice(0, 200)); continue; }
  for (const x of j) { if (!x.document) continue; const f = x.document.fields, g = (k) => val(f[k]);
    const base = { id: x.document.name.split('/').pop(), mod: m, num: g('num'), title: g('title'), lib: g('libraryId') };
    if (g('videoId')) out.push({ ...base, lang: 'ru', guid: g('videoId') });
    if (g('videoEn')) out.push({ ...base, lang: 'en', guid: g('videoEn') }); }
}
for (const v of out) {
  try {
    const e = await (await fetch(`https://iframe.mediadelivery.net/embed/${v.lib}/${v.guid}`, { headers: { Referer: SITE + '/kabinet', 'User-Agent': 'Mozilla/5.0' } })).text();
    v.m3u8 = (e.match(/https:\/\/[a-z0-9.-]+\/[0-9a-f-]{36}\/playlist\.m3u8[^"'\s<]*/i) || [])[0] || null;
    if (!v.m3u8) v.err = 'нет m3u8 в плеере: ' + e.replace(/\s+/g, ' ').slice(0, 160);
  } catch (err) { v.err = String(err.message); }
}
out.sort((a, b) => a.lang.localeCompare(b.lang) || a.mod - b.mod || (a.num || 0) - (b.num || 0));
for (const v of out) console.log(v.lang, `м${v.mod} у${v.num}`, v.title, v.guid, v.m3u8 ? 'HLS ✓' : '✗ ' + v.err);
writeFileSync('lessons.json', JSON.stringify(out, null, 1));
