
/* =====================================================
   MILKA SALON - FINAL ADDON
   Appointment Products | Client-first Sale | Inventory
   Galla Summary | WhatsApp Digital Bill
   ===================================================== */
(() => {
  "use strict";

  const $ = id => document.getElementById(id);
  const money = n => "₹" + (Number(n) || 0).toLocaleString("en-IN");
  const safe = s => String(s ?? "").replace(/[&<>"']/g, c => ({
    "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
  }[c]));

  let appointmentItems = [];

  function ready() {
    return typeof D !== "undefined" &&
      Array.isArray(D.bookings) &&
      Array.isArray(D.inventory) &&
      typeof window.saveData === "function";
  }

  function wait() {
    if (!ready()) return setTimeout(wait, 300);
    init();
  }

  function addStyles() {
    if ($("milkaFinalStyles")) return;
    const s = document.createElement("style");
    s.id = "milkaFinalStyles";
    s.textContent = `
      #milkaFinalGalla{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin:12px 0 16px}
      .mf-card{background:#fff;border:1px solid #eadbd0;border-radius:12px;padding:13px;min-width:0}
      .mf-card small{display:block;color:#8b6f5e;font-size:11px;font-weight:700}
      .mf-card strong{display:block;font-size:21px;margin-top:5px;color:#2d1a0e}
      .mf-panel{background:#fffaf6;border:1px solid #eadbd0;border-radius:12px;padding:14px;margin:12px 0}
      .mf-panel h4{margin:0 0 10px;color:#633e2b}
      .mf-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
      .mf-grid select,.mf-grid input,.mf-toolbar input,.mf-toolbar select{width:100%;padding:10px;border:1px solid #ddcfc4;border-radius:8px;background:white}
      .mf-toolbar{display:flex;gap:9px;flex-wrap:wrap;margin:12px 0}
      .mf-table-wrap{overflow:auto;background:white;border:1px solid #eadbd0;border-radius:12px}
      .mf-table{width:100%;min-width:700px;border-collapse:collapse;font-size:13px}
      .mf-table th{background:#fbf4ee;text-align:left;color:#80634f;padding:12px;white-space:nowrap}
      .mf-table td{padding:11px 12px;border-top:1px solid #f1e8e1;vertical-align:middle}
      .mf-product{display:flex;align-items:center;gap:10px;min-width:190px}
      .mf-photo{width:60px;height:60px;object-fit:cover;border-radius:9px;background:#f4e8df;flex:none}
      .mf-line{display:flex;justify-content:space-between;gap:8px;padding:6px 0;border-bottom:1px solid #eee}
      @media(max-width:650px){#milkaFinalGalla{grid-template-columns:repeat(2,minmax(0,1fr))}.mf-grid{grid-template-columns:1fr}}
    `;
    document.head.appendChild(s);
  }

  /* ---------------- APPOINTMENT PRODUCT SALE ---------------- */

  function buildAppointmentProducts() {
    const modal = $("bookingModal");
    if (!modal || $("mfAppointmentProducts")) return;

    const box = document.createElement("div");
    box.id = "mfAppointmentProducts";
    box.className = "mf-panel";
    box.innerHTML = `
      <h4>🛍️ Add Retail Products</h4>
      <div class="mf-grid">
        <div>
          <label class="form-label">Select Product</label>
          <select id="mfApProduct"><option value="">Choose product</option></select>
        </div>
        <div>
          <label class="form-label">Quantity</label>
          <input id="mfApQty" type="number" min="1" value="1">
        </div>
      </div>
      <button type="button" class="btn btn-green" id="mfApAdd" style="margin-top:10px;width:100%">+ Add Product</button>
      <div id="mfApItems" style="margin-top:10px"></div>
      <div class="mf-grid" style="margin-top:10px">
        <div>
          <label class="form-label">Discount (₹)</label>
          <input id="mfApDiscount" type="number" min="0" value="0">
        </div>
        <div style="align-self:end;font-size:12px;color:#80634f" id="mfApTotal">Product total: ₹0</div>
      </div>
    `;

    const services = $("bk_servicesCard");
    if (services) services.after(box);
    else modal.querySelector(".bk-modal")?.appendChild(box);

    $("mfApAdd").onclick = addAppointmentProduct;
    fillAppointmentProducts();
    renderAppointmentItems();
  }

  function fillAppointmentProducts() {
    const sel = $("mfApProduct");
    if (!sel) return;
    const old = sel.value;
    sel.innerHTML = '<option value="">Choose product</option>' +
      D.inventory.filter(p => p.usageType !== "salon" && Number(p.stock) > 0)
        .map(p => `<option value="${p.id}">${safe(p.name)} — ${money(p.price)} (${p.stock} ${safe(p.unit || "pcs")} left)</option>`)
        .join("");
    if ([...sel.options].some(o => o.value === old)) sel.value = old;
  }

  function addAppointmentProduct() {
    const id = Number($("mfApProduct")?.value);
    const p = D.inventory.find(x => Number(x.id) === id);
    const qty = Math.max(1, Number($("mfApQty")?.value) || 1);
    if (!p) return alert("Please select a product.");
    const already = appointmentItems.filter(x => x.productId === id)
      .reduce((n,x) => n + x.qty, 0);
    if (already + qty > Number(p.stock)) return alert("Available stock is only " + p.stock);
    const existing = appointmentItems.find(x => x.productId === id);
    if (existing) existing.qty += qty;
    else appointmentItems.push({
      productId:p.id, productName:p.name, qty,
      price:Number(p.price), amount:Number(p.price)*qty
    });
    renderAppointmentItems();
    $("mfApQty").value = 1;
  }

  function renderAppointmentItems() {
    const host = $("mfApItems");
    if (!host) return;
    host.innerHTML = appointmentItems.map((x,i) => `
      <div class="mf-line">
        <span>${safe(x.productName)} × ${x.qty}</span>
        <strong>${money(x.price*x.qty)}</strong>
        <button type="button" class="btn btn-sm btn-gray" data-mf-remove="${i}">✕</button>
      </div>
    `).join("") || '<small style="color:#8b6f5e">No products added yet.</small>';
    host.querySelectorAll("[data-mf-remove]").forEach(btn => {
      btn.onclick = () => {
        appointmentItems.splice(Number(btn.dataset.mfRemove),1);
        renderAppointmentItems();
      };
    });
    const total = appointmentItems.reduce((n,x)=>n+x.price*x.qty,0);
    if ($("mfApTotal")) $("mfApTotal").textContent = "Product total: " + money(total);
  }

  function hookSaveBooking() {
    if (typeof window.saveBooking !== "function" || window.saveBooking.__mfFinal) return;
    const original = window.saveBooking;
    const wrapped = function(status) {
      const items = appointmentItems.map(x=>({...x}));
      const discount = Math.max(0,Number($("mfApDiscount")?.value)||0);
      for (const line of items) {
        const p = D.inventory.find(x=>Number(x.id)===Number(line.productId));
        if (!p || Number(p.stock) < line.qty) {
          alert("Stock is not enough for " + line.productName);
          return;
        }
      }
      const oldIds = new Set(D.bookings.map(b=>String(b.id)));
      original.apply(this,arguments);
      const b = [...D.bookings].reverse().find(x=>!oldIds.has(String(x.id)));
      if (!b) return;

      const productTotal = items.reduce((n,x)=>n+x.price*x.qty,0);
      const serviceTotal = Number(b.amount)||0;
      const finalDiscount = Math.min(discount,serviceTotal+productTotal);
      b.serviceAmount = serviceTotal;
      b.retailItems = items;
      b.discount = finalDiscount;
      b.amount = Math.max(0,serviceTotal+productTotal-finalDiscount);
      b.amountPaid = Math.min(b.amount,Math.max(0,Number(b.amountPaid ?? serviceTotal)+productTotal-finalDiscount));
      b.balanceDue = Math.max(0,b.amount-b.amountPaid);
      b.balanceStatus = b.balanceDue>0 ? "pending" : "none";
      b.stockDeducted = false;
      b.productSalesRecorded = false;

      if (b.status === "completed") deductAppointmentStock(b);
      appointmentItems = [];
      window.saveData();
      if (typeof window.renderAll === "function") window.renderAll();
      if (typeof window.renderAppointments === "function") window.renderAppointments();
    };
    wrapped.__mfFinal = true;
    window.saveBooking = wrapped;
  }

  function deductAppointmentStock(b) {
    if (!b || b.stockDeducted || !Array.isArray(b.retailItems)) return;
    for (const line of b.retailItems) {
      const p = D.inventory.find(x=>Number(x.id)===Number(line.productId));
      if (!p || Number(p.stock) < Number(line.qty)) {
        alert("Stock is insufficient for " + line.productName + ". Please correct stock before completing.");
        return false;
      }
    }
    for (const line of b.retailItems) {
      const p = D.inventory.find(x=>Number(x.id)===Number(line.productId));
      p.stock = Number(p.stock)-Number(line.qty);
      p.sold = (Number(p.sold)||0)+Number(line.qty);
    }
    D.productSales = D.productSales || [];
    if (!b.productSalesRecorded) {
      b.retailItems.forEach(line => D.productSales.push({
        id:Date.now()+Math.floor(Math.random()*10000),
        productId:line.productId,productName:line.productName,
        clientName:b.clientName,clientPhone:b.clientPhone,
        qty:line.qty,amount:line.price*line.qty,
        date:b.date,payment:b.payment,source:"appointment",bookingId:b.id
      }));
      b.productSalesRecorded = true;
    }
    b.stockDeducted = true;
    return true;
  }

  function hookCompleteBooking() {
    if (typeof window.completeBooking !== "function" || window.completeBooking.__mfFinal) return;
    const original = window.completeBooking;
    const wrapped = function(id) {
      const b = D.bookings.find(x=>Number(x.id)===Number(id));
      if (b && Array.isArray(b.retailItems) && !b.stockDeducted) {
        if (!deductAppointmentStock(b)) return;
        window.saveData();
      }
      return original.apply(this,arguments);
    };
    wrapped.__mfFinal = true;
    window.completeBooking = wrapped;
  }

  function hookDeleteBooking() {
    if (typeof window.deleteBooking !== "function" || window.deleteBooking.__mfFinal) return;
    const original = window.deleteBooking;
    const wrapped = function(id) {
      const b = D.bookings.find(x=>Number(x.id)===Number(id));
      if (b && b.stockDeducted) {
        (b.retailItems||[]).forEach(line=>{
          const p=D.inventory.find(x=>Number(x.id)===Number(line.productId));
          if(p) {
            p.stock=Number(p.stock)+Number(line.qty);
            p.sold=Math.max(0,(Number(p.sold)||0)-Number(line.qty));
          }
        });
        D.productSales=(D.productSales||[]).filter(s=>Number(s.bookingId)!==Number(id));
        window.saveData();
      }
      return original.apply(this,arguments);
    };
    wrapped.__mfFinal=true;
    window.deleteBooking=wrapped;
  }

  /* ---------------- SELL PRODUCT: CLIENT FIRST ---------------- */

  function hookSellModal() {
    if (typeof window.openSellModal !== "function" || window.openSellModal.__mfFinal) return;
    const original = window.openSellModal;
    const wrapped = function() {
      const result = original.apply(this,arguments);
      buildClientSelect();
      fillClientSelect();
      return result;
    };
    wrapped.__mfFinal=true;
    window.openSellModal=wrapped;
  }

  function buildClientSelect() {
    const modal=$("sellProductModal");
    if(!modal || $("mfClientSelect")) return;
    const first=modal.querySelector("#sp_product")?.closest(".form-group");
    if(!first)return;
    const group=document.createElement("div");
    group.className="form-group";
    group.id="mfClientGroup";
    group.innerHTML=`
      <label class="form-label">👤 Select Existing Client First</label>
      <select class="form-input" id="mfClientSelect">
        <option value="">Walk-in Customer</option>
      </select>
    `;
    first.before(group);
    $("mfClientSelect").onchange=()=>{
      const c=D.clients.find(x=>String(x.id)===$("mfClientSelect").value);
      $("sp_clientName").value=c?.name||"";
      $("sp_clientPhone").value=c?.phone||"";
    };
  }

  function fillClientSelect() {
    const sel=$("mfClientSelect");
    if(!sel)return;
    const old=sel.value;
    sel.innerHTML='<option value="">Walk-in Customer</option>'+
      (D.clients||[]).slice().sort((a,b)=>String(a.name).localeCompare(String(b.name)))
      .map(c=>`<option value="${c.id}">${safe(c.name)}${c.phone?" — "+safe(c.phone):""}</option>`).join("");
    if([...sel.options].some(o=>o.value===old))sel.value=old;
  }

  /* ---------------- INVENTORY TABLE + BRAND ---------------- */

  function buildBrandField() {
    const modal=$("inventoryModal");
    if(!modal || $("mfBrandField"))return;
    const name=$("i_name");
    if(!name)return;
    const group=document.createElement("div");
    group.className="form-group";
    group.id="mfBrandField";
    group.innerHTML='<label class="form-label">Brand</label><input class="form-input" id="mfBrand" placeholder="Enter brand name">';
    name.closest(".form-group")?.after(group);
  }

  function hookSaveInventory() {
    if(typeof window.saveInventory!=="function" || window.saveInventory.__mfFinal)return;
    const original=window.saveInventory;
    const wrapped=function() {
      const brand=$("mfBrand")?.value.trim()||"";
      const ids=new Set(D.inventory.map(p=>String(p.id)));
      original.apply(this,arguments);
      const added=[...D.inventory].reverse().find(p=>!ids.has(String(p.id)));
      if(added && brand) added.brand=brand;
      if($("mfBrand")) $("mfBrand").value="";
      window.saveData();
      renderInventoryTable();
    };
    wrapped.__mfFinal=true;
    window.saveInventory=wrapped;
  }

  function renderInventoryTable() {
    const grid=$("inventoryGrid");
    if(!grid)return;
    let panel=$("mfInventoryTable");
    if(!panel) {
      panel=document.createElement("div");
      panel.id="mfInventoryTable";
      grid.after(panel);
    }
    grid.style.display="none";
    const brands=[...new Set(D.inventory.map(p=>p.brand).filter(Boolean))].sort();
    panel.innerHTML=`
      <div class="mf-toolbar">
        <input id="mfInvSearch" placeholder="🔍 Search product / brand" style="flex:2;min-width:180px">
        <select id="mfInvBrand"><option value="">All Brands</option>${brands.map(b=>`<option value="${safe(b)}">${safe(b)}</option>`).join("")}</select>
      </div>
      <div class="mf-table-wrap">
        <table class="mf-table">
          <thead><tr><th>Product</th><th>Brand</th><th>Category</th><th>Price</th><th>Stock</th><th>Action</th></tr></thead>
          <tbody id="mfInvRows"></tbody>
        </table>
      </div>`;
    const draw=()=>{
      const q=($("mfInvSearch")?.value||"").toLowerCase();
      const brand=$("mfInvBrand")?.value||"";
      const rows=D.inventory.filter(p=>
        (!q||`${p.name} ${p.brand||""} ${p.category||""}`.toLowerCase().includes(q)) &&
        (!brand||p.brand===brand)
      );
      $("mfInvRows").innerHTML=rows.map(p=>{
        const pos=p.imagePos||{x:50,y:50};
        const photo=p.image
          ? `<img class="mf-photo" src="${p.image}" style="object-position:${pos.x}% ${pos.y}%" alt="${safe(p.name)}">`
          : `<div class="mf-photo" style="display:grid;place-items:center">🧴</div>`;
        return `<tr>
          <td><div class="mf-product">${photo}<div><strong>${safe(p.name)}</strong><div style="font-size:11px;color:#8b6f5e">${safe(p.unit||"pcs")}</div></div></div></td>
          <td>${safe(p.brand||"—")}</td>
          <td>${safe(p.category||"—")}</td>
          <td>${money(p.price)}</td>
          <td><strong style="color:${Number(p.stock)<=Number(p.minStock||0)?"#c62828":"#287a45"}">${Number(p.stock)||0}</strong> ${safe(p.unit||"pcs")}</td>
          <td>
            <button class="btn btn-sm btn-gray" onclick="updateStock(${Number(p.id)},1)">+ Stock</button>
            ${p.usageType!=="salon"?`<button class="btn btn-sm btn-green" onclick="openSellModal(${Number(p.id)})">Sell</button>`:""}
            <button class="btn btn-sm btn-blue" onclick="viewProductSales(${Number(p.id)})">History</button>
            <button class="btn btn-sm btn-gray" onclick="deleteInventory(${Number(p.id)})">Delete</button>
          </td>
        </tr>`;
      }).join("")||'<tr><td colspan="6" style="text-align:center;padding:25px">No products found</td></tr>';
    };
    $("mfInvSearch").oninput=draw;
    $("mfInvBrand").onchange=draw;
    draw();
  }

  function hookInventoryRender() {
    if(typeof window.renderInventory!=="function" || window.renderInventory.__mfFinal)return;
    const original=window.renderInventory;
    const wrapped=function() {
      const result=original.apply(this,arguments);
      renderInventoryTable();
      return result;
    };
    wrapped.__mfFinal=true;
    window.renderInventory=wrapped;
  }

  /* ---------------- GALLA + DIGITAL BILL ---------------- */

  function renderGalla() {
    const host=$("tab-appointments");
    if(!host)return;
    let box=$("milkaFinalGalla");
    if(!box) {
      box=document.createElement("div");
      box.id="milkaFinalGalla";
      host.querySelector(".section-title")?.after(box);
    }
    const date=$("apptDateFilter")?.value||"";
    const bookings=D.bookings.filter(b=>b.status==="completed"&&(!date||b.date===date));
    const sales=(D.productSales||[]).filter(s=>s.source!=="appointment"&&(!date||s.date===date));
    const total=bookings.reduce((n,b)=>n+Number(b.amount||0),0)+sales.reduce((n,s)=>n+Number(s.amount||0),0);
    const cash=bookings.filter(b=>(b.payment||"Cash").toLowerCase()==="cash").reduce((n,b)=>n+Number(b.amountPaid??b.amount??0),0)+sales.filter(s=>(s.payment||"Cash").toLowerCase()==="cash").reduce((n,s)=>n+Number(s.amount||0),0);
    const digital=bookings.filter(b=>["upi","card"].includes((b.payment||"").toLowerCase())).reduce((n,b)=>n+Number(b.amountPaid??b.amount??0),0)+sales.filter(s=>["upi","card"].includes((s.payment||"").toLowerCase())).reduce((n,s)=>n+Number(s.amount||0),0);
    const due=bookings.reduce((n,b)=>n+Number(b.balanceDue||0),0);
    box.innerHTML=[["TOTAL SALE",total],["CASH",cash],["UPI / CARD",digital],["BALANCE DUE",due]]
      .map(([label,value])=>`<div class="mf-card"><small>${label}</small><strong>${money(value)}</strong></div>`).join("");
  }

  function billWhatsApp(id) {
    const b=D.bookings.find(x=>Number(x.id)===Number(id));
    if(!b)return;
    const phone=String(b.clientPhone||"").replace(/\D/g,"");
    if(!phone)return alert("Client phone number is missing.");
    const lines=[
      "*Milka Hair & Beauty Makeover*",
      "*DIGITAL BILL*",
      "Client: "+(b.clientName||"Customer"),
      "Date: "+(b.date||""),
      "Services: "+(b.service||"-")
    ];
    (b.retailItems||[]).forEach(x=>lines.push(`${x.productName} × ${x.qty}: ${money(x.price*x.qty)}`));
    lines.push("Discount: "+money(b.discount||0));
    lines.push("Total: "+money(b.amount));
    lines.push("Paid: "+money(b.amountPaid??b.amount));
    lines.push("Balance Due: "+money(b.balanceDue||0));
    lines.push("Payment: "+(b.payment||"Cash"));
    lines.push("Thank you for visiting! ❤️");
    const number=phone.length===10?"91"+phone:phone;
    window.open("https://wa.me/"+number+"?text="+encodeURIComponent(lines.join("\n")),"_blank");
  }

  function addBillButtons() {
    const list=$("apptList");
    if(!list)return;
    list.querySelectorAll(".card").forEach(card=>{
      if(card.querySelector(".mf-wa-bill"))return;
      const edit=card.querySelector('[onclick*="editBooking("]');
      if(!edit)return;
      const match=(edit.getAttribute("onclick")||"").match(/editBooking\((\d+)\)/);
      if(!match)return;
      const b=D.bookings.find(x=>Number(x.id)===Number(match[1]));
      if(!b)return;
      if(b.retailItems?.length) {
        const info=document.createElement("div");
        info.style.cssText="font-size:12px;color:#765943;margin-top:6px";
        info.textContent="🛍️ Products: "+b.retailItems.map(x=>`${x.productName} × ${x.qty}`).join(", ");
        card.querySelector(".card")?.appendChild(info) || card.appendChild(info);
      }
      if(b.status!=="completed")return;
      const btn=document.createElement("button");
      btn.className="btn btn-sm btn-green mf-wa-bill";
      btn.textContent="💬 WhatsApp Bill";
      btn.style.margin="6px 0 0 5px";
      btn.onclick=()=>billWhatsApp(b.id);
      edit.after(btn);
    });
  }

  function hookAppointmentRender() {
    if(typeof window.renderAppointments!=="function" || window.renderAppointments.__mfFinal)return;
    const original=window.renderAppointments;
    const wrapped=function() {
      const result=original.apply(this,arguments);
      renderGalla();
      addBillButtons();
      return result;
    };
    wrapped.__mfFinal=true;
    window.renderAppointments=wrapped;
  }

  function init() {
    if(window.__milkaFinalAddonLoaded)return;
    window.__milkaFinalAddonLoaded=true;
    addStyles();
    buildAppointmentProducts();
    buildClientSelect();
    buildBrandField();
    hookSaveBooking();
    hookCompleteBooking();
    hookDeleteBooking();
    hookSellModal();
    hookSaveInventory();
    hookInventoryRender();
    hookAppointmentRender();

    if(typeof window.renderAppointments==="function")window.renderAppointments();
    if(typeof window.renderInventory==="function")window.renderInventory();

    const observer=new MutationObserver(()=>{
      buildAppointmentProducts();
      buildClientSelect();
      buildBrandField();
      fillAppointmentProducts();
    });
    observer.observe(document.body,{childList:true,subtree:true});

    document.addEventListener("click",e=>{
      if(e.target.closest('[onclick*="bookingModal"]')) {
        appointmentItems=[];
        setTimeout(()=>{
          fillAppointmentProducts();
          renderAppointmentItems();
        },100);
      }
      if(e.target.closest('[onclick*="inventoryModal"]'))setTimeout(buildBrandField,100);
    });

    console.log("Milka Salon Final Add-on loaded");
  }

  wait();
})();
