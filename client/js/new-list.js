import { api, getUserId, initNavbar } from "./app.js";

document.addEventListener("DOMContentLoaded", async () => {
  await initNavbar();

  document.getElementById("form").addEventListener("submit", async e => {
    e.preventDefault();
    const btn = e.target.querySelector("button[type=submit]");
    btn.disabled = true;

    try {
      const list = await api("POST", "/lists", {
        userId: getUserId(),
        name: document.getElementById("name").value.trim(),
        description: document.getElementById("description").value.trim(),
      });
      location.href = `/list.html?id=${list._id}`;
    } catch (err) {
      const errEl = document.getElementById("error");
      errEl.textContent = err.message;
      errEl.hidden = false;
      btn.disabled = false;
    }
  });
});
