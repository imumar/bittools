/* BitTools.cc — Unified 2026 Marketplace Fee & Profit Engines */
(function () {
  "use strict";
  const BT = window.BT;
  const $ = (id) => document.getElementById(id);
  const num = (id, def = 0) => {
    const el = $(id);
    if (!el) return def;
    const v = parseFloat(el.value);
    return Number.isFinite(v) ? v : def;
  };

  function row(label, val, cls = "", isTotal = false) {
    return `<div class="bd-row ${isTotal ? "total" : ""}"><span>${BT.esc(label)}</span><span class="val ${cls}">${val}</span></div>`;
  }

  function setHero(id, label, profit, marginPct, extraLine) {
    const el = $(id);
    if (!el) return;
    el.className = profit < 0 ? "result-hero loss" : "result-hero";
    el.innerHTML = `
      <div>
        <div class="lbl">${BT.esc(label)}</div>
        <div class="big">${BT.money(profit)}</div>
      </div>
      <div class="meta">
        <div><strong>${BT.pct(marginPct)}</strong> net margin</div>
        <div>${extraLine}</div>
      </div>
    `;
  }

  // 1. Home Cross-Platform Profit Comparator
  function initHomeComparator() {
    if (!$("cmp-bars")) return;
    function calc() {
      const price = num("hc-price", 45);
      const shipChg = num("hc-ship-chg", 6);
      const shipCost = num("hc-ship-cost", 5.5);
      const cogs = num("hc-cogs", 14);
      const taxPct = num("hc-tax", 7);
      const rev = price + shipChg;
      const tax = rev * (taxPct / 100);

      const platforms = [
        { name: "Shopify Basic", fee: BT.FEES.shopify(price, shipChg, 2.9, 0.3), url: "/shopify-fee-calculator/", note: "2.9%+$0.30" },
        { name: "Etsy (no ads)", fee: BT.FEES.etsy(price, shipChg, tax, 0), url: "/etsy-fee-calculator/", note: "incl. listing" },
        { name: "TikTok (10% aff)", fee: BT.FEES.tiktok(price, shipChg, 6, 10), url: "/tiktok-shop-fee-calculator/", note: "6% + 10% aff" },
        { name: "eBay (13.6%)", fee: BT.FEES.ebay(price, shipChg, tax, 13.6, 0), url: "/ebay-fee-calculator/", note: "incl. tax FVF" },
        { name: "Amazon (15%)", fee: BT.FEES.amazon(price, shipChg, 15, 4.5), url: "/amazon-fba-calculator/", note: "15% + $4.50 FBA" },
        { name: "Etsy + 15% Ad", fee: BT.FEES.etsy(price, shipChg, tax, 15), url: "/etsy-fee-calculator/", note: "Offsite Ads" },
      ].map((p) => ({ ...p, profit: rev - cogs - shipCost - p.fee }));

      platforms.sort((a, b) => b.profit - a.profit);
      const maxAbs = Math.max(1, ...platforms.map((p) => Math.max(0, p.profit)));
      const best = platforms[0];
      const worst = platforms[platforms.length - 1];

      $("cmp-bars").innerHTML = platforms.map((p, i) => {
        const w = p.profit <= 0 ? 4 : Math.max(6, (p.profit / maxAbs) * 100);
        const cls = p.profit < 0 ? "neg" : i === 0 ? "best" : i === platforms.length - 1 ? "low" : "";
        return `<div class="cmp-row">
          <a href="${p.url}" style="font-weight:700;color:var(--text);">${BT.esc(p.name)}</a>
          <div class="cmp-track"><div class="cmp-fill ${cls}" style="width:${w.toFixed(1)}%"></div></div>
          <div class="cmp-val" style="color:${p.profit < 0 ? "var(--rose)" : i === 0 ? "var(--accent-strong)" : "var(--text)"}">${BT.money(p.profit)}</div>
        </div>`;
      }).join("");

      const diff = best.profit - worst.profit;
      $("cmp-summary").textContent = `${best.name} keeps ${BT.money(diff)} more per order than ${worst.name} (${BT.money(diff * 100)} more per 100 orders).`;
    }
    ["hc-price", "hc-ship-chg", "hc-ship-cost", "hc-cogs", "hc-tax"].forEach((id) => $(id)?.addEventListener("input", calc));
    window.addEventListener("bt:currency", calc);
    calc();
  }

  // 2. Etsy Fee Calculator
  function initEtsy() {
    if (!$("etsy-bd")) return;
    function calc() {
      const price = num("e-price", 40);
      const shipChg = num("e-ship-chg", 5);
      const giftWrap = num("e-gift", 0);
      const cogs = num("e-cogs", 12);
      const shipCost = num("e-ship-cost", 4.75);
      const taxPct = num("e-tax", 7);
      const offsitePct = parseFloat($("e-offsite").value) || 0;
      const renew = $("e-listing").checked ? 0.2 : 0;

      const gross = price + shipChg + giftWrap;
      const tax = gross * (taxPct / 100);
      const txFee = gross * 0.065;
      const procFee = (gross + tax) * 0.03 + 0.25;
      const offsiteFee = Math.min(100, gross * (offsitePct / 100));
      const totalFees = renew + txFee + procFee + offsiteFee;
      const profit = gross - cogs - shipCost - totalFees;
      const margin = gross > 0 ? (profit / gross) * 100 : 0;
      const feePct = gross > 0 ? (totalFees / gross) * 100 : 0;

      // Shopify comparison for same order
      const shopifyFee = BT.FEES.shopify(price, shipChg + giftWrap, 2.9, 0.3);
      const shopifyDiff = totalFees - shopifyFee;

      setHero("etsy-hero", "Your Net Profit Per Sale", profit, margin, `Fees take <strong>${BT.pct(feePct)}</strong> (${BT.money(totalFees)})`);
      $("etsy-bd").innerHTML = [
        row("Gross Revenue (Item + Shipping + Gift Wrap)", BT.money(gross), "pos"),
        row("Listing / Renewal Fee", "-" + BT.money(renew), "neg"),
        row("Transaction Fee (6.5% on order)", "-" + BT.money(txFee), "neg"),
        row(`Etsy Payments (3% + $0.25 incl. ${taxPct}% tax)`, "-" + BT.money(procFee), "neg"),
        offsitePct > 0 ? row(`Offsite Ads (${offsitePct}%, $100 cap)`, "-" + BT.money(offsiteFee), "neg") : "",
        row("Total Etsy Fees", "-" + BT.money(totalFees), "neg", true),
        row("Product Cost (COGS) + Shipping Label", "-" + BT.money(cogs + shipCost), "neg"),
        row("Net Profit", BT.money(profit), profit < 0 ? "neg" : "pos", true),
      ].join("");

      const costBase = cogs + shipCost + renew + 0.25;
      const rateDrag = 0.065 + 0.03 * (1 + taxPct / 100) + offsitePct / 100;
      const breakEven = rateDrag < 1 ? costBase / (1 - rateDrag) : 0;
      const target35 = rateDrag + 0.35 < 1 ? costBase / (1 - rateDrag - 0.35) : 0;

      $("etsy-kpis").innerHTML = `
        <div class="kpi"><div class="k">Break-Even Price</div><div class="v">${BT.money(breakEven)}</div></div>
        <div class="kpi"><div class="k">Price for 35% Margin</div><div class="v">${BT.money(target35)}</div></div>
        <div class="kpi"><div class="k">Fee Savings on Shopify</div><div class="v" style="color:var(--accent-strong)">${BT.money(shopifyDiff)}/sale</div></div>
        <div class="kpi"><div class="k">100 Sales Profit</div><div class="v">${BT.money(profit * 100)}</div></div>
      `;
    }
    ["e-price", "e-ship-chg", "e-gift", "e-cogs", "e-ship-cost", "e-tax", "e-offsite", "e-listing"].forEach((id) => {
      $(id)?.addEventListener("input", calc);
      $(id)?.addEventListener("change", calc);
    });
    window.addEventListener("bt:currency", calc);
    calc();
  }

  // 3. Shopify Fee Calculator
  function initShopify() {
    if (!$("shop-bd")) return;
    const PLANS = {
      basic: { name: "Basic", mo: 29, rate: 2.9, fixed: 0.3, tp: 2.0 },
      grow: { name: "Grow", mo: 79, rate: 2.7, fixed: 0.3, tp: 1.0 },
      adv: { name: "Advanced", mo: 299, rate: 2.5, fixed: 0.3, tp: 0.6 },
    };
    function calc() {
      const plan = PLANS[$("s-plan").value] || PLANS.basic;
      const price = num("s-price", 55);
      const shipChg = num("s-ship-chg", 7);
      const cogs = num("s-cogs", 18);
      const shipCost = num("s-ship-cost", 6);
      const orders = Math.max(1, num("s-orders", 60));
      const intl = $("s-intl").checked;
      const useTp = $("s-tp").checked;

      const gross = price + shipChg;
      const procFee = BT.FEES.shopify(price, shipChg, plan.rate, plan.fixed, intl, 0);
      const tpFee = useTp ? gross * (plan.tp / 100) : 0;
      const totalFee = procFee + tpFee;
      const unitProfit = gross - cogs - shipCost - totalFee;
      const moProfit = unitProfit * orders - plan.mo;
      const margin = gross > 0 ? (unitProfit / gross) * 100 : 0;

      const etsyFeePer = BT.FEES.etsy(price, shipChg, gross * 0.07, 0);
      const diffPer = etsyFeePer - totalFee;
      const breakEvenOrders = diffPer > 0 ? Math.ceil(plan.mo / diffPer) : Infinity;

      setHero("shop-hero", `Net Profit / Order (Before $${plan.mo}/mo plan)`, unitProfit, margin, `Monthly net after plan: <strong>${BT.money(moProfit)}</strong>`);
      $("shop-bd").innerHTML = [
        row("Gross Revenue Per Order", BT.money(gross), "pos"),
        row(`Shopify Payments (${plan.rate}%${intl ? " + 1% intl" : ""} + $${plan.fixed.toFixed(2)})`, "-" + BT.money(procFee), "neg"),
        useTp ? row(`3rd-Party Gateway Surcharge (${plan.tp}%)`, "-" + BT.money(tpFee), "neg") : "",
        row("COGS + Shipping Cost", "-" + BT.money(cogs + shipCost), "neg"),
        row("Unit Contribution Profit", BT.money(unitProfit), unitProfit < 0 ? "neg" : "pos", true),
        row(`Monthly Net (${orders} orders − ${BT.money(plan.mo)} plan)`, BT.money(moProfit), moProfit < 0 ? "neg" : "pos", true),
      ].join("");

      $("shop-kpis").innerHTML = `
        <div class="kpi"><div class="k">Saves vs Etsy / Order</div><div class="v" style="color:var(--accent-strong)">${BT.money(diffPer)}</div></div>
        <div class="kpi"><div class="k">Beats Etsy At</div><div class="v">${Number.isFinite(breakEvenOrders) ? breakEvenOrders + " orders/mo" : "N/A"}</div></div>
        <div class="kpi"><div class="k">Annual Fee Savings</div><div class="v">${BT.money((diffPer * orders - plan.mo) * 12)}</div></div>
        <div class="kpi"><div class="k">Effective Fee %</div><div class="v">${BT.pct(gross ? (totalFee / gross) * 100 : 0)}</div></div>
      `;
    }
    ["s-plan", "s-price", "s-ship-chg", "s-cogs", "s-ship-cost", "s-orders", "s-intl", "s-tp"].forEach((id) => {
      $(id)?.addEventListener("input", calc);
      $(id)?.addEventListener("change", calc);
    });
    window.addEventListener("bt:currency", calc);
    calc();
  }

  // 4. Amazon FBA Calculator
  function initAmazon() {
    if (!$("amz-bd")) return;
    function calc() {
      const price = num("a-price", 34.99);
      const refPct = parseFloat($("a-cat").value) || 15;
      const fba = num("a-fba", 4.75);
      const cogs = num("a-cogs", 8.5);
      const inbound = num("a-inbound", 1.25);
      const acos = num("a-acos", 12);
      const indiv = $("a-plan").value === "indiv" ? 0.99 : 0;

      const refFee = Math.max(0.3, price * (refPct / 100));
      const ppc = price * (acos / 100);
      const totalFees = refFee + fba + indiv + ppc;
      const totalCost = cogs + inbound;
      const profit = price - totalFees - totalCost;
      const margin = price > 0 ? (profit / price) * 100 : 0;
      const roi = totalCost > 0 ? (profit / totalCost) * 100 : 0;

      setHero("amz-hero", "Net Profit Per Unit", profit, margin, `ROI: <strong>${BT.pct(roi)}</strong> on landed cost`);
      $("amz-bd").innerHTML = [
        row("Sale Price", BT.money(price), "pos"),
        row(`Referral Fee (${refPct}%, min $0.30)`, "-" + BT.money(refFee), "neg"),
        row("FBA Fulfillment Fee", "-" + BT.money(fba), "neg"),
        indiv > 0 ? row("Individual Plan Per-Item Fee", "-" + BT.money(indiv), "neg") : "",
        row(`Estimated PPC Ad Spend (${acos}% ACOS)`, "-" + BT.money(ppc), "neg"),
        row("Product Cost + Inbound Freight", "-" + BT.money(totalCost), "neg"),
        row("Net Profit Per Unit", BT.money(profit), profit < 0 ? "neg" : "pos", true),
      ].join("");

      $("amz-kpis").innerHTML = `
        <div class="kpi"><div class="k">ROI on Cost</div><div class="v">${BT.pct(roi)}</div></div>
        <div class="kpi"><div class="k">Break-Even ACOS</div><div class="v">${BT.pct(price > 0 ? ((price - refFee - fba - indiv - totalCost) / price) * 100 : 0)}</div></div>
        <div class="kpi"><div class="k">Total Amazon Cut</div><div class="v">${BT.pct(price > 0 ? ((refFee + fba + indiv) / price) * 100 : 0)}</div></div>
        <div class="kpi"><div class="k">500 Units / Mo</div><div class="v">${BT.money(profit * 500)}</div></div>
      `;
    }
    ["a-price", "a-cat", "a-fba", "a-cogs", "a-inbound", "a-acos", "a-plan"].forEach((id) => {
      $(id)?.addEventListener("input", calc);
      $(id)?.addEventListener("change", calc);
    });
    window.addEventListener("bt:currency", calc);
    calc();
  }

  // 5. eBay Fee Calculator
  function initEbay() {
    if (!$("ebay-bd")) return;
    function calc() {
      const price = num("eb-price", 60);
      const shipChg = num("eb-ship-chg", 8);
      const cogs = num("eb-cogs", 20);
      const shipCost = num("eb-ship-cost", 7.2);
      const taxPct = num("eb-tax", 7);
      const fvfPct = parseFloat($("eb-cat").value) || 13.6;
      const adPct = num("eb-ad", 0);

      const gross = price + shipChg;
      const tax = gross * (taxPct / 100);
      const baseWithTax = gross + tax;
      const fixed = baseWithTax <= 10 ? 0.3 : 0.4;
      const fvf = Math.min(baseWithTax, 7500) * (fvfPct / 100) + Math.max(0, baseWithTax - 7500) * 0.0235;
      const adFee = baseWithTax * (adPct / 100);
      const totalFees = fvf + fixed + adFee;
      const profit = gross - cogs - shipCost - totalFees;
      const margin = gross > 0 ? (profit / gross) * 100 : 0;

      setHero("ebay-hero", "Your Net Profit Per Sale", profit, margin, `Effective eBay cut: <strong>${BT.pct(gross ? (totalFees / gross) * 100 : 0)}</strong>`);
      $("ebay-bd").innerHTML = [
        row("Buyer Payment (Item + Shipping)", BT.money(gross), "pos"),
        row(`Final Value Fee (${fvfPct}% incl. tax basis)`, "-" + BT.money(fvf), "neg"),
        row(`Per-Order Fixed Fee (${baseWithTax <= 10 ? "≤$10" : ">$10"})`, "-" + BT.money(fixed), "neg"),
        adPct > 0 ? row(`Promoted Listing Fee (${adPct}%)`, "-" + BT.money(adFee), "neg") : "",
        row("COGS + Shipping Label", "-" + BT.money(cogs + shipCost), "neg"),
        row("Net Profit", BT.money(profit), profit < 0 ? "neg" : "pos", true),
      ].join("");
    }
    ["eb-price", "eb-ship-chg", "eb-cogs", "eb-ship-cost", "eb-tax", "eb-cat", "eb-ad"].forEach((id) => {
      $(id)?.addEventListener("input", calc);
      $(id)?.addEventListener("change", calc);
    });
    window.addEventListener("bt:currency", calc);
    calc();
  }

  // 6. TikTok Shop Fee Calculator
  function initTikTok() {
    if (!$("tt-bd")) return;
    function calc() {
      const price = num("tt-price", 29.99);
      const shipChg = num("tt-ship-chg", 0);
      const cogs = num("tt-cogs", 7.5);
      const fbt = num("tt-fbt", 4.5);
      const refPct = parseFloat($("tt-cat").value) || 6;
      const affPct = num("tt-aff", 15);
      const refundPct = num("tt-ref", 4);

      const gross = price + shipChg;
      const refFee = gross * (refPct / 100);
      const affFee = gross * (affPct / 100);
      const refundBuf = gross * (refundPct / 100);
      const totalFees = refFee + affFee;
      const profit = gross - totalFees - cogs - fbt - refundBuf;
      const margin = gross > 0 ? (profit / gross) * 100 : 0;

      setHero("tt-hero", "Net Profit Per Order", profit, margin, `Creator + platform cut: <strong>${BT.pct(refPct + affPct)}</strong>`);
      $("tt-bd").innerHTML = [
        row("Gross Order Revenue", BT.money(gross), "pos"),
        row(`TikTok Referral Fee (${refPct}%)`, "-" + BT.money(refFee), "neg"),
        row(`Creator Affiliate Commission (${affPct}%)`, "-" + BT.money(affFee), "neg"),
        row(`Refund Reserve (${refundPct}%)`, "-" + BT.money(refundBuf), "neg"),
        row("COGS + Shipping / FBT", "-" + BT.money(cogs + fbt), "neg"),
        row("Net Profit Per Unit", BT.money(profit), profit < 0 ? "neg" : "pos", true),
      ].join("");

      $("tt-kpis").innerHTML = `
        <div class="kpi"><div class="k">100 Orders</div><div class="v">${BT.money(profit * 100)}</div></div>
        <div class="kpi"><div class="k">1,000 Orders</div><div class="v" style="color:var(--accent-strong)">${BT.money(profit * 1000)}</div></div>
        <div class="kpi"><div class="k">Break-Even Aff %</div><div class="v">${BT.pct(gross ? Math.max(0, ((gross - refFee - cogs - fbt - refundBuf) / gross) * 100) : 0)}</div></div>
        <div class="kpi"><div class="k">ROI on COGS</div><div class="v">${BT.pct(cogs ? (profit / cogs) * 100 : 0)}</div></div>
      `;
    }
    ["tt-price", "tt-ship-chg", "tt-cogs", "tt-fbt", "tt-cat", "tt-aff", "tt-ref"].forEach((id) => {
      $(id)?.addEventListener("input", calc);
      $(id)?.addEventListener("change", calc);
    });
    window.addEventListener("bt:currency", calc);
    calc();
  }

  // 7. Etsy vs Shopify Interactive Break-Even Page
  function initEtsyVsShopify() {
    if (!$("evs-result")) return;
    function calc() {
      const orders = Math.max(1, num("evs-orders", 120));
      const aov = Math.max(1, num("evs-aov", 48));
      const offsitePct = num("evs-offsite", 15);
      const planMo = parseFloat($("evs-plan").value) || 29;
      const planRate = planMo === 29 ? 2.9 : planMo === 79 ? 2.7 : 2.5;

      const grossMo = orders * aov;
      const etsyFeeNoAd = BT.FEES.etsy(aov, 0, aov * 0.07, 0);
      const etsyFeeWithAd = BT.FEES.etsy(aov, 0, aov * 0.07, offsitePct);
      const etsyMo = (orders * 0.8 * etsyFeeNoAd) + (orders * 0.2 * etsyFeeWithAd);
      const shopifyMo = orders * BT.FEES.shopify(aov, 0, planRate, 0.3) + planMo;
      const saveMo = etsyMo - shopifyMo;
      const saveYr = saveMo * 12;

      $("evs-result").innerHTML = [
        row("Monthly Gross Sales", BT.money(grossMo), "pos"),
        row("Etsy Monthly Fees (assuming 20% Offsite Ads)", "-" + BT.money(etsyMo), "neg"),
        row(`Shopify Monthly Fees (incl. $${planMo}/mo plan)`, "-" + BT.money(shopifyMo), "neg"),
        row(saveMo >= 0 ? "Monthly Savings Switching to Shopify" : "Etsy Cheaper By / Month", BT.money(Math.abs(saveMo)), saveMo >= 0 ? "pos" : "neg", true),
        row("Projected Annual Difference", BT.money(saveYr), saveYr >= 0 ? "pos" : "neg", true),
      ].join("");

      const h = $("evs-hero");
      h.className = saveYr >= 0 ? "result-hero" : "result-hero loss";
      h.innerHTML = `
        <div>
          <div class="lbl">${saveYr >= 0 ? "Estimated Annual Savings on Shopify" : "Etsy Is Currently Cheaper By"}</div>
          <div class="big">${BT.money(Math.abs(saveYr))}/yr</div>
        </div>
        <div class="meta">
          <div>At <strong>${orders} orders/mo</strong> × ${BT.money(aov)} AOV</div>
          <div>${BT.money(Math.abs(saveMo))}/month difference</div>
        </div>
      `;
    }
    ["evs-orders", "evs-aov", "evs-offsite", "evs-plan"].forEach((id) => {
      $(id)?.addEventListener("input", calc);
      $(id)?.addEventListener("change", calc);
    });
    window.addEventListener("bt:currency", calc);
    calc();
  }

  document.addEventListener("DOMContentLoaded", () => {
    initHomeComparator();
    initEtsy();
    initShopify();
    initAmazon();
    initEbay();
    initTikTok();
    initEtsyVsShopify();
  });
})();
