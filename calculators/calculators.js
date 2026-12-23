(function () {
  const fmt = (n) => {
    const v = Math.round(Number(n) || 0);
    return (v < 0 ? "منفی " : "") + Math.abs(v).toLocaleString("fa-IR") + " تومان";
  };

  const fmtShort = (n) => {
    if (!Number.isFinite(n)) return "—";
    const sign = n < 0 ? "-" : "";
    const abs = Math.abs(n);
    if (abs >= 1e9) return sign + (abs / 1e9).toFixed(2).replace(/\.00$/, "") + " میلیارد";
    if (abs >= 1e6) return sign + Math.round(abs / 1e6).toLocaleString("fa-IR") + " میلیون";
    return sign + Math.round(abs).toLocaleString("fa-IR") + " تومان";
  };

  const fmtM2 = (n) => (Number(n) || 0).toLocaleString("fa-IR", { maximumFractionDigits: 2 }) + " م²";

  const parseRawNumber = (val) => {
    const cleaned = String(val == null ? "" : val)
      .replace(/[۰-۹]/g, (d) => "۰۱۲۳۴۵۶۷۸۹".indexOf(d))
      .replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d))
      .replace(/٬|,/g, "")
      .replace(/٫|\//g, ".")
      .replace(/[^0-9.-]/g, "");
    if (cleaned === "" || cleaned === "-" || cleaned === ".") return NaN;
    const parsed = parseFloat(cleaned);
    return Number.isFinite(parsed) ? parsed : NaN;
  };

  const num = (id) => {
    const el = document.getElementById(id);
    if (!el) return 0;
    const parsed = parseRawNumber(el.value);
    return Number.isFinite(parsed) ? Math.min(parsed, 1e15) : 0;
  };

  const hasVal = (id) => {
    const el = document.getElementById(id);
    return Boolean(el && String(el.value || "").trim() !== "");
  };

  function formatMoneyGrouping(raw) {
    const s = String(raw == null ? "" : raw)
      .replace(/[0-9]/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[d])
      .replace(/[٠-٩]/g, (d) => "۰۱۲۳۴۵۶۷۸۹"["٠١٢٣٤٥٦٧٨٩".indexOf(d)])
      .replace(/٬|,/g, "")
      .replace(/[^۰-۹-]/g, "");
    const neg = s.startsWith("-") ? "-" : "";
    const digits = s.replace(/-/g, "");
    return neg + digits.replace(/\B(?=([۰-۹]{3})+(?![۰-۹]))/g, "٬");
  }

  function calcLoanPmt(principal, annualRatePct, months) {
    if (principal <= 0 || months <= 0) return 0;
    const r = annualRatePct / 12 / 100;
    if (r === 0) return principal / months;
    const factor = Math.pow(1 + r, months);
    return (principal * (r * factor)) / (factor - 1);
  }

  function calcIrrAnnual(cashFlows) {
    if (!cashFlows.some((v) => v > 0) || !cashFlows.some((v) => v < 0)) return null;
    let low = -0.9;
    let high = 1.5;
    const npv = (rate) => cashFlows.reduce((acc, cf, t) => acc + cf / Math.pow(1 + rate, t), 0);
    for (let i = 0; i < 120; i++) {
      const mid = (low + high) / 2;
      const val = npv(mid);
      if (Math.abs(val) < 1e-2) return (Math.pow(1 + mid, 12) - 1) * 100;
      if (val > 0) low = mid;
      else high = mid;
    }
    return (Math.pow(1 + (low + high) / 2, 12) - 1) * 100;
  }

  const uiState = {
    level: "quick",
    priceBasis: "PRESENT_VALUE",
    solveFor: "PROFIT",
    isPartnership: false,
    loanEnabled: false,
    cashFlowRows: [],
    draftValues: {}
  };

  const LEVELS = [
    { id: "quick", label: "دم‌دستی" },
    { id: "deal", label: "معامله و مذاکره" },
    { id: "contractor", label: "پیمانکار و اجرا" },
    { id: "engineering", label: "مهندسی و مالی" }
  ];

  function computeBuilderAreas() {
    const useType = document.getElementById("b_use_type")?.value || uiState.draftValues.b_use_type || "mixed";
    const landArea = num("b_land_area");
    const densityPct = num("b_density_pct");
    const floorsUp = Math.max(0, num("b_floors_up"));
    const commonFloors = Math.max(0, num("b_parking_floors"));

    const stairLandingM2 = Math.max(0, num("b_stair_landing_m2"));
    const overhangM2 = Math.max(0, num("b_overhang_m2"));

    const parkingCount = Math.max(0, num("b_parking_count"));
    const storageCount = Math.max(0, num("b_storage_count"));
    const parkingM2 = Math.max(0, num("b_parking_m2"));
    const storageM2 = Math.max(0, num("b_storage_m2"));

    const floorArea = landArea * (densityPct / 100);
    const totalBuilt = floorArea * (floorsUp + commonFloors) + overhangM2;
    const commonArea = floorArea * commonFloors + stairLandingM2;
    const parkingStorageM2 = parkingCount * parkingM2 + storageCount * storageM2;

    const commercialM2 = useType === "residential" ? 0 : Math.max(0, num("b_commercial_m2"));
    const residentialNetM2 = hasVal("b_units_net_m2")
      ? Math.max(0, num("b_units_net_m2"))
      : Math.max(0, floorArea * floorsUp - commonArea - parkingStorageM2 - commercialM2);

    const totalSellableM2 = residentialNetM2 + commercialM2 + parkingStorageM2;

    return {
      useType,
      totalBuilt,
      commonArea,
      stairLandingM2,
      overhangM2,
      residentialNetM2,
      commercialM2,
      parkingStorageM2,
      totalSellableM2
    };
  }

  function computeUtilitiesCost() {
    return num("b_meter_water") + num("b_meter_sewage") + num("b_meter_elec") + num("b_meter_gas");
  }

  const configs = {
    commission: {
      title: "۱. محاسبه کمیسیون",
      levels: {
        quick: ["c_deal", "c_rate"],
        deal: ["c_deal", "c_rate", "c_vat"],
        contractor: ["c_deal", "c_rate", "c_vat"],
        engineering: ["c_deal", "c_rate", "c_vat"]
      },
      fields: [
        { id: "c_deal", label: "مبلغ مبنای محاسبه (تومان)", val: "", help: "مبلغ مبنا را طبق توافق یا ضابطه مربوط وارد کنید." },
        { id: "c_rate", label: "درصد کمیسیون هر طرف (%)", val: "", decimal: true, help: "درصد مصوب اتحادیه را وارد کنید؛ عدد پیش‌فرض ندارد." },
        { id: "c_vat", label: "مالیات بر ارزش افزوده (%)", val: "", decimal: true, help: "در صورت شمول، نرخ قانونی روز را وارد کنید." }
      ],
      compute() {
        const each = (num("c_deal") * num("c_rate")) / 100;
        const vat = (each * num("c_vat")) / 100;
        const note = ["توجه", "نرخ نهایی و مالیات را با مرجع رسمی روز تطبیق دهید"];
        if (!each) return { rows: [note], totalLabel: "نتیجه", totalVal: "مبلغ و درصد را وارد کنید" };
        return {
          rows: [
            ["حق‌الزحمه هر طرف", fmt(each)],
            ["مالیات هر طرف", fmt(vat)],
            ["پرداختی هر طرف", fmt(each + vat)],
            note
          ],
          totalLabel: "جمع دو طرف با مالیات",
          totalVal: fmt((each + vat) * 2)
        };
      }
    },

    builder: {
      title: "۲. امکان‌سنجی و برآورد پروژه (مسکونی / تجاری–مسکونی)",
      customRender: true,
      levels: {
        quick: [
          "b_use_type", "b_land_area", "b_density_pct", "b_floors_up", "b_parking_floors",
          "b_commercial_m2", "b_stair_landing_m2", "b_overhang_m2",
          "b_parking_count", "b_parking_m2", "b_storage_count", "b_storage_m2",
          "b_area", "b_cost_m2", "b_sale_price_m2", "b_comm_sale_price_m2"
        ],
        deal: [
          "b_use_type", "b_land_area", "b_density_pct", "b_floors_up", "b_parking_floors",
          "b_units_net_m2", "b_commercial_m2", "b_stair_landing_m2", "b_overhang_m2",
          "b_parking_count", "b_parking_m2", "b_storage_count", "b_storage_m2", "b_area",
          "b_land_price", "b_owner_share", "b_balavaz", "b_reloc",
          "b_violation_fine", "b_sale_price_m2", "b_comm_sale_price_m2",
          "b_presale_pct", "b_presale_disc", "b_target_roi"
        ],
        contractor: [
          "b_use_type", "b_land_area", "b_density_pct", "b_floors_up", "b_parking_floors",
          "b_stair_landing_m2", "b_overhang_m2", "b_parking_count", "b_parking_m2",
          "b_storage_count", "b_storage_m2", "b_area",
          "b_permit_fee", "b_design_fee", "b_violation_fine",
          "b_meter_water", "b_meter_sewage", "b_meter_elec", "b_meter_gas",
          "b_structure_cost", "b_masonry_cost", "b_mep_cost", "b_finishing_cost",
          "b_cost_m2", "b_contingency"
        ],
        engineering: [
          "b_use_type", "b_land_area", "b_density_pct", "b_floors_up", "b_parking_floors",
          "b_units_net_m2", "b_commercial_m2", "b_stair_landing_m2", "b_overhang_m2",
          "b_parking_count", "b_parking_m2", "b_storage_count", "b_storage_m2", "b_area", "b_units",
          "b_land_price", "b_land_tax", "b_owner_share", "b_balavaz", "b_reloc",
          "b_permit_fee", "b_design_fee", "b_violation_fine",
          "b_meter_water", "b_meter_sewage", "b_meter_elec", "b_meter_gas",
          "b_structure_cost", "b_masonry_cost", "b_mep_cost", "b_finishing_cost",
          "b_cost_m2", "b_contingency",
          "b_sale_price_m2", "b_comm_sale_price_m2",
          "b_presale_pct", "b_presale_disc", "b_sell_tax", "b_comm_pct", "b_target_roi",
          "b_months", "b_inf_m", "b_loan_amt", "b_loan_rate", "b_loan_grace", "b_loan_term"
        ]
      },
      fields: [
        {
          id: "b_use_type",
          label: "نوع کاربری ساختمان",
          val: "mixed",
          options: [
            ["mixed", "تجاری – مسکونی"],
            ["residential", "مسکونی"],
            ["commercial", "تجاری"]
          ],
          help: "در تجاری–مسکونی، قیمت فروش تجاری و مسکونی جداگانه محاسبه می‌شود."
        },
        { id: "b_land_area", label: "متراژ زمین (متر مربع)", val: "", decimal: true, help: "مساحت کل زمین طبق سند." },
        { id: "b_density_pct", label: "درصد تراکم / سطح اشغال (%)", val: "", decimal: true, help: "درصد مبنای محاسبه زیربنای هر طبقه." },
        { id: "b_floors_up", label: "تعداد طبقات روی همکف", val: "", decimal: true, help: "تعداد طبقات بالای همکف." },
        { id: "b_parking_floors", label: "تعداد طبقات مشاعات / پارکینگ عمومی", val: "", decimal: true, help: "از متراژ قابل فروش کسر می‌شود." },
        { id: "b_units_net_m2", label: "متراژ مفید مسکونی (متر مربع؛ اختیاری)", val: "", decimal: true, help: "خالی بماند از تفکیک طبقات برآورد می‌شود." },
        { id: "b_commercial_m2", label: "متراژ مفید تجاری (متر مربع)", val: "", decimal: true, help: "مجموع متراژ واحدهای تجاری (در کاربری مسکونی اعمال نمی‌شود)." },
        { id: "b_stair_landing_m2", label: "متراژ سرپله (متر مربع)", val: "", decimal: true, help: "مجموع متراژ سرپله/پاگرد در محاسبه مشاعات لحاظ می‌شود." },
        { id: "b_overhang_m2", label: "مجموع پیش‌آمدگی به گذر / بالکن / کنسول (متر مربع)", val: "", decimal: true, help: "کنترل ضابطه احتساب پیش‌آمدگی در پروانه و پایان‌کار با شهرداری ضروری است." },
        { id: "b_parking_count", label: "تعداد پارکینگ اختصاصی", val: "", decimal: true, help: "جزو بخش اختصاصی/قابل فروش ملک." },
        { id: "b_parking_m2", label: "متراژ هر پارکینگ (متر مربع؛ اعشاری مجاز)", val: "", decimal: true, help: "عدد اعشاری را با نقطه یا ممیز بنویسید (مثال: 11.5 یا ۱۱٫۵)." },
        { id: "b_storage_count", label: "تعداد انبار اختصاصی", val: "", decimal: true, help: "جزو بخش اختصاصی/قابل فروش ملک." },
        { id: "b_storage_m2", label: "متراژ هر انبار (متر مربع؛ اعشاری مجاز)", val: "", decimal: true, help: "عدد اعشاری را با نقطه یا ممیز بنویسید (مثال: 3.5 یا ۳٫۵)." },
        { id: "b_area", label: "زیربنای کل (خودکار)", val: "", auto: true, help: "خودکار از زمین × تراکم × مجموع طبقات + پیش‌آمدگی حساب می‌شود." },
        { id: "b_units", label: "تعداد واحد", val: "", decimal: true, help: "تعداد کل واحدهای پروژه." },
        { id: "b_land_price", label: "قیمت هر متر زمین (تومان)", val: "", help: "در خرید نقدی وارد می‌شود؛ در معکوس سقف زمین حساب می‌شود." },
        { id: "b_land_tax", label: "مالیات و هزینه انتقال زمین (%)", val: "", decimal: true, help: "درصد هزینه‌های انتقال زمین." },
        { id: "b_owner_share", label: "سهم مالک در مشارکت (%)", val: "", decimal: true, help: "درصد سهم مالک از کل متراژ قابل فروش." },
        { id: "b_balavaz", label: "بلاعوض مشارکت (تومان)", val: "", help: "مبلغ بلاعوض پرداختی به مالک." },
        { id: "b_reloc", label: "هزینه اسکان مالک (تومان)", val: "", help: "هزینه اسکان مالک در طول ساخت." },
        { id: "b_permit_fee", label: "عوارض شهرداری و تراکم (تومان)", val: "", help: "عوارض صدور پروانه و تراکم." },
        { id: "b_design_fee", label: "طراحی، نظام مهندسی و نقشه‌ها (تومان)", val: "", help: "هزینه طراحی، محاسبات و نظارت." },
        { id: "b_violation_fine", label: "جریمه‌های خلافی شهرداری / ماده ۱۰۰ (تومان)", val: "", help: "برآورد جریمه‌های خلافی یا اضافه‌بنا." },
        { id: "b_meter_water", label: "هزینه کنتور و انشعاب آب (تومان)", val: "", help: "مجموع انشعاب و کنتورهای آب." },
        { id: "b_meter_sewage", label: "هزینه فاضلاب (تومان)", val: "", help: "حق انشعاب و هزینه فاضلاب." },
        { id: "b_meter_elec", label: "هزینه کنتور و انشعاب برق (تومان)", val: "", help: "مجموع کنتورهای برق (تک‌فاز/سه‌فاز/دیماند)." },
        { id: "b_meter_gas", label: "هزینه کنتور و انشعاب گاز (تومان)", val: "", help: "مجموع انشعاب و کنتورهای گاز." },
        { id: "b_structure_cost", label: "هزینه تا پایان اسکلت (تومان)", val: "", help: "اگر هر ۴ مرحله دستی پر شوند، جمع ساخت از همان ۴ عدد گرفته می‌شود؛ وگرنه ۴۰٪ کل ساخت برآورد می‌شود." },
        { id: "b_masonry_cost", label: "هزینه سفت‌کاری و دیوارچینی (تومان)", val: "", help: "اگر هر ۴ مرحله دستی پر شوند، جمع ساخت از همان ۴ عدد گرفته می‌شود؛ وگرنه ۱۵٪ برآورد می‌شود." },
        { id: "b_mep_cost", label: "هزینه تأسیسات مکانیکی و برقی (تومان)", val: "", help: "اگر هر ۴ مرحله دستی پر شوند، جمع ساخت از همان ۴ عدد گرفته می‌شود؛ وگرنه ۲۰٪ برآورد می‌شود." },
        { id: "b_finishing_cost", label: "هزینه نازک‌کاری و تحویل (تومان)", val: "", help: "اگر هر ۴ مرحله دستی پر شوند، جمع ساخت از همان ۴ عدد گرفته می‌شود؛ وگرنه ۲۵٪ برآورد می‌شود." },
        { id: "b_cost_m2", label: "هزینه کل ساخت هر متر زیربنا (تومان)", val: "", help: "وقتی هر ۴ مرحله بالا دستی پر نشده باشند، مبنای هزینه کل ساخت است." },
        { id: "b_contingency", label: "ذخیره احتیاطی ساخت (%)", val: "", decimal: true, help: "درصد اطمینان برای نوسانات ساخت." },
        { id: "b_sale_price_m2", label: "قیمت فروش هر متر مسکونی/پارکینگ (تومان)", val: "", help: "قیمت فروش هر متر مربع مسکونی و مشمول." },
        { id: "b_comm_sale_price_m2", label: "قیمت فروش هر متر تجاری (تومان)", val: "", help: "در کاربری تجاری یا تجاری–مسکونی استفاده می‌شود." },
        { id: "b_presale_pct", label: "درصد پیش‌فروش (%)", val: "", decimal: true, help: "درصد متراژ پیش‌فروش." },
        { id: "b_presale_disc", label: "تخفیف پیش‌فروش (%)", val: "", decimal: true, help: "تخفیف نسبت به قیمت روز." },
        { id: "b_sell_tax", label: "مالیات و عوارض فروش (%)", val: "", decimal: true, help: "درصد مالیات/عوارض فروش." },
        { id: "b_comm_pct", label: "کمیسیون و بازاریابی فروش (%)", val: "", decimal: true, help: "درصد هزینه فروش." },
        { id: "b_target_roi", label: "سود هدف برای محاسبه معکوس (%)", val: "", decimal: true, help: "درصد سود هدف در محاسبات معکوس." },
        { id: "b_months", label: "مدت کل پروژه (ماه)", val: "", decimal: true, help: "مدت اجرا تا فروش." },
        { id: "b_inf_m", label: "نرخ تورم ماهانه ساخت (%)", val: "", decimal: true, help: "در حالت «با تورم ماهانه» اعمال می‌شود." },
        { id: "b_loan_amt", label: "مبلغ وام ساخت (تومان)", val: "", help: "مبلغ تسهیلات." },
        { id: "b_loan_rate", label: "نرخ سود سالانه وام (%)", val: "", decimal: true, help: "نرخ سود سالانه." },
        { id: "b_loan_grace", label: "دوره تنفس وام (ماه)", val: "", decimal: true, help: "دوره تنفس." },
        { id: "b_loan_term", label: "دوره بازپرداخت وام (ماه)", val: "", decimal: true, help: "تعداد اقساط." }
      ],
      compute() {
        const areas = computeBuilderAreas();
        const landArea = num("b_land_area");
        const ownerShare = uiState.isPartnership ? num("b_owner_share") / 100 : 0;
        const effectiveSellable = uiState.isPartnership
          ? areas.totalSellableM2 * (1 - ownerShare)
          : areas.totalSellableM2;

        const duration = Math.max(1, num("b_months") || 12);
        const infRate = uiState.priceBasis === "PRESENT_VALUE" ? 0 : Math.max(0, num("b_inf_m")) / 100;
        const contFactor = 1 + num("b_contingency") / 100;

        const structureManual = hasVal("b_structure_cost");
        const masonryManual = hasVal("b_masonry_cost");
        const mepManual = hasVal("b_mep_cost");
        const finishingManual = hasVal("b_finishing_cost");
        const allStagesManual = structureManual && masonryManual && mepManual && finishingManual;

        const manualStagesSum =
          num("b_structure_cost") + num("b_masonry_cost") + num("b_mep_cost") + num("b_finishing_cost");

        const baseConstruct = allStagesManual ? manualStagesSum : areas.totalBuilt * num("b_cost_m2");
        const constructSourceLabel = allStagesManual ? "جمع ۴ مرحله دستی" : "برآورد متراژ × هزینه متر";

        let inflatedConstruct = 0;
        const monthlyConstruct = new Array(duration + 1).fill(0);
        for (let m = 1; m <= duration; m++) {
          const c = (baseConstruct / duration) * Math.pow(1 + infRate, m - 1) * contFactor;
          monthlyConstruct[m] = c;
          inflatedConstruct += c;
        }

        const landFactor = 1 + num("b_land_tax") / 100;
        const landCost = uiState.isPartnership
          ? num("b_balavaz") + num("b_reloc")
          : landArea * num("b_land_price") * landFactor;

        const utilitiesCost = computeUtilitiesCost();
        const violationFine = num("b_violation_fine");
        const permitsCost = num("b_permit_fee") + num("b_design_fee") + utilitiesCost + violationFine;
        const totalCost = landCost + permitsCost + inflatedConstruct;

        const structureCost = structureManual ? num("b_structure_cost") : inflatedConstruct * 0.4;
        const structureTag = structureManual ? "دستی" : "خودکار ۴۰٪";

        const masonryCost = masonryManual ? num("b_masonry_cost") : inflatedConstruct * 0.15;
        const masonryTag = masonryManual ? "دستی" : "خودکار ۱۵٪";

        const mepCost = mepManual ? num("b_mep_cost") : inflatedConstruct * 0.2;
        const mepTag = mepManual ? "دستی" : "خودکار ۲۰٪";

        const finishingCost = finishingManual ? num("b_finishing_cost") : inflatedConstruct * 0.25;
        const finishingTag = finishingManual ? "دستی" : "خودکار ۲۵٪";

        const resPrice = num("b_sale_price_m2");
        const commPrice = num("b_comm_sale_price_m2") || resPrice;
        const shareFactor = uiState.isPartnership ? 1 - ownerShare : 1;

        let baseGrossRev = 0;
        if (areas.useType === "commercial") {
          baseGrossRev = (areas.commercialM2 + areas.parkingStorageM2) * shareFactor * commPrice;
        } else if (areas.useType === "mixed") {
          baseGrossRev =
            (areas.residentialNetM2 + areas.parkingStorageM2) * shareFactor * resPrice +
            areas.commercialM2 * shareFactor * commPrice;
        } else {
          baseGrossRev = effectiveSellable * resPrice;
        }

        const prePct = num("b_presale_pct") / 100;
        const disc = num("b_presale_disc") / 100;
        const grossRev = baseGrossRev * (1 - prePct * disc);

        const feeRate = (num("b_sell_tax") + num("b_comm_pct")) / 100;
        const sellCosts = grossRev * feeRate;

        const netProfit = grossRev - sellCosts - totalCost;
        const roi = totalCost > 0 ? (netProfit / totalCost) * 100 : 0;
        const costPerSellable = effectiveSellable > 0 ? (totalCost + sellCosts) / effectiveSellable : 0;
        const breakEven =
          effectiveSellable > 0 && feeRate < 1 ? totalCost / (effectiveSellable * (1 - feeRate)) : 0;

        const targetRoi = num("b_target_roi") / 100;
        const netFactor = 1 - feeRate;
        const maxLandM2 =
          !uiState.isPartnership && landArea > 0 && landFactor > 0
            ? ((grossRev * netFactor) / (1 + targetRoi) - (permitsCost + inflatedConstruct)) /
              (landArea * landFactor)
            : null;
        const targetSaleM2 =
          effectiveSellable > 0 && netFactor > 0
            ? (totalCost * (1 + targetRoi)) / (effectiveSellable * netFactor)
            : null;
        const maxConstructM2 =
          areas.totalBuilt > 0 && contFactor > 0
            ? ((grossRev * netFactor) / (1 + targetRoi) - (landCost + permitsCost)) /
              (areas.totalBuilt * contFactor)
            : null;

        const cfArr = [];
        const rowsTable = [];
        let cum = 0;
        let minCum = 0;
        const loanAmt = uiState.loanEnabled ? num("b_loan_amt") : 0;
        const loanRate = num("b_loan_rate");
        const grace = num("b_loan_grace");
        const term = num("b_loan_term");
        const pmt = calcLoanPmt(loanAmt, loanRate, term);
        const disbMonth = Math.min(duration, Math.max(1, Math.round(duration * 0.25)));

        for (let m = 0; m <= duration; m++) {
          let inflow = 0;
          let outflow = 0;
          if (m === 0) outflow += landCost + permitsCost;
          else {
            outflow += monthlyConstruct[m];
            if (m === disbMonth && loanAmt > 0) inflow += loanAmt;
            if (loanAmt > 0 && m > disbMonth) {
              const el = m - disbMonth;
              if (el <= grace) outflow += (loanAmt * (loanRate / 12)) / 100;
              else if (el <= grace + term) outflow += pmt;
            }
            if (m === duration) {
              inflow += grossRev;
              outflow += sellCosts;
            }
          }
          const net = inflow - outflow;
          cum += net;
          if (cum < minCum) minCum = cum;
          cfArr.push(net);
          rowsTable.push({ month: m, inflow, outflow, cum });
        }
        uiState.cashFlowRows = rowsTable;
        const irrAnnual = calcIrrAnnual(cfArr);

        const rows = [
          ["زیربنای کل (خودکار)", fmtM2(areas.totalBuilt)],
          ["مشاعات (شامل سرپله)", fmtM2(areas.commonArea)],
          ["پیش‌آمدگی به گذر", fmtM2(areas.overhangM2)],
          ["مسکونی / تجاری / پارکینگ و انبار", fmtM2(areas.residentialNetM2) + " / " + fmtM2(areas.commercialM2) + " / " + fmtM2(areas.parkingStorageM2)],
          ["متراژ قابل فروش نهایی", fmtM2(effectiveSellable)],
          ["جمع کنتورها (آب/فاضلاب/برق/گاز)", fmt(utilitiesCost)],
          ["جریمه خلافی شهرداری", fmt(violationFine)],
          ["اسکلت (" + structureTag + ")", fmt(structureCost)],
          ["سفت‌کاری (" + masonryTag + ")", fmt(masonryCost)],
          ["تأسیسات (" + mepTag + ")", fmt(mepCost)],
          ["نازک‌کاری (" + finishingTag + ")", fmt(finishingCost)],
          ["هزینه ساخت کل (" + constructSourceLabel + ")", fmt(inflatedConstruct)],
          ["درآمد ناخالص پس از کسورات", fmt(grossRev - sellCosts)],
          ["بهای تمام‌شده هر متر", fmt(costPerSellable)],
          ["سربه‌سر هر متر", breakEven > 0 ? fmt(breakEven) : "—"],
          ["کسری نقدینگی", fmt(Math.abs(minCum))],
          ["IRR سالانه / ROI", (irrAnnual !== null ? irrAnnual.toFixed(1) + "٪" : "—") + " / " + roi.toFixed(1) + "٪"]
        ];

        if (uiState.solveFor === "MAX_LAND_PRICE") {
          const warn = maxLandM2 !== null && maxLandM2 < 0 ? " (منفی)" : "";
          rows.unshift(["سقف خرید هر متر زمین", maxLandM2 !== null ? fmt(maxLandM2) + warn : "—"]);
        } else if (uiState.solveFor === "TARGET_SALE_PRICE") {
          rows.unshift(["حداقل قیمت فروش هدف", targetSaleM2 !== null ? fmt(targetSaleM2) : "—"]);
        } else if (uiState.solveFor === "MAX_CONSTRUCTION_BUDGET") {
          rows.unshift(["سقف هزینه ساخت هر متر", maxConstructM2 !== null ? fmt(maxConstructM2) : "—"]);
        }

        return {
          rows,
          totalLabel: "سود/زیان خالص برآوردی",
          totalVal: fmt(netProfit),
          stickySummary: {
            col1Label: "قابل فروش",
            col1Val: fmtM2(effectiveSellable),
            col2Label: "هر متر",
            col2Val: fmtShort(costPerSellable),
            col3Label: "ROI",
            col3Val: roi.toFixed(1) + "%",
            warning: maxLandM2 !== null && maxLandM2 < 0 ? "سقف خرید زمین منفی است!" : ""
          }
        };
      }
    },

    seller: {
      title: "۳. محاسبه خالص دریافتی فروشنده",
      levels: {
        quick: ["s_price", "s_mortgage", "s_comm"],
        deal: ["s_price", "s_mortgage", "s_tax_muni", "s_comm", "s_holdback"],
        contractor: ["s_price", "s_mortgage", "s_tax_muni", "s_comm", "s_holdback"],
        engineering: ["s_price", "s_mortgage", "s_tax_muni", "s_comm", "s_holdback"]
      },
      fields: [
        { id: "s_price", label: "مبلغ فروش ملک (تومان)", val: "", help: "ثمن معامله." },
        { id: "s_mortgage", label: "مانده وام یا رهن (تومان)", val: "", help: "مبلغ کسرشونده بابت وام یا رهن." },
        { id: "s_tax_muni", label: "مالیات و عوارض/تسویه (تومان)", val: "", help: "مالیات و عوارض قانونی." },
        { id: "s_comm", label: "کمیسیون فروشنده (تومان)", val: "", help: "حق‌الزحمه مشاور." },
        { id: "s_holdback", label: "مبلغ نگهداری‌شده بابت تعهدات (تومان)", val: "", help: "وجه بلوکه‌شده تا تحویل یا سند." }
      ],
      compute() {
        const price = num("s_price"), mortgage = num("s_mortgage"), taxMuni = num("s_tax_muni"), comm = num("s_comm"), holdback = num("s_holdback");
        const deductions = mortgage + taxMuni + comm;
        const netBeforeHoldback = price - deductions;
        const immediateNet = netBeforeHoldback - holdback;
        return {
          rows: [
            ["مبلغ فروش ملک", fmt(price)],
            ["کسورات", fmt(deductions)],
            ["خالص پس از کسورات", fmt(netBeforeHoldback)],
            ["نگهداری‌شده بابت تعهدات", fmt(holdback)]
          ],
          totalLabel: "خالص نقدی در دسترس فروشنده",
          totalVal: fmt(immediateNet)
        };
      }
    },

    rawflip: {
      title: "۴. خرید آپارتمان خام، تکمیل و فروش مجدد",
      levels: {
        quick: ["r_buy", "r_finish", "r_sell"],
        deal: ["r_buy", "r_finish", "r_side_cost", "r_sell"],
        contractor: ["r_buy", "r_finish", "r_side_cost", "r_sell"],
        engineering: ["r_buy", "r_finish", "r_side_cost", "r_sell"]
      },
      fields: [
        { id: "r_buy", label: "قیمت خرید واحد خام (تومان)", val: "", help: "قیمت خرید اولیه." },
        { id: "r_finish", label: "هزینه تکمیل (تومان)", val: "", help: "هزینه تکمیل و تجهیز." },
        { id: "r_side_cost", label: "هزینه‌های جانبی و انتقال (تومان)", val: "", help: "کمیسیون و هزینه‌های جانبی." },
        { id: "r_sell", label: "قیمت فروش واحد تکمیل‌شده (تومان)", val: "", help: "قیمت فروش نهایی." }
      ],
      compute() {
        const buy = num("r_buy"), finish = num("r_finish"), side = num("r_side_cost"), sell = num("r_sell");
        const totalInvested = buy + finish + side;
        const netGain = sell - totalInvested;
        const roi = totalInvested > 0 ? ((netGain / totalInvested) * 100).toFixed(1) : "0";
        return {
          rows: [
            ["خرید خام", fmt(buy)],
            ["هزینه تکمیل", fmt(finish)],
            ["هزینه‌های جانبی", fmt(side)],
            ["جمع سرمایه", fmt(totalInvested)],
            ["بازده نسبی سرمایه", roi + " درصد"]
          ],
          totalLabel: "سود خالص برآوردی",
          totalVal: fmt(netGain)
        };
      }
    },

    installment: {
      title: "۵. زمان‌بندی اقساط و تعهدات قرارداد",
      levels: {
        quick: ["i_total", "i_down_pct", "i_deed_pct"],
        deal: ["i_total", "i_down_pct", "i_deed_pct", "i_handover_pct"],
        contractor: ["i_total", "i_down_pct", "i_deed_pct", "i_handover_pct"],
        engineering: ["i_total", "i_down_pct", "i_deed_pct", "i_handover_pct"]
      },
      fields: [
        { id: "i_total", label: "مبلغ کل قرارداد (تومان)", val: "", help: "مبلغ کل مبایعه‌نامه." },
        { id: "i_down_pct", label: "پیش‌پرداخت قرارداد (%)", val: "", decimal: true, help: "درصد پرداختی هنگام قرارداد." },
        { id: "i_deed_pct", label: "پرداخت انتقال سند (%)", val: "", decimal: true, help: "درصد پرداختی در دفترخانه." },
        { id: "i_handover_pct", label: "پرداخت تحویل ملک (%)", val: "", decimal: true, help: "درصد پرداختی هنگام تحویل." }
      ],
      compute() {
        const total = num("i_total"), p1 = num("i_down_pct"), p2 = num("i_deed_pct"), p3 = num("i_handover_pct");
        const p4 = Math.max(0, 100 - (p1 + p2 + p3));
        if (p1 + p2 + p3 > 100) return { rows: [["خطا", "جمع درصدها بیش از ۱۰۰ است"]], totalLabel: "محاسبه انجام نشد", totalVal: "درصدها را اصلاح کنید" };
        return {
          rows: [
            ["پیش‌پرداخت (" + p1 + "%)", fmt(total * (p1 / 100))],
            ["انتقال سند (" + p2 + "%)", fmt(total * (p2 / 100))],
            ["تحویل ملک (" + p3 + "%)", fmt(total * (p3 / 100))],
            ["قسط نهایی (" + p4 + "%)", fmt(total * (p4 / 100))]
          ],
          totalLabel: "مجموع کل قرارداد",
          totalVal: fmt(total)
        };
      }
    },

    rent: {
      title: "۶. تبدیل رهن و اجاره",
      levels: {
        quick: ["n_dep", "n_rent", "n_new"],
        deal: ["n_dep", "n_rent", "n_new", "n_rate"],
        contractor: ["n_dep", "n_rent", "n_new", "n_rate"],
        engineering: ["n_dep", "n_rent", "n_new", "n_rate"]
      },
      fields: [
        { id: "n_dep", label: "ودیعه فعلی (تومان)", val: "", help: "مبلغ رهن فعلی." },
        { id: "n_rent", label: "اجاره ماهانه فعلی (تومان)", val: "", help: "اجاره ماهانه فعلی." },
        { id: "n_new", label: "ودیعه دلخواه (تومان)", val: "", help: "رهن پیشنهادی جدید." },
        { id: "n_rate", label: "نرخ تبدیل ماهانه (%)", val: "", decimal: true, help: "نرخ تبدیل توافقی." }
      ],
      compute() {
        const k = num("n_rate") / 100, d = num("n_dep"), r = num("n_rent"), n = num("n_new");
        const eq = r + d * k, nr = eq - n * k;
        return {
          rows: [["اجاره معادل بدون ودیعه", fmt(eq)], ["رهن کامل معادل", k > 0 ? fmt(eq / k) : "—"], ["ودیعه دلخواه", fmt(n)]],
          totalLabel: "اجاره ماهانه جدید",
          totalVal: nr >= 0 ? fmt(nr) : "ودیعه از رهن کامل بیشتر است"
        };
      }
    },

    rentcom: {
      title: "۷. کمیسیون رهن و اجاره",
      levels: {
        quick: ["r_type", "r_dep", "r_rent"],
        deal: ["r_type", "r_dep", "r_rent", "r_rate", "r_vat"],
        contractor: ["r_type", "r_dep", "r_rent", "r_conv", "r_rate", "r_vat"],
        engineering: ["r_type", "r_dep", "r_rent", "r_conv", "r_rate", "r_vat"]
      },
      fields: [
        { id: "r_type", label: "نوع قرارداد", val: "plus", options: [["full", "رهن کامل"], ["plus", "رهن و اجاره"], ["pure", "اجاره صرف"], ["renew", "تمدید اجاره"]], help: "در تمدید ضریب ۰٫۱ اعمال می‌شود." },
        { id: "r_dep", label: "مبلغ رهن (تومان)", val: "", help: "مبلغ ودیعه." },
        { id: "r_rent", label: "اجاره ماهانه (تومان)", val: "", help: "اجاره ماهانه." },
        { id: "r_conv", label: "اجاره معادل هر یک میلیون رهن (تومان)", val: "", help: "نرخ تبدیل عرف یا مصوب." },
        { id: "r_rate", label: "ضریب کمیسیون از اجاره یک ماه (%)", val: "", decimal: true, help: "ضریب مصوب." },
        { id: "r_vat", label: "مالیات بر ارزش افزوده (%)", val: "", decimal: true, help: "در صورت شمول مالیات." }
      ],
      compute() {
        const t = document.getElementById("r_type")?.value || "plus";
        const dep = num("r_dep"), rent = num("r_rent");
        const eq = (dep / 1e6) * num("r_conv");
        const base = t === "full" ? eq : t === "pure" ? rent : eq + rent;
        let each = (base * num("r_rate")) / 100;
        if (t === "renew") each *= 0.1;
        const vat = (each * num("r_vat")) / 100;
        if (!base) return { rows: [["توجه", "مبلغ رهن یا اجاره را وارد کنید"]], totalLabel: "نتیجه", totalVal: "—" };
        return {
          rows: [["اجاره ماهانه معادل رهن", fmt(eq)], ["مبنای محاسبه", fmt(base)], ["کمیسیون هر طرف", fmt(each)], ["مالیات هر طرف", fmt(vat)], ["پرداختی هر طرف", fmt(each + vat)]],
          totalLabel: "جمع دو طرف با مالیات",
          totalVal: fmt((each + vat) * 2)
        };
      }
    }
  };

  let activeKey = "commission";
  const inputPanel = document.getElementById("input-panel");
  const resTitle = document.getElementById("res-title");
  const resRows = document.getElementById("res-rows");
  const resTotal = document.getElementById("res-total");
  const errorBox = document.getElementById("error-summary");
  const pngPreview = document.getElementById("png-preview");
  const pngDownloadLink = document.getElementById("png-download-link");
  const stickyBar = document.getElementById("mobile-sticky-summary");
  const cfDrawer = document.getElementById("cf-drawer");

  function renderDescriptionsGuide() {
    const guideEl = document.getElementById("guide");
    const desc = window.CALC_DESCRIPTIONS;
    if (!guideEl || !desc || !desc.calculators) return;
    const order = ["commission", "builder", "seller", "rawflip", "installment", "rent", "rentcom"];
    const sectionsHtml = order
      .map((key) => {
        const item = desc.calculators[key];
        if (!item) return "";
        const tipsHtml =
          Array.isArray(item.tips) && item.tips.length
            ? `<ul class="cg-tips">${item.tips.map((t) => `<li>${t}</li>`).join("")}</ul>`
            : "";
        return `<section id="${item.id}" class="cg"><h2>${item.title}</h2><p>${item.summary}</p>${tipsHtml}</section>`;
      })
      .join("");
    guideEl.innerHTML = `
      <h2>${desc.meta?.title || "راهنمای استفاده از ماشین‌حساب آنلاین املاک"}</h2>
      <p>${desc.meta?.intro || ""}</p>
      ${sectionsHtml}
      <p class="cg-disclaimer">${desc.meta?.disclaimer || ""}</p>
    `;
  }

  function jumpToField(fieldId) {
    const cfg = configs[activeKey];
    let el = document.getElementById(fieldId);
    if (!el && cfg) {
      uiState.level = "engineering";
      if (["b_loan_amt", "b_loan_rate", "b_loan_grace", "b_loan_term"].includes(fieldId)) {
        uiState.loanEnabled = true;
      }
      renderInputs();
      el = document.getElementById(fieldId);
    }
    if (!el) return;
    el.scrollIntoView({ behavior: "smooth", block: "center" });
    el.classList.add("field-invalid-flash");
    setTimeout(() => {
      el.focus({ preventScroll: true });
      if (typeof el.select === "function") el.select();
    }, 250);
    setTimeout(() => el.classList.remove("field-invalid-flash"), 2500);
  }

  function validateActiveCalc(cfg) {
    const errors = [];
    const req = (id, msg) => {
      if (!hasVal(id) || num(id) <= 0) errors.push({ id, msg });
    };
    const nonNeg = (id, label) => {
      if (hasVal(id)) {
        const v = parseRawNumber(document.getElementById(id)?.value);
        if (!Number.isFinite(v) || v < 0) errors.push({ id, msg: `${label} نامعتبر یا منفی است.` });
      }
    };

    if (activeKey === "commission") {
      req("c_deal", "مبلغ مبنای معامله وارد نشده است.");
      req("c_rate", "درصد کمیسیون هر طرف وارد نشده است.");
      nonNeg("c_vat", "درصد مالیات بر ارزش افزوده");
    } else if (activeKey === "builder") {
      req("b_land_area", "متراژ زمین وارد نشده است.");
      req("b_density_pct", "درصد تراکم / سطح اشغال وارد نشده است.");
      req("b_floors_up", "تعداد طبقات روی همکف وارد نشده است.");

      const allStagesManual =
        hasVal("b_structure_cost") &&
        hasVal("b_masonry_cost") &&
        hasVal("b_mep_cost") &&
        hasVal("b_finishing_cost");
      if (!allStagesManual) {
        req("b_cost_m2", "هزینه کل ساخت هر متر زیربنا وارد نشده است (یا هر ۴ مرحله را دستی پر کنید).");
      }

      const useType = document.getElementById("b_use_type")?.value || "mixed";
      if (useType === "commercial") {
        req("b_commercial_m2", "متراژ مفید تجاری وارد نشده است.");
        req("b_comm_sale_price_m2", "قیمت فروش هر متر تجاری وارد نشده است.");
      } else if (useType === "mixed") {
        req("b_sale_price_m2", "قیمت فروش هر متر مسکونی وارد نشده است.");
        if (hasVal("b_commercial_m2") && num("b_commercial_m2") > 0 && num("b_comm_sale_price_m2") <= 0) {
          errors.push({ id: "b_comm_sale_price_m2", msg: "متراژ تجاری وارد شده اما قیمت فروش تجاری خالی است." });
        }
      } else {
        req("b_sale_price_m2", "قیمت فروش هر متر مسکونی وارد نشده است.");
      }

      if (hasVal("b_parking_count") && num("b_parking_count") > 0 && num("b_parking_m2") <= 0) {
        errors.push({ id: "b_parking_m2", msg: "تعداد پارکینگ وارد شده اما متراژ هر پارکینگ خالی یا صفر است." });
      }
      if (hasVal("b_storage_count") && num("b_storage_count") > 0 && num("b_storage_m2") <= 0) {
        errors.push({ id: "b_storage_m2", msg: "تعداد انبار وارد شده اما متراژ هر انبار خالی یا صفر است." });
      }
      if (num("b_density_pct") > 100) {
        errors.push({ id: "b_density_pct", msg: "درصد تراکم / سطح اشغال نباید بیش از ۱۰۰٪ باشد." });
      }
      if (uiState.isPartnership && num("b_owner_share") <= 0) {
        errors.push({ id: "b_owner_share", msg: "در حالت مشارکت در ساخت، درصد سهم مالک باید وارد شود." });
      }
      if (uiState.loanEnabled) {
        req("b_loan_amt", "مبلغ وام ساخت وارد نشده است.");
        req("b_loan_term", "دوره بازپرداخت وام وارد نشده است.");
      }
      ["b_parking_m2", "b_storage_m2", "b_stair_landing_m2", "b_overhang_m2", "b_violation_fine"].forEach((id) => {
        const f = cfg.fields.find((x) => x.id === id);
        if (f) nonNeg(id, f.label);
      });
    } else if (activeKey === "seller") {
      req("s_price", "مبلغ فروش ملک وارد نشده است.");
    } else if (activeKey === "rawflip") {
      req("r_buy", "قیمت خرید واحد خام وارد نشده است.");
      req("r_sell", "قیمت فروش واحد تکمیل‌شده وارد نشده است.");
    } else if (activeKey === "installment") {
      req("i_total", "مبلغ کل قرارداد وارد نشده است.");
      if (num("i_down_pct") + num("i_deed_pct") + num("i_handover_pct") > 100) {
        errors.push({ id: "i_down_pct", msg: "جمع درصدهای پیش‌پرداخت، سند و تحویل بیش از ۱۰۰٪ است." });
      }
    } else if (activeKey === "rent") {
      req("n_rate", "نرخ تبدیل ماهانه (%) وارد نشده است.");
      if (num("n_dep") <= 0 && num("n_rent") <= 0) {
        errors.push({ id: "n_dep", msg: "حداقل یکی از مبلغ ودیعه یا اجاره فعلی باید وارد شود." });
      }
    } else if (activeKey === "rentcom") {
      req("r_rate", "ضریب کمیسیون از اجاره یک ماه وارد نشده است.");
      if (num("r_dep") <= 0 && num("r_rent") <= 0) {
        errors.push({ id: "r_dep", msg: "مبلغ رهن یا اجاره ماهانه وارد نشده است." });
      }
    }

    return errors;
  }

  function saveDraft(cfg) {
    cfg.fields.forEach((f) => {
      const el = document.getElementById(f.id);
      if (el) uiState.draftValues[f.id] = el.value;
    });
  }

  function syncAutoBuiltArea() {
    if (activeKey !== "builder") return;
    const areaEl = document.getElementById("b_area");
    if (!areaEl) return;
    const areas = computeBuilderAreas();
    areaEl.value = areas.totalBuilt > 0 ? areas.totalBuilt.toLocaleString("fa-IR", { maximumFractionDigits: 2 }) : "";
  }

  function renderLevelBar(cfg) {
    const bar = document.createElement("div");
    bar.className = "level-bar";
    bar.innerHTML = LEVELS.map(
      (lv) => `<button type="button" class="lvl-btn ${uiState.level === lv.id ? "is-on" : ""}" data-level="${lv.id}">${lv.label}</button>`
    ).join("");
    bar.querySelectorAll("[data-level]").forEach((btn) =>
      btn.addEventListener("click", () => {
        saveDraft(cfg);
        uiState.level = btn.getAttribute("data-level");
        renderInputs();
      })
    );
    return bar;
  }

  function renderBuilderToolbar(cfg) {
    const bar = document.createElement("div");
    bar.className = "builder-toolbar";
    bar.innerHTML = `
      <div class="bt-row">
        <button type="button" class="bt-chip ${uiState.priceBasis === "PRESENT_VALUE" ? "is-on" : ""}" data-basis="PRESENT_VALUE">قیمت امروز (ارزش فعلی)</button>
        <button type="button" class="bt-chip ${uiState.priceBasis === "NOMINAL_INFLATED" ? "is-on" : ""}" data-basis="NOMINAL_INFLATED">با تورم ماهانه</button>
        <label class="bt-check"><input type="checkbox" id="bt_partner" ${uiState.isPartnership ? "checked" : ""}/> مشارکت در ساخت</label>
        <label class="bt-check"><input type="checkbox" id="bt_loan" ${uiState.loanEnabled ? "checked" : ""}/> وام ساخت</label>
      </div>
      <div class="bt-row">
        <button type="button" class="bt-chip ${uiState.solveFor === "PROFIT" ? "is-on" : ""}" data-solve="PROFIT">سود نهایی</button>
        <button type="button" class="bt-chip ${uiState.solveFor === "MAX_LAND_PRICE" ? "is-on" : ""}" data-solve="MAX_LAND_PRICE" ${uiState.isPartnership ? "disabled" : ""}>سقف خرید زمین</button>
        <button type="button" class="bt-chip ${uiState.solveFor === "TARGET_SALE_PRICE" ? "is-on" : ""}" data-solve="TARGET_SALE_PRICE">قیمت فروش هدف</button>
        <button type="button" class="bt-chip ${uiState.solveFor === "MAX_CONSTRUCTION_BUDGET" ? "is-on" : ""}" data-solve="MAX_CONSTRUCTION_BUDGET">سقف هزینه ساخت</button>
      </div>
    `;
    bar.querySelectorAll("[data-basis]").forEach((b) =>
      b.addEventListener("click", () => {
        saveDraft(cfg);
        uiState.priceBasis = b.getAttribute("data-basis");
        renderInputs();
      })
    );
    bar.querySelectorAll("[data-solve]").forEach((b) =>
      b.addEventListener("click", () => {
        if (b.disabled) return;
        saveDraft(cfg);
        uiState.solveFor = b.getAttribute("data-solve");
        renderInputs();
      })
    );
    bar.querySelector("#bt_partner").addEventListener("change", (e) => {
      saveDraft(cfg);
      uiState.isPartnership = e.target.checked;
      if (uiState.isPartnership && uiState.solveFor === "MAX_LAND_PRICE") uiState.solveFor = "PROFIT";
      renderInputs();
    });
    bar.querySelector("#bt_loan").addEventListener("change", (e) => {
      uiState.loanEnabled = e.target.checked;
      renderInputs();
    });
    return bar;
  }

  function renderInputs() {
    const cfg = configs[activeKey];
    const allowedIds = new Set((cfg.levels && cfg.levels[uiState.level]) || cfg.fields.map((f) => f.id));
    if (activeKey === "builder") {
      const useType = uiState.draftValues.b_use_type || "mixed";
      if (useType === "commercial") {
        allowedIds.delete("b_units_net_m2");
        allowedIds.delete("b_sale_price_m2");
        allowedIds.add("b_comm_sale_price_m2");
      }
      if (uiState.solveFor !== "PROFIT") allowedIds.add("b_target_roi");
      if (uiState.loanEnabled) {
        ["b_loan_amt", "b_loan_rate", "b_loan_grace", "b_loan_term"].forEach((id) => allowedIds.add(id));
      }
    }

    inputPanel.innerHTML = "<h2 style='margin:0 0 10px;font-size:1.05rem;'>ورودی‌های محاسبه</h2>";
    inputPanel.appendChild(renderLevelBar(cfg));
    if (cfg.customRender) inputPanel.appendChild(renderBuilderToolbar(cfg));

    cfg.fields
      .filter((f) => allowedIds.has(f.id))
      .forEach((f) => {
        const wrap = document.createElement("div");
        wrap.className = "field";

        const head = document.createElement("div");
        head.className = "field-head";
        const lbl = document.createElement("label");
        lbl.setAttribute("for", f.id);
        lbl.textContent = f.label;
        if (f.auto) {
          const badge = document.createElement("span");
          badge.className = "auto-badge";
          badge.textContent = "خودکار";
          lbl.appendChild(badge);
        }
        head.appendChild(lbl);

        const inp = document.createElement(f.options ? "select" : "input");
        if (f.options) {
          f.options.forEach((o) => inp.add(new Option(o[1], o[0])));
        } else {
          inp.type = "text";
          inp.inputMode = "decimal";
          inp.autocomplete = "off";
          if (f.decimal) inp.dir = "ltr";
        }
        inp.id = f.id;
        inp.value = uiState.draftValues[f.id] !== undefined ? uiState.draftValues[f.id] : f.val;
        if (f.auto) inp.readOnly = true;

        const isMoney = /تومان/.test(f.label);
        const isDecimal = Boolean(f.decimal);
        const subHint = document.createElement("div");
        subHint.className = "hint";

        const syncSub = () => {
          if (f.options) return;
          if (isMoney) {
            const n = num(f.id);
            subHint.textContent = n > 0 ? fmtShort(n) + " تومان" : "";
          } else if (isDecimal && hasVal(f.id)) {
            const p = parseRawNumber(inp.value);
            subHint.textContent = Number.isFinite(p) ? "مقدار ثبت‌شده: " + p.toLocaleString("fa-IR", { maximumFractionDigits: 3 }) : "عدد نامعتبر";
          } else {
            subHint.textContent = "";
          }
        };

        if (!f.options) {
          if (isMoney && !isDecimal && inp.value) {
            inp.value = formatMoneyGrouping(inp.value);
          }
          inp.addEventListener("input", () => {
            if (isMoney && !isDecimal) {
              const g = formatMoneyGrouping(inp.value);
              if (g !== inp.value) inp.value = g;
            }
            uiState.draftValues[f.id] = inp.value;
            if (!f.auto) syncAutoBuiltArea();
            syncSub();
            renderOutput();
          });
        }

        inp.addEventListener("change", () => {
          uiState.draftValues[f.id] = inp.value;
          if (f.id === "b_use_type") {
            renderInputs();
            return;
          }
          if (!f.auto) syncAutoBuiltArea();
          syncSub();
          renderOutput();
        });

        wrap.appendChild(head);
        if (f.help) {
          const tipEl = document.createElement("div");
          tipEl.className = "field-help";
          tipEl.textContent = "! " + f.help;
          wrap.appendChild(tipEl);
        }
        wrap.appendChild(inp);
        if (!f.options && (isMoney || isDecimal)) {
          wrap.appendChild(subHint);
          syncSub();
        }
        inputPanel.appendChild(wrap);
      });

    syncAutoBuiltArea();
    renderOutput();
  }

  function renderOutput() {
    const cfg = configs[activeKey];
    const out = cfg.compute();
    const errors = validateActiveCalc(cfg);
    resTitle.textContent = cfg.title;

    if (errorBox) {
      if (errors.length > 0) {
        errorBox.hidden = false;
        errorBox.innerHTML =
          "<strong>لطفاً موارد زیر را اصلاح کنید (برای رفتن به هر خانه روی آن کلیک کنید):</strong>" +
          errors
            .map(
              (err) =>
                `<button type="button" class="err-jump-btn" data-jump="${err.id}">• ${err.msg}</button>`
            )
            .join("");
        errorBox.querySelectorAll("[data-jump]").forEach((btn) =>
          btn.addEventListener("click", () => jumpToField(btn.getAttribute("data-jump")))
        );
      } else {
        errorBox.hidden = true;
        errorBox.innerHTML = "";
      }
    }

    const pi = document.getElementById("print-inputs");
    if (pi) {
      pi.textContent = "";
      cfg.fields.forEach((fl) => {
        const el = document.getElementById(fl.id);
        if (!el || !el.value) return;
        const row = document.createElement("div");
        const a = document.createElement("span");
        a.textContent = fl.label;
        const b = document.createElement("strong");
        b.textContent = el.tagName === "SELECT" ? el.options[el.selectedIndex].text : el.value;
        row.appendChild(a);
        row.appendChild(b);
        pi.appendChild(row);
      });
    }

    resRows.innerHTML = out.rows
      .map((r) => '<div class="result-row"><span>' + r[0] + "</span><strong>" + r[1] + "</strong></div>")
      .join("");
    resTotal.innerHTML = "<span>" + out.totalLabel + "</span><span>" + out.totalVal + "</span>";

    if (stickyBar && activeKey === "builder" && out.stickySummary) {
      const s = out.stickySummary;
      stickyBar.hidden = false;
      stickyBar.innerHTML = `
        ${s.warning ? `<div class="sticky-warn">${s.warning}</div>` : ""}
        <div class="sticky-grid">
          <div><small>${s.col1Label}</small><strong>${s.col1Val}</strong></div>
          <div><small>${s.col2Label}</small><strong>${s.col2Val}</strong></div>
          <div><small>${s.col3Label}</small><strong>${s.col3Val}</strong></div>
          <button type="button" class="btn btn-primary" id="open-cf-btn">جریان نقدی</button>
        </div>
      `;
      const openBtn = document.getElementById("open-cf-btn");
      if (openBtn && cfDrawer) {
        openBtn.onclick = () => {
          const tbody = cfDrawer.querySelector("tbody");
          if (tbody) {
            tbody.innerHTML = uiState.cashFlowRows
              .map(
                (row) =>
                  `<tr><td>${row.month}</td><td>${fmtShort(row.inflow)}</td><td>${fmtShort(row.outflow)}</td><td>${fmtShort(row.cum)}</td></tr>`
              )
              .join("");
          }
          cfDrawer.hidden = false;
        };
      }
    } else if (stickyBar) {
      stickyBar.hidden = true;
    }
    return out;
  }

  window.addEventListener("beforeprint", () => {
    const d = document.querySelector(".pf-date");
    if (d) d.textContent = "تاریخ تهیه گزارش: " + new Date().toLocaleDateString("fa-IR");
  });

  const closeCf = document.getElementById("close-cf-btn");
  if (closeCf && cfDrawer) closeCf.addEventListener("click", () => (cfDrawer.hidden = true));

  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      saveDraft(configs[activeKey]);
      document.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      activeKey = btn.getAttribute("data-calc");
      pngPreview.style.display = "none";
      pngDownloadLink.style.display = "none";
      renderInputs();
    });
  });

  document.getElementById("reset-calc-btn").addEventListener("click", () => {
    uiState.draftValues = {};
    renderInputs();
  });

  const printBtn = document.querySelector("[data-print]");
  if (printBtn) printBtn.addEventListener("click", () => window.print());

  document.getElementById("export-png-btn").addEventListener("click", async () => {
    const out = renderOutput();
    if (document.fonts) await document.fonts.ready;
    const logo = await new Promise((r) => {
      const im = new Image();
      im.onload = () => r(im);
      im.onerror = () => r(null);
      im.src = "/assets/logo.webp";
    });
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    const rows = out.rows.concat([[out.totalLabel, out.totalVal]]);
    canvas.width = 900;
    canvas.height = 290 + rows.length * 76;
    ctx.direction = "rtl";
    ctx.textAlign = "right";
    const text = (t, y, size, color, bold) => {
      ctx.font = (bold ? "bold " : "") + size + "px Tahoma, sans-serif";
      ctx.fillStyle = color;
      ctx.fillText(t, 860, y, 820);
    };
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, 900, canvas.height);
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(0, 0, 900, 100);
    if (logo) {
      ctx.fillStyle = "#fff";
      ctx.fillRect(20, 14, 72, 72);
      ctx.drawImage(logo, 22, 16, 68, 68);
    }
    text("املاک پالادیوم — منطقه ۱۰ شیراز", 42, 26, "#fff", true);
    text("شهرک شهید بهشتی، خ خسرو آزادی، ساختمان هوم مهر ۲ | ۰۹۹۹۹۹۵۹۳۶۹ - ۰۹۹۹۹۹۵۹۳۷۰", 78, 16, "#cbd5e1");
    text(resTitle.textContent, 140, 21, "#0f172a", true);
    let y = 185;
    rows.forEach((r, i) => {
      if (i === rows.length - 1) {
        ctx.fillStyle = "#fef3c7";
        ctx.fillRect(20, y - 28, 860, 72);
      }
      text(r[0], y, 16, "#475569");
      text(r[1], y + 32, 20, "#0f172a", true);
      y += 76;
    });
    text("تلفن مستقیم: ۰۹۹۹۹۹۵۹۳۶۹ • ۰۹۹۹۹۹۵۹۳۷۰ | www.amlakpalladium.ir | @amlakpalladium_ir", canvas.height - 44, 15, "#0f172a", true);
    text("برآورد غیررسمی بر اساس اعداد واردشده؛ جای مشاوره حقوقی یا نرخ‌نامه رسمی را نمی‌گیرد.", canvas.height - 18, 13, "#64748b");
    const dataUrl = canvas.toDataURL("image/png");
    pngPreview.src = dataUrl;
    pngPreview.style.display = "block";
    pngDownloadLink.href = dataUrl;
    pngDownloadLink.style.display = "inline-block";
  });

  renderDescriptionsGuide();
  renderInputs();
})();
