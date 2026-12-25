/* BitTools.cc — Bulk CSV Order & SKU Fee Auditor (100% Client-Side) */
(function () {
  "use strict";
  const BT = window.BT;
  const $ = (id) => document.getElementById(id);

  const SAMPLE_CSV = `SKU,Product Name,Sale Price,Shipping Charged,COGS,Shipping Cost,Qty Sold
MUG-01,Ceramic Coffee Mug,24.00,5.00,9.50,5.80,140
CND-02,Soy Lavender Candle,32.00,4.50,7.50,5.10,95
KEY-03,Custom Acrylic Keychain,8.50,0.00,3.80,4.10,210
WAL-04,Full-Grain Leather Wallet,54.00,0.00,14.00,4.30,68
PRT-05,Framed Pet Portrait,72.00,9.00,19.00,7.90,42
TOT-06,Printed Cotton Tote,18.00,0.00,8.20,4.85,120
RNG-07,Sterling Silver Ring,88.00,0.00,26.00,4.60,34
STK-08,Holographic Sticker Pack,11.00,0.00,2.40,1.60,310
MAT-09,Wool Felt Desk Mat,58.00,7.00,21.00,8.50,55
TUM-10,Engraved 30oz Tumbler,36.00,0.00,13.50,6.20,84
PLW-11,Linen Throw Pillow Cover,29.00,5.00,11.00,4.90,76
BOX-12,Holiday Gift Box Set,48.00,8.00,28.50,7.40,29`;

  function parseCSV(text) {
    const rows = [];
    let cur = [], field = "", inQ = false;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (inQ) {
        if (ch === '"' && text[i + 1] === '"') { field += '"'; i++; }
        else if (ch === '"') inQ = false;
        else field += ch;
      } else {
        if (ch === '"') inQ = true;
        else if (ch === ",") { cur.push(field.trim()); field = ""; }
        else if (ch === "\n" || ch === "\r") {
          if (ch === "\r" && text[i + 1] === "\n") i++;
          cur.push(field.trim());
          if (cur.some((v) => v !== "")) rows.push(cur);
          cur = []; field = "";
        } else field += ch;
      }
    }
    cur.push(field.trim());
    if (cur.some((v) => v !== "")) rows.push(cur);
    return rows;
  }

  function cleanNum(v) {
    const n = parseFloat(String(v || "").replace(/[^0-9.\-]/g, ""));
    return Number.isFinite(n) ? n : 0;
  }

  function detectCol(headers, patterns, fallback) {
    const low = headers.map((h) => h.toLowerCase());
    for (const pat of patterns) {
      const idx = low.findIndex((h) => pat.test(h));
      if (idx !== -1) return idx;
    }
    return fallback;
  }

  function platformFee(plat, price, shipChg, taxPct, fbaEst) {
    const tax = (price + shipChg) * (taxPct / 100);
    if (plat === "etsy") return BT.FEES.etsy(price, shipChg, tax, 0).total;
    if (plat === "etsy_ad") return BT.FEES.etsy(price, shipChg, tax, 15).total;
    if (plat === "shopify") return BT.FEES.shopify(price, shipChg, 2.9, 0.3).total;
    if (plat === "amazon") return BT.FEES.amazon(price, shipChg, 15, fbaEst).total;
    if (plat === "ebay") return BT.FEES.ebay(price, shipChg, tax, 13.6).total;
    if (plat === "tiktok") return BT.FEES.tiktok(price, shipChg, 6, 15).totalFees;
    return 0;
  }

  function init() {
    if (!$("ba-tbody")) return;
    let headers = [];
    let dataRows = [];
    let lastReport = [];

    const mapIds = ["ba-col-name", "ba-col-price", "ba-col-shipchg", "ba-col-cogs", "ba-col-shipcost", "ba-col-qty"];

    function fillSelectors() {
      const opts = `<option value="-1">— None / $0 —</option>` +
        headers.map((h, i) => `<option value="${i}">${BT.esc(h || `Column ${i + 1}`)}</option>`).join("");
      mapIds.forEach((id) => { $(id).innerHTML = opts; });

      $("ba-col-name").value = String(detectCol(headers, [/name|title|item|product|sku/], 0));
      $("ba-col-price").value = String(detectCol(headers, [/sale.?price|item.?price|^price$|unit.?price|amount|total/], Math.min(2, headers.length - 1)));
      $("ba-col-shipchg").value = String(detectCol(headers, [/ship.*charg|shipping.*paid|buyer.*ship/], -1));
      $("ba-col-cogs").value = String(detectCol(headers, [/cogs|unit.?cost|product.?cost|^cost$/], -1));
      $("ba-col-shipcost").value = String(detectCol(headers, [/ship.*cost|label.*cost|fulfill/], -1));
      $("ba-col-qty").value = String(detectCol(headers, [/qty|quantity|orders|units|sold/], -1));
    }

    function loadText(csvText) {
      const parsed = parseCSV(csvText);
      if (parsed.length < 2) {
        $("ba-kpis").innerHTML = `<div class="kpi"><div class="k">Error</div><div class="v" style="color:var(--rose)">Need header + 1 row</div></div>`;
        $("ba-tbody").innerHTML = "";
        return;
      }
      headers = parsed[0];
      dataRows = parsed.slice(1);
      fillSelectors();
      audit();
    }

    function audit() {
      if (!dataRows.length) return;
      const plat = $("ba-plat").value;
      const taxPct = Math.max(0, parseFloat($("ba-tax").value) || 0);
      const fbaEst = Math.max(0, parseFloat($("ba-fba").value) || 4.75);
      const iName = Number($("ba-col-name").value);
      const iPrice = Number($("ba-col-price").value);
      const iShipChg = Number($("ba-col-shipchg").value);
      const iCogs = Number($("ba-col-cogs").value);
      const iShipCost = Number($("ba-col-shipcost").value);
      const iQty = Number($("ba-col-qty").value);

      let totRev = 0, totFees = 0, totNet = 0, totShopFees = 0;
      let lossCount = 0, thinCount = 0;

      lastReport = dataRows.map((r) => {
        const name = iName >= 0 ? (r[iName] || "Unnamed SKU") : "SKU";
        const price = iPrice >= 0 ? cleanNum(r[iPrice]) : 0;
        const shipChg = iShipChg >= 0 ? cleanNum(r[iShipChg]) : 0;
        const cogs = iCogs >= 0 ? cleanNum(r[iCogs]) : 0;
        const shipCost = iShipCost >= 0 ? cleanNum(r[iShipCost]) : 0;
        const qty = Math.max(1, iQty >= 0 ? cleanNum(r[iQty]) || 1 : 1);

        const revUnit = price + shipChg;
        const feeUnit = platformFee(plat, price, shipChg, taxPct, fbaEst);
        const shopFeeUnit = platformFee("shopify", price, shipChg, taxPct, fbaEst);
        const costUnit = plat === "amazon" ? cogs : (cogs + shipCost);
        const netUnit = revUnit - feeUnit - costUnit;
        const margin = revUnit > 0 ? (netUnit / revUnit) * 100 : 0;
        const netTotal = netUnit * qty;

        if (netUnit < 0) lossCount++;
        else if (margin < 15) thinCount++;

        totRev += revUnit * qty;
        totFees += feeUnit * qty;
        totShopFees += shopFeeUnit * qty;
        totNet += netTotal;

        const status = netUnit < 0 ? "LOSS" : margin < 15 ? "THIN" : "HEALTHY";
        const badgeColor = netUnit < 0 ? "background:var(--rose-dim);color:var(--rose)" : margin < 15 ? "background:var(--amber-dim);color:var(--amber)" : "background:var(--accent-dim);color:var(--accent-strong)";
        const candidates = [
          ["Shopify", revUnit - shopFeeUnit - cogs - shipCost],
          ["Etsy", revUnit - platformFee("etsy", price, shipChg, taxPct, fbaEst) - cogs - shipCost],
          ["eBay", revUnit - platformFee("ebay", price, shipChg, taxPct, fbaEst) - cogs - shipCost],
        ].sort((a, b) => b[1] - a[1]);

        return { name, qty, revUnit, feeUnit, costUnit, netUnit, margin, netTotal, status, badgeColor, best: candidates[0][0] };
      });

      // Worst margins first so leaks jump out immediately!
      lastReport.sort((a, b) => a.margin - b.margin);

      const shopifySavings = totFees - totShopFees;
      $("ba-kpis").innerHTML = `
        <div class="kpi"><div class="k">Total Revenue</div><div class="v">${BT.money(totRev)}</div></div>
        <div class="kpi"><div class="k">Total Platform Fees</div><div class="v" style="color:var(--rose)">-${BT.money(totFees)}</div></div>
        <div class="kpi"><div class="k">Total Net Profit</div><div class="v" style="color:${totNet < 0 ? "var(--rose)" : "var(--accent-strong)"}">${BT.money(totNet)}</div></div>
        <div class="kpi"><div class="k">SKUs Losing / Thin</div><div class="v" style="color:${lossCount ? "var(--rose)" : "var(--amber)"}">${lossCount} loss · ${thinCount} thin</div></div>
        <div class="kpi"><div class="k">Fee Delta vs Shopify</div><div class="v" style="color:var(--accent-strong)">${shopifySavings >= 0 ? "+" : ""}${BT.money(shopifySavings)}</div></div>
      `;

      $("ba-tbody").innerHTML = lastReport.map((it) => `
        <tr>
          <td><strong>${BT.esc(it.name)}</strong></td>
          <td class="num">${it.qty}</td>
          <td class="num">${BT.money(it.revUnit)}</td>
          <td class="num" style="color:var(--rose)">-${BT.money(it.feeUnit)}</td>
          <td class="num">${BT.money(it.costUnit)}</td>
          <td class="num" style="color:${it.netUnit < 0 ? "var(--rose)" : "var(--accent-strong)"}">${BT.money(it.netUnit)}</td>
          <td class="num">${BT.pct(it.margin)}</td>
          <td class="num">${BT.money(it.netTotal)}</td>
          <td><span style="padding:3px 8px;border-radius:999px;font-size:0.72rem;font-weight:800;${it.badgeColor}">${it.status}</span></td>
          <td>${BT.esc(it.best)}</td>
        </tr>
      `).join("");

      const summaryEl = $("ba-summary");
      if (lossCount > 0) {
        summaryEl.style.background = "var(--rose-dim)";
        summaryEl.style.borderColor = "var(--rose)";
        summaryEl.style.color = "var(--rose)";
        summaryEl.textContent = `Audit alert: ${lossCount} SKU${lossCount === 1 ? "" : "s"} lose money on every sale under current fees (${thinCount} more below 15% margin). Fix pricing or move repeat buyers to a lower-fee checkout.`;
      } else {
        summaryEl.style.background = "var(--accent-dim)";
        summaryEl.style.borderColor = "var(--accent-border)";
        summaryEl.style.color = "var(--accent-strong)";
        summaryEl.textContent = `All ${lastReport.length} SKUs are profitable (${thinCount} under 15% margin). Estimated fee difference vs. Shopify Basic: ${BT.money(shopifySavings)} across this dataset.`;
      }
    }

    $("ba-file").addEventListener("change", (e) => {
      const f = e.target.files?.[0];
      if (!f) return;
      const r = new FileReader();
      r.onload = () => { $("ba-paste").value = String(r.result); loadText(String(r.result)); };
      r.readAsText(f);
    });
    $("ba-sample").addEventListener("click", () => {
      $("ba-paste").value = SAMPLE_CSV;
      loadText(SAMPLE_CSV);
      BT.toast("Loaded 12 sample store SKUs");
    });
    $("ba-paste").addEventListener("input", () => loadText($("ba-paste").value));
    $("ba-export").addEventListener("click", () => {
      if (!lastReport.length) return;
      const hdr = "SKU/Name,Qty,Revenue/Unit,Fee/Unit,Cost/Unit,Net Profit/Unit,Margin %,Total Net,Status,Best Platform";
      const lines = lastReport.map((r) => `"${r.name.replace(/"/g, '""')}",${r.qty},${r.revUnit.toFixed(2)},${r.feeUnit.toFixed(2)},${r.costUnit.toFixed(2)},${r.netUnit.toFixed(2)},${r.margin.toFixed(1)},${r.netTotal.toFixed(2)},${r.status},${r.best}`);
      const blob = new Blob([[hdr, ...lines].join("\n")], { type: "text/csv" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "bittools-audited-margins.csv";
      a.click();
      BT.toast("Exported audited profit CSV!");
    });
    [...mapIds, "ba-plat", "ba-tax", "ba-fba"].forEach((id) => {
      $(id).addEventListener("change", audit);
      $(id).addEventListener("input", audit);
    });
    window.addEventListener("bt:currency", audit);

    // Preload demo so page delivers instant value on first load!
    $("ba-paste").value = SAMPLE_CSV;
    loadText(SAMPLE_CSV);
  }

  document.addEventListener("DOMContentLoaded", init);
})();
