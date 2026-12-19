// Тесты правил Firestore для кабинета и админки ALIEV AI LAB.
// Запуск: npx firebase emulators:exec --only firestore --project demo-aliev "node rules.test.mjs"
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { readFileSync } from 'node:fs';
import { doc, getDoc, setDoc, updateDoc, deleteDoc, collection, getDocs, query, where, serverTimestamp, deleteField, arrayUnion, Timestamp, writeBatch } from 'firebase/firestore';

const RULES = process.env.RULES || new URL('./firestore.rules', import.meta.url).pathname;
const env = await initializeTestEnvironment({
  projectId: 'demo-aliev',
  firestore: { rules: readFileSync(RULES, 'utf8'), host: '127.0.0.1', port: 8080 },
});

let pass = 0, fail = 0;
async function t(name, fn) {
  try { await fn(); pass++; console.log('  ✓', name); }
  catch (e) { fail++; console.log('  ✗', name, '\n     ', e.message.split('\n')[0]); }
}

const ADMIN = { email: 'aybek.alliev@gmail.com', email_verified: true };
const admin = () => env.authenticatedContext('admin1', ADMIN).firestore();
const admin2 = () => env.authenticatedContext('admin2', { email: 'aybek.alliev@gmail.com', email_verified: true }).firestore();
const unverifiedAdmin = () => env.authenticatedContext('admin3', { email: 'aybek.alliev@gmail.com', email_verified: false }).firestore();
const exAdmin = () => env.authenticatedContext('exadm', { email: 'vashdrugdubai@gmail.com', email_verified: true }).firestore();   // 15.12: больше не админ (решение автора)
const fakeAdmin = () => env.authenticatedContext('evil', { email: 'aybek.alliev@gmail.com.evil.com', email_verified: true }).firestore();
const stu = (uid) => env.authenticatedContext(uid, { email: uid + '@mail.com', email_verified: false }).firestore();
const anon = () => env.unauthenticatedContext().firestore();

async function seed() {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    const S = (id, d) => setDoc(doc(db, 'students', id), d);
    const C = Timestamp.fromMillis(Date.now() - 864e5); // согласие уже дано
    await S('s1', { name: 'Ученик 1', email: 's1@alievacademy.com', plan: 'basic', status: 'active', unlockedModules: 1, consentAt: C, consentV: 'r1' });
    await S('s2', { name: 'Ученик 2', email: 's2@alievacademy.com', plan: 'mentor', status: 'active', unlockedModules: 2, deviceId: 'dev-A', consentAt: C, consentV: 'r1' });
    await S('sb', { name: 'Блок', email: 'sb@alievacademy.com', plan: 'basic', status: 'blocked', blockReason: 'Неоплата', unlockedModules: 7, consentAt: C, consentV: 'r1' });
    await S('sd', { name: 'Удалён', email: 'sd@alievacademy.com', plan: 'basic', status: 'deleted', unlockedModules: 7, consentAt: C, consentV: 'r1' });
    await S('sm1', { name: 'Смена 1', email: 'sm1@alievacademy.com', plan: 'basic', status: 'active', unlockedModules: 1, deviceId: 'dev-old', consentAt: C, consentV: 'r1' });
    await S('sm2', { name: 'Смена 2', email: 'sm2@alievacademy.com', plan: 'basic', status: 'active', unlockedModules: 1, deviceId: 'dev-old', deviceSelfChangedAt: Timestamp.fromMillis(Date.now() - 10 * 864e5), consentAt: C, consentV: 'r1' });
    await S('sm3', { name: 'Смена 3', email: 'sm3@alievacademy.com', plan: 'basic', status: 'active', unlockedModules: 1, deviceId: 'dev-old', deviceSelfChangedAt: Timestamp.fromMillis(Date.now() - 31 * 864e5), consentAt: C, consentV: 'r1' });
    await S('s0', { name: 'Ждёт оплату', email: 's0@alievacademy.com', plan: 'basic', status: 'active', unlockedModules: 0, consentAt: C, consentV: 'r1' });
    await S('fr', { name: 'Бесплатный', email: 'fr@gmail.com', plan: 'free', status: 'active', unlockedModules: 0, consentAt: C, consentV: 'r1' });
    await S('frn', { name: 'Бесплатный без подписи', email: 'frn@gmail.com', plan: 'free', status: 'active', unlockedModules: 0 });
    await S('sn', { name: 'Без согласия', email: 'sn@alievacademy.com', plan: 'basic', status: 'active', unlockedModules: 1 });
    await setDoc(doc(db, 'credentials', 's1'), { password: 'Secret123' });
    const L = (id, d) => setDoc(doc(db, 'lessons', id), d);
    await L('m1-l1', { module: 1, num: 1, title: 'Урок 1', videoId: 'v1', hidden: false });
    await L('m1-l2', { module: 1, num: 2, title: 'Урок 2', videoId: 'v2', hidden: false });
    await L('m1-l3f', { module: 1, num: 3, title: 'Бесплатный, но скрыт', videoId: 'v3', hidden: true, free: true });
    await L('m1-l9', { module: 1, num: 3, title: 'Черновик', videoId: 'v9', hidden: true });
    await L('m1-old', { module: 1, num: 4, title: 'Без поля hidden', videoId: 'v0' });
    await L('m2-l1', { module: 2, num: 1, title: 'Модуль 2', videoId: 'v21', hidden: false });
    await setDoc(doc(db, 'plans', 'basic'), { price: 4999, name: { ru: 'Базовый' } });
    await setDoc(doc(db, 'activity', 'a1'), { msg: 'x' });
    await setDoc(doc(db, 'private', 'club'), { url: 'https://t.me/+club' });
    await setDoc(doc(db, 'modules', '1'), { name: 'm' });
  });
}

