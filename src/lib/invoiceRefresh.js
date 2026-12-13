// After an invoice is created or edited, refresh every invoice list that may
// be on screen (2026-12-12). The account's Invoices tab caches under
// ["account-invoices", accountId] and All Invoices under ["invoices", status];
// a prefix key refreshes all of them, so the refresh no longer depends on the
// form knowing the account (in edit mode it did not, so edits only showed
// after a page refresh). Never throws: the save has already succeeded.
export const INVOICE_LIST_KEYS = [["account-invoices"], ["invoices"]];

export async function refreshInvoiceLists(queryClient, pageReload) {
  if (queryClient && typeof queryClient.invalidateQueries === "function") {
    await Promise.allSettled(
      INVOICE_LIST_KEYS.map((queryKey) => queryClient.invalidateQueries({ queryKey }))
    );
  }
  if (typeof pageReload === "function") {
    try {
      await pageReload();
    } catch {
      // The list refreshes on the next visit; the invoice is saved.
    }
  }
}
