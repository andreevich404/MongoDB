require("dotenv").config({ quiet: true });

const express = require("express");
const { MongoClient } = require("mongodb");

const app = express();
const port = process.env.PORT || 3000;
const uri = process.env.MONGO_URI || "mongodb://127.0.0.1:27017";
const dbName = process.env.MONGO_DB || "scientific_journal";
const collectionName = "articles";

const client = new MongoClient(uri);
let articlesCollection;

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function formatDate(date) {
  return new Intl.DateTimeFormat("ru-RU").format(new Date(date));
}

async function getAuthors() {
  return articlesCollection.distinct("authors");
}

async function getArticles(filter = {}) {
  return articlesCollection.find(filter).sort({ publishedAt: -1, title: 1 }).toArray();
}

function renderArticles(articles) {
  if (!articles.length) {
    return '<p class="empty">Статьи не найдены.</p>';
  }

  const rows = articles
    .map((article, index) => {
      const authors = article.authors.join(", ");
      const tags = article.tags.join(", ");
      return `
        <tr>
          <td>${index + 1}</td>
          <td>${escapeHtml(article.title)}</td>
          <td>${escapeHtml(authors)}</td>
          <td>${formatDate(article.publishedAt)}</td>
          <td>${escapeHtml(tags)}</td>
        </tr>
      `;
    })
    .join("");

  return `
    <table>
      <thead>
        <tr>
          <th>№</th>
          <th>Название</th>
          <th>Авторы</th>
          <th>Дата размещения</th>
          <th>Теги</th>
        </tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>
  `;
}

function renderAuthorOptions(authors, selectedAuthor) {
  return authors
    .sort((left, right) => left.localeCompare(right, "ru"))
    .map(author => {
      const selected = author === selectedAuthor ? "selected" : "";
      return `<option value="${escapeHtml(author)}" ${selected}>${escapeHtml(author)}</option>`;
    })
    .join("");
}

function renderPage({ articles = [], authors = [], query = {}, mode = "" }) {
  const titleSearch = query.title || "";
  const selectedAuthor = query.author || "";
  const hasResult = mode !== "";

  return `<!doctype html>
<html lang="ru">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Электронный научный журнал</title>
  <style>
    body {
      margin: 0;
      font-family: Arial, sans-serif;
      background: #f4f7f8;
      color: #172026;
    }

    main {
      width: min(1040px, calc(100% - 32px));
      margin: 32px auto;
    }

    h1 {
      margin: 0 0 24px;
      font-size: 28px;
      font-weight: 700;
    }

    .controls {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
      gap: 16px;
      margin-bottom: 24px;
    }

    form {
      display: flex;
      gap: 10px;
      align-items: center;
      padding: 16px;
      background: #ffffff;
      border: 1px solid #d9e1e5;
      border-radius: 8px;
    }

    input,
    select,
    button {
      min-height: 40px;
      font: inherit;
    }

    input,
    select {
      width: 100%;
      min-width: 0;
      padding: 0 10px;
      border: 1px solid #b8c6cc;
      border-radius: 6px;
      background: #ffffff;
    }

    button {
      flex: 0 0 auto;
      padding: 0 14px;
      border: 0;
      border-radius: 6px;
      background: #126b71;
      color: #ffffff;
      cursor: pointer;
    }

    button:hover {
      background: #0d555a;
    }

    .result {
      overflow-x: auto;
      background: #ffffff;
      border: 1px solid #d9e1e5;
      border-radius: 8px;
    }

    table {
      width: 100%;
      border-collapse: collapse;
    }

    th,
    td {
      padding: 12px 14px;
      border-bottom: 1px solid #e7edf0;
      text-align: left;
      vertical-align: top;
    }

    th {
      background: #e9f1f2;
      font-weight: 700;
    }

    tr:last-child td {
      border-bottom: 0;
    }

    .empty,
    .hint {
      margin: 0;
      padding: 18px;
    }
  </style>
</head>
<body>
  <main>
    <h1>Электронный научный журнал</h1>
    <section class="controls">
      <form method="get" action="/">
        <input type="hidden" name="mode" value="all">
        <button type="submit">список статей</button>
      </form>

      <form method="get" action="/">
        <input type="hidden" name="mode" value="title">
        <input
          type="text"
          name="title"
          value="${escapeHtml(titleSearch)}"
          placeholder="Введите часть названия"
        >
        <button type="submit">поиск по названию</button>
      </form>

      <form method="get" action="/">
        <input type="hidden" name="mode" value="author">
        <select name="author">
          ${renderAuthorOptions(authors, selectedAuthor)}
        </select>
        <button type="submit">поиск по автору</button>
      </form>
    </section>

    <section class="result">
      ${hasResult ? renderArticles(articles) : '<p class="hint">Выберите действие для отображения статей.</p>'}
    </section>
  </main>
</body>
</html>`;
}

function isAuthError(error) {
  return error && error.code === 13;
}

app.get("/", async (request, response, next) => {
  try {
    const mode = request.query.mode || "";
    const authors = await getAuthors();
    let articles = [];

    if (mode === "all") {
      articles = await getArticles();
    }

    if (mode === "title") {
      const title = String(request.query.title || "").trim();
      articles = title
        ? await getArticles({ title: { $regex: escapeRegex(title), $options: "i" } })
        : await getArticles();
    }

    if (mode === "author") {
      const author = String(request.query.author || "").trim();
      articles = author ? await getArticles({ authors: author }) : [];
    }

    response.send(renderPage({ articles, authors, query: request.query, mode }));
  } catch (error) {
    next(error);
  }
});

app.use((error, request, response, next) => {
  console.error(error);

  if (isAuthError(error)) {
    response.status(500).send(`
      <h1>MongoDB требует авторизацию</h1>
      <p>Укажите строку подключения с логином и паролем в файле <code>.env</code>.</p>
      <pre>MONGO_URI=mongodb://user:password@127.0.0.1:27017/?authSource=admin</pre>
    `);
    return;
  }

  response.status(500).send("Ошибка сервера");
});

async function start() {
  await client.connect();
  articlesCollection = client.db(dbName).collection(collectionName);

  app.listen(port, () => {
    console.log(`Приложение запущено: http://localhost:${port}`);
    console.log(`База данных: ${dbName}, коллекция ${collectionName}`);
  });
}

start().catch(error => {
  console.error("Не удалось запустить приложение:", error);
  process.exit(1);
});
