/**
 * BitTools.cc — Shared Runtime (Nav, Mobile Drawer, Real Regional Fee Engine,
 * Currency Switcher, Theme, Shareable URLs, Partner CTAs, Related Tools,
 * Toast & Analytics). 100% client-side, zero login walls.
 */
(function () {
  "use strict";

  // Verified 2027 regional currencies & standard domestic/international payment rates
  const CURRENCIES = {
    USD: {
      symbol: "$",
      code: "USD",
      region: "US",
      label: "USD ($ · US)",
      etsy: { listing: 0.2, txPct: 6.5, procPct: 3.0, procFixed: 0.25, regPct: 0, offsiteCap: 100 },
      stripe: { domPct: 2.9, fixed: 0.3, intlAddPct: 1.5, fxAddPct: 1.0, achPct: 0.8, achCap: 5, termPct: 2.7, termFixed: 0.05, invPct: 0.4 },
      paypal: { checkoutPct: 3.49, checkoutFixed: 0.49, cardPct: 2.99, cardFixed: 0.49, qrPct: 2.29, qrFixed: 0.09, paylaterPct: 4.99, paylaterFixed: 0.49, intlAddPct: 1.5, fxSpreadPct: 3.5 },
    },
    GBP: {
      symbol: "£",
      code: "GBP",
      region: "UK",
      label: "GBP (£ · UK)",
      etsy: { listing: 0.16, txPct: 6.5, procPct: 4.0, procFixed: 0.2, regPct: 0.48, offsiteCap: 80 },
      stripe: { domPct: 1.5, fixed: 0.2, intlAddPct: 1.75, fxAddPct: 2.0, achPct: 0.8, achCap: 5, termPct: 1.4, termFixed: 0.1, invPct: 0.4 },
      paypal: { checkoutPct: 2.9, checkoutFixed: 0.3, cardPct: 1.2, cardFixed: 0.3, qrPct: 2.29, qrFixed: 0.09, paylaterPct: 4.99, paylaterFixed: 0.3, intlAddPct: 1.99, fxSpreadPct: 3.5 },
    },
    EUR: {
      symbol: "€",
      code: "EUR",
      region: "EU",
      label: "EUR (€ · EU)",
      etsy: { listing: 0.19, txPct: 6.5, procPct: 4.0, procFixed: 0.3, regPct: 0, offsiteCap: 90 },
      stripe: { domPct: 1.5, fixed: 0.25, intlAddPct: 1.65, fxAddPct: 2.0, achPct: 0.8, achCap: 5, termPct: 1.4, termFixed: 0.1, invPct: 0.4 },
      paypal: { checkoutPct: 2.99, checkoutFixed: 0.35, cardPct: 2.49, cardFixed: 0.35, qrPct: 2.29, qrFixed: 0.09, paylaterPct: 4.99, paylaterFixed: 0.35, intlAddPct: 1.99, fxSpreadPct: 3.5 },
    },
    CAD: {
      symbol: "CA$",
      code: "CAD",
      region: "Canada",
      label: "CAD (CA$ · CA)",
      etsy: { listing: 0.28, txPct: 6.5, procPct: 3.0, procFixed: 0.25, regPct: 0.5, offsiteCap: 135 },
      stripe: { domPct: 2.9, fixed: 0.3, intlAddPct: 0.8, fxAddPct: 2.0, achPct: 0.8, achCap: 5, termPct: 2.7, termFixed: 0.05, invPct: 0.4 },
      paypal: { checkoutPct: 2.9, checkoutFixed: 0.3, cardPct: 2.9, cardFixed: 0.3, qrPct: 2.29, qrFixed: 0.09, paylaterPct: 4.99, paylaterFixed: 0.3, intlAddPct: 0.8, fxSpreadPct: 3.5 },
    },
    AUD: {
      symbol: "A$",
      code: "AUD",
      region: "Australia",
      label: "AUD (A$ · AU)",
      etsy: { listing: 0.31, txPct: 6.5, procPct: 3.0, procFixed: 0.25, regPct: 0, offsiteCap: 150 },
      stripe: { domPct: 1.65, fixed: 0.3, intlAddPct: 1.85, fxAddPct: 2.0, achPct: 0.8, achCap: 5, termPct: 1.7, termFixed: 0.1, invPct: 0.4 },
      paypal: { checkoutPct: 2.6, checkoutFixed: 0.3, cardPct: 1.75, cardFixed: 0.3, qrPct: 1.9, qrFixed: 0.1, paylaterPct: 4.99, paylaterFixed: 0.3, intlAddPct: 1.0, fxSpreadPct: 3.5 },
    },
    INR: {
      symbol: "₹",
      code: "INR",
      region: "India",
      label: "INR (₹ · IN)",
      etsy: { listing: 17, txPct: 6.5, procPct: 4.0, procFixed: 25, regPct: 0, offsiteCap: 8400 },
      stripe: { domPct: 2.0, fixed: 0, intlAddPct: 2.3, fxAddPct: 2.0, achPct: 0.8, achCap: 420, termPct: 2.0, termFixed: 0, invPct: 0.4 },
      paypal: { checkoutPct: 4.4, checkoutFixed: 25, cardPct: 4.4, cardFixed: 25, qrPct: 2.9, qrFixed: 15, paylaterPct: 4.99, paylaterFixed: 25, intlAddPct: 0, fxSpreadPct: 3.5 },
    },
  };

  const TOOLS = [
    {
      slug: "etsy-fee-calculator",
      path: "/etsy-fee-calculator/",
      name: "Etsy Fee & Profit Calculator",
      short: "Etsy Fees",
      cat: "market",
      tag: "Marketplace",
      desc: "2027 listing, 6.5% transaction, regional Etsy Payments + regulatory fees, Offsite Ads ($100 cap), and exact break-even solver.",
    },
    {
      slug: "shopify-fee-calculator",
      path: "/shopify-fee-calculator/",
      name: "Shopify Fee & Margin Calculator",
      short: "Shopify Fees",
      cat: "market",
      tag: "Marketplace",
      desc: "Compare Basic, Grow, and Advanced (annual & monthly), 2027 Shopify Tax ($100k lifetime threshold), and break-even vs. Etsy.",
    },
    {
      slug: "amazon-fba-calculator",
      path: "/amazon-fba-calculator/",
      name: "Amazon FBA Profit Calculator",
      short: "Amazon FBA",
      cat: "market",
      tag: "Marketplace",
      desc: "2027 referral fees (8%–20%), size-tier FBA presets, +$0.19 avg 2027 adjustment, 3.5% fuel surcharge, ACOS %, and ROI %.",
    },
    {
      slug: "ebay-fee-calculator",
      path: "/ebay-fee-calculator/",
      name: "eBay Seller Fee Calculator",
      short: "eBay Fees",
      cat: "market",
      tag: "Marketplace",
      desc: "Updated 2027 Final Value Fees (13.6% Electronics, 8% Sneakers ≥$150 w/ no order fee), promoted ads, and break-even KPIs.",
    },
    {
      slug: "tiktok-shop-fee-calculator",
      path: "/tiktok-shop-fee-calculator/",
      name: "TikTok Shop Fee Calculator",
      short: "TikTok Shop",
      cat: "market",
      tag: "Marketplace",
      desc: "5%–6% referral, creator affiliate cut, refund admin fee (20% cap $5), Shop Ads/GMV Max %, and 1,000-unit projections.",
    },
    {
      slug: "stripe-fee-calculator",
      path: "/stripe-fee-calculator/",
      name: "Stripe Fee & Reverse Calculator",
      short: "Stripe Fees",
      cat: "pay",
      tag: "Payments",
      desc: "Regional 2027 forward & reverse gross-up for cards, international, FX, Invoicing (+0.4%), and ACH Direct Debit ($5 cap).",
    },
    {
      slug: "paypal-fee-calculator",
      path: "/paypal-fee-calculator/",
      name: "PayPal Fee & Reverse Calculator",
      short: "PayPal Fees",
      cat: "pay",
      tag: "Payments",
      desc: "Checkout/Venmo, standard cards, cross-border fees, hidden 3.5% FX conversion spread toggle, and live Stripe comparison.",
    },
    {
      slug: "invoice-generator",
      path: "/invoice-generator/",
      name: "Free Branded PDF Invoice Generator",
      short: "PDF Invoice",
      cat: "biz",
      tag: "Freelance",
      desc: "Logo, tax/VAT/GST, % or flat discount, Tax ID/PO#, saved local invoice history, Stripe/ACH fee gross-up, and PDF export.",
    },
    {
      slug: "freelance-rate-calculator",
      path: "/freelance-rate-calculator/",
      name: "Freelance Rate & Retainer Calculator",
      short: "Rate Calculator",
      cat: "biz",
      tag: "Freelance",
      desc: "Reverse-engineer your true minimum hourly, day, and monthly retainer rate after taxes, overhead, and processing fees.",
    },
    {
      slug: "compare/etsy-vs-shopify",
      path: "/compare/etsy-vs-shopify/",
      name: "Etsy vs. Shopify Fee Comparison",
      short: "Etsy vs Shopify",
      cat: "market",
      tag: "Comparison",
      desc: "Honest break-even simulator with Offsite Ads order share slider, shipping, billing cycle, and Shopify ad spend (CAC).",
    },
    {
      slug: "bulk-fee-auditor",
      path: "/bulk-fee-auditor/",
      name: "Bulk CSV Fee & Margin Auditor",
      short: "Bulk CSV Auditor",
      cat: "market",
      tag: "Bulk Tool",
      desc: "Upload any store CSV to audit every SKU against 2027 fees, catch money-losing listings, and export an audited profit report.",
    },
    {
      slug: "uk/etsy-fee-calculator",
      path: "/uk/etsy-fee-calculator/",
      name: "UK Etsy Fee Calculator (GBP £)",
      short: "UK Etsy (£)",
      cat: "market",
      tag: "UK Region",
      desc: "2027 UK Etsy fees: £0.16 listing, 6.5% transaction, 4% + £0.20 Etsy Payments, 0.48% regulatory fee, and UK VAT.",
    },
    {
      slug: "canada/etsy-fee-calculator",
      path: "/canada/etsy-fee-calculator/",
      name: "Canada Etsy Fee Calculator (CA$)",
      short: "Canada Etsy (CA$)",
      cat: "market",
      tag: "CA Region",
      desc: "2027 Canada Etsy fees: CA$0.28 listing, 6.5% transaction, 3% + CA$0.25 processing, 0.50% regulatory fee, and GST/HST.",
    },
    {
      slug: "india/gst-invoice-generator",
      path: "/india/gst-invoice-generator/",
      name: "India GST PDF Invoice Generator",
      short: "India GST Invoice",
      cat: "biz",
      tag: "India INR",
      desc: "Free GST invoice builder in INR (₹) with GSTIN, SAC/HSN, 18% GST preset, UPI notes, and zero-watermark PDF export.",
    },
  ];

  const CFG = window.BITTOOLS_CONFIG || {};

  function getCurrency() {
    const urlC = new URLSearchParams(location.search).get("cur");
    if (urlC && CURRENCIES[urlC.toUpperCase()]) {
      localStorage.setItem("bt_currency", urlC.toUpperCase());
      return urlC.toUpperCase();
    }
    const saved = localStorage.getItem("bt_currency") || "USD";
    return CURRENCIES[saved] ? saved : "USD";
  }

  function getRegion() {
    return CURRENCIES[getCurrency()];
  }

  function setCurrency(code) {
    if (!CURRENCIES[code]) return;
    localStorage.setItem("bt_currency", code);
    window.dispatchEvent(new CustomEvent("bt:currency", { detail: code }));
  }

  // Single Source of Truth for 2027 Fee Models
  const FEES = {
    etsy(price, ship, tax, offsitePct = 0, includeListing = true, curCode = getCurrency(), giftWrap = 0) {
      const cfg = (CURRENCIES[curCode] || CURRENCIES.USD).etsy;
      const gross = price + ship + giftWrap;
      const listing = includeListing ? cfg.listing : 0;
      const tx = gross * (cfg.txPct / 100);
      const reg = gross * (cfg.regPct / 100);
      const proc = (gross + tax) * (cfg.procPct / 100) + cfg.procFixed;
      const offsite = offsitePct > 0 ? Math.min(cfg.offsiteCap, gross * (offsitePct / 100)) : 0;
      const total = listing + tx + reg + proc + offsite;
      return { gross, listing, tx, reg, proc, offsite, total, cfg };
    },
    // Piecewise exact item listing price solver accounting for fixed shipping, gift wrap & Offsite Ads cap
    etsySolveListingPrice(targetMarginPct, cogs, shipCost, shipChg, giftWrap, taxPct, offsitePct, includeListing, curCode = getCurrency()) {
      const cfg = (CURRENCIES[curCode] || CURRENCIES.USD).etsy;
      const m = targetMarginPct / 100;
      const renew = includeListing ? cfg.listing : 0;
      const baseRate = (cfg.txPct + cfg.regPct) / 100 + (cfg.procPct / 100) * (1 + taxPct / 100);
      const adRate = offsitePct / 100;
      const costBase = cogs + shipCost + renew + cfg.procFixed;
      const extraGross = shipChg + giftWrap;

      // Case 1: Below Offsite Ads cap (offsite = gross * adRate)
      const denom1 = 1 - baseRate - adRate - m;
      if (denom1 > 0.001) {
        const g1 = costBase / denom1;
        if (adRate === 0 || g1 * adRate <= cfg.offsiteCap) {
          return Math.max(0, g1 - extraGross);
        }
      }
      // Case 2: Above Offsite Ads cap (offsite = cfg.offsiteCap flat)
      const denom2 = 1 - baseRate - m;
      if (denom2 > 0.001) {
        const g2 = (costBase + cfg.offsiteCap) / denom2;
        return Math.max(0, g2 - extraGross);
      }
      return Infinity;
    },
    shopify(price, ship, ratePct = 2.9, fixed = 0.3, intl = false, thirdPartyPct = 0, shopifyTaxPct = 0) {
      const gross = price + ship;
      const proc = gross * ((ratePct + (intl ? 1.0 : 0)) / 100) + fixed;
      const tp = thirdPartyPct > 0 ? gross * (thirdPartyPct / 100) : 0;
      const sTax = shopifyTaxPct > 0 ? gross * (shopifyTaxPct / 100) : 0;
      return { gross, proc, tp, sTax, total: proc + tp + sTax };
    },
    amazon(price, ship = 0, refPct = 15, fbaBase = 4.75, fuelSurchargePct = 3.5, perItem = 0, storage = 0, adj2027 = 0) {
      const gross = price + ship;
      const ref = Math.max(0.3, gross * (refPct / 100));
      const fbaAdj = fbaBase + adj2027;
      const fuel = fbaAdj * (fuelSurchargePct / 100);
      const fbaTotal = fbaAdj + fuel;
      return { gross, ref, fbaBase, adj2027, fuel, fbaTotal, perItem, storage, total: ref + fbaTotal + perItem + storage };
    },
    ebay(price, ship, tax, fvfPct = 13.6, adPct = 0, isShoes150Exempt = false, intlPct = 0, storeDiscountPct = 0) {
      const gross = price + ship;
      const baseWithTax = gross + tax;
      const effectiveFvf = Math.max(0, fvfPct - storeDiscountPct);
      const over = Math.max(0, baseWithTax - 7500);
      const base = Math.min(baseWithTax, 7500);
      const fvf = base * (effectiveFvf / 100) + over * 0.0235;
      const fixed = isShoes150Exempt && price >= 150 ? 0 : baseWithTax <= 10 ? 0.3 : 0.4;
      const ad = baseWithTax * (adPct / 100);
      const intl = baseWithTax * (intlPct / 100);
      return { gross, baseWithTax, effectiveFvf, fvf, fixed, ad, intl, total: fvf + fixed + ad + intl };
    },
    tiktok(price, ship, refPct = 6, affiliatePct = 10, refundRatePct = 0, adsPct = 0, sampleAmort = 0) {
      const gross = price + ship;
      const ref = gross * (refPct / 100);
      const affiliate = price * (affiliatePct / 100); // creator commission on item net price
      const ads = gross * (adsPct / 100);
      // TikTok retains 20% of referral fee (capped at $5/SKU) on refunded orders
      const refundAdminFeePerRefund = Math.min(5, ref * 0.2);
      const refundReserve = (refundRatePct / 100) * (gross - affiliate + refundAdminFeePerRefund);
      const totalFees = ref + affiliate + ads;
      return { gross, ref, affiliate, ads, refundAdminFeePerRefund, refundReserve, sampleAmort, totalFees };
    },
    stripe(amount, mode = "forward", method = "card", intl = false, fx = false, includeInvoicing = false, curCode = getCurrency()) {
      const cfg = (CURRENCIES[curCode] || CURRENCIES.USD).stripe;
      let pct = cfg.domPct;
      let fixed = cfg.fixed;
      let cap = Infinity;

      if (method === "terminal") {
        pct = cfg.termPct;
        fixed = cfg.termFixed;
      } else if (method === "ach") {
        pct = cfg.achPct;
        fixed = 0;
        cap = cfg.achCap;
      } else {
        if (intl) pct += cfg.intlAddPct;
        if (fx) pct += cfg.fxAddPct;
      }
      if (includeInvoicing) pct += cfg.invPct;

      let charge, fee, net;
      if (mode === "forward") {
        charge = amount;
        fee = Math.min(cap, charge * (pct / 100) + fixed);
        net = charge - fee;
      } else {
        net = amount;
        if (cap < Infinity) {
          const rawCharge = (net + fixed) / (1 - pct / 100);
          charge = rawCharge * (pct / 100) + fixed > cap ? net + cap : rawCharge;
        } else {
          charge = (net + fixed) / (1 - pct / 100);
        }
        fee = charge - net;
      }
      return { charge, fee, net, pct, fixed, cap, cfg };
    },
    paypal(amount, mode = "forward", type = "checkout", intl = false, fxSpread = false, curCode = getCurrency()) {
      const cfg = (CURRENCIES[curCode] || CURRENCIES.USD).paypal;
      let pct = cfg.checkoutPct;
      let fixed = cfg.checkoutFixed;
      if (type === "card") { pct = cfg.cardPct; fixed = cfg.cardFixed; }
      else if (type === "qr") { pct = cfg.qrPct; fixed = cfg.qrFixed; }
      else if (type === "paylater") { pct = cfg.paylaterPct; fixed = cfg.paylaterFixed; }

      if (intl) pct += cfg.intlAddPct;
      if (fxSpread) pct += cfg.fxSpreadPct;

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
      return { charge, fee, net, pct, fixed, cfg };
    },
  };

  function money(val, curCode) {
    const c = CURRENCIES[curCode || getCurrency()] || CURRENCIES.USD;
    const n = Number(val) || 0;
    const sign = n < 0 ? "-" : "";
    const abs = Math.abs(n).toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
    return `${sign}${c.symbol}${abs}`;
  }

  function moneySimple(val) {
    const c = getRegion();
    const n = Number(val) || 0;
    return `${c.symbol}${n.toFixed(2)}`;
  }

  function getSym() {
    return getRegion().symbol;
  }

  function pct(val) {
    return `${(Number(val) || 0).toFixed(1)}%`;
  }

  function initTheme() {
    const saved = localStorage.getItem("bt_theme") || "light";
    document.documentElement.setAttribute("data-theme", saved);
  }

  function toggleTheme() {
    const cur = document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";
    const next = cur === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    localStorage.setItem("bt_theme", next);
  }

  let toastTimer;
  function toast(msg) {
    let el = document.getElementById("bt-toast");
    if (!el) {
      el = document.createElement("div");
      el.id = "bt-toast";
      el.className = "toast";
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 2400);
  }

  function esc(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  function getSlug() {
    return location.pathname.replace(/\/index\.html$/, "/").replace(/^\/|\/$/g, "") || "home";
  }

  function track(eventName, props = {}) {
    try {
      if (typeof window.plausible === "function") {
        window.plausible(eventName, { props });
      }
      window.dispatchEvent(new CustomEvent("bt:event", { detail: { name: eventName, props } }));
    } catch {}
  }

  // Shareable URL state helpers
  function restoreParams(ids) {
    const qs = new URLSearchParams(location.search);
    if (![...qs.keys()].length) return;
    ids.forEach((id) => {
      if (!qs.has(id)) return;
      const el = document.getElementById(id);
      if (!el) return;
      const val = qs.get(id);
      if (el.type === "checkbox") el.checked = val === "1" || val === "true";
      else el.value = val;
    });
  }

  function buildShareUrl(ids) {
    const qs = new URLSearchParams();
    qs.set("cur", getCurrency());
    ids.forEach((id) => {
      const el = document.getElementById(id);
      if (!el) return;
      qs.set(id, el.type === "checkbox" ? (el.checked ? "1" : "0") : el.value);
    });
    return `${location.origin}${location.pathname}?${qs.toString()}`;
  }

  function mountShareButton(hostId, ids) {
    const host = document.getElementById(hostId);
    if (!host) return;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "btn btn-sm no-print";
    btn.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.59 13.51 6.83 3.98M15.41 6.51l-6.82 3.98"/></svg> Copy Share Link`;
    btn.addEventListener("click", async () => {
      const url = buildShareUrl(ids);
      history.replaceState(null, "", url);
      try {
        await navigator.clipboard.writeText(url);
        toast("Shareable link copied with your exact numbers!");
      } catch {
        toast("URL updated — copy from your address bar.");
      }
      track("ShareLink", { tool: getSlug() });
    });
    host.appendChild(btn);
  }

  function mountHeader() {
    const host = document.getElementById("bt-header");
    if (!host) return;
    const active = getSlug();
    const links = [
      { href: "/etsy-fee-calculator/", label: "Etsy", slug: "etsy-fee-calculator" },
      { href: "/tiktok-shop-fee-calculator/", label: "TikTok", slug: "tiktok-shop-fee-calculator" },
      { href: "/shopify-fee-calculator/", label: "Shopify", slug: "shopify-fee-calculator" },
      { href: "/amazon-fba-calculator/", label: "Amazon", slug: "amazon-fba-calculator" },
      { href: "/stripe-fee-calculator/", label: "Stripe", slug: "stripe-fee-calculator" },
      { href: "/invoice-generator/", label: "PDF Invoice", slug: "invoice-generator" },
    ];
    host.className = "topbar";
    host.innerHTML = `
      <div class="container topbar-inner">
        <a href="/" class="brand" aria-label="BitTools.cc Home">
          <img src="/assets/favicon.svg" alt="BitTools Logo" width="28" height="28">
          <span>BitTools<span class="tld">.cc</span></span>
        </a>
        <nav class="nav-links" aria-label="Calculators">
          ${links.map((l) => `<a class="nav-link ${active === l.slug ? "active" : ""}" href="${l.href}">${l.label}</a>`).join("")}
          <div class="nav-dropdown">
            <button type="button" class="nav-link nav-drop-btn" aria-expanded="false">More ▾</button>
            <div class="nav-drop-menu">
              <a href="/bulk-fee-auditor/"><strong>Bulk CSV Fee Auditor</strong></a>
              <a href="/ebay-fee-calculator/">eBay Fee Calculator</a>
              <a href="/paypal-fee-calculator/">PayPal Fee Calculator</a>
              <a href="/freelance-rate-calculator/">Freelance Rate Calculator</a>
              <a href="/compare/etsy-vs-shopify/">Etsy vs. Shopify Compare</a>
              <a href="/uk/etsy-fee-calculator/">UK Etsy Fees (£)</a>
              <a href="/canada/etsy-fee-calculator/">Canada Etsy Fees (CA$)</a>
              <a href="/india/gst-invoice-generator/">India GST Invoice (₹)</a>
              <a href="/changelog/">2027 Fee Changelog</a>
            </div>
          </div>
        </nav>
        <div class="topbar-actions">
          <select id="bt-curr" class="curr-select" aria-label="Select currency and region">
            ${Object.values(CURRENCIES).map((c) => `<option value="${c.code}" ${c.code === getCurrency() ? "selected" : ""}>${c.label}</option>`).join("")}
          </select>
          <button type="button" class="icon-btn" id="bt-theme" aria-label="Toggle theme" title="Light / Dark mode">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>
          </button>
          <a href="/toolkit/" class="btn-pack">Pro Pack ($29)</a>
          <button type="button" class="icon-btn mobile-menu-btn" id="bt-menu-btn" aria-label="Open menu" aria-expanded="false">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18M3 12h18M3 18h18"/></svg>
          </button>
        </div>
      </div>
      <div class="mobile-drawer" id="bt-mobile-drawer" hidden>
        <div class="mobile-drawer-inner">
          <div class="mobile-drawer-group">Marketplace Calculators</div>
          <a href="/">Profit Comparator (All)</a>
          <a href="/etsy-fee-calculator/">Etsy Fee Calculator</a>
          <a href="/tiktok-shop-fee-calculator/">TikTok Shop Calculator</a>
          <a href="/shopify-fee-calculator/">Shopify Fee Calculator</a>
          <a href="/amazon-fba-calculator/">Amazon FBA Calculator</a>
          <a href="/ebay-fee-calculator/">eBay Seller Calculator</a>
          <a href="/compare/etsy-vs-shopify/">Etsy vs. Shopify Compare</a>
          <div class="mobile-drawer-group">Payments &amp; Freelance</div>
          <a href="/stripe-fee-calculator/">Stripe Fee Calculator</a>
          <a href="/paypal-fee-calculator/">PayPal Fee Calculator</a>
          <a href="/invoice-generator/">Free PDF Invoice Generator</a>
          <a href="/freelance-rate-calculator/">Freelance Rate Calculator</a>
          <div class="mobile-drawer-group">Resources</div>
          <a href="/changelog/">2027 Fee Changelog</a>
          <a href="/about/">About &amp; Methodology</a>
          <a href="/toolkit/" class="btn btn-primary" style="margin-top:8px;justify-content:center;">Pro Seller Pack ($29) →</a>
        </div>
      </div>
    `;

    document.getElementById("bt-theme")?.addEventListener("click", toggleTheme);
    document.getElementById("bt-curr")?.addEventListener("change", (e) => {
      setCurrency(e.target.value);
      toast(`Switched to ${CURRENCIES[e.target.value].region} rates (${e.target.value})`);
    });

    const menuBtn = document.getElementById("bt-menu-btn");
    const drawer = document.getElementById("bt-mobile-drawer");
    menuBtn?.addEventListener("click", () => {
      const open = drawer.hasAttribute("hidden");
      if (open) drawer.removeAttribute("hidden");
      else drawer.setAttribute("hidden", "");
      menuBtn.setAttribute("aria-expanded", String(open));
    });

    // Click-toggle for desktop More dropdown
    const dropBtn = host.querySelector(".nav-drop-btn");
    const dropWrap = host.querySelector(".nav-dropdown");
    dropBtn?.addEventListener("click", (e) => {
      e.stopPropagation();
      const open = dropWrap.classList.toggle("open");
      dropBtn.setAttribute("aria-expanded", String(open));
    });
    document.addEventListener("click", () => {
      dropWrap?.classList.remove("open");
      dropBtn?.setAttribute("aria-expanded", "false");
    });
  }

  function mountFooter() {
    const host = document.getElementById("bt-footer");
    if (!host) return;
    host.innerHTML = `
      <div class="container footer-inner">
        <div>
          <strong>BitTools.cc</strong> — Free Seller Fee, Profit &amp; Invoice Calculators. Rates verified ${esc(CFG.lastVerified || "December 2026")}.
        </div>
        <div class="footer-links">
          <a href="/">All Calculators</a>
          <a href="/compare/etsy-vs-shopify/">Etsy vs Shopify</a>
          <a href="/invoice-generator/">PDF Invoice</a>
          <a href="/toolkit/">Pro Pack</a>
          <a href="/changelog/">Fee Changelog</a>
          <a href="/about/">About</a>
          <a href="/privacy/">Privacy &amp; Disclosure</a>
        </div>
      </div>
    `;
  }

  function mountPartner() {
    const host = document.getElementById("bt-partner");
    if (!host) return;
    const key = host.getAttribute("data-partner") || "shopify";
    const p = (CFG.partners && CFG.partners[key]) || CFG.partners?.shopify;
    if (!p) return;
    const rel = p.isAffiliate ? ' rel="sponsored noopener" target="_blank"' : "";
    host.innerHTML = `
      <div class="partner-box">
        <div class="partner-meta">
          <div class="partner-badge">${esc(p.badge)}${p.isAffiliate ? " · Partner Link" : ""}</div>
          <div class="partner-title">${esc(p.title)}</div>
          <p class="partner-desc">${esc(p.desc)}</p>
        </div>
        <a href="${esc(p.url)}" class="btn btn-primary" data-partner-cta="${esc(key)}"${rel}>${esc(p.cta)} →</a>
      </div>
    `;
    host.querySelector("[data-partner-cta]")?.addEventListener("click", () => {
      track("PartnerClick", { partner: key, page: getSlug(), affiliate: Boolean(p.isAffiliate) });
    });
  }

  function mountRelated() {
    const host = document.getElementById("bt-related");
    if (!host) return;
    const active = getSlug();
    const curTool = TOOLS.find((t) => t.slug === active);
    const others = TOOLS.filter((t) => t.slug !== active);
    // Deterministic hash rotation so all 10 tools receive balanced internal link equity
    let hash = 0;
    for (let i = 0; i < active.length; i++) hash = (hash * 31 + active.charCodeAt(i)) >>> 0;
    const rotated = others.slice(hash % others.length).concat(others.slice(0, hash % others.length));
    const prioritized = curTool
      ? rotated.sort((a, b) => (a.cat === curTool.cat ? 0 : 1) - (b.cat === curTool.cat ? 0 : 1))
      : rotated;
    const list = prioritized.slice(0, 6);
    host.innerHTML = `
      <div class="related-box">
        <h3>More Profit Tools</h3>
        <div class="related-list">
          ${list.map((t) => `<a href="${t.path}"><span>${esc(t.short)}</span><span>→</span></a>`).join("")}
        </div>
      </div>
    `;
  }

  function mountAnalytics() {
    if (CFG.analytics?.plausibleDomain) {
      const s = document.createElement("script");
      s.defer = true;
      s.setAttribute("data-domain", CFG.analytics.plausibleDomain);
      s.src = "https://plausible.io/js/script.outbound-links.tagged-events.js";
      document.head.appendChild(s);
    }
    if (CFG.analytics?.cloudflareToken) {
      const s = document.createElement("script");
      s.type = "module";
      s.src = "https://static.cloudflareinsights.com/beacon.min.js";
      s.setAttribute("data-cf-beacon", JSON.stringify({ token: CFG.analytics.cloudflareToken }));
      document.head.appendChild(s);
    }
  }

  window.BT = {
    CURRENCIES,
    TOOLS,
    FEES,
    money,
    moneySimple,
    pct,
    getSym,
    getCurrency,
    getRegion,
    toast,
    esc,
    track,
    restoreParams,
    buildShareUrl,
    mountShareButton,
  };

  initTheme();
  document.addEventListener("DOMContentLoaded", () => {
    mountHeader();
    mountFooter();
    mountPartner();
    mountRelated();
    mountAnalytics();
  });
})();
