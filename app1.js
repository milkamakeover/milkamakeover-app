
/* MILKA SALON - corrected addon. Load after the main application script. */
(() => {
  'use strict';
  if (window.__milkaFixedAddonStarted) return;
  window.__milkaFixedAddonStarted = true;

  const $ = id => document.getElementById(id);
  const money = n => '₹' + (Number(n) || 0).toLocaleString('en-IN', {maximumFractionDigits: 2});
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const notify = (msg, type) => typeof window.toast === 'function' ? window.toast(msg, type) : alert(msg);
  let appointmentItems = [];
  let initialized = false;

  function addStyles() {
    if ($('milkaFixedStyles')) return;
    const style = document.createElement('style');
    style.id = 'milkaFixedStyles';
    style.textContent = `
      #milkaFixedGalla{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin:12px 0 16px}
      .mf-stat{background:#fff;border:1px solid #eadbd0;border-radius:13px;padding:13px;min-width:0}
      .mf-stat small{display:block;color:#80634f;font-size:11px;font-weight:700;text-transform:uppercase}
      .mf-stat strong{display:block;color:#2d1a0e;font-size:21px;margin-top:5px;overflow-wrap:anywhere}
      .mf-panel{background:#fffaf6;border:1px solid #eadbd0;border-radius:12px;padding:14px;margin:12px 0}
      .mf-panel h4{margin:0 0 10px;color:#633e2b}
      .mf-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
      .mf-grid input,.mf-grid select,.mf-toolbar input,.mf-toolbar select{box-sizing:border-box;width:100%;padding:10px;border:1px solid #ddcfc4;border-radius:8px;background:#fff}
      .mf-toolbar{display:flex;gap:9px;flex-wrap:wrap;margin:12px 0}
      .mf-table-wrap{overflow:auto;background:#fff;border:1px solid #eadbd0;border-radius:12px}
      .mf-table{width:100%;min-width:760px;border-collapse:collapse;font-size:13px}
      .mf-table th,.mf-table td{padding:12px;text-align:left;border-bottom:1px solid #f1e8e1;vertical-align:middle}
      .mf-table th{background:#fbf4ee;color:#80634f;white-space:nowrap}
      .mf-product{display:flex;align-items:center;gap:10px;min-width:220px}
      .mf-photo{width:58px;height:58px;object-fit:cover;border-radius:9px;background:#f4e8df;flex:none}
      .mf-line{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 0;border-bottom:1px solid #eee}
      @media(max-width:650px){#milkaFixedGalla{grid-template-columns:repeat(2,minmax(0,1fr))}.mf-grid{grid-template-columns:1fr}}
    `;
    document.head.appendChild(style);
  }

  function ensureAppointmentPanel() {
    const modal = $('bookingModal');
    if (!modal || $('mfAppointmentProducts')) return;
    const box = document.createElement('section');
    box.id = 'mfAppointmentProducts'; box.className = 'mf-panel';
    box.innerHTML = `<h4>🛍️ Appointment Product Sale</h4>
      <div class="mf-grid">
        <div><label class="form-label">Select Product</label><select id="mfApProduct"><option value="">Choose product</option></select></div>
        <div><label class="form-label">Quantity</label><input id="mfApQty" type="number" min="1" value="1"></div>
      </div>
      <button type="button" class="btn btn-green" id="mfApAdd" style="width:100%;margin-top:10px">+ Add Product</button>
      <div id="mfApItems" style="margin-top:8px"></div>
      <div style="margin-top:10px"><label class="form-label">Discount (₹)</label><input id="mfApDiscount" type="number" min="0" value="0" style="width:100%;padding:10px;border:1px solid #ddcfc4;border-radius:8px"></div>
      <h4 style="margin-top:12px">👩‍💼 Staff Work Split</h4>
      <div class="mf-grid">
        <div><label class="form-label">Staff 1</label><select id="mfStaff1"><option value="">Select staff</option></select></div>
        <div><label class="form-label">Staff 1 Revenue (₹)</label><input id="mfStaffAmount1" type="number" min="0" placeholder="0"></div>
        <div><label class="form-label">Staff 2</label><select id="mfStaff2"><option value="">No second staff</option></select></div>
        <div><label class="form-label">Staff 2 Revenue (₹)</label><input id="mfStaffAmount2" type="number" min="0" placeholder="0"></div>
      </div>
      <small id="mfApTotal" style="display:block;margin-top:8px;color:#80634f">Product total: ₹0</small>`;
    const services = $('bk_servicesCard');
    if (services) services.after(box);
    else modal.querySelector('.bk-modal')?.appendChild(box);
    $('mfApAdd').addEventListener('click', addAppointmentProduct);
    refreshAppointmentProducts(); populateAppointmentStaff(); renderAppointmentItems();
  }

  function populateAppointmentStaff() {
    const staff = (D.staff || []).map(x => x.name).filter(Boolean);
    [['mfStaff1','<option value="">Select staff</option>'],['mfStaff2','<option value="">No second staff</option>']].forEach(([id, first]) => {
      const el = $(id); if (!el) return; const old = el.value;
      el.innerHTML = first + staff.map(name => `<option value="${esc(name)}">${esc(name)}</option>`).join('');
      if ([...el.options].some(o => o.value === old)) el.value = old;
    });
  }

  function refreshAppointmentProducts() {
    const select = $('mfApProduct'); if (!select || typeof D === 'undefined') return;
    const old = select.value;
    select.innerHTML = '<option value="">Choose product</option>' + (D.inventory || [])
      .filter(p => p.usageType !== 'salon' && Number(p.stock) > 0)
      .map(p => `<option value="${esc(p.id)}">${esc(p.name)} — ${money(p.price)} (${Number(p.stock)} ${esc(p.unit || 'pcs')} left)</option>`).join('');
    if ([...select.options].some(o => o.value === old)) select.value = old;
  }

  function addAppointmentProduct() {
    const id = $('mfApProduct')?.value;
    const product = (D.inventory || []).find(p => String(p.id) === String(id));
    const qty = Math.max(1, Number($('mfApQty')?.value) || 1);
    if (!product) return notify('Please select a product.', 'error');
    const already = appointmentItems.filter(x => String(x.productId) === String(id)).reduce((n,x) => n + x.qty, 0);
    if (already + qty > Number(product.stock)) return notify(`Available stock is only ${product.stock}.`, 'error');
    const existing = appointmentItems.find(x => String(x.productId) === String(id));
    if (existing) existing.qty += qty;
    else appointmentItems.push({productId:product.id,productName:product.name,qty,price:Number(product.price)||0});
    $('mfApQty').value = 1; renderAppointmentItems();
  }

  function renderAppointmentItems() {
    const host = $('mfApItems'); if (!host) return;
    host.innerHTML = appointmentItems.map((x,i) => `<div class="mf-line"><span>${esc(x.productName)} × ${x.qty}</span><strong>${money(x.price*x.qty)}</strong><button type="button" class="btn btn-sm btn-gray" data-mf-remove="${i}">✕</button></div>`).join('') || '<small>No products added yet.</small>';
    host.querySelectorAll('[data-mf-remove]').forEach(btn => btn.addEventListener('click', () => { appointmentItems.splice(Number(btn.dataset.mfRemove),1); renderAppointmentItems(); }));
    const total = appointmentItems.reduce((n,x)=>n+x.price*x.qty,0);
    if ($('mfApTotal')) $('mfApTotal').textContent = 'Product total: ' + money(total);
  }

  function deductAppointmentStock(booking) {
    if (!booking || booking.stockDeducted || !booking.retailItems?.length) return true;
    for (const line of booking.retailItems) {
      const p = D.inventory.find(x => String(x.id) === String(line.productId));
      if (!p || Number(p.stock) < Number(line.qty)) { notify(`Insufficient stock for ${line.productName}.`, 'error'); return false; }
    }
    D.productSales = D.productSales || [];
    for (const line of booking.retailItems) {
      const p = D.inventory.find(x => String(x.id) === String(line.productId));
      p.stock = Number(p.stock) - Number(line.qty); p.sold = (Number(p.sold)||0) + Number(line.qty);
      if (!D.productSales.some(s => String(s.bookingId) === String(booking.id) && String(s.productId) === String(line.productId))) {
        D.productSales.push({id:Date.now()+Math.floor(Math.random()*10000),bookingId:booking.id,productId:line.productId,productName:line.productName,clientName:booking.clientName,clientPhone:booking.clientPhone,qty:line.qty,amount:Number(line.price)*Number(line.qty),date:booking.date,payment:booking.payment,source:'appointment'});
      }
    }
    booking.stockDeducted = true; return true;
  }

  function restoreAppointmentStock(booking) {
    if (!booking?.stockDeducted) return;
    (booking.retailItems || []).forEach(line => {
      const p = D.inventory.find(x => String(x.id) === String(line.productId));
      if (p) { p.stock = Number(p.stock||0) + Number(line.qty||0); p.sold = Math.max(0,Number(p.sold||0)-Number(line.qty||0)); }
    });
    D.productSales = (D.productSales || []).filter(s => String(s.bookingId) !== String(booking.id));
    booking.stockDeducted = false;
  }

  function hookSaveBooking() {
    if (typeof window.saveBooking !== 'function' || window.saveBooking.__mfFixed) return;
    const original = window.saveBooking;
    const wrapped = function(status) {
      const items = appointmentItems.map(x => ({...x}));
      const discount = Math.max(0,Number($('mfApDiscount')?.value)||0);
      for (const line of items) {
        const p = D.inventory.find(x => String(x.id) === String(line.productId));
        if (!p || Number(p.stock) < line.qty) return notify(`Insufficient stock for ${line.productName}.`, 'error');
      }
      const before = new Set(D.bookings.map(b => String(b.id)));
      const result = original.apply(this, arguments);
      const booking = [...D.bookings].reverse().find(b => !before.has(String(b.id)));
      if (!booking) return result;
      const serviceTotal = Number(booking.amount)||0;
      const productTotal = items.reduce((n,x)=>n+x.price*x.qty,0);
      const finalDiscount = Math.min(discount,serviceTotal+productTotal);
      booking.serviceAmount = serviceTotal; booking.retailItems = items;
      booking.discount = finalDiscount; booking.amount = Math.max(0,serviceTotal+productTotal-finalDiscount);
      booking.staffWork = [['mfStaff1','mfStaffAmount1'],['mfStaff2','mfStaffAmount2']].map(([sid,aid])=>({staff:$(sid)?.value||'',amount:Math.max(0,Number($(aid)?.value)||0)})).filter(x=>x.staff);
      if (booking.staffWork.length) booking.staff = booking.staffWork.map(x=>x.staff).join(', ');
      booking.amountPaid = Math.min(booking.amount,Math.max(0,Number(booking.amountPaid ?? serviceTotal)+productTotal-finalDiscount));
      booking.balanceDue = Math.max(0,booking.amount-booking.amountPaid);
      booking.balanceStatus = booking.balanceDue > 0 ? 'pending' : 'none';
      if (booking.status === 'completed' && !deductAppointmentStock(booking)) return;
      appointmentItems = []; if ($('mfApDiscount')) $('mfApDiscount').value = 0; ['mfStaff1','mfStaff2','mfStaffAmount1','mfStaffAmount2'].forEach(id=>{if($(id))$(id).value='';});
      window.saveData(); if (typeof window.renderAll === 'function') window.renderAll();
      return result;
    };
    wrapped.__mfFixed = true; window.saveBooking = wrapped;
  }

  function hookCompleteDelete() {
    if (typeof window.completeBooking === 'function' && !window.completeBooking.__mfFixed) {
      const original = window.completeBooking;
      const wrapped = function(id) {
        const result = original.apply(this,arguments);
        const booking = D.bookings.find(b => String(b.id) === String(id));
        if (booking?.status === 'completed' && !deductAppointmentStock(booking)) return;
        window.saveData(); if (typeof window.renderAll === 'function') window.renderAll();
        return result;
      };
      wrapped.__mfFixed = true; window.completeBooking = wrapped;
    }
    if (typeof window.deleteBooking === 'function' && !window.deleteBooking.__mfFixed) {
      const original = window.deleteBooking;
      const wrapped = function(id) {
        const booking = D.bookings.find(b => String(b.id) === String(id));
        const result = original.apply(this,arguments);
        if (booking && !D.bookings.some(b => String(b.id) === String(id))) { restoreAppointmentStock(booking); window.saveData(); }
        return result;
      };
      wrapped.__mfFixed = true; window.deleteBooking = wrapped;
    }
  }

  function buildClientSelect() {
    const modal = $('sellProductModal'); if (!modal || $('mfClientSelect')) return;
    const productGroup = $('sp_product')?.closest('.form-group'); if (!productGroup) return;
    const group = document.createElement('div'); group.className = 'form-group'; group.id = 'mfClientGroup';
    group.innerHTML = '<label class="form-label">👤 Select Existing Client First</label><select class="form-input" id="mfClientSelect"><option value="">Walk-in Customer</option></select>';
    productGroup.before(group);
    $('mfClientSelect').addEventListener('change', () => {
      const client = (D.clients||[]).find(c => String(c.id) === $('mfClientSelect').value);
      $('sp_clientName').value = client?.name || ''; $('sp_clientPhone').value = client?.phone || '';
    });
  }

  function fillClientSelect() {
    const sel = $('mfClientSelect'); if (!sel) return;
    const old = sel.value;
    sel.innerHTML = '<option value="">Walk-in Customer</option>' + (D.clients||[]).slice().sort((a,b)=>String(a.name).localeCompare(String(b.name))).map(c=>`<option value="${esc(c.id)}">${esc(c.name)}${c.phone?' — '+esc(c.phone):''}</option>`).join('');
    if ([...sel.options].some(o=>o.value===old)) sel.value = old;
  }

  function hookSellModal() {
    if (typeof window.openSellModal !== 'function' || window.openSellModal.__mfFixed) return;
    const original = window.openSellModal;
    const wrapped = function() { const result = original.apply(this,arguments); buildClientSelect(); fillClientSelect(); return result; };
    wrapped.__mfFixed = true; window.openSellModal = wrapped;
  }

  function buildBrandField() {
    const modal = $('inventoryModal'); if (!modal || $('mfBrandField') || !$('i_name')) return;
    const group = document.createElement('div'); group.className = 'form-group'; group.id = 'mfBrandField';
    group.innerHTML = '<label class="form-label">Brand</label><input class="form-input" id="mfBrand" placeholder="Enter brand name">';
    $('i_name').closest('.form-group')?.after(group);
  }

  function hookSaveInventory() {
    if (typeof window.saveInventory !== 'function' || window.saveInventory.__mfFixed) return;
    const original = window.saveInventory;
    const wrapped = function() {
      const brand = $('mfBrand')?.value.trim() || '';
      const oldIds = new Set(D.inventory.map(p=>String(p.id)));
      const result = original.apply(this,arguments);
      const added = D.inventory.find(p=>!oldIds.has(String(p.id)));
      if (added && brand) { added.brand = brand; window.saveData(); }
      if ($('mfBrand')) $('mfBrand').value = '';
      renderInventoryTable(); return result;
    };
    wrapped.__mfFixed = true; window.saveInventory = wrapped;
  }


  let mfEditingProductId = null;

  function showProductDetails(id) {
    const p = D.inventory.find(x => String(x.id) === String(id));
    if (!p) return;

    let layer = $('mfProductDetails');
    if (!layer) {
      layer = document.createElement('div');
      layer.id = 'mfProductDetails';
      layer.style.cssText = 'position:fixed;inset:0;z-index:12000;background:rgba(20,12,8,.62);display:flex;align-items:center;justify-content:center;padding:16px;overflow:auto;';
      document.body.appendChild(layer);
    }

    const photo = p.image
      ? `<img src="${p.image}" style="width:100%;max-height:280px;object-fit:contain;border-radius:14px;background:#f7eee8">`
      : '<div style="height:170px;display:grid;place-items:center;background:#f7eee8;border-radius:14px;font-size:54px">🧴</div>';

    layer.innerHTML = `
      <div style="width:min(620px,100%);max-height:92vh;overflow:auto;background:#fff;border-radius:18px;padding:20px">
        <div style="display:flex;justify-content:space-between;align-items:center">
          <h2>Product Details</h2>
          <button id="mfDetailClose" class="btn btn-gray">✕</button>
        </div>
        ${photo}
        <h2>${esc(p.name)}</h2>
        <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px">
          ${[
            ['Brand',p.brand||'—'],
            ['Category',p.category||'—'],
            ['Price',money(p.price)],
            ['Stock',`${p.stock} ${p.unit||'pcs'}`],
            ['Minimum Stock',p.minStock??0],
            ['Product Type',p.usageType||'sale'],
            ['Sold',p.sold??0],
            ['Unit',p.unit||'pcs']
          ].map(([k,v])=>`
            <div style="background:#fff8f3;border:1px solid #f0e2d8;border-radius:10px;padding:12px">
              <small style="display:block;color:#80634f">${k}</small>
              <strong>${esc(v)}</strong>
            </div>`).join('')}
        </div>
        <div style="display:flex;gap:10px;margin-top:18px">
          <button id="mfDetailEdit" class="btn btn-blue" style="flex:1">✏️ Edit Details</button>
          <button id="mfDetailDelete" class="btn btn-gray" style="flex:1;color:#b42318">🗑️ Delete Product</button>
        </div>
      </div>`;

    $('mfDetailClose').onclick = () => layer.remove();
    $('mfDetailEdit').onclick = () => editProductDetails(p.id);
    $('mfDetailDelete').onclick = () => {
      if (confirm('Are you sure you want to delete this product?')) {
        window.deleteInventory(p.id);
        layer.remove();
      }
    };
  }

  function editProductDetails(id) {
    const p = D.inventory.find(x => String(x.id) === String(id));
    if (!p) return;

    mfEditingProductId = p.id;
    $('mfProductDetails')?.remove();
    window.openModal('inventoryModal');

    setTimeout(() => {
      $('i_name').value = p.name || '';
      $('i_cat').value = p.category || 'Other';
      $('i_usageType').value = p.usageType || 'sale';
      $('i_unit').value = p.unit || 'pcs';
      $('i_stock').value = Number(p.stock) || 0;
      $('i_min').value = Number(p.minStock) || 0;
      $('i_price').value = Number(p.price) || 0;
      if ($('mfBrand')) $('mfBrand').value = p.brand || '';

      $('inventoryModal').querySelector('h3').textContent = '✏️ Edit Product';

      const save = $('inventoryModal').querySelector('[onclick*="saveInventory"]');
      if (save) save.textContent = '✅ Update Product';

      if (p.image) {
        $('i_imgPreview').innerHTML =
          `<img src="${p.image}" style="width:100%;height:100%;object-fit:cover">`;
        $('i_imgAdjustRow').style.display = 'flex';
      }
    }, 60);
  }

  function hookSaveInventory() {
    if (typeof window.saveInventory !== 'function' || window.saveInventory.__mfFixed) return;

    const original = window.saveInventory;

    const wrapped = function() {
      if (mfEditingProductId !== null) {
        const item = D.inventory.find(p => String(p.id) === String(mfEditingProductId));
        if (!item) return;

        const name = $('i_name').value.trim();
        const stockText = $('i_stock').value;

        if (!name || stockText === '') {
          return notify('Product name and stock are required.', 'error');
        }

        item.name = name;
        item.category = $('i_cat').value;
        item.usageType = $('i_usageType').value;
        item.unit = $('i_unit').value;
        item.stock = Math.max(0, Number(stockText) || 0);
        item.minStock = Math.max(0, Number($('i_min').value) || 0);
        item.price = Math.max(0, Number($('i_price').value) || 0);
        item.brand = $('mfBrand')?.value.trim() || '';

        if (typeof pendingInventoryImage !== 'undefined' && pendingInventoryImage) {
          item.image = pendingInventoryImage;
          item.imagePos = {...pendingInventoryImagePos};
        }

        window.saveData();
        window.closeModal('inventoryModal');
        mfEditingProductId = null;
        window.resetInventoryImagePicker();

        $('inventoryModal').querySelector('h3').textContent = '📦 Add Product';
        const save = $('inventoryModal').querySelector('[onclick*="saveInventory"]');
        if (save) save.textContent = '✅ Add Product';

        renderInventoryTable();
        return notify('Product details updated.');
      }

      const brand = $('mfBrand')?.value.trim() || '';
      const oldIds = new Set(D.inventory.map(p => String(p.id)));

      const result = original.apply(this, arguments);

      const added = D.inventory.find(p => !oldIds.has(String(p.id)));
      if (added && brand) {
        added.brand = brand;
        window.saveData();
      }

      if ($('mfBrand')) $('mfBrand').value = '';
      renderInventoryTable();
      return result;
    };

    wrapped.__mfFixed = true;
    window.saveInventory = wrapped;
  }

  function renderInventoryTable() {
    const grid = $('inventoryGrid');
    if (!grid) return;

    let panel = $('mfInventoryTable');
    if (!panel) {
      panel = document.createElement('div');
      panel.id = 'mfInventoryTable';
      grid.after(panel);
    }

    grid.style.display = 'none';

    const oldSearch = $('mfInvSearch')?.value || '';
    const oldBrand = $('mfInvBrand')?.value || '';
    const brands = [...new Set(D.inventory.map(p => p.brand).filter(Boolean))].sort();

    panel.innerHTML = `
      <div class="mf-toolbar">
        <input id="mfInvSearch" placeholder="🔍 Search product / brand"
          style="flex:2;min-width:260px;padding:13px;font-size:14px">
        <select id="mfInvBrand" style="min-width:190px;padding:13px">
          <option value="">All Brands</option>
          ${brands.map(b => `<option value="${esc(b)}">${esc(b)}</option>`).join('')}
        </select>
      </div>

      <div class="mf-table-wrap">
        <table class="mf-table" style="min-width:900px;table-layout:fixed">
          <thead>
            <tr>
              <th style="width:36%">Product</th>
              <th style="width:18%">Brand</th>
              <th style="width:18%">Category</th>
              <th style="width:14%">Price</th>
              <th style="width:14%">Stock</th>
            </tr>
          </thead>
          <tbody id="mfInvRows"></tbody>
        </table>
      </div>
      <div style="font-size:12px;color:#80634f;margin-top:8px">
        Product details ke liye product name par double-click karein.
      </div>`;

    $('mfInvSearch').value = oldSearch;
    $('mfInvBrand').value = oldBrand;

    const draw = () => {
      const q = $('mfInvSearch').value.toLowerCase();
      const brand = $('mfInvBrand').value;

      const rows = D.inventory.filter(p =>
        (!q || `${p.name} ${p.brand||''} ${p.category||''}`.toLowerCase().includes(q)) &&
        (!brand || p.brand === brand)
      );

      $('mfInvRows').innerHTML = rows.map(p => {
        const pos = p.imagePos || {x:50,y:50};
        const photo = p.image
          ? `<img class="mf-photo" src="${p.image}"
              style="width:76px;height:76px;object-position:${Number(pos.x)||50}% ${Number(pos.y)||50}%"
              alt="${esc(p.name)}">`
          : '<div class="mf-photo" style="width:76px;height:76px;display:grid;place-items:center">🧴</div>';

        return `
          <tr>
            <td style="padding:16px 14px">
              <div class="mf-product" style="gap:14px">
                <span>${photo}</span>
                <strong class="mf-open-detail"
                  data-product-id="${esc(p.id)}"
                  title="Double-click to open details"
                  style="font-size:15px;white-space:normal;cursor:pointer;color:#352319">
                  ${esc(p.name)}
                </strong>
              </div>
            </td>
            <td style="font-size:14px;white-space:normal">${esc(p.brand||'—')}</td>
            <td style="font-size:14px;white-space:normal">${esc(p.category||'—')}</td>
            <td style="font-size:15px"><strong>${money(p.price)}</strong></td>
            <td style="font-size:14px"><strong>${Number(p.stock)||0}</strong> ${esc(p.unit||'pcs')}</td>
          </tr>`;
      }).join('') || '<tr><td colspan="5" style="text-align:center;padding:28px">No products found</td></tr>';

      $('mfInvRows').querySelectorAll('.mf-open-detail').forEach(name => {
        name.addEventListener('dblclick', () => showProductDetails(name.dataset.productId));
      });
    };

    $('mfInvSearch').addEventListener('input', draw);
    $('mfInvBrand').addEventListener('change', draw);
    draw();
  }
  function hookInventoryRender() {
    if (typeof window.renderInventory !== 'function' || window.renderInventory.__mfFixed) return;
    const original = window.renderInventory;
    const wrapped = function() { const result = original.apply(this,arguments); renderInventoryTable(); return result; };
    wrapped.__mfFixed = true; window.renderInventory = wrapped;
  }

  function renderGalla() {
    const host = $('tab-appointments'); if (!host) return;
    let box = $('milkaFixedGalla');
    if (!box) { box = document.createElement('div'); box.id = 'milkaFixedGalla'; host.querySelector('.section-title')?.after(box); }
    const date = $('apptDateFilter')?.value || '';
    const bookings = (D.bookings||[]).filter(b=>b.status==='completed'&&(!date||b.date===date));
    const sales = (D.productSales||[]).filter(s=>s.source!=='appointment'&&(!date||s.date===date));
    const total = bookings.reduce((n,b)=>n+Number(b.amount||0),0)+sales.reduce((n,s)=>n+Number(s.amount||0),0);
    const cash = bookings.filter(b=>(b.payment||'Cash').toLowerCase()==='cash').reduce((n,b)=>n+Number(b.amountPaid??b.amount??0),0)+sales.filter(s=>(s.payment||'Cash').toLowerCase()==='cash').reduce((n,s)=>n+Number(s.amount||0),0);
    const digital = bookings.filter(b=>['upi','card'].includes((b.payment||'').toLowerCase())).reduce((n,b)=>n+Number(b.amountPaid??b.amount??0),0)+sales.filter(s=>['upi','card'].includes((s.payment||'').toLowerCase())).reduce((n,s)=>n+Number(s.amount||0),0);
    const due = bookings.reduce((n,b)=>n+Number(b.balanceDue||0),0);
    box.innerHTML = [['Total Sale',total],['Cash',cash],['UPI / Card',digital],['Balance Due',due]].map(([label,value])=>`<div class="mf-stat"><small>${label}</small><strong>${money(value)}</strong></div>`).join('');
  }

  function whatsappBill(id) {
    const b = D.bookings.find(x=>String(x.id)===String(id)); if (!b) return;
    const phone = String(b.clientPhone||'').replace(/\D/g,''); if (!phone) return notify('Client phone number is missing.','error');
    const lines = [`*${D.settings?.salonName||'Milka Hair & Beauty Makeover'}*`,`*DIGITAL BILL*`,`Client: ${b.clientName||'Customer'}`,`Date: ${b.date||''}`,`Services: ${b.service||'-'}`];
    (b.retailItems||[]).forEach(x=>lines.push(`${x.productName} × ${x.qty}: ${money(Number(x.price)*Number(x.qty))}`));
    lines.push(`Discount: ${money(b.discount||0)}`,`*Total: ${money(b.amount)}*`,`Paid: ${money(b.amountPaid??b.amount)}`,`Balance Due: ${money(b.balanceDue||0)}`,`Payment: ${b.payment||'Cash'}`,'Thank you for visiting! ❤️');
    window.open(`https://wa.me/${phone.length===10?'91'+phone:phone}?text=${encodeURIComponent(lines.join('\n'))}`,'_blank');
  }

  function addBillButtons() {
    $('apptList')?.querySelectorAll('.card').forEach(card=>{
      if (card.querySelector('.mf-wa-bill')) return;
      const edit = card.querySelector('[onclick*="editBooking("]'); if (!edit) return;
      const match = (edit.getAttribute('onclick')||'').match(/editBooking\((\d+)\)/); if (!match) return;
      const b = D.bookings.find(x=>String(x.id)===match[1]); if (!b || b.status!=='completed') return;
      const btn = document.createElement('button'); btn.type='button'; btn.className='btn btn-sm btn-green mf-wa-bill'; btn.textContent='💬 WhatsApp Digital Bill'; btn.style.margin='6px 0 0 5px'; btn.addEventListener('click',()=>whatsappBill(b.id)); edit.after(btn);
    });
  }

  function hookAppointmentRender() {
    if (typeof window.renderAppointments !== 'function' || window.renderAppointments.__mfFixed) return;
    const original = window.renderAppointments;
    const wrapped = function() { const result = original.apply(this,arguments); renderGalla(); addBillButtons(); return result; };
    wrapped.__mfFixed = true; window.renderAppointments = wrapped;
  }

  function init() {
    if (initialized) return; initialized = true;
    addStyles(); ensureAppointmentPanel(); buildClientSelect(); buildBrandField();
    hookSaveBooking(); hookCompleteDelete(); hookSellModal(); hookSaveInventory(); hookInventoryRender(); hookAppointmentRender();
    if (typeof window.renderAppointments === 'function') window.renderAppointments();
    if (typeof window.renderInventory === 'function') window.renderInventory();
    // Refresh dynamic dropdowns only when the user opens the related modal.
    document.addEventListener('click', event => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      if (target.closest('[onclick*="bookingModal"]')) setTimeout(() => { refreshAppointmentProducts(); populateAppointmentStaff(); renderAppointmentItems(); }, 80);
      if (target.closest('[onclick*="inventoryModal"]')) setTimeout(buildBrandField, 80);
      if (target.closest('[onclick*="openSellModal"]')) setTimeout(() => { buildClientSelect(); fillClientSelect(); }, 80);
    });
    console.info('[Milka] Corrected addon loaded; no MutationObserver loop.');
  }

  function waitForApp(attempt=0) {
    if (typeof D !== 'undefined' && Array.isArray(D.bookings) && Array.isArray(D.inventory) && typeof window.saveData === 'function' && typeof window.renderAppointments === 'function') return init();
    if (attempt < 100) window.setTimeout(() => waitForApp(attempt+1), 200);
    else console.warn('[Milka] Main app not detected; addon skipped.');
  }
  waitForApp();
})();
