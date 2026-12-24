/* BitTools.cc — Free Branded PDF Invoice Generator (Auto-save, History, Tax/VAT, Fee Gross-Up) */
(function () {
  "use strict";
  const BT = window.BT;
  const $ = (id) => document.getElementById(id);
  const DRAFT_KEY = "bt_invoice_draft_v2";
  const HIST_KEY = "bt_invoice_history_v1";

  const DEFAULT_DATA = {
    from: "Your Studio LLC\n123 Market St, Suite 400\nhello@yourstudio.com",
    to: "Acme Client Inc.\n450 Mission St\nbilling@acmeclient.com",
    number: "INV-2027-001",
    po: "",
    taxId: "",
    date: new Date().toISOString().slice(0, 10),
    due: new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10),
    taxLabel: "Tax",
    taxPct: 0,
    discType: "flat",
    discount: 0,
    feeMode: "none",
    notes: "Thank you for your business! Pay via ACH/Bank transfer or card link provided by email. Late invoices after due date incur 1.5%/mo.",
    logo: "",
    items: [
      { desc: "Website Strategy & Design Sprint", qty: 1, rate: 1800 },
      { desc: "Responsive Landing Page Build", qty: 1, rate: 1200 },
    ],
  };

  function safeSet(key, val) {
    try {
      localStorage.setItem(key, JSON.stringify(val));
      return true;
    } catch {
      BT.toast("Browser storage is full — try a smaller logo image or clear saved invoices.");
      return false;
    }
  }

  function loadDraft() {
    try {
      const raw = localStorage.getItem(DRAFT_KEY) || localStorage.getItem("bt_invoice_draft_v1");
      if (raw) return { ...JSON.parse(JSON.stringify(DEFAULT_DATA)), ...JSON.parse(raw) };
    } catch {}
    return JSON.parse(JSON.stringify(DEFAULT_DATA));
  }

  function loadHistory() {
    try {
      const raw = localStorage.getItem(HIST_KEY);
      const arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch {
      return [];
    }
  }

  function nextInvoiceNumber(current, history) {
    const allNums = [current, ...history.map((h) => h.number || "")];
    let maxNum = 0;
    let prefix = "INV-2027-";
    let pad = 3;
    allNums.forEach((s) => {
      const m = String(s).match(/^(.*?)(\d+)$/);
      if (m) {
        const n = parseInt(m[2], 10);
        if (n >= maxNum) {
          maxNum = n;
          prefix = m[1];
          pad = Math.max(3, m[2].length);
        }
      }
    });
    return prefix + String(maxNum + 1).padStart(pad, "0");
  }

  function computeTotals(data) {
    const subtotal = data.items.reduce((s, it) => s + (Number(it.qty) || 0) * (Number(it.rate) || 0), 0);
    const rawDisc = Math.max(0, Number(data.discount) || 0);
    const disc = data.discType === "pct" ? Math.min(subtotal, subtotal * (rawDisc / 100)) : Math.min(subtotal, rawDisc);
    const taxable = Math.max(0, subtotal - disc);
    const tax = taxable * ((Number(data.taxPct) || 0) / 100);
    const baseTotal = taxable + tax;

    let procFee = 0;
    let feeLabel = "";
    const cur = BT.getCurrency();
    if (data.feeMode === "stripe_card") {
      const res = BT.FEES.stripe(baseTotal, "reverse", "card", false, false, false, cur);
      procFee = res.fee;
      feeLabel = `Card Processing Fee (${res.pct.toFixed(2)}%${res.fixed ? ` + ${BT.moneySimple(res.fixed)}` : ""})`;
    } else if (data.feeMode === "stripe_ach") {
      const res = BT.FEES.stripe(baseTotal, "reverse", "ach", false, false, false, cur);
      procFee = res.fee;
      feeLabel = `ACH Processing Fee (${res.pct.toFixed(2)}%${res.cap < Infinity ? ` cap ${BT.moneySimple(res.cap)}` : ""})`;
    } else if (data.feeMode === "paypal") {
      const res = BT.FEES.paypal(baseTotal, "reverse", "checkout", false, false, cur);
      procFee = res.fee;
      feeLabel = `PayPal Processing Fee (${res.pct.toFixed(2)}% + ${BT.moneySimple(res.fixed)})`;
    }

    const total = baseTotal + procFee;
    return { subtotal, disc, tax, procFee, feeLabel, total };
  }

  function init() {
    if (!$("inv-preview")) return;
    let data = loadDraft();

    function save() {
      safeSet(DRAFT_KEY, data);
    }

    function syncInputsFromData() {
      const map = [
        ["inv-from", "from"],
        ["inv-to", "to"],
        ["inv-num", "number"],
        ["inv-po", "po"],
        ["inv-taxid", "taxId"],
        ["inv-date", "date"],
        ["inv-due", "due"],
        ["inv-tax-label", "taxLabel"],
        ["inv-tax", "taxPct"],
        ["inv-disc-type", "discType"],
        ["inv-disc", "discount"],
        ["inv-fee-mode", "feeMode"],
        ["inv-notes", "notes"],
      ];
      map.forEach(([id, key]) => {
        const el = $(id);
        if (el) el.value = data[key] ?? "";
      });
    }

    function renderItemsEditor() {
      const host = $("inv-items-editor");
      host.innerHTML = data.items.map((it, i) => `
        <div class="inv-edit-row">
          <input type="text" value="${BT.esc(it.desc)}" data-idx="${i}" data-f="desc" placeholder="Description">
          <input type="number" step="0.5" min="0" value="${it.qty}" data-idx="${i}" data-f="qty" placeholder="Qty">
          <input type="number" step="0.01" min="0" value="${it.rate}" data-idx="${i}" data-f="rate" placeholder="Rate">
          <button type="button" class="icon-btn" data-del="${i}" title="Remove row">×</button>
        </div>
      `).join("");

      host.querySelectorAll("input").forEach((inp) => {
        inp.addEventListener("input", () => {
          const i = Number(inp.getAttribute("data-idx"));
          const f = inp.getAttribute("data-f");
          data.items[i][f] = f === "desc" ? inp.value : parseFloat(inp.value) || 0;
          save();
          renderPreview();
        });
      });
      host.querySelectorAll("[data-del]").forEach((btn) => {
        btn.addEventListener("click", () => {
          if (data.items.length <= 1) return;
          data.items.splice(Number(btn.getAttribute("data-del")), 1);
          save();
          renderItemsEditor();
          renderPreview();
        });
      });
    }

    function renderPreview() {
      const { subtotal, disc, tax, procFee, feeLabel, total } = computeTotals(data);
      const nl = (s) => BT.esc(s).replace(/\n/g, "<br>");
      const curNote = BT.getCurrency();
      if ($("inv-cur-pill")) $("inv-cur-pill").textContent = `Currency: ${curNote} (change in top bar)`;

      $("inv-preview").innerHTML = `
        <div class="inv-top">
          <div>
            ${data.logo ? `<img src="${data.logo}" alt="Business Logo" class="inv-logo-preview">` : ""}
            <div style="font-size:0.9rem;color:#334155;line-height:1.5;">${nl(data.from)}</div>
            ${data.taxId ? `<div style="font-size:0.8rem;color:#475569;margin-top:6px;"><strong>Tax ID:</strong> ${BT.esc(data.taxId)}</div>` : ""}
          </div>
          <div style="text-align:right;">
            <div style="font-size:1.75rem;font-weight:900;letter-spacing:-0.02em;">INVOICE</div>
            <div style="font-family:var(--font-mono);font-size:0.9rem;color:#334155;margin-top:4px;">#${BT.esc(data.number)}</div>
            ${data.po ? `<div style="font-size:0.82rem;color:#475569;margin-top:2px;">PO / Ref: <strong>${BT.esc(data.po)}</strong></div>` : ""}
            <div style="font-size:0.84rem;color:#475569;margin-top:6px;">
              Issued: <strong>${BT.esc(data.date)}</strong><br>
              Due: <strong>${BT.esc(data.due)}</strong>
            </div>
          </div>
        </div>

        <div style="margin-bottom:16px;">
          <div style="font-size:0.72rem;text-transform:uppercase;letter-spacing:0.06em;color:#64748b;font-weight:800;">Bill To</div>
          <div style="font-size:0.95rem;color:#0f172a;margin-top:4px;line-height:1.5;">${nl(data.to)}</div>
        </div>

        <table class="inv-items-table">
          <thead>
            <tr><th>Description</th><th class="r">Qty</th><th class="r">Rate</th><th class="r">Amount</th></tr>
          </thead>
          <tbody>
            ${data.items.map((it) => `
              <tr>
                <td>${BT.esc(it.desc)}</td>
                <td class="r">${it.qty}</td>
                <td class="r">${BT.money(it.rate)}</td>
                <td class="r"><strong>${BT.money((it.qty || 0) * (it.rate || 0))}</strong></td>
              </tr>
            `).join("")}
          </tbody>
        </table>

        <div class="inv-totals">
          <div><span>Subtotal</span><span>${BT.money(subtotal)}</span></div>
          ${disc > 0 ? `<div><span>Discount${data.discType === "pct" ? ` (${data.discount}%)` : ""}</span><span>-${BT.money(disc)}</span></div>` : ""}
          ${Number(data.taxPct) > 0 ? `<div><span>${BT.esc(data.taxLabel || "Tax")} (${data.taxPct}%)</span><span>${BT.money(tax)}</span></div>` : ""}
          ${procFee > 0 ? `<div><span>${BT.esc(feeLabel)}</span><span>${BT.money(procFee)}</span></div>` : ""}
          <div class="grand"><span>Total Due (${BT.esc(curNote)})</span><span>${BT.money(total)}</span></div>
        </div>

        ${data.notes ? `<div style="margin-top:26px;padding-top:14px;border-top:1px solid #e2e8f0;font-size:0.84rem;color:#475569;"><strong>Notes &amp; Payment Instructions:</strong><br>${nl(data.notes)}</div>` : ""}
      `;
    }

    function renderHistory() {
      const host = $("inv-history");
      if (!host) return;
      const list = loadHistory();
      if (!list.length) {
        host.innerHTML = `<p style="font-size:0.84rem;color:var(--text-subtle);margin:6px 0 0;">No saved invoices yet. Click <strong>Save to History</strong> to store drafts locally in your browser.</p>`;
        return;
      }
      host.innerHTML = list.map((h, i) => {
        const firstTo = (h.to || "").split("\n")[0] || "Client";
        const { total } = computeTotals(h);
        return `<div class="inv-hist-item">
          <div>
            <strong>#${BT.esc(h.number)}</strong> · ${BT.esc(firstTo)}
            <span style="color:var(--text-subtle);"> (${BT.esc(h.date || "")})</span>
          </div>
          <div class="btn-group">
            <span class="mono" style="font-weight:700;">${BT.money(total, h.savedCurrency || BT.getCurrency())}</span>
            <button type="button" class="btn btn-sm" data-load-hist="${i}">Load</button>
            <button type="button" class="icon-btn" data-del-hist="${i}" title="Delete">×</button>
          </div>
        </div>`;
      }).join("");

      host.querySelectorAll("[data-load-hist]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const item = loadHistory()[Number(btn.getAttribute("data-load-hist"))];
          if (!item) return;
          data = { ...JSON.parse(JSON.stringify(DEFAULT_DATA)), ...item };
          save();
          syncInputsFromData();
          renderItemsEditor();
          renderPreview();
          BT.toast(`Loaded #${data.number}`);
        });
      });
      host.querySelectorAll("[data-del-hist]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const arr = loadHistory();
          arr.splice(Number(btn.getAttribute("data-del-hist")), 1);
          safeSet(HIST_KEY, arr);
          renderHistory();
        });
      });
    }

    const bind = (id, key, isNum = false) => {
      const el = $(id);
      if (!el) return;
      el.addEventListener("input", () => {
        data[key] = isNum ? parseFloat(el.value) || 0 : el.value;
        save();
        renderPreview();
      });
      el.addEventListener("change", () => {
        data[key] = isNum ? parseFloat(el.value) || 0 : el.value;
        save();
        renderPreview();
      });
    };

    bind("inv-from", "from");
    bind("inv-to", "to");
    bind("inv-num", "number");
    bind("inv-po", "po");
    bind("inv-taxid", "taxId");
    bind("inv-date", "date");
    bind("inv-due", "due");
    bind("inv-tax-label", "taxLabel");
    bind("inv-tax", "taxPct", true);
    bind("inv-disc-type", "discType");
    bind("inv-disc", "discount", true);
    bind("inv-fee-mode", "feeMode");
    bind("inv-notes", "notes");

    $("inv-add").addEventListener("click", () => {
      data.items.push({ desc: "Additional Service / Item", qty: 1, rate: 100 });
      save();
      renderItemsEditor();
      renderPreview();
    });

    $("inv-save-hist")?.addEventListener("click", () => {
      const arr = loadHistory();
      const snapshot = { ...JSON.parse(JSON.stringify(data)), savedCurrency: BT.getCurrency(), savedAt: Date.now() };
      const idx = arr.findIndex((h) => h.number === data.number);
      if (idx >= 0) arr[idx] = snapshot;
      else arr.unshift(snapshot);
      if (arr.length > 30) arr.length = 30;
      if (safeSet(HIST_KEY, arr)) {
        renderHistory();
        BT.toast(`Saved #${data.number} to local history`);
      }
    });

    $("inv-new")?.addEventListener("click", () => {
      const arr = loadHistory();
      const newNum = nextInvoiceNumber(data.number, arr);
      data = {
        ...JSON.parse(JSON.stringify(data)),
        number: newNum,
        po: "",
        date: new Date().toISOString().slice(0, 10),
        due: new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10),
        items: [{ desc: "", qty: 1, rate: 0 }],
      };
      save();
      syncInputsFromData();
      renderItemsEditor();
      renderPreview();
      BT.toast(`Started new invoice #${newNum}`);
    });

    $("inv-logo").addEventListener("change", (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const allowed = ["image/png", "image/jpeg", "image/webp", "image/gif"];
      if (!allowed.includes(file.type)) {
        BT.toast("Please upload a PNG, JPG, WebP, or GIF logo.");
        return;
      }
      if (file.size > 400000) {
        BT.toast("Please pick a logo image under 400 KB.");
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        data.logo = String(reader.result);
        save();
        renderPreview();
      };
      reader.readAsDataURL(file);
    });

    $("inv-clear-logo").addEventListener("click", () => {
      data.logo = "";
      save();
      renderPreview();
    });

    $("inv-reset").addEventListener("click", () => {
      data = JSON.parse(JSON.stringify(DEFAULT_DATA));
      save();
      syncInputsFromData();
      renderItemsEditor();
      renderPreview();
      BT.toast("Invoice reset to sample draft");
    });

    $("inv-print").addEventListener("click", () => {
      const prevTitle = document.title;
      document.title = `Invoice-${String(data.number || "draft").replace(/[^a-zA-Z0-9_-]/g, "")}`;
      window.print();
      setTimeout(() => { document.title = prevTitle; }, 500);
      BT.track("InvoicePrint", { feeMode: data.feeMode });
    });

    window.addEventListener("bt:currency", () => {
      renderPreview();
      renderHistory();
    });

    syncInputsFromData();
    renderItemsEditor();
    renderPreview();
    renderHistory();
  }

  document.addEventListener("DOMContentLoaded", init);
})();
