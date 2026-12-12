(function () {
  "use strict";

  // Mobile navigation toggle
  const toggle = document.querySelector(".menu-toggle");
  const nav = document.querySelector(".nav");

  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      const isOpen = toggle.getAttribute("aria-expanded") === "true";
      toggle.setAttribute("aria-expanded", String(!isOpen));
      nav.classList.toggle("is-open", !isOpen);
    });

    nav.querySelectorAll("a").forEach(function (link) {
      link.addEventListener("click", function () {
        toggle.setAttribute("aria-expanded", "false");
        nav.classList.remove("is-open");
      });
    });

    document.addEventListener("click", function (event) {
      if (
        nav.classList.contains("is-open") &&
        event.target instanceof Element &&
        !nav.contains(event.target) &&
        !toggle.contains(event.target)
      ) {
        toggle.setAttribute("aria-expanded", "false");
        nav.classList.remove("is-open");
      }
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && nav.classList.contains("is-open")) {
        toggle.setAttribute("aria-expanded", "false");
        nav.classList.remove("is-open");
        toggle.focus();
      }
    });
  }

  // Dynamic footer year
  const yearEl = document.getElementById("year");
  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }

  // Interaction tracking (bounded in-memory array + optional gtag if installed)
  document.addEventListener("click", function (event) {
    const target =
      event.target instanceof Element
        ? event.target.closest("[data-track-event]")
        : null;
    if (!target) return;

    const eventName = target.getAttribute("data-track-event") || "interaction";
    const eventLabel = target.getAttribute("data-track-label") || target.textContent.trim();

    window.palladiumEvents = window.palladiumEvents || [];
    window.palladiumEvents.push({
      event: eventName,
      label: eventLabel,
      page: window.location.pathname,
      timestamp: new Date().toISOString()
    });
    if (window.palladiumEvents.length > 50) {
      window.palladiumEvents.shift();
    }

    if (typeof window.gtag === "function") {
      window.gtag("event", eventName, {
        event_category: "engagement",
        event_label: eventLabel
      });
    }
  });
})();
