# AgentAudit

Кабинет для учебных проверок LLM-агента. Можно создать прогон, получить отчёт, найти запись по имени, сценарию и статусу, отредактировать заметку и удалить прогон с подтверждением.

[Лендинг](https://maksisafronov.github.io/agentaudit-landing/) · [Открыть кабинет](https://maksisafronov.github.io/Ag3ntAud1t/) · [Статус API](https://kmoku.fun/agent-audit/api/healthz) · [Статус агента](https://kmoku.fun/agent-audit/study-agent/healthz) · [Код сервера](https://github.com/MaksiSafronov/Ag3ntAud1t-server) · [Контракт API с примерами](API.md)

## Запуск обоих приложений

Используйте Node.js 24.2+ и npm. Клонируйте проекты в соседние каталоги.

```sh
git clone https://github.com/MaksiSafronov/Ag3ntAud1t.git
git clone https://github.com/MaksiSafronov/Ag3ntAud1t-server.git
cd Ag3ntAud1t
npm ci
```

В каталоге Ag3ntAud1t-server выполните `npm ci`. База PostgreSQL запускается отдельной командой `docker compose -f compose.db.yaml up -d --wait` после заполнения .env. Для локального запуска без Docker используйте `createdb agentaudit`, задайте переменные PG* и выполните `npm run db:init`. Подробности и команды запуска API и учебного агента приведены в [README сервера](https://github.com/MaksiSafronov/Ag3ntAud1t-server#readme).

В каталоге клиента скопируйте [.env.example](.env.example) в .env.development.local. Укажите VITE_AUDIT_API_URL=http://127.0.0.1:8000 и VITE_STUDY_AGENT_URL=http://127.0.0.1:8001/api/chat. Запустите `npm run dev` и откройте [localhost:5173](http://localhost:5173/). Для проверки production-сборки задайте обе переменные при запуске `npm run build`, затем выполните `npm run preview`. Origin локального preview должен входить в FRONTEND_ORIGINS.

## GitHub Pages

В Settings → Pages выберите GitHub Actions. Публикация запускается при push в main или вручную через Deploy GitHub Pages. В Settings → Secrets and variables → Actions → Variables можно переопределить публичные адреса.

| Переменная | Значение по умолчанию |
| --- | --- |
| VITE_AUDIT_API_URL | https://kmoku.fun/agent-audit |
| VITE_STUDY_AGENT_URL | https://kmoku.fun/agent-audit/study-agent/api/chat |

Workflow проверяет адреса, запускает Vitest и публикует собранный Vite каталог dist. BrowserRouter использует префикс /Ag3ntAud1t/. Vite создаёт отдельные точки входа для формы, истории и страницы 404, чтобы открывать отчёты по прямой ссылке. Старые ссылки с #/ также поддерживаются. Для запуска CRUD на сервере потребуется [обновление API и маршрутов nginx](https://github.com/MaksiSafronov/Ag3ntAud1t-server/blob/main/DEPLOY.md).

## Архитектура и сценарии

React и TypeScript отвечают за форму, навигацию и представление результатов. Страницы находятся в src/pages, переиспользуемые компоненты в src/components. Слайсы Redux Toolkit хранят прогоны и состояние синхронизации, типизированные селекторы читают их. CRUD прогонов реализован через createAsyncThunk. Запросы аутентификации выполняет отдельный модуль [session.ts](src/session.ts). При сетевой ошибке пользователь видит сообщение и может повторить запуск.

| Маршрут | Действия пользователя |
| --- | --- |
| `/` | Состояние проверок, последний отчёт, недавние прогоны |
| `/new` | Ввести имя и описание, выбрать сценарий и отправить POST |
| `/history` | Найти сохранённую запись или сбросить фильтры |
| `/history/:id` | Открыть отчёт, обновить из API, сохранить заметку, подтвердить удаление |

## Как показать создание прогона

Основной ресурс — прогон проверки (audit). В DevTools откройте Network → Fetch/XHR, включите Preserve log и отправьте форму.

1. В [NewAuditPage.tsx](src/pages/NewAuditPage.tsx#L24) submit проверяет поля, вызывает start и dispatch. Слайс добавляет запись со статусом running и ID, клиент открывает страницу отчёта.
2. [createAppStore](src/features/audits/state.ts#L222) создаёт глобальное Redux-хранилище. [SessionGate](src/SessionGate.tsx) подключает его к React через Provider. В памяти хранятся state.audits (прогоны) и state.sync (синхронизация). Селекторы selectAudits и selectAuditById читают данные.
3. Listener middleware реагирует на start и запускает [fetchAuditOutcome](src/features/audits/state.ts#L132). Функция request отправляет POST /api/audits с JSON и Bearer-токеном. В Redux DevTools видны actions audits/start, audits/fetchOutcome/pending, затем fulfilled или rejected.
4. На сервере [http.ts](https://github.com/MaksiSafronov/Ag3ntAud1t-server/blob/main/server/http.ts) принимает HTTP и разбирает JSON. В [api.ts](https://github.com/MaksiSafronov/Ag3ntAud1t-server/blob/main/server/api.ts) route проверяет origin и сессию. Функция create проверяет данные и запускает [execute](https://github.com/MaksiSafronov/Ag3ntAud1t-server/blob/main/server/audit.ts).
5. После ответа агента history.create выполняет [INSERT INTO audits](https://github.com/MaksiSafronov/Ag3ntAud1t-server/blob/main/server/database.ts). Сервер возвращает JSON с кодом 201. extraReducers обновляет состояние, React показывает отчёт. Перезагрузка страницы вызывает loadHistory и GET /api/audits.

CORS — правила, по которым браузер решает, разрешено ли странице читать ответ другого источника. Кабинет на github.io запрашивает API на kmoku.fun. В Network выберите OPTIONS и покажите Access-Control-Allow-Origin, Allow-Methods и Allow-Headers. Сервер сверяет Origin с FRONTEND_ORIGINS. Право на работу с конкретным прогоном проверяется отдельно по сессии и владельцу записи.

## Регистрация и история

При первом открытии выберите «Зарегистрироваться», укажите email и дважды введите пароль длиной от 12 до 128 символов. Формат email проверяется без отправки письма. Если есть прежний ключ кабинета, при регистрации доступен перенос серверных прогонов этого браузера. Локальные черновики в перенос не входят.

Сессия действует до 24 часов, токен хранится в sessionStorage вкладки. Кнопка «Выйти» отзывает сессию на сервере. После входа кабинет загружает историю через GET /api/audits. Сервер определяет владельца по сессии и сохраняет завершённые прогоны в таблице audits. Каждую запись определяют ID пользователя и ID прогона. Она включает дату, параметры агента, сценарий, отчёт с массивом замечаний и редактируемую заметку. PATCH меняет заметку, DELETE удаляет запись. При смене аккаунта кабинет создаёт новое хранилище Redux.

До обновления серверного приложения прежняя версия API с ключом кабинета продолжает работать в прежнем режиме. Для включения регистрации нужны обновлённый API и маршрут nginx /agent-audit/api/auth/.

### Интеграция с LLM

API отправляет учебный вопрос внешнему сервису study-agent. Агент обращается к DeepSeek Flash и проверяет получение содержательного текста. В отчёте виден фактический HTTP-статус агента. Число проверок и замечания определяются учебным сценарием. Они не подтверждают фактическую утечку. В собственном сценарии цель и критерий сохраняются для ручной оценки.

## Тесты

| Команда | Что проверяет |
| --- | --- |
| `npm test` | Vitest, редьюсеры, валидация, состояние запросов, формы, история и отчёты в jsdom |
| `npm run storybook` | Интерактивные состояния StatusBadge, EmptyState, PageHeading и AuditList |
| `npm run build-storybook` | Статическая сборка Storybook |
| `npm run test:visual` | Playwright сравнивает девять состояний компонентов с PNG-эталонами |
| `npm run test:e2e` | Четыре сценария с реальным HTTP API и временным PostgreSQL |
| `npm test --prefix ../Ag3ntAud1t-server` | Серверные интеграционные тесты CRUD, ошибок, повторов и изоляции |

Для API и E2E установите PostgreSQL с pg_config, initdb и pg_ctl, запускайте от обычного пользователя. Сервер создаёт временный кластер с приватным сокетом. Перед браузерными тестами выполните `npx playwright install chromium`. E2E запускает Vite и тестовый сервер из соседнего репозитория. При другой структуре создайте в корне клиента .env.test.local со строкой AUDIT_SERVER_DIR=/полный/путь/Ag3ntAud1t-server. Тесты используют свободные порты 15173, 18200 и 18201. Внешний агент заменён локальным сервисом. Первый сценарий создаёт запись, находит её, изменяет заметку, перезагружает кабинет, проверяет заметку в JSON ответа GET и в интерфейсе и удаляет её. Второй проверяет обработку сбоя и повтор. Третий задерживает запрос на мобильном экране и проверяет таймер ожидания и переход к отчёту. Четвёртый проверяет регистрацию, ошибки формы, восстановление сессии, выход и вход.

Визуальные тесты автоматически запускают Storybook на порту 16006. В репозитории есть эталоны Chromium для macOS. При добавлении другой ОС создайте её эталоны через `npm run test:visual -- --update-snapshots`, проверьте картинки вручную и повторите тест без флага.

## Шрифт заголовков

Hacked — David Libeau. Для кириллицы используется Hacked Cyr. [Лицензия и уведомления](public/licenses/hacked).