console.log('\nАдмины');
await seed();
await t('админ читает всех учеников', () => assertSucceeds(getDocs(collection(admin(), 'students'))));
await t('второй админ тоже читает', () => assertSucceeds(getDocs(collection(admin2(), 'students'))));
await t('vashdrugdubai@gmail.com больше не админ: не читает учеников', () => assertFails(getDocs(collection(exAdmin(), 'students'))));
await t('vashdrugdubai@gmail.com больше не админ: не меняет цены', () => assertFails(setDoc(doc(exAdmin(), 'plans', 'basic'), { price: 1 })));
await t('админ добавляет ученика', () => assertSucceeds(setDoc(doc(admin(), 'students', 'new1'), { name: 'Н', email: 'n@m.com', plan: 'basic', status: 'active', unlockedModules: 1, createdAt: serverTimestamp() })));
await t('админ редактирует имя/тариф/модули/статус', () => assertSucceeds(updateDoc(doc(admin(), 'students', 's1'), { name: 'Новое', plan: 'group', unlockedModules: 3, status: 'blocked' })));
await t('админ удаляет (status deleted)', () => assertSucceeds(updateDoc(doc(admin(), 'students', 's2'), { status: 'deleted', deletedAt: serverTimestamp() })));
await t('админ восстанавливает', () => assertSucceeds(updateDoc(doc(admin(), 'students', 'sd'), { status: 'active', deletedAt: deleteField() })));
await t('админ сбрасывает устройство', () => assertSucceeds(updateDoc(doc(admin(), 'students', 's2'), { deviceId: deleteField(), sessionId: deleteField() })));
await t('админ удаляет документ полностью', () => assertSucceeds(deleteDoc(doc(admin(), 'students', 'new1'))));
await t('админ читает все уроки, и скрытые', () => assertSucceeds(getDocs(collection(admin(), 'lessons'))));
await t('админ добавляет урок', () => assertSucceeds(setDoc(doc(admin(), 'lessons', 'm1-l5'), { module: 1, num: 5, title: 'Новый', hidden: true, cheatsheet: 'промпт', files: [{ name: 'f', url: 'https://x' }] })));
await t('админ скрывает урок', () => assertSucceeds(updateDoc(doc(admin(), 'lessons', 'm1-l2'), { hidden: true })));
await t('админ меняет порядок (num)', () => assertSucceeds(updateDoc(doc(admin(), 'lessons', 'm1-l1'), { num: 2 })));
await t('админ проставляет hidden:false старым урокам', () => assertSucceeds(updateDoc(doc(admin(), 'lessons', 'm1-old'), { hidden: false })));
await t('админ меняет цену тарифа', () => assertSucceeds(setDoc(doc(admin(), 'plans', 'basic'), { price: 5999, name: { ru: 'Базовый' } })));
await t('админ читает журнал', () => assertSucceeds(getDocs(collection(admin(), 'activity'))));
await t('админ пишет в журнал', () => assertSucceeds(setDoc(doc(admin(), 'activity', 'a2'), { msg: 'y' })));
await t('админ без подтверждённой почты: нет доступа к ученикам', () => assertFails(getDocs(collection(unverifiedAdmin(), 'students'))));
await t('админ без подтверждённой почты: не меняет цены', () => assertFails(setDoc(doc(unverifiedAdmin(), 'plans', 'basic'), { price: 1 })));
await t('чужой адрес, похожий на админский: нет доступа', () => assertFails(getDocs(collection(fakeAdmin(), 'students'))));

await t('админ блокирует с причиной', () => assertSucceeds(updateDoc(doc(admin(), 'students', 's1'), { status: 'blocked', blockReason: 'Передача доступа третьим лицам', blockedAt: serverTimestamp() })));
await t('админ разблокирует', () => assertSucceeds(updateDoc(doc(admin(), 'students', 'sb'), { status: 'active', blockReason: deleteField(), blockedAt: deleteField() })));
await t('админ видит пароли учеников', () => assertSucceeds(getDocs(collection(admin(), 'credentials'))));
await t('админ записывает пароль ученика', () => assertSucceeds(setDoc(doc(admin(), 'credentials', 's2'), { password: 'NewPass99', updatedAt: serverTimestamp() })));
await t('админ без подтверждённой почты не видит пароли', () => assertFails(getDoc(doc(unverifiedAdmin(), 'credentials', 's1'))));

console.log('\nУченик: свой профиль');
await seed();
await t('читает свой профиль', () => assertSucceeds(getDoc(doc(stu('s1'), 'students', 's1'))));
await t('не читает чужой профиль', () => assertFails(getDoc(doc(stu('s1'), 'students', 's2'))));
await t('не читает список учеников', () => assertFails(getDocs(collection(stu('s1'), 'students'))));
await t('не создаёт себе профиль', () => assertFails(setDoc(doc(stu('x9'), 'students', 'x9'), { name: 'я', plan: 'group', unlockedModules: 7, status: 'active' })));
await t('не открывает себе модули', () => assertFails(updateDoc(doc(stu('s1'), 'students', 's1'), { unlockedModules: 7 })));
await t('не меняет себе тариф', () => assertFails(updateDoc(doc(stu('s1'), 'students', 's1'), { plan: 'group' })));
await t('не снимает себе блок', () => assertFails(updateDoc(doc(stu('sb'), 'students', 'sb'), { status: 'active' })));
await t('удалённый не восстанавливает себя', () => assertFails(updateDoc(doc(stu('sd'), 'students', 'sd'), { status: 'active' })));
await t('не меняет имя/email', () => assertFails(updateDoc(doc(stu('s1'), 'students', 's1'), { email: 'other@mail.com' })));
await t('не удаляет свой профиль', () => assertFails(deleteDoc(doc(stu('s1'), 'students', 's1'))));
await t('пишет время входа = серверное время', () => assertSucceeds(updateDoc(doc(stu('s1'), 'students', 's1'), { sessionId: 'sess-1', lastLoginAt: serverTimestamp() })));
await t('не подделывает время входа', () => assertFails(updateDoc(doc(stu('s1'), 'students', 's1'), { lastLoginAt: Timestamp.fromMillis(Date.now() + 864e5) })));
await t('отмечает урок просмотренным', () => assertSucceeds(updateDoc(doc(stu('s1'), 'students', 's1'), { viewedLessons: arrayUnion('m1-l1') })));
await t('не пишет в просмотренные не список', () => assertFails(updateDoc(doc(stu('s1'), 'students', 's1'), { viewedLessons: 'm1-l1' })));
await t('не раздувает список просмотренных (>200)', () => assertFails(updateDoc(doc(stu('s1'), 'students', 's1'), { viewedLessons: Array.from({ length: 201 }, (_, i) => 'x' + i) })));
await t('сохраняет прогресс (lastModule/lastLesson)', () => assertSucceeds(updateDoc(doc(stu('s1'), 'students', 's1'), { lastModule: 1, lastLesson: 2 })));
await t('привязывает первое устройство', () => assertSucceeds(updateDoc(doc(stu('s1'), 'students', 's1'), { deviceId: 'dev-1' })));
await t('привязывает устройство с описанием и временем', () => assertSucceeds(updateDoc(doc(stu('s0'), 'students', 's0'), { deviceId: 'dev-0', deviceInfo: 'iPhone · Safari', deviceBoundAt: serverTimestamp() })));
await t('не меняет описание устройства потом', () => assertFails(updateDoc(doc(stu('s2'), 'students', 's2'), { deviceInfo: 'Другое' })));
await t('не подделывает время привязки', () => assertFails(updateDoc(doc(stu('sn'), 'students', 'sn'), { deviceId: 'dev-n', deviceInfo: 'Mac · Chrome', deviceBoundAt: Timestamp.fromMillis(1000) })));
await t('не пишет слишком длинное описание устройства', () => assertFails(updateDoc(doc(stu('sn'), 'students', 'sn'), { deviceId: 'dev-n', deviceInfo: 'x'.repeat(101), deviceBoundAt: serverTimestamp() })));
await t('ставит согласие (серверное время)', () => assertSucceeds(updateDoc(doc(stu('sn'), 'students', 'sn'), { consentAt: serverTimestamp() })));
await t('не меняет уже данное согласие', () => assertFails(updateDoc(doc(stu('s1'), 'students', 's1'), { consentAt: serverTimestamp() })));
await t('не подделывает дату согласия', () => assertFails(updateDoc(doc(stu('s2'), 'students', 's2'), { consentAt: Timestamp.fromMillis(1000) })));

