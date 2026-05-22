import { api, getUserId, initNavbar, roleName, roleBadge } from "./app.js";

const listId = new URLSearchParams(location.search).get("id");
let state = { list: null, items: [], role: null, categories: [], userId: null };

// ── Утилиты ───────────────────────────────────────────────────────────────────
function el(tag, props = {}, children = []) {
  const node = document.createElement(tag);
  Object.entries(props).forEach(([k, v]) => {
    if (k === "cls") node.className = v;
    else if (k === "text") node.textContent = v;
    else if (k === "style") Object.assign(node.style, v);
    else if (k.startsWith("on")) node.addEventListener(k.slice(2), v);
    else node.setAttribute(k, v);
  });
  children.forEach(c => c && node.appendChild(typeof c === "string" ? document.createTextNode(c) : c));
  return node;
}

function badge(text, cls) {
  return el("span", { cls: `badge ${cls}`, text });
}

// ── Прогресс-бар ──────────────────────────────────────────────────────────────
function renderProgress() {
  const total = state.items.length;
  const done = state.items.filter(i => i.isPurchased).length;
  const pct = total ? Math.round((done / total) * 100) : 0;

  document.getElementById("progress-text").textContent = `${done} / ${total}`;
  document.getElementById("progress-bar").style.width = `${pct}%`;
  document.getElementById("progress-pct").textContent = `${pct}%`;
}

// ── Один товар ────────────────────────────────────────────────────────────────
function makeItemRow(item) {
  const { list, role, userId } = state;
  const canEdit = role === "owner" || role === "editor";
  const canComment = role === "owner" || role === "editor" || role === "commenter";

  const tr = document.createElement("tr");
  tr.dataset.itemId = item._id;

  // Фото
  const photoTd = document.createElement("td");
  if (item.photoUrl) {
    const img = document.createElement("img");
    img.className = "item-photo";
    img.alt = item.name;
    img.src = item.photoUrl;
    img.addEventListener("error", () => {
      const ph = el("div", { cls: "item-photo-placeholder", text: "🛒" });
      img.replaceWith(ph);
    });
    photoTd.appendChild(img);
  } else {
    photoTd.appendChild(el("div", { cls: "item-photo-placeholder", text: "🛒" }));
  }
  tr.appendChild(photoTd);

  // Название + комментарии
  const nameTd = document.createElement("td");
  const nameSpan = el("span", {
    cls: `item-name${item.isPurchased ? " item-name--purchased" : ""}`,
    text: item.name,
  });
  nameTd.appendChild(nameSpan);

  if (item.comments.length) {
    const commentsDiv = el("div", { cls: "comments" });
    item.comments.forEach(c => {
      const div = document.createElement("div");
      div.className = "comment";
      div.appendChild(el("span", { cls: "comment__author", text: `${c.author.name}: ` }));
      div.appendChild(document.createTextNode(c.text));
      commentsDiv.appendChild(div);
    });
    nameTd.appendChild(commentsDiv);
  }

  if (canComment) {
    const form = el("form", { cls: "comment-form" });
    const input = el("input", { name: "text", placeholder: "Оставить комментарий…" });
    const btn = el("button", { cls: "btn btn--ghost btn--sm", type: "submit", text: "↵" });
    form.append(input, btn);
    form.addEventListener("submit", async e => {
      e.preventDefault();
      const text = input.value.trim();
      if (!text) return;
      try {
        const comment = await api("POST", `/lists/${list._id}/items/${item._id}/comments`, {
          userId, text,
        });
        const div = document.createElement("div");
        div.className = "comment";
        div.appendChild(el("span", { cls: "comment__author", text: `${comment.author.name}: ` }));
        div.appendChild(document.createTextNode(comment.text));
        const commentsDiv = nameTd.querySelector(".comments") || el("div", { cls: "comments" });
        if (!nameTd.querySelector(".comments")) nameTd.insertBefore(commentsDiv, form);
        commentsDiv.appendChild(div);
        input.value = "";
      } catch (err) {
        alert(err.message);
      }
    });
    nameTd.appendChild(form);
  }
  tr.appendChild(nameTd);

  tr.appendChild(el("td", { text: `${item.quantity} ${item.unit}`, style: { whiteSpace: "nowrap" } }));
  tr.appendChild(el("td", {}, [badge(item.category, "badge--grey")]));
  tr.appendChild(el("td", { text: item.addedBy.name, style: { whiteSpace: "nowrap" } }));
  tr.appendChild(el("td", {}, [badge(item.isPurchased ? "куплено" : "в списке", item.isPurchased ? "badge--green" : "badge--blue")]));

  // Кнопки
  const actionsTd = document.createElement("td");
  const row = el("div", { cls: "row", style: { flexWrap: "nowrap" } });

  const toggleBtn = el("button", {
    cls: `btn btn--sm ${item.isPurchased ? "btn--neutral" : "btn--success"}`,
    text: item.isPurchased ? "↩" : "✓",
    title: item.isPurchased ? "Вернуть" : "Отметить купленным",
  });
  toggleBtn.addEventListener("click", async () => {
    try {
      const res = await api("PATCH", `/lists/${list._id}/items/${item._id}/toggle`, { userId });
      item.isPurchased = res.isPurchased;
      const updated = makeItemRow(item);
      tr.replaceWith(updated);
      state.items = state.items.map(i => i._id === item._id ? item : i);
      renderProgress();
    } catch (err) { alert(err.message); }
  });
  row.appendChild(toggleBtn);

  if (canEdit) {
    const delBtn = el("button", { cls: "btn btn--danger btn--sm btn--icon", text: "✕", title: "Удалить" });
    delBtn.addEventListener("click", async () => {
      try {
        await api("DELETE", `/lists/${list._id}/items/${item._id}?userId=${userId}`);
        tr.remove();
        state.items = state.items.filter(i => i._id !== item._id);
        renderProgress();
        if (!state.items.length) renderEmptyItems();
      } catch (err) { alert(err.message); }
    });
    row.appendChild(delBtn);
  }

  actionsTd.appendChild(row);
  tr.appendChild(actionsTd);

  return tr;
}

