require("dotenv").config({ quiet: true });

const express = require("express");
const { MongoClient, ObjectId } = require("mongodb");

const app = express();
const port = process.env.PORT || 3000;
const uri = process.env.MONGO_URI || "mongodb://127.0.0.1:27017";
const dbName = process.env.MONGO_DB || "scientific_journal";
const collectionName = "articles";
const tagsCollectionName = "tags";

const client = new MongoClient(uri);
let articlesCollection;
let tagsCollection;

app.use(express.urlencoded({ extended: false }));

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

function formatDateForInput(date) {
  return new Date(date).toISOString().slice(0, 10);
}

function parseList(value) {
  return String(value || "")
    .split(",")
    .map(item => item.trim())
    .filter(Boolean);
}

function makeTagSlug(tag) {
  return tag
    .toLowerCase()
    .replaceAll("ё", "е")
    .replace(/[^a-zа-я0-9]+/gi, "-")
    .replace(/^-+|-+$/g, "");
}

function averageRating(article) {
  if (!article.reviews || article.reviews.length === 0) {
    return 0;
  }

  const sum = article.reviews.reduce((total, review) => total + Number(review.rating || 0), 0);
  return sum / article.reviews.length;
}

async function getAuthors() {
  return articlesCollection.distinct("authors");
}

async function getArticles(filter = {}) {
  return articlesCollection.find(filter).sort({ publishedAt: -1, title: 1 }).toArray();
}

async function getTopArticles() {
  return articlesCollection
    .aggregate([
      {
        $addFields: {
          commentsCount: { $size: { $ifNull: ["$reviews", []] } },
          averageRating: { $ifNull: [{ $avg: "$reviews.rating" }, 0] }
        }
      },
      { $sort: { averageRating: -1, commentsCount: -1, publishedAt: -1 } }
    ])
    .toArray();
}