console.log('\nПравила с подписью (consents)');
await seed();
const SIG = 'data:image/png;base64,iVBORw0KGgo=';
const okConsent = (v = 'r2') => ({ name: 'Ученик Первый Тестович', sig: SIG, v, text: 'Правила', at: serverTimestamp(), device: 'iPhone · Safari' });
await env.withSecurityRulesDisabled(async (ctx) => { await updateDoc(doc(ctx.firestore(), 'students', 's2'), { consentV: deleteField() }); });
await t('без подписанных правил (consentV) уроки не открываются', () => assertFails(getDocs(query(collection(stu('s2'), 'lessons'), where('module', '==', 1), where('hidden', '==', false)))));
await t('ученик сохраняет подпись в consents', () => assertSucceeds(setDoc(doc(stu('s2'), 'consents', 's2'), okConsent())));
await t('и отмечает в профиле ФИО и версию', () => assertSucceeds(updateDoc(doc(stu('s2'), 'students', 's2'), { consentV: 'r2', consentName: 'Ученик Первый Тестович', consentSignedAt: serverTimestamp() })));
await t('после подписи уроки открываются', () => assertSucceeds(getDocs(query(collection(stu('s2'), 'lessons'), where('module', '==', 1), where('hidden', '==', false)))));
await t('ту же версию второй раз не переписать', () => assertFails(setDoc(doc(stu('s2'), 'consents', 's2'), okConsent())));
await t('ФИО и версию той же версии не переписать', () => assertFails(updateDoc(doc(stu('s2'), 'students', 's2'), { consentV: 'r2', consentName: 'Другое Имя', consentSignedAt: serverTimestamp() })));
await t('новая версия правил — можно подписать заново', () => assertSucceeds(setDoc(doc(stu('s2'), 'consents', 's2'), okConsent('r3'))));
await t('чужую подпись не написать', () => assertFails(setDoc(doc(stu('s1'), 'consents', 's2'), okConsent('r9'))));
await t('чужую подпись не прочитать', () => assertFails(getDoc(doc(stu('s1'), 'consents', 's2'))));
await t('свою подпись ученик тоже не читает (только админ)', () => assertFails(getDoc(doc(stu('s2'), 'consents', 's2'))));
await t('архив подписей: ученик не читает и не пишет', () => assertFails(getDoc(doc(stu('s2'), 'consents_hist', 's2_r2'))));
await t('архив подписей: ученик не пишет', () => assertFails(setDoc(doc(stu('s2'), 'consents_hist', 's2_r2'), okConsent())));
await t('архив подписей: админ читает', () => assertSucceeds(getDoc(doc(admin(), 'consents_hist', 's2_r2'))));
await t('админ читает подпись', () => assertSucceeds(getDoc(doc(admin(), 'consents', 's2'))));
await t('не PNG вместо подписи — нельзя', () => assertFails(setDoc(doc(stu('s1'), 'consents', 's1'), { ...okConsent(), sig: 'javascript:alert(1)' })));
await t('без ФИО — нельзя', () => assertFails(setDoc(doc(stu('s1'), 'consents', 's1'), { ...okConsent(), name: '' })));
await t('подделка времени — нельзя', () => assertFails(setDoc(doc(stu('s1'), 'consents', 's1'), { ...okConsent(), at: Timestamp.fromMillis(1000) })));
await t('лишнее поле (ip) ученик не пишет', () => assertFails(setDoc(doc(stu('s1'), 'consents', 's1'), { ...okConsent(), ip: '1.2.3.4' })));
await t('заблокированный не подписывает', () => assertFails(setDoc(doc(stu('sb'), 'consents', 'sb'), okConsent())));
await t('гость не читает подписи', () => assertFails(getDoc(doc(anon(), 'consents', 's2'))));
await t('не снимает себе причину блокировки', () => assertFails(updateDoc(doc(stu('sb'), 'students', 'sb'), { blockReason: deleteField() })));
await t('заблокированный видит свою причину', () => assertSucceeds(getDoc(doc(stu('sb'), 'students', 'sb'))));
await t('заблокированный видит статус и причину в своём профиле', async () => { const d = await assertSucceeds(getDoc(doc(stu('sb'), 'students', 'sb'))); if (d.data().status !== 'blocked' || d.data().blockReason !== 'Неоплата') throw new Error('нет причины'); });
await t('заблокированный не читает чужие профили', () => assertFails(getDoc(doc(stu('sb'), 'students', 's1'))));
await t('заблокированный не читает модули', () => assertFails(getDocs(collection(stu('sb'), 'modules'))));
await t('заблокированный не читает свой пароль', () => assertFails(getDoc(doc(stu('sb'), 'credentials', 'sb'))));
await t('заблокированный не ставит себе согласие/прогресс заново в обход', () => assertFails(updateDoc(doc(stu('sb'), 'students', 'sb'), { status: 'active', blockReason: deleteField() })));
await t('ученик не видит свой пароль в credentials', () => assertFails(getDoc(doc(stu('s1'), 'credentials', 's1'))));
await t('ученик не видит пароли других', () => assertFails(getDocs(collection(stu('s1'), 'credentials'))));
await t('ученик не пишет пароль', () => assertFails(setDoc(doc(stu('s1'), 'credentials', 's1'), { password: 'x' })));
await t('гость не видит пароли', () => assertFails(getDoc(doc(anon(), 'credentials', 's1'))));
await t('не меняет привязанное устройство', () => assertFails(updateDoc(doc(stu('s2'), 'students', 's2'), { deviceId: 'dev-B' })));
await t('не стирает привязанное устройство', () => assertFails(updateDoc(doc(stu('s2'), 'students', 's2'), { deviceId: deleteField() })));
const NEWDEV = { deviceId: 'dev-new', deviceInfo: 'iPhone · Safari', deviceBoundAt: serverTimestamp(), deviceSelfChangedAt: serverTimestamp() };
await t('сам меняет устройство в первый раз', () => assertSucceeds(updateDoc(doc(stu('sm1'), 'students', 'sm1'), NEWDEV)));
await t('не меняет устройство второй раз за 30 дней', () => assertFails(updateDoc(doc(stu('sm2'), 'students', 'sm2'), NEWDEV)));
await t('меняет устройство, если прошло больше 30 дней', () => assertSucceeds(updateDoc(doc(stu('sm3'), 'students', 'sm3'), NEWDEV)));
await t('не меняет устройство без отметки времени смены', () => assertFails(updateDoc(doc(stu('s2'), 'students', 's2'), { deviceId: 'dev-new', deviceInfo: 'x', deviceBoundAt: serverTimestamp() })));
await t('не подделывает время смены устройства', () => assertFails(updateDoc(doc(stu('s2'), 'students', 's2'), { ...NEWDEV, deviceSelfChangedAt: Timestamp.fromMillis(1000) })));
await t('не сбрасывает отметку смены без смены устройства', () => assertFails(updateDoc(doc(stu('sm2'), 'students', 'sm2'), { deviceSelfChangedAt: deleteField() })));
await t('не пишет слишком длинный deviceId', () => assertFails(updateDoc(doc(stu('s0'), 'students', 's0'), { deviceId: 'x'.repeat(65) })));
await t('не пишет sessionId не строкой', () => assertFails(updateDoc(doc(stu('s1'), 'students', 's1'), { sessionId: 123 })));
await t('не меняет себе статус вместе с прогрессом', () => assertFails(updateDoc(doc(stu('s1'), 'students', 's1'), { lastLesson: 1, status: 'deleted' })));


