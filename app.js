(function () {
  "use strict";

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

  const yearEl = document.getElementById("year");
  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }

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

  document.addEventListener("click", function (event) {
    const btn =
      event.target instanceof Element
        ? event.target.closest("[data-copy-text]")
        : null;
    if (!btn) return;

    const textToCopy = btn.getAttribute("data-copy-text") || "";
    const feedbackText = btn.getAttribute("data-copy-feedback") || "کپی شد";
    const container = btn.closest(".contact-item") || document.body;
    const statusEl = container.querySelector(".copy-status");

    const showFeedback = function (msg) {
      if (statusEl) {
        statusEl.textContent = msg;
      }
    };

    if (!textToCopy) return;

    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      navigator.clipboard
        .writeText(textToCopy)
        .then(function () {
          showFeedback(feedbackText);
        })
        .catch(function () {
          showFeedback("امکان کپی خودکار نبود؛ لطفاً دستی کپی کنید.");
        });
    } else {
      showFeedback("امکان کپی خودکار در این مرورگر وجود ندارد.");
    }
  });

  // Audio player readiness indicator for article pages
  const audioBoxes = document.querySelectorAll("[data-audio-article]");
  audioBoxes.forEach(function (box) {
    const audioEl = box.querySelector("audio");
    const statusEl = box.querySelector("[data-audio-status]");
    if (!audioEl || !statusEl) return;

    audioEl.addEventListener("loadedmetadata", function () {
      const dur = audioEl.duration;
      if (Number.isFinite(dur) && dur > 0) {
        const mins = Math.floor(dur / 60);
        const secs = Math.floor(dur % 60);
        statusEl.textContent = "آماده پخش • مدت: " + mins + ":" + String(secs).padStart(2, "0");
      } else {
        statusEl.textContent = "فایل صوتی آماده پخش است";
      }
    });

    audioEl.addEventListener("play", function () {
      window.palladiumEvents = window.palladiumEvents || [];
      window.palladiumEvents.push({
        event: "article_audio_play",
        label: box.getAttribute("data-audio-article") || "",
        page: window.location.pathname,
        timestamp: new Date().toISOString()
      });
    });
  });

  const searchInput = document.getElementById("site-search-input");
  const searchClear = document.getElementById("site-search-clear");
  const searchResults = document.getElementById("site-search-results");

  if (searchInput && searchResults) {
    const normalizeFa = function (str) {
      const faDigits = "۰۱۲۳۴۵۶۷۸۹";
      const arDigits = "٠١٢٣٤٥٦٧٨٩";
      return (str || "")
        .replace(/[۰-۹]/g, function (d) {
          return String(faDigits.indexOf(d));
        })
        .replace(/[٠-٩]/g, function (d) {
          return String(arDigits.indexOf(d));
        })
        .toLowerCase()
        .replace(/[\u200c\u200f]/g, " ")
        .replace(/[يك]/g, function (ch) {
          return ch === "ي" ? "ی" : "ک";
        })
        .replace(/\s+/g, " ")
        .trim();
    };

    const searchIndex = [
      {
            "title": "منطقه ۱۰ شیراز و شهرک شهید بهشتی",
            "desc": "معرفی شهرک شهید بهشتی، خیابان شهید خسرو آزادی، بزرگراه آیت‌الله رئیسی، گلدشت حافظ، گلستان، برنامه و بودجه، استانداری و محدوده‌های منتخب.",
            "url": "/region-10/",
            "keywords": "منطقه ۱۰ بهشتی رئیسی آزادی گلستان گلدشت آفرینش کوی بهاران بزن نفت ۲ استقلال آرین دادگستری گویم معالی آباد قصرالدشت تاچارا"
      },
      {
            "title": "خدمات خرید و فروش آپارتمان، تجاری و زمین",
            "desc": "بررسی معاملات مسکونی، تجاری، زمین، همراهی در قرارداد و چک‌لیست کنترل سند، پایان کار، عدم خلاف و بدهی‌ها.",
            "url": "/services/",
            "keywords": "خدمات آپارتمان تجاری زمین سند پایان کار عدم خلاف استعلام مشاوره قرارداد رهن اجاره"
      },
      {
            "title": "مجموعه ۱۰ مقاله راهنمای تخصصی",
            "desc": "فهرست کامل ۱۰ مقاله تخصصی املاک پالادیوم با قابلیت بارگذاری و پخش نسخه صوتی هر مقاله.",
            "url": "/guides/",
            "keywords": "راهنما مقالات تخصصی صوتی پادکست نوت بوک ال ام منطقه ۱۰ قرارداد سرمایه گذاری"
      },
      {
            "title": "نشانی دفتر، تماس، نقشه‌ها و گالری",
            "desc": "ساختمان هوم مهر ۲، خطوط 09999959369 و 09999959370، واتساپ، گوگل‌مپ، نشان، بلد و تصاویر تابلو و فضای داخلی دفتر.",
            "url": "/contact/",
            "keywords": "تماس آدرس نشانی هوم مهر تلفن واتساپ 09999959369 09999959370 نشان بلد گوگل مپ ساعت کاری گالری تصاویر"
      },
      {
            "title": "راهنمای جامع خرید و فروش ملک در منطقه ۱۰ شیراز؛ از شهرک شهید بهشتی تا گلستان و گلدشت حافظ",
            "desc": "شناخت بازار، محله‌ها و شهرک‌های اصلی منطقه ۱۰ شیراز، محدوده‌های منتخب و چک‌لیست کلیدی پیش از معامله.",
            "url": "/guides/region-10-shiraz-buying-selling-guide/",
            "keywords": "منطقه ۱۰ شیراز شهرک بهشتی خسرو آزادی رئیسی گلدشت حافظ گلستان برنامه و بودجه استانداری شیمی گیاه بهاران بزن آرین استقلال نفت ۲ دادگستری گویم صوتی پادکست گوش دادن"
      },
      {
            "title": "چک‌لیست استعلام سند، پایان کار و عدم خلاف پیش از خرید آپارتمان در شیراز",
            "desc": "گام‌های ضروری کنترل اصالت مدارک، وضعیت پایان کار و عدم خلاف، مشاعات و تعهدات قراردادی پیش از پرداخت‌های سنگین.",
            "url": "/guides/deed-completion-violation-checklist-shiraz/",
            "keywords": "استعلام سند پایان کار عدم خلاف کمیسیون ماده ۱۰۰ وکالت نامه پارکینگ انباری مبایعه نامه شیراز منطقه ۱۰ صوتی پادکست گوش دادن"
      },
      {
            "title": "تفاوت سند تک‌برگ، دفترچه‌ای، تعاونی و زمین‌های واگذاری در معاملات ملکی",
            "desc": "مقایسه ویژگی‌ها، استعلام‌ها و شروط قراردادی مناسب برای سند تک‌برگ، دفترچه‌ای، تعاونی و زمین‌های واگذاری.",
            "url": "/guides/single-deed-booklet-cooperative-allotment-land/",
            "keywords": "سند تک برگ سند دفترچه ای ملک تعاونی زمین واگذاری استعلام ثبتی انتقال سند منطقه ۱۰ شیراز صوتی پادکست گوش دادن"
      },
      {
            "title": "چرا مجوز رسمی، عضویت اتحادیه، تاییدیه اماکن و دوره‌های تخصصی در انتخاب مشاور املاک مهم است؟",
            "desc": "نقش مجوز رسمی، تاییدیه اماکن، عضویت اتحادیه، دوره‌های تخصصی و شناخت میدانی منطقه ۱۰ در افزایش شفافیت و امنیت معامله.",
            "url": "/guides/trusted-real-estate-advisor-license-union-amanen/",
            "keywords": "مشاور املاک معتبر شیراز عضویت اتحادیه تاییدیه اماکن مجوز رسمی پالادیوم پالادیم منطقه ۱۰ صوتی پادکست گوش دادن"
      },
      {
            "title": "نکات کلیدی خرید و فروش املاک تجاری در شیراز؛ بررسی کاربری، برِ ملک و پاخور",
            "desc": "شاخص‌های اصلی ارزیابی ملک تجاری شامل کاربری، وضعیت شهرداری، برِ ملک، عرض معبر، پاخور واقعی و انشعابات.",
            "url": "/guides/commercial-real-estate-buying-selling-shiraz/",
            "keywords": "خرید مغازه شیراز ملک تجاری کاربری تجاری بر ملک پاخور پایان کار منطقه ۱۰ شیراز صوتی پادکست گوش دادن"
      },
      {
            "title": "خرید و فروش زمین و قطعات مسکونی در شمال‌غرب شیراز؛ ضوابط ساخت، عرض گذر و استعلام‌ها",
            "desc": "بررسی اسناد و واگذاری زمین، ضوابط کاربری و تراکم، عرض گذر و اصلاحی، و تعیین تکلیف تعهدات قراردادی.",
            "url": "/guides/land-plots-zoning-northwest-shiraz/",
            "keywords": "خرید زمین شیراز قطعات مسکونی ضوابط ساخت تراکم عرض گذر استعلام شهرداری منطقه ۱۰ صوتی پادکست گوش دادن"
      },
      {
            "title": "اشتباهات رایج خریداران و فروشندگان در معاملات ملکی و راهکارهای پیشگیری از اختلاف",
            "desc": "خطاهای متداول خریداران، فروشندگان و تنظیم قراردادها و راهکارهای افزایش شفافیت پیش از امضا.",
            "url": "/guides/common-mistakes-buyers-sellers-real-estate/",
            "keywords": "اشتباهات خرید خانه نکات فروش ملک پیشگیری از اختلاف قرارداد ملکی شیراز منطقه ۱۰ صوتی پادکست گوش دادن"
      },
      {
            "title": "اهمیت شفافیت در مبایعه‌نامه و ثبت معاملات ملکی؛ از تعهدات مالی تا زمان تحویل و انتقال سند",
            "desc": "الزامات روشن‌سازی تعهدات مالی، زمان و شرایط تحویل، حضور در دفترخانه، تعهدات تکمیلی و ثبت معامله.",
            "url": "/guides/contract-transparency-handover-deed-transfer/",
            "keywords": "مبایعه نامه شفافیت قرارداد تحویل ملک صورتجلسه انتقال سند رسمی ثبت معاملات ملکی صوتی پادکست گوش دادن"
      },
      {
            "title": "مقایسه بافت و ویژگی‌های محله‌های منطقه ۱۰ شیراز برای سکونت یا سرمایه‌گذاری",
            "desc": "بررسی معیارهای انتخاب محله و مقایسه بافت و ویژگی‌های بخش‌های مختلف منطقه ۱۰ برای سکونت یا سرمایه‌گذاری.",
            "url": "/guides/comparing-district-10-neighborhoods-living-investment/",
            "keywords": "مقایسه محله های منطقه ۱۰ شیراز بهترین محله شهرک بهشتی گلدشت حافظ گلستان برنامه و بودجه استانداری صوتی پادکست گوش دادن"
      },
      {
            "title": "راهنمای سرمایه‌گذاری ملکی میان‌مدت و بلندمدت در شیراز برای متقاضیان خارج از شهر و استان",
            "desc": "ملاحظات کلیدی سرمایه‌گذاری در شیراز برای متقاضیان برون‌شهری و استانی، مدیریت فاصله جغرافیایی و اصول کاهش ریسک.",
            "url": "/guides/medium-long-term-real-estate-investment-shiraz-non-local/",
            "keywords": "سرمایه گذاری ملکی شیراز خرید ملک در شیراز فارس هرمزگان بوشهر منطقه ۱۰ سرمایه‌گذاری بلندمدت صوتی پادکست گوش دادن"
      }
];

    const renderResults = function (query) {
      const q = normalizeFa(query);
      searchResults.innerHTML = "";
      if (!q) return;

      const matches = searchIndex.filter(function (item) {
        const hay = normalizeFa(item.title + " " + item.desc + " " + item.keywords);
        return q.split(" ").every(function (token) {
          return hay.indexOf(token) !== -1;
        });
      });

      if (!matches.length) {
        searchResults.innerHTML =
          '<div class="search-result-item"><strong>موردی با این عبارت پیدا نشد</strong><span>عبارت دیگری مثل نام شهرک، نوع ملک یا «تماس» را امتحان کنید.</span></div>';
        return;
      }

      matches.forEach(function (item) {
        const link = document.createElement("a");
        link.className = "search-result-item";
        link.href = item.url;
        link.innerHTML = "<strong>" + item.title + "</strong><span>" + item.desc + "</span>";
        searchResults.appendChild(link);
      });
    };

    searchInput.addEventListener("input", function () {
      renderResults(searchInput.value);
    });

    if (searchClear) {
      searchClear.addEventListener("click", function () {
        searchInput.value = "";
        searchResults.innerHTML = "";
        searchInput.focus();
      });
    }

    document.querySelectorAll("[data-search-query]").forEach(function (tagBtn) {
      tagBtn.addEventListener("click", function () {
        const q = tagBtn.getAttribute("data-search-query") || "";
        searchInput.value = q;
        renderResults(q);
        searchInput.focus();
      });
    });
  }

  // Interactive contract checklist persistence
  const checklistItems = document.querySelectorAll(".chk-item");
  const checklistProgress = document.getElementById("checklist-progress");
  const resetChecklistBtn = document.getElementById("reset-checklist-btn");

  if (checklistItems.length && checklistProgress) {
    const storageKey = "palladium_contract_checklist_v1";
    let savedState = {};
    try {
      savedState = JSON.parse(localStorage.getItem(storageKey) || "{}");
    } catch (e) {
      savedState = {};
    }

    const updateProgress = function () {
      let checkedCount = 0;
      checklistItems.forEach(function (cb) {
        if (cb.checked) checkedCount += 1;
      });
      checklistProgress.textContent = checkedCount + " از " + checklistItems.length + " مورد بررسی‌شده";
    };

    checklistItems.forEach(function (cb) {
      const id = cb.getAttribute("data-chk-id");
      if (id && savedState[id]) {
        cb.checked = true;
      }
      cb.addEventListener("change", function () {
        if (id) {
          savedState[id] = cb.checked;
          try {
            localStorage.setItem(storageKey, JSON.stringify(savedState));
          } catch (e) {}
        }
        updateProgress();
      });
    });

    updateProgress();

    if (resetChecklistBtn) {
      resetChecklistBtn.addEventListener("click", function () {
        checklistItems.forEach(function (cb) {
          cb.checked = false;
        });
        savedState = {};
        try {
          localStorage.removeItem(storageKey);
        } catch (e) {}
        updateProgress();
      });
    }
  }

})();

/* رسانه‌های اختیاری: فقط وقتی فایل وجود دارد نمایش داده می‌شوند */
(function () {
  document.querySelectorAll(".audio-box audio[data-src]").forEach(function (au) {
    var u = au.getAttribute("data-src");
    fetch(u, { method: "HEAD" }).then(function (r) {
      if (r.ok) { au.src = u; au.parentNode.hidden = false; }
    }).catch(function () {});
  });
  document.querySelectorAll("figure img[data-src]").forEach(function (im) {
    var p = new Image();
    p.onload = function () {
      im.src = im.getAttribute("data-src");
      im.parentNode.hidden = false;
      var sec = im.closest("section");
      if (sec) sec.hidden = false;
    };
    p.src = im.getAttribute("data-src");
  });
})();
