// After an invoice is created or edited, every invoice list on screen must
// show it without a page refresh (2026-12-12).
import fs from "fs";
import path from "path";
import { refreshInvoiceLists, INVOICE_LIST_KEYS } from "./invoiceRefresh";

const client = () => ({ invalidateQueries: jest.fn(() => Promise.resolve()) });

test("refreshes the account invoice lists and the all-invoices list, whatever the account", async () => {
  const qc = client();
  await refreshInvoiceLists(qc);
  expect(qc.invalidateQueries).toHaveBeenCalledWith({ queryKey: ["account-invoices"] });
  expect(qc.invalidateQueries).toHaveBeenCalledWith({ queryKey: ["invoices"] });
  expect(INVOICE_LIST_KEYS).toHaveLength(2);
});

test("also calls the page's own reload when it gave one", async () => {
  const qc = client();
  const reload = jest.fn();
  await refreshInvoiceLists(qc, reload);
  expect(reload).toHaveBeenCalledTimes(1);
});

test("a failing reload never breaks the save that already succeeded", async () => {
  const qc = { invalidateQueries: jest.fn(() => Promise.reject(new Error("x"))) };
  const reload = jest.fn(() => { throw new Error("y"); });
  await expect(refreshInvoiceLists(qc, reload)).resolves.toBeUndefined();
  await expect(refreshInvoiceLists(null, "not a function")).resolves.toBeUndefined();
});

describe("the invoice drawer uses it", () => {
  const src = fs
    .readFileSync(path.join(__dirname, "../pages/AccountDashboard/Invoices/CreateInvoiceDrawer.js"), "utf8")
    .split(/\r?\n/)
    .filter((l) => !l.trim().startsWith("//"))
    .join("\n");

  test("after a successful save", () => {
    expect(src).toContain("refreshInvoiceLists(queryClient, fetchInvoices)");
  });

  // In edit mode selectedAccount is the bare account id from GET /invoice/:id,
  // so selectedAccount.value was undefined and the old refresh matched nothing.
  test("no longer depends on the form's account to refresh", () => {
    expect(src).not.toMatch(/queryKey:\s*\["account-invoices",\s*selectedAccount\.value\]/);
  });
});
