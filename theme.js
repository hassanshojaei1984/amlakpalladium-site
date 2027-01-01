(function () {
  "use strict";
  var KEY = "palladium-theme", root = document.documentElement;
  var media = window.matchMedia("(prefers-color-scheme: dark)"), select, choice = "system";
  function read() {
    try { var v = localStorage.getItem(KEY); return v === "light" || v === "dark" ? v : "system"; }
    catch (e) { return "system"; }
  }
  function apply() {
    var theme = choice === "system" ? (media.matches ? "dark" : "light") : choice;
    root.setAttribute("data-theme", theme);
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = theme === "dark" ? "#0d1522" : "#0a1426";
    if (select) select.value = choice;
  }
  choice = read(); apply();
  if (media.addEventListener) media.addEventListener("change", apply); else media.addListener(apply);
  window.addEventListener("storage", function (e) { if (e.key === KEY || e.key === null) { choice = read(); apply(); } });
  document.addEventListener("DOMContentLoaded", function () {
    select = document.createElement("select");
    select.className = "theme-select";
    select.setAttribute("aria-label", "پوسته سایت");
    [["system", "◐ سیستم"], ["light", "☀ روشن"], ["dark", "☾ تیره"]].forEach(function (o) { select.add(new Option(o[1], o[0])); });
    select.addEventListener("change", function () {
      choice = select.value;
      try { if (choice === "system") localStorage.removeItem(KEY); else localStorage.setItem(KEY, choice); } catch (e) {}
      apply();
    });
    var host = document.querySelector(".header-tools") || document.querySelector("header");
    if (host) host.insertBefore(select, host.firstChild);
    else { select.classList.add("floating"); document.body.appendChild(select); }
    apply();
  });
})();
