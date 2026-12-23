(function () {
  var D = {
    commission: "حق‌الزحمه مشاور املاک هر طرف معامله و مالیات بر ارزش افزوده آن را از مبلغ مبنا و درصد مصوب محاسبه می‌کند.",
    builder: "امکان‌سنجی کامل ساخت‌وساز: زمین، سطح اشغال، هزینه تا پایان اسکلت، مشارکت، تورم، وام، IRR و محاسبه معکوس (سقف زمین/ساخت/فروش).",
    seller: "پس از کسر وام، مالیات، عوارض و کمیسیون و نگهداری بخشی از ثمن، پول قابل برداشت فروشنده را نشان می‌دهد.",
    rawflip: "کل سرمایه به‌کاررفته، سود خالص و بازده نسبی خرید آپارتمان نیمه‌کاره و فروش پس از تکمیل را می‌دهد.",
    installment: "مبلغ هر مرحله پرداخت را از قرارداد تا انتقال سند، تحویل و قسط نهایی تقسیم می‌کند.",
    rent: "ودیعه و اجاره ماهانه را با نرخ توافقی به هم تبدیل می‌کند و اجاره جدید را برای ودیعه دلخواه می‌دهد.",
    rentcom: "کمیسیون هر طرف و مالیات آن را برای رهن کامل، رهن و اجاره، اجاره صرف و تمدید حساب می‌کند."
  };
  var t = document.querySelector(".tab-btn");
  if (!t) return;
  var p = document.createElement("p");
  p.id = "calc-desc";
  p.setAttribute("aria-live", "polite");
  t.parentNode.insertAdjacentElement("afterend", p);
  function s(k) {
    p.textContent = (D[k] || "") + " ";
    var a = document.createElement("a");
    a.href = "#c-" + k;
    a.textContent = "آموزش کامل";
    p.appendChild(a);
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest(".tab-btn");
    if (b) s(b.getAttribute("data-calc"));
    var o = e.target.closest("[data-open]");
    if (o) {
      e.preventDefault();
      var x = document.querySelector('.tab-btn[data-calc="' + o.getAttribute("data-open") + '"]');
      if (x) {
        x.click();
        x.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    }
  });
  s("commission");
})();