console.log('\nБесплатный урок 1 (15.12)');
await seed();
await env.withSecurityRulesDisabled(async (ctx) => { await updateDoc(doc(ctx.firestore(), 'lessons', 'm1-l1'), { free: true }); });
const qf = (db) => getDocs(query(collection(db, 'lessons'), where('free', '==', true), where('hidden', '==', false)));
await t('бесплатный ученик видит урок с флагом free (запрос)', () => assertSucceeds(qf(stu('fr'))));
await t('бесплатный ученик открывает урок free по id', () => assertSucceeds(getDoc(doc(stu('fr'), 'lessons', 'm1-l1'))));
await t('бесплатный ученик не открывает урок 2', () => assertFails(getDoc(doc(stu('fr'), 'lessons', 'm1-l2'))));
await t('бесплатный ученик не получает модуль 1 целиком', () => assertFails(getDocs(query(collection(stu('fr'), 'lessons'), where('module', '==', 1), where('hidden', '==', false)))));
await t('бесплатный ученик не открывает скрытый урок даже с free', () => assertFails(getDoc(doc(stu('fr'), 'lessons', 'm1-l3f'))));
await t('бесплатный без подписи правил не видит урок 1', () => assertFails(qf(stu('frn'))));
await t('гость не видит бесплатный урок', () => assertFails(qf(anon())));
await t('аккаунт без профиля не видит бесплатный урок', () => assertFails(qf(stu('nobody'))));
await t('заблокированный не видит бесплатный урок', () => assertFails(qf(stu('sb'))));
await t('платный ученик тоже видит бесплатный урок', () => assertSucceeds(qf(stu('s1'))));
await t('бесплатный ученик не поднимает себе тариф', () => assertFails(updateDoc(doc(stu('fr'), 'students', 'fr'), { plan: 'basic' })));
await t('бесплатный ученик не открывает себе модули', () => assertFails(updateDoc(doc(stu('fr'), 'students', 'fr'), { unlockedModules: 1 })));
await t('бесплатный ученик отмечает просмотр урока 1', () => assertSucceeds(updateDoc(doc(stu('fr'), 'students', 'fr'), { viewedLessons: ['m1-l1'] })));
await t('бесплатный ученик не читает ссылку на клуб', () => assertFails(getDoc(doc(stu('fr'), 'private', 'club'))));
await t('бесплатный ученик не может создать себе профиль', () => assertFails(setDoc(doc(stu('nobody'), 'students', 'nobody'), { plan: 'free', status: 'active', unlockedModules: 0 })));
console.log('\nУченик: уроки');
await seed();
const q1 = (db, m) => getDocs(query(collection(db, 'lessons'), where('module', '==', m), where('hidden', '==', false)));
await t('видит открытые уроки модуля 1 (запрос с hidden==false)', () => assertSucceeds(q1(stu('s1'), 1)));
await t('открывает видимый урок по id', () => assertSucceeds(getDoc(doc(stu('s1'), 'lessons', 'm1-l1'))));
await t('не открывает скрытый урок по id', () => assertFails(getDoc(doc(stu('s1'), 'lessons', 'm1-l9'))));
await t('не открывает урок без поля hidden', () => assertFails(getDoc(doc(stu('s1'), 'lessons', 'm1-old'))));
await t('не получает модуль без фильтра hidden', () => assertFails(getDocs(query(collection(stu('s1'), 'lessons'), where('module', '==', 1)))));
await t('не видит закрытый модуль 2', () => assertFails(q1(stu('s1'), 2)));
await t('ученик с 2 модулями видит модуль 2', () => assertSucceeds(q1(stu('s2'), 2)));
await t('без согласия не видит уроков', () => assertFails(q1(stu('sn'), 1)));
await t('без согласия не открывает урок по id', () => assertFails(getDoc(doc(stu('sn'), 'lessons', 'm1-l1'))));
await t('без модулей (ждёт оплату) не видит уроков', () => assertFails(q1(stu('s0'), 1)));
await t('заблокированный не видит уроков', () => assertFails(q1(stu('sb'), 1)));
await t('удалённый не видит уроков', () => assertFails(q1(stu('sd'), 1)));
await t('удалённый не открывает урок по id', () => assertFails(getDoc(doc(stu('sd'), 'lessons', 'm1-l1'))));
await t('аккаунт без профиля не видит уроков', () => assertFails(q1(stu('nobody'), 1)));
await t('ученик не меняет урок', () => assertFails(updateDoc(doc(stu('s1'), 'lessons', 'm1-l1'), { hidden: true })));
await t('ученик не добавляет урок', () => assertFails(setDoc(doc(stu('s1'), 'lessons', 'x'), { module: 1, hidden: false })));
await t('гость не видит уроков', () => assertFails(q1(anon(), 1)));

