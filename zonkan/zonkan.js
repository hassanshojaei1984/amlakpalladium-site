(function () {
  "use strict";

  var STORAGE_KEY = "palladium-zonkan-v1";
  var TRANSACTIONS = {
    sale: { label: "فروش", types: ["آپارتمان", "ویلا", "حیاط‌دار", "زمین", "دفتر کار", "مغازه", "مستغلات", "کلنگی", "انبار", "باغ", "کارگاه", "زیرزمین", "سوئیت"] },
    rent: { label: "اجاره", types: ["آپارتمان", "ویلا", "حیاط‌دار", "دفتر کار", "مغازه", "مستغلات", "انبار", "باغ", "کارگاه", "زیرزمین", "سوئیت"] },
    partnership: { label: "مشارکت در ساخت", types: ["زمین", "کلنگی"] },
    presale: { label: "پیش‌فروش", types: ["آپارتمان", "ویلا", "دفتر کار", "مغازه"] }
  };
  var SOURCE_LABELS = {
    direct: "فایل مستقیم",
    official: "دفتر رسمی",
    mobile: "کارشناس سیار غیررسمی"
  };

  function defaultState() {
    return {
      records: [],
      groups: [
        { id: "official", name: "دفتر رسمی", permissions: { edit: true, viewPrice: true, viewContact: false }, hidePrice: false, hideContact: true },
        { id: "mobile", name: "کارشناس سیار", permissions: { edit: false, viewPrice: false, viewContact: false }, hidePrice: true, hideContact: true }
      ],
      members: [],
      audit: [],
      activeMemberId: ""
    };
  }

  function getPropertyTypes(transaction) {
    return TRANSACTIONS[transaction] ? TRANSACTIONS[transaction].types.slice() : [];
  }

  function calculateSkeletonCost(total, mode, manualAmount) {
    var totalValue = Number(total);
    if (!Number.isFinite(totalValue) || totalValue < 0) throw new RangeError("کل هزینه ساخت باید عددی نامنفی باشد.");
    if (mode === "manual") {
      if (manualAmount === "" || manualAmount == null) throw new RangeError("برای حالت دستی، مبلغ تا اسکلت را وارد کنید.");
      var manualValue = Number(manualAmount);
      if (!Number.isFinite(manualValue) || manualValue < 0) throw new RangeError("مبلغ دستی باید عددی نامنفی باشد.");
      if (manualValue > totalValue) throw new RangeError("مبلغ دستی نمی‌تواند از کل هزینه ساخت بیشتر باشد.");
      return manualValue;
    }
    return Math.round(totalValue * 0.4);
  }

  function escapeHtml(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (char) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char];
    });
  }

  function formatNumber(value) {
    return new Intl.NumberFormat("fa-IR").format(Number(value) || 0);
  }

  function readState() {
    var raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultState();
    var state = JSON.parse(raw);
    if (!state || !Array.isArray(state.records) || !Array.isArray(state.groups) ||
        !Array.isArray(state.members) || !Array.isArray(state.audit)) {
      throw new Error("ساختار اطلاعات ذخیره‌شده معتبر نیست.");
    }
    return state;
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = {
      TRANSACTIONS: TRANSACTIONS,
      getPropertyTypes: getPropertyTypes,
      calculateSkeletonCost: calculateSkeletonCost
    };
  }
  if (typeof document === "undefined") return;

  var state;
  var selectedRecordId = "";
  var $ = function (selector, root) { return (root || document).querySelector(selector); };
  var $$ = function (selector, root) { return Array.prototype.slice.call((root || document).querySelectorAll(selector)); };
  var status = $("#save-status");

  function setStatus(message, isError) {
    status.textContent = message;
    status.classList.toggle("z-status-error", Boolean(isError));
  }

  function saveState() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      setStatus("ذخیره‌شده در همین مرورگر", false);
      return true;
    } catch (error) {
      setStatus("ذخیره انجام نشد؛ فضای مرورگر یا دسترسی ذخیره‌سازی را بررسی کنید.", true);
      return false;
    }
  }

  function logEvent(action, detail) {
    state.audit.unshift({
      at: new Date().toISOString(),
      action: action,
      detail: detail
    });
    state.audit = state.audit.slice(0, 40);
    saveState();
    renderAudit();
  }

  function currentMember() {
    return state.members.find(function (member) { return member.id === state.activeMemberId; }) || null;
  }

  function currentGroup(member) {
    return state.groups.find(function (group) { return group.id === (member && member.groupId); }) || null;
  }

  function accessFor(member) {
    if (!member) return { edit: true, viewPrice: true, viewContact: true };
    var group = currentGroup(member);
    if (!group) return { edit: false, viewPrice: false, viewContact: false };
    return {
      edit: Boolean(member.allowEdit || group.permissions.edit),
      viewPrice: Boolean(member.allowPrice || (group.permissions.viewPrice && !group.hidePrice)),
      viewContact: Boolean(member.allowContact || (group.permissions.viewContact && !group.hideContact))
    };
  }

  function fillPropertyTypes() {
    var select = $("#property-type");
    var types = getPropertyTypes($("#transaction").value);
    select.innerHTML = types.map(function (type) {
      return '<option value="' + escapeHtml(type) + '">' + escapeHtml(type) + "</option>";
    }).join("");
  }

  function renderGroupOptions() {
    var options = state.groups.map(function (group) {
      return '<option value="' + escapeHtml(group.id) + '">' + escapeHtml(group.name) + "</option>";
    }).join("");
    $("#group-select").innerHTML = options;
    $("#member-group").innerHTML = options;
  }

  function renderActiveMembers() {
    var select = $("#active-user");
    select.innerHTML = '<option value="">مدیر / نمایش کامل (دمو)</option>' + state.members.map(function (member) {
      return '<option value="' + escapeHtml(member.id) + '">' + escapeHtml(member.name) + " — " + escapeHtml(groupName(member.groupId)) + "</option>";
    }).join("");
    select.value = state.activeMemberId || "";
  }

  function groupName(id) {
    var group = state.groups.find(function (item) { return item.id === id; });
    return group ? group.name : "بدون گروه";
  }

  function renderGroupForm() {
    var group = state.groups.find(function (item) { return item.id === $("#group-select").value; }) || state.groups[0];
    if (!group) return;
    var form = $("#group-form");
    form.elements.canEdit.checked = Boolean(group.permissions.edit);
    form.elements.canSeePrice.checked = Boolean(group.permissions.viewPrice);
    form.elements.canSeeContact.checked = Boolean(group.permissions.viewContact);
    form.elements.hidePrice.checked = Boolean(group.hidePrice);
    form.elements.hideContact.checked = Boolean(group.hideContact);
  }

  function renderBuildEstimate() {
    var total = $("#build-total").value;
    var mode = $('input[name="buildMode"]:checked').value;
    var manual = $("#manual-build").value;
    var manualWrap = $("#manual-build-wrap");
    var manualInput = $("#manual-build");
    manualWrap.hidden = mode !== "manual";
    manualInput.disabled = mode !== "manual";
    var output = $("#build-estimate");
    if (total === "") {
      output.textContent = "برای محاسبه، کل هزینه را وارد کنید.";
      return;
    }
    try {
      var amount = calculateSkeletonCost(total, mode, manual);
      output.textContent = "تا پایان اسکلت: " + formatNumber(amount) + " تومان · " + (mode === "auto" ? "اتوماتیک، ۴۰٪" : "دستی");
    } catch (error) {
      output.textContent = error.message;
    }
  }

  function recordMarkup(record, access) {
    var visibleContact = access.viewContact && record.contact ? escapeHtml(record.contact) : "مخفی بر اساس دسترسی";
    var visiblePrice = access.viewPrice && record.buildEstimate !== null
      ? formatNumber(record.buildEstimate) + " تومان (" + (record.buildMode === "auto" ? "اتوماتیک، ۴۰٪" : "دستی") + ")"
      : (record.buildEstimate === null ? "ثبت نشده" : "مخفی بر اساس دسترسی");
    var note = record.note ? '<p><strong>یادداشت:</strong> ' + escapeHtml(record.note) + "</p>" : "";
    return '<article class="z-record" data-record-id="' + escapeHtml(record.id) + '">' +
      '<div><h3>' + escapeHtml(record.title) + '</h3><div class="z-record-meta">' +
      '<span class="z-badge">' + escapeHtml(TRANSACTIONS[record.transaction].label) + " · " + escapeHtml(record.propertyType) + "</span>" +
      '<span class="z-badge">' + escapeHtml(SOURCE_LABELS[record.collaboratorType]) + "</span></div>" +
      '<p><strong>محله:</strong> ' + escapeHtml(record.location || "ثبت نشده") +
      " · <strong>همکار:</strong> " + escapeHtml(record.collaborator || "ثبت نشده") +
      " · <strong>تماس:</strong> " + visibleContact +
      " · <strong>برآورد تا اسکلت:</strong> " + visiblePrice + "</p>" + note + "</div>" +
      '<div class="z-record-actions"><button type="button" data-action="select" data-id="' + escapeHtml(record.id) + '">خلاصه / چاپ</button>' +
      (access.edit ? '<button type="button" data-action="delete" data-id="' + escapeHtml(record.id) + '">حذف</button>' : "") +
      "</div></article>";
  }

  function renderRecords() {
    var list = $("#records-list");
    var access = accessFor(currentMember());
    $("#file-form").hidden = !access.edit;
    $("#record-count").textContent = formatNumber(state.records.length) + " فایل";
    list.innerHTML = state.records.length
      ? state.records.map(function (record) { return recordMarkup(record, access); }).join("")
      : '<p class="z-empty">هنوز فایلی در این مرورگر ثبت نشده است.</p>';
    renderPrint();
  }

  function renderPrint() {
    var record = state.records.find(function (item) { return item.id === selectedRecordId; });
    var area = $("#print-area");
    if (!record) {
      area.hidden = true;
      $("#print-content").innerHTML = "";
      return;
    }
    var access = accessFor(currentMember());
    var contact = access.viewContact && record.contact ? record.contact : "مخفی بر اساس دسترسی";
    var estimate = record.buildEstimate === null
      ? "ثبت نشده"
      : (access.viewPrice
        ? formatNumber(record.buildEstimate) + " تومان · " + (record.buildMode === "auto" ? "اتوماتیک، ۴۰٪" : "دستی")
        : "مخفی بر اساس دسترسی");
    var transaction = TRANSACTIONS[record.transaction];
    $("#print-content").innerHTML =
      "<h1>" + escapeHtml(record.title) + '</h1><p class="z-print-brandline">خلاصه فایل زونکن · ' + escapeHtml(transaction.label) + " / " + escapeHtml(record.propertyType) + "</p>" +
      "<dl><div><dt>محله / نشانی کلی</dt><dd>" + escapeHtml(record.location || "ثبت نشده") + "</dd></div>" +
      "<div><dt>منبع فایل همکار</dt><dd>" + escapeHtml(SOURCE_LABELS[record.collaboratorType]) + "</dd></div>" +
      "<div><dt>نام مستعار همکار</dt><dd>" + escapeHtml(record.collaborator || "ثبت نشده") + "</dd></div>" +
      "<div><dt>اطلاعات تماس</dt><dd>" + escapeHtml(contact) + "</dd></div>" +
      "<div><dt>برآورد هزینه تا پایان اسکلت</dt><dd>" + escapeHtml(estimate) + "</dd></div>" +
      "<div><dt>تاریخ ثبت</dt><dd>" + escapeHtml(new Date(record.createdAt).toLocaleDateString("fa-IR")) + "</dd></div></dl>" +
      (record.note ? '<div class="z-print-note"><strong>یادداشت و هشدارها:</strong><br>' + escapeHtml(record.note) + "</div>" : "") +
      '<p class="z-print-warning">این برگه خلاصه داخلی و برآورد غیررسمی است.</p>';
    area.hidden = false;
  }

  function renderAudit() {
    var list = $("#audit-log");
    list.innerHTML = state.audit.length
      ? state.audit.map(function (event) {
        return "<li>" + escapeHtml(new Date(event.at).toLocaleString("fa-IR")) + " — " + escapeHtml(event.action) + ": " + escapeHtml(event.detail) + "</li>";
      }).join("")
      : "<li>رویدادی ثبت نشده است.</li>";
  }

  function renderAll() {
    renderGroupOptions();
    renderActiveMembers();
    renderGroupForm();
    renderRecords();
    renderAudit();
  }

  function createId() {
    return "z-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8);
  }

  $("#transaction").addEventListener("change", fillPropertyTypes);
  $("#build-total").addEventListener("input", renderBuildEstimate);
  $("#manual-build").addEventListener("input", renderBuildEstimate);
  $$('input[name="buildMode"]').forEach(function (radio) { radio.addEventListener("change", renderBuildEstimate); });
  $("#group-select").addEventListener("change", renderGroupForm);
  $("#active-user").addEventListener("change", function () {
    state.activeMemberId = this.value;
    saveState();
    renderRecords();
  });

  $("#file-form").addEventListener("submit", function (event) {
    event.preventDefault();
    var form = event.currentTarget;
    var data = new FormData(form);
    var total = data.get("buildTotal");
    var mode = data.get("buildMode");
    var estimate = null;
    if (total !== "") {
      try {
        estimate = calculateSkeletonCost(total, mode, data.get("manualBuild"));
      } catch (error) {
        setStatus(error.message, true);
        $("#build-total").focus();
        return;
      }
    }
    var record = {
      id: createId(),
      transaction: String(data.get("transaction")),
      propertyType: String(data.get("propertyType")),
      title: String(data.get("title")).trim(),
      location: String(data.get("location")).trim(),
      collaboratorType: String(data.get("collaboratorType")),
      collaborator: String(data.get("collaborator")).trim(),
      contact: String(data.get("contact")).trim(),
      note: String(data.get("note")).trim(),
      buildTotal: total === "" ? null : Number(total),
      buildEstimate: estimate,
      buildMode: mode,
      createdAt: new Date().toISOString()
    };
    if (!TRANSACTIONS[record.transaction] || TRANSACTIONS[record.transaction].types.indexOf(record.propertyType) === -1) {
      setStatus("ترکیب نوع معامله و ملک معتبر نیست.", true);
      return;
    }
    state.records.unshift(record);
    selectedRecordId = record.id;
    saveState();
    renderRecords();
    logEvent("ثبت فایل", record.title);
    form.reset();
    fillPropertyTypes();
    renderBuildEstimate();
  });

  $("#records-list").addEventListener("click", function (event) {
    var button = event.target.closest("button[data-action]");
    if (!button) return;
    var record = state.records.find(function (item) { return item.id === button.dataset.id; });
    if (!record) return;
    if (button.dataset.action === "select") {
      selectedRecordId = record.id;
      renderPrint();
      logEvent("انتخاب خلاصه چاپ", record.title);
      $("#print-area").scrollIntoView({ behavior: "smooth", block: "nearest" });
    } else if (button.dataset.action === "delete") {
      state.records = state.records.filter(function (item) { return item.id !== record.id; });
      if (selectedRecordId === record.id) selectedRecordId = "";
      saveState();
      renderRecords();
      logEvent("حذف فایل", record.title);
    }
  });

  $("#print-file").addEventListener("click", function () {
    if (!selectedRecordId) {
      setStatus("برای چاپ، ابتدا روی «خلاصه / چاپ» یک فایل بزنید.", true);
      return;
    }
    logEvent("چاپ خلاصه A4", selectedRecordId);
    window.print();
  });

  $("#group-form").addEventListener("submit", function (event) {
    event.preventDefault();
    var form = event.currentTarget;
    var group = state.groups.find(function (item) { return item.id === form.elements.groupId.value; });
    if (!group) {
      setStatus("گروه انتخاب‌شده پیدا نشد.", true);
      return;
    }
    group.permissions = {
      edit: form.elements.canEdit.checked,
      viewPrice: form.elements.canSeePrice.checked,
      viewContact: form.elements.canSeeContact.checked
    };
    group.hidePrice = form.elements.hidePrice.checked;
    group.hideContact = form.elements.hideContact.checked;
    logEvent("به‌روزرسانی مجوز گروه", group.name);
    renderRecords();
  });

  $("#member-form").addEventListener("submit", function (event) {
    event.preventDefault();
    var form = event.currentTarget;
    var name = form.elements.memberName.value.trim();
    var groupId = form.elements.memberGroup.value;
    if (!name || !state.groups.some(function (group) { return group.id === groupId; })) {
      setStatus("نام همکار و گروه معتبر لازم است.", true);
      return;
    }
    var member = state.members.find(function (item) { return item.name === name; });
    if (!member) {
      member = { id: createId(), name: name };
      state.members.push(member);
    }
    member.groupId = groupId;
    member.allowPrice = form.elements.allowPrice.checked;
    member.allowContact = form.elements.allowContact.checked;
    member.allowEdit = form.elements.allowEdit.checked;
    state.activeMemberId = member.id;
    saveState();
    renderAll();
    logEvent("به‌روزرسانی همکار و استثناها", name + " · " + groupName(groupId));
    form.reset();
  });

  try {
    state = readState();
  } catch (error) {
    state = defaultState();
    setStatus("اطلاعات ذخیره‌شده قابل خواندن نیست؛ ذخیره‌های قبلی تغییر نکردند.", true);
  }
  fillPropertyTypes();
  renderAll();
  renderBuildEstimate();
})();
