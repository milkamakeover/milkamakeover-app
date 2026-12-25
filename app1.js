(function () {
  function initStudioUpgrades() {
    if (typeof D === "undefined") {
      setTimeout(initStudioUpgrades, 200);
      return;
    }

    // 1. LIVE GALLA SUMMARY BAR ON APPOINTMENTS
    function updateGallaBar() {
      const tab = document.getElementById("tab-appointments");
      if (!tab) return;
      let bar = document.getElementById("apptGallaSummary");
      if (!bar) {
        bar = document.createElement("div");
        bar.id = "apptGallaSummary";
        bar.className = "stats-row";
        bar.style.marginBottom = "14px";
        const title = tab.querySelector(".section-title");
        if (title) title.insertAdjacentElement("afterend", bar);
      }
      const dateInput = document.getElementById("apptDateFilter");
      const activeDate = (apptDateMode === "today") ? today() : apptDateMode;
      let list = D.bookings.slice();
      if (activeDate && activeDate !== "all") {
        list = list.filter(b => b.date === activeDate);
      }
      const done = list.filter(b => b.status === "completed");
      const total = done.reduce((s, b) => s + Number(b.amount || 0), 0);
      const cash = done.filter(b => (b.payment || "Cash") === "Cash").reduce((s, b) => s + Number(b.amountPaid ?? b.amount ?? 0), 0);
      const upi = done.filter(b => (b.payment || "Cash") !== "Cash").reduce((s, b) => s + Number(b.amountPaid ?? b.amount ?? 0), 0);
      const due = list.filter(b => b.balanceStatus === "pending").reduce((s, b) => s + Number(b.balanceDue || 0), 0);

      bar.innerHTML =
        '<div class="stat-card" style="padding:12px;border-top-color:#c9a24b;"><div style="font-size:11px;color:#8b6f5e;">💰 Total Sale</div><div style="font-size:18px;font-weight:800;">' + fmtMoney(total) + '</div></div>' +
        '<div class="stat-card" style="padding:12px;border-top-color:#2e7d32;"><div style="font-size:11px;color:#8b6f5e;">💵 Cash Galla</div><div style="font-size:18px;font-weight:800;color:#2e7d32;">' + fmtMoney(cash) + '</div></div>' +
        '<div class="stat-card" style="padding:12px;border-top-color:#1565c0;"><div style="font-size:11px;color:#8b6f5e;">📱 UPI / Card</div><div style="font-size:18px;font-weight:800;color:#1565c0;">' + fmtMoney(upi) + '</div></div>' +
        '<div class="stat-card" style="padding:12px;border-top-color:#e53935;"><div style="font-size:11px;color:#8b6f5e;">⏳ Balance Due</div><div style="font-size:18px;font-weight:800;color:#e53935;">' + fmtMoney(due) + '</div></div>';
    }

    // 2. WHATSAPP DIGITAL BILL BUTTON ON COMPLETED APPOINTMENTS
    window.waDigitalBill = function (id) {
      const b = D.bookings.find(x => x.id === id);
      if (!b) return;
      const items = (b.service || "").split(",").map(s => "• " + s.trim()).filter(Boolean).join("\n");
      const msg = "🧾 *" + D.settings.salonName + " — Bill*\n\n👤 Client: *" + b.clientName + "*\n📅 Date: " + fmt(b.date) + "\n\n*Items:*\n" + items + "\n\n💰 *Total: " + fmtMoney(b.amount) + "* (" + (b.payment || "Cash") + ")\n\nThank you for visiting! 💕";
      openWaComposer(b.clientPhone, msg, "Send Bill to: " + b.clientName);
    };

    // 3. FRESHA-STYLE INVENTORY WITH REAL PHOTO, BRAND, SUPPLIER & SEARCH
    let editInvId = null;
    function upgradeInventoryTab() {
      const invTab = document.getElementById("tab-inventory");
      if (!invTab) return;
      if (!document.getElementById("invSearchBox")) {
        const box = document.createElement("div");
        box.className = "card";
        box.style.cssText = "padding:12px;margin-bottom:14px;display:flex;gap:10px;flex-wrap:wrap;";
        box.innerHTML =
          '<input class="form-input" id="invSearchBox" placeholder="🔍 Search product, brand, or supplier..." style="flex:1;min-width:200px;">' +
          '<select class="form-input" id="invTypeSel" style="width:auto;min-width:130px;"><option value="all">All Types</option><option value="sale">For Sale</option><option value="salon">Salon Use</option><option value="both">Both</option></select>';
        const alertEl = document.getElementById("lowStockAlert");
        if (alertEl) invTab.insertBefore(box, alertEl);
        document.getElementById("invSearchBox").addEventListener("input", renderFreshaTable);
        document.getElementById("invTypeSel").addEventListener("change", renderFreshaTable);
      }

      const modal = document.querySelector("#inventoryModal .modal");
      if (modal && !document.getElementById("i_brand")) {
        const nameGrp = document.getElementById("i_name").closest(".form-group");
        const row = document.createElement("div");
        row.style.cssText = "display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:14px;";
        row.innerHTML =
          '<div><label class="form-label">Brand</label><input class="form-input" id="i_brand" placeholder="Brand name"></div>' +
          '<div><label class="form-label">Supplier</label><input class="form-input" id="i_supplier" placeholder="Supplier name"></div>';
        nameGrp.insertAdjacentElement("afterend", row);
      }
    }

    window.editProductItem = function (id) {
      upgradeInventoryTab();
      const item = D.inventory.find(i => i.id === id);
      if (!item) return;
      editInvId = id;
      openModal("inventoryModal");
      document.querySelector("#inventoryModal h3").textContent = "✏️ Edit Product";
      document.getElementById("i_name").value = item.name || "";
      document.getElementById("i_brand").value = item.brand || "";
      document.getElementById("i_supplier").value = item.supplier || "";
      document.getElementById("i_usageType").value = item.usageType || "sale";
      document.getElementById("i_cat").value = item.category || "Other";
      document.getElementById("i_unit").value = item.unit || "pcs";
      document.getElementById("i_stock").value = item.stock || 0;
      document.getElementById("i_min").value = item.minStock || 5;
      document.getElementById("i_price").value = item.price || 0;
      if (item.image) {
        pendingInventoryImage = item.image;
        renderInventoryImgPreview();
      }
    };

    function renderFreshaTable() {
      upgradeInventoryTab();
      const grid = document.getElementById("inventoryGrid");
      if (!grid) return;
      const q = (document.getElementById("invSearchBox")?.value || "").toLowerCase();
      const tf = document.getElementById("invTypeSel")?.value || "all";
      const list = D.inventory.filter(i => {
        const mText = !q || (i.name || "").toLowerCase().includes(q) || (i.brand || "").toLowerCase().includes(q) || (i.supplier || "").toLowerCase().includes(q);
        const mType = tf === "all" || (i.usageType || "sale") === tf;
        return mText && mType;
      });
      grid.className = "card";
      grid.style.padding = "0";
      grid.style.overflow = "hidden";
      grid.innerHTML = '<div class="table-wrap"><table style="width:100%;border-collapse:collapse;">' +
        '<thead><tr style="background:#faf7f4;"><th>Product</th><th>Category</th><th>Brand</th><th>Supplier</th><th>Stock</th><th>Retail Price</th><th style="text-align:right;">Actions</th></tr></thead>' +
        '<tbody>' + (list.length ? list.map(i => {
          const isLow = i.stock <= i.minStock;
          const stBadge = isLow ? 'background:#ffebee;color:#c62828;' : 'background:#e8f5e9;color:#2e7d32;';
          const img = i.image ? '<img src="' + i.image + '" style="width:100%;height:100%;object-fit:contain;background:#fff;">' : '<span style="font-size:22px;">🧴</span>';
          return '<tr>' +
            '<td><div style="display:flex;align-items:center;gap:12px;"><div onclick="editProductItem(' + i.id + ')" style="width:50px;height:50px;border-radius:10px;border:1px solid var(--light);overflow:hidden;display:flex;align-items:center;justify-content:center;cursor:pointer;flex-shrink:0;">' + img + '</div><div><b>' + i.name + '</b><div style="font-size:11px;color:#8b6f5e;">' + (i.usageType || "sale").toUpperCase() + '</div></div></div></td>' +
            '<td>' + (i.category || "-") + '</td>' +
            '<td>' + (i.brand || "-") + '</td>' +
            '<td>' + (i.supplier || "-") + '</td>' +
            '<td><span style="' + stBadge + 'padding:4px 10px;border-radius:8px;font-weight:700;font-size:12px;">' + i.stock + ' in stock</span></td>' +
            '<td><b>' + fmtMoney(i.price) + '</b></td>' +
            '<td style="text-align:right;white-space:nowrap;">' +
              '<button class="btn btn-sm" style="background:#e8f5e9;color:#2e7d32;padding:5px 8px;" onclick="updateStock(' + i.id + ',1)">+1</button> ' +
              '<button class="btn btn-sm btn-green" style="padding:5px 8px;" onclick="openSellModal(' + i.id + ')">Sell</button> ' +
              '<button class="btn btn-sm btn-gray" style="padding:5px 8px;" onclick="editProductItem(' + i.id + ')">✏️</button> ' +
              '<button class="btn btn-sm btn-gray" style="padding:5px 8px;color:red;" onclick="deleteInventory(' + i.id + ')">🗑️</button>' +
            '</td></tr>';
        }).join("") : '<tr><td colspan="7" style="text-align:center;padding:24px;">No products found</td></tr>') + '</tbody></table></div>';
    }

    // 4. PRODUCT SALE + DISCOUNT + UNIFIED MULTI-STAFF EDIT IN BOOKING MODAL
    let bkProducts = [];
    let editBkId = null;

    function setupBookingProductsUI() {
      const svcCard = document.getElementById("bk_servicesCard");
      if (!svcCard || document.getElementById("bk_productsCard")) return;
      const wrap = document.createElement("div");
      wrap.innerHTML =
        '<div class="bk-section-title" style="margin-top:8px;">Products (Retail Sale)</div>' +
        '<div class="bk-card" id="bk_productsCard"></div>' +
        '<div class="bk-card" style="padding:12px 16px;display:flex;align-items:center;justify-content:space-between;">' +
          '<span style="font-weight:700;font-size:14px;color:var(--brown);">🏷️ Discount (₹)</span>' +
