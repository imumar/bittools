/* BitTools.cc — Regional Stripe, PayPal & Freelance Rate Calculators */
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

  // Stripe Forward & Reverse Gross-Up (Regional Rates + Invoicing + ACH Cap)
  function initStripe() {
    if (!$("st-bd")) return;
    let mode = "forward";
    const ids = ["st-amt", "st-method", "st-intl", "st-fx", "st-inv"];
    BT.restoreParams(ids);
    BT.mountShareButton("st-share", ids);

    function calc() {
      const amount = num("st-amt", 250);
      const method = $("st-method").value;
      const intl = $("st-intl").checked;
      const fx = $("st-fx").checked;
      const inv = $("st-inv")?.checked || false;
      const reg = BT.getRegion();

      const s = BT.FEES.stripe(amount, mode, method, intl, fx, inv, reg.code);
      const pp = BT.FEES.paypal(s.charge, "forward", "checkout", intl, fx, reg.code);

      const badge = $("st-region-badge");
      if (badge) badge.textContent = `${reg.region} Stripe standard: ${s.cfg.domPct}%${s.cfg.fixed ? ` + ${BT.moneySimple(s.cfg.fixed)}` : ""} · intl +${s.cfg.intlAddPct}% · FX +${s.cfg.fxAddPct}%`;

      $("st-hero").innerHTML = `
        <div>
          <div class="lbl">${mode === "forward" ? "You Receive (Net)" : "Charge Client This Amount"}</div>
          <div class="big">${BT.money(mode === "forward" ? s.net : s.charge)}</div>
        </div>
        <div class="meta">
          <div>Stripe fee: <strong>${BT.money(s.fee)}</strong></div>
          <div>Rate: ${s.pct.toFixed(2)}%${s.fixed ? ` + ${BT.moneySimple(s.fixed)}` : ""}${s.cap < Infinity ? ` (cap ${BT.moneySimple(s.cap)})` : ""}</div>
        </div>
      `;

      $("st-bd").innerHTML = [
        row("Client Charged", BT.money(s.charge), "pos"),
        row("Stripe Processing Fee", "-" + BT.money(s.fee), "neg"),
        row("Net Payout to Bank", BT.money(s.net), "pos", true),
        row(`Compare: PayPal Checkout (${pp.pct.toFixed(2)}% + ${BT.moneySimple(pp.fixed)})`, "-" + BT.money(pp.fee), pp.fee > s.fee ? "neg" : ""),
        row("Savings vs PayPal on This Invoice", BT.money(pp.fee - s.fee), pp.fee >= s.fee ? "pos" : "neg", true),
      ].join("");

      const tip = $("st-tip");
      if (tip) {
        if (method !== "ach" && s.charge >= 625 && reg.code === "USD") {
          const achFee = Math.min(s.cfg.achCap, s.charge * (s.cfg.achPct / 100));
          tip.style.display = "block";
          tip.innerHTML = `<strong>Save ${BT.money(s.fee - achFee)} on this invoice:</strong> Switching a US client to Stripe ACH caps your fee at just <strong>${BT.money(achFee)}</strong>.`;
        } else if (fx) {
          tip.style.display = "block";
          tip.innerHTML = `<strong>International FX tip:</strong> Card FX + cross-border adds ~${((s.cfg.intlAddPct + s.cfg.fxAddPct)).toFixed(2)}%. On large cross-border invoices, a local bank rail (e.g., Wise/ACH/SEPA) typically saves 2%–3.5%.`;
        } else {
          tip.style.display = "none";
        }
      }
    }

    document.querySelectorAll("[data-st-mode]").forEach((btn) => {
      btn.addEventListener("click", () => {
        mode = btn.getAttribute("data-st-mode");
        document.querySelectorAll("[data-st-mode]").forEach((b) => b.classList.toggle("active", b === btn));
        $("st-amt-lbl").textContent = mode === "forward" ? "Invoice / Charge Amount" : "Desired Net Amount You Want to Keep";
        calc();
      });
    });
    ids.forEach((id) => {
      $(id)?.addEventListener("input", calc);
      $(id)?.addEventListener("change", calc);
    });
    window.addEventListener("bt:currency", calc);
    calc();
  }

  // PayPal Forward & Reverse Calculator (Regional + Hidden 3.5% FX Spread Toggle)
  function initPayPal() {
    if (!$("pp-bd")) return;
    let mode = "forward";
    const ids = ["pp-amt", "pp-type", "pp-intl", "pp-fx"];
    BT.restoreParams(ids);
    BT.mountShareButton("pp-share", ids);

    function calc() {
      const amount = num("pp-amt", 250);
      const t = $("pp-type").value;
      const intl = $("pp-intl").checked;
      const fx = $("pp-fx")?.checked || false;
      const reg = BT.getRegion();

      const p = BT.FEES.paypal(amount, mode, t, intl, fx, reg.code);
      const s = BT.FEES.stripe(p.charge, "forward", "card", intl, fx, false, reg.code);

      const badge = $("pp-region-badge");
      if (badge) badge.textContent = `${reg.region} PayPal standard: ${p.cfg.checkoutPct}% + ${BT.moneySimple(p.cfg.checkoutFixed)} · intl +${p.cfg.intlAddPct}% · FX spread +${p.cfg.fxSpreadPct}%`;

      $("pp-hero").innerHTML = `
        <div>
          <div class="lbl">${mode === "forward" ? "You Receive (Net)" : "Request This Amount"}</div>
          <div class="big">${BT.money(mode === "forward" ? p.net : p.charge)}</div>
        </div>
        <div class="meta">
          <div>PayPal fee: <strong>${BT.money(p.fee)}</strong></div>
          <div>Effective rate: ${p.pct.toFixed(2)}% + ${BT.moneySimple(p.fixed)}</div>
        </div>
      `;
      $("pp-bd").innerHTML = [
        row("Sender Pays", BT.money(p.charge), "pos"),
        row(`PayPal Fee${fx ? " (incl. 3.5% FX spread)" : ""}`, "-" + BT.money(p.fee), "neg"),
        row("You Keep", BT.money(p.net), "pos", true),
        row(`Compare: Stripe (${s.pct.toFixed(2)}%${s.fixed ? ` + ${BT.moneySimple(s.fixed)}` : ""})`, "-" + BT.money(s.fee), ""),
        row("Extra Cost vs Stripe", BT.money(p.fee - s.fee), p.fee > s.fee ? "neg" : "pos", true),
      ].join("");

      const tip = $("pp-tip");
      if (tip) {
        if (intl && !fx) {
          tip.style.display = "block";
          tip.innerHTML = `<strong>Don't miss currency conversion:</strong> If your client pays in another currency, toggle the <strong>+3.5% FX spread</strong> box above — PayPal typically charges 3%–4% on top of the cross-border fee.`;
        } else if (fx) {
          tip.style.display = "block";
          tip.innerHTML = `<strong>FX Cost Warning:</strong> Currency conversion alone is costing you ~<strong>${BT.money(p.charge * (p.cfg.fxSpreadPct / 100))}</strong> on this payment.`;
        } else {
          tip.style.display = "none";
        }
      }
    }

    document.querySelectorAll("[data-pp-mode]").forEach((btn) => {
      btn.addEventListener("click", () => {
        mode = btn.getAttribute("data-pp-mode");
        document.querySelectorAll("[data-pp-mode]").forEach((b) => b.classList.toggle("active", b === btn));
        $("pp-amt-lbl").textContent = mode === "forward" ? "Payment Amount" : "Exact Amount You Want to Keep";
        calc();
      });
    });
    ids.forEach((id) => {
      $(id)?.addEventListener("input", calc);
      $(id)?.addEventListener("change", calc);
    });
    window.addEventListener("bt:currency", calc);
    calc();
  }

  // Freelance Rate Calculator
  function initRate() {
    if (!$("fr-bd")) return;
    const ids = ["fr-income", "fr-exp", "fr-tax", "fr-fee", "fr-vac", "fr-hrs"];
    BT.restoreParams(ids);
    BT.mountShareButton("fr-share", ids);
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
    ids.forEach((id) => $(id)?.addEventListener("input", calc));
    window.addEventListener("bt:currency", calc);
    calc();
  }

  document.addEventListener("DOMContentLoaded", () => {
    initStripe();
    initPayPal();
    initRate();
  });
})();
