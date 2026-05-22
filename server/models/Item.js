const { Schema, model } = require("mongoose");

const CATEGORIES = [
  "молочные продукты",
  "мясо и птица",
  "овощи",
  "фрукты",
  "хлеб и выпечка",
  "крупы и макароны",
  "напитки",
  "бытовая химия",
  "личная гигиена",
  "замороженные продукты",
  "другое",
];

const commentSchema = new Schema(
  {
    author: { type: Schema.Types.ObjectId, ref: "User", required: true },
    text: { type: String, required: true, trim: true },
  },
  { timestamps: true }
);

const itemSchema = new Schema(
  {
    list: { type: Schema.Types.ObjectId, ref: "List", required: true },
    name: { type: String, required: true, trim: true },
    quantity: { type: Number, required: true, min: 0.01, default: 1 },
    unit: {
      type: String,
      enum: ["шт", "кг", "г", "л", "мл", "уп", "пачка"],
      default: "шт",
    },
    category: { type: String, enum: CATEGORIES, required: true },
    photoUrl: { type: String, trim: true, default: "" },
    isPurchased: { type: Boolean, default: false },
    addedBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
    comments: { type: [commentSchema], default: [] },
  },
  { timestamps: true }
);

module.exports = model("Item", itemSchema);
module.exports.CATEGORIES = CATEGORIES;
