/**
 * Демонстрация 10 характерных запросов к БД «Организатор списков покупок».
 * Запустить: node queries.js
 */
require("dotenv").config({ path: require("path").join(__dirname, "../server/.env"), quiet: true });

const mongoose = require("mongoose");
const User = require("../server/models/User");
const List = require("../server/models/List");
const Item = require("../server/models/Item");

const MONGO_URI = process.env.MONGO_URI || "mongodb://127.0.0.1:27017";
const DB_NAME = process.env.MONGO_DB || "shopping_list";

function sep(title) {
  console.log(`\n${"─".repeat(60)}`);
  console.log(`▶  ${title}`);
  console.log("─".repeat(60));
}

async function run() {
  await mongoose.connect(MONGO_URI, { dbName: DB_NAME });

  // ── 1. Все списки, которыми владеет конкретный пользователь ─────────────────
  sep("1. Все списки Анны (owner)");
  const anna = await User.findOne({ email: "anna@example.com" });
  const annaLists = await List.find({ owner: anna._id }).populate("owner", "name");
  annaLists.forEach(l => console.log(` • ${l.name} (владелец: ${l.owner.name})`));

  // ── 2. Все списки, к которым пользователь имеет любой доступ ────────────────
  sep("2. Все списки, доступные Борису (владелец или соучастник)");
  const boris = await User.findOne({ email: "boris@example.com" });
  const borisLists = await List.find({
    $or: [
      { owner: boris._id },
      { "permissions.user": boris._id },
    ],
  }).populate("owner", "name");
  borisLists.forEach(l => {
    const role = l.owner._id.equals(boris._id)
      ? "владелец"
      : l.permissions.find(p => p.user.equals(boris._id))?.role;
    console.log(` • ${l.name} [${role}]`);
  });

  // ── 3. Все невыкупленные товары в конкретном списке ──────────────────────────
  sep("3. Невыкупленные товары в «Еженедельных покупках»");
  const weeklyList = await List.findOne({ name: "Еженедельные покупки" });
  const pending = await Item.find({ list: weeklyList._id, isPurchased: false })
    .populate("addedBy", "name")
    .sort("name");
  pending.forEach(i =>
    console.log(` • ${i.name} — ${i.quantity} ${i.unit} (добавил: ${i.addedBy.name})`)
  );

  // ── 4. Количество купленных и некупленных товаров по спискам ─────────────────
  sep("4. Статистика купленных/некупленных по каждому списку");
  const stats = await Item.aggregate([
    {
      $group: {
        _id: { list: "$list", isPurchased: "$isPurchased" },
        count: { $sum: 1 },
      },
    },
    {
      $group: {
        _id: "$_id.list",
        purchased: {
          $sum: { $cond: ["$_id.isPurchased", "$count", 0] },
        },
        pending: {
          $sum: { $cond: ["$_id.isPurchased", 0, "$count"] },
        },
      },
    },
    { $sort: { pending: -1 } },
  ]);
  const listNames = await List.find({ _id: { $in: stats.map(s => s._id) } }, "name");
  const nameMap = Object.fromEntries(listNames.map(l => [l._id.toString(), l.name]));
  stats.forEach(s =>
    console.log(` • ${nameMap[s._id.toString()]} — куплено: ${s.purchased}, осталось: ${s.pending}`)
  );

  // ── 5. Товары по категории «напитки» во всех списках ────────────────────────
  sep("5. Все товары категории «напитки» (во всех списках)");
  const drinks = await Item.find({ category: "напитки" })
    .populate("list", "name")
    .sort("name");
  drinks.forEach(i =>
    console.log(` • ${i.name} — ${i.quantity} ${i.unit} [список: ${i.list.name}]`)
  );

  // ── 6. Товары с комментариями (хотя бы один) ────────────────────────────────
  sep("6. Товары, к которым оставлены комментарии");
  const commented = await Item.find({ "comments.0": { $exists: true } })
    .populate("list", "name")
    .sort("name");
  commented.forEach(i =>
    console.log(` • ${i.name} [${i.list.name}] — комментариев: ${i.comments.length}`)
  );

  // ── 7. Полный список (товары + список) по id с populated данными ─────────────
  sep("7. Детальный просмотр «День рождения Бориса» с товарами");
  const partyList = await List.findOne({ name: "День рождения Бориса" })
    .populate("owner", "name")
    .populate("permissions.user", "name");
  const partyItems = await Item.find({ list: partyList._id })
    .populate("addedBy", "name")
    .populate("comments.author", "name");
  console.log(` Список: ${partyList.name} (владелец: ${partyList.owner.name})`);
  console.log(` Участники:`);
  partyList.permissions.forEach(p =>
    console.log(`   - ${p.user.name} [${p.role}]`)
  );
  console.log(` Товары:`);
  partyItems.forEach(i => {
    console.log(`   • ${i.name} — ${i.quantity} ${i.unit} (${i.isPurchased ? "куплено" : "не куплено"})`);
    i.comments.forEach(c => console.log(`       💬 ${c.author.name}: ${c.text}`));
  });

  // ── 8. Пользователи, добавившие больше всего товаров ────────────────────────
  sep("8. Топ пользователей по количеству добавленных товаров");
  const topAdders = await Item.aggregate([
    { $group: { _id: "$addedBy", itemCount: { $sum: 1 } } },
    { $sort: { itemCount: -1 } },
    {
      $lookup: {
        from: "users",
        localField: "_id",
        foreignField: "_id",
        as: "user",
      },
    },
    { $unwind: "$user" },
    { $project: { name: "$user.name", itemCount: 1 } },
  ]);
  topAdders.forEach((u, i) =>
    console.log(` ${i + 1}. ${u.name} — ${u.itemCount} товаров`)
  );

  // ── 9. Поиск товаров по части названия (case-insensitive) ───────────────────
  sep("9. Поиск товаров по части названия «молоко»");
  const searchResults = await Item.find({
    name: { $regex: "молоко", $options: "i" },
  }).populate("list", "name");
  if (searchResults.length) {
    searchResults.forEach(i =>
      console.log(` • ${i.name} [${i.list.name}]`)
    );
  } else {
    console.log(" Ничего не найдено");
  }

  // ── 10. Сводка: количество товаров по категориям во всех списках ─────────────
  sep("10. Итоговое количество товаров по категориям");
  const byCat = await Item.aggregate([
    { $group: { _id: "$category", total: { $sum: 1 }, purchased: { $sum: { $cond: ["$isPurchased", 1, 0] } } } },
    { $sort: { total: -1 } },
  ]);
  byCat.forEach(c =>
    console.log(` • ${c._id}: всего ${c.total}, куплено ${c.purchased}`)
  );

  await mongoose.disconnect();
  console.log("\nВыполнение запросов завершено.");
}

run().catch(error => {
  console.error("Ошибка:", error);
  process.exit(1);
});
