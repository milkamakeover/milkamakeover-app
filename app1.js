/* MILKA SALON - SAFE GALLA SUMMARY + WHATSAPP BILL */
(() => {
  "use strict";

  function startMilkaAddon() {
    if (typeof D === "undefined" || !D.bookings ||
        typeof window.renderAppointments !== "function") {
      setTimeout(startMilkaAddon, 500);
      return;
    }

    if (window.milkaSafeAddonLoaded) return;
    window.milkaSafeAddonLoaded = true;

    const money = n => "₹" + (Number(n) || 0).toLocaleString("en-IN");

    function makeBill(id) {
      const b = D.bookings.find(x => String(x.id) === String(id));
      if (!b) return;

      const phone = String(b.clientPhone || "").replace(/\D/g, "");
      if (!phone) {
        alert("Client ka phone number available nahi hai.");
        return;
      }

      const salon = D.settings?.salonName || "Milka Hair & Beauty Makeover";
      const paid = Number(b.amountPaid ?? b.amount ?? 0);
      const due = Number(b.balanceDue || 0);

      const message = [
        `*${salon}*`,
        "*DIGITAL BILL*",
        "----------------------",
        `Client: ${b.clientName || "Customer"}`,
        `Date: ${b.date || ""}`,
        `Service: ${b.service || "-"}`,
        `Total: ${money(b.amount)}`,
        `Paid: ${money(paid)}`,
        `Balance Due: ${money(due)}`,
        `Payment: ${b.payment || "Cash"}`,
        "----------------------",
        "Thank you for visiting! ❤️"
      ].join("\n");

      const number = phone.length === 10 ? "91" + phone : phone;
      window.open(
        "https://wa.me/" + number + "?text=" +
        encodeURIComponent(message),
        "_blank"
      );
    }

    window.milkaDigitalBill = makeBill;

    function renderGalla() {
      const host = document.getElementById("tab-appointments");
      if (!host) return;

      let box = document.getElementById("milkaGallaSummary");

      if (!box) {
        box = document.createElement("div");
        box.id = "milkaGallaSummary";

        box.style.cssText =
          "display:grid;grid-template-columns:repeat(4,minmax(0,1fr));" +
          "gap:10px;margin:12px 0 18px;";

        const title = host.querySelector(".section-title");
        if (title) title.after(box);
        else host.prepend(box);
      }

      const date = document.getElementById("apptDateFilter")?.value || "";

      const bookings = D.bookings.filter(b =>
        b.status === "completed" && (!date || b.date === date)
      );

      const productSales = (D.productSales || []).filter(s =>
        s.source !== "appointment" && (!date || s.date === date)
      );

      const total = bookings.reduce((n,b) =>
        n + Number(b.amount || 0), 0
      ) + productSales.reduce((n,s) =>
        n + Number(s.amount || 0), 0
      );

      const cash = bookings.filter(b =>
        (b.payment || "Cash").toLowerCase() === "cash"
      ).reduce((n,b) =>
        n + Number(b.amountPaid ?? b.amount ?? 0), 0
      ) + productSales.filter(s =>
        (s.payment || "Cash").toLowerCase() === "cash"
      ).reduce((n,s) =>
        n + Number(s.amount || 0), 0
      );

      const digital = bookings.filter(b =>
        ["upi", "card"].includes((b.payment || "").toLowerCase())
      ).reduce((n,b) =>
        n + Number(b.amountPaid ?? b.amount ?? 0), 0
      ) + productSales.filter(s =>
        ["upi", "card"].includes((s.payment || "").toLowerCase())
      ).reduce((n,s) =>
        n + Number(s.amount || 0), 0
      );

      const due = bookings.reduce((n,b) =>
        n + Number(b.balanceDue || 0), 0
      );

      const cards = [
        ["TOTAL SALE", total],
        ["CASH", cash],
        ["UPI / CARD", digital],
        ["BALANCE DUE", due]
      ];

      box.innerHTML = cards.map(([label,value]) => `
        <div style="
          background:white;
          border:1px solid #eadbd0;
          border-radius:12px;
          padding:13px;
          min-width:0;
        ">
          <div style="font-size:11px;color:#8b6f5e;font-weight:700">
            ${label}
          </div>
          <div style="font-size:20px;font-weight:800;color:#2d1a0e;margin-top:5px">
            ${money(value)}
          </div>
        </div>
      `).join("");

      document.querySelectorAll("#apptList button").forEach(btn => {
        if (btn.dataset.milkaBillAdded) return;

        const match = (btn.getAttribute("onclick") || "")
          .match(/generateReceipt\((\d+)\)/);

        if (!match) return;

        const booking = D.bookings.find(b =>
          String(b.id) === match[1]
        );

        if (!booking || booking.status !== "completed") return;

        btn.dataset.milkaBillAdded = "yes";

        const bill = document.createElement("button");
        bill.textContent = "💬 WhatsApp Digital Bill";
        bill.className = "btn btn-sm btn-green";
        bill.style.marginLeft = "5px";
        bill.onclick = () => makeBill(booking.id);

        btn.after(bill);
      });
    }

    const originalRender = window.renderAppointments;

    window.renderAppointments = function() {
      originalRender.apply(this, arguments);
      renderGalla();
    };

    setTimeout(() => {
      window.renderAppointments();
    }, 300);

    console.log("Milka Safe Addon Loaded");
  }

  startMilkaAddon();
})();
