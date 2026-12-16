
    (function () {
      const fmt = (n) => { const v = Math.round(Number(n) || 0); return (v < 0 ? "منفی " : "") + Math.abs(v).toLocaleString("fa-IR") + " تومان"; };
      const num = (id) => {
        const el = document.getElementById(id);
        if (!el) return 0;
        const cleaned = String(el.value || "").replace(/[۰-۹]/g, d => "۰۱۲۳۴۵۶۷۸۹".indexOf(d)).replace(/[٠-٩]/g, d => "٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(/٫/g, ".").replace(/[^0-9.]/g, "");
        return Math.min(parseFloat(cleaned) || 0, 1e15);
      };

      const configs = {
        commission: {
          title: "۱. محاسبه کمیسیون",
          fields: [
            { id: "c_deal", label: "مبلغ مبنای محاسبه (تومان)", val: "" },
            { id: "c_rate", label: "درصد کمیسیون هر طرف (طبق نرخ‌نامه مصوب)", val: "" },
            { id: "c_vat", label: "مالیات بر ارزش افزوده (%)", val: 10 }
          ],
          compute() {
            const each = num("c_deal") * num("c_rate") / 100, vat = each * num("c_vat") / 100;
            const note = ["توجه", "دریافت مبلغ بیش از تعرفه مصوب مجاز نیست"];
            if (!each) return { rows: [note], totalLabel: "نتیجه", totalVal: "مبلغ و درصد را وارد کنید" };
            return {
              rows: [["حق‌الزحمه هر طرف", fmt(each)], ["مالیات هر طرف", fmt(vat)], ["پرداختی هر طرف", fmt(each + vat)], note],
              totalLabel: "جمع دو طرف با مالیات",
              totalVal: fmt((each + vat) * 2)
            };
          }
        },
        builder: {
          title: "۲. برآورد پروژه برای سازندگان و مهندسان",
          fields: [
            { id: "b_area", label: "متراژ کل زیربنا (متر مربع)", val: 1200 },
            { id: "b_cost_m2", label: "هزینه ساخت هر متر مربع (تومان)", val: 22000000 },
            { id: "b_permit_fee", label: "عوارض، نظام مهندسی و مجوزها (تومان)", val: 1800000000 },
            { id: "b_sale_price_m2", label: "قیمت فروش پیش‌بینی‌شده هر متر (تومان)", val: 55000000 },
            { id: "b_partner_share", label: "سهم سازنده از فروش ناخالص (%)", val: 50, step: "1" }
          ],
          compute() {
            const area = num("b_area");
            const costM2 = num("b_cost_m2");
            const permit = num("b_permit_fee");
            const sellM2 = num("b_sale_price_m2");
            const share = num("b_partner_share") / 100;
            const constructionCost = area * costM2;
            const totalCost = constructionCost + permit;
            const grossSales = area * sellM2;
            const builderShareGross = grossSales * share;
            const netProfit = builderShareGross - totalCost;
            return {
              rows: [
                ["هزینه ساخت کل زیربنا", fmt(constructionCost)],
                ["عوارض، مهندسی و هزینه‌های جانبی", fmt(permit)],
                ["کل هزینه برآوردی پروژه", fmt(totalCost)],
                ["ارزش فروش ناخالص کل بنا", fmt(grossSales)],
                ["سهم ناخالص سازنده", fmt(builderShareGross)],
                ["قیمت فروش سربه‌سر هر متر", area * share > 0 ? fmt(totalCost / (area * share)) : "—"]
              ],
              totalLabel: "سود/زیان برآوردی سازنده",
              totalVal: fmt(netProfit)
            };
          }
        },
        seller: {
          title: "۳. محاسبه خالص دریافتی فروشنده",
          fields: [
            { id: "s_price", label: "مبلغ فروش ملک (تومان)", val: 9500000000 },
            { id: "s_mortgage", label: "مانده وام یا رهن مستأجر/بانک (تومان)", val: 700000000 },
            { id: "s_tax_muni", label: "مالیات نقل‌وانتقال و عوارض/تسویه (تومان)", val: 250000000 },
            { id: "s_comm", label: "کمیسیون فروشنده (تومان)", val: 95000000 },
            { id: "s_holdback", label: "مبلغ نگهداری‌شده بابت تعهد سند/تحویل (تومان)", val: 500000000 }
          ],
          compute() {
            const price = num("s_price");
            const mortgage = num("s_mortgage");
            const taxMuni = num("s_tax_muni");
            const comm = num("s_comm");
            const holdback = num("s_holdback");
            const deductions = mortgage + taxMuni + comm;
            const netBeforeHoldback = price - deductions;
            const immediateNet = netBeforeHoldback - holdback;
            return {
              rows: [
                ["مبلغ فروش ملک", fmt(price)],
                ["کسورات (وام/رهن + مالیات/عوارض + کمیسیون)", fmt(deductions)],
                ["خالص دریافتی پس از کسورات", fmt(netBeforeHoldback)],
                ["مبلغ نگهداری‌شده تا انجام تعهدات تکمیلی", fmt(holdback)]
              ],
              totalLabel: "خالص نقدی در دسترس فروشنده",
              totalVal: fmt(immediateNet)
            };
          }
        },
        rawflip: {
          title: "۴. خرید آپارتمان خام، تکمیل و فروش مجدد",
          fields: [
            { id: "r_buy", label: "قیمت خرید واحد خام (تومان)", val: 6200000000 },
            { id: "r_finish", label: "هزینه تکمیل (کابینت، شیرآلات، پکیج، نورپردازی و...)", val: 1100000000 },
            { id: "r_side_cost", label: "هزینه‌های جانبی، کمیسیون و انتقال (تومان)", val: 320000000 },
            { id: "r_sell", label: "قیمت فروش واحد تکمیل‌شده (تومان)", val: 8900000000 }
          ],
          compute() {
            const buy = num("r_buy");
            const finish = num("r_finish");
            const side = num("r_side_cost");
            const sell = num("r_sell");
            const totalInvested = buy + finish + side;
            const netGain = sell - totalInvested;
            const roi = totalInvested > 0 ? ((netGain / totalInvested) * 100).toFixed(1) : "0";
            return {
              rows: [
                ["قیمت خرید واحد خام", fmt(buy)],
                ["هزینه تکمیل و تجهیز داخلی", fmt(finish)],
                ["هزینه‌های جانبی و معاملاتی", fmt(side)],
                ["جمع کل سرمایه به‌کاررفته", fmt(totalInvested)],
                ["بازده نسبی سرمایه", roi + " درصد"]
              ],
              totalLabel: "سود خالص برآوردی فروش پس از تکمیل",
              totalVal: fmt(netGain)
            };
          }
        },
        installment: {
          title: "۵. زمان‌بندی اقساط و تعهدات قرارداد",
          fields: [
            { id: "i_total", label: "مبلغ کل قرارداد (تومان)", val: 7000000000 },
            { id: "i_down_pct", label: "پیش‌پرداخت زمان تنظیم قرارداد (%)", val: 40, step: "5" },
            { id: "i_deed_pct", label: "پرداخت هم‌زمان با انتقال رسمی سند (%)", val: 30, step: "5" },
            { id: "i_handover_pct", label: "پرداخت زمان تحویل کلید و ملک (%)", val: 20, step: "5" }
          ],
          compute() {
            const total = num("i_total");
            const p1 = num("i_down_pct");
            const p2 = num("i_deed_pct");
            const p3 = num("i_handover_pct");
            const p4 = Math.max(0, 100 - (p1 + p2 + p3));
            if (p1 + p2 + p3 > 100) return { rows: [["خطا", "جمع درصدها بیش از ۱۰۰ است"]], totalLabel: "محاسبه انجام نشد", totalVal: "درصدها را اصلاح کنید" };
            return {
              rows: [
                ["پیش‌پرداخت قرارداد (" + p1 + "%)", fmt(total * (p1 / 100))],
                ["مرحله انتقال سند (" + p2 + "%)", fmt(total * (p2 / 100))],
                ["مرحله تحویل ملک (" + p3 + "%)", fmt(total * (p3 / 100))],
                ["قسط نهایی / تعهدات تکمیلی (" + p4 + "%)", fmt(total * (p4 / 100))]
              ],
              totalLabel: "مجموع کل قرارداد",
              totalVal: fmt(total)
            };
          }
        },
        rentcom: {
          title: "۷. کمیسیون رهن و اجاره",
          fields: [
            { id: "r_type", label: "نوع قرارداد", val: "plus", options: [["full", "رهن کامل"], ["plus", "رهن و اجاره"], ["pure", "اجاره صرف"], ["renew", "تمدید اجاره"]] },
            { id: "r_dep", label: "مبلغ رهن (تومان)", val: "" },
            { id: "r_rent", label: "اجاره ماهانه (تومان)", val: "" },
            { id: "r_conv", label: "اجاره معادل هر یک میلیون رهن (تومان)", val: 30000 },
            { id: "r_rate", label: "ضریب کمیسیون از اجاره یک ماه (٪)", val: 25 },
            { id: "r_vat", label: "مالیات بر ارزش افزوده (%)", val: 10 }
          ],
          compute() {
            const t = document.getElementById("r_type").value, dep = num("r_dep"), rent = num("r_rent");
            const eq = dep / 1e6 * num("r_conv");
            const base = t === "full" ? eq : t === "pure" ? rent : eq + rent;
            let each = base * num("r_rate") / 100;
            if (t === "renew") each *= 0.1;
            const vat = each * num("r_vat") / 100;
            if (!base) return { rows: [["توجه", "مبلغ رهن یا اجاره را وارد کنید"]], totalLabel: "نتیجه", totalVal: "—" };
            return {
              rows: [["اجاره ماهانه معادل رهن", fmt(eq)], ["مبنای محاسبه", fmt(base)], ["کمیسیون هر طرف", fmt(each)], ["مالیات هر طرف", fmt(vat)], ["پرداختی هر طرف", fmt(each + vat)]],
              totalLabel: "جمع دو طرف با مالیات",
              totalVal: fmt((each + vat) * 2)
            };
          }
        },
        rent: {
          title: "۶. تبدیل رهن و اجاره",
          fields: [
            { id: "n_dep", label: "ودیعه فعلی (تومان)", val: 500000000 },
            { id: "n_rent", label: "اجاره ماهانه فعلی (تومان)", val: 10000000 },
            { id: "n_new", label: "ودیعه دلخواه (تومان)", val: 800000000 },
            { id: "n_rate", label: "نرخ تبدیل ماهانه توافقی (%)", val: 3 }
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
        rentComm: {
          title: "۷. کمیسیون رهن و اجاره",
          fields: [
            { id: "m_type", label: "نوع قرارداد", val: "both", options: [["full", "رهن کامل"], ["both", "رهن و اجاره"], ["pure", "اجاره صرف"], ["renew", "تمدید اجاره"]] },
            { id: "m_dep", label: "مبلغ رهن (تومان)", val: "" },
            { id: "m_rent", label: "اجاره ماهانه (تومان)", val: "" },
            { id: "m_conv", label: "تبدیل رهن به اجاره ماهانه (%)", val: 3 },
            { id: "m_pct", label: "درصد کمیسیون از مبلغ پایه (طبق نرخ‌نامه مصوب)", val: "" },
            { id: "m_vat", label: "مالیات بر ارزش افزوده (%)", val: 10 }
          ],
          compute() {
            const t = document.getElementById("m_type").value, dep = num("m_dep"), rent = num("m_rent");
            const eq = dep * num("m_conv") / 100;
            const base = t === "full" ? eq : t === "pure" ? rent : rent + eq;
            const factor = t === "renew" ? 0.1 : 1;
            const each = base * num("m_pct") / 100 * factor, vat = each * num("m_vat") / 100;
            const note = ["توجه", "فقط طبق نرخ‌نامه مصوب دریافت شود"];
            if (!each) return { rows: [["مبلغ پایه", fmt(base)], note], totalLabel: "نتیجه", totalVal: "مبالغ و درصد را وارد کنید" };
            return { rows: [["مبلغ پایه (اجاره ماهانه معادل)", fmt(base)], ["کمیسیون هر طرف", fmt(each)], ["مالیات هر طرف", fmt(vat)], ["پرداختی هر طرف", fmt(each + vat)], note], totalLabel: "جمع دو طرف با مالیات", totalVal: fmt((each + vat) * 2) };
          }
        }
      };

      let activeKey = "commission";
      const inputPanel = document.getElementById("input-panel");
      const resTitle = document.getElementById("res-title");
      const resRows = document.getElementById("res-rows");
      const resTotal = document.getElementById("res-total");
      const pngPreview = document.getElementById("png-preview");
      const pngDownloadLink = document.getElementById("png-download-link");

      function groupDigits(v) {
        const s = String(v == null ? "" : v).replace(/[0-9]/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[d]).replace(/[٠-٩]/g, (d) => "۰۱۲۳۴۵۶۷۸۹"["٠١٢٣٤٥٦٧٨٩".indexOf(d)]).replace(/٬|,/g, "");
        const m = s.match(/^([۰-۹]*)(٫|\.)?([۰-۹]*)/);
        if (!m) return "";
        const ip = m[1].replace(/\B(?=([۰-۹]{3})+(?![۰-۹]))/g, "٬");
        return ip + (m[2] ? "٫" + m[3] : "");
      }

      function renderInputs() {
        const cfg = configs[activeKey];
        inputPanel.innerHTML = "<h2 style='margin:0 0 14px;font-size:1.05rem;'>ورودی‌های محاسبه</h2>";
        cfg.fields.forEach((f) => {
          const wrap = document.createElement("div");
          wrap.className = "field";
          const lbl = document.createElement("label");
          lbl.setAttribute("for", f.id);
          lbl.textContent = f.label;
          const inp = document.createElement(f.options ? "select" : "input");
          if (f.options) f.options.forEach((o) => inp.add(new Option(o[1], o[0])));
          else { inp.type = "text"; inp.inputMode = "decimal"; inp.autocomplete = "off"; }
          inp.id = f.id;
          inp.value = f.val;
          if (f.step) inp.step = f.step;
          const isPct = /%|٪|درصد/.test(f.label);
          if (!f.options && !isPct) {
            inp.value = groupDigits(inp.value);
            inp.addEventListener("input", () => {
              const raw = inp.value, pos = inp.selectionStart || 0;
              const digitsBefore = raw.slice(0, pos).replace(/[^0-9۰-۹٠-٩]/g, "").length;
              const g = groupDigits(raw);
              if (g !== raw) {
                inp.value = g;
                let c = 0, np = 0;
                while (np < g.length && c < digitsBefore) { if (/[۰-۹]/.test(g[np])) c++; np++; }
                try { inp.setSelectionRange(np, np); } catch (e) {}
              }
            });
          }
          inp.addEventListener("input", renderOutput);
          inp.addEventListener("change", renderOutput);
          wrap.appendChild(lbl);
          wrap.appendChild(inp);
          inputPanel.appendChild(wrap);
        });
        renderOutput();
      }

      function renderOutput() {
        const cfg = configs[activeKey];
        const out = cfg.compute();
        resTitle.textContent = cfg.title;
        const pi = document.getElementById("print-inputs");
        if (pi) {
          pi.textContent = "";
          cfg.fields.forEach((fl) => {
            const el = document.getElementById(fl.id);
            if (!el) return;
            const row = document.createElement("div");
            const a = document.createElement("span"); a.textContent = fl.label;
            const b = document.createElement("strong"); b.textContent = el.tagName === "SELECT" ? el.options[el.selectedIndex].text : (el.value || "—");
            row.appendChild(a); row.appendChild(b); pi.appendChild(row);
          });
        }
        resRows.innerHTML = out.rows
          .map(
            (r) =>
              '<div class="result-row"><span>' +
              r[0] +
              '</span><strong>' +
              r[1] +
              '</strong></div>'
          )
          .join("");
        resTotal.innerHTML =
          "<span>" + out.totalLabel + "</span><span>" + out.totalVal + "</span>";
        return out;
      }

      document.querySelectorAll(".tab-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          document.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("active"));
          btn.classList.add("active");
          activeKey = btn.getAttribute("data-calc");
          pngPreview.style.display = "none";
          pngDownloadLink.style.display = "none";
          renderInputs();
      window.addEventListener("beforeprint", () => { const d = document.querySelector(".pf-date"); if (d) d.textContent = "تاریخ تهیه گزارش: " + new Date().toLocaleDateString("fa-IR"); });
        });
      });

      document.getElementById("reset-calc-btn").addEventListener("click", renderInputs);

      document.getElementById("export-png-btn").addEventListener("click", async () => {
        const out = renderOutput();
        if (document.fonts) await document.fonts.ready;
        const logo = await new Promise((r) => { const im = new Image(); im.onload = () => r(im); im.onerror = () => r(null); im.src = "/assets/logo.webp"; });
        const canvas = document.createElement("canvas");
        const ctx = canvas.getContext("2d");
        const rows = out.rows.concat([[out.totalLabel, out.totalVal]]);
        canvas.width = 900;
        canvas.height = 290 + rows.length * 82;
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
        if (logo) { ctx.fillStyle = "#fff"; ctx.fillRect(20, 14, 72, 72); ctx.drawImage(logo, 22, 16, 68, 68); }
        text("املاک پالادیوم — منطقه ۱۰ شیراز", 42, 26, "#fff", true);
        text("شهرک شهید بهشتی، خ خسرو آزادی، ساختمان هوم مهر ۲ | ۰۹۹۹۹۹۵۹۳۶۹ - ۰۹۹۹۹۹۵۹۳۷۰", 78, 16, "#cbd5e1");
        text(resTitle.textContent, 140, 21, "#0f172a", true);
        let y = 185;
        rows.forEach((r, i) => {
          if (i === rows.length - 1) { ctx.fillStyle = "#fef3c7"; ctx.fillRect(20, y - 28, 860, 76); }
          text(r[0], y, 16, "#475569");
          text(r[1], y + 32, 21, "#0f172a", true);
          y += 82;
        });
        text("تلفن مستقیم: ۰۹۹۹۹۹۵۹۳۶۹ • ۰۹۹۹۹۹۵۹۳۷۰ | www.amlakpalladium.ir | @amlakpalladium_ir", canvas.height - 44, 15, "#0f172a", true);
        text("برآورد غیررسمی بر اساس اعداد واردشده؛ جای مشاوره حقوقی یا نرخ‌نامه رسمی را نمی‌گیرد.", canvas.height - 18, 13, "#64748b");
        const dataUrl = canvas.toDataURL("image/png");
        pngPreview.src = dataUrl;
        pngPreview.style.display = "block";
        pngDownloadLink.href = dataUrl;
        pngDownloadLink.style.display = "inline-block";
      });

      renderInputs();
    })();
  