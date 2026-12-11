(function () {
  "use strict";

  const trackedElements = document.querySelectorAll("[data-track-event]");

  trackedElements.forEach(function (el) {
    el.addEventListener("click", function () {
      const eventName = el.getAttribute("data-track-event") || "interaction";
      const eventLabel = el.getAttribute("data-track-label") || "";

      window.palladiumEvents = window.palladiumEvents || [];
      window.palladiumEvents.push({
        event: eventName,
        label: eventLabel,
        timestamp: new Date().toISOString()
      });

      if (typeof window.gtag === "function") {
        window.gtag("event", eventName, {
          event_category: "conversion",
          event_label: eventLabel
        });
      }
    });
  });
})();
