
/*
 * Milka Salon – app1.js extension
 * Adds Galla summary + WhatsApp digital bills, retail/discount/staff split fields,
 * and a Fresha-style inventory table without editing the original index.html.
 * Load this file AFTER the existing app.js / inline application script.
 */
(() => {
  'use strict';

  const waitForApp = (tries = 0) => {
    if (typeof D !== 'undefined' && Array.isArray(D.bookings) &&
        typeof window.saveData === 'function' &&
        typeof window.renderAppointments === 'function') return init();
    if (tries < 80) return setTimeout(() => waitForApp(tries + 1), 150);
    console.warn('[app1.js] Main salon app was not detected. Load app1.js after the main app scripts.');
  };

  const $ = id => document.getElementById(id);
  const money = n => '₹' + (Number(n) || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 });
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({
    '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'
  }[c]));
  const toast = (m, type) => typeof window.toast === 'function' ? window.toast(m, type) : alert(m);
  const staffList = () => (D.staff || []).map(s => s.name).filter(Boolean);

  let activeEditId = null;

  function addStyles() {
    if ($('app1Styles')) return;
    const st = document.createElement('style');
    st.id = 'app1Styles';
    st.textContent = `
      #app1Galla{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin:0 0 16px}
      .a1-stat{background:#fff;border:1px solid #eadbd0;border-radius:14px;padding:13px 14px;box-shadow:0 3px 12px #40200b08;min-width:0}
      .a1-stat small{display:block;color:#8b6f5e;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.04em}
      .a1-stat strong{display:block;font-size:clamp(17px,2vw,23px);margin-top:5px;color:#2d1a0e;overflow-wrap:anywhere}
      .a1-table-wrap{overflow:auto;background:#fff;border:1px solid #eadbd0;border-radius:14px}
      .a1-table{width:100%;border-collapse:collapse;min-width:760px;font-size:13px}
      .a1-table th{background:#fbf4ee;color:#80634f;text-align:left;font-size:11px;text-transform:uppercase;letter-spacing:.04em;padding:12px;border-bottom:1px solid #eadbd0;white-space:nowrap}
      .a1-table td{padding:11px 12px;border-bottom:1px solid #f1e8e1;vertical-align:middle}
      .a1-product{display:flex;align-items:center;gap:10px;min-width:180px}
      .a1-photo{width:44px;height:44px;object-fit:cover;border-radius:9px;background:#f4e8df;flex:none}
      .a1-stock{display:inline-block;padding:4px 9px;border-radius:20px;font-size:11px;font-weight:800;background:#e8f5e9;color:#26723b}
      .a1-stock.low{background:#fff0e6;color:#bb4a16}
      .a1-toolbar{display:flex;gap:9px;flex-wrap:wrap;margin:12px 0}
      .a1-toolbar input,.a1-toolbar select,.a1-extra input,.a1-extra select{border:1px solid #e2d3c8;border-radius:9px;padding:10px;background:#fff;color:#2d1a0e;min-width:0}
      .a1-extra{background:#fffaf6;border:1px solid #eadbd0;border-radius:12px;padding:13px;margin:12px 0}
      .a1-extra h4{margin-bottom:10px;color:#70452f}
      .a1-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
      .a1-field label{display:block;font-size:12px;font-weight:700;color:#80634f;margin-bottom:5px}
      .a1-field input,.a1-field select{width:100%}
      .a1-muted{font-size:11px;color:#8b6f5e;margin-top:5px}
      @media(max-width:650px){
        #app1Galla{grid-template-columns:repeat(2,minmax(0,1fr))}
        .a1-grid{grid-template-columns:1fr}
      }
    `;
    document.head.appendChild(st);
  }

  function ensureBookingExtras() {
    const modal = $('bookingModal');
    if (!modal || $('a1BookingExtras')) return;

    const body = modal.querySelector('.modal') || modal;
    const box = document.createElement('section');
    box.id = 'a1BookingExtras';
    box.className = 'a1-extra';

    box.innerHTML = `
      <h4>🧾 Retail, Discount & Staff Split</h4>
      <div class="a1-grid">
        <div class="a1-field">
          <label>Retail Product</label>
          <select id="a1RetailProduct"><option value="">No product sale</option></select>
        </div>
        <div class="a1-field">
          <label>Retail Quantity</label>
          <input id="a1RetailQty" type="number" min="1" value="1">
        </div>
        <div class="a1-field">
          <label>Discount (₹)</label>
          <input id="a1Discount" type="number" min="0" value="0">
        </div>
        <div class="a1-field">
          <label>Staff 1</label>
          <select id="a1Staff1"><option value="">Select staff</option></select>
        </div>
        <div class="a1-field">
          <label>Staff 1 Work / Revenue (₹)</label>
          <input id="a1StaffAmount1" type="number" min="0" placeholder="0">
        </div>
        <div class="a1-field">
          <label>Staff 2</label>
          <select id="a1Staff2"><option value="">No second staff</option></select>
        </div>
        <div class="a1-field">
          <label>Staff 2 Work / Revenue (₹)</label>
          <input id="a1StaffAmount2" type="number" min="0" placeholder="0">
        </div>
      </div>
      <div class="a1-muted" id="a1RetailHint">
        Retail amount is added to the bill and stock is deducted only after saving.
      </div>
    `;

    const buttons = body.querySelector('button[onclick*="saveBooking"]')?.parentElement;
    (buttons || body).before(box);
    populateExtraOptions();
  }

  function populateExtraOptions() {
    const p = $('a1RetailProduct');
    if (p) {
      const old = p.value;
      p.innerHTML = '<option value="">No product sale</option>' +
        (D.inventory || []).filter(x => Number(x.stock) > 0).map(x =>
          `<option value="${x.id}">${esc(x.name)} — ${money(x.price)} (${x.stock} ${esc(x.unit || 'pcs')})</option>`
        ).join('');
      p.value = old;
    }

    ['a1Staff1', 'a1Staff2'].forEach((id, idx) => {
      const el = $(id);
      if (!el) return;
      const old = el.value;
      el.innerHTML = (idx
        ? '<option value="">No second staff</option>'
        : '<option value="">Select staff</option>') +
        staffList().map(n => `<option value="${esc(n)}">${esc(n)}</option>`).join('');
      el.value = old;
    });

    if ($('a1RetailProduct')) $('a1RetailProduct').onchange = updateRetailHint;
    if ($('a1RetailQty')) $('a1RetailQty').oninput = updateRetailHint;
  }

  function updateRetailHint() {
    const item = (D.inventory || []).find(x => String(x.id) === $('a1RetailProduct')?.value);
    const qty = Math.max(1, Number($('a1RetailQty')?.value) || 1);
    if ($('a1RetailHint')) {
      $('a1RetailHint').textContent = item
        ? `${item.name}: ${qty} × ${money(item.price)} = ${money(qty * Number(item.price))} • Stock available: ${item.stock}`
        : 'Retail amount is added to the bill and stock is deducted only after saving.';
    }
  }

  function readExtras() {
    const product = (D.inventory || []).find(x => String(x.id) === $('a1RetailProduct')?.value) || null;
    const qty = Math.max(1, Number($('a1RetailQty')?.value) || 1);
    const discount = Math.max(0, Number($('a1Discount')?.value) || 0);
    const s1 = $('a1Staff1')?.value || '';
    const s2 = $('a1Staff2')?.value || '';

    return {
      product,
      qty,
      discount,
      staffWork: [
        s1 ? { staff: s1, amount: Math.max(0, Number($('a1StaffAmount1')?.value) || 0) } : null,
        s2 ? { staff: s2, amount: Math.max(0, Number($('a1StaffAmount2')?.value) || 0) } : null
      ].filter(Boolean)
    };
  }

  function applyExtrasToBooking(b, x) {
    if (!b) return;

    const base = Number(b.amount) || 0;
    const retail = x.product ? Number(x.product.price) * x.qty : 0;

    if (x.product) {
      if (x.qty > x.product.stock) {
        toast(`Only ${x.product.stock} ${x.product.unit || 'pcs'} of ${x.product.name} available`, 'error');
        return false;
      }

      x.product.stock -= x.qty;
      x.product.sold = (Number(x.product.sold) || 0) + x.qty;

      b.retailItems = [{
        productId: x.product.id,
        productName: x.product.name,
        qty: x.qty,
        price: Number(x.product.price),
        amount: retail
      }];

      D.productSales = D.productSales || [];
      D.productSales.push({
        id: Date.now() + 3,
        productId: x.product.id,
        productName: x.product.name,
        clientName: b.clientName,
        clientPhone: b.clientPhone,
        qty: x.qty,
        amount: retail,
        date: b.date,
        payment: b.payment,
        source: 'appointment'
      });
    }

    b.discount = x.discount;
    b.serviceAmount = base;
    b.amount = Math.max(0, base + retail - x.discount);

    const oldPaid = Number(b.amountPaid ?? base);
    b.amountPaid = Math.min(b.amount, Math.max(0, oldPaid + retail - x.discount));
    b.balanceDue = Math.max(0, b.amount - b.amountPaid);
    b.balanceStatus = b.balanceDue > 0 ? 'pending' : 'none';
    b.staffWork = x.staffWork;

    if (x.staffWork.length) {
      b.staff = x.staffWork.map(w => w.staff).join(', ');
    }
    return true;
  }

  function installBookingHooks() {
    if (typeof window.saveBooking === 'function' && !window.saveBooking.__a1) {
      const original = window.saveBooking;

      const wrapped = function(status) {
        const x = readExtras();

        if (x.product && x.qty > x.product.stock) {
          toast(`Only ${x.product.stock} ${x.product.unit || 'pcs'} available`, 'error');
          return;
        }

        original.apply(this, arguments);

        const b = [...D.bookings].sort((a, b) => Number(b.id) - Number(a.id))[0];

        if (b && b.date === ($('b_date')?.value || b.date) &&
            b.clientName === ($('b_name')?.value.trim() || 'Walk-in Customer')) {
          if (applyExtrasToBooking(b, x)) {
            saveData();
            renderAppointments();
          }
        }
      };

      wrapped.__a1 = true;
      window.saveBooking = wrapped;
    }

    if (typeof window.editBooking === 'function' && !window.editBooking.__a1) {
      const original = window.editBooking;

      const wrapped = function(id) {
        activeEditId = id;
        original(id);

        setTimeout(() => {
          const modal = $('editBookingModal')?.querySelector('.modal');
          const b = D.bookings.find(z => String(z.id) === String(id));
          if (!modal || !b) return;

          const amountInput = $('eb_amount');
          if (amountInput) {
            amountInput.value = Number(b.serviceAmount ?? (Number(b.amount || 0) + Number(b.discount || 0)));
          }

          if ($('a1EditExtras')) return;

          const box = document.createElement('section');
          box.id = 'a1EditExtras';
          box.className = 'a1-extra';

          box.innerHTML = `
            <h4>🧾 Bill Details & Staff Split</h4>
            <div class="a1-grid">
              <div class="a1-field">
                <label>Discount (₹)</label>
                <input id="a1eDiscount" type="number" min="0" value="${Number(b.discount) || 0}">
              </div>
              <div class="a1-field">
                <label>Staff 1</label>
                <select id="a1eStaff1"></select>
              </div>
              <div class="a1-field">
                <label>Staff 1 Revenue (₹)</label>
                <input id="a1eAmount1" type="number" value="${Number(b.staffWork?.[0]?.amount) || 0}">
              </div>
              <div class="a1-field">
                <label>Staff 2</label>
                <select id="a1eStaff2"></select>
              </div>
              <div class="a1-field">
                <label>Staff 2 Revenue (₹)</label>
                <input id="a1eAmount2" type="number" value="${Number(b.staffWork?.[1]?.amount) || 0}">
              </div>
            </div>
            <div class="a1-muted">
              Retail product lines already saved:
              ${(b.retailItems || []).map(r => `${esc(r.productName)} × ${r.qty}`).join(', ') || 'None'}
            </div>
          `;

          const btn = modal.querySelector('button[onclick*="saveEditBooking"]')?.parentElement;
          (btn || modal).before(box);

          [['a1eStaff1', 0], ['a1eStaff2', 1]].forEach(([sid, idx]) => {
            const el = $(sid);
            el.innerHTML = (idx
              ? '<option value="">No second staff</option>'
              : '<option value="">Select staff</option>') +
              staffList().map(n => `<option>${esc(n)}</option>`).join('');
            el.value = b.staffWork?.[idx]?.staff || (!idx ? b.staff : '');
          });
        }, 0);
      };

      wrapped.__a1 = true;
      window.editBooking = wrapped;
    }

    if (typeof window.saveEditBooking === 'function' && !window.saveEditBooking.__a1) {
      const original = window.saveEditBooking;

      const wrapped = function() {
        const id = activeEditId;
        const b = D.bookings.find(z => String(z.id) === String(id));

        original.apply(this, arguments);

        if (b && $('a1eDiscount')) {
          const discount = Math.max(0, Number($('a1eDiscount').value) || 0);
          const gross = Math.max(0, Number($('eb_amount')?.value) || 0);

          b.serviceAmount = gross;
          b.discount = discount;
          b.amount = Math.max(0, gross - discount);
          b.amountPaid = Math.min(b.amount, Number(b.amountPaid ?? b.amount) || 0);
          b.balanceDue = Math.max(0, b.amount - Number(b.amountPaid || 0));
          b.balanceStatus = b.balanceDue ? 'pending' : 'none';

          const work = [
            ['a1eStaff1', 'a1eAmount1'],
            ['a1eStaff2', 'a1eAmount2']
          ].map(([s, a]) => ({
            staff: $(s)?.value,
            amount: Number($(a)?.value) || 0
          })).filter(w => w.staff);

          b.staffWork = work;
          if (work.length) b.staff = work.map(w => w.staff).join(', ');

          saveData();
          renderAppointments();
        }
      };

      wrapped.__a1 = true;
      window.saveEditBooking = wrapped;
    }
  }

  function digitalBill(id) {
    const b = D.bookings.find(x => String(x.id) === String(id));
    if (!b) return;

    const lines = [
      `*${D.settings?.salonName || 'Milka Hair & Beauty Makeover'}*`,
      `Digital Bill`,
      `Client: ${b.clientName || 'Customer'}`,
      `Date: ${b.date || ''} ${b.time || ''}`,
      `Service: ${b.service || '-'}`
    ];

    (b.retailItems || []).forEach(r => {
      lines.push(`${r.productName} × ${r.qty}: ${money(r.amount)}`);
    });

    lines.push(
      `Subtotal: ${money(Number(b.serviceAmount ?? b.amount) || 0)}`
    );

    if (b.discount) lines.push(`Discount: -${money(b.discount)}`);

    lines.push(
      `*Total: ${money(b.amount)}*`,
      `Paid: ${money(b.amountPaid ?? b.amount)}`,
      `Balance Due: ${money(b.balanceDue || 0)}`,
      `Payment: ${b.payment || 'Cash'}`,
      `Staff: ${b.staff || '-'}`,
      `Thank you for visiting! 💗`
    );

    const phone = String(b.clientPhone || '').replace(/\D/g, '');
    if (!phone) {
      toast('Client phone number is missing', 'error');
      return;
    }

    window.open(
      `https://wa.me/${phone.length === 10 ? '91' : ''}${phone}?text=${encodeURIComponent(lines.join('\n'))}`,
      '_blank'
    );
  }

  function gallaSummary() {
    const host = $('tab-appointments');
    if (!host) return;

    let box = $('app1Galla');

    if (!box) {
      box = document.createElement('div');
      box.id = 'app1Galla';
      const title = host.querySelector('.section-title');
      (title || host.firstChild).after(box);
    }

    const date = $('apptDateFilter')?.value || '';
    const q = ($('apptNameSearch')?.value || '').trim().toLowerCase();

    const bookings = (D.bookings || []).filter(b =>
      b.status === 'completed' &&
      (!date || b.date === date) &&
      (!q || String(b.clientName || '').toLowerCase().includes(q))
    );

    const productSales = (D.productSales || []).filter(s =>
      s.source !== 'appointment' &&
      (!date || s.date === date) &&
      (!q || String(s.clientName || '').toLowerCase().includes(q))
    );

    const sale = bookings.reduce((n, b) => n + Number(b.amount || 0), 0) +
      productSales.reduce((n, s) => n + Number(s.amount || 0), 0);

    const cash = bookings.filter(b => (b.payment || 'Cash').toLowerCase() === 'cash')
      .reduce((n, b) => n + Number(b.amountPaid ?? b.amount ?? 0), 0) +
      productSales.filter(s => (s.payment || 'Cash').toLowerCase() === 'cash')
      .reduce((n, s) => n + Number(s.amount || 0), 0);

    const digital = bookings.filter(b =>
      ['upi', 'card'].includes((b.payment || '').toLowerCase())
    ).reduce((n, b) => n + Number(b.amountPaid ?? b.amount ?? 0), 0) +
      productSales.filter(s =>
        ['upi', 'card'].includes((s.payment || '').toLowerCase())
      ).reduce((n, s) => n + Number(s.amount || 0), 0);

    const due = bookings.reduce((n, b) => n + Number(b.balanceDue || 0), 0);

    box.innerHTML = `
      <div class="a1-stat"><small>Total Sale</small><strong>${money(sale)}</strong></div>
      <div class="a1-stat"><small>Cash</small><strong>${money(cash)}</strong></div>
      <div class="a1-stat"><small>UPI / Card</small><strong>${money(digital)}</strong></div>
      <div class="a1-stat"><small>Balance Due</small><strong>${money(due)}</strong></div>
    `;

    $('apptList')?.querySelectorAll('.card').forEach(card => {
      const btn = card.querySelector('button[onclick*="generateReceipt("]');
      if (!btn || card.querySelector('.a1-wa-bill')) return;

      const m = btn.getAttribute('onclick').match(/generateReceipt\((\d+)\)/);
      if (!m) return;

      const b = D.bookings.find(x => String(x.id) === m[1]);
      if (!b || b.status !== 'completed') return;

      const wa = document.createElement('button');
      wa.className = 'btn btn-sm btn-green a1-wa-bill';
      wa.textContent = '💬 WhatsApp Digital Bill';
      wa.onclick = () => digitalBill(m[1]);
      btn.after(wa);
    });
  }

  function addInventoryMetaFields() {
    const modal = $('inventoryModal')?.querySelector('.modal');
    if (!modal || $('a1InventoryMeta')) return;

    const box = document.createElement('div');
    box.id = 'a1InventoryMeta';
    box.className = 'a1-extra';

    box.innerHTML = `
      <h4>🏷️ Product Details</h4>
      <div class="a1-grid">
        <div class="a1-field">
          <label>Brand</label>
          <input id="a1Brand" placeholder="Brand name">
        </div>
        <div class="a1-field">
          <label>Supplier</label>
          <input id="a1Supplier" placeholder="Supplier name">
        </div>
      </div>
    `;

    const save = modal.querySelector('button[onclick*="saveInventory"]')?.parentElement;
    (save || modal).before(box);
  }

  function renderInventoryTable() {
    const grid = $('inventoryGrid');
    if (!grid) return;

    const low = (D.inventory || []).filter(i =>
      Number(i.stock) <= Number(i.minStock || 0)
    );

    const alert = $('lowStockAlert');
    if (alert) {
      alert.innerHTML = low.length
        ? `<div class="alert alert-warn" style="margin-bottom:14px">
             <strong>⚠️ Low Stock Alert!</strong><br>
             ${low.map(p => `• <strong>${esc(p.name)}</strong>: ${p.stock} ${esc(p.unit || 'pcs')} left`).join('<br>')}
           </div>`
        : '';
    }

    const existing = $('a1InventoryTable');
    if (existing) existing.remove();

    const panel = document.createElement('div');
    panel.id = 'a1InventoryTable';

    panel.innerHTML = `
      <div class="a1-toolbar">
        <input id="a1InvSearch" placeholder="🔍 Search product..." style="flex:2;min-width:190px">
        <select id="a1InvBrand">
          <option value="">All brands</option>
          ${[...new Set((D.inventory || []).map(i => i.brand).filter(Boolean))]
            .sort().map(v => `<option>${esc(v)}</option>`).join('')}
        </select>
        <select id="a1InvSupplier">
          <option value="">All suppliers</option>
          ${[...new Set((D.inventory || []).map(i => i.supplier).filter(Boolean))]
            .sort().map(v => `<option>${esc(v)}</option>`).join('')}
        </select>
      </div>
      <div class="a1-table-wrap">
        <table class="a1-table">
          <thead>
            <tr>
              <th>Product</th><th>Brand</th><th>Supplier</th>
              <th>Category</th><th>Price</th><th>Stock</th><th>Action</th>
            </tr>
          </thead>
          <tbody id="a1InvRows"></tbody>
        </table>
      </div>
    `;

    grid.style.display = 'none';
    grid.after(panel);

    panel.querySelector('#a1InvSearch').oninput = drawInventoryRows;
    panel.querySelector('#a1InvBrand').onchange = drawInventoryRows;
    panel.querySelector('#a1InvSupplier').onchange = drawInventoryRows;

    drawInventoryRows();
  }

  function drawInventoryRows() {
    const rows = $('a1InvRows');
    if (!rows) return;

    const q = ($('a1InvSearch')?.value || '').toLowerCase();
    const brand = $('a1InvBrand')?.value || '';
    const supplier = $('a1InvSupplier')?.value || '';

    const list = (D.inventory || []).filter(i =>
      (!q || [i.name, i.brand, i.supplier, i.category].join(' ').toLowerCase().includes(q)) &&
      (!brand || i.brand === brand) &&
      (!supplier || i.supplier === supplier)
    );

    rows.innerHTML = list.map(i => `
      <tr>
        <td>
          <div class="a1-product">
            ${i.image
              ? `<img class="a1-photo" src="${i.image}" alt="${esc(i.name)}">`
              : '<div class="a1-photo" style="display:grid;place-items:center">🧴</div>'}
            <div>
              <strong>${esc(i.name)}</strong>
              <div class="a1-muted">${esc(i.unit || 'pcs')}</div>
            </div>
          </div>
        </td>
        <td>${esc(i.brand || '—')}</td>
        <td>${esc(i.supplier || '—')}</td>
        <td>${esc(i.category || '—')}</td>
        <td><strong>${money(i.price)}</strong></td>
        <td>
          <span class="a1-stock ${Number(i.stock) <= Number(i.minStock || 0) ? 'low' : ''}">
            ${Number(i.stock) || 0} ${esc(i.unit || 'pcs')}
          </span>
        </td>
        <td>
          <button class="btn btn-sm btn-green" onclick="openSellModal(${Number(i.id)})">Sell</button>
        </td>
      </tr>
    `).join('') ||
    '<tr><td colspan="7" style="text-align:center;padding:25px;color:#8b6f5e">No products found</td></tr>';
  }

  function installInventoryHooks() {
    if (typeof window.saveInventory === 'function' && !window.saveInventory.__a1) {
      const original = window.saveInventory;

      const wrapped = function() {
        original.apply(this, arguments);

        const item = [...(D.inventory || [])].sort((a, b) => Number(b.id) - Number(a.id))[0];

        if (item) {
          item.brand = $('a1Brand')?.value.trim() || item.brand || '';
          item.supplier = $('a1Supplier')?.value.trim() || item.supplier || '';
          saveData();
          renderInventoryTable();
        }
      };

      wrapped.__a1 = true;
      window.saveInventory = wrapped;
    }
  }

  function wrapRenderers() {
    if (typeof window.renderAppointments === 'function' && !window.renderAppointments.__a1) {
      const original = window.renderAppointments;

      const wrapped = function() {
        original.apply(this, arguments);
        gallaSummary();
      };

      wrapped.__a1 = true;
      window.renderAppointments = wrapped;
    }

    if (typeof window.renderInventory === 'function' && !window.renderInventory.__a1) {
      const original = window.renderInventory;

      const wrapped = function() {
        original.apply(this, arguments);
        renderInventoryTable();
      };

      wrapped.__a1 = true;
      window.renderInventory = wrapped;
    }
  }

  function init() {
    if (window.__milkaApp1Ready) return;
    window.__milkaApp1Ready = true;

    addStyles();
    ensureBookingExtras();
    addInventoryMetaFields();
    populateExtraOptions();
    wrapRenderers();
    installBookingHooks();
    installInventoryHooks();

    if (typeof window.renderAppointments === 'function') window.renderAppointments();
    if (typeof window.renderInventory === 'function') window.renderInventory();

    const mo = new MutationObserver(() => {
      ensureBookingExtras();
      addInventoryMetaFields();
      installBookingHooks();
      installInventoryHooks();
    });

    mo.observe(document.body, { childList: true, subtree: true });

    document.addEventListener('click', e => {
      if (e.target.closest('[onclick*="openModal(\'bookingModal\')"]')) {
        setTimeout(() => populateExtraOptions(), 30);
      }

      if (e.target.closest('[onclick*="openModal(\'inventoryModal\')"]')) {
        setTimeout(addInventoryMetaFields, 30);
      }
    });

    console.info('[app1.js] Milka extension loaded.');
  }

  waitForApp();
})();
