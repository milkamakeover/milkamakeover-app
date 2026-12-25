// ==================== MILKA STUDIO UPGRADE MODULE (app1.js) ====================
(function () {
  if (typeof window.D === "undefined") return;

  // 1. WHATSAPP DIGITAL BILL
  window.waDigitalBill = function (id) {
    const b = D.bookings.find(x => x.id === id);
    if (!b) return;
    const items = (b.service || "").split(",").map(s => "• " + s.trim()).filter(Boolean).join("\n");
    const discLine = Number(b.discount || 0) > 0 ? `\n🏷️ Discount: -${fmtMoney(b.discount)}` : "";
    const dueLine = (b.balanceStatus === "pending" && Number(b.balanceDue) > 0)
      ? `\n💳 Paid: ${fmtMoney(b.amountPaid)} | ⏳ Balance Due: *${fmtMoney(b.balanceDue)}*`
      : `\n💳 Paid via: ${b.payment || "Cash"} (Full Paid ✅)`;
    const msg = `🧾 *${D.settings.salonName} — Digital Bill*\n\n👤 Client: *${b.clientName}*\n📅 Date: ${fmt(b.date)} (${b.time || ""})\n\n*Services & Products:*\n${items}${discLine}\n\n💰 *Total Bill: ${fmtMoney(b.amount)}*${dueLine}\n\nThank you for visiting us! 💕\n⭐ Review us: ${GOOGLE_LINK}`;
    openWaComposer(b.clientPhone, msg, `Send Bill to: ${b.clientName}`);
  };

  // 2. APPOINTMENTS + LIVE GALLA SUMMARY
  window.renderAppointments = function () {
    const tab = document.getElementById("tab-appointments");
    if (tab && !document.getElementById("apptGallaSummary")) {
      const gallaDiv = document.createElement("div");
      gallaDiv.id = "apptGallaSummary";
      gallaDiv.className = "stats-row";
      gallaDiv.style.marginBottom = "14px";
      const titleEl = tab.querySelector(".section-title");
      if (titleEl && titleEl.nextSibling) tab.insertBefore(gallaDiv, titleEl.nextSibling);
    }

    const dateInput = document.getElementById("apptDateFilter");
    if (apptDateMode === "today" && dateInput && !dateInput.value) dateInput.value = today();

    let list = [...D.bookings].sort((a, b) => b.date.localeCompare(a.date) || b.time.localeCompare(a.time));
    if (apptFilter !== "all") list = list.filter(b => b.status === apptFilter || b.type === apptFilter);

    const nameQ = (document.getElementById("apptNameSearch")?.value || "").trim().toLowerCase();
    const label = document.getElementById("apptDateLabel");
    if (nameQ) {
      list = list.filter(b => b.clientName && b.clientName.toLowerCase().includes(nameQ));
      if (label) label.textContent = `Showing all dates matching "${nameQ}"`;
    } else {
      const activeDate = apptDateMode === "today" ? today() : apptDateMode;
      if (activeDate && activeDate !== "all") {
        list = list.filter(b => b.date === activeDate);
        if (label) label.textContent = activeDate === today() ? "Showing today's entries" : `Showing entries for ${fmt(activeDate)}`;
      } else {
        if (label) label.textContent = "Showing all dates";
      }
    }

    const completedList = list.filter(b => b.status === "completed");
    const totalSales = completedList.reduce((s, b) => s + Number(b.amount || 0), 0);
    const cashTotal = completedList.filter(b => (b.payment || "Cash") === "Cash").reduce((s, b) => s + Number(b.amountPaid ?? b.amount ?? 0), 0);
    const upiCardTotal = completedList.filter(b => (b.payment || "Cash") !== "Cash").reduce((s, b) => s + Number(b.amountPaid ?? b.amount ?? 0), 0);
    const pendingDue = list.filter(b => b.balanceStatus === "pending").reduce((s, b) => s + Number(b.balanceDue || 0), 0);

    const gallaEl = document.getElementById("apptGallaSummary");
    if (gallaEl) {
      gallaEl.innerHTML = `
        <div class="stat-card" style="padding:12px;min-width:110px;border-top-color:var(--gold);">
          <div style="font-size:11px;color:#8b6f5e;font-weight:600;">💰 Total Sale</div>
          <div style="font-size:18px;font-weight:800;color:var(--dark);">${fmtMoney(totalSales)}</div>
        </div>
        <div class="stat-card" style="padding:12px;min-width:110px;border-top-color:#2e7d32;">
          <div style="font-size:11px;color:#8b6f5e;font-weight:600;">💵 Cash Galla</div>
          <div style="font-size:18px;font-weight:800;color:#2e7d32;">${fmtMoney(cashTotal)}</div>
        </div>
        <div class="stat-card" style="padding:12px;min-width:110px;border-top-color:#1565c0;">
          <div style="font-size:11px;color:#8b6f5e;font-weight:600;">📱 UPI / Card</div>
          <div style="font-size:18px;font-weight:800;color:#1565c0;">${fmtMoney(upiCardTotal)}</div>
        </div>
        <div class="stat-card" style="padding:12px;min-width:110px;border-top-color:#e53935;">
          <div style="font-size:11px;color:#8b6f5e;font-weight:600;">⏳ Balance Due</div>
          <div style="font-size:18px;font-weight:800;color:#e53935;">${fmtMoney(pendingDue)}</div>
        </div>`;
    }

    document.getElementById("apptList").innerHTML = list.length ? list.map(b => `
      <div class="card" style="margin-bottom:12px;">
        <div style="display:flex;align-items:flex-start;gap:14px;flex-wrap:wrap;">
          <div style="background:var(--cream);border-radius:10px;padding:10px 14px;text-align:center;min-width:62px;">
            <div style="font-size:12px;color:#8b6f5e;">${fmt(b.date)}</div>
            <div style="font-size:18px;font-weight:800;color:var(--rose);">${b.time}</div>
          </div>
          <div style="flex:1;min-width:160px;">
            <div style="font-weight:700;font-size:16px;">${b.clientName}</div>
            <div style="font-size:13px;color:#8b6f5e;">📞 ${b.clientPhone || "Walk-in"}</div>
            <div style="font-size:13px;color:var(--brown);margin-top:3px;">💆 ${b.service} • 👩 ${b.staff}</div>
            ${b.notes ? `<div style="font-size:12px;color:#8b6f5e;margin-top:2px;">📝 ${b.notes}</div>` : ""}
            <div style="margin-top:6px;display:flex;gap:5px;flex-wrap:wrap;">
              ${badge(b.type)} ${badge(b.status)}
              <span class="badge" style="background:#f5f5f5;color:#555;">${b.payment || "Cash"}</span>
              ${Number(b.discount || 0) > 0 ? `<span class="badge badge-orange">DISC -${fmtMoney(b.discount)}</span>` : ""}
              ${b.balanceStatus === "pending" ? `<span class="badge badge-red">BALANCE ${fmtMoney(b.balanceDue)}</span>` : ""}
            </div>
          </div>
          <div style="text-align:right;">
            <div style="font-size:20px;font-weight:800;">${fmtMoney(b.amount)}</div>
            <div style="display:flex;gap:6px;margin-top:8px;flex-wrap:wrap;justify-content:flex-end;">
              ${b.status !== "completed" ? `<button class="btn btn-sm" style="background:#4caf50;color:#fff;" onclick="completeBooking(${b.id})">✅ Complete</button>` : ""}
              ${b.status === "completed" ? `<button class="btn btn-sm btn-green" onclick="waDigitalBill(${b.id})">📲 Send Bill</button>` : ""}
              ${b.status === "completed" ? `<button class="btn btn-sm btn-gold" onclick="waFeedbackBooking(${b.id})">⭐ Review</button>` : ""}
              ${b.status === "completed" ? `<button class="btn btn-sm" style="background:#e3f2fd;color:#1565c0;" onclick="generateReceipt(${b.id})">🧾 Print</button>` : ""}
              ${b.status !== "completed" ? `<button class="btn btn-sm btn-green" onclick="waReminderBooking(${b.id})">📲 Remind</button>` : ""}
              <button class="btn btn-sm btn-blue" onclick="editBooking(${b.id})">✏️ Edit</button>
              <button class="btn btn-sm" style="background:#ffebee;color:#c62828;" onclick="deleteBooking(${b.id})">🗑️</button>
            </div>
          </div>
        </div>
      </div>
    `).join("") : `<p style="text-align:center;color:#8b6f5e;padding:30px;">No records found</p>`;
  };

  // 3. FRESHA-STYLE INVENTORY WITH REAL PHOTOS
  let editingInventoryId = null;

  function setupFreshaInventoryUI() {
    const invModal = document.querySelector("#inventoryModal .modal");
    if (invModal && !document.getElementById("i_brand")) {
      const nameGroup = document.getElementById("i_name")?.closest(".form-group");
      if (nameGroup) {
        const extra = document.createElement("div");
        extra.style.cssText = "display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;margin-bottom:12px;";
        extra.innerHTML = `
          <div><label class="form-label">Brand</label><input class="form-input" id="i_brand" placeholder="Brand"></div>
          <div><label class="form-label">Supplier</label><input class="form-input" id="i_supplier" placeholder="Supplier"></div>
          <div><label class="form-label">SKU</label><input class="form-input" id="i_sku" placeholder="SKU"></div>`;
        nameGroup.insertAdjacentElement("afterend", extra);
      }
    }

    const invTab = document.getElementById("tab-inventory");
    if (invTab && !document.getElementById("invSearch")) {
      const toolbar = document.createElement("div");
      toolbar.className = "card";
      toolbar.style.cssText = "padding:12px 14px;margin-bottom:14px;";
      toolbar.innerHTML = `
        <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center;">
          <input class="form-input" id="invSearch" placeholder="🔍 Search product name, brand, SKU or supplier..." oninput="renderInventory()" style="flex:1;min-width:200px;background:var(--cream);">
          <select class="form-input" id="invTypeFilter" onchange="renderInventory()" style="width:auto;min-width:130px;font-weight:600;">
            <option value="all">All types</option>
            <option value="sale">For Sale</option>
            <option value="salon">Salon Use</option>
            <option value="both">Both</option>
          </select>
          <select class="form-input" id="invCatFilter" onchange="renderInventory()" style="width:auto;min-width:140px;font-weight:600;">
            <option value="all">All categories</option>
          </select>
        </div>`;
      const lowAlert = document.getElementById("lowStockAlert");
      if (lowAlert) invTab.insertBefore(toolbar, lowAlert);
    }
  }

  window.openInventoryModal = function (id = null) {
    setupFreshaInventoryUI();
    editingInventoryId = id;

      // Clean override for Fresha-style Inventory Table
  window.renderInventory = function () {
    setupFreshaInventoryUI();
    const low = D.inventory.filter(i => i.stock <= i.minStock);
    document.getElementById("lowStockAlert").innerHTML = low.length ?
      '<div class="alert alert-warn" style="margin-bottom:14px;"><b>⚠️ Low Stock Alert (' + low.length + '):</b> ' + low.map(p => '• <b>' + p.name + '</b> (' + p.stock + ' ' + p.unit + ')').join(" ") + '</div>' : "";

    const catSel = document.getElementById("invCatFilter");
    if (catSel) {
      const curCat = catSel.value;
      const cats = [...new Set(D.inventory.map(i => i.category).filter(Boolean))];
      catSel.innerHTML = '<option value="all">All categories</option>' + cats.map(c => '<option value="' + c + '"' + (curCat === c ? ' selected' : '') + '>' + c + '</option>').join("");
    }

    const q = (document.getElementById("invSearch")?.value || "").trim().toLowerCase();
    const typeF = document.getElementById("invTypeFilter")?.value || "all";
    const catF = document.getElementById("invCatFilter")?.value || "all";

    const filtered = D.inventory.filter(item => {
      const matchText = !q || (item.name || "").toLowerCase().includes(q) || (item.brand || "").toLowerCase().includes(q) || (item.supplier || "").toLowerCase().includes(q) || (item.sku || "").toLowerCase().includes(q);
      const matchType = typeF === "all" || (item.usageType || "sale") === typeF;
      const matchCat = catF === "all" || item.category === catF;
      return matchText && matchType && matchCat;
    });

    const usageLabel = { sale: "For Sale", salon: "Salon Use", both: "Sale + Salon" };
    const grid = document.getElementById("inventoryGrid");
    grid.className = "card";
    grid.style.padding = "0";
    grid.style.overflow = "hidden";

    const rowsHtml = filtered.length ? filtered.map(item => {
      const pos = item.imagePos || { x: 50, y: 50 };
      const isLow = item.stock <= item.minStock;
      const stockStyle = isLow ? "background:#ffebee;color:#c62828;border:1px solid #ffcdd2;" : "background:#e8f5e9;color:#2e7d32;border:1px solid #c8e6c9;";
      const imgHtml = item.image
        ? '<img src="' + item.image + '" style="width:100%;height:100%;object-fit:contain;object-position:' + pos.x + '% ' + pos.y + '%;background:#fff;">'
        : '<span style="font-size:22px;">🧴</span>';
      const sellBtn = item.usageType !== "salon"
        ? '<button class="btn btn-sm btn-green" style="padding:5px 9px;" onclick="openSellModal(' + item.id + ')">Sell</button> '
        : '';

      return '<tr style="border-bottom:1px solid var(--light);">' +
        '<td style="padding:12px 16px;"><div style="display:flex;align-items:center;gap:12px;">' +
          '<div onclick="openInventoryModal(' + item.id + ')" style="width:52px;height:52px;border-radius:10px;background:#faf7f4;border:1px solid var(--light);flex-shrink:0;overflow:hidden;display:flex;align-items:center;justify-content:center;cursor:pointer;">' + imgHtml + '</div>' +
          '<div><div style="font-weight:700;font-size:14px;">' + item.name + '</div><div style="font-size:11.5px;color:#8b6f5e;">' + (item.sku ? item.sku + ' • ' : '') + usageLabel[item.usageType || "sale"] + '</div></div>' +
        '</div></td>' +
        '<td>' + (item.category || "-") + '</td>' +
        '<td>' + (item.brand || "-") + '</td>' +
        '<td>' + (item.supplier || "-") + '</td>' +
        '<td><span style="' + stockStyle + 'padding:4px 10px;border-radius:8px;font-size:12px;font-weight:700;white-space:nowrap;">' + item.stock + ' in stock</span></td>' +
        '<td style="font-weight:700;">' + fmtMoney(item.price) + '</td>' +
        '<td style="text-align:right;padding-right:16px;white-space:nowrap;">' +
          '<button class="btn btn-sm" style="background:#e8f5e9;color:#2e7d32;padding:5px 8px;" onclick="updateStock(' + item.id + ',1)">+1</button> ' +
          sellBtn +
          '<button class="btn btn-sm btn-gray" style="padding:5px 8px;" onclick="openInventoryModal(' + item.id + ')">✏️</button> ' +
          '<button class="btn btn-sm btn-blue" style="padding:5px 8px;" onclick="viewProductSales(' + item.id + ')">📊</button> ' +
          '<button class="btn btn-sm btn-gray" style="padding:5px 8px;color:var(--red);" onclick="deleteInventory(' + item.id + ')">🗑️</button>' +
        '</td>' +
      '</tr>';
    }).join("") : '<tr><td colspan="7" style="text-align:center;padding:30px;color:#8b6f5e;">No products found</td></tr>';

    grid.innerHTML = '<div class="table-wrap"><table style="width:100%;border-collapse:collapse;">' +
      '<thead><tr style="background:#faf7f4;border-bottom:1.5px solid var(--light);">' +
      '<th style="padding:13px 16px;">Product</th><th>Category</th><th>Brand</th><th>Supplier</th><th>Stock</th><th>Retail Price</th><th style="text-align:right;padding-right:16px;">Actions</th>' +
      '</tr></thead><tbody>' + rowsHtml + '</tbody></table></div>';
    renderSalesReport();
  };
      // 4. UNIFIED NEW & EDIT ENTRY (MULTI-STAFF SPLIT + RETAIL PRODUCT SALE + DISCOUNT)
  let bkProducts = new Array();
  let editingBookingId = null;

  function ensureBookingExtrasUI() {
    const svcCard = document.getElementById("bk_servicesCard");
    if (svcCard && !document.getElementById("bk_productsCard")) {
      const prodTitle = document.createElement("div");
      prodTitle.className = "bk-section-title";
      prodTitle.style.marginTop = "6px";
      prodTitle.textContent = "Products (Retail Sale)";

      const prodCard = document.createElement("div");
      prodCard.className = "bk-card bk-services-card";
      prodCard.id = "bk_productsCard";

      const discCard = document.createElement("div");
      discCard.className = "bk-card";
      discCard.style.cssText = "padding:12px 16px;display:flex;align-items:center;justify-content:space-between;margin-top:8px;";
      discCard.innerHTML = '<span style="font-weight:700;font-size:14px;color:var(--brown);">🏷️ Discount (₹)</span>' +
        '<input type="number" id="b_discount" value="0" min="0" oninput="renderTotal()" style="width:90px;border:1.5px solid var(--light);border-radius:9px;padding:6px 10px;font-size:14px;font-weight:700;text-align:right;">';

      svcCard.insertAdjacentElement("afterend", discCard);
      svcCard.insertAdjacentElement("afterend", prodCard);
      svcCard.insertAdjacentElement("afterend", prodTitle);
    }

    if (!document.getElementById("bkProductPickerModal")) {
      const picker = document.createElement("div");
      picker.className = "overlay";
      picker.id = "bkProductPickerModal";
      picker.style.zIndex = "600";
      picker.innerHTML = '<div class="modal" style="max-width:440px;padding:20px;max-height:85vh;display:flex;flex-direction:column;">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">' +
          '<div style="font-family:\'DM Sans\',sans-serif;font-size:20px;font-weight:800;">Select Product</div>' +
          '<button class="bk-close" onclick="closeModal(\'bkProductPickerModal\')">✕</button>' +
        '</div>' +
        '<input class="form-input" id="bkProductPickerSearch" placeholder="🔍 Search product by name or brand" oninput="renderBkProductPicker()" style="margin-bottom:12px;">' +
        '<div id="bkProductPickerList" style="overflow-y:auto;flex:1;"></div>' +
      '</div>';
      document.body.appendChild(picker);
    }
  }

  window.getBookingGrandTotal = function () {
    const svcTotal = bkServices.reduce((a, s) => a + Number(s.price || 0), 0);
    const prodTotal = bkProducts.reduce((a, p) => a + (Number(p.price || 0) * Number(p.qty || 1)), 0);
    const disc = Number(document.getElementById("b_discount")?.value || 0);
    return Math.max(0, svcTotal + prodTotal - disc);
  };

  window.openBkProductPicker = function () {
    ensureBookingExtrasUI();
    document.getElementById("bkProductPickerSearch").value = "";
    renderBkProductPicker();
    openModal("bkProductPickerModal");
  };

  window.renderBkProductPicker = function () {
    const q = (document.getElementById("bkProductPickerSearch")?.value || "").trim().toLowerCase();
    const list = D.inventory.filter(i => i.usageType !== "salon" && i.stock > 0 && (!q || i.name.toLowerCase().includes(q) || (i.brand || "").toLowerCase().includes(q) || (i.category || "").toLowerCase().includes(q)));
    document.getElementById("bkProductPickerList").innerHTML = list.length ? list.map(item =>
      '<div style="display:flex;align-items:center;justify-content:space-between;padding:12px 4px;border-bottom:1px solid var(--light);cursor:pointer;" onclick="addProductToBooking(' + item.id + ')">' +
        '<div style="flex:1;min-width:0;">' +
          '<div style="font-weight:700;font-size:14px;">' + item.name + '</div>' +
          '<div style="font-size:12px;color:#8b6f5e;">' + item.category + ' • ' + item.stock + ' ' + item.unit + ' in stock</div>' +
        '</div>' +
        '<div style="font-weight:800;font-size:14px;color:var(--rose);">' + fmtMoney(item.price) + '</div>' +
      '</div>'
    ).join("") : '<p style="text-align:center;color:#8b6f5e;padding:24px;">No sellable products in stock</p>';
  };

  window.addProductToBooking = function (id) {
    const item = D.inventory.find(i => i.id === id);
    if (!item) return;
    const existing = bkProducts.find(p => p.id === id);
    if (existing) {
      if (existing.qty < item.stock) existing.qty++;
      else toast("Only " + item.stock + " " + item.unit + " in stock!", "error");
    } else {
      bkProducts.push({ id: item.id, name: item.name, price: Number(item.price) || 0, qty: 1, unit: item.unit, maxStock: item.stock });
    }
    closeModal("bkProductPickerModal");
    renderBkProductsCard();
    updateSaveButtons();
  };

  window.setBkProductQty = function (idx, val) {
    const p = bkProducts.at(idx);
    const qty = Math.max(1, Number(val) || 1);
    if (qty > p.maxStock) {
      toast("Only " + p.maxStock + " " + p.unit + " in stock!", "error");
      p.qty = p.maxStock;
    } else {
      p.qty = qty;
    }
    renderBkProductsCard();
  };

  window.setBkProductPrice = function (idx, val) {
    bkProducts.at(idx).price = Number(val) || 0;
    renderBkProductsCard();
  };

  window.removeBkProduct = function (idx) {
    bkProducts.splice(idx, 1);
    renderBkProductsCard();
    updateSaveButtons();
  };

  window.renderBkProductsCard = function () {
    ensureBookingExtrasUI();
    const card = document.getElementById("bk_productsCard");
    if (!card) return;
    const grandTotal = getBookingGrandTotal();

    if (bkProducts.length === 0) {
      card.innerHTML = '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;">' +
        '<div style="font-size:13px;color:#8b6f5e;">Add retail products to this bill</div>' +
        '<button class="bk-add-service-btn" type="button" style="padding:7px 14px;font-size:12.5px;" onclick="openBkProductPicker()">🛒 Add Product</button>' +
      '</div>' +
      (bkServices.length > 0 ? '<div class="bk-total-row"><span>Grand Total</span><span id="bk_total">' + fmtMoney(grandTotal) + '</span></div>' : '');
    } else {
      card.innerHTML = bkProducts.map((p, i) =>
        '<div class="bk-service-line">' +
          '<div class="bk-service-info">' +
            '<div class="bk-service-name">🛍️ ' + p.name + '</div>' +
            '<div style="display:flex;align-items:center;gap:6px;margin-top:4px;font-size:12px;color:#8b6f5e;">' +
              '<span>Qty:</span>' +
              '<input type="number" min="1" max="' + p.maxStock + '" value="' + p.qty + '" onchange="setBkProductQty(' + i + ',this.value)" style="width:52px;border:1.5px solid var(--light);border-radius:7px;padding:3px 6px;font-weight:700;text-align:center;">' +
              '<span>× ₹</span>' +
              '<input type="number" value="' + p.price + '" onchange="setBkProductPrice(' + i + ',this.value)" style="width:66px;border:1.5px solid var(--light);border-radius:7px;padding:3px 6px;font-weight:700;text-align:right;">' +
            '</div>' +
          '</div>' +
          '<div style="font-weight:800;font-size:13.5px;min-width:60px;text-align:right;">' + fmtMoney(p.price * p.qty) + '</div>' +
          '<button class="bk-service-remove" type="button" onclick="removeBkProduct(' + i + ')">✕</button>' +
        '</div>'
      ).join("") +
      '<div class="bk-add-another" onclick="openBkProductPicker()">➕ Add Another Product</div>' +
      '<div class="bk-total-row"><span>Grand Total</span><span id="bk_total">' + fmtMoney(grandTotal) + '</span></div>';
    }
  };

  const origRenderServicesCard = window.renderServicesCard;
  window.renderServicesCard = function () {
    ensureBookingExtrasUI();
    origRenderServicesCard();
    renderBkProductsCard();
    updateSaveButtons();
  };

  window.renderTotal = function () {
    const totalEl = document.getElementById("bk_total");
    if (totalEl) totalEl.textContent = fmtMoney(getBookingGrandTotal());
  };

  window.updateSaveButtons = function () {
    const enabled = (bkServices.length + bkProducts.length) > 0;
    document.getElementById("bk_saveBtn").disabled = !enabled;
    document.getElementById("bk_checkoutBtn").disabled = !enabled;
  };

  const origPopulateBookingModal = window.populateBookingModal;
  window.populateBookingModal = function () {
    editingBookingId = null;
    bkProducts = new Array();
    ensureBookingExtrasUI();
    origPopulateBookingModal();
    if (document.getElementById("b_discount")) document.getElementById("b_discount").value = 0;
    document.getElementById("bk_saveBtn").textContent = "Save";
    renderBkProductsCard();
  };

  // UNIFIED EDIT ENTRY (OPENS SAME NEW-ENTRY MODAL WITH EXACT ITEMS & STAFF)
  window.editBooking = function (id) {
    const b = D.bookings.find(x => x.id === id);
    if (!b) return;
    ensureBookingExtrasUI();
    editingBookingId = id;

    document.getElementById("b_date").value = b.date || today();
    document.getElementById("b_time").value = b.time || "12:00";
    const label = formatDateLabel(b.date || today());
    document.getElementById("bk_dateLabel").textContent = label;
    document.getElementById("bk_dateText").textContent = label;

    const isWalkIn = !b.clientName || b.clientName === "Walk-In" || b.clientName === "Walk-in Customer";
    document.getElementById("b_name").value = isWalkIn ? "" : b.clientName;
    document.getElementById("b_phone").value = b.clientPhone || "";
    updateClientCardTitle();

    if (b.notes) {
      document.getElementById("b_notes").value = b.notes;
      document.getElementById("bk_noteField").style.display = "block";
      document.getElementById("bk_noteToggle").style.display = "none";
    } else {
      document.getElementById("b_notes").value = "";
      document.getElementById("bk_noteField").style.display = "none";
      document.getElementById("bk_noteToggle").style.display = "inline-block";
    }
        if (document.getElementById("b_discount")) document.getElementById("b_discount").value = Number(b.discount || 0);

    const defaultStaff = D.staff.length > 0 ? D.staff.at(0).name : "";
    if (Array.isArray(b.items) && b.items.length > 0) {
      bkServices = b.items.map(it => ({
        name: it.name,
        price: Number(it.price) || 0,
        staffList: Array.isArray(it.staffList) && it.staffList.length ? [...it.staffList] : [defaultStaff]
      }));
    } else {
      const fallbackStaff = (b.staff || "").split(",").map(s => s.trim()).filter(Boolean);
      const staffArr = fallbackStaff.length ? fallbackStaff : [defaultStaff];
      const cleanSvcNames = (b.service || "").split(",").map(s => s.trim()).filter(s => s && !s.startsWith("🛍️"));
      const baseAmt = Number(b.amount || 0) + Number(b.discount || 0);
      const perPrice = cleanSvcNames.length ? Math.round(baseAmt / cleanSvcNames.length) : baseAmt;
      bkServices = cleanSvcNames.map((name, i) => ({
        name,
        price: i === cleanSvcNames.length - 1 ? (baseAmt - perPrice * (cleanSvcNames.length - 1)) : perPrice,
        staffList: [...staffArr]
      }));
    }

    if (Array.isArray(b.products) && b.products.length > 0) {
      bkProducts = b.products.map(p => {
        const inv = D.inventory.find(i => i.id === p.id);
        return {
          id: p.id, name: p.name, price: Number(p.price) || 0, qty: Number(p.qty) || 1,
          unit: p.unit || (inv ? inv.unit : "pcs"), maxStock: (inv ? inv.stock : 0) + (Number(p.qty) || 1)
        };
      });
    } else {
      bkProducts = new Array();
    }

    document.getElementById("b_payment").value = b.payment || "Cash";
    if (b.balanceStatus === "pending" && Number(b.balanceDue) > 0) {
      document.getElementById("b_hasBalance").checked = true;
      document.getElementById("b_balanceFields").style.display = "block";
      document.getElementById("b_amountPaid").value = Number(b.amountPaid) || 0;
      document.getElementById("b_balanceDue").value = Number(b.balanceDue) || 0;
    } else {
      document.getElementById("b_hasBalance").checked = false;
      document.getElementById("b_balanceFields").style.display = "none";
    }

    document.getElementById("bk_paymentPanel").style.display = "none";
    document.getElementById("bk_menuPopup").style.display = "none";
    document.getElementById("bk_saveBtn").textContent = "✅ Update";

    renderServicesCard();
    renderBkProductsCard();
    document.getElementById("bookingModal").classList.add("open");
  };

  window.getStaffBookingRevenue = function (b, staffName) {
    if (Array.isArray(b.items) && b.items.length > 0) {
      return b.items.reduce((sum, it) => {
        const list = Array.isArray(it.staffList) ? it.staffList : new Array();
        return list.includes(staffName) ? sum + (Number(it.price || 0) / list.length) : sum;
      }, 0);
    }
    const staffList = (b.staff || "").split(",").map(s => s.trim()).filter(Boolean);
    return staffList.includes(staffName) ? Number(b.amount || 0) / staffList.length : 0;
  };

  window.saveBooking = function (status) {
    if (bkServices.length === 0 && bkProducts.length === 0) { toast("Please add at least one service or product!", "error"); return; }
    const date = document.getElementById("b_date").value;
    if (!editingBookingId && status !== "completed" && date < today()) {
      if (!confirm('This is a past-dated entry. "Save" won\'t record payment details.\n\nUse "Checkout" instead to log payment mode properly.\n\nSave anyway without payment?')) return;
    }
    const name = document.getElementById("b_name").value.trim() || "Walk-in Customer";
    const phone = document.getElementById("b_phone").value.trim();
    const time = document.getElementById("b_time").value;
    const paymentMode = document.getElementById("b_payment").value;
    const discount = Number(document.getElementById("b_discount")?.value || 0);

    const svcList = bkServices.map(s => s.name);
    const prodList = bkProducts.map(p => "🛍️ " + p.name + " (x" + p.qty + ")");
    const combinedItems = [...svcList, ...prodList].join(", ");

    const amount = getBookingGrandTotal();
    const defaultStaff = D.staff.length > 0 ? D.staff.at(0).name : "";
    const staffNames = [...new Set(bkServices.flatMap(s => s.staffList))].join(", ") || defaultStaff;
    const type = date === today() ? "walkin" : "booking";

    const existing = editingBookingId ? D.bookings.find(x => x.id === editingBookingId) : null;
    const finalStatus = existing ? (status === "completed" ? "completed" : existing.status) : (status || (type === "walkin" ? "in-progress" : "confirmed"));

    const hasBalance = finalStatus === "completed" && document.getElementById("b_hasBalance").checked;
    const amountPaid = hasBalance ? Number(document.getElementById("b_amountPaid").value) || 0 : amount;
    const balanceDue = hasBalance ? Math.max(0, amount - amountPaid) : 0;

    if (existing) {
      if (Array.isArray(existing.products)) {
        existing.products.forEach(oldP => {
          const inv = D.inventory.find(i => i.id === oldP.id);
          if (inv) { inv.stock += Number(oldP.qty || 0); inv.sold = Math.max(0, (inv.sold || 0) - Number(oldP.qty || 0)); }
        });
      }
      D.productSales = D.productSales.filter(ps => ps.bookingId !== existing.id);
      if (existing.status === "completed" && existing.clientPhone) {
        const oldC = D.clients.find(c => c.phone === existing.clientPhone);
        if (oldC) oldC.totalSpent = Math.max(0, Number(oldC.totalSpent) - Number(existing.amount || 0));
      }
    }

    const bookingId = existing ? existing.id : Date.now();
    bkProducts.forEach((p, idx) => {
      const invItem = D.inventory.find(i => i.id === p.id);
      if (invItem) { invItem.stock = Math.max(0, invItem.stock - p.qty); invItem.sold = (invItem.sold || 0) + p.qty; }
      D.productSales.push({
        id: Date.now() + 10 + idx, bookingId, productId: p.id, productName: p.name,
        clientName: name, clientPhone: phone, qty: p.qty, amount: p.price * p.qty, date, payment: paymentMode
      });
    });

    const recordData = {
      id: bookingId, clientName: name, clientPhone: phone, service: combinedItems,
      items: bkServices.map(s => ({ name: s.name, price: Number(s.price) || 0, staffList: [...s.staffList] })),
      products: bkProducts.map(p => ({ id: p.id, name: p.name, price: Number(p.price) || 0, qty: Number(p.qty) || 1, unit: p.unit })),
      discount, staff: staffNames, date, time, amount, amountPaid, balanceDue,
      balanceStatus: balanceDue > 0 ? "pending" : "none",
      balancePaidDate: existing ? (existing.balancePaidDate || "") : "",
      payment: paymentMode, notes: document.getElementById("b_notes").value,
      status: finalStatus, type: existing ? existing.type : type
    };

    if (existing) {
      Object.assign(existing, recordData);
      if (finalStatus === "completed" && phone) {
        const newC = D.clients.find(c => c.phone === phone);
        if (newC) newC.totalSpent = Number(newC.totalSpent) + amount;
      }
    } else {
      D.bookings.push(recordData);
      if (phone && !D.clients.find(c => c.phone === phone)) {
        D.clients.push({ id: Date.now() + 1, name: recordData.clientName, phone, email: "", birthday: "", visits: 0, totalSpent: 0, lastVisit: recordData.date, notes: "" });
      }
    }

    const wasEdit = !!existing;
    editingBookingId = null;
    saveData();
    closeModal("bookingModal");
    renderAll();
    toast(wasEdit ? "✅ Entry updated!" : (status === "completed" ? "✅ Checkout complete!" : "✅ Entry saved!"));

    if (!wasEdit && status === "completed" && confirm("Print bill for the customer?")) generateReceipt(recordData.id);
    if (!wasEdit && status === "completed" && isAutoFeedbackOn() && recordData.clientPhone) setTimeout(() => waFeedbackBooking(recordData.id), 300);
  };

    renderAll();
}
}
})();

