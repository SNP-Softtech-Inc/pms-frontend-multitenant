// Inbox+ one page at a time (robustness #1). The server (signup-login
// v1.58.0) filters, searches, sorts, pages and counts; these build what is
// asked for and describe the page that came back.

export const PAGE_SIZE = 50;

// The category filters' keywords, as the browser used to match them against
// the latest subject. "all" (or nothing chosen) sends none.
export const keywordsFor = (activeFilters = {}, filterCategories = []) => {
  if (activeFilters.all) return [];
  const keys = Object.keys(activeFilters).filter((k) => k !== "all" && activeFilters[k]);
  return [
    ...new Set(
      keys.flatMap((k) => filterCategories.find((f) => f.key === k)?.keywords || []).map((w) => String(w).toLowerCase()),
    ),
  ];
};

export const notificationQuery = ({ page = 1, limit = PAGE_SIZE, search = "", keywords = [], newestFirst = true }) => {
  const params = { page, limit };
  const q = String(search || "").trim();
  if (q) params.q = q;
  if (keywords.length) params.keywords = keywords.join(",");
  if (!newestFirst) params.sort = "oldest";
  return params;
};

// "51-100 of 781" and whether there is a page either side.
export const pageRange = ({ page = 1, limit = PAGE_SIZE, matched = 0, shown = 0 }) => {
  const from = shown > 0 ? (page - 1) * limit + 1 : 0;
  const to = shown > 0 ? from + shown - 1 : 0;
  return { from, to, matched, hasPrev: page > 1, hasNext: page * limit < matched };
};

export const EMPTY_COUNTS = { inbox: { total: 0, unread: 0 }, archived: { total: 0, unread: 0 } };

// Server counts, or zeros for anything missing.
export const countsFrom = (data) => ({
  inbox: { ...EMPTY_COUNTS.inbox, ...(data?.counts?.inbox || {}) },
  archived: { ...EMPTY_COUNTS.archived, ...(data?.counts?.archived || {}) },
});
