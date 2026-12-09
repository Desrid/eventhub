# EventHub

События, люди и честные места: Next.js 16 + Symfony 8.1 / PHP 8.5 + PostgreSQL + настоящий Битрикс.

Рабочая локальная версия включает каталог, RU/EN, личный кабинет, групповую запись, тестовую оплату, отмену/возврат, письма и кабинет организатора. Состояние передачи в эксплуатацию: **частично готово**; точные ограничения — [STATUS](docs/STATUS.md), доказательства — [VERIFICATION](docs/VERIFICATION.md).

## Запуск

Нужен Docker Engine с Linux-контейнерами и Compose v2.

```powershell
powershell -ExecutionPolicy Bypass -File scripts/up.ps1
```

Linux/macOS: `sh scripts/up.sh`.

Сайт: http://localhost:3000 · Битрикс: http://localhost:8088/bitrix/admin/ · Mailpit: http://localhost:8025.

Первичная установка Битрикса автоматизирована через его штатный установщик. Контейнерный чистый запуск пока не подтверждён: локальная проверка выполнялась на Windows с отдельными переносимыми PHP, PostgreSQL, MariaDB и Mailpit. Не считать наличие Dockerfile доказательством работоспособности образа.

Демо-пользователи: `participant@eventhub.test`, `organizer@eventhub.test`, `admin@eventhub.test`; пароль — `DEMO_PASSWORD` (локально `EventHub-local-2026`). В Битриксе логин `admin`. Подробности и реальные границы готовности: [RUNBOOK](docs/RUNBOOK.md).

## Почему места не перепродаются

Регистрация, отмена, истечение резерва, применение оплаты и изменение вместимости сериализуются на строке события в PostgreSQL. Одновременно действует уникальный индекс на мероприятие + нормализованный email активного участника. Группа создаётся в одной транзакции. Ни HTTP шлюза, ни SMTP не выполняются под этой блокировкой.

Оплата, возврат и письма сохраняются в outbox вместе с бизнес-состоянием. У денежных операций постоянные ключи и сохранённые параметры. Истёкшее место не возвращается первоначальному плательщику после перепродажи: поздние деньги направляются на возврат.

## Проверки

Фронтенд переведён на стек Webpractik nextjs-starter: [состав, команды и результаты миграции](docs/FRONTEND-STACK.md).
Для локальной разработки фронтенда нужны Node.js 24.15+ и npm 11.

```text
apps/web: npm ci; npm test; npm run build
php apps/api/tests/integration.php
node scripts/browser-checks.mjs
node scripts/browser-live-checks.mjs
node scripts/load.mjs
```

Для API-теста нужны PostgreSQL и отдельный исходный gateway на порту 18081. Для браузерных проверок — запущенный сайт и `npx playwright install chromium` в `apps/web`; для полного пути также нужны Битрикс, API, worker, gateway и Mailpit. Точные переменные и безопасная изоляция описаны в [RUNBOOK](docs/RUNBOOK.md).

## Навигация по проекту

| Путь | Назначение |
| --- | --- |
| `apps/web` | SSR-каталог, интерфейс, сессия сайта, токены, собственные SVG-обложки |
| `apps/api/src` | Контент, авторизация, транзакционные записи, оплаты и worker |
| `apps/api/migrations` | Версионированная схема PostgreSQL |
| `bitrix` | Штатная установка CMS, инфоблоки/seed, экспорт и очередь изменений |
| `contracts/openapi.yaml` | API v1 и формат контента |
| `docs/checks` | Фактические результаты проверок |
| `doubles`, `toxiproxy` | Исходные двойники задания, без изменений |

[Решения](docs/DECISIONS.md) · [План](docs/PLAN.md) · [Прогресс](docs/PROGRESS.md) · [Сценарий защиты](docs/DEMO.md) · [Исходное ТЗ](ТЗ%20для%20кандидата.md).

Оригинальная документация двойников сохранена в [docs/DOUBLES.md](docs/DOUBLES.md). Команды из неё выполняются из корня репозитория. Только двойники по-прежнему запускаются исходным `docker compose up -d --build`; для всего продукта нужны оба Compose-файла, как в `scripts/up.*`.
