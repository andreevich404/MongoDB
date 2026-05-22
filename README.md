# 🛒 Shopping List Organizer

[![Node.js](https://img.shields.io/badge/Node.js-v18+-green)](https://nodejs.org/)
[![Express](https://img.shields.io/badge/Express-v4-blue)](https://expressjs.com/)
[![MongoDB](https://img.shields.io/badge/MongoDB-v8+-darkgreen)](https://www.mongodb.com/)
[![License](https://img.shields.io/badge/License-MIT-yellow)](LICENSE)

Веб-приложение для создания, совместного ведения и управления списками покупок с поддержкой ролей, комментариев и фотографий товаров.

**Стек:** Node.js + Express + MongoDB + Mongoose + Vanilla JS

---

## 📋 Содержание

- [Возможности](#возможности)
- [Быстрый старт](#быстрый-старт)
- [Установка](#установка)
- [Структура проекта](#структура-проекта)
- [Предметная область](#предметная-область)
- [Схема данных](#схема-данных)
- [REST API](#rest-api)
- [Примеры запросов MongoDB](#примеры-запросов-mongodb)
- [Требования](#требования)

---

## ✨ Возможности

- 📝 **Создание списков покупок** — каждый пользователь может создавать личные списки
- 👥 **Совместный доступ** — предоставление доступа другим пользователям с разными ролями:
  - 👀 **наблюдатель** — только просмотр
  - ✏️ **редактор** — добавление и удаление товаров
  - 💬 **комментатор** — оставление комментариев без редактирования
- 🛍️ **Управление товарами** — добавление товаров с указанием количества, единицы измерения, категории и фото
- ✅ **Отслеживание статуса** — отметить товар как купленный / вернуть в список
- 💭 **Комментарии** — обсуждение товаров между участниками
- 📊 **Прогресс-бар** — визуализация процента купленных товаров
- 🎨 **Адаптивный дизайн** — работает на мобильных, планшетах и десктопе

---

## 🚀 Быстрый старт

```bash
# 1. Клонируйте репозиторий
git clone <repo-url>
cd MongoDB

# 2. Установите зависимости
pnpm install

# 3. Настройте переменные окружения
cp server/.env.example server/.env
# Отредактируйте server/.env с вашими данными MongoDB

# 4. Наполните базу тестовыми данными
npm run seed

# 5. Запустите приложение
npm start
```

Приложение доступно по адресу: **http://localhost:3000**

### Пример данных после seed

- **5 пользователей** с разными ролями
- **7 списков покупок** с разным уровнем доступа
- **35 товаров** с категориями, статусами и комментариями

---

## 📦 Установка

### Требования

- **Node.js** 18+
- **MongoDB** 5.0+ (локально или Atlas)
- **pnpm** (или npm/yarn)

### Шаги установки

1. **Установите зависимости:**
   ```bash
   pnpm install
   ```

2. **Создайте файл конфигурации:**
   ```bash
   cp server/.env.example server/.env
   ```

3. **Отредактируйте `server/.env`:**
   ```env
   MONGO_URI=mongodb://root:password@127.0.0.1:27017/?authSource=admin
   MONGO_DB=shopping_list
   PORT=3000
   ```

4. **Запустите сервер:**
   ```bash
   npm start
   ```

---

## 📁 Структура проекта

```
.
├── server/
│   ├── index.js              # Express приложение, инициализация
│   ├── .env                  # Переменные окружения (не коммитится)
│   ├── .env.example          # Пример конфигурации
│   ├── models/
│   │   ├── User.js           # Схема пользователя
│   │   ├── List.js           # Схема списка покупок
│   │   └── Item.js           # Схема товара
│   └── routes/
│       ├── users.js          # GET /api/users
│       └── lists.js          # Все маршруты списков и товаров
├── client/
│   ├── index.html            # Главная страница
│   ├── list.html             # Страница списка с товарами
│   ├── new-list.html         # Форма создания списка
│   ├── js/
│   │   ├── app.js            # Общие утилиты и функции
│   │   ├── index.js          # Логика главной страницы
│   │   ├── list.js           # Логика страницы списка
│   │   └── new-list.js       # Логика формы создания
│   └── css/
│       └── style.css         # Стили (CSS Grid, Flexbox, адаптив)
├── scripts/
│   ├── seed.js               # Наполнение БД тестовыми данными
│   └── queries.js            # 10 примеров MongoDB запросов
├── .gitignore
├── .npmrc                    # Конфиг pnpm (hoisting)
├── package.json
└── README.md
```

---

## 🎯 Предметная область

### Описание

Приложение решает задачу совместного планирования покупок в семье, офисе или для мероприятия. Пользователи создают списки, добавляют товары, делятся доступом и отслеживают статус покупок.

### Типичные сценарии

- 👨‍👩‍👧‍👦 **Семейные покупки** — родители и дети видят общий список
- 🏢 **Закупка для офиса** — менеджер добавляет товары, сотрудники их видят
- 🎉 **Подготовка к мероприятию** — несколько организаторов совместно планируют

### Выбор архитектуры БД

Проект использует **три отдельные коллекции**:

| Сущность | Коллекция | Причина |
|----------|-----------|---------|
| Пользователь | `users` | Независимый жизненный цикл, используется в других сущностях |
| Список покупок | `lists` | Самостоятельная операционная единица, связана с пользователем и товарами |
| Товар | `items` | Часто изменяется независимо (статус, комментарии), требует индексов для фильтрации |

**Почему не встраивать товары в список?**
- Документ списка может содержать сотни товаров и превысить лимит 16 МБ MongoDB
- Товар — самостоятельная единица: его статус и комментарии меняются независимо
- Агрегация (подсчёт, фильтрация по категории) эффективнее на отдельной коллекции

**Почему встраивать permissions и comments?**
- Права доступа неотделимы от списка, всегда загружаются вместе
- Комментарий не существует без товара
- Их объём ограничен и не превышает лимит MongoDB

---

## 📊 Схема данных

### users

```javascript
{
  _id: ObjectId,
  name: String,              // "Иван Петров"
  email: String,             // уникальный, для входа
  passwordHash: String,      // bcrypt хэш
  createdAt: Date,           // авто
  updatedAt: Date            // авто
}
```

**Индексы:** `{ email: 1 }` — уникальный

---

### lists

```javascript
{
  _id: ObjectId,
  name: String,              // "Еженедельные покупки"
  description: String,       // опционально
  owner: ObjectId,           // ref: User
  permissions: [
    {
      user: ObjectId,        // ref: User
      role: String           // "viewer" | "editor" | "commenter"
    }
  ],
  createdAt: Date,
  updatedAt: Date
}
```

**Индексы:** `{ owner: 1 }` — для быстрого поиска списков пользователя

**Обоснование полей:**
- `owner` выделен отдельно — владелец имеет все права
- `permissions` встроен — права загружаются всегда с самим списком

---

### items

```javascript
{
  _id: ObjectId,
  list: ObjectId,            // ref: List
  name: String,              // "Молоко"
  quantity: Number,          // 2, мин. 0.01
  unit: String,              // "шт" | "кг" | "л" | "мл" | "уп" | "пачка" | "г"
  category: String,          // enum: "молочные", "овощи", "хлеб", ...
  photoUrl: String,          // URL или пусто
  isPurchased: Boolean,      // false — в списке, true — куплено
  addedBy: ObjectId,         // ref: User
  comments: [
    {
      author: ObjectId,      // ref: User
      text: String,
      createdAt: Date
    }
  ],
  createdAt: Date,
  updatedAt: Date
}
```

**Индексы:** `{ list: 1 }`, `{ list: 1, category: 1 }` — для фильтрации товаров

**Обоснование полей:**
- `category` — enum для консистентности данных
- `comments` встроены — комментарий неотделим от товара

---

## 🔌 REST API

### Пользователи

#### Получить всех пользователей
```
GET /api/users
```

Ответ:
```json
[
  { "_id": "...", "name": "Иван", "email": "ivan@test.com" },
  { "_id": "...", "name": "Мария", "email": "maria@test.com" }
]
```

---

### Списки

#### Получить списки пользователя
```
GET /api/lists?userId=<userId>
```

Возвращает списки, которыми пользователь владеет или к которым имеет доступ.

---

#### Создать список
```
POST /api/lists
Content-Type: application/json

{
  "userId": "...",
  "name": "Еженедельные покупки",
  "description": "Продукты на неделю"
}
```

---

#### Получить список с товарами
```
GET /api/lists/:listId?userId=<userId>
```

Ответ включает список, товары, роль пользователя, категории.

---

#### Удалить список
```
DELETE /api/lists/:listId?userId=<userId>
```

Только владелец может удалить.

---

### Товары

#### Добавить товар в список
```
POST /api/lists/:listId/items
Content-Type: application/json

{
  "userId": "...",
  "name": "Молоко",
  "quantity": 2,
  "unit": "л",
  "category": "молочные",
  "photoUrl": "https://..."
}
```

Только `editor` или `owner` может добавлять.

---

#### Переключить статус товара
```
PATCH /api/lists/:listId/items/:itemId/toggle
Content-Type: application/json

{ "userId": "..." }
```

Возвращает обновленный статус `isPurchased`.

---

#### Удалить товар
```
DELETE /api/lists/:listId/items/:itemId?userId=<userId>
```

Только `editor` или `owner` может удалять.

---

### Комментарии

#### Добавить комментарий к товару
```
POST /api/lists/:listId/items/:itemId/comments
Content-Type: application/json

{
  "userId": "...",
  "text": "Уточнить у поставщика"
}
```

Могут комментировать `commenter`, `editor`, `owner`.

---

### Управление доступом

#### Предоставить доступ пользователю
```
POST /api/lists/:listId/permissions
Content-Type: application/json

{
  "userId": "...",
  "targetUserId": "...",
  "role": "viewer" | "editor" | "commenter"
}
```

Только `owner` может управлять доступом.

---

#### Отозвать доступ
```
DELETE /api/lists/:listId/permissions/:targetUserId?userId=<userId>
```

---

## 📈 Примеры запросов MongoDB

Файл `scripts/queries.js` демонстрирует 10 типичных запросов:

```bash
npm run queries
```

### Примеры

1. **Списки, владельцем которых является пользователь**
   ```javascript
   List.find({ owner: userId })
   ```

2. **Все списки, доступные пользователю**
   ```javascript
   List.find({
     $or: [
       { owner: userId },
       { "permissions.user": userId }
     ]
   })
   ```

3. **Непокупленные товары в списке**
   ```javascript
   Item.find({ list: listId, isPurchased: false })
   ```

4. **Количество купленных и непокупленных товаров по спискам**
   ```javascript
   Item.aggregate([
     { $group: {
         _id: "$list",
         total: { $sum: 1 },
         purchased: { $sum: { $cond: ["$isPurchased", 1, 0] } }
       }
     }
   ])
   ```

5. **Все товары по категориям**
   ```javascript
   Item.find().sort({ category: 1 })
   ```

6. **Товары с комментариями**
   ```javascript
   Item.find({ "comments.0": { $exists: true } })
   ```

7. **Детальный вид списка с товарами и коллаборантами**
   ```javascript
   List.findById(listId)
     .populate("owner", "name email")
     .populate("permissions.user", "name email")
   ```

8. **Топ пользователей по количеству добавленных товаров**
   ```javascript
   Item.aggregate([
     { $group: {
         _id: "$addedBy",
         count: { $sum: 1 }
       }
     },
     { $sort: { count: -1 } },
     { $lookup: {
         from: "users",
         localField: "_id",
         foreignField: "_id",
         as: "user"
       }
     }
   ])
   ```

9. **Полнотекстовый поиск товаров по названию**
   ```javascript
   Item.find({ $text: { $search: "молоко" } })
   ```

10. **Количество товаров по категориям**
    ```javascript
    Item.aggregate([
      { $group: {
          _id: "$category",
          count: { $sum: 1 }
        }
      },
      { $sort: { count: -1 } }
    ])
    ```

---

## 🛠️ Используемые технологии

### Backend
- **Node.js** — среда выполнения
- **Express.js** — веб-фреймворк
- **MongoDB** — документо-ориентированная БД
- **Mongoose** — ODM для MongoDB с валидацией схем

### Frontend
- **HTML5** — разметка
- **CSS3** — стили (Grid, Flexbox, переменные)
- **Vanilla JavaScript** — логика без фреймворков
- **Fetch API** — HTTP запросы

### DevOps
- **pnpm** — менеджер зависимостей
- **Git** — контроль версий

---

## 📋 Требования

- Node.js 18+
- MongoDB 5.0+
- pnpm 8+ (или npm 9+)

---

## 📝 Лицензия

MIT

---

## 👤 Автор

Ivan Andreevich
