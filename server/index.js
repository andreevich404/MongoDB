require("dotenv").config({ path: require("path").join(__dirname, "../.env"), quiet: true });

const path = require("path");
const express = require("express");
const mongoose = require("mongoose");

const app = express();
const PORT = process.env.PORT || 3000;
const MONGO_URI = process.env.MONGO_URI || "mongodb://127.0.0.1:27017";
const DB_NAME = process.env.MONGO_DB || "shopping_list";

app.use(express.json());
app.use(express.static(path.join(__dirname, "../client")));

app.use("/api/users", require("./routes/users"));
app.use("/api/lists", require("./routes/lists"));

app.use((err, req, res, next) => {
  console.error(err);
  res.status(err.status || 500).json({ error: err.message || "Ошибка сервера" });
});

async function start() {
  await mongoose.connect(MONGO_URI, { dbName: DB_NAME });
  console.log(`MongoDB: ${DB_NAME}`);
  app.listen(PORT, () => console.log(`http://localhost:${PORT}`));
}

start().catch(err => { console.error(err); process.exit(1); });
