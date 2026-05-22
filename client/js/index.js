import { api, getUserId, initNavbar, roleName, roleBadge } from "./app.js";

function makeListCard(list, userId) {
  const percent = list.total ? Math.round((list.purchased / list.total) * 100) : 0;

  const card = document.createElement("div");
  card.className = "card list-card";

  // Название
  const nameLink = document.createElement("a");
  nameLink.className = "list-card__name";
  nameLink.href = `/list.html?id=${list._id}`;
  nameLink.textContent = list.name;
  card.appendChild(nameLink);

  // Описание
  if (list.description) {
    const desc = document.createElement("p");
    desc.style.cssText = "font-size:13px;color:var(--text-muted);margin-top:4px;";
    desc.textContent = list.description;
    card.appendChild(desc);
  }

  // Мета (роль + владелец)
  const meta = document.createElement("div");
  meta.className = "list-card__meta";
  const roleBadgeEl = document.createElement("span");
  roleBadgeEl.className = `badge ${roleBadge(list.role)}`;
  roleBadgeEl.textContent = roleName(list.role);
  meta.appendChild(roleBadgeEl);
  if (list.role !== "owner") {
    const ownerSpan = document.createElement("span");
    ownerSpan.textContent = `• ${list.owner.name}`;
    meta.appendChild(ownerSpan);
  }
  card.appendChild(meta);

  // Прогресс
  const progressWrap = document.createElement("div");
  const progressRow = document.createElement("div");
  progressRow.className = "progress-row";
  progressRow.style.marginBottom = "4px";
  const progressBar = document.createElement("div");
  progressBar.className = "progress";
  const bar = document.createElement("div");
  bar.className = "progress__bar";
  bar.style.width = `${percent}%`;
  progressBar.appendChild(bar);
  const label = document.createElement("span");
  label.className = "progress-label";
  label.textContent = `${list.purchased}/${list.total}`;
  progressRow.appendChild(progressBar);
  progressRow.appendChild(label);
  const percentText = document.createElement("p");
  percentText.style.cssText = "font-size:12px;color:var(--text-muted);";
  percentText.textContent = `${percent}% куплено`;
  progressWrap.appendChild(progressRow);
  progressWrap.appendChild(percentText);
  card.appendChild(progressWrap);

  // Футер
  const footer = document.createElement("div");
  footer.className = "list-card__footer";
  const openBtn = document.createElement("a");
  openBtn.className = "btn btn--ghost btn--sm";
  openBtn.href = `/list.html?id=${list._id}`;
  openBtn.textContent = "Открыть →";
  footer.appendChild(openBtn);
  if (list.role === "owner") {
    const delBtn = document.createElement("button");
    delBtn.className = "btn btn--danger btn--sm";
    delBtn.textContent = "Удалить";
    delBtn.addEventListener("click", async () => {
      if (!confirm(`Удалить список «${list.name}»?`)) return;
      try {
        await api("DELETE", `/lists/${list._id}?userId=${userId}`);
        card.remove();
        const grid = document.getElementById("lists-grid");
        if (!grid?.children.length) renderEmpty();
      } catch (err) {
        alert(err.message);
      }
    });
    footer.appendChild(delBtn);
  }
  card.appendChild(footer);

  return card;
}

function renderEmpty() {
  const content = document.getElementById("content");
  content.textContent = "";
  const box = document.createElement("div");
  box.className = "card card--pad empty-state";
  const icon = document.createElement("div");
  icon.className = "empty-state__icon";
  icon.textContent = "📋";
  const title = document.createElement("div");
  title.className = "empty-state__title";
  title.textContent = "Списков пока нет";
  const hint = document.createElement("p");
  hint.textContent = "Создайте первый список, чтобы начать планировать покупки";
  const link = document.createElement("a");
  link.className = "btn btn--primary";
  link.href = "/new-list.html";
  link.style.marginTop = "12px";
  link.textContent = "Создать список";
  box.append(icon, title, hint, link);
  content.appendChild(box);
}

async function loadLists() {
  const userId = getUserId();
  const content = document.getElementById("content");

  try {
    const lists = await api("GET", `/lists?userId=${userId}`);

    if (!lists.length) { renderEmpty(); return; }

    content.textContent = "";
    const grid = document.createElement("div");
    grid.className = "lists-grid";
    grid.id = "lists-grid";
    lists.forEach(list => grid.appendChild(makeListCard(list, userId)));
    content.appendChild(grid);
  } catch (err) {
    content.textContent = `Ошибка: ${err.message}`;
  }
}

document.addEventListener("DOMContentLoaded", async () => {
  await initNavbar();
  await loadLists();
});
