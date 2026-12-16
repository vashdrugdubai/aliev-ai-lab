// 16.12: проверка загрузки EN-видео в Bunny (как кнопка «⬆ Загрузить EN-видео» в /dubai), по запросу — файл bunny-check.json в main.
// Сервер создаёт тестовое видео и даёт подпись → здесь грузим маленький кусок по TUS → сервер проверяет и удаляет видео.
import { call } from './oidc.mjs';
const s = await call('/ktest/bunny-sign', {});
if (!s.ok || !s.videoId) { console.log('✗ сервер не дал подпись:', s.error || s.status); process.exit(1); }
console.log('✓ сервер создал видео и подписал загрузку (библиотека', s.libraryId + ')');
const H = { 'Tus-Resumable': '1.0.0', AuthorizationSignature: s.signature, AuthorizationExpire: String(s.expire), VideoId: s.videoId, LibraryId: String(s.libraryId) };
let fail = 0;
try {
  const pre = await fetch(s.endpoint, { method: 'OPTIONS', headers: { Origin: 'https://alievai.com', 'Access-Control-Request-Method': 'POST', 'Access-Control-Request-Headers': 'authorizationsignature,authorizationexpire,videoid,libraryid,tus-resumable,upload-length,upload-metadata' } });
  const aco = pre.headers.get('access-control-allow-origin');
  console.log((aco === '*' || aco === 'https://alievai.com' ? '✓' : '✗') + ' CORS для alievai.com:', pre.status, aco); if (!(aco === '*' || aco === 'https://alievai.com')) fail++;
  const body = new Uint8Array(64 * 1024).fill(7);
  const cr = await fetch(s.endpoint, { method: 'POST', headers: { ...H, 'Upload-Length': String(body.length), 'Upload-Metadata': 'filetype ' + Buffer.from('video/mp4').toString('base64') + ',title ' + Buffer.from('АВТОПРОВЕРКА загрузки — удаляется сама').toString('base64') } });
  const loc = cr.headers.get('location'); console.log((cr.status === 201 && loc ? '✓' : '✗') + ' TUS: загрузка создана', cr.status); if (cr.status !== 201 || !loc) throw new Error('create ' + cr.status);
  const pt = await fetch(new URL(loc, s.endpoint).href, { method: 'PATCH', headers: { ...H, 'Upload-Offset': '0', 'Content-Type': 'application/offset+octet-stream' }, body });
  const off = pt.headers.get('upload-offset'); console.log((pt.status === 204 && off === String(body.length) ? '✓' : '✗') + ' TUS: файл передан', pt.status, off); if (pt.status !== 204) fail++;
} catch (e) { fail++; console.log('✗', e.message); }
const d = await call('/ktest/bunny-done', { videoId: s.videoId });
console.log((d.deleted ? '✓' : '✗') + ' тестовое видео удалено из Bunny', JSON.stringify(d)); if (!d.deleted) fail++;
console.log(fail ? `\nУПАЛО: ${fail}` : '\nЗагрузка EN-видео работает');
process.exit(fail ? 1 : 0);
