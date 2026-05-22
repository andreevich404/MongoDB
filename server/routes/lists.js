const { Router } = require("express");
const mongoose = require("mongoose");
const List = require("../models/List");
const Item = require("../models/Item");
const { CATEGORIES } = require("../models/Item");

const router = Router();

function getUserRole(list, userId) {
  const ownerId = list.owner._id ?? list.owner;
  if (ownerId.equals(userId)) return "owner";
  const perm = list.permissions.find(p => (p.user._id ?? p.user).equals(userId));
  return perm?.role ?? null;
}

function toId(str) {
  return mongoose.isValidObjectId(str) ? new mongoose.Types.ObjectId(str) : null;
}

// GET /api/lists?userId=  — списки доступные пользователю + статистика
router.get("/", async (req, res, next) => {
  try {
    const uid = toId(req.query.userId);
    if (!uid) return res.status(400).json({ error: "userId обязателен" });

    const lists = await List.find({
      $or: [{ owner: uid }, { "permissions.user": uid }],
    })
      .populate("owner", "name")
      .sort({ createdAt: -1 });

    const listIds = lists.map(l => l._id);
    const counts = await Item.aggregate([
      { $match: { list: { $in: listIds } } },
      { $group: { _id: "$list", total: { $sum: 1 }, purchased: { $sum: { $cond: ["$isPurchased", 1, 0] } } } },
    ]);
    const countMap = Object.fromEntries(counts.map(c => [c._id.toString(), c]));

    const result = lists.map(l => ({
      _id: l._id,
      name: l.name,
      description: l.description,
      owner: l.owner,
      role: getUserRole(l, uid),
      total: countMap[l._id.toString()]?.total ?? 0,
      purchased: countMap[l._id.toString()]?.purchased ?? 0,
    }));

    res.json(result);
  } catch (err) {
    next(err);
  }
});

// POST /api/lists  — создать список
router.post("/", async (req, res, next) => {
  try {
    const uid = toId(req.body.userId);
    if (!uid) return res.status(400).json({ error: "userId обязателен" });

    const list = await List.create({
      name: String(req.body.name || "").trim(),
      description: String(req.body.description || "").trim(),
      owner: uid,
    });

    res.status(201).json(list);
  } catch (err) {
    next(err);
  }
});

// GET /api/lists/:id?userId=  — список + товары + разрешения
router.get("/:id", async (req, res, next) => {
  try {
    const uid = toId(req.query.userId);
    if (!uid) return res.status(400).json({ error: "userId обязателен" });

    const list = await List.findById(req.params.id)
      .populate("owner", "name email")
      .populate("permissions.user", "name email");

    if (!list) return res.status(404).json({ error: "Список не найден" });

    const role = getUserRole(list, uid);
    if (!role) return res.status(403).json({ error: "Нет доступа" });

    const items = await Item.find({ list: list._id })
      .populate("addedBy", "name")
      .populate("comments.author", "name")
      .sort({ isPurchased: 1, createdAt: -1 });

    res.json({ list, items, role, categories: CATEGORIES });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/lists/:id?userId=  — удалить список
router.delete("/:id", async (req, res, next) => {
  try {
    const uid = toId(req.query.userId);
    const list = await List.findById(req.params.id);
    if (!list) return res.status(404).json({ error: "Список не найден" });
    if (!list.owner.equals(uid)) return res.status(403).json({ error: "Нет прав" });

    await Item.deleteMany({ list: list._id });
    await list.deleteOne();
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

// POST /api/lists/:id/items  — добавить товар
router.post("/:id/items", async (req, res, next) => {
  try {
    const uid = toId(req.body.userId);
    const list = await List.findById(req.params.id);
    if (!list) return res.status(404).json({ error: "Список не найден" });

    const role = getUserRole(list, uid);
    if (role !== "owner" && role !== "editor")
      return res.status(403).json({ error: "Недостаточно прав" });

    const item = await Item.create({
      list: list._id,
      name: String(req.body.name || "").trim(),
      quantity: parseFloat(req.body.quantity) || 1,
      unit: req.body.unit || "шт",
      category: req.body.category,
      photoUrl: String(req.body.photoUrl || "").trim(),
      addedBy: uid,
    });

    await item.populate("addedBy", "name");
    res.status(201).json(item);
  } catch (err) {
    next(err);
  }
});

// PATCH /api/lists/:id/items/:itemId/toggle  — отметить купленным
router.patch("/:id/items/:itemId/toggle", async (req, res, next) => {
  try {
    const item = await Item.findById(req.params.itemId);
    if (!item) return res.status(404).json({ error: "Товар не найден" });

    item.isPurchased = !item.isPurchased;
    await item.save();
    res.json({ isPurchased: item.isPurchased });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/lists/:id/items/:itemId?userId=  — удалить товар
router.delete("/:id/items/:itemId", async (req, res, next) => {
  try {
    const uid = toId(req.query.userId);
    const list = await List.findById(req.params.id);
    if (!list) return res.status(404).json({ error: "Список не найден" });

    const role = getUserRole(list, uid);
    if (role !== "owner" && role !== "editor")
      return res.status(403).json({ error: "Недостаточно прав" });

    await Item.findByIdAndDelete(req.params.itemId);
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

// POST /api/lists/:id/items/:itemId/comments  — добавить комментарий
router.post("/:id/items/:itemId/comments", async (req, res, next) => {
  try {
    const uid = toId(req.body.userId);
    const list = await List.findById(req.params.id);
    if (!list) return res.status(404).json({ error: "Список не найден" });

    const role = getUserRole(list, uid);
    if (!role) return res.status(403).json({ error: "Нет доступа" });

    const text = String(req.body.text || "").trim();
    if (!text) return res.status(400).json({ error: "Текст комментария обязателен" });

    const item = await Item.findByIdAndUpdate(
      req.params.itemId,
      { $push: { comments: { author: uid, text } } },
      { new: true }
    ).populate("comments.author", "name");

    res.json(item.comments.at(-1));
  } catch (err) {
    next(err);
  }
});

// POST /api/lists/:id/permissions  — выдать доступ
router.post("/:id/permissions", async (req, res, next) => {
  try {
    const uid = toId(req.body.userId);
    const list = await List.findById(req.params.id);
    if (!list) return res.status(404).json({ error: "Список не найден" });
    if (!list.owner.equals(uid)) return res.status(403).json({ error: "Нет прав" });

    const targetId = req.body.targetUserId;
    const alreadyHas = list.permissions.some(p => p.user.toString() === targetId);
    if (!alreadyHas) {
      list.permissions.push({ user: targetId, role: req.body.role });
      await list.save();
    }

    await list.populate("permissions.user", "name email");
    res.json(list.permissions);
  } catch (err) {
    next(err);
  }
});

// DELETE /api/lists/:id/permissions/:targetId?userId=  — удалить доступ
router.delete("/:id/permissions/:targetId", async (req, res, next) => {
  try {
    const uid = toId(req.query.userId);
    const list = await List.findById(req.params.id);
    if (!list) return res.status(404).json({ error: "Список не найден" });
    if (!list.owner.equals(uid)) return res.status(403).json({ error: "Нет прав" });

    list.permissions = list.permissions.filter(
      p => !(p.user._id ?? p.user).equals(req.params.targetId)
    );
    await list.save();
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