function renderArticles(articles, options = {}) {
  if (!articles.length) {
    return '<p class="empty">Статьи не найдены.</p>';
  }

  const showTopColumns = options.showTopColumns || false;
  const rows = articles
    .map((article, index) => {
      const authors = article.authors.join(", ");
      const tags = article.tags.join(", ");
      const id = article._id.toString();
      const rating = showTopColumns ? averageRating(article).toFixed(2) : "";
      const commentsCount = showTopColumns ? String(article.reviews ? article.reviews.length : 0) : "";
      return `
        <tr>
          <td>${index + 1}</td>
          <td>${escapeHtml(article.title)}</td>
          <td>${escapeHtml(authors)}</td>
          <td>${formatDate(article.publishedAt)}</td>
          <td>${escapeHtml(tags)}</td>
          ${showTopColumns ? `<td>${rating}</td><td>${commentsCount}</td>` : ""}
          <td class="actions">
            <a class="icon-link" href="/articles/${id}" title="Открыть статью">👁</a>
            <a class="icon-link" href="/articles/new" title="Создать статью">＋</a>
            <form class="inline-form" method="post" action="/articles/${id}/delete">
              <button class="icon-button danger" type="submit" title="Удалить статью">🗑</button>
            </form>
          </td>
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
          ${showTopColumns ? "<th>Средний рейтинг</th><th>Комментарии</th>" : ""}
          <th>Действия</th>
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
  const dateFrom = query.dateFrom || "";
  const dateTo = query.dateTo || "";
  const hasResult = mode !== "";
  const isTopMode = mode === "top";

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

    .date-form {
      grid-column: span 2;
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

    .secondary-link {
      display: inline-flex;
      align-items: center;
      min-height: 40px;
      padding: 0 14px;
      border-radius: 6px;
      background: #334155;
      color: #ffffff;
      text-decoration: none;
    }

    .secondary-link:hover {
      background: #1f2937;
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

    .actions {
      display: flex;
      gap: 8px;
      align-items: center;
      white-space: nowrap;
    }

    .icon-link,
    .icon-button {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 34px;
      height: 34px;
      min-height: 34px;
      padding: 0;
      border-radius: 6px;
      background: #e9f1f2;
      color: #172026;
      text-decoration: none;
      border: 0;
      cursor: pointer;
      font-size: 18px;
    }

    .icon-link:hover,
    .icon-button:hover {
      background: #d4e2e5;
    }

    .icon-button.danger:hover {
      background: #ffd9d9;
    }

    .inline-form {
      display: inline-flex;
      padding: 0;
      border: 0;
      background: transparent;
    }

    @media (max-width: 720px) {
      .date-form {
        grid-column: auto;
      }

      form {
        align-items: stretch;
        flex-direction: column;
      }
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
        <input type="hidden" name="mode" value="top">
        <button type="submit">топ статей</button>
      </form>

      <a class="secondary-link" href="/articles/new">создать статью</a>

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

      <form class="date-form" method="get" action="/">
        <input type="hidden" name="mode" value="date">
        <input type="date" name="dateFrom" value="${escapeHtml(dateFrom)}" aria-label="Дата начала">
        <input type="date" name="dateTo" value="${escapeHtml(dateTo)}" aria-label="Дата окончания">
        <button type="submit">поиск по дате</button>
      </form>
    </section>

    <section class="result">
      ${hasResult ? renderArticles(articles, { showTopColumns: isTopMode }) : '<p class="hint">Выберите действие для отображения статей.</p>'}
    </section>
  </main>
</body>
</html>`;
}

function renderArticleDetails(article) {
  const reviews = article.reviews && article.reviews.length
    ? article.reviews
        .map(review => `
          <li>
            <strong>${escapeHtml(review.name)}</strong>
            <span>Оценка: ${escapeHtml(review.rating)}</span>
            <p>${escapeHtml(review.message)}</p>
          </li>
        `)
        .join("")
    : "<li>Рецензий пока нет.</li>";

  return `<!doctype html>
<html lang="ru">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(article.title)}</title>
  <style>
    body { margin: 0; font-family: Arial, sans-serif; background: #f4f7f8; color: #172026; }
    main { width: min(880px, calc(100% - 32px)); margin: 32px auto; }
    a { color: #126b71; }
    article, section { background: #ffffff; border: 1px solid #d9e1e5; border-radius: 8px; padding: 20px; margin-bottom: 16px; }
    h1 { margin: 12px 0 16px; }
    dl { display: grid; grid-template-columns: 160px 1fr; gap: 10px 16px; }
    dt { font-weight: 700; }
    dd { margin: 0; }
    li { margin-bottom: 14px; }
  </style>
</head>
<body>
  <main>
    <a href="/">← на главную</a>
    <article>
      <h1>${escapeHtml(article.title)}</h1>
      <dl>
        <dt>Авторы</dt>
        <dd>${escapeHtml(article.authors.join(", "))}</dd>
        <dt>Дата размещения</dt>
        <dd>${formatDate(article.publishedAt)}</dd>
        <dt>Теги</dt>
        <dd>${escapeHtml(article.tags.join(", "))}</dd>
        <dt>Средний рейтинг</dt>
        <dd>${averageRating(article).toFixed(2)}</dd>
      </dl>
      <p>${escapeHtml(article.content)}</p>
    </article>
    <section>
      <h2>Рецензии</h2>
      <ul>${reviews}</ul>
    </section>
  </main>
</body>
</html>`;
}

function renderCreateArticlePage() {
  const today = formatDateForInput(new Date());

  return `<!doctype html>
<html lang="ru">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Создать статью</title>
  <style>
    body { margin: 0; font-family: Arial, sans-serif; background: #f4f7f8; color: #172026; }
    main { width: min(760px, calc(100% - 32px)); margin: 32px auto; }
    form { display: grid; gap: 14px; background: #ffffff; border: 1px solid #d9e1e5; border-radius: 8px; padding: 20px; }
    label { display: grid; gap: 6px; font-weight: 700; }
    input, textarea, button { font: inherit; }
    input, textarea { padding: 10px; border: 1px solid #b8c6cc; border-radius: 6px; }
    textarea { min-height: 140px; resize: vertical; }
    button { min-height: 42px; border: 0; border-radius: 6px; background: #126b71; color: #ffffff; cursor: pointer; }
    a { color: #126b71; }
  </style>
</head>
<body>
  <main>
    <a href="/">← на главную</a>
    <h1>Создать статью</h1>
    <form method="post" action="/articles">
      <label>
        Название
        <input name="title" required>
      </label>
      <label>
        Авторы через запятую
        <input name="authors" required>
      </label>
      <label>
        Дата размещения
        <input type="date" name="publishedAt" value="${today}" required>
      </label>
      <label>
        Теги через запятую
        <input name="tags" required>
      </label>
      <label>
        Содержимое статьи
        <textarea name="content" required></textarea>
      </label>
      <button type="submit">создать статью</button>
    </form>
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

    if (mode === "top") {
      articles = await getTopArticles();
    }

    if (mode === "date") {
      const dateFrom = String(request.query.dateFrom || "").trim();
      const dateTo = String(request.query.dateTo || "").trim();
      const publishedAt = {};

      if (dateFrom) {
        publishedAt.$gte = new Date(`${dateFrom}T00:00:00.000Z`);
      }

      if (dateTo) {
        publishedAt.$lte = new Date(`${dateTo}T23:59:59.999Z`);
      }

      articles = Object.keys(publishedAt).length ? await getArticles({ publishedAt }) : [];
    }

    response.send(renderPage({ articles, authors, query: request.query, mode }));
  } catch (error) {
    next(error);
  }
});

app.get("/articles/new", (request, response) => {
  response.send(renderCreateArticlePage());
});

app.post("/articles", async (request, response, next) => {
  try {
    const article = {
      title: String(request.body.title || "").trim(),
      authors: parseList(request.body.authors),
      publishedAt: new Date(`${request.body.publishedAt}T00:00:00.000Z`),
      content: String(request.body.content || "").trim(),
      tags: parseList(request.body.tags),
      reviews: []
    };

    await articlesCollection.insertOne(article);

    if (article.tags.length) {
      await tagsCollection.bulkWrite(
        article.tags.map(tag => ({
          updateOne: {
            filter: { slug: makeTagSlug(tag) },
            update: { $setOnInsert: { slug: makeTagSlug(tag), name: tag } },
            upsert: true
          }
        }))
      );
    }

    response.redirect("/?mode=all");
  } catch (error) {
    next(error);
  }
});

app.get("/articles/:id", async (request, response, next) => {
  try {
    if (!ObjectId.isValid(request.params.id)) {
      response.status(404).send("Статья не найдена");
      return;
    }

    const article = await articlesCollection.findOne({ _id: new ObjectId(request.params.id) });

    if (!article) {
      response.status(404).send("Статья не найдена");
      return;
    }

    response.send(renderArticleDetails(article));
  } catch (error) {
    next(error);
  }
});

app.post("/articles/:id/delete", async (request, response, next) => {
  try {
    if (ObjectId.isValid(request.params.id)) {
      await articlesCollection.deleteOne({ _id: new ObjectId(request.params.id) });
    }

    response.redirect("/?mode=all");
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
  const db = client.db(dbName);
  articlesCollection = db.collection(collectionName);
  tagsCollection = db.collection(tagsCollectionName);

  app.listen(port, () => {
    console.log(`Приложение запущено: http://localhost:${port}`);
    console.log(`База данных: ${dbName}, коллекция ${collectionName}`);
  });
}

start().catch(error => {
  console.error("Не удалось запустить приложение:", error);
  process.exit(1);
});
