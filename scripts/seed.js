require("dotenv").config({ path: require("path").join(__dirname, "../server/.env"), quiet: true });

const mongoose = require("mongoose");
const User = require("../server/models/User");
const List = require("../server/models/List");
const Item = require("../server/models/Item");

const MONGO_URI = process.env.MONGO_URI || "mongodb://127.0.0.1:27017";
const DB_NAME = process.env.MONGO_DB || "shopping_list";

async function seed() {
  await mongoose.connect(MONGO_URI, { dbName: DB_NAME });
  console.log("Подключено к MongoDB");

  await User.deleteMany({});
  await List.deleteMany({});
  await Item.deleteMany({});
  console.log("Старые данные удалены");

  // ── Пользователи ────────────────────────────────────────────────────────────
  const [anna, boris, vera, grigoriy, darya] = await User.insertMany([
    {
      name: "Анна Смирнова",
      email: "anna@example.com",
      passwordHash: "hash_anna_123",
    },
    {
      name: "Борис Козлов",
      email: "boris@example.com",
      passwordHash: "hash_boris_456",
    },
    {
      name: "Вера Новикова",
      email: "vera@example.com",
      passwordHash: "hash_vera_789",
    },
    {
      name: "Григорий Федоров",
      email: "grigory@example.com",
      passwordHash: "hash_grigory_321",
    },
    {
      name: "Дарья Орлова",
      email: "darya@example.com",
      passwordHash: "hash_darya_654",
    },
  ]);
  console.log("Создано 5 пользователей");

  // ── Списки покупок ───────────────────────────────────────────────────────────
  const [weeklyList, partyList, dacha, healthyList, cleaningList, babyList, officeList] =
    await List.insertMany([
      {
        name: "Еженедельные покупки",
        description: "Стандартный недельный набор продуктов для семьи",
        owner: anna._id,
        permissions: [
          { user: boris._id, role: "editor" },
          { user: vera._id, role: "viewer" },
        ],
      },
      {
        name: "День рождения Бориса",
        description: "Продукты и товары для праздника 15 июня",
        owner: boris._id,
        permissions: [
          { user: anna._id, role: "editor" },
          { user: vera._id, role: "commenter" },
          { user: darya._id, role: "editor" },
        ],
      },
      {
        name: "На дачу",
        description: "Список покупок для поездки на дачу в выходные",
        owner: grigoriy._id,
        permissions: [{ user: vera._id, role: "editor" }],
      },
      {
        name: "Здоровое питание",
        description: "Продукты для правильного рациона на неделю",
        owner: vera._id,
        permissions: [{ user: anna._id, role: "commenter" }],
      },
      {
        name: "Уборка и чистящие средства",
        description: "Бытовая химия для ежемесячной закупки",
        owner: darya._id,
        permissions: [{ user: grigoriy._id, role: "viewer" }],
      },
      {
        name: "Для малыша",
        description: "Товары для ребёнка на месяц",
        owner: anna._id,
        permissions: [
          { user: boris._id, role: "viewer" },
          { user: darya._id, role: "commenter" },
        ],
      },
      {
        name: "Офисная кухня",
        description: "Закупка продуктов для офисной кухни раз в две недели",
        owner: boris._id,
        permissions: [
          { user: anna._id, role: "editor" },
          { user: grigoriy._id, role: "editor" },
          { user: vera._id, role: "editor" },
        ],
      },
    ]);
  console.log("Создано 7 списков");

  // ── Товары ───────────────────────────────────────────────────────────────────
  await Item.insertMany([
    // Еженедельные покупки (anna)
    {
      list: weeklyList._id,
      name: "Молоко 3.2%",
      quantity: 2,
      unit: "л",
      category: "молочные продукты",
      photoUrl: "https://placehold.co/80x80?text=Молоко",
      isPurchased: true,
      addedBy: anna._id,
      comments: [
        { author: boris._id, text: "Берём Простоквашино, оно свежее", createdAt: new Date() },
      ],
    },
    {
      list: weeklyList._id,
      name: "Куриная грудка",
      quantity: 1.5,
      unit: "кг",
      category: "мясо и птица",
      isPurchased: false,
      addedBy: boris._id,
    },
    {
      list: weeklyList._id,
      name: "Гречка",
      quantity: 2,
      unit: "уп",
      category: "крупы и макароны",
      isPurchased: false,
      addedBy: anna._id,
    },
    {
      list: weeklyList._id,
      name: "Помидоры",
      quantity: 1,
      unit: "кг",
      category: "овощи",
      isPurchased: true,
      addedBy: anna._id,
    },
    {
      list: weeklyList._id,
      name: "Батон нарезной",
      quantity: 2,
      unit: "шт",
      category: "хлеб и выпечка",
      isPurchased: false,
      addedBy: boris._id,
    },
    {
      list: weeklyList._id,
      name: "Апельсиновый сок",
      quantity: 1,
      unit: "л",
      category: "напитки",
      isPurchased: false,
      addedBy: anna._id,
      comments: [
        { author: vera._id, text: "Без сахара, пожалуйста", createdAt: new Date() },
      ],
    },

    // День рождения (boris)
    {
      list: partyList._id,
      name: "Торт Наполеон",
      quantity: 1,
      unit: "шт",
      category: "хлеб и выпечка",
      isPurchased: false,
      addedBy: boris._id,
      comments: [
        { author: anna._id, text: "Можно заказать в кондитерской у метро", createdAt: new Date() },
        { author: darya._id, text: "Договорилась — заберём завтра", createdAt: new Date() },
      ],
    },
    {
      list: partyList._id,
      name: "Шампанское",
      quantity: 3,
      unit: "шт",
      category: "напитки",
      isPurchased: true,
      addedBy: anna._id,
    },
    {
      list: partyList._id,
      name: "Сыр Пармезан",
      quantity: 300,
      unit: "г",
      category: "молочные продукты",
      isPurchased: false,
      addedBy: darya._id,
    },
    {
      list: partyList._id,
      name: "Клубника",
      quantity: 1,
      unit: "кг",
      category: "фрукты",
      isPurchased: false,
      addedBy: anna._id,
    },
    {
      list: partyList._id,
      name: "Одноразовые тарелки",
      quantity: 50,
      unit: "шт",
      category: "бытовая химия",
      isPurchased: false,
      addedBy: boris._id,
    },

    // На дачу (grigoriy)
    {
      list: dacha._id,
      name: "Картофель",
      quantity: 5,
      unit: "кг",
      category: "овощи",
      isPurchased: false,
      addedBy: grigoriy._id,
    },
    {
      list: dacha._id,
      name: "Уголь для мангала",
      quantity: 3,
      unit: "уп",
      category: "другое",
      isPurchased: true,
      addedBy: grigoriy._id,
    },
    {
      list: dacha._id,
      name: "Свиные рёбра",
      quantity: 2,
      unit: "кг",
      category: "мясо и птица",
      isPurchased: false,
      addedBy: vera._id,
    },
    {
      list: dacha._id,
      name: "Минеральная вода",
      quantity: 6,
      unit: "л",
      category: "напитки",
      isPurchased: false,
      addedBy: grigoriy._id,
    },
    {
      list: dacha._id,
      name: "Огурцы",
      quantity: 2,
      unit: "кг",
      category: "овощи",
      isPurchased: false,
      addedBy: vera._id,
    },

    // Здоровое питание (vera)
    {
      list: healthyList._id,
      name: "Греческий йогурт",
      quantity: 5,
      unit: "шт",
      category: "молочные продукты",
      isPurchased: false,
      addedBy: vera._id,
      comments: [
        { author: anna._id, text: "Обязательно без добавок", createdAt: new Date() },
      ],
    },
    {
      list: healthyList._id,
      name: "Авокадо",
      quantity: 4,
      unit: "шт",
      category: "фрукты",
      isPurchased: true,
      addedBy: vera._id,
    },
    {
      list: healthyList._id,
      name: "Куриное филе",
      quantity: 2,
      unit: "кг",
      category: "мясо и птица",
      isPurchased: false,
      addedBy: vera._id,
    },
    {
      list: healthyList._id,
      name: "Овсянка крупная",
      quantity: 1,
      unit: "кг",
      category: "крупы и макароны",
      isPurchased: false,
      addedBy: vera._id,
    },
    {
      list: healthyList._id,
      name: "Шпинат замороженный",
      quantity: 2,
      unit: "уп",
      category: "замороженные продукты",
      isPurchased: false,
      addedBy: vera._id,
    },

    // Бытовая химия (darya)
    {
      list: cleaningList._id,
      name: "Порошок Tide",
      quantity: 2,
      unit: "уп",
      category: "бытовая химия",
      isPurchased: false,
      addedBy: darya._id,
    },
    {
      list: cleaningList._id,
      name: "Средство для мытья посуды",
      quantity: 3,
      unit: "шт",
      category: "бытовая химия",
      isPurchased: true,
      addedBy: darya._id,
    },
    {
      list: cleaningList._id,
      name: "Губки кухонные",
      quantity: 10,
      unit: "шт",
      category: "бытовая химия",
      isPurchased: false,
      addedBy: darya._id,
    },
    {
      list: cleaningList._id,
      name: "Туалетная бумага",
      quantity: 12,
      unit: "шт",
      category: "личная гигиена",
      isPurchased: false,
      addedBy: darya._id,
    },
    {
      list: cleaningList._id,
      name: "Освежитель воздуха",
      quantity: 2,
      unit: "шт",
      category: "бытовая химия",
      isPurchased: false,
      addedBy: grigoriy._id,
    },

    // Для малыша (anna)
    {
      list: babyList._id,
      name: "Подгузники Pampers р.3",
      quantity: 2,
      unit: "уп",
      category: "личная гигиена",
      isPurchased: true,
      addedBy: anna._id,
    },
    {
      list: babyList._id,
      name: "Детское пюре яблоко",
      quantity: 10,
      unit: "шт",
      category: "другое",
      isPurchased: false,
      addedBy: anna._id,
      comments: [
        { author: darya._id, text: "Попробуйте Фрутоняня — у них натуральный состав", createdAt: new Date() },
      ],
    },
    {
      list: babyList._id,
      name: "Детская смесь NAN 2",
      quantity: 1,
      unit: "уп",
      category: "другое",
      isPurchased: false,
      addedBy: anna._id,
    },
    {
      list: babyList._id,
      name: "Влажные салфетки",
      quantity: 5,
      unit: "уп",
      category: "личная гигиена",
      isPurchased: false,
      addedBy: anna._id,
    },
    {
      list: babyList._id,
      name: "Детский шампунь",
      quantity: 1,
      unit: "шт",
      category: "личная гигиена",
      isPurchased: false,
      addedBy: anna._id,
    },

    // Офисная кухня (boris)
    {
      list: officeList._id,
      name: "Кофе Jacobs",
      quantity: 2,
      unit: "уп",
      category: "напитки",
      isPurchased: false,
      addedBy: boris._id,
    },
    {
      list: officeList._id,
      name: "Сахар",
      quantity: 1,
      unit: "кг",
      category: "другое",
      isPurchased: true,
      addedBy: anna._id,
    },
    {
      list: officeList._id,
      name: "Чай Lipton",
      quantity: 3,
      unit: "уп",
      category: "напитки",
      isPurchased: false,
      addedBy: grigoriy._id,
    },
    {
      list: officeList._id,
      name: "Печенье",
      quantity: 5,
      unit: "уп",
      category: "хлеб и выпечка",
      isPurchased: false,
      addedBy: vera._id,
    },
    {
      list: officeList._id,
      name: "Одноразовые стаканчики",
      quantity: 100,
      unit: "шт",
      category: "бытовая химия",
      isPurchased: false,
      addedBy: boris._id,
    },
  ]);
  console.log("Создано 35 товаров");

  console.log("\nБаза данных успешно наполнена!");
  console.log(`URI: ${MONGO_URI}/${DB_NAME}`);

  await mongoose.disconnect();
}

seed().catch(error => {
  console.error("Ошибка наполнения:", error);
  process.exit(1);
});
