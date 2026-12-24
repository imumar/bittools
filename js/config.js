/**
 * BitTools.cc — Single-File Revenue, Affiliate & Analytics Config
 * ---------------------------------------------------------------------------
 * Update ONLY this file to plug in your Gumroad/LemonSqueezy checkout link
 * and instant-approval recurring affiliate URLs. Zero approvals required.
 * Everything safely routes to internal /toolkit/ until you add your own links.
 */
window.BITTOOLS_CONFIG = {
  siteUrl: "https://bittools.cc",
  siteName: "BitTools.cc",
  contactEmail: "contact@bittools.cc",

  // 1. Optional cookieless analytics (Cloudflare Web Analytics or Plausible)
  analytics: {
    cloudflareToken: "",
    plausibleDomain: "",
  },

  // 2. Self-Serve Digital Product Checkout (Gumroad, LemonSqueezy, or Stripe Payment Link)
  // Recommended: create a $29 bundle on Gumroad/LemonSqueezy (handles VAT & delivery automatically)
  toolkitProduct: {
    priceLabel: "$29 one-time",
    checkoutUrl: "/toolkit/", // Replace with https://yourstore.lemonsqueezy.com/buy/...
    ctaLabel: "Get the $29 Pro Pack →",
    name: "Seller & Freelancer Profit + Invoice Pack",
  },

  // 3. Instant-Approval / High-Commission Partner Links (no traffic minimum needed!)
  // Replace `url` with your real tracking link and set `isAffiliate: true` to mark rel="sponsored".
  partners: {
    shopify: {
      name: "Shopify",
      badge: "Lower Platform Fees",
      title: "Keep more profit per order with your own storefront",
      desc: "Compare paying 11–15% marketplace fees on Etsy/eBay vs. flat 2.9% + $0.30 card rates on your own brand store.",
      cta: "Compare Shopify Plans",
      url: "/compare/etsy-vs-shopify/", // Replace with your Shopify Partner affiliate link
      isAffiliate: false,
    },
    accounting: {
      name: "SparkReceipt",
      badge: "Expense & Tax Automation",
      title: "Stop losing tax deductions in messy receipts",
      desc: "Auto-scan receipts, track COGS, shipping, and software expenses in seconds for freelancers and online sellers.",
      cta: "Explore Receipt Tracking",
      url: "/toolkit/#recommended", // Replace with your Tolt/SparkReceipt 60% recurring link
      isAffiliate: false,
    },
    funnels: {
      name: "Systeme.io",
      badge: "Email & Digital Store",
      title: "Sell digital products, bundles & email lists without extra fees",
      desc: "Build checkout pages, automated follow-ups, and landing pages to turn one-time buyers into repeat customers.",
      cta: "See All-in-One Option",
      url: "/toolkit/#recommended", // Replace with your Systeme.io 60% lifetime recurring link
      isAffiliate: false,
    },
    seo: {
      name: "SE Ranking",
      badge: "Organic Store Traffic",
      title: "Rank your product pages without paying marketplace ad fees",
      desc: "Research buyer keywords, audit store pages, and reduce dependence on paid ads and Etsy Offsite Ads.",
      cta: "Explore SEO Stack",
      url: "/toolkit/#recommended", // Replace with your SE Ranking 30% lifetime recurring link
      isAffiliate: false,
    },
    payments: {
      name: "Pro Billing Pack",
      badge: "Get Paid Faster",
      title: "Upgrade your PDF invoices with automated client contracts",
      desc: "Grab 12 editable invoice, proposal, late-fee reminder, and scope-of-work templates + profit tracker sheet.",
      cta: "View $29 Bundle",
      url: "/toolkit/",
      isAffiliate: false,
    },
  },
};
