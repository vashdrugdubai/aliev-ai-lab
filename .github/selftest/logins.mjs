// Кто открывал кабинет в окне FROM–TO: список уходит автору в Telegram (логи Actions публичные — тут только число).
// Окно — из полей запуска или из logins-request.json {from, to, why}
import { call } from './oidc.mjs';
import { existsSync, readFileSync } from 'node:fs';
let q = { from: process.env.FROM, to: process.env.TO, why: process.env.WHY };
if (!q.from && existsSync('logins-request.json')) q = JSON.parse(readFileSync('logins-request.json', 'utf8'));
const j = await call('/ktest/logins', { from: q.from, to: q.to || new Date().toISOString(), why: q.why || '' });
console.log('Отправлено автору в Telegram, учеников в окне:', j.count);
