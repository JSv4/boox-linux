"use strict";
const api = globalThis.browser ?? globalThis.chrome;
(async () => {
  const [tab] = await api.tabs.query({ active: true, currentWindow: true });
  let host = "";
  try { host = new URL(tab.url).hostname; } catch { /* a browser page */ }
  const settings = await api.storage.local.get({ sites: {}, everyScreen: false });
  const buttons = [...document.querySelectorAll("button")], every = document.getElementById("every");
  const show = () => buttons.forEach((b) => b.setAttribute("aria-pressed", String((settings.sites[host] ?? "clean") === b.dataset.mode)));
  document.getElementById("site").textContent = host || "Not available on this page";
  every.checked = settings.everyScreen;
  every.addEventListener("change", () => api.storage.local.set({ everyScreen: every.checked }));
  for (const b of buttons) {
    b.disabled = !host;
    b.addEventListener("click", async () => {
      if (b.dataset.mode === "clean") delete settings.sites[host]; else settings.sites[host] = b.dataset.mode;
      await api.storage.local.set({ sites: settings.sites });
      show();
    });
  }
  show();
})();