function renderEmptyItems() {
  const tbody = document.getElementById("items-tbody");
  tbody.textContent = "";
  const tr = document.createElement("tr");
  const td = document.createElement("td");
  td.colSpan = 7;
  td.className = "empty-state";
  td.style.padding = "32px";
  td.textContent = "Список пустой. Добавьте первый товар.";
  tr.appendChild(td);
  tbody.appendChild(tr);
}

function renderItems() {
  const tbody = document.getElementById("items-tbody");
  tbody.textContent = "";
  if (!state.items.length) { renderEmptyItems(); return; }
  state.items.forEach(item => tbody.appendChild(makeItemRow(item)));
}

// ── Форма добавления товара ───────────────────────────────────────────────────
function initAddItemForm() {
  const form = document.getElementById("add-item-form");
  if (!form) return;

  const select = document.getElementById("category-select");
  state.categories.forEach(c => {
    select.appendChild(el("option", { value: c, text: c }));
  });

  form.addEventListener("submit", async e => {
    e.preventDefault();
    const btn = form.querySelector("button[type=submit]");
    btn.disabled = true;
    try {
      const item = await api("POST", `/lists/${listId}/items`, {
        userId: state.userId,
        name: form.name.value.trim(),
        quantity: form.quantity.value,
        unit: form.unit.value,
        category: form.category.value,
        photoUrl: form.photoUrl.value.trim(),
      });
      state.items.unshift(item);
      const tbody = document.getElementById("items-tbody");
      const emptyRow = tbody.querySelector("td[colspan]");
      if (emptyRow) tbody.textContent = "";
      tbody.insertBefore(makeItemRow(item), tbody.firstChild);
      renderProgress();
      form.reset();
      document.getElementById("category-select").value = state.categories[0];
    } catch (err) {
      alert(err.message);
    } finally {
      btn.disabled = false;
    }
  });
}

