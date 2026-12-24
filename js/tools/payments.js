/* BitTools.cc — Stripe, PayPal & Freelance Rate Calculators */
(function () {
  "use strict";
  const BT = window.BT;
  const $ = (id) => document.getElementById(id);
  const num = (id, def = 0) => {
    const v = parseFloat($(id)?.value);
    return Number.isFinite(v) ? v : def;
  };
  const row = (l, v, c = "", t = false) =>
    `<div class="bd-row ${t ? "total" : ""}"><span>${BT.esc(l)}</span><span class="val ${c}">${v}</span></div>`;

  // Stripe Forward & Reverse Gross-Up
  function initStripe() {
    if (!$("st-bd")) return;
    let mode = "forward";
    function calc() {
      const amount = num("st-amt", 250);
      const method = $("st-method").value;
      const intl = $("st-intl").checked;
      const fx = $("st-fx").checked;

      let pct = 2.9, fixed = 0.3, cap = Infinity;
      if (method === "terminal") { pct = 2.7; fixed = 0.05; }
      else if (method === "ach") { pct = 0.8; fixed = 0; cap = 5; }
      else {
        if (intl) pct += 1.5;
        if (fx) pct += 1.0;
      }

      let charge, fee, net;
      if (mode === "forward") {
        charge = amount;
        fee = Math.min(cap, charge * (pct / 100) + fixed);
        net = charge - fee;
      } else {
        net = amount;
        if (method === "ach") {
          const rawCharge = net / (1 - pct / 100);
          charge = rawCharge * (pct / 100) > cap ? net + cap : rawCharge;
          fee = charge - net;
        } else {
          charge = (net + fixed) / (1 - pct / 100);
          fee = charge - net;
        }
      }

      const ppFee = charge * 0.0349 + 0.49;
      $("st-hero").innerHTML = `
        <div>
          <div class="lbl">${mode === "forward" ? "You Receive (Net)" : "Charge Client This Amount"}</div>
          <div class="big">${BT.money(mode === "forward" ? net : charge)}</div>
        </div>
        <div class="meta">
          <div>Stripe fee: <strong>${BT.money(fee)}</strong></div>
          <div>Rate: ${pct.toFixed(2)}%${fixed ? ` + $${fixed.toFixed(2)}` : ""}${cap < Infinity ? " (cap $5)" : ""}</div>
        </div>
      `;

      $("st-bd").innerHTML = [
        row("Client Charged", BT.money(charge), "pos"),
        row("Stripe Processing Fee", "-" + BT.money(fee), "neg"),
        row("Net Payout to Bank", BT.money(net), "pos", true),
        row("Compare: PayPal Checkout (3.49%+$0.49)", "-" + BT.money(ppFee), ppFee > fee ? "neg" : ""),
        row("Savings vs PayPal on This Invoice", BT.money(ppFee - fee), ppFee >= fee ? "pos" : "neg", true),
      ].join("");
    }
    document.querySelectorAll("[data-st-mode]").forEach((btn) => {
      btn.addEventListener("click", () => {
        mode = btn.getAttribute("data-st-mode");
        document.querySelectorAll("[data-st-mode]").forEach((b) => b.classList.toggle("active", b === btn));
        $("st-amt-lbl").textContent = mode === "forward" ? "Invoice / Charge Amount" : "Desired Net Amount You Want to Keep";
        calc();
      });
    });
    ["st-amt", "st-method", "st-intl", "st-fx"].forEach((id) => {
      $(id)?.addEventListener("input", calc);
      $(id)?.addEventListener("change", calc);
    });
    window.addEventListener("bt:currency", calc);
    calc();
  }

  // PayPal Forward & Reverse Calculator
  function initPayPal() {
    if (!$("pp-bd")) return;
    let mode = "forward";
    function calc() {
      const amount = num("pp-amt", 250);
      const t = $("pp-type").value;
      const intl = $("pp-intl").checked;
      let pct = 3.49, fixed = 0.49;
      if (t === "card") { pct = 2.99; fixed = 0.49; }
      else if (t === "qr") { pct = 2.29; fixed = 0.09; }
      else if (t === "paylater") { pct = 4.99; fixed = 0.49; }
      if (intl) pct += 1.5;

      let charge, fee, net;
      if (mode === "forward") {
        charge = amount;
        fee = charge * (pct / 100) + fixed;
        net = charge - fee;
      } else {
        net = amount;
        charge = (net + fixed) / (1 - pct / 100);
        fee = charge - net;
      }

      const stripeFee = charge * 0.029 + 0.3;
      $("pp-hero").innerHTML = `
        <div>
          <div class="lbl">${mode === "forward" ? "You Receive (Net)" : "Request This Amount"}</div>
          <div class="big">${BT.money(mode === "forward" ? net : charge)}</div>
        </div>
        <div class="meta">
          <div>PayPal fee: <strong>${BT.money(fee)}</strong></div>
          <div>Rate: ${pct.toFixed(2)}% + $${fixed.toFixed(2)}</div>
        </div>
      `;
      $("pp-bd").innerHTML = [
        row("Sender Pays", BT.money(charge), "pos"),
        row("PayPal Fee", "-" + BT.money(fee), "neg"),
        row("You Keep", BT.money(net), "pos", true),
        row("Compare: Stripe Domestic (2.9%+$0.30)", "-" + BT.money(stripeFee), ""),
        row("Extra Cost vs Stripe", BT.money(fee - stripeFee), fee > stripeFee ? "neg" : "pos", true),
      ].join("");
    }
    document.querySelectorAll("[data-pp-mode]").forEach((btn) => {
      btn.addEventListener("click", () => {
        mode = btn.getAttribute("data-pp-mode");
        document.querySelectorAll("[data-pp-mode]").forEach((b) => b.classList.toggle("active", b === btn));
        $("pp-amt-lbl").textContent = mode === "forward" ? "Payment Amount" : "Exact Amount You Want to Keep";
        calc();
      });
    });
    ["pp-amt", "pp-type", "pp-intl"].forEach((id) => {
      $(id)?.addEventListener("input", calc);
      $(id)?.addEventListener("change", calc);
    });
    window.addEventListener("bt:currency", calc);
    calc();
  }

  // Freelance Rate Calculator
  function initRate() {
    if (!$("fr-bd")) return;
    function calc() {
      const targetNet = num("fr-income", 90000);
      const expenses = num("fr-exp", 6000);
      const taxPct = num("fr-tax", 28);
      const feePct = num("fr-fee", 3.0);
      const weeksOff = num("fr-vac", 4);
      const billHrs = Math.max(1, num("fr-hrs", 25));

      const preTaxNeeded = (targetNet + expenses) / Math.max(0.1, 1 - taxPct / 100);
      const grossNeeded = preTaxNeeded / Math.max(0.1, 1 - feePct / 100);
      const billableWeeks = Math.max(1, 52 - weeksOff);
      const totalBillableHrs = billableWeeks * billHrs;
      const hourly = grossNeeded / totalBillableHrs;
      const dayRate = hourly * 7;
      const moRetainer = grossNeeded / 12;

      $("fr-hero").innerHTML = `
        <div>
          <div class="lbl">Minimum Hourly Rate</div>
          <div class="big">${BT.money(hourly)}/hr</div>
        </div>
        <div class="meta">
          <div>Day rate (7h): <strong>${BT.money(dayRate)}</strong></div>
          <div>Monthly target: <strong>${BT.money(moRetainer)}</strong></div>
        </div>
      `;
      $("fr-bd").innerHTML = [
        row("Target Take-Home Income / Year", BT.money(targetNet), "pos"),
        row("Business Expenses / Software", BT.money(expenses), ""),
        row(`Estimated Taxes (${taxPct}%)`, BT.money(preTaxNeeded - targetNet - expenses), "neg"),
        row(`Payment Processing Fees (${feePct}%)`, BT.money(grossNeeded - preTaxNeeded), "neg"),
        row("Gross Annual Revenue Required", BT.money(grossNeeded), "pos", true),
        row(`Billable Hours / Year (${billableWeeks} wks × ${billHrs}h)`, `${totalBillableHrs.toLocaleString()} hrs`, ""),
      ].join("");
    }
    ["fr-income", "fr-exp", "fr-tax", "fr-fee", "fr-vac", "fr-hrs"].forEach((id) => $(id)?.addEventListener("input", calc));
    window.addEventListener("bt:currency", calc);
    calc();
  }

  document.addEventListener("DOMContentLoaded", () => {
    initStripe();
    initPayPal();
    initRate();
  });
})();