console.log('\nТарифы, журнал, модули');
await seed();
await t('гость (сайт) читает тарифы', () => assertSucceeds(getDocs(collection(anon(), 'plans'))));
await t('ученик читает тарифы', () => assertSucceeds(getDoc(doc(stu('s1'), 'plans', 'basic'))));
await t('гость не меняет цены', () => assertFails(setDoc(doc(anon(), 'plans', 'basic'), { price: 1 })));
await t('ученик не меняет цены', () => assertFails(updateDoc(doc(stu('s1'), 'plans', 'basic'), { price: 1 })));
await t('ученик не создаёт тариф', () => assertFails(setDoc(doc(stu('s1'), 'plans', 'free'), { price: 0 })));
await t('ученик не удаляет тариф', () => assertFails(deleteDoc(doc(stu('s1'), 'plans', 'basic'))));

console.log('\nКлуб (private/club)');
await t('ученик (Базовый) читает ссылку на клуб', () => assertSucceeds(getDoc(doc(stu('s1'), 'private', 'club'))));
await t('ученик (Мини-группа) читает ссылку на клуб', () => assertSucceeds(getDoc(doc(stu('s2'), 'private', 'club'))));
await t('гость (открытый сайт) НЕ читает ссылку на клуб', () => assertFails(getDoc(doc(anon(), 'private', 'club'))));
await t('вошедший без профиля ученика НЕ читает', () => assertFails(getDoc(doc(stu('nobody'), 'private', 'club'))));
await t('заблокированный НЕ читает', () => assertFails(getDoc(doc(stu('sb'), 'private', 'club'))));
await t('удалённый НЕ читает', () => assertFails(getDoc(doc(stu('sd'), 'private', 'club'))));
await t('неоплаченный (0 модулей) НЕ читает', () => assertFails(getDoc(doc(stu('s0'), 'private', 'club'))));
await t('DDF Staff (все модули, не купил) НЕ читает', async () => { await env.withSecurityRulesDisabled(async (ctx) => { await setDoc(doc(ctx.firestore(), 'students', 'ddf1'), { plan: 'ddf', status: 'active', unlockedModules: 4 }); }); return assertFails(getDoc(doc(stu('ddf1'), 'private', 'club'))); });
await t('ученик не меняет ссылку', () => assertFails(setDoc(doc(stu('s1'), 'private', 'club'), { url: 'https://t.me/+evil' })));
await t('админ читает ссылку', () => assertSucceeds(getDoc(doc(admin(), 'private', 'club'))));
await t('админ меняет ссылку', () => assertSucceeds(setDoc(doc(admin(), 'private', 'club'), { url: 'https://t.me/+new' })));
await t('админ без подтверждённой почты не меняет', () => assertFails(setDoc(doc(unverifiedAdmin(), 'private', 'club'), { url: 'x' })));
await t('ученик не читает журнал', () => assertFails(getDocs(collection(stu('s1'), 'activity'))));
await t('ученик не пишет в журнал', () => assertFails(setDoc(doc(stu('s1'), 'activity', 'z'), { msg: 'z' })));
await t('гость не читает журнал', () => assertFails(getDocs(collection(anon(), 'activity'))));
await t('ученик не читает модули', () => assertFails(getDocs(collection(stu('s1'), 'modules'))));
await t('гость не читает учеников', () => assertFails(getDocs(collection(anon(), 'students'))));
await t('гость не создаёт ученика', () => assertFails(setDoc(doc(anon(), 'students', 'g'), { name: 'g' })));
await t('прочие коллекции закрыты', () => assertFails(getDocs(collection(stu('s1'), 'secrets'))));



