# Правила Firestore (кабинет, админка)

`firestore.rules` — правила базы проекта `aliev-ai-lab`. Меняются только через этот файл.

При пуше в `main` с изменениями в `firestore/` GitHub Actions (`.github/workflows/firestore-rules.yml`):
1. гоняет все тесты `rules.test.mjs` в эмуляторе (если хоть один упал — дальше не идёт);
2. заливает правила в Firebase ключом из секрета `FIREBASE_RULES_SA` (сервисный аккаунт только с правами на правила).

Тесты локально: `cd firestore && npm install && SKIP_CERT=1 npm test`
(`SKIP_CERT=1` — пока раздел сертификатов не выложен.)
