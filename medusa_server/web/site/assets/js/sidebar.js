/* Sidebar: hover-expand rail on desktop, menu button pins it; drawer on mobile */
(function () {
  var sb = document.querySelector(".sidebar"), body = document.body;
  var btn = document.querySelector(".menu-btn");
  if (!sb || !btn) return;
  var mq = window.matchMedia("(max-width: 980px)");
  var bd = document.createElement("div"); bd.className = "sidebar-backdrop"; body.appendChild(bd);
  try { if (localStorage.getItem("medusa-sidebar") === "pinned") body.classList.add("sidebar-pinned"); } catch (e) {}
  function sync() { btn.setAttribute("aria-expanded", mq.matches ? body.classList.contains("sidebar-open") : body.classList.contains("sidebar-pinned")); }
  btn.addEventListener("click", function () {
    if (mq.matches) body.classList.toggle("sidebar-open");
    else {
      body.classList.toggle("sidebar-pinned");
      try { localStorage.setItem("medusa-sidebar", body.classList.contains("sidebar-pinned") ? "pinned" : ""); } catch (e) {}
    }
    sync();
  });
  bd.addEventListener("click", function () { body.classList.remove("sidebar-open"); sync(); });
  sb.addEventListener("click", function (e) { if (mq.matches && e.target.closest("a")) body.classList.remove("sidebar-open"); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") { body.classList.remove("sidebar-open"); sync(); } });
  sync();
})();