console.log('\nДомашние задания (homework)');
await seed();
{
  await env.withSecurityRulesDisabled(async (ctx) => { await updateDoc(doc(ctx.firestore(), 'lessons', 'm1-l1'), { hwReview: true }); });
  const HW = (uid, lessonId, over = {}) => ({ uid, lessonId, lessonTitle: 'Урок 1', module: 1, num: 1, status: 'submitted', link: 'https://drive.google.com/x', comment: 'Готово', submittedAt: serverTimestamp(), name: 'Ученик', login: uid, plan: 'mentor', ...over });
  await t('«Мини-группа» сдаёт ДЗ на разбор', () => assertSucceeds(setDoc(doc(stu('s2'), 'homework', 's2_m1-l1'), HW('s2', 'm1-l1'))));
  await t('ученик читает своё ДЗ', () => assertSucceeds(getDoc(doc(stu('s2'), 'homework', 's2_m1-l1'))));
  await t('ученик получает список своих ДЗ (where uid)', () => assertSucceeds(getDocs(query(collection(stu('s2'), 'homework'), where('uid', '==', 's2')))));
  await t('чужое ДЗ не прочитать', () => assertFails(getDoc(doc(stu('s1'), 'homework', 's2_m1-l1'))));
  await t('все ДЗ без фильтра ученик не читает', () => assertFails(getDocs(collection(stu('s2'), 'homework'))));
  await t('ДЗ за другого ученика не сдать', () => assertFails(setDoc(doc(stu('s1'), 'homework', 's2_m1-l2'), HW('s2', 'm1-l2', { plan: 'basic', status: 'done' }))));
  await t('id документа = uid_урок', () => assertFails(setDoc(doc(stu('s2'), 'homework', 'xxx'), HW('s2', 'm1-l2'))));
  await t('«Базовый» отмечает выполненным', () => assertSucceeds(setDoc(doc(stu('s1'), 'homework', 's1_m1-l1'), HW('s1', 'm1-l1', { plan: 'basic', status: 'done', link: '', comment: '' }))));
  await t('«Базовый» не отправляет на разбор', () => assertFails(setDoc(doc(stu('s1'), 'homework', 's1_m1-l1'), HW('s1', 'm1-l1', { plan: 'basic', status: 'submitted' }))));
  await t('тариф в ДЗ не подделать', () => assertFails(setDoc(doc(stu('s1'), 'homework', 's1_m1-l2'), HW('s1', 'm1-l2', { plan: 'mentor', status: 'submitted' }))));
  await t('ученик не ставит себе «Проверено»', () => assertFails(setDoc(doc(stu('s2'), 'homework', 's2_m1-l1'), HW('s2', 'm1-l1', { status: 'checked' }))));
  await t('ссылка только http(s)', () => assertFails(setDoc(doc(stu('s2'), 'homework', 's2_m1-l1'), HW('s2', 'm1-l1', { link: 'javascript:alert(1)' }))));
  await t('пустое ДЗ на разбор не сдать', () => assertFails(setDoc(doc(stu('s2'), 'homework', 's2_m1-l1'), HW('s2', 'm1-l1', { link: '', comment: '' }))));
  await t('лишнее поле (reply) ученик не пишет', () => assertFails(setDoc(doc(stu('s2'), 'homework', 's2_m1-l1'), HW('s2', 'm1-l1', { reply: 'Отлично' }))));
  await t('заблокированный не сдаёт', () => assertFails(setDoc(doc(stu('sb'), 'homework', 'sb_m1-l1'), HW('sb', 'm1-l1', { plan: 'basic', status: 'done' }))));
  await t('админ видит все ДЗ', () => assertSucceeds(getDocs(collection(admin(), 'homework'))));
  await t('админ: «Проверено» + ответ', () => assertSucceeds(updateDoc(doc(admin(), 'homework', 's2_m1-l1'), { status: 'checked', reply: 'Хорошо, добавьте музыку', checkedAt: serverTimestamp() })));
  await t('ученик не меняет ответ админа', () => assertFails(updateDoc(doc(stu('s2'), 'homework', 's2_m1-l1'), { reply: 'Супер!' })));
  await t('ученик сдаёт заново после проверки', () => assertSucceeds(updateDoc(doc(stu('s2'), 'homework', 's2_m1-l1'), { status: 'submitted', link: 'https://youtu.be/new', comment: 'Исправил', submittedAt: serverTimestamp() })));
  await t('ученик не удаляет ДЗ', () => assertFails(deleteDoc(doc(stu('s2'), 'homework', 's2_m1-l1'))));
  await t('гость не читает ДЗ', () => assertFails(getDoc(doc(anon(), 'homework', 's2_m1-l1'))));
  await t('урок без разбора: «Мини-группа» только отмечает выполненным', () => assertSucceeds(setDoc(doc(stu('s2'), 'homework', 's2_m1-l2'), HW('s2', 'm1-l2', { status: 'done', link: '', comment: '' }))));
  await t('урок без разбора: на разбор не отправить', () => assertFails(updateDoc(doc(stu('s2'), 'homework', 's2_m1-l2'), { status: 'submitted', link: 'https://x.com/a', comment: '', submittedAt: serverTimestamp() })));
  await t('ученик пишет «начатые уроки»', () => assertSucceeds(updateDoc(doc(stu('s1'), 'students', 's1'), { startedLessons: arrayUnion('m1-l1') })));
}