// ── Управление доступом ───────────────────────────────────────────────────────
function makePermRow(p, list, userId) {
  const roleNames = { viewer: "наблюдатель", editor: "редактор", commenter: "комментатор" };
  const roleBadges = { viewer: "badge--grey", editor: "badge--blue", commenter: "badge--orange" };

  const tr = document.createElement("tr");
  tr.appendChild(el("td", {}, [el("strong", { text: p.user.name })]));
  tr.appendChild(el("td", { text: p.user.email, style: { color: "var(--text-muted)", fontSize: "13px" } }));
  tr.appendChild(el("td", {}, [badge(roleNames[p.role], roleBadges[p.role])]));

  const td = document.createElement("td");
  const delBtn = el("button", { cls: "btn btn--danger btn--sm", text: "Удалить" });
  delBtn.addEventListener("click", async () => {
    try {
      await api("DELETE", `/lists/${list._id}/permissions/${p.user._id}?userId=${userId}`);
      tr.remove();
    } catch (err) { alert(err.message); }
  });
  td.appendChild(delBtn);
  tr.appendChild(td);
  return tr;
}

function initPermissions(list, allUsers) {
  const section = document.getElementById("permissions-section");
  if (!section) return;

  const tbody = document.getElementById("perm-tbody");
  list.permissions.forEach(p => tbody.appendChild(makePermRow(p, list, state.userId)));

  const permittedIds = new Set([list.owner._id, ...list.permissions.map(p => p.user._id)]);
  const available = allUsers.filter(u => !permittedIds.has(u._id));

  const userSelect = document.getElementById("perm-user-select");
  if (available.length) {
    available.forEach(u => {
      const opt = el("option", { value: u._id, text: `${u.name} (${u.email})` });
      userSelect.appendChild(opt);
    });
  } else {
    document.getElementById("perm-form").hidden = true;
    document.getElementById("perm-all-added").hidden = false;
  }

  document.getElementById("perm-form").addEventListener("submit", async e => {
    e.preventDefault();
    try {
      const permissions = await api("POST", `/lists/${list._id}/permissions`, {
        userId: state.userId,
        targetUserId: userSelect.value,
        role: document.getElementById("perm-role-select").value,
      });
      const lastPerm = permissions.at(-1);
      tbody.appendChild(makePermRow(lastPerm, list, state.userId));
      const opt = userSelect.querySelector(`option[value="${lastPerm.user._id}"]`);
      opt?.remove();
      if (!userSelect.options.length) {
        document.getElementById("perm-form").hidden = true;
        document.getElementById("perm-all-added").hidden = false;
      }
    } catch (err) { alert(err.message); }
  });
}

// ── Главная функция загрузки ──────────────────────────────────────────────────
async function loadList() {
  if (!listId) { location.href = "/index.html"; return; }

  const userId = getUserId();
  state.userId = userId;

  try {
    const [data, allUsers] = await Promise.all([
      api("GET", `/lists/${listId}?userId=${userId}`),
      api("GET", "/users"),
    ]);

    state.list = data.list;
    state.items = data.items;
    state.role = data.role;
    state.categories = data.categories;

    // Шапка
    document.getElementById("list-title").textContent = data.list.name;
    document.getElementById("list-desc").textContent = data.list.description || "";
    document.getElementById("list-owner").textContent = data.list.owner.name;
    document.getElementById("list-role").textContent = roleName(data.role);

    // Форма добавления (только для editor/owner)
    const canEdit = data.role === "owner" || data.role === "editor";
    if (canEdit) {
      document.getElementById("add-item-section").hidden = false;
      initAddItemForm();
    }

    // Товары
    renderProgress();
    renderItems();

    // Разрешения (только owner)
    if (data.role === "owner") {
      document.getElementById("permissions-section").hidden = false;
      initPermissions(data.list, allUsers);
    }
  } catch (err) {
    document.getElementById("content").textContent = `Ошибка: ${err.message}`;
  }
}

document.addEventListener("DOMContentLoaded", async () => {
  await initNavbar();
  await loadList();
});
