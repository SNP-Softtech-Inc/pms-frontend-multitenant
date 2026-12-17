// Templates → Invoices → Preview (v1.114.0): what invoice-backend's
// POST /invoice/preview needs to draw an invoice TEMPLATE with the one invoice
// design (PMS-116) - the same shape CreateInvoiceDrawer sends, with no account
// (a template has no client yet). Blank rows are left out.
const money = (v) => {
  const n = parseFloat(String(v ?? "").replace(/[$,]/g, ""));
  return Number.isFinite(n) ? n : 0;
};

const num = (v) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};

export const templatePreviewPayload = ({ rows = [], description = "", subtotal = 0, taxRate = 0, taxTotal = 0, totalAmount = 0 } = {}) => ({
  account: "",
  description: description || "",
  lineItems: rows
    .filter((row) => row && String(row.productName || "").trim())
    .map((row) => ({
      productorService: row.productName,
      description: row.description || "",
      rate: money(row.rate),
      quantity: Math.max(1, parseInt(row.qty, 10) || 1),
      amount: money(row.amount),
      tax: row.tax === true || row.tax === "true",
    })),
  summary: { subtotal: num(subtotal), taxRate: num(taxRate), taxTotal: num(taxTotal), total: num(totalAmount) },
});
