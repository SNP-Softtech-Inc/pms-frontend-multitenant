// Templates → Invoices → Preview (v1.114.0).
//
// Reported 2026-12-17: the invoice TEMPLATE preview still showed the old
// invoice design. PMS-116 moved the account invoice preview, the client view,
// email, print and download to the one server template; this drawer was left
// on its own copy. With REACT_APP_INVOICE_RENDERER=new it now asks
// invoice-backend for the same template (POST /invoice/preview, no account).
import React from "react";
import { render, screen, waitFor, fireEvent } from "@testing-library/react";

jest.mock("../../../services/api", () => ({
  invoiceAPI: { previewInvoiceHtml: jest.fn() },
}));

const { invoiceAPI } = require("../../../services/api");
const PreviewDrawer = require("./PreviewDrawer").default;
const { templatePreviewPayload } = require("./templatePreview");

const ROWS = [
  { productName: "1040 Federal", description: "Individual return", rate: "$80.00", qty: "2", amount: "$160.00", tax: true },
  { productName: "", description: "", rate: "$0.00", qty: "1", amount: "$0.00", tax: false },
];

const ENV = process.env.REACT_APP_INVOICE_RENDERER;
afterEach(() => {
  process.env.REACT_APP_INVOICE_RENDERER = ENV;
  jest.clearAllMocks();
});

describe("templatePreviewPayload", () => {
  test("the template's lines and totals, in the shape the server preview reads; no account", () => {
    const payload = templatePreviewPayload({
      rows: ROWS,
      description: "Tax season",
      subtotal: 160,
      taxRate: 5,
      taxTotal: 8,
      totalAmount: 168,
    });

    expect(payload).toEqual({
      account: "",
      description: "Tax season",
      lineItems: [{ productorService: "1040 Federal", description: "Individual return", rate: 80, quantity: 2, amount: 160, tax: true }],
      summary: { subtotal: 160, taxRate: 5, taxTotal: 8, total: 168 },
    });
  });

  test("blank rows are left out; odd numbers become 0, quantity at least 1", () => {
    const payload = templatePreviewPayload({
      rows: [{ productName: "X", description: "", rate: "abc", qty: "", amount: "$-10.00", tax: false }, {}],
    });
    expect(payload.lineItems).toEqual([{ productorService: "X", description: "", rate: 0, quantity: 1, amount: -10, tax: false }]);
    expect(payload.summary).toEqual({ subtotal: 0, taxRate: 0, taxTotal: 0, total: 0 });
  });
});

describe("PreviewDrawer (templates)", () => {
  const props = {
    open: true,
    onClose: jest.fn(),
    onSave: jest.fn(),
    rows: ROWS,
    description: "Tax season",
    subtotal: 160,
    taxRate: 5,
    taxTotal: 8,
    totalAmount: 168,
  };

  test("new renderer: shows the server's invoice template, not the old design", async () => {
    process.env.REACT_APP_INVOICE_RENDERER = "new";
    invoiceAPI.previewInvoiceHtml.mockResolvedValue({ data: "<!DOCTYPE html><html><body>NEW TEMPLATE</body></html>" });

    render(<PreviewDrawer {...props} />);

    await waitFor(() => expect(invoiceAPI.previewInvoiceHtml).toHaveBeenCalledTimes(1));
    expect(invoiceAPI.previewInvoiceHtml.mock.calls[0][0]).toEqual(templatePreviewPayload(props));
    const frame = await screen.findByTitle("Invoice template preview");
    expect(frame.tagName).toBe("IFRAME");
    expect(frame.getAttribute("srcdoc")).toContain("NEW TEMPLATE");
    // The old drawer's own invoice markup is gone.
    expect(screen.queryByText("INV-2024-001")).toBeNull();
  });

  test("its button saves the template (it does not say Send Invoice)", async () => {
    process.env.REACT_APP_INVOICE_RENDERER = "new";
    invoiceAPI.previewInvoiceHtml.mockResolvedValue({ data: "<html></html>" });

    render(<PreviewDrawer {...props} />);
    await screen.findByTitle("Invoice template preview");

    expect(screen.queryByText("Send Invoice")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /save template/i }));
    expect(props.onSave).toHaveBeenCalledTimes(1);
  });

  test("a failed preview says so", async () => {
    process.env.REACT_APP_INVOICE_RENDERER = "new";
    invoiceAPI.previewInvoiceHtml.mockRejectedValue(new Error("boom"));

    render(<PreviewDrawer {...props} />);
    expect(await screen.findByText(/could not be loaded/i)).toBeTruthy();
  });

  test("old renderer (switch off): the old drawer, no server call", () => {
    process.env.REACT_APP_INVOICE_RENDERER = "";
    render(<PreviewDrawer {...props} />);
    expect(invoiceAPI.previewInvoiceHtml).not.toHaveBeenCalled();
  });

  test("closed: nothing rendered, no server call", () => {
    process.env.REACT_APP_INVOICE_RENDERER = "new";
    const { container } = render(<PreviewDrawer {...props} open={false} />);
    expect(container.innerHTML).toBe("");
    expect(invoiceAPI.previewInvoiceHtml).not.toHaveBeenCalled();
  });
});
