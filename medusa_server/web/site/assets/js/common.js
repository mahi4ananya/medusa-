/* Medusa — shared page chrome: theme toggle + reminder badge. */
(function () {
  function getTheme() {
    try {
      return localStorage.getItem("medusa-theme") ||
        (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
    } catch (e) { return "light"; }
  }
  function setTheme(theme) {
    document.documentElement.dataset.theme = theme;
    try { localStorage.setItem("medusa-theme", theme); } catch (e) {}
    const icon = document.querySelector(".theme-toggle .theme-thumb");
    const label = document.querySelector(".theme-toggle span");
    if (icon) icon.innerHTML = theme === "dark" ? ICONS.moon : ICONS.sun;
    if (label) label.textContent = theme === "dark" ? (MedusaI18n.getLang() === "hi" ? "गहरा" : "dark") : (MedusaI18n.getLang() === "hi" ? "हल्का" : "light");
  }

  const ICONS = {
    sun: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',
    moon: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M20 15.4A8.5 8.5 0 0 1 8.6 4a8.5 8.5 0 1 0 11.4 11.4Z"/></svg>',
  };

  document.addEventListener("DOMContentLoaded", () => {
    document.documentElement.dataset.theme = getTheme();
    setTheme(getTheme());
    const btn = document.querySelector(".theme-toggle");
    if (btn) btn.addEventListener("click", () => setTheme(getTheme() === "dark" ? "light" : "dark"));

    const badge = document.querySelector(".nav-badge[data-reminder-count]");
    if (badge && window.MedusaStore) badge.textContent = MedusaStore.getReminders().filter((r) => !r.taken).length;

    document.addEventListener("medusa-lang-changed", () => setTheme(getTheme()));
  });
})();
