# Chatly

Веб-приложение для обмена сообщениями: серверы, каналы, роли участников, личные сообщения. Дипломный проект.

## Состав

| Каталог | Назначение |
| --- | --- |
| `backend` | Серверная часть: NestJS, Prisma, Socket.IO |
| `frontend` | Клиентская часть: React, TypeScript, Tailwind CSS |
| `nginx` | Конфигурация обратного прокси |
| `scripts` | Вспомогательные скрипты для CI |

## Запуск в Docker

```
cp .env.example .env
docker compose up --build
```

Приложение открывается на `http://localhost` (порт задаётся переменной `HTTP_PORT`). При старте серверная часть применяет миграции базы данных.

Перед запуском в файле `.env` нужно заменить значение `JWT_SECRET` на случайную строку не короче 32 символов, например: `openssl rand -base64 48`. При работе по HTTPS установите `COOKIE_SECURE=true`.

## Запуск для разработки

Требуется Node.js 22 и PostgreSQL 16. Redis для разработки не обязателен: если переменная `REDIS_URL` не задана, Socket.IO работает в пределах одного процесса.

```
cd backend
cp .env.example .env
npm ci
npx prisma generate
npx prisma migrate deploy
npm run start:dev
```

```
cd frontend
npm ci
npm run dev
```

Клиентская часть доступна на `http://localhost:5173`, запросы `/api` и `/socket.io` проксируются на серверную часть (порт 3000).

## Аутентификация

- `POST /api/auth/register`, `POST /api/auth/login` возвращают `accessToken` (15 минут) и устанавливают cookie `refresh_token` (7 дней, httpOnly, путь `/api/auth`).
- `POST /api/auth/refresh` выдаёт новую пару и отзывает старый refresh-токен, `POST /api/auth/logout` отзывает текущий.
- `GET /api/users/me` возвращает профиль, требует заголовок `Authorization: Bearer <accessToken>`.
- Подключение к Socket.IO требует токен: `io({ auth: { token } })`. Без токена соединение отклоняется с ошибкой `UNAUTHORIZED`.

Полный список маршрутов и событий: `docs/api-contract.md`.

## Проверки

```
cd backend && npm run lint && npm test && npm run test:e2e
# проверка Redis-адаптера: TEST_REDIS_URL=redis://localhost:6379 npm run test:e2e
cd frontend && npm run lint && npm test && npm run build
./scripts/check-events.sh
```

Файл `backend/src/realtime/events.ts` является первоисточником названий событий WebSocket. Копия `frontend/src/api/events.ts` должна совпадать с ним байт в байт, это проверяется в CI.

## Работа с репозиторием

- Ветки: `main`, `develop`, `feature/*`.
- Прямые коммиты в `main` и `develop` запрещены, изменения вносятся через pull request.
- Для слияния нужны одобрение не менее одного участника и успешный CI.
- Сообщения коммитов оформляются по Conventional Commits.
- Миграции базы данных вносят только Виктория и Евгений.
