import { keywordsFor, notificationQuery, pageRange, countsFrom, PAGE_SIZE } from "./inboxPlusPaging";

const categories = [
  { key: "all", keywords: [] },
  { key: "invoices", keywords: ["invoice", "payment"] },
  { key: "documents", keywords: ["document", "PDF"] },
  { key: "messages", keywords: ["chat", "message"] },
];

describe("keywordsFor", () => {
  it("sends none for All or nothing chosen", () => {
    expect(keywordsFor({ all: true, invoices: true }, categories)).toEqual([]);
    expect(keywordsFor({ all: false }, categories)).toEqual([]);
  });
  it("joins the chosen categories' keywords, lower-case, once each", () => {
    expect(keywordsFor({ all: false, invoices: true, documents: true, messages: false }, categories)).toEqual([
      "invoice", "payment", "document", "pdf",
    ]);
  });
});

describe("notificationQuery", () => {
  it("page and size always; search, keywords, sort only when set", () => {
    expect(notificationQuery({ page: 2 })).toEqual({ page: 2, limit: PAGE_SIZE });
    expect(notificationQuery({ page: 1, search: "  w-2 ", keywords: ["a", "b"], newestFirst: false })).toEqual({
      page: 1, limit: PAGE_SIZE, q: "w-2", keywords: "a,b", sort: "oldest",
    });
    expect(notificationQuery({ search: "   " })).not.toHaveProperty("q");
  });
});

describe("pageRange", () => {
  it("describes the page", () => {
    expect(pageRange({ page: 1, limit: 50, matched: 120, shown: 50 })).toEqual({ from: 1, to: 50, matched: 120, hasPrev: false, hasNext: true });
    expect(pageRange({ page: 3, limit: 50, matched: 120, shown: 20 })).toEqual({ from: 101, to: 120, matched: 120, hasPrev: true, hasNext: false });
    expect(pageRange({ page: 1, limit: 50, matched: 0, shown: 0 })).toEqual({ from: 0, to: 0, matched: 0, hasPrev: false, hasNext: false });
  });
});

describe("countsFrom", () => {
  it("fills anything missing with zero", () => {
    expect(countsFrom({ counts: { inbox: { total: 3, unread: 1 } } })).toEqual({
      inbox: { total: 3, unread: 1 }, archived: { total: 0, unread: 0 },
    });
    expect(countsFrom(undefined).archived).toEqual({ total: 0, unread: 0 });
  });
});
