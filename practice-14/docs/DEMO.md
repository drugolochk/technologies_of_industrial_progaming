# Защита релиза · 5 минут

| Время | Действие | Что показать |
|---|---|---|
| 0:00–1:00 | docker compose up --build -d --wait; docker compose ps | API и PostgreSQL healthy |
| 1:00–2:00 | npm run smoke; curl.exe -i http://localhost:5505/api/health | 3 успешных проверки, память, uptime и ID |
| 2:00–3:00 | docker compose logs --tail 10 api | JSON-запись с тем же requestId |
| 3:00–4:00 | docker compose stop db; запросить /health/live и /health/ready; docker compose up -d --wait db | 200 и 503 во время отказа, затем ready 200 |
| 4:00–5:00 | node --test tests/unit/lifecycle.test.js; docker compose down | Тест варианта 6 и корректное завершение |

Запасной показ при недоступном Docker — открыть [сборку GitHub Actions](https://github.com/drugolochk/technologies_of_industrial_progaming/actions/workflows/quality.yml), показать шаги release:check и Compose smoke. В Word-отчёте сохранены вывод docker ps и ответ с логом одного запроса. Локальные проверки релиза: 80 pass, 0 fail, отдельно 1 pass на PostgreSQL. Повторить без контейнеров можно через npm ci и npm run quality.