if (!process.env.SKIP_CERT) { // сертификаты ещё не выложены — в их правилах этого раздела нет
console.log('\nФинальная работа и сертификаты');
await seed();
const L14 = Array.from({ length: 14 }, (_, i) => 'l' + i);
await env.withSecurityRulesDisabled(async (ctx) => {
  const db = ctx.firestore(); const C = Timestamp.fromMillis(Date.now() - 864e5);
  const S = (id, d) => setDoc(doc(db, 'students', id), { email: id + '@alievacademy.com', status: 'active', unlockedModules: 3, consentAt: C, consentV: 'r1', ...d });
  await S('cb', { plan: 'basic', viewedLessons: L14, certName: 'Бакыт Сыдыков', certLang: 'ru' });
  await S('cm', { plan: 'mentor', viewedLessons: L14, certName: 'Айгерим Т.', certLang: 'ky' });
  await S('c5', { plan: 'basic', viewedLessons: ['l1', 'l2', 'l3', 'l4', 'l5'] });
  await S('cn', { plan: 'basic', viewedLessons: L14 });
  await S('cx', { plan: 'basic', viewedLessons: L14, certName: 'Уже есть', certLang: 'en', certNo: 'AAL-26-OLD111' });
  await setDoc(doc(db, 'certificates', 'AAL-26-OLD111'), { uid: 'cx', name: 'Уже есть', lang: 'en', plan: 'basic', verified: false, status: 'valid', issuedAt: C, link: '' });
  await setDoc(doc(db, 'works', 'cx'), { link: 'https://youtu.be/old', allowPublicLink: false, status: 'auto', submittedAt: C });
});
const W = (link = 'https://youtu.be/abc123', pub = true, status = 'auto') => ({ link, allowPublicLink: pub, status, submittedAt: serverTimestamp() });
async function issueBasic(uid, no, over = {}, work = {}) {
  const db = stu(uid); const b = writeBatch(db);
  const w = { ...W(), ...work };
  b.set(doc(db, 'works', uid), w);
  b.set(doc(db, 'certificates', no), { uid, name: 'Бакыт Сыдыков', lang: 'ru', plan: 'basic', verified: false, status: 'valid', issuedAt: serverTimestamp(), link: w.allowPublicLink ? w.link : '', ...over });
  b.update(doc(db, 'students', uid), { certNo: no });
  return b.commit();
}
await t('ученик один раз вводит имя и язык для сертификата', () => assertSucceeds(updateDoc(doc(stu('cn'), 'students', 'cn'), { certName: 'Нурлан Кадыров', certLang: 'ky' })));
await t('второй раз имя не меняет', () => assertFails(updateDoc(doc(stu('cb'), 'students', 'cb'), { certName: 'Другое Имя' })));
await t('язык только ru/ky/en', () => assertFails(updateDoc(doc(stu('c5'), 'students', 'c5'), { certName: 'Тест Тестов', certLang: 'de' })));
await t('слишком короткое имя — нельзя', () => assertFails(updateDoc(doc(stu('c5'), 'students', 'c5'), { certName: 'А', certLang: 'ru' })));
await t('админ исправляет имя', () => assertSucceeds(updateDoc(doc(admin(), 'students', 'cb'), { certName: 'Бакыт Сыдыков', certLang: 'ru' })));
await t('до 14 уроков работу не сдать', () => assertFails(setDoc(doc(stu('c5'), 'works', 'c5'), W())));
await t('ссылка только https', () => assertFails(setDoc(doc(stu('cm'), 'works', 'cm'), W('javascript:alert(1)', true, 'pending'))));
await t('«С наставником» сдаёт работу (ждёт проверки)', () => assertSucceeds(setDoc(doc(stu('cm'), 'works', 'cm'), W('https://youtu.be/m1', false, 'pending'))));
await t('«С наставником» не ставит себе «принято»', () => assertFails(updateDoc(doc(stu('cm'), 'works', 'cm'), { status: 'accepted' })));
await t('«С наставником» не выдаёт себе сертификат', () => assertFails(setDoc(doc(stu('cm'), 'certificates', 'AAL-26-MENT01'), { uid: 'cm', name: 'Айгерим Т.', lang: 'ky', plan: 'mentor', verified: true, status: 'valid', issuedAt: serverTimestamp(), link: '' })));
await t('«С наставником» не притворяется «Базовым» (status auto)', () => assertFails(updateDoc(doc(stu('cm'), 'works', 'cm'), { status: 'auto', link: 'https://youtu.be/m2', allowPublicLink: false, submittedAt: serverTimestamp() })));
await t('ученик пересдаёт ссылку, пока работа на проверке', () => assertSucceeds(updateDoc(doc(stu('cm'), 'works', 'cm'), { link: 'https://youtu.be/m2', allowPublicLink: true, status: 'pending', submittedAt: serverTimestamp() })));
await t('админ возвращает на доработку с комментарием', () => assertSucceeds(updateDoc(doc(admin(), 'works', 'cm'), { status: 'revision', comment: 'Добавьте звук', reviewedAt: serverTimestamp() })));
await t('ученик не стирает комментарий наставника', () => assertFails(updateDoc(doc(stu('cm'), 'works', 'cm'), { comment: '', link: 'https://youtu.be/m3', status: 'pending', submittedAt: serverTimestamp() })));
await t('после доработки ученик сдаёт снова', () => assertSucceeds(updateDoc(doc(stu('cm'), 'works', 'cm'), { link: 'https://youtu.be/m3', allowPublicLink: true, status: 'pending', submittedAt: serverTimestamp() })));
await t('админ принимает и выдаёт сертификат «проверено наставником»', async () => {
  const db = admin(); const b = writeBatch(db);
  b.set(doc(db, 'certificates', 'AAL-26-MENT02'), { uid: 'cm', name: 'Айгерим Т.', lang: 'ky', plan: 'mentor', verified: true, status: 'valid', issuedAt: serverTimestamp(), link: 'https://youtu.be/m3' });
  b.update(doc(db, 'works', 'cm'), { status: 'accepted', reviewedAt: serverTimestamp() });
  b.update(doc(db, 'students', 'cm'), { certNo: 'AAL-26-MENT02' });
  return assertSucceeds(b.commit());
});
await t('принятую работу ученик больше не меняет', () => assertFails(updateDoc(doc(stu('cm'), 'works', 'cm'), { link: 'https://youtu.be/x', allowPublicLink: true, status: 'pending', submittedAt: serverTimestamp() })));
await t('«Базовый»: работа + сертификат сразу (одной записью)', () => assertSucceeds(issueBasic('cb', 'AAL-26-BAS001')));
await t('«Базовый»: второй сертификат не выдать', () => assertFails(issueBasic('cx', 'AAL-26-BAS002', { name: 'Уже есть', lang: 'en' })));
await seed();
await env.withSecurityRulesDisabled(async (ctx) => { const db = ctx.firestore(); const C = Timestamp.fromMillis(Date.now() - 864e5);
  for (const id of ['b1', 'b2', 'b3', 'b4', 'b5', 'b6']) await setDoc(doc(db, 'students', id), { email: id + '@a.com', status: 'active', unlockedModules: 3, consentAt: C, plan: 'basic', viewedLessons: L14, certName: 'Бакыт Сыдыков', certLang: 'ru' });
  await updateDoc(doc(db, 'students', 'b6'), { status: 'blocked' }); });
await t('«Базовый»: подменить имя в сертификате нельзя', () => assertFails(issueBasic('b1', 'AAL-26-BAS003', { name: 'Илон Маск' })));
await t('«Базовый»: «проверено наставником» себе не поставить', () => assertFails(issueBasic('b2', 'AAL-26-BAS004', { verified: true })));
await t('«Базовый»: скрытую ссылку на страницу проверки не вывести', () => assertFails(issueBasic('b3', 'AAL-26-BAS005', { link: 'https://youtu.be/abc123' }, { allowPublicLink: false })));
await t('«Базовый»: сертификат на чужой uid нельзя', () => assertFails(issueBasic('b4', 'AAL-26-BAS006', { uid: 'b5' })));
await t('«Базовый»: номер только формата AAL-26-XXXXXX', () => assertFails(issueBasic('b5', 'HACK-1')));
await t('заблокированный сертификат не получает', () => assertFails(issueBasic('b6', 'AAL-26-BAS007')));
await t('«Базовый» без ссылки в разрешении — ссылка не публикуется', () => assertSucceeds(issueBasic('b1', 'AAL-26-BAS008', { link: '' }, { allowPublicLink: false })));
await t('страница проверки читает сертификат по номеру (гость)', () => assertSucceeds(getDoc(doc(anon(), 'certificates', 'AAL-26-BAS008'))));
await t('гость не получает список сертификатов', () => assertFails(getDocs(collection(anon(), 'certificates'))));
await t('ученик не отзывает/не меняет сертификат', () => assertFails(updateDoc(doc(stu('b1'), 'certificates', 'AAL-26-BAS008'), { status: 'valid', name: 'Другое' })));
await t('админ отзывает сертификат', () => assertSucceeds(updateDoc(doc(admin(), 'certificates', 'AAL-26-BAS008'), { status: 'revoked', revokedAt: serverTimestamp() })));
await t('админ видит все работы и сертификаты', async () => { await assertSucceeds(getDocs(collection(admin(), 'works'))); await assertSucceeds(getDocs(collection(admin(), 'certificates'))); });
await t('ученик не видит чужую работу', () => assertFails(getDoc(doc(stu('b2'), 'works', 'b1'))));
await t('ученик не ставит себе certNo без сертификата', () => assertFails(updateDoc(doc(stu('b2'), 'students', 'b2'), { certNo: 'AAL-26-NONE00' })));

} // SKIP_CERT

