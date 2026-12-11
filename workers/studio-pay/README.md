# aliev-studio-pay — оплата кредитов студии

Cloudflare Worker. Ключей в коде и git нет: только секреты Worker.

## Как работает
- **MBank (сейчас для клиентов):** QR / реквизиты → «Я оплатил» → `POST /pay/manual` создаёт заявку `pending` в `studio_payments`. Админ проверяет перевод и жмёт «подтвердить» (`/pay/confirm`) → кредиты в `studio_users/{uid}.credits`, запись в `studio_users/{uid}/history`.
- **FreedomPay (Visa / Mastercard / Элкарт), тестовый режим:** `POST /pay/init` → `init_payment.php` с `pg_testing_mode=1` → клиент платит на странице FreedomPay → FreedomPay шлёт результат на `/pay/result` → подпись проверяется, сумма сверяется с заявкой, кредиты начисляются атомарно и один раз.
- **Возврат при ошибке:** если сумма не совпала или начислить кредиты не удалось, Worker отвечает FreedomPay `rejected` и платёж отменяется (деньги вернутся клиенту). Если отменить нельзя, отвечает 503, и FreedomPay повторяет уведомление позже. Админ может вернуть оплату вручную: `/pay/refund` → `revoke.php`, кредиты списываются обратно.
- В тестовом режиме картой может платить только админ. Клиенты видят только MBank, пока не будет боевых ключей и «ок» автора.
- Пакеты и цены задаются только на сервере (`PACKS` в worker.js), цене из браузера не доверяем.

## Тесты
```
node worker.test.mjs
```

## Деплой (выполняет автор, после «ок»)
```
cd workers/studio-pay
npx wrangler deploy
npx wrangler secret put FIREBASE_SA        # JSON сервисного аккаунта (как у aliev-admin)
npx wrangler secret put FP_MERCHANT_ID     # ID магазина FreedomPay (тестовый)
npx wrangler secret put FP_SECRET          # секретный ключ для приёма платежей (тестовый)
```
Потом адрес Worker вписать в `studio/index.html` вместо `__STUDIO_PAY_URL__`.
В кабинете FreedomPay указать Result URL: `https://aliev-studio-pay.<поддомен>.workers.dev/pay/result`.

## Правила Firestore (добавить вместе с запуском)
```
match /studio_users/{uid} { allow read: if request.auth.uid == uid; allow write: if false;
  match /history/{h} { allow read: if request.auth.uid == uid; allow write: if false; } }
match /studio_payments/{id} { allow read, write: if false; }   // только сервер
```
