/* BitTools.cc — Unified 2027 Marketplace Fee & Profit Engines (Single Source of Truth) */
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

  function setRegionBadge(id, text) {
    const el = $(id);
    if (el) el.textContent = text;
  }

  function bindAll(ids, fn) {
    BT.restoreParams(ids);
    ids.forEach((id) => {
      const el = $(id);
      el?.addEventListener("input", fn);
      el?.addEventListener("change", fn);
    });
    window.addEventListener("bt:currency", fn);
    fn();
  }

  // 1. Home Cross-Platform Profit Comparator
  function initHomeComparator() {
    if (!$("cmp-bars")) return;
    const ids = ["hc-price", "hc-ship-chg", "hc-ship-cost", "hc-cogs", "hc-tax"];
    BT.mountShareButton("hc-share", ids);
    function calc() {
      const price = num("hc-price", 45);
      const shipChg = num("hc-ship-chg", 6);
      const shipCost = num("hc-ship-cost", 5.5);
      const cogs = num("hc-cogs", 14);
      const taxPct = num("hc-tax", 7);
      const rev = price + shipChg;
      const tax = rev * (taxPct / 100);
      const reg = BT.getRegion();

      const platforms = [
        { name: "Shopify Basic", fee: BT.FEES.shopify(price, shipChg, 2.9, 0.3).total, url: "/shopify-fee-calculator/" },
        { name: `Etsy (${reg.region})`, fee: BT.FEES.etsy(price, shipChg, tax, 0, true).total, url: "/etsy-fee-calculator/" },
        { name: "TikTok (10% aff)", fee: BT.FEES.tiktok(price, shipChg, 6, 10).totalFees, url: "/tiktok-shop-fee-calculator/" },
        { name: "eBay (13.6%)", fee: BT.FEES.ebay(price, shipChg, tax, 13.6, 0).total, url: "/ebay-fee-calculator/" },
        { name: "Amazon (+3.5% fuel)", fee: BT.FEES.amazon(price, 0, 15, 4.75, 3.5, 0, 0, 0.19).total, url: "/amazon-fba-calculator/" },
        { name: "Etsy + 15% Ad", fee: BT.FEES.etsy(price, shipChg, tax, 15, true).total, url: "/etsy-fee-calculator/" },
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
      $("cmp-summary").textContent = `${best.name} keeps ${BT.money(diff)} more per order than ${worst.name} (${BT.money(diff * 100)} more per 100 orders) before marketing spend.`;
    }
    bindAll(ids, calc);
  }

  // 2. Etsy Fee Calculator (Regional + Exact Cap-Aware Listing Price Solver)
  function initEtsy() {
    if (!$("etsy-bd")) return;
    const ids = ["e-price", "e-ship-chg", "e-gift", "e-cogs", "e-ship-cost", "e-tax", "e-offsite", "e-listing"];
    BT.mountShareButton("etsy-share", ids);
    function calc() {
      const price = num("e-price", 40);
      const shipChg = num("e-ship-chg", 5);
      const giftWrap = num("e-gift", 0);
      const cogs = num("e-cogs", 12);
      const shipCost = num("e-ship-cost", 4.75);
      const taxPct = num("e-tax", 7);
      const offsitePct = parseFloat($("e-offsite").value) || 0;
      const renew = $("e-listing").checked;

      const reg = BT.getRegion();
      const gross = price + shipChg + giftWrap;
      const tax = gross * (taxPct / 100);
      const f = BT.FEES.etsy(price, shipChg, tax, offsitePct, renew, reg.code, giftWrap);
      const profit = gross - cogs - shipCost - f.total;
      const margin = gross > 0 ? (profit / gross) * 100 : 0;
      const feePct = gross > 0 ? (f.total / gross) * 100 : 0;

      const shopifyFee = BT.FEES.shopify(price, shipChg + giftWrap, 2.9, 0.3).total;
      const shopifyDiff = f.total - shopifyFee;

      setRegionBadge("etsy-region-badge", `${reg.region} Etsy Payments: ${f.cfg.procPct}% + ${BT.moneySimple(f.cfg.procFixed)}${f.cfg.regPct ? ` · +${f.cfg.regPct}% regulatory fee` : ""}`);
      setHero("etsy-hero", "Your Net Profit Per Sale", profit, margin, `Fees take <strong>${BT.pct(feePct)}</strong> (${BT.money(f.total)})`);
      $("etsy-bd").innerHTML = [
        row("Gross Revenue (Item + Shipping + Gift Wrap)", BT.money(gross), "pos"),
        row(`Listing / Renewal Fee (${BT.moneySimple(f.cfg.listing)})`, "-" + BT.money(f.listing), "neg"),
        row(`Transaction Fee (${f.cfg.txPct}% on order)`, "-" + BT.money(f.tx), "neg"),
        f.cfg.regPct > 0 ? row(`Regulatory Operating Fee (${reg.region} ${f.cfg.regPct}%)`, "-" + BT.money(f.reg), "neg") : "",
        row(`Etsy Payments (${f.cfg.procPct}% + ${BT.moneySimple(f.cfg.procFixed)} incl. ${taxPct}% tax)`, "-" + BT.money(f.proc), "neg"),
        offsitePct > 0 ? row(`Offsite Ads (${offsitePct}%, cap ${BT.moneySimple(f.cfg.offsiteCap)})`, "-" + BT.money(f.offsite), "neg") : "",
        row("Total Etsy Fees", "-" + BT.money(f.total), "neg", true),
        row("Product Cost (COGS) + Shipping Label", "-" + BT.money(cogs + shipCost), "neg"),
        row("Net Profit", BT.money(profit), profit < 0 ? "neg" : "pos", true),
      ].join("");

      const breakEvenItem = BT.FEES.etsySolveListingPrice(0, cogs, shipCost, shipChg, giftWrap, taxPct, offsitePct, renew, reg.code);
      const target35Item = BT.FEES.etsySolveListingPrice(35, cogs, shipCost, shipChg, giftWrap, taxPct, offsitePct, renew, reg.code);

      $("etsy-kpis").innerHTML = `
        <div class="kpi"><div class="k">Break-Even Item Price</div><div class="v">${Number.isFinite(breakEvenItem) ? BT.money(breakEvenItem) : "N/A"}</div></div>
        <div class="kpi"><div class="k">Item Price for 35% Margin</div><div class="v">${Number.isFinite(target35Item) ? BT.money(target35Item) : "N/A"}</div></div>
        <div class="kpi"><div class="k">Fee Savings on Shopify</div><div class="v" style="color:var(--accent-strong)">${BT.money(shopifyDiff)}/sale</div></div>
        <div class="kpi"><div class="k">100 Sales Profit</div><div class="v">${BT.money(profit * 100)}</div></div>
      `;
    }
    bindAll(ids, calc);
  }

  // 3. Shopify Fee Calculator (Annual & Monthly Billing Toggle)
  function initShopify() {
    if (!$("shop-bd")) return;
    const PLANS = {
      basic: { name: "Basic", moAnnual: 29, moMonthly: 39, rate: 2.9, fixed: 0.3, tp: 2.0 },
      grow: { name: "Grow", moAnnual: 79, moMonthly: 105, rate: 2.7, fixed: 0.3, tp: 1.0 },
      adv: { name: "Advanced", moAnnual: 299, moMonthly: 399, rate: 2.5, fixed: 0.3, tp: 0.6 },
    };
    const ids = ["s-plan", "s-billing", "s-price", "s-ship-chg", "s-cogs", "s-ship-cost", "s-orders", "s-intl", "s-tp", "s-tax2027"];
    BT.mountShareButton("shop-share", ids);
    function calc() {
      const plan = PLANS[$("s-plan").value] || PLANS.basic;
      const isMonthly = $("s-billing")?.value === "monthly";
      const planMo = isMonthly ? plan.moMonthly : plan.moAnnual;
      const price = num("s-price", 55);
      const shipChg = num("s-ship-chg", 7);
      const cogs = num("s-cogs", 18);
      const shipCost = num("s-ship-cost", 6);
      const orders = Math.max(1, num("s-orders", 60));
      const intl = $("s-intl").checked;
      const useTp = $("s-tp").checked;
      const sTaxPct = $("s-tax2027")?.checked ? 0.35 : 0;

      const gross = price + shipChg;
      const f = BT.FEES.shopify(price, shipChg, plan.rate, plan.fixed, intl, useTp ? plan.tp : 0, sTaxPct);
      const unitProfit = gross - cogs - shipCost - f.total;
      const moProfit = unitProfit * orders - planMo;
      const margin = gross > 0 ? (unitProfit / gross) * 100 : 0;

      const etsyFeePer = BT.FEES.etsy(price, shipChg, gross * 0.07, 0, true).total;
      const diffPer = etsyFeePer - f.total;
      const breakEvenOrders = diffPer > 0 ? Math.ceil(planMo / diffPer) : Infinity;

      setHero("shop-hero", `Net Profit / Order (Before ${BT.moneySimple(planMo)}/mo plan)`, unitProfit, margin, `Monthly net after plan: <strong>${BT.money(moProfit)}</strong>`);
      $("shop-bd").innerHTML = [
        row("Gross Revenue Per Order", BT.money(gross), "pos"),
        row(`Shopify Payments (${plan.rate}%${intl ? " + 1% intl" : ""} + ${BT.moneySimple(plan.fixed)})`, "-" + BT.money(f.proc), "neg"),
        useTp ? row(`3rd-Party Gateway Surcharge (${plan.tp}%)`, "-" + BT.money(f.tp), "neg") : "",
        sTaxPct > 0 ? row("Shopify Tax (0.35% · 2027 lifetime threshold)", "-" + BT.money(f.sTax), "neg") : "",
        row("COGS + Shipping Cost", "-" + BT.money(cogs + shipCost), "neg"),
        row("Unit Contribution Profit", BT.money(unitProfit), unitProfit < 0 ? "neg" : "pos", true),
        row(`Monthly Net (${orders} orders − ${BT.money(planMo)} plan)`, BT.money(moProfit), moProfit < 0 ? "neg" : "pos", true),
      ].join("");

      $("shop-kpis").innerHTML = `
        <div class="kpi"><div class="k">Saves vs Etsy / Order</div><div class="v" style="color:var(--accent-strong)">${BT.money(diffPer)}</div></div>
        <div class="kpi"><div class="k">Beats Etsy Fees At</div><div class="v">${Number.isFinite(breakEvenOrders) ? breakEvenOrders + " orders/mo" : "N/A"}</div></div>
        <div class="kpi"><div class="k">Annual Fee Savings</div><div class="v">${BT.money((diffPer * orders - planMo) * 12)}</div></div>
        <div class="kpi"><div class="k">Effective Fee %</div><div class="v">${BT.pct(gross ? (f.total / gross) * 100 : 0)}</div></div>
      `;
    }
    bindAll(ids, calc);
  }

  // 4. Amazon FBA Calculator (Size-Tier Presets + 2027 Adjustment + 3.5% Fuel Surcharge)
  function initAmazon() {
    if (!$("amz-bd")) return;
    const ids = ["a-price", "a-cat", "a-tier", "a-fba", "a-cogs", "a-inbound", "a-storage", "a-acos", "a-fuel", "a-adj2027", "a-plan"];
    BT.mountShareButton("amz-share", ids);

    const tierEl = $("a-tier");
    if (tierEl) {
      tierEl.addEventListener("change", () => {
        if (tierEl.value !== "custom") {
          $("a-fba").value = tierEl.value;
          calc();
        }
      });
    }
    $("a-fba")?.addEventListener("input", () => {
      if (tierEl) tierEl.value = "custom";
    });

    function calc() {
      const price = num("a-price", 34.99);
      const refPct = parseFloat($("a-cat").value) || 15;
      const fbaBase = num("a-fba", 4.75);
      const cogs = num("a-cogs", 8.5);
      const inbound = num("a-inbound", 1.25);
      const storage = num("a-storage", 0.25);
      const acos = num("a-acos", 12);
      const fuelPct = $("a-fuel")?.checked ? 3.5 : 0;
      const adj2027 = $("a-adj2027")?.checked ? 0.19 : 0;
      const indiv = $("a-plan").value === "indiv" ? 0.99 : 0;

      const f = BT.FEES.amazon(price, 0, refPct, fbaBase, fuelPct, indiv, storage, adj2027);
      const ppc = price * (acos / 100);
      const totalFeesAndAds = f.total + ppc;
      const totalCost = cogs + inbound;
      const profit = price - totalFeesAndAds - totalCost;
      const margin = price > 0 ? (profit / price) * 100 : 0;
      const roi = totalCost > 0 ? (profit / totalCost) * 100 : 0;

      setHero("amz-hero", "Net Profit Per Unit", profit, margin, `ROI: <strong>${BT.pct(roi)}</strong> on landed cost`);
      $("amz-bd").innerHTML = [
        row("Sale Price", BT.money(price), "pos"),
        row(`Referral Fee (${refPct}%, min ${BT.moneySimple(0.3)})`, "-" + BT.money(f.ref), "neg"),
        row("FBA Base Fulfillment Fee", "-" + BT.money(f.fbaBase), "neg"),
        adj2027 > 0 ? row("2027 FBA Avg Increase (eff. Jan 15, 2027)", "-" + BT.money(adj2027), "neg") : "",
        fuelPct > 0 ? row("Fuel & Logistics Surcharge (+3.5% active in 2027)", "-" + BT.money(f.fuel), "neg") : "",
        storage > 0 ? row("Monthly Storage / Returns Buffer", "-" + BT.money(f.storage), "neg") : "",
        indiv > 0 ? row("Individual Plan Per-Item Fee", "-" + BT.money(indiv), "neg") : "",
        row(`Estimated PPC Ad Spend (${acos}% ACOS)`, "-" + BT.money(ppc), "neg"),
        row("Product Cost + Inbound Freight", "-" + BT.money(totalCost), "neg"),
        row("Net Profit Per Unit", BT.money(profit), profit < 0 ? "neg" : "pos", true),
      ].join("");

      const breakEvenAcos = price > 0 ? ((price - f.total - totalCost) / price) * 100 : 0;
      $("amz-kpis").innerHTML = `
        <div class="kpi"><div class="k">ROI on Cost</div><div class="v">${BT.pct(roi)}</div></div>
        <div class="kpi"><div class="k">Break-Even ACOS</div><div class="v">${BT.pct(breakEvenAcos)}</div></div>
        <div class="kpi"><div class="k">Total Amazon Cut</div><div class="v">${BT.pct(price > 0 ? (f.total / price) * 100 : 0)}</div></div>
        <div class="kpi"><div class="k">500 Units / Mo</div><div class="v">${BT.money(profit * 500)}</div></div>
      `;
    }
    bindAll(ids, calc);
  }

  // 5. eBay Fee Calculator (Updated 2027 Electronics 13.6% + Athletic Shoes ≥$150 Exemption + KPIs)
  function initEbay() {
    if (!$("ebay-bd")) return;
    const ids = ["eb-price", "eb-ship-chg", "eb-cogs", "eb-ship-cost", "eb-tax", "eb-cat", "eb-ad", "eb-store", "eb-intl"];
    BT.mountShareButton("ebay-share", ids);
    function calc() {
      const price = num("eb-price", 60);
      const shipChg = num("eb-ship-chg", 8);
      const cogs = num("eb-cogs", 20);
      const shipCost = num("eb-ship-cost", 7.2);
      const taxPct = num("eb-tax", 7);
      const catEl = $("eb-cat");
      const fvfPct = parseFloat(catEl.value) || 13.6;
      const isShoesExempt = catEl.selectedOptions[0]?.getAttribute("data-shoes") === "1";
      const adPct = num("eb-ad", 0);
      const storeDisc = $("eb-store")?.checked ? 0.9 : 0;
      const intlPct = $("eb-intl")?.checked ? 1.65 : 0;

      const gross = price + shipChg;
      const tax = gross * (taxPct / 100);
      const f = BT.FEES.ebay(price, shipChg, tax, fvfPct, adPct, isShoesExempt, intlPct, storeDisc);
      const profit = gross - cogs - shipCost - f.total;
      const margin = gross > 0 ? (profit / gross) * 100 : 0;

      const shopifyFee = BT.FEES.shopify(price, shipChg, 2.9, 0.3).total;
      const fixedNote = isShoesExempt && price >= 150 ? "Waived (Shoes ≥$150)" : f.baseWithTax <= 10 ? "≤$10 tier" : ">$10 tier";

      setHero("ebay-hero", "Your Net Profit Per Sale", profit, margin, `Effective eBay cut: <strong>${BT.pct(gross ? (f.total / gross) * 100 : 0)}</strong>`);
      $("ebay-bd").innerHTML = [
        row("Buyer Payment (Item + Shipping)", BT.money(gross), "pos"),
        row(`Final Value Fee (${f.effectiveFvf.toFixed(2)}% incl. tax basis)`, "-" + BT.money(f.fvf), "neg"),
        row(`Per-Order Fixed Fee (${fixedNote})`, f.fixed > 0 ? "-" + BT.money(f.fixed) : BT.money(0), f.fixed > 0 ? "neg" : "pos"),
        adPct > 0 ? row(`Promoted Listing Fee (${adPct}%)`, "-" + BT.money(f.ad), "neg") : "",
        intlPct > 0 ? row(`International Fee (${intlPct}%)`, "-" + BT.money(f.intl), "neg") : "",
        row("COGS + Shipping Label", "-" + BT.money(cogs + shipCost), "neg"),
        row("Net Profit", BT.money(profit), profit < 0 ? "neg" : "pos", true),
      ].join("");

      const costBase = cogs + shipCost + f.fixed;
      const drag = (f.effectiveFvf + adPct + intlPct) / 100 * (1 + taxPct / 100);
      const breakEvenGross = drag < 1 ? costBase / (1 - drag) : 0;
      const breakEvenItem = Math.max(0, breakEvenGross - shipChg);

      if ($("ebay-kpis")) {
        $("ebay-kpis").innerHTML = `
          <div class="kpi"><div class="k">Break-Even Item Price</div><div class="v">${BT.money(breakEvenItem)}</div></div>
          <div class="kpi"><div class="k">Total eBay Fees</div><div class="v">${BT.money(f.total)}</div></div>
          <div class="kpi"><div class="k">Fee Savings on Shopify</div><div class="v" style="color:var(--accent-strong)">${BT.money(f.total - shopifyFee)}/sale</div></div>
          <div class="kpi"><div class="k">100 Sales Profit</div><div class="v">${BT.money(profit * 100)}</div></div>
        `;
      }
    }
    bindAll(ids, calc);
  }

  // 6. TikTok Shop Fee Calculator (Refund Admin Fee + GMV Max Ads + Sample Seeding)
  function initTikTok() {
    if (!$("tt-bd")) return;
    const ids = ["tt-price", "tt-ship-chg", "tt-cogs", "tt-fbt", "tt-cat", "tt-aff", "tt-ref", "tt-ads", "tt-samples"];
    BT.mountShareButton("tt-share", ids);
    function calc() {
      const price = num("tt-price", 29.99);
      const shipChg = num("tt-ship-chg", 0);
      const cogs = num("tt-cogs", 7.5);
      const fbt = num("tt-fbt", 4.5);
      const refPct = parseFloat($("tt-cat").value) || 6;
      const affPct = num("tt-aff", 15);
      const refundPct = num("tt-ref", 4);
      const adsPct = num("tt-ads", 0);
      const sampleAmort = num("tt-samples", 0);

      const f = BT.FEES.tiktok(price, shipChg, refPct, affPct, refundPct, adsPct, sampleAmort);
      const profit = f.gross - f.totalFees - cogs - fbt - f.refundReserve - sampleAmort;
      const margin = f.gross > 0 ? (profit / f.gross) * 100 : 0;

      setHero("tt-hero", "Net Profit Per Order", profit, margin, `Platform + affiliate + ads: <strong>${BT.pct(f.gross ? (f.totalFees / f.gross) * 100 : 0)}</strong>`);
      $("tt-bd").innerHTML = [
        row("Gross Order Revenue", BT.money(f.gross), "pos"),
        row(`TikTok Referral Fee (${refPct}%)`, "-" + BT.money(f.ref), "neg"),
        row(`Creator Affiliate Commission (${affPct}% on item)`, "-" + BT.money(f.affiliate), "neg"),
        adsPct > 0 ? row(`Shop Ads / GMV Max (${adsPct}%)`, "-" + BT.money(f.ads), "neg") : "",
        row(`Refund Reserve (${refundPct}% incl. ${BT.moneySimple(f.refundAdminFeePerRefund)} admin fee)`, "-" + BT.money(f.refundReserve), "neg"),
        sampleAmort > 0 ? row("Creator Sample Cost / Unit", "-" + BT.money(sampleAmort), "neg") : "",
        row("COGS + Shipping / FBT", "-" + BT.money(cogs + fbt), "neg"),
        row("Net Profit Per Unit", BT.money(profit), profit < 0 ? "neg" : "pos", true),
      ].join("");

      const breakEvenAff = price > 0 ? Math.max(0, ((f.gross - f.ref - f.ads - cogs - fbt - f.refundReserve - sampleAmort) / price) * 100) : 0;
      $("tt-kpis").innerHTML = `
        <div class="kpi"><div class="k">100 Orders</div><div class="v">${BT.money(profit * 100)}</div></div>
        <div class="kpi"><div class="k">1,000 Orders</div><div class="v" style="color:var(--accent-strong)">${BT.money(profit * 1000)}</div></div>
        <div class="kpi"><div class="k">Max Break-Even Aff %</div><div class="v">${BT.pct(breakEvenAff)}</div></div>
        <div class="kpi"><div class="k">ROI on COGS</div><div class="v">${BT.pct(cogs ? (profit / cogs) * 100 : 0)}</div></div>
      `;
    }
    bindAll(ids, calc);
  }

  // 7. Honest Etsy vs Shopify Break-Even Simulator (Exposes Offsite Ads Share, Billing & CAC)
  function initEtsyVsShopify() {
    if (!$("evs-result")) return;
    const ids = ["evs-orders", "evs-aov", "evs-ship", "evs-offsite", "evs-ad-share", "evs-plan", "evs-billing", "evs-cac"];
    BT.mountShareButton("evs-share", ids);
    function calc() {
      const orders = Math.max(1, num("evs-orders", 120));
      const aov = Math.max(1, num("evs-aov", 48));
      const ship = Math.max(0, num("evs-ship", 6));
      const offsitePct = num("evs-offsite", 15);
      const adSharePct = Math.min(100, Math.max(0, num("evs-ad-share", 20)));
      const planBase = $("evs-plan").value;
      const isMonthly = $("evs-billing")?.value === "monthly";
      const cacMo = Math.max(0, num("evs-cac", 0));

      const planMap = {
        basic: { mo: isMonthly ? 39 : 29, rate: 2.9 },
        grow: { mo: isMonthly ? 105 : 79, rate: 2.7 },
        adv: { mo: isMonthly ? 399 : 299, rate: 2.5 },
      };
      const plan = planMap[planBase] || planMap.basic;
      if ($("evs-ad-share-val")) $("evs-ad-share-val").textContent = `${adSharePct}%`;

      const grossOrder = aov + ship;
      const grossMo = orders * grossOrder;
      const tax = grossOrder * 0.07;
      const etsyFeeNoAd = BT.FEES.etsy(aov, ship, tax, 0, true).total;
      const etsyFeeWithAd = BT.FEES.etsy(aov, ship, tax, offsitePct, true).total;
      const adOrders = orders * (adSharePct / 100);
      const etsyMo = (orders - adOrders) * etsyFeeNoAd + adOrders * etsyFeeWithAd;

      const shopifyProcMo = orders * BT.FEES.shopify(aov, ship, plan.rate, 0.3).total;
      const shopifyMo = shopifyProcMo + plan.mo + cacMo;
      const saveMo = etsyMo - shopifyMo;
      const saveYr = saveMo * 12;

      const perOrderDiff = (etsyFeeNoAd * (1 - adSharePct / 100) + etsyFeeWithAd * (adSharePct / 100)) - BT.FEES.shopify(aov, ship, plan.rate, 0.3).total;
      const breakEvenOrders = perOrderDiff > 0 ? Math.ceil((plan.mo + cacMo) / perOrderDiff) : Infinity;

      $("evs-result").innerHTML = [
        row("Monthly Gross Sales (incl. shipping)", BT.money(grossMo), "pos"),
        row(`Etsy Monthly Fees (${adSharePct}% of orders hit Offsite Ads)`, "-" + BT.money(etsyMo), "neg"),
        row(`Shopify Processing (${plan.rate}% + ${BT.moneySimple(0.3)})`, "-" + BT.money(shopifyProcMo), "neg"),
        row(`Shopify Plan (${isMonthly ? "Monthly" : "Annual"} billing)`, "-" + BT.money(plan.mo), "neg"),
        cacMo > 0 ? row("Your Monthly Shopify Ad Spend (CAC)", "-" + BT.money(cacMo), "neg") : "",
        row("Break-Even Orders / Month", Number.isFinite(breakEvenOrders) ? `${breakEvenOrders} orders/mo` : "N/A", ""),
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
          <div>At <strong>${orders} orders/mo</strong> × ${BT.money(grossOrder)} order</div>
          <div>${BT.money(Math.abs(saveMo))}/month difference</div>
        </div>
      `;
    }
    bindAll(ids, calc);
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
