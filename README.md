# Minerva

MVP совместной базы знаний в духе Confluence: пространства, иерархические страницы, редактор с автосохранением, поиск, история ревизий и контроль конфликтов.

## Запуск

Нужны Java 21+ и Node.js 20+.

```bash
# терминал 1
mvn spring-boot:run

# терминал 2
cd frontend
npm install
npm run dev
```

Откройте `http://localhost:5173`. По умолчанию данные сохраняются в локальную H2 (`./data`). Для PostgreSQL задайте `DB_URL`, `DB_USER`, `DB_PASSWORD`.

## Тесты

```bash
mvn test
cd frontend && npm test
```

Backend-тесты проверяют CRUD, поиск, историю ревизий, валидацию и конфликт версий. Frontend-тесты проверяют загрузку рабочего пространства, создание страниц, отображение ошибок и сохранение актуального текста редактора.

## API

- `GET /api/spaces`
- `GET /api/spaces/{id}/pages`
- `GET/PUT/DELETE /api/pages/{id}`
- `POST /api/spaces/{id}/pages`
- `GET /api/search?q=...`
- `GET /api/pages/{id}/revisions`
