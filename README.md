# IRBA

Telegram Mini App для бронирования комнат. Монорепозиторий на pnpm: бэкенд на Express, фронтенд на React/Vite, общие типы и схемы в общем пакете.

![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![React](https://img.shields.io/badge/React-61DAFB?logo=react&logoColor=black)
![Express](https://img.shields.io/badge/Express-000000?logo=express&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?logo=postgresql&logoColor=white)
![Telegram](https://img.shields.io/badge/Telegram-2AABEE?logo=telegram&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-2496ED?logo=docker&logoColor=white)
![pnpm](https://img.shields.io/badge/pnpm-F69220?logo=pnpm&logoColor=white)

## Структура

| Пакет | Описание |
| --- | --- |
| `packages/api` | Express-API + Telegram-бот (уведомления о бронированиях) |
| `packages/web` | Telegram Mini App (React + Vite + Tailwind) |
| `packages/shared` | Zod-схемы и типы, общие для API и веба |

## Требования

- Node.js 22+
- pnpm 11.20.0
- Docker (для PostgreSQL) или локальный PostgreSQL 16

## Разработка

```bash
pnpm install
```

Запуск PostgreSQL через Docker (файл `docker-compose.dev.yml` — инициализирует БД и сиды из `infra/postgres/init.sql`):

```bash
docker compose -f docker-compose.dev.yml up -d
```

Затем два терминала:

```bash
pnpm dev:api    # Express API + Telegram-бот (порт 3000)
pnpm dev:web    # Vite dev-server (порт 5173, проксирует /api на 3000)
```

Пример конфигурации — см. раздел [Конфигурация](#конфигурация).

Для Telegram Mini App нужен публичный HTTPS-адрес dev-сервера — прокинуть порт 5173 можно через ngrok:

```bash
ngrok http 5173
```

Полученный адрес вставьте в BotFather (команда `/setdomain` для вашего бота).

## Конфигурация

**Важно:** важные секреты (`BOT_TOKEN`, `DB_PASSWORD`, `JWT_SECRET`) не кладутся в `.env` — в продакшене они передаются через Docker secrets. `.env` используется только для несекретных настроек.

### Разработка — `packages/api/.env`

```env
# Telegram
BOT_TOKEN=123456789:AA...          # токен из @BotFather
GROUP_CHAT_ID=-1001234567890       # ID группы (супергруппы — отрицательный)
BOT_USERNAME=my_irba_bot

# PostgreSQL
DB_HOST=localhost
DB_PORT=5432
DB_USER=irba
DB_PASSWORD=irba_dev_password
DB_NAME=irba

# JWT
JWT_SECRET=dev_secret
```

### Продакшен — `.env` в корне репозитория

Подставляется в `docker-compose.prod.yml`, только несекретные переменные:

```env
GROUP_CHAT_ID=-1001234567890
BOT_USERNAME=my_irba_bot
```

Секреты — файлы в `secrets/` (путь указан в `docker-compose.prod.yml`):

```text
secrets/bot_token.txt
secrets/db_password.txt
secrets/jwt_secret.txt
```

Генерация пароля для БД и JWT-секрета через OpenSSL:

```bash
# пароль для БД
openssl rand -base64 32 | tr -d '\n' > secrets/db_password.txt

# JWT-секрет
openssl rand -base64 48 | tr -d '\n' > secrets/jwt_secret.txt
```

Токен Telegram-бота: создайте бота через [@BotFather](https://t.me/BotFather) → `/newbot`, скопируйте токен в `secrets/bot_token.txt`. Добавьте бота в группу (выдайте права администратора) и укажите её ID в `GROUP_CHAT_ID` — его можно получить, переслав сообщение из группы боту [@userinfobot](https://t.me/userinfobot) (у супергрупп ID начинается с `-`).

## Сборка

```bash
pnpm build          # сборка shared + api + web
pnpm typecheck      # проверка типов во всех пакетах
```

Продакшен-образ:

```bash
docker compose -f docker-compose.prod.yml up -d --build
```

Секреты берутся из `secrets/`, несекретные переменные — из `.env` в корне репозитория (см. [Конфигурация](#конфигурация)).

## Планы (Roadmap)

- **Data-driven архитектура** — конфигурация, комнаты и бронирования управляются через данные и интерфейс, а не hardcoded-запросы.
- **Рефакторинг и админ-панель** — централизация управления с RBAC, отдельная админ-панель, поддержка нескольких групп и организаций одновременно и раздельно (мультитенантность).
- **Управление бронированиями** — возможность удалять и изменять бронирование с дополнительным уведомлением.
- **Уведомление о начале** — напоминание, когда наступает время начала бронирования (начало встречи).
- **Telegram-native функционал** — общая база кода (`packages/shared`), одинаково используемая Web App'ом и простым Telegram-ботом (управление бронированиями прямо в чате).

## Статус

Сейчас IRBA **не data-driven**: данные о комнатах и бронированиях хранятся и загружаются напрямую из БД через hardcoded-запросы. Подробнее о планах — см. [Планы (Roadmap)](#планы-roadmap).
