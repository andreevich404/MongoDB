# Задание 9: электронный научный журнал

Приложение использует Node.js, Express и MongoDB.

## Запуск

1. Установить зависимости:

```bash
npm install
```

2. Заполнить коллекцию `articles` тестовыми документами:

```bash
npm run seed
```

3. Запустить веб-приложение:

```bash
npm start
```

4. Открыть в браузере:

```text
http://localhost:3000
```

Если MongoDB требует авторизацию, передайте строку подключения через переменную окружения:

```bash
MONGO_URI="mongodb://user:password@127.0.0.1:27017/?authSource=admin" npm run seed
MONGO_URI="mongodb://user:password@127.0.0.1:27017/?authSource=admin" npm start
```

Или создайте файл `.env` рядом с `app.js`:

```text
MONGO_URI=mongodb://user:password@127.0.0.1:27017/?authSource=admin
MONGO_DB=scientific_journal
PORT=3000
```

По умолчанию используется база `scientific_journal`.

Скрипт создает две коллекции:

- `tags` — единый справочник тегов электронного журнала.
- `articles` — статьи, связанные с тегами через поле `tags`.
