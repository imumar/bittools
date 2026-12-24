/* BitTools.cc — Free Branded PDF Invoice Generator (Auto-save + Print-to-PDF) */
(function () {
  "use strict";
  const BT = window.BT;
  const $ = (id) => document.getElementById(id);
  const KEY = "bt_invoice_draft_v1";

  const DEFAULT_DATA = {
    from: "Your Studio LLC\n123 Market St, Suite 400\nhello@yourstudio.com",
    to: "Acme Client Inc.\n450 Mission St\nbilling@acmeclient.com",
    number: "INV-2026-001",
    date: new Date().toISOString().slice(0, 10),
    due: new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10),
    taxPct: 0,
    discount: 0,
    notes: "Thank you for your business! Pay via ACH/Bank or card link provided by email. Late invoices after due date incur 1.5%/mo.",
    logo: "",
    items: [
      { desc: "Website Strategy & Design Sprint", qty: 1, rate: 1800 },
      { desc: "Responsive Landing Page Build", qty: 1, rate: 1200 },
    ],
  };

  function loadDraft() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) return { ...DEFAULT_DATA, ...JSON.parse(raw) };
    } catch {}
    return JSON.parse(JSON.stringify(DEFAULT_DATA));
  }

  function init() {
    if (!$("inv-preview")) return;
    let data = loadDraft();

    function save() {
      try { localStorage.setItem(KEY, JSON.stringify(data)); } catch {}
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
      const subtotal = data.items.reduce((s, it) => s + (it.qty || 0) * (it.rate || 0), 0);
      const disc = Math.max(0, Number(data.discount) || 0);
      const taxable = Math.max(0, subtotal - disc);
      const tax = taxable * ((Number(data.taxPct) || 0) / 100);
      const total = taxable + tax;

      const nl = (s) => BT.esc(s).replace(/\n/g, "<br>");
      $("inv-preview").innerHTML = `
        <div class="inv-top">
          <div>
            ${data.logo ? `<img src="${data.logo}" alt="Logo" class="inv-logo-preview">` : ""}
            <div style="font-size:0.9rem;color:#334155;line-height:1.5;">${nl(data.from)}</div>
          </div>
          <div style="text-align:right;">
            <div style="font-size:1.75rem;font-weight:900;letter-spacing:-0.02em;">INVOICE</div>
            <div style="font-family:var(--font-mono);font-size:0.9rem;color:#334155;margin-top:4px;">#${BT.esc(data.number)}</div>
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
          ${disc > 0 ? `<div><span>Discount</span><span>-${BT.money(disc)}</span></div>` : ""}
          ${Number(data.taxPct) > 0 ? `<div><span>Tax (${data.taxPct}%)</span><span>${BT.money(tax)}</span></div>` : ""}
          <div class="grand"><span>Total Due</span><span>${BT.money(total)}</span></div>
        </div>

        ${data.notes ? `<div style="margin-top:26px;padding-top:14px;border-top:1px solid #e2e8f0;font-size:0.84rem;color:#475569;"><strong>Notes &amp; Payment Instructions:</strong><br>${nl(data.notes)}</div>` : ""}
      `;
    }

    // Bind scalar fields
    const bind = (id, key, isNum = false) => {
      const el = $(id);
      if (!el) return;
      el.value = data[key];
      el.addEventListener("input", () => {
        data[key] = isNum ? parseFloat(el.value) || 0 : el.value;
        save();
        renderPreview();
      });
    };
    bind("inv-from", "from");
    bind("inv-to", "to");
    bind("inv-num", "number");
    bind("inv-date", "date");
    bind("inv-due", "due");
    bind("inv-tax", "taxPct", true);
    bind("inv-disc", "discount", true);
    bind("inv-notes", "notes");

    $("inv-add").addEventListener("click", () => {
      data.items.push({ desc: "Additional Service / Item", qty: 1, rate: 100 });
      save();
      renderItemsEditor();
      renderPreview();
    });

    $("inv-logo").addEventListener("change", (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      if (file.size > 500000) {
        BT.toast("Please pick a logo image under 500 KB");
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
      location.reload();
    });

    $("inv-print").addEventListener("click", () => window.print());
    window.addEventListener("bt:currency", renderPreview);

    renderItemsEditor();
    renderPreview();
  }

  document.addEventListener("DOMContentLoaded", init);
})();
