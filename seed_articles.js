require("dotenv").config({ quiet: true });

const { MongoClient } = require("mongodb");

const uri = process.env.MONGO_URI || "mongodb://127.0.0.1:27017";
const dbName = process.env.MONGO_DB || "scientific_journal";
const articlesCollectionName = "articles";
const tagsCollectionName = "tags";

const journalTags = [
  { slug: "big-data", name: "большие данные" },
  { slug: "medicine", name: "медицина" },
  { slug: "analytics", name: "аналитика" },
  { slug: "databases", name: "базы данных" },
  { slug: "graphs", name: "графы" },
  { slug: "publications", name: "публикации" },
  { slug: "machine-learning", name: "машинное обучение" },
  { slug: "climate", name: "климат" },
  { slug: "forecasting", name: "прогнозирование" },
  { slug: "archives", name: "архивы" },
  { slug: "metadata", name: "метаданные" },
  { slug: "storage", name: "хранение данных" },
  { slug: "visualization", name: "визуализация" },
  { slug: "experiments", name: "эксперименты" },
  { slug: "web", name: "веб-технологии" }
];

const articles = [
  {
    title: "Модели анализа больших данных в медицинских исследованиях",
    authors: ["Иван Петров", "Анна Соколова"],
    publishedAt: new Date("2026-02-12"),
    content:
      "Статья рассматривает подходы к обработке больших массивов медицинских данных и методы оценки качества моделей.",
    tags: ["большие данные", "медицина", "аналитика"],
    reviews: [
      {
        name: "Мария",
        message: "Материал хорошо структурирован, примеры понятные.",
        rating: 9
      },
      {
        name: "Олег",
        message: "Хотелось бы больше сравнительных таблиц.",
        rating: 7
      }
    ]
  },
  {
    title: "Применение графовых баз данных для научных публикаций",
    authors: ["Сергей Волков"],
    publishedAt: new Date("2026-01-25"),
    content:
      "В работе описаны способы хранения связей между авторами, статьями, ключевыми словами и цитированиями.",
    tags: ["базы данных", "графы", "публикации"],
    reviews: [
      {
        name: "Наталья",
        message: "Полезный обзор предметной области.",
        rating: 8
      }
    ]
  },
  {
    title: "Алгоритмы машинного обучения в прогнозировании климата",
    authors: ["Анна Соколова", "Дмитрий Орлов"],
    publishedAt: new Date("2025-12-18"),
    content:
      "Исследование посвящено использованию регрессионных и ансамблевых моделей для анализа климатических рядов.",
    tags: ["машинное обучение", "климат", "прогнозирование"],
    reviews: [
      {
        name: "Елена",
        message: "Сильная экспериментальная часть.",
        rating: 10
      },
      {
        name: "Павел",
        message: "Некоторые графики требуют пояснений.",
        rating: 8
      }
    ]
  },
  {
    title: "Цифровые архивы и долговременное хранение научных данных",
    authors: ["Ксения Морозова"],
    publishedAt: new Date("2025-11-07"),
    content:
      "Статья анализирует требования к надежному хранению научных наборов данных и метаданных.",
    tags: ["архивы", "метаданные", "хранение данных"],
    reviews: [
      {
        name: "Артем",
        message: "Практическая часть особенно полезна.",
        rating: 9
      }
    ]
  },
  {
    title: "Визуализация результатов вычислительных экспериментов",
    authors: ["Иван Петров", "Лидия Кузнецова"],
    publishedAt: new Date("2026-03-03"),
    content:
      "Рассматриваются принципы построения интерактивных визуализаций для результатов вычислительных экспериментов.",
    tags: ["визуализация", "эксперименты", "веб-технологии"],
    reviews: [
      {
        name: "Светлана",
        message: "Хорошие рекомендации по выбору диаграмм.",
        rating: 9
      },
      {
        name: "Роман",
        message: "Не хватает примеров кода.",
        rating: 6
      }
    ]
  }
];

async function seedArticles() {
  const client = new MongoClient(uri);

  try {
    await client.connect();
    const db = client.db(dbName);
    const articlesCollection = db.collection(articlesCollectionName);
    const tagsCollection = db.collection(tagsCollectionName);

    await tagsCollection.deleteMany({});
    await tagsCollection.insertMany(journalTags);
    await tagsCollection.createIndex({ slug: 1 }, { unique: true });

    await articlesCollection.deleteMany({});
    await articlesCollection.insertMany(articles);
    await articlesCollection.createIndex({ title: "text" });
    await articlesCollection.createIndex({ authors: 1 });
    await articlesCollection.createIndex({ tags: 1 });

    console.log(`Добавлено тегов журнала: ${journalTags.length}`);
    console.log(`Добавлено статей: ${articles.length}`);
    console.log(`База данных: ${dbName}`);
    console.log(`Коллекции: ${tagsCollectionName}, ${articlesCollectionName}`);
  } finally {
    await client.close();
  }
}

seedArticles().catch(error => {
  if (error.code === 13) {
    console.error("MongoDB требует авторизацию.");
    console.error("Создайте файл .env и укажите строку подключения:");
    console.error("MONGO_URI=mongodb://user:password@127.0.0.1:27017/?authSource=admin");
  }

  console.error("Ошибка при заполнении коллекции:", error);
  process.exit(1);
});
