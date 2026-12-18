# ПР14 · Релиз API задач 1.0.1

Вариант 6. Express обслуживает CRUD задач и категории, PostgreSQL 18 хранит данные в именованном томе. У каждого HTTP-запроса есть серверный идентификатор. При остановке сервер завершает активные запросы и закрывает пул. Общий предел ожидания — 10 секунд.

## Быстрый запуск через Docker

Установите Docker Desktop с Compose v2 и включите Linux containers. В PowerShell из корня репозитория:

```powershell
cd practice-14
Copy-Item .env.example .env
```

В локальном `.env` замените CHANGE_ME своим случайным паролем из букв и цифр в обоих местах. Для контейнерного запуска достаточно Docker. Порт 5505 должен быть свободен.

```powershell
docker compose up --build -d --wait
docker compose ps
curl.exe http://localhost:5505/health/live
curl.exe http://localhost:5505/health/ready
curl.exe http://localhost:5505/api/tasks
docker compose logs --tail 10 api
docker compose down
```

При первом старте PostgreSQL выполняет SQL из каталога sql. При последующем старте данные остаются в томе. Чтобы повторить smoke автоматически на работающем экземпляре, используйте Node.js 24 и `npm run smoke`.

## Локальный запуск с Node.js

В каталоге ПР14 выполните `npm ci`. Создайте выделенную базу и роль по [инструкции ПР13](../practice-13/README.md#запуск-в-powershell). Укажите локальное подключение в DATABASE_URL. Далее:

```powershell
npm run db:prepare
npm run release:check
npm start
```

Полная проверка использует тестовую БД с суффиксом `_test` и восстанавливает seed. Для быстрых тестов без базы выполните `npm run quality`. В отдельном терминале проверьте `npm run smoke`. Завершите локальный сервер сочетанием Ctrl+C.

| Настройка | Назначение |
|---|---|
| API_HOST, API_PORT | Интерфейс и порт. Локально 127.0.0.1 и 5505 |
| DATABASE_URL | Строка подключения процесса Node к PostgreSQL |
| POSTGRES_PASSWORD | Пароль учебного контейнера БД, хранится в локальном .env |
| ENABLE_DEBUG_RESET | По умолчанию false. В production значение true отклоняется |
| NODE_ENV | development, test или production |
| LOG_LEVEL | debug, info, warn или error |
| RELEASE_VERSION | Версия выпуска, в Compose 1.0.1 |
| SMOKE_BASE_URL | Базовый адрес уже работающего API для smoke |

## Подтверждение выпуска

80 быстрых тестов и один отдельный тест HTTP ↔ PostgreSQL прошли. Покрытие строк 93,07%, функций 96,51%, ветвей 89,05%. Вариант 6 проверяет удержание пула до завершения последнего активного запроса. Для отдельного запуска используйте `node --test tests/unit/lifecycle.test.js`. Проверки CI включают quality, подготовку БД, реальный CRUD, состав релиза, сборку образа и Compose smoke.

`/health/live` проверяет процесс без обращения к базе. `/health/ready` проверяет PostgreSQL и возвращает 503 при отказе. `/api/health` показывает статус, время работы процесса в секундах и его RSS в байтах. Сопоставьте заголовок X-Request-Id с полем requestId в JSON-журнале.

Релиз рассчитан на одну учебную машину, без авторизации и публичного TLS. Выпуск 1.0.1 отклоняет PATCH с неизвестным полем на уровне SQL-билдера. Добавлен тест на сочетание неизвестного поля и допустимого `completed: false`. Предыдущий выпуск 1.0.0 доступен по своему тегу.

- [Аннотированный тег v1.0.1](https://github.com/drugolochk/technologies_of_industrial_progaming/tree/v1.0.1)
- [Коммиты выпуска v1.0.1](https://github.com/drugolochk/technologies_of_industrial_progaming/commits/v1.0.1/)
- [Исходный релизный коммит v1.0.0](https://github.com/drugolochk/technologies_of_industrial_progaming/commit/def526b079d86ebaa5574a301329f2d0566bf09a)
- [Успешная проверка исходного выпуска в GitHub Actions](https://github.com/drugolochk/technologies_of_industrial_progaming/actions/runs/50401057419)

[Эксплуатация](docs/OPERATIONS.md) · [Сценарий защиты](docs/DEMO.md) · [История версий](CHANGELOG.md) · [GitHub Actions](https://github.com/drugolochk/technologies_of_industrial_progaming/actions/workflows/quality.yml).
