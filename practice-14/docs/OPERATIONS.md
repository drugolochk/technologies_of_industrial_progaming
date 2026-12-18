# Эксплуатация учебного API

Запуск из practice-14 после подготовки .env — `docker compose up -d --build --wait`. Проверьте `docker compose ps`, затем `/health/ready`. Остановка — `docker compose down`, том PostgreSQL сохраняется.

| Симптом | Что проверить | Действие |
|---|---|---|
| Порт занят | `docker ps` и локальные процессы на 5505 | Остановить свой предыдущий API или изменить API_PORT в .env |
| Live 200, ready 503 | `docker compose ps db`, журнал db | Запустить db и дождаться healthy |
| Запрос вернул ошибку | X-Request-Id ответа, `docker compose logs --tail 50 api` | Найти JSON-событие с таким же requestId, проверить статус и маршрут |
| Пустая база или нет таблиц | Проверить выбранную БД и журнал инициализации | Для выделенной локальной тестовой БД выполнить db:prepare |
| Сервер отклонил конфигурацию | NODE_ENV и ENABLE_DEBUG_RESET | Отключить reset перед production-запуском |

Для резервной копии на работающем контейнере выполните следующие команды в PowerShell. Дамп остаётся локальным.

```powershell
docker compose exec -T db pg_dump -U tip_app -Fc -f /tmp/tasks.dump tip_tasks_test
docker compose cp db:/tmp/tasks.dump ./tasks.dump
```

Восстановление — в новую отдельную базу с незанятым именем. Существующий набор сохраняется.

```powershell
docker compose cp ./tasks.dump db:/tmp/restore.dump
docker compose exec -T db createdb -U tip_app tip_restore
docker compose exec -T db pg_restore -U tip_app -d tip_restore /tmp/restore.dump
docker compose exec -T db psql -U tip_app -d tip_restore -c "select count(*) from tasks"
```

При SIGTERM процесс даёт запросам завершиться, закрывает пул и пишет shutdown_complete. По истечении 10 секунд фиксирует ошибку. Эта схема рассчитана на один экземпляр API и один узел PostgreSQL.
