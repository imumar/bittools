/**
 * BitTools.cc — Shared Runtime (Nav, Currency Switcher, Theme, Partner CTAs,
 * Related Tools, Toast, Analytics). 100% client-side, zero login walls.
 */
(function () {
  "use strict";

  const CURRENCIES = {
    USD: { symbol: "$", code: "USD", label: "USD ($)" },
    EUR: { symbol: "€", code: "EUR", label: "EUR (€)" },
    GBP: { symbol: "£", code: "GBP", label: "GBP (£)" },
    CAD: { symbol: "CA$", code: "CAD", label: "CAD ($)" },
    AUD: { symbol: "A$", code: "AUD", label: "AUD ($)" },
    INR: { symbol: "₹", code: "INR", label: "INR (₹)" },
  };

  const TOOLS = [
    {
      slug: "etsy-fee-calculator",
      path: "/etsy-fee-calculator/",
      name: "Etsy Fee & Profit Calculator",
      short: "Etsy Fees",
      cat: "market",
      tag: "Marketplace",
      desc: "Exact 2026 listing ($0.20), 6.5% transaction, 3%+$0.25 processing (incl. tax), and Offsite Ads (12%/15%) calculator.",
    },
    {
      slug: "shopify-fee-calculator",
      path: "/shopify-fee-calculator/",
      name: "Shopify Fee & Margin Calculator",
      short: "Shopify Fees",
      cat: "market",
      tag: "Marketplace",
      desc: "Compare Basic, Grow, and Advanced plan rates, international fees, and break-even order volume vs. Etsy.",
    },
    {
      slug: "amazon-fba-calculator",
      path: "/amazon-fba-calculator/",
      name: "Amazon FBA Profit Calculator",
      short: "Amazon FBA",
      cat: "market",
      tag: "Marketplace",
      desc: "Calculate referral fees (8%–17%), $0.30 minimum, FBA pick/pack, ad ACOS %, ROI %, and unit profit margin.",
    },
    {
      slug: "ebay-fee-calculator",
      path: "/ebay-fee-calculator/",
      name: "eBay Seller Fee Calculator",
      short: "eBay Fees",
      cat: "market",
      tag: "Marketplace",
      desc: "Final Value Fee (w/ $7,500 threshold drop), $0.30/$0.40 per-order fee, promoted listing %, and sales tax basis.",
    },
    {
      slug: "tiktok-shop-fee-calculator",
      path: "/tiktok-shop-fee-calculator/",
      name: "TikTok Shop Fee Calculator",
      short: "TikTok Shop",
      cat: "market",
      tag: "Marketplace",
      desc: "5%–6% commission, creator affiliate cut slider, FBT fulfillment, and 1,000-unit profit projection.",
    },
    {
      slug: "stripe-fee-calculator",
      path: "/stripe-fee-calculator/",
      name: "Stripe Fee & Reverse Calculator",
      short: "Stripe Fees",
      cat: "pay",
      tag: "Payments",
      desc: "Forward & reverse gross-up calculator for 2.9%+$0.30 cards, +1.5% international, currency conversion & ACH.",
    },
    {
      slug: "paypal-fee-calculator",
      path: "/paypal-fee-calculator/",
      name: "PayPal Fee & Reverse Calculator",
      short: "PayPal Fees",
      cat: "pay",
      tag: "Payments",
      desc: "Checkout/Venmo (3.49%+$0.49), standard cards (2.99%+$0.49), cross-border fees, plus side-by-side vs. Stripe.",
    },
    {
      slug: "invoice-generator",
      path: "/invoice-generator/",
      name: "Free Branded PDF Invoice Generator",
      short: "PDF Invoice",
      cat: "biz",
      tag: "Freelance",
      desc: "Build clean, auto-saved invoices with logo upload, tax, discounts, and one-click Print / Save PDF — no signup.",
    },
    {
      slug: "freelance-rate-calculator",
      path: "/freelance-rate-calculator/",
      name: "Freelance Rate & Retainer Calculator",
      short: "Rate Calculator",
      cat: "biz",
      tag: "Freelance",
      desc: "Reverse-engineer your true minimum hourly, day, and retainer rate after taxes, overhead, and Stripe/PayPal fees.",
    },
    {
      slug: "compare/etsy-vs-shopify",
      path: "/compare/etsy-vs-shopify/",
      name: "Etsy vs. Shopify Fee Comparison",
      short: "Etsy vs Shopify",
      cat: "market",
      tag: "Comparison",
      desc: "Interactive break-even simulator showing the exact monthly sales volume where Shopify saves you thousands.",
    },
  ];

  // Shared 2026 Marketplace Fee Models (single source of truth!)
  const FEES = {
    etsy(price, ship, tax, offsitePct = 0) {
      const listing = 0.2;
      const tx = (price + ship) * 0.065;
      const proc = (price + ship + tax) * 0.03 + 0.25;
      const offsite = Math.min(100, (price + ship) * (offsitePct / 100));
      return listing + tx + proc + offsite;
    },
    shopify(price, ship, ratePct = 2.9, fixed = 0.3, intl = false, thirdPartyPct = 0) {
      const gross = price + ship;
      const pct = ratePct + (intl ? 1.0 : 0) + thirdPartyPct;
      return gross * (pct / 100) + fixed;
    },
    amazon(price, ship, refPct = 15, fba = 4.5, perItem = 0) {
      const gross = price + ship;
      const ref = Math.max(0.3, gross * (refPct / 100));
      return ref + fba + perItem;
    },
    ebay(price, ship, tax, fvfPct = 13.6, adPct = 0) {
      const grossWithTax = price + ship + tax;
      const over = Math.max(0, grossWithTax - 7500);
      const base = Math.min(grossWithTax, 7500);
      const fvf = base * (fvfPct / 100) + over * 0.0235;
      const fixed = grossWithTax <= 10 ? 0.3 : 0.4;
      const ad = grossWithTax * (adPct / 100);
      return fvf + fixed + ad;
    },
    tiktok(price, ship, refPct = 6, affiliatePct = 10) {
      const gross = price + ship;
      return gross * ((refPct + affiliatePct) / 100);
    },
  };

  const CFG = window.BITTOOLS_CONFIG || {};

  function getCurrency() {
    const saved = localStorage.getItem("bt_currency") || "USD";
    return CURRENCIES[saved] ? saved : "USD";
  }

  function setCurrency(code) {
    if (!CURRENCIES[code]) return;
    localStorage.setItem("bt_currency", code);
    window.dispatchEvent(new CustomEvent("bt:currency", { detail: code }));
  }

  function money(val) {
    const c = CURRENCIES[getCurrency()];
    const n = Number(val) || 0;
    const sign = n < 0 ? "-" : "";
    const abs = Math.abs(n).toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
    return `${sign}${c.symbol}${abs}`;
  }

  function getSym() {
    return CURRENCIES[getCurrency()].symbol;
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
    toastTimer = setTimeout(() => el.classList.remove("show"), 2000);
  }

  function esc(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  function getSlug() {
    return location.pathname.replace(/\/index\.html$/, "/").replace(/^\/|\/$/g, "") || "home";
  }

  function mountHeader() {
    const host = document.getElementById("bt-header");
    if (!host) return;
    const active = getSlug();
    const links = [
      { href: "/etsy-fee-calculator/", label: "Etsy", slug: "etsy-fee-calculator" },
      { href: "/shopify-fee-calculator/", label: "Shopify", slug: "shopify-fee-calculator" },
      { href: "/amazon-fba-calculator/", label: "Amazon", slug: "amazon-fba-calculator" },
      { href: "/stripe-fee-calculator/", label: "Stripe", slug: "stripe-fee-calculator" },
      { href: "/invoice-generator/", label: "PDF Invoice", slug: "invoice-generator" },
      { href: "/compare/etsy-vs-shopify/", label: "Compare", slug: "compare/etsy-vs-shopify" },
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
        </nav>
        <div class="topbar-actions">
          <select id="bt-curr" class="curr-select" aria-label="Select currency">
            ${Object.values(CURRENCIES).map((c) => `<option value="${c.code}" ${c.code === getCurrency() ? "selected" : ""}>${c.label}</option>`).join("")}
          </select>
          <button type="button" class="icon-btn" id="bt-theme" aria-label="Toggle theme" title="Light / Dark mode">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>
          </button>
          <a href="${esc(CFG.toolkitProduct?.checkoutUrl || "/toolkit/")}" class="btn-pack">Pro Pack ($29)</a>
        </div>
      </div>
    `;
    document.getElementById("bt-theme")?.addEventListener("click", toggleTheme);
    document.getElementById("bt-curr")?.addEventListener("change", (e) => setCurrency(e.target.value));
  }

  function mountFooter() {
    const host = document.getElementById("bt-footer");
    if (!host) return;
    host.innerHTML = `
      <div class="container footer-inner">
        <div>
          <strong>BitTools.cc</strong> — Free Seller Fee, Profit &amp; Invoice Calculators. Updated for 2026 rates.
        </div>
        <div class="footer-links">
          <a href="/">All Calculators</a>
          <a href="/compare/etsy-vs-shopify/">Etsy vs Shopify</a>
          <a href="/invoice-generator/">PDF Invoice</a>
          <a href="/toolkit/">Pro Pack</a>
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
        <a href="${esc(p.url)}" class="btn btn-primary"${rel}>${esc(p.cta)} →</a>
      </div>
    `;
  }

  function mountRelated() {
    const host = document.getElementById("bt-related");
    if (!host) return;
    const active = getSlug();
    const list = TOOLS.filter((t) => t.slug !== active).slice(0, 6);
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
      s.src = "https://plausible.io/js/script.js";
      document.head.appendChild(s);
    }
    if (CFG.analytics?.cloudflareToken) {
      const s = document.createElement("script");
      s.defer = true;
      s.src = "https://static.cloudflareinsights.com/beacon.min.js";
      s.setAttribute("data-cf-beacon", JSON.stringify({ token: CFG.analytics.cloudflareToken }));
      document.head.appendChild(s);
    }
  }

  window.BT = { TOOLS, FEES, money, pct, getSym, getCurrency, toast, esc };

  initTheme();
  document.addEventListener("DOMContentLoaded", () => {
    mountHeader();
    mountFooter();
    mountPartner();
    mountRelated();
    mountAnalytics();
  });
})();
