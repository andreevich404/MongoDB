// ── Пользователь ─────────────────────────────────────────────────────────────
export function getUserId() {
  return localStorage.getItem("userId") || null;
}

export function setUserId(id) {
  localStorage.setItem("userId", id);
}

// ── API-клиент ────────────────────────────────────────────────────────────────
export async function api(method, path, body) {
  const opts = { method, headers: { "Content-Type": "application/json" } };
  if (body) opts.body = JSON.stringify(body);
  const res = await fetch("/api" + path, opts);
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Ошибка запроса");
  return data;
}

// ── Навбар ────────────────────────────────────────────────────────────────────
export async function initNavbar() {
  const users = await api("GET", "/users");
  if (!users.length) return;

  let currentId = getUserId();
  if (!currentId || !users.find(u => u._id === currentId)) {
    currentId = users[0]._id;
    setUserId(currentId);
  }

  const switcher = document.getElementById("user-switcher");
  if (!switcher) return;

  const select = document.createElement("select");
  users.forEach(u => {
    const opt = document.createElement("option");
    opt.value = u._id;
    opt.textContent = u.name;
    if (u._id === currentId) opt.selected = true;
    select.appendChild(opt);
  });

  select.addEventListener("change", () => {
    setUserId(select.value);
    location.reload();
  });

  switcher.appendChild(select);
  return currentId;
}

// ── Утилиты ───────────────────────────────────────────────────────────────────
export function esc(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function roleName(role) {
  return { owner: "владелец", editor: "редактор", viewer: "наблюдатель", commenter: "комментатор" }[role] ?? role;
}

export function roleBadge(role) {
  return { owner: "badge--teal", editor: "badge--blue", viewer: "badge--grey", commenter: "badge--orange" }[role] ?? "badge--grey";
}