console.log('\nОтзывы (15.12)');
await seed();
await env.withSecurityRulesDisabled(async (ctx) => {
  const db = ctx.firestore(), C = Timestamp.fromMillis(Date.now() - 864e5);
  await setDoc(doc(db, 'students', 'r3'), { name: 'Три урока', email: 'r3@alievai.com', plan: 'basic', status: 'active', unlockedModules: 1, consentAt: C, consentV: 'r1', viewedLessons: ['a', 'b', 'c'] });
  await setDoc(doc(db, 'students', 'r2'), { name: 'Два урока', email: 'r2@alievai.com', plan: 'basic', status: 'active', unlockedModules: 1, consentAt: C, consentV: 'r1', viewedLessons: ['a', 'b'] });
  await setDoc(doc(db, 'students', 'rb'), { name: 'Блок', email: 'rb@alievai.com', plan: 'basic', status: 'blocked', unlockedModules: 1, consentAt: C, consentV: 'r1', viewedLessons: ['a', 'b', 'c'] });
  await setDoc(doc(db, 'reviews_public', 'old'), { name: 'Айгуль', text: 'Отличный курс, сделала мультик', rating: 5 });
});
const RV = (o = {}) => ({ name: 'Айгуль', text: 'Курс понравился, за неделю сделала мультик.', rating: 5, showOk: true, status: 'pending', updatedAt: serverTimestamp(), ...o });
await t('ученик после 3 уроков отправляет отзыв на проверку', () => assertSucceeds(setDoc(doc(stu('r3'), 'reviews', 'r3'), RV())));
await t('ученик читает свой отзыв', () => assertSucceeds(getDoc(doc(stu('r3'), 'reviews', 'r3'))));
await t('чужой ученик не читает отзыв', () => assertFails(getDoc(doc(stu('r2'), 'reviews', 'r3'))));
await t('аноним не читает отзывы на проверке', () => assertFails(getDocs(collection(anon(), 'reviews'))));
await t('ученик не публикует сам (approved)', () => assertFails(setDoc(doc(stu('r3'), 'reviews', 'r3'), RV({ status: 'approved' }))));
await t('без галочки согласия — нельзя', () => assertFails(setDoc(doc(stu('r3'), 'reviews', 'r3'), RV({ showOk: false }))));
await t('слишком короткий текст — нельзя', () => assertFails(setDoc(doc(stu('r3'), 'reviews', 'r3'), RV({ text: 'норм' }))));
await t('оценка 6 — нельзя', () => assertFails(setDoc(doc(stu('r3'), 'reviews', 'r3'), RV({ rating: 6 }))));
await t('лишнее поле — нельзя', () => assertFails(setDoc(doc(stu('r3'), 'reviews', 'r3'), RV({ login: 'x' }))));
await t('после 2 уроков — нельзя', () => assertFails(setDoc(doc(stu('r2'), 'reviews', 'r2'), RV())));
await t('за другого ученика — нельзя', () => assertFails(setDoc(doc(stu('r2'), 'reviews', 'r3'), RV())));
await t('заблокированный — нельзя', () => assertFails(setDoc(doc(stu('rb'), 'reviews', 'rb'), RV())));
await t('без подписи правил — нельзя', () => assertFails(setDoc(doc(stu('sn'), 'reviews', 'sn'), RV())));
await t('админ видит все отзывы', () => assertSucceeds(getDocs(collection(admin(), 'reviews'))));
await t('админ публикует: статус + копия без логина', async () => {
  const A = admin(), b = writeBatch(A); b.set(doc(A, 'reviews_public', 'r3'), { name: 'Айгуль', text: 'Курс понравился', rating: 5, approvedAt: serverTimestamp() });
  b.update(doc(A, 'reviews', 'r3'), { status: 'approved', checkedAt: serverTimestamp() }); await assertSucceeds(b.commit()); });
await t('админ не меняет текст ученика', () => assertFails(updateDoc(doc(admin(), 'reviews', 'r3'), { text: 'Лучший курс в мире!!!' })));
await t('ученик правит опубликованный — снова на проверку', () => assertSucceeds(setDoc(doc(stu('r3'), 'reviews', 'r3'), RV({ text: 'Курс понравился, уже сделала второй ролик.' }))));
await t('аноним читает опубликованные (главная)', () => assertSucceeds(getDocs(collection(anon(), 'reviews_public'))));
await t('ученик не пишет в опубликованные', () => assertFails(setDoc(doc(stu('r3'), 'reviews_public', 'r3'), { name: 'x', text: 'y', rating: 5 })));
await t('аноним не пишет в опубликованные', () => assertFails(setDoc(doc(anon(), 'reviews_public', 'z'), { name: 'x', text: 'y', rating: 5 })));

await env.cleanup();
console.log(`\nИтого: ${pass} прошло, ${fail} упало из ${pass + fail}`);
process.exit(fail ? 1 : 0);
