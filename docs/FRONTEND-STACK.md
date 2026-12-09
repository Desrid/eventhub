# Фронтенд EventHub: миграция на стек Webpractik

Дата: 16 ноября 2026. Режим: миграция технической основы с сохранением визуала.
Область: `apps/web`, фронтенд-проверки CI, уточнение схем ответов в общем OpenAPI.
Бизнес-логика PHP, PostgreSQL, Битрикса и платёжного шлюза не переносилась.

Эталон: [webpractik/nextjs-starter 8.0.0](https://github.com/webpractik/nextjs-starter/tree/5878fb6dddc04df89e034a152ee096c107beacbf).
Исходное состояние сохранено в Git; миграция выполняется в ветке `codex/starter-stack-migration`.

## Техническая основа

| Область | Реализация |
| --- | --- |
| Runtime | Node 24.15+ в ветке 24, npm 11; обновлены Dockerfile и frontend CI |
| Приложение | Next.js 16.4.6, App Router, React 19.3.0, TypeScript 7.0.2, Tailwind 4.3.5 |
| Общие пакеты | npm workspaces `@repo/core` и `@repo/api` внутри `apps/web/packages` |
| UI | Собственные компоненты поверх Base UI, общий CSS и существующие токены EventHub; CVA, clsx, tailwind-merge |
| Формы | Типизированный `useAppForm` на TanStack Form и схемы Zod; вход, регистрация, групповая запись |
| Запросы | Kubb Fetch SDK + Zod-проверка ответов, TanStack Query и отмена запросов через AbortSignal |
| Фильтры | nuqs, серверная навигация, история браузера и сохранение параметров после перезагрузки |
| Рендеринг | Cache Components, Suspense для маршрутов, React Compiler в production, typed routes |
| Движение | Framer Motion `MotionConfig` с учётом reduced motion; новые анимации ждут визуальных референсов |
| Каталог | Storybook: кнопки, состояния, поля, селекты, checkbox, календарь, подтверждение отмены |
| Тесты | Vitest unit, браузерные компонентные тесты и Playwright E2E на desktop/mobile |
| Качество | Oxfmt, Oxlint, усиленный TypeScript, Knip strict, JSCPD, конфигурация Lefthook и Commitizen |
| Наблюдаемость | Sentry при наличии DSN, OpenTelemetry, Adze, Prometheus `/api/metrics` |
| Служебные маршруты | `/api/health`; `/api/ready` действительно проверяет readiness существующего API |

Полный список прямых зависимостей с версиями, расположением и лицензиями:
[frontend-stack-dependencies.json](frontend-stack-dependencies.json).

## Публичные границы

```text
src/app/                  маршруты, метаданные, Suspense
src/components/           композиция экранов и интерактивные возможности EventHub
src/lib/                  форматирование, фильтры и серверный загрузчик
src/env/                  проверка серверного окружения
src/observability/        журнал и метрики
packages/core/            кнопки, поля, формы, select, checkbox, календарь, disclosure, dialog
packages/api/             SDK, схемы, типы, Query factories и адаптер транспорта
```

UI импортируется через `@repo/core` и `@repo/core/form`. Фичи не импортируют Base UI напрямую.
API импортируется через `@repo/api`, `/query`, `/client`, `/schemas`, `/mocks`.
`packages/api/codegen` создаётся автоматически; править его вручную не следует.
Пакеты не импортируют окружение или код приложения. Серверный адаптер передаёт URL явно.

`src/lib/events.server.ts` отделён от универсальных типов/утилит и защищён `server-only`.
Инвентарь мест не кешируется между запросами. React `cache` устраняет только повторные чтения
в пределах одного серверного запроса, например из страницы и её метаданных.

## Контракт и сохранённые сценарии

Источник: `contracts/openapi.yaml`. Уточнены ранее неописанные JSON-схемы пользователя,
участников, списка заказов и кабинета организатора. `CatalogEvent` отделяет обязательный
инвентарь от контентного `Event`, вложенного в билет и кабинет организатора.

Генератор строит контракт браузерного BFF из общего контракта: внутренние маршруты,
webhooks и bearer-токены не входят в браузерные DTO. Логин сохраняет HttpOnly-cookie на сервере;
прежний allowlist, проверка Origin и Idempotency-Key сохранены.

Адаптер `wire-dates.ts` приводит известные поля дат из формата PostgreSQL и ISO со смещением
к UTC ISO перед проверкой Zod. IANA-зона события остаётся отдельным полем для отображения.
Это позволяет проверять реальные ответы существующего PHP API без переписывания бэкенда.

Повтор той же заявки после ошибки использует прежний ключ идемпотентности; изменение тела
создаёт новый ключ. Автоматический retry мутаций выключен. После выхода отменяются запросы,
очищаются персональные данные Query-кеша и показывается форма входа.

## Намеренные отличия от демонстрационного starter

- Next.js и Tailwind сохранены на более свежих совместимых патчах, без понижения версии.
- Next-приложение остаётся в `apps/web`, чтобы не ломать монорепозиторий с PHP и Битриксом.
  Сохранён алиас `@/* → src/*`; добавлены `#/* → src/*` и `~/* → корень фронтенда`.
- Сохранён OpenAPI 3.1 существующего сервиса; Petstore и демонстрационные endpoints не переносились.
- Kubb 5.5.6 использует отдельный `@typescript/typescript6` для печати AST. Основной компилятор — TypeScript 7.
- Query factories — тонкий типизированный адаптер над сгенерированным SDK; общий Query-кеш не содержит сессий разных пользователей.
- Глобальный layout разрешает blocking-render через `instant = false`, сохраняя серверный `html lang` из cookie.
  Маршруты используют собственные Suspense-границы. `partialPrefetching` выключен для этой миграции.
- Oxlint настроен на текущий проект: TypeScript, React, Next и accessibility. Корпоративный preset
  с Tailwind-стилистикой не скопирован поверх существующего CSS. Предпочтение `output` вместо всех
  `role=status` отключено, поскольку статусы находятся и на контейнерах страниц.
- Knip не проверяет дублирующие имена экспортов только в сгенерированных Zod-схемах: Kubb намеренно
  экспортирует один объект и как схему HTTP-статуса, и как общую схему ответа. Остальные проверки включены.
- Не добавлены библиотеки-утилиты, для которых в EventHub нет потребителя. Нет новых визуальных эффектов без референсов.
- Storybook для независимых UI-примитивов использует обычный router-декоратор. App Router-декоратор
  Storybook 10.6.1 несовместим с текущей внутренней формой router context Next 16.4.6;
  реальные App Router-маршруты проверяются в Next через Playwright.

## Запуск и проверки

Из `apps/web`:

```powershell
npm ci
npm run dev
npm run storybook
npm run api:gen
npm run verify
npm run build
npm run build-storybook
npm run prepare:standalone
```

Для standalone нужны обычные переменные API/BFF и `PORT`/`HOSTNAME`; после подготовки запускается
`node .next/standalone/server.js`. Секреты не записываются в сборку.
Для браузерных тестов один раз: `npx playwright install chromium`.
E2E поднимает отдельные локальные серверы на 3100/18000 и использует `.next-e2e`,
не занимая каталог уже работающего dev-сервера. Тестовые мутации перехватываются в браузере.

Lefthook настроен в корне репозитория; установка hooks при необходимости:
`apps/web/node_modules/.bin/lefthook install`. Конфигурация CI обновлена, удалённый pipeline здесь не запускался.

## Подтверждённые результаты

- `npm run verify`: форматирование, lint, route typegen + TypeScript, воспроизводимость Kubb,
  Redocly, Knip strict и JSCPD; 9 unit/component тестов и 8 E2E-проверок.
- Production-сборка с React Compiler и Cache Components; подготовленная standalone запущена отдельно.
- Storybook собирается; в браузере проверены компоненты и раскрываемые элементы.
- Axe WCAG 2.1 A/AA: 6 stories и 2 экрана standalone без обнаруженных нарушений.
- Проверка владения контролами: 44 исходных файла, нет нативных контролов вне общей UI-границы.
  Три `title` — параметры компонентов ConfirmDialog, а не browser tooltips.
- Реальный локальный API: вход/выход участника, чтение существующих заказов и билета;
  вход организатора и таблицы участников. Новые записи и платежи в реальном API не создавались.
- `/api/health`, `/api/ready`, `/api/metrics`, `/sitemap.xml`: HTTP 200 в standalone.
- 43 снимка маршрутов и состояний на 360, 390, 768, 1440 px; нет горизонтального переполнения,
  поверхностей за пределами viewport или JavaScript page errors.

Локальные доказательства: `artifacts/stack-migration/runtime-qa.json`, снимки `before-*`,
`preview-*`, `detail-*`, `city-open-*`, `calendar-open-*`, `account-live-*`, `ticket-live-*`,
`organizer-live-*`; журнал сборки Storybook — `storybook-build.log`.

## Визуальная граница и карта компонентов

| Потребители / состояния | Общая граница | Геометрия и проверка |
| --- | --- | --- |
| Каталог RU/EN, обычный и preview | Catalog, Header, Footer, EventCard | 360/390/768/1440; прежние токены, шрифты, сетка и обложки |
| Фильтры: закрыты/открыты, выбранный город | Disclosure, Select, Input, Checkbox | 4 ширины; popup padding 6px, строки 10px/12px, без выхода за viewport |
| Фильтр даты: ввод, выбор, очистка | DateInput + Base UI Popover | 4 ширины; popup padding 16px, клавиатура, выбор и FormData |
| Карточка события, preview с выключенной записью | EventDetail, Button, Poster, Booking | 4 ширины; контейнер формы, обложка, переносы текста |
| Вход, регистрация, ошибки полей | useAppForm, TextField, FieldError, SubmitButton | mobile/desktop; error связан с полем, submit не дублируется |
| Групповая заявка и повтор после ошибки | Booking + SDK mutation | E2E mobile/desktop, сохранение Idempotency-Key |
| Билеты, загрузка/ошибка, существующий билет | Query + OrderRow/OrderDetails | реальный API, снимки без изменения билета |
| Подтверждение отмены: сохранить/отменить | ConfirmDialog | браузерные component/E2E, focus restoration, одно действие после подтверждения |
| Организатор: нет доступа/таблицы | Organizer + SDK Query | 4 ширины для ошибки; реальные таблицы на mobile |
| 404 и fallback | app/not-found, app/loading, app/error | 4 ширины для 404; сборка и серверная навигация |

Нативные семантические элементы внутри общих компонентов сохраняются; системные autofill,
экранная клавиатура и браузерные разрешения остаются платформенными поверхностями.
Селекты, календарь и подтверждение отмены имеют собственные открытые поверхности.

Полный визуальный редизайн по будущим референсам, ручной screen reader-аудит, подключение внешнего
Sentry/OTLP-коллектора и чистый Docker-запуск всего сервиса не входят в доказательства этой миграции.
Предыдущие эксплуатационные ограничения из `docs/STATUS.md` остаются актуальны.

Статус технической миграции: **READY**. Визуальное направление сохраняется до новых референсов.
