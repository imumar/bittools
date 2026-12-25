/**
 * BitTools.cc — Single-File Revenue, Affiliate & Analytics Config
 * ---------------------------------------------------------------------------
 * Update ONLY this file to plug in your Gumroad/LemonSqueezy checkout link,
 * analytics token, and affiliate URLs. Outbound clicks emit analytics events
 * automatically when Plausible is configured.
 */
window.BITTOOLS_CONFIG = {
  siteUrl: "https://bittools.cc",
  siteName: "BitTools.cc",
  contactEmail: "contact@bittools.cc",
  feeScheduleYear: "2027",
  lastVerified: "December 2026",

  // 1. Optional cookieless analytics (Cloudflare Web Analytics or Plausible)
  analytics: {
    cloudflareToken: "5dd6f0f82b95496d98703a1d05aa48e3",
    plausibleDomain: "",
  },

  // 2. Self-Serve Digital Product Checkout (Gumroad, LemonSqueezy, or Stripe Payment Link)
  toolkitProduct: {
    priceLabel: "$29 one-time",
    checkoutUrl: "https://lonewolf85.gumroad.com/l/bittools-pro",
    ctaLabel: "Get the $29 Pro Pack →",
    name: "BitTools Pro Seller & Freelancer Pack (2027)",
  },

  // 3. Contextual Partner Links
  // Replace placeholder internal URLs with live affiliate links & set isAffiliate: true.
  partners: {
    shopify: {
      name: "Shopify",
      badge: "Lower Platform Fees",
      title: "Keep more profit per order with your own storefront",
      desc: "Compare paying 10–25% marketplace fees on Etsy/eBay vs. flat 2.9% + $0.30 card rates on your own brand store (plus factor in your own traffic cost).",
      cta: "Compare Shopify Plans",
      url: "/compare/etsy-vs-shopify/", // Replace with Shopify Affiliate link (Impact) once approved
      isAffiliate: false,
    },
    accounting: {
      name: "SparkReceipt",
      badge: "Expense & Tax Automation",
      title: "Stop losing tax deductions in messy receipts",
      desc: "Auto-scan receipts, track COGS, shipping, and software expenses in seconds for freelancers and online sellers.",
      cta: "Try SparkReceipt Free",
      url: "https://sparkreceipt.com/?ref=mohammad",
      isAffiliate: true,
    },
    funnels: {
      name: "Systeme.io",
      badge: "Email & Digital Store",
      title: "Turn one-time buyers into repeat customers you own",
      desc: "Build checkout pages, automated email follow-ups, and digital bundles without extra marketplace transaction fees.",
      cta: "Try Systeme.io Free",
      url: "https://systeme.io/?sa=sa0289526388b31eb1eea2925a1958a941c965e591",
      isAffiliate: true,
    },
    seo: {
      name: "SE Ranking",
      badge: "Organic Store Traffic",
      title: "Rank your product pages without paying marketplace ad fees",
      desc: "Research buyer keywords, audit store pages, and reduce dependence on paid ads and Etsy Offsite Ads.",
      cta: "Explore SEO Stack",
      url: "/toolkit/#recommended", // Replace with SE Ranking 30% lifetime recurring link
      isAffiliate: false,
    },
    payments: {
      name: "Pro Billing Pack",
      badge: "Get Paid Faster",
      title: "Upgrade your PDF invoices with editable client contracts",
      desc: "Get 5 Print-to-PDF HTML templates (Invoice, 3-Tier Proposal, Retainer, SOW Contract, Change Order), 2 formula CSV sheets, offline SKU dashboard & 5 late-payment emails.",
      cta: "See What's Inside ($29)",
      url: "/toolkit/",
      isAffiliate: false,
    },
  },
};
