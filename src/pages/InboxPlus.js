import React, { useEffect, useMemo, useRef, useState } from "react";
import Papa from "papaparse";
import { useNavigate } from "react-router-dom";
import {
  Archive,
  Check,
  Mail,
  Paperclip,
  Search,
  SlidersHorizontal,
  X,
  ExternalLink,
  Undo2,
} from "lucide-react";
import {
  FileText,
  // Archive,
  RefreshCw,
  ArrowUpDown,
  AtSign,
  Settings2,
  MailOpen,
  Copy,
  MessageSquare,
  Receipt,
  ListTodo,
  CalendarDays,
  PenLine,
  FileCheck,
  Bell,
  // ExternalLink,
  // Paperclip,
} from "lucide-react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { useToastContext } from "../context/ToastContext";
import { Button as ShadButton } from "../components/ui/button";
import { Input } from "../components/ui/input";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "../components/ui/sheet";

import { authAPI } from "../services/api";
import { useAutoRefresh } from "../hooks/useAutoRefresh";
import logger from "../lib/logger";
import {
  attachmentErrorAction,
  accountDocumentsPath,
  accountWindowUrl,
  base64ToBytes,
  threadAttachments,
} from "./inboxPlusAttachments";
import AttachmentGrid from "../components/inbox/AttachmentGrid";
import {
  PAGE_SIZE,
  EMPTY_COUNTS,
  countsFrom,
  keywordsFor,
  notificationQuery,
  pageRange,
} from "./inboxPlusPaging";

const extractMongoId = (subject = "") => {
  const match = subject.match(/#([a-f0-9]{24})\b/i);
  return match ? match[1] : null;
};
const cleanSubjectText = (subject = "") =>
  subject.replace(/#[a-f0-9]{24}\b/i, "").trim();

const getPreview = (html = "") => html.replace(/<[^>]*>?/gm, "");

const escapeHtml = (str = "") =>
  str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

// Opens a blob URL inside a real HTML wrapper (with a proper <title> and
// the file embedded via <iframe>) instead of navigating the tab directly
// to the blob: URL. Direct navigation makes Chrome's standalone PDF
// viewer derive its displayed name from the URL itself - always a random
// UUID for blob: URLs - regardless of the underlying object's filename.
// The window must be opened synchronously inside the click handler and
// passed in here. Browsers only honour window.open while a user gesture is
// still active, and the attachment has to be fetched first - opening it
// after that await was silently blocked, which is why clicking a document
// appeared to do nothing at all.
const openNamedFileInViewer = (viewerWindow, blobUrl, filename) => {
  if (!viewerWindow) return false;

  viewerWindow.document.write(`
    <html>
      <head><title>${escapeHtml(filename)}</title></head>
      <body style="margin:0;">
        <iframe src="${blobUrl}" title="${escapeHtml(
          filename,
        )}" style="width:100%;height:100vh;border:none;"></iframe>
      </body>
    </html>
  `);
  viewerWindow.document.close();
  return true;
};

// Renders delimited text as a table in the claimed tab. A browser will not
// display a .csv inline - it downloads it - so previewing one means building
// the view ourselves. papaparse is already a dependency and handles quoted
// fields, embedded newlines and delimiter detection, which hand-splitting on
// commas does not.
const openDelimitedTextInViewer = (viewerWindow, text, filename) => {
  if (!viewerWindow) return false;

  const parsed = Papa.parse(text, {
    skipEmptyLines: true,
  });

  const rows = Array.isArray(parsed?.data) ? parsed.data : [];
  if (!rows.length) return false;

  const [headerRow, ...bodyRows] = rows;

  const headCells = headerRow
    .map((cell) => `<th>${escapeHtml(String(cell ?? ""))}</th>`)
    .join("");

  const bodyHtml = bodyRows
    .map(
      (row) =>
        `<tr>${row
          .map((cell) => `<td>${escapeHtml(String(cell ?? ""))}</td>`)
          .join("")}</tr>`,
    )
    .join("");

  viewerWindow.document.write(`
    <html>
      <head>
        <title>${escapeHtml(filename)}</title>
        <meta charset="utf-8" />
        <style>
          body { margin: 0; font-family: system-ui, -apple-system, Segoe UI, Arial, sans-serif; background: #fff; color: #202124; }
          header { padding: 12px 16px; border-bottom: 1px solid #e0e0e0; font-size: 14px; font-weight: 600; position: sticky; top: 0; background: #fff; }
          .meta { font-weight: 400; color: #5f6368; margin-left: 8px; }
          .wrap { overflow: auto; }
          table { border-collapse: collapse; font-size: 13px; width: max-content; min-width: 100%; }
          th, td { border: 1px solid #e0e0e0; padding: 6px 10px; text-align: left; white-space: pre-wrap; vertical-align: top; }
          th { background: #f1f3f4; position: sticky; top: 0; font-weight: 600; }
          tbody tr:nth-child(even) { background: #fafafa; }
        </style>
      </head>
      <body>
        <header>${escapeHtml(filename)}<span class="meta">${bodyRows.length} row(s)</span></header>
        <div class="wrap">
          <table>
            <thead><tr>${headCells}</tr></thead>
            <tbody>${bodyHtml}</tbody>
          </table>
        </div>
      </body>
    </html>
  `);
  viewerWindow.document.close();
  return true;
};

// Falls back to a normal download when the viewer tab could not be opened,
// so a blocked popup still gets the user their file instead of nothing.
const downloadBlobUrl = (blobUrl, filename) => {
  const link = document.createElement("a");
  link.href = blobUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};
const buildAccountLink = (mongoId) => {
  return `/admin/clients/accounts/accountsdash/overview/${mongoId}`;
};
// React Router's navigate() resolves paths relative to the router's
// basename (="/admin"), unlike a plain <a href>. Passing buildAccountLink's
// /admin-prefixed path into navigate() double-prefixes the URL
// (/admin/admin/...), so navigate() calls must use this basename-relative
// path instead.
const buildAccountPath = (mongoId) => {
  return `/clients/accounts/accountsdash/overview/${mongoId}`;
};

// const renderLinkedSubject = (subject) => {
//   const mongoId = extractMongoId(subject);

//   const text = cleanSubjectText(subject) || "(No Subject)";

//   if (!mongoId) {
//     return text;
//   }

//   return (
//     <a
//       href={buildAccountLink(mongoId)}
//       target="_blank"
//       rel="noopener noreferrer"
//       className="text-primary hover:underline font-medium"
//     >
//       {text}
//     </a>
//   );
// };
// navigate is passed in from the component so clicking a linked subject
// stays inside the SPA (React Router navigation) instead of a hard
// target="_blank" navigation into a brand-new tab/window - a new tab has
// no in-memory auth state and has to cold-start a token refresh, which is
// what was causing "please log in again" even with an active session.
const renderLinkedSubject = (subject, navigate) => {
  const mongoId = extractMongoId(subject);
  const text = cleanSubjectText(subject) || "(No Subject)";

  if (!mongoId) {
    return text;
  }

  const goToAccount = (e) => {
    e.preventDefault();
    navigate(buildAccountPath(mongoId));
  };

  // Match "from", "for", "by", or "with" and everything after it
  const match = text.match(/^(.*?\b(from|for|by|with)\b\s+)(.+)$/i);

  if (!match) {
    return (
      <a
        href={buildAccountLink(mongoId)}
        onClick={goToAccount}
        className="text-primary hover:underline font-medium"
      >
        {text}
      </a>
    );
  }

  const prefix = match[1]; // e.g. "Message from "
  const linkedText = match[3]; // e.g. "John Doe"

  return (
    <>
      {prefix}
      <a
        href={buildAccountLink(mongoId)}
        onClick={goToAccount}
        className="text-primary hover:underline font-medium"
      >
        {linkedText}
      </a>
    </>
  );
};
export default function InboxPlus() {
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState([]);
  const [archivedNotifications, setArchivedNotifications] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedRows, setSelectedRows] = useState([]);
  const [selectedThread, setSelectedThread] = useState(null);
  const [previewFile, setPreviewFile] = useState(null);
  const [filterDrawerOpen, setFilterDrawerOpen] = useState(false);
  const [viewMode, setViewMode] = useState("inbox");
  // Newest first by default, matching the reference layout's sort control.
  const [sortNewestFirst, setSortNewestFirst] = useState(true);
  const [loading, setLoading] = useState(false);
  const { showToast } = useToastContext();

  // Robustness #1: one page at a time. The server filters, searches, sorts,
  // pages and counts (signup-login v1.58.0) - the whole history of both
  // views is no longer downloaded every 20 s.
  const [page, setPage] = useState(1);
  const [matched, setMatched] = useState(0);
  const [counts, setCounts] = useState(EMPTY_COUNTS);
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const requestSeq = useRef(0);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(searchQuery), 300);
    return () => clearTimeout(t);
  }, [searchQuery]);

  // The list previously only ever loaded once on mount - a new client
  // message/notification wouldn't show up until the admin manually
  // reloaded the page. Poll quietly so new items appear on their own. The
  // shared hook also stops in a hidden tab (this poll ran regardless),
  // catches up on return, and never overlaps two requests.
  useAutoRefresh(() => fetchData(true), { intervalMs: 20000 });

  const fetchData = async (silent = false) => {
    // Background polling refetches shouldn't flash the full-page loading
    // spinner or pop an error toast for a single transient failure - only
    // the initial load and manual actions do that.
    if (!silent) setLoading(true);
    // Only the newest request may fill the list: typing fast or paging
    // quickly must not let an older, slower answer overwrite a newer one.
    const seq = ++requestSeq.current;
    const view = viewMode;
    try {
      const res = await authAPI.getEmailNotifications(
        view === "archived",
        notificationQuery({
          page,
          search: debouncedSearch,
          keywords: keywordsFor(activeFilters, filterCategories),
          newestFirst: sortNewestFirst,
        }),
      );
      if (seq !== requestSeq.current) return;

      const data = res?.data?.data || {};
      const threads = data.threads || [];
      if (view === "inbox") setNotifications(threads);
      else setArchivedNotifications(threads);
      setMatched(Number(data.matched) || 0);
      setCounts(countsFrom(data));

      // Past the end (e.g. the last item of the last page was archived):
      // step back a page.
      if (threads.length === 0 && page > 1) setPage((p) => Math.max(1, p - 1));
    } catch (err) {
      logger.error(err);
      if (!silent) {
        showToast({
          title: "Error",
          description: "Failed to fetch notifications",
          type: "error",
          duration: 4000,
        });
      }
    } finally {
      if (!silent) setLoading(false);
    }
  };

  // Get current view data
  const currentData =
    viewMode === "inbox" ? notifications : archivedNotifications;

  // Add this state near the other useState declarations
  const [activeFilters, setActiveFilters] = useState({
    all: true,
    invoices: false,
    documents: false,
    emails: false,
    tasks: false,
    organizers: false,
    chats: false,
    signatures: false,
    proposals: false,
    system: false,
    newAccounts: false,
    jobs: false,
    accountSettings: false,
    mentions: false,
    sms: false,
    clientRequests: false,
  });

  // A notification's symbol comes from what it is about, so a document, a
  // chat message and a signature are told apart at a glance rather than all
  // sharing one generic icon. Order matters: "Document ... signed by ..."
  // carries both "document" and "signed", and the signature reading is the
  // more specific one, so it is tested first.
  const NOTIFICATION_ICONS = [
    { match: ["signed", "signature", "esign"], Icon: PenLine, className: "text-violet-600" },
    { match: ["invoice", "payment", "bill", "receipt", "paid"], Icon: Receipt, className: "text-amber-600" },
    { match: ["task", "todo", "assignment", "assigned"], Icon: ListTodo, className: "text-indigo-600" },
    { match: ["organizer", "calendar", "meeting", "event"], Icon: CalendarDays, className: "text-rose-600" },
    { match: ["approval", "approved", "proposal", "quote", "estimate"], Icon: FileCheck, className: "text-teal-600" },
    { match: ["message", "chat", "conversation", "replied"], Icon: MessageSquare, className: "text-emerald-600" },
    { match: ["document", "file", "attachment", "pdf", "upload"], Icon: FileText, className: "text-blue-600" },
    { match: ["email", "mail"], Icon: Mail, className: "text-sky-600" },
  ];

  const getNotificationIcon = (subject = "") => {
    const text = String(subject).toLowerCase();
    const hit = NOTIFICATION_ICONS.find((entry) =>
      entry.match.some((keyword) => text.includes(keyword)),
    );
    return hit || { Icon: Bell, className: "text-muted-foreground/70" };
  };

  // Add filter categories with their search keywords
  const filterCategories = [
    { key: "all", label: "All", keywords: [] },
    {
      key: "invoices",
      label: "Invoices",
      keywords: ["invoice", "payment", "bill", "receipt"],
    },
    {
      key: "documents",
      label: "Documents",
      keywords: ["document", "file", "attachment", "pdf"],
    },
    { key: "emails", label: "Emails", keywords: ["email", "mail"] },
    {
      key: "tasks",
      label: "Tasks",
      keywords: ["task", "todo", "assignment", "assigned"],
    },
    {
      key: "organizers",
      label: "Organizers",
      keywords: ["organizer", "calendar", "meeting", "event"],
    },
    {
      key: "messages",
      label: "Chats",
      keywords: ["chat", "conversation", "message"],
    },
    {
      key: "signatures",
      label: "Signatures",
      keywords: ["signed", "sign", ],
    },
    {
      key: "proposals",
      label: "Proposals",
      keywords: ["proposal", "quote", "estimate", "bid"],
    },
    {
      key: "approvals",
      label: "Approvals",
      keywords: ["approved", "cancelled", "rejected", "approval"],
    },
     {
      key: "accounts",
      label: "Accounts",
      keywords: ["account", "user", "profile", "settings"],
    },
  ];

  // A new view, search, filter or order starts again at page 1...
  useEffect(() => {
    setPage(1);
  }, [viewMode, debouncedSearch, activeFilters, sortNewestFirst]);

  // ...and any of them, or the page, loads that page. A selection is of the
  // rows on screen, so it does not carry over to another page or view.
  useEffect(() => {
    setSelectedRows([]);
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [viewMode, page, debouncedSearch, activeFilters, sortNewestFirst]);

  // Update the filteredThreads useMemo to include filters
  // Badge on "All notifications" in the left nav.
  // Number of category filters actually applied. "all" is the absence of a
  // filter, so it is not counted - the button previously gave no indication
  // at all of how many were active.
  const activeFilterCount = useMemo(
    () =>
      Object.keys(activeFilters).filter(
        (key) => key !== "all" && activeFilters[key],
      ).length,
    [activeFilters],
  );

  // Unread drives the badge; the total is shown next to it rather than
  // instead of it, so "3 new of 452" is readable at a glance. Both are
  // derived from the same list, so they cannot drift apart.
  // From the server, for the whole of each view (not just this page).
  const unreadCount = counts.inbox.unread;
  const totalCount = counts.inbox.total;
  const archivedUnreadCount = counts.archived.unread;
  const archivedTotalCount = counts.archived.total;

  // The server already searched, filtered and ordered this page.
  const filteredThreads = currentData;
  const range = pageRange({ page, limit: PAGE_SIZE, matched, shown: filteredThreads.length });

  // Add this function to handle filter changes
  const handleFilterChange = (filterKey) => {
    if (filterKey === "all") {
      // If "All" is clicked, reset all filters
      const newFilters = {};
      Object.keys(activeFilters).forEach((key) => {
        newFilters[key] = key === "all";
      });
      setActiveFilters(newFilters);
    } else {
      // Toggle the specific filter
      setActiveFilters((prev) => ({
        ...prev,
        all: false, // Deselect "All" when any specific filter is selected
        [filterKey]: !prev[filterKey],
      }));
    }
  };

  const markThreadRead = async (threadId, { silent = false } = {}) => {
    // Flip it locally first so the New tag and the badge react immediately -
    // the request only persists what the user can already see. The badge is
    // the server's count now, so it is stepped down here too.
    const wasUnread = currentData.some(
      (t) => t._id === threadId && !t.latest?.isRead,
    );
    if (wasUnread) {
      setCounts((c) => ({
        ...c,
        [viewMode]: { ...c[viewMode], unread: Math.max(0, c[viewMode].unread - 1) },
      }));
    }
    setNotifications((prev) =>
      prev.map((t) =>
        t._id === threadId
          ? { ...t, latest: { ...t.latest, isRead: true } }
          : t,
      ),
    );

    setArchivedNotifications((prev) =>
      prev.map((t) =>
        t._id === threadId
          ? { ...t, latest: { ...t.latest, isRead: true } }
          : t,
      ),
    );

    try {
      await authAPI.markThreadAsRead(threadId);
    } catch (e) {
      logger.error("Mark as read failed:", e);

      // Put it back - showing it as read when the server disagrees is how
      // the count and the tag stopped matching reality in the first place.
      await fetchData(true);

      if (!silent) {
        showToast({
          title: "Error",
          description: "Failed to mark thread as read",
          type: "error",
          duration: 4000,
        });
      }
    }
  };

  const handleMarkAsRead = async (threadId) => {
    const toastId = showToast({
      title: "Processing...",
      description: "Marking thread as read",
      type: "loading",
      duration: Infinity,
    });

    try {
      await markThreadRead(threadId, { silent: true });

      showToast({
        id: toastId,
        title: "Success",
        description: "Thread marked as read successfully",
        type: "success",
        duration: 3000,
      });
    } catch (e) {
      logger.error(e);
      showToast({
        id: toastId,
        title: "Error",
        description: "Failed to mark thread as read",
        type: "error",
        duration: 4000,
      });
    }
  };

  const handleArchiveThread = async (threadId) => {
    try {
      await authAPI.archiveThread(threadId);

      // Find the thread being archived
      const threadToArchive = notifications.find((t) => t._id === threadId);

      // Remove from inbox
      setNotifications((prev) => prev.filter((t) => t._id !== threadId));

      // Add to archived
      if (threadToArchive) {
        setArchivedNotifications((prev) => [
          { ...threadToArchive, isArchived: true },
          ...prev,
        ]);
      }

      setSelectedThread(null);
      // Refill the page and the counts from the server.
      fetchData(true);

      showToast({
        title: "Success",
        description: "Thread archived successfully",
        type: "success",
        duration: 3000,
      });
    } catch (e) {
      logger.error(e);
      showToast({
        title: "Error",
        description: "Failed to archive thread. Please try again.",
        type: "error",
        duration: 4000,
      });
    }
  };

  const handleUnarchiveThread = async (threadId) => {
    try {
      await authAPI.unarchiveThread(threadId);

      // Find the thread being unarchived
      const threadToUnarchive = archivedNotifications.find(
        (t) => t._id === threadId,
      );

      // Remove from archived
      setArchivedNotifications((prev) =>
        prev.filter((t) => t._id !== threadId),
      );

      // Add to inbox
      if (threadToUnarchive) {
        setNotifications((prev) => [
          { ...threadToUnarchive, isArchived: false },
          ...prev,
        ]);
      }

      setSelectedThread(null);
      fetchData(true);

      showToast({
        title: "Success",
        description: "Thread restored to inbox",
        type: "success",
        duration: 3000,
      });
    } catch (e) {
      logger.error(e);
      showToast({
        title: "Error",
        description: "Failed to unarchive thread. Please try again.",
        type: "error",
        duration: 4000,
      });
    }
  };

  const handleBulkArchive = async () => {
    if (selectedRows.length === 0) {
      showToast({
        title: "No Selection",
        description: "Please select at least one thread to archive",
        type: "warning",
        duration: 3000,
      });
      return;
    }

    try {
      // Promise.all rejects on the first failure, so one bad id reported the
      // whole batch as failed and moved nothing - even the threads that had
      // archived fine. allSettled lets each one stand or fall on its own and
      // the list reflect what actually happened.
      const results = await Promise.allSettled(
        selectedRows.map((id) => authAPI.archiveThread(id)),
      );

      const archivedIds = selectedRows.filter(
        (_, i) => results[i].status === "fulfilled",
      );
      const failedIds = selectedRows.filter(
        (_, i) => results[i].status === "rejected",
      );

      const threadsToArchive = notifications.filter((t) =>
        archivedIds.includes(t._id),
      );

      setNotifications((prev) =>
        prev.filter((t) => !archivedIds.includes(t._id)),
      );
      setArchivedNotifications((prev) => [
        ...threadsToArchive.map((t) => ({ ...t, isArchived: true })),
        ...prev,
      ]);

      // Keep whatever failed selected so it can be retried.
      setSelectedRows(failedIds);
      if (archivedIds.length > 0) fetchData(true);

      if (archivedIds.length > 0) {
        showToast({
          title: "Archived",
          description: `${archivedIds.length} thread(s) archived`,
          type: "success",
          duration: 3000,
        });
      }

      if (failedIds.length > 0) {
        showToast({
          title: "Some could not be archived",
          description: `${failedIds.length} thread(s) failed and are still selected`,
          type: archivedIds.length > 0 ? "warning" : "error",
          duration: 4000,
        });
      }
    } catch (e) {
      logger.error(e);
      showToast({
        title: "Error",
        description: "Failed to archive selected threads",
        type: "error",
        duration: 4000,
      });
    }
  };

  const handleBulkUnarchive = async () => {
    if (selectedRows.length === 0) {
      showToast({
        title: "No Selection",
        description: "Please select at least one thread to restore",
        type: "warning",
        duration: 3000,
      });
      return;
    }

    try {
      const threadsToUnarchive = archivedNotifications.filter((t) =>
        selectedRows.includes(t._id),
      );

      // Unarchive all selected threads
      await Promise.all(selectedRows.map((id) => authAPI.unarchiveThread(id)));

      // Update state
      setArchivedNotifications((prev) =>
        prev.filter((t) => !selectedRows.includes(t._id)),
      );
      setNotifications((prev) => [
        ...threadsToUnarchive.map((t) => ({ ...t, isArchived: false })),
        ...prev,
      ]);

      setSelectedRows([]);
      fetchData(true);

      showToast({
        title: "Success",
        description: `${selectedRows.length} thread(s) restored successfully`,
        type: "success",
        duration: 3000,
      });
    } catch (e) {
      logger.error(e);
      showToast({
        title: "Error",
        description: "Failed to restore selected threads",
        type: "error",
        duration: 4000,
      });
    }
  };

  const openAttachment = async (attachment) => {
     logger.log("=== OPEN ATTACHMENT ===");
    logger.log("Full attachment object:", attachment);
    logger.log("Attachment ID being sent:", attachment?.attachmentId);
    logger.log("Filename:", attachment?.filename);

    // Claim the tab now, while the click's user gesture is still active.
    // Doing this after the fetch below gets blocked by the popup blocker,
    // which is what made clicking a document do nothing. Files that turn
    // out to be downloads rather than previews close it again.
    let viewerWindow = null;
    try {
      viewerWindow = window.open("", "_blank");
    } catch {
      viewerWindow = null;
    }

    const closeViewer = () => {
      try {
        if (viewerWindow && !viewerWindow.closed) viewerWindow.close();
      } catch {
        // Nothing to do - the tab is the user's to close at that point.
      }
    };

    // Hand the claimed tab the file. Calling window.open() again at this
    // point would be blocked, because the click's user gesture is long gone
    // by the time the fetch resolves.
    const previewInClaimedTab = (blobUrl, name) => {
      if (openNamedFileInViewer(viewerWindow, blobUrl, name)) return;
      downloadBlobUrl(blobUrl, name);
      showToast({
        title: "Opened as a download",
        description:
          "Allow pop-ups for this site to preview documents in a tab instead.",
        type: "info",
        duration: 5000,
      });
    };

    try {
      if (!attachment) {
        closeViewer();
        showToast({
          title: "Error",
          description: "No attachment found",
          type: "error",
          duration: 3000,
        });
        return;
      }

      const toastId = showToast({
        title: "Loading...",
        description: `Downloading ${attachment.filename || "attachment"}`,
        type: "loading",
        duration: Infinity,
      });

      // Fetch attachment data from backend
      const response = await authAPI.getAttachmentData(attachment.attachmentId);

      if (!response?.data?.success) {
        throw new Error(
          response?.data?.message || "Failed to fetch attachment",
        );
      }

      const attachmentData = response.data.data;
      const mimeType = response.data.mimeType || attachment.mimeType;
      const filename =
        response.data.filename || attachment.filename || "download";

      // Decode base64
      let base64Data = attachmentData;
      if (base64Data.includes("base64,")) {
        base64Data = base64Data.split("base64,")[1];
      }

      base64Data = base64Data.replace(/\s/g, "");

      const byteCharacters = atob(base64Data);
      const byteNumbers = new Uint8Array(byteCharacters.length);
      for (let i = 0; i < byteCharacters.length; i++) {
        byteNumbers[i] = byteCharacters.charCodeAt(i);
      }

      // Build a named File (not an anonymous Blob) so the browser tab /
      // downloaded file shows the real filename instead of a generated
      // blob UUID.
      const blob = new File([byteNumbers], filename, {
        type: mimeType || "application/octet-stream",
      });

      const url = URL.createObjectURL(blob);

      // Update toast
      showToast({
        id: toastId,
        title: "Success",
        description: `${filename} loaded successfully`,
        type: "success",
        duration: 2000,
      });

      // Handle based on file type
      const fileExtension = filename.split(".").pop()?.toLowerCase() || "";
      const fileType = mimeType?.split("/")[0] || "";

      // ============ PDF FILES ============
      if (mimeType === "application/pdf" || fileExtension === "pdf") {
        // window.open(url, "_blank") navigates the tab directly to the
        // blob: URL, and Chrome's standalone PDF viewer then derives its
        // displayed title from that URL - which is always a random UUID
        // for a blob: URL no matter what name the underlying object was
        // given. Wrapping it in a page with a real <title> and embedding
        // the PDF via <iframe> (instead of top-level navigation) is what
        // actually makes the browser tab show the real filename.
        if (!openNamedFileInViewer(viewerWindow, url, filename)) {
          // Popup blocked - download it rather than leaving the user with
          // nothing and no explanation.
          downloadBlobUrl(url, filename);
          showToast({
            title: "Opened as a download",
            description:
              "Allow pop-ups for this site to preview documents in a tab instead.",
            type: "info",
            duration: 5000,
          });
        }
      }

      // ============ HEIC IMAGES ============
      // Only Safari can decode HEIC natively, so everywhere else the browser
      // offered a download rather than showing the photo. heic2any decodes it
      // to PNG in the browser; the result then goes through the ordinary
      // image viewer below.
      else if (
        mimeType === "image/heic" ||
        mimeType === "image/heif" ||
        ["heic", "heif"].includes(fileExtension)
      ) {
        try {
          const heic2any = (await import("heic2any")).default;
          const converted = await heic2any({ blob, toType: "image/png" });
          const pngBlob = Array.isArray(converted) ? converted[0] : converted;
          const pngUrl = URL.createObjectURL(pngBlob);

          if (!openNamedFileInViewer(viewerWindow, pngUrl, filename)) {
            downloadBlobUrl(url, filename);
            showToast({
              title: "Opened as a download",
              description:
                "Allow pop-ups for this site to preview documents in a tab instead.",
              type: "info",
              duration: 5000,
            });
          }
        } catch (heicError) {
          // A corrupt or unusual HEIC should still reach the user as a file
          // rather than as nothing at all.
          logger.error("HEIC conversion failed:", heicError);
          closeViewer();
          downloadBlobUrl(url, filename);
          showToast({
            title: "Preview unavailable",
            description:
              "This HEIC image could not be converted, so it was downloaded instead.",
            type: "warning",
            duration: 4000,
          });
        }
      }

      // ============ IMAGE FILES ============
      else if (
        mimeType?.startsWith("image/") ||
        ["jpg", "jpeg", "png", "gif", "bmp", "webp", "svg", "ico"].includes(
          fileExtension,
        )
      ) {
        // Open image in new tab with preview
        setPreviewFile({
          ...attachment,
          url: url,
          blob: blob,
          filename: filename,
          mimeType: mimeType,
        });
        if (!openNamedFileInViewer(viewerWindow, url, filename)) {
          downloadBlobUrl(url, filename);
          showToast({
            title: "Opened as a download",
            description:
              "Allow pop-ups for this site to preview documents in a tab instead.",
            type: "info",
            duration: 5000,
          });
        }
      }

      // ============ CSV / TSV FILES ============
      // Delimited text used to fall into the spreadsheet branch below and
      // download. A browser will not render a .csv inline, so previewing one
      // means building the table ourselves - which is what the viewer helper
      // does. Binary spreadsheets (.xls/.xlsx) still download: they are not
      // text and would need a full sheet renderer.
      else if (["csv", "tsv"].includes(fileExtension)) {
        try {
          const text = await blob.text();
          if (!openDelimitedTextInViewer(viewerWindow, text, filename)) {
            downloadBlobUrl(url, filename);
            showToast({
              title: "Opened as a download",
              description:
                "The file could not be previewed, so it was downloaded instead.",
              type: "info",
              duration: 4000,
            });
          }
        } catch (previewError) {
          logger.error("CSV preview failed:", previewError);
          closeViewer();
          downloadBlobUrl(url, filename);
        }
      }

      // ============ EXCEL FILES ============
      else if (
        mimeType === "application/vnd.ms-excel" ||
        mimeType ===
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" ||
        mimeType === "application/vnd.oasis.opendocument.spreadsheet" ||
        ["xls", "xlsx", "xlsm", "xlsb", "csv", "tsv"].includes(fileExtension)
      ) {
        // For Excel files, download directly
        // This type downloads rather than previews, so release the tab
        // that was claimed on click.
        closeViewer();
        downloadBlobUrl(url, filename);

        showToast({
          title: "Download Started",
          description: `${filename} is being downloaded`,
          type: "info",
          duration: 3000,
        });

        setTimeout(() => URL.revokeObjectURL(url), 1000);
      }

      // ============ WORD FILES ============
      else if (
        mimeType === "application/msword" ||
        mimeType ===
          "application/vnd.openxmlformats-officedocument.wordprocessingml.document" ||
        ["doc", "docx"].includes(fileExtension)
      ) {
        // For Word files, download directly
        // This type downloads rather than previews, so release the tab
        // that was claimed on click.
        closeViewer();
        downloadBlobUrl(url, filename);

        showToast({
          title: "Download Started",
          description: `${filename} is being downloaded`,
          type: "info",
          duration: 3000,
        });

        setTimeout(() => URL.revokeObjectURL(url), 1000);
      }

      // ============ POWERPOINT FILES ============
      else if (
        mimeType === "application/vnd.ms-powerpoint" ||
        mimeType ===
          "application/vnd.openxmlformats-officedocument.presentationml.presentation" ||
        ["ppt", "pptx", "pps", "ppsx"].includes(fileExtension)
      ) {
        // For PowerPoint files, download directly
        // This type downloads rather than previews, so release the tab
        // that was claimed on click.
        closeViewer();
        downloadBlobUrl(url, filename);

        showToast({
          title: "Download Started",
          description: `${filename} is being downloaded`,
          type: "info",
          duration: 3000,
        });

        setTimeout(() => URL.revokeObjectURL(url), 1000);
      }

      // ============ TEXT FILES ============
      else if (
        mimeType?.startsWith("text/") ||
        ["txt", "log", "md", "rtf"].includes(fileExtension)
      ) {
        // Text opens in the tab claimed on click; if that was blocked,
        // fall back to downloading it.
        if (!openNamedFileInViewer(viewerWindow, url, filename)) {
          downloadBlobUrl(url, filename);
        }
      }

      // ============ ZIP/ARCHIVE FILES ============
      else if (
        mimeType === "application/zip" ||
        mimeType === "application/x-zip-compressed" ||
        mimeType === "application/x-rar-compressed" ||
        mimeType === "application/x-7z-compressed" ||
        ["zip", "rar", "7z", "tar", "gz"].includes(fileExtension)
      ) {
        // For archive files, download directly
        // This type downloads rather than previews, so release the tab
        // that was claimed on click.
        closeViewer();
        downloadBlobUrl(url, filename);

        showToast({
          title: "Download Started",
          description: `${filename} is being downloaded`,
          type: "info",
          duration: 3000,
        });

        setTimeout(() => URL.revokeObjectURL(url), 1000);
      }

      // ============ VIDEO FILES ============
      else if (
        mimeType?.startsWith("video/") ||
        ["mp4", "avi", "mov", "wmv", "flv", "mkv", "webm"].includes(
          fileExtension,
        )
      ) {
        // For video files, open in the tab claimed on click
        previewInClaimedTab(url, filename);
      }

      // ============ AUDIO FILES ============
      else if (
        mimeType?.startsWith("audio/") ||
        ["mp3", "wav", "ogg", "flac", "aac"].includes(fileExtension)
      ) {
        // For audio files, open in the tab claimed on click
        previewInClaimedTab(url, filename);
      }

      // ============ JSON/XML FILES ============
      else if (["json", "xml", "yaml", "yml"].includes(fileExtension)) {
        // For JSON/XML files, open in the tab claimed on click
        previewInClaimedTab(url, filename);
      }

      // ============ DEFAULT - Download ============
      else {
        // For unknown file types, download directly
        // This type downloads rather than previews, so release the tab
        // that was claimed on click.
        closeViewer();
        downloadBlobUrl(url, filename);

        showToast({
          title: "Download Started",
          description: `${filename} is being downloaded`,
          type: "info",
          duration: 3000,
        });

        setTimeout(() => URL.revokeObjectURL(url), 1000);
      }
    } catch (error) {
      logger.error("Error opening attachment:", error);
      // Don't strand the blank tab that was claimed on click.
      closeViewer();
      // PMS-3 / PMS-79: a file only in a mailbox no longer connected is
      // looked for in the client's Documents instead of a dead end.
      const action = attachmentErrorAction(error);
      showToast({
        title: action.title,
        description: action.description,
        type: action.accountPath ? "info" : "error",
        duration: action.accountPath ? 5000 : 4000,
      });
      if (action.accountPath) navigate(action.accountPath);
    }
  };

  // PMS-129: "Download" from the attachment right-click menu - always saves
  // the file, whatever its type, instead of previewing it.
  const downloadAttachment = async (attachment) => {
    if (!attachment?.attachmentId) return;
    try {
      const response = await authAPI.getAttachmentData(attachment.attachmentId);
      if (!response?.data?.success) {
        throw new Error(response?.data?.message || "Failed to fetch attachment");
      }
      const filename = response.data.filename || attachment.filename || "download";
      const file = new File([base64ToBytes(response.data.data)], filename, {
        type: response.data.mimeType || attachment.mimeType || "application/octet-stream",
      });
      const url = URL.createObjectURL(file);
      downloadBlobUrl(url, filename);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      showToast({
        title: "Download Started",
        description: `${filename} is being downloaded`,
        type: "info",
        duration: 3000,
      });
    } catch (error) {
      logger.error("Error downloading attachment:", error);
      const action = attachmentErrorAction(error);
      showToast({
        title: action.title,
        description: action.description,
        type: action.accountPath ? "info" : "error",
        duration: action.accountPath ? 5000 : 4000,
      });
      if (action.accountPath) navigate(action.accountPath);
    }
  };

  // PMS-129: "Open client's Documents" from the right-click menu.
  const openClientDocuments = (accountId) => {
    const path = accountDocumentsPath(accountId);
    if (path) navigate(path);
  };

  // Add this helper function near the top of your component
  const formatDate = (dateString) => {
    if (!dateString) return "-";

    const date = new Date(dateString);
    if (isNaN(date.getTime())) return "-";

    // Get month abbreviation
    const months = [
      "Jan",
      "Feb",
      "Mar",
      "Apr",
      "May",
      "Jun",
      "Jul",
      "Aug",
      "Sep",
      "Oct",
      "Nov",
      "Dec",
    ];
    const month = months[date.getMonth()];

    // Get day with leading zero
    const day = String(date.getDate()).padStart(2, "0");

    // Get year
    const year = date.getFullYear();

    // Get time (12-hour format)
    let hours = date.getHours();
    const minutes = String(date.getMinutes()).padStart(2, "0");
    const ampm = hours >= 12 ? "PM" : "AM";
    hours = hours % 12;
    hours = hours ? hours : 12; // the hour '0' should be '12'
    // Padded so a single-digit hour does not make the string a character
    // shorter than the rest: "1:25 PM" against "12:50 PM" was enough to
    // shift the whole date in the column. Every value is now the same
    // length, matching the day, which was already padded.
    const time = `${String(hours).padStart(2, "0")}:${minutes} ${ampm}`;

    return `${month}-${day}-${year}, ${time}`;
  };

  // Alternative simpler version using built-in Intl.DateTimeFormat
  const formatDateSimple = (dateString) => {
    if (!dateString) return "-";

    const date = new Date(dateString);
    if (isNaN(date.getTime())) return "-";

    const options = {
      month: "short",
      day: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    };

    return new Intl.DateTimeFormat("en-US", options)
      .format(date)
      .replace(/(\d+), (\d+)/, "$1-$2") // Replace comma with hyphen for date format
      .replace(/(\w{3}) (\d{2}), (\d{4})/, "$1-$2-$3"); // Format as Nov-02-2025
  };

  // Helper function to format file sizes
  const formatFileSize = (bytes) => {
    if (!bytes) return "";
    const sizes = ["B", "KB", "MB", "GB", "TB"];
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return `${(bytes / Math.pow(1024, i)).toFixed(1)} ${sizes[i]}`;
  };

  const [expandedRows, setExpandedRows] = useState([]);

  const toggleRow = (threadId) => {
    const wasExpanded = expandedRows.includes(threadId);

    setExpandedRows((prev) =>
      wasExpanded
        ? prev.filter((id) => id !== threadId)
        : [...prev, threadId],
    );

    // Opening it counts as reading it. Collapsing does not re-mark anything,
    // and a thread already read is left alone so the server is not called on
    // every expand.
    if (!wasExpanded) {
      const thread =
        notifications.find((t) => t._id === threadId) ||
        archivedNotifications.find((t) => t._id === threadId);

      if (thread && !thread.latest?.isRead) {
        markThreadRead(threadId, { silent: true });
      }
    }
  };
  // Add this helper function at the top of your component
const parseEmailBody = (body) => {
  if (!body) return "";
  
  // If body is already HTML, return as is
  if (body.includes('<')) {
    return body;
  }
  
  // Convert plain text to HTML with line breaks
  return body.replace(/\r\n/g, '<br>').replace(/\n/g, '<br>');
};

// Add this function to extract the original message from the body
const extractOriginalMessage = (body) => {
  if (!body) return null;
  
  // Look for the "On [date], [name] wrote:" pattern
  const originalMessageMatch = body.match(/On\s+.*?,\s+.*?\s+wrote:/);
  if (originalMessageMatch) {
    const index = body.indexOf(originalMessageMatch[0]);
    if (index > 0) {
      return {
        original: body.substring(index),
        previous: body.substring(0, index).trim()
      };
    }
  }
  
  // Look for email quoting pattern (lines starting with >)
  const lines = body.split('\n');
  const quotedLines = lines.filter(line => line.trim().startsWith('>'));
  if (quotedLines.length > 0) {
    const quotedIndex = lines.findIndex(line => line.trim().startsWith('>'));
    return {
      original: lines.slice(quotedIndex).join('\n'),
      previous: lines.slice(0, quotedIndex).join('\n').trim()
    };
  }
  
  return null;
};

// Add this function to render the email thread with proper structure
const renderEmailThread = (messages) => {
  if (!messages || messages.length === 0) return null;
  
  // Sort messages by date (oldest first for proper thread view)
  const sortedMessages = [...messages].sort((a, b) => 
    new Date(a.messageDate) - new Date(b.messageDate)
  );
  
  return sortedMessages.map((msg, index) => {
    const isLast = index === sortedMessages.length - 1;
    const emailContent = extractOriginalMessage(msg.body);
    
    return (
      <div key={msg.messageId || index} className="email-message">
        {/* Message Header */}
        <div className="flex items-center justify-between py-2 border-b border-border">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 font-semibold text-sm">
              {msg.from ? msg.from.charAt(0).toUpperCase() : '?'}
            </div>
            <div>
              <div className="font-medium text-sm text-foreground">
                {msg.from || 'Unknown Sender'}
              </div>
              <div className="text-xs text-muted-foreground">
                to: {msg.to?.join(', ') || 'Unknown Recipient'}
              </div>
            </div>
          </div>
          <div className="text-xs text-muted-foreground">
            {formatDate(msg.messageDate)}
          </div>
        </div>
        
        {/* Message Body */}
        <div className="py-3 email-body">
          {emailContent ? (
            <>
              {/* Previous content (the new message part) */}
              {emailContent.previous && (
                <div 
                  dangerouslySetInnerHTML={{ 
                    __html: parseEmailBody(emailContent.previous) 
                  }}
                  className="prose prose-sm max-w-none"
                />
              )}
              
              {/* Original message (quoted/forwarded part) */}
              {emailContent.original && (
                <div className="mt-4 pl-4 border-l-4 border-border bg-muted/50 p-3 rounded">
                  <div className="text-xs text-muted-foreground mb-2">
                    On {formatDate(msg.messageDate)}, {msg.from} wrote:
                  </div>
                  <div 
                    dangerouslySetInnerHTML={{ 
                      __html: parseEmailBody(emailContent.original) 
                    }}
                    className="prose prose-sm max-w-none text-foreground"
                  />
                </div>
              )}
            </>
          ) : (
            <div 
              dangerouslySetInnerHTML={{ 
                __html: parseEmailBody(msg.body) 
              }}
              className="prose prose-sm max-w-none"
            />
          )}
        </div>
        
        {/* Attachments */}
        {msg.attachments && msg.attachments.length > 0 && (
          <div className="mt-3 pt-3 border-t border-border">
            <div className="flex flex-wrap gap-2">
              {msg.attachments.map((attachment, idx) => (
                <button
                  key={idx}
                  onClick={() => openAttachment(attachment)}
                  className="flex items-center gap-2 px-3 py-1.5 bg-muted/50 hover:bg-accent rounded-md text-sm text-foreground transition-colors border border-border"
                >
                  <Paperclip size={14} />
                  <span>{attachment.filename || `Attachment ${idx + 1}`}</span>
                  {attachment.size && (
                    <span className="text-xs text-muted-foreground/70">
                      ({formatFileSize(attachment.size)})
                    </span>
                  )}
                </button>
              ))}
            </div>
          </div>
        )}
        
        {/* Separator between messages */}
        {!isLast && <div className="my-4 border-t border-border"></div>}
      </div>
    );
  });
};
  return (
    <div className="h-full flex flex-col bg-card">
      {/* ================= TOP NAV =================
          Was a 248px left column. Moved to a single row across the top so the
          notification list gets the full width - the column was costing more
          horizontal space than its four links needed. */}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-b px-4 py-2.5">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          Inbox+
        </h1>

        <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground/70">
          Shared
        </span>

        <nav className="flex flex-wrap items-center gap-1">
          <button
            type="button"
            onClick={() => {
              setViewMode("inbox");
              setSelectedRows([]);
            }}
            className={`flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-sm transition-colors ${
              viewMode === "inbox"
                ? "bg-blue-50 font-medium text-blue-700"
                : "text-gray-700 hover:bg-accent"
            }`}
          >
            <Mail className="h-4 w-4 shrink-0" />
            All notifications
            {unreadCount > 0 && (
              <span
                title={`${unreadCount} new`}
                className="rounded-full bg-emerald-500 px-1.5 py-0.5 text-[10px] font-semibold leading-none text-white"
              >
                {unreadCount > 99 ? "99+" : unreadCount}
              </span>
            )}
            {totalCount > 0 && (
              <span
                title={`${totalCount} notifications in total`}
                className="text-[11px] font-normal text-muted-foreground/70"
              >
                {totalCount}
              </span>
            )}
          </button>

          {/* No mention data in the app yet, so this is shown disabled rather
              than as a link that goes nowhere. */}
          <button
            type="button"
            disabled
            title="Mentions are not available yet"
            className="flex cursor-not-allowed items-center gap-1.5 rounded-md px-2.5 py-1.5 text-sm text-muted-foreground/70"
          >
            <AtSign className="h-4 w-4 shrink-0" />
            Mentions
          </button>

          <button
            type="button"
            onClick={() => {
              setViewMode("archived");
              setSelectedRows([]);
            }}
            className={`flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-sm transition-colors ${
              viewMode === "archived"
                ? "bg-blue-50 font-medium text-blue-700"
                : "text-gray-700 hover:bg-accent"
            }`}
          >
            <Archive className="h-4 w-4 shrink-0" />
            Archived
            {/* Same split as All notifications: anything unread in here still
                carries a New tag, so the tab says so rather than only giving
                the total. */}
            {archivedUnreadCount > 0 && (
              <span
                title={`${archivedUnreadCount} new`}
                className="rounded-full bg-emerald-500 px-1.5 py-0.5 text-[10px] font-semibold leading-none text-white"
              >
                {archivedUnreadCount > 99 ? "99+" : archivedUnreadCount}
              </span>
            )}
            {archivedTotalCount > 0 && (
              <span
                title={`${archivedTotalCount} archived in total`}
                className="text-[11px] text-muted-foreground/70"
              >
                {archivedTotalCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setFilterDrawerOpen(true)}
            className="flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-sm text-blue-600 transition-colors hover:bg-blue-50"
          >
            <Settings2 className="h-4 w-4 shrink-0" />
            Manage notifications
          </button>
        </nav>
      </div>

        {/* Loading indicator */}
        {loading && (
          <div className="flex items-center justify-center p-2 bg-muted/50 border-b">
            <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-blue-600"></div>
            <span className="ml-2 text-sm text-muted-foreground">Loading...</span>
          </div>
        )}

        {/* ================= TOOLBAR ================= */}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b px-4 py-2.5">
          <input
            type="checkbox"
            className="h-4 w-4"
            checked={
              filteredThreads.length > 0 &&
              selectedRows.length === filteredThreads.length
            }
            onChange={(e) =>
              setSelectedRows(
                e.target.checked ? filteredThreads.map((t) => t._id) : [],
              )
            }
          />

          {viewMode === "inbox" ? (
            <button
              type="button"
              onClick={handleBulkArchive}
              disabled={selectedRows.length === 0}
              className="flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground disabled:cursor-not-allowed disabled:text-muted-foreground/50"
            >
              <Check className="h-4 w-4" />
              Archive for me
            </button>
          ) : (
            <button
              type="button"
              onClick={handleBulkUnarchive}
              disabled={selectedRows.length === 0}
              className="flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground disabled:cursor-not-allowed disabled:text-muted-foreground/50"
            >
              <Undo2 className="h-4 w-4" />
              Restore to Inbox
            </button>
          )}

          <button
            type="button"
            onClick={() => setSelectedRows(filteredThreads.map((t) => t._id))}
            className="text-sm text-blue-600 hover:underline"
          >
            Select all {filteredThreads.length} on this page
          </button>

          <span className="text-sm text-muted-foreground">
            {selectedRows.length} selected
          </span>

          <div className="ml-auto flex items-center gap-2">
            <div className="relative w-56">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground/70" />
              <Input
                className="h-9 pl-9"
                placeholder={`Search ${viewMode === "inbox" ? "notifications" : "archived"}`}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            <button
              type="button"
              onClick={() => setSortNewestFirst((v) => !v)}
              className="flex items-center gap-1.5 whitespace-nowrap rounded-md px-2 py-1 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
              title="Change sort order"
            >
              <ArrowUpDown className="h-3.5 w-3.5" />
              {sortNewestFirst ? "Newest first" : "Oldest first"}
            </button>

            <ShadButton
              variant="outline"
              size="sm"
              onClick={() => setFilterDrawerOpen(true)}
            >
              <SlidersHorizontal className="mr-1.5 h-3.5 w-3.5" />
              Filter
              {activeFilterCount > 0 && (
                <span className="ml-1.5 rounded-full bg-blue-600 px-1.5 py-0.5 text-[10px] font-semibold leading-none text-white">
                  {activeFilterCount}
                </span>
              )}
            </ShadButton>
          </div>
        </div>

        {/* One page at a time (robustness #1): where we are, and the way on. */}
        {range.matched > 0 && (
          <div className="flex items-center justify-end gap-3 border-b border-border px-4 py-1.5 text-xs text-muted-foreground">
            <span>
              {range.from}-{range.to} of {range.matched}
            </span>
            <button
              type="button"
              disabled={!range.hasPrev}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="rounded px-2 py-1 hover:bg-accent disabled:cursor-not-allowed disabled:opacity-40"
              aria-label="Previous page"
            >
              ‹ Prev
            </button>
            <button
              type="button"
              disabled={!range.hasNext}
              onClick={() => setPage((p) => p + 1)}
              className="rounded px-2 py-1 hover:bg-accent disabled:cursor-not-allowed disabled:opacity-40"
              aria-label="Next page"
            >
              Next ›
            </button>
          </div>
        )}

        {/* ================= LIST ================= */}
        <div className="flex-1 overflow-auto">
          {filteredThreads.length === 0 ? (
            <div className="p-10 text-center text-sm text-muted-foreground">
              {viewMode === "inbox"
                ? "No notifications found"
                : "No archived notifications"}
            </div>
          ) : (
            <ul className="divide-y divide-border">
              {filteredThreads.map((thread) => (
                <li
                  key={thread._id}
                  className="group bg-card transition-colors hover:bg-accent/60"
                >
                  {/* Clicking anywhere on the row expands it, so the separate
                      chevron is gone. The interactive controls below stop
                      propagation so they do not expand the row on their way. */}
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => toggleRow(thread._id)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        toggleRow(thread._id);
                      }
                    }}
                    className="flex cursor-pointer items-center gap-4 px-5 py-4"
                  >
                    {/* ICON - becomes the checkbox on hover, as in the
                        reference. A selected row keeps the checkbox visible
                        so the selection is still obvious once the pointer
                        moves away. */}
                    {(() => {
                      const { Icon, className } = getNotificationIcon(
                        thread.latest?.subject,
                      );
                      const isSelected = selectedRows.includes(thread._id);
                      return (
                        <span
                          className="relative flex h-8 w-8 shrink-0 items-center justify-center"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <Icon
                            className={`h-[22px] w-[22px] transition-opacity ${className} ${
                              isSelected ? "opacity-0" : "group-hover:opacity-0"
                            }`}
                          />
                          <input
                            type="checkbox"
                            aria-label="Select notification"
                            className={`absolute h-4 w-4 cursor-pointer transition-opacity ${
                              isSelected
                                ? "opacity-100"
                                : "opacity-0 group-hover:opacity-100"
                            }`}
                            checked={isSelected}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setSelectedRows((prev) => [...prev, thread._id]);
                              } else {
                                setSelectedRows((prev) =>
                                  prev.filter((id) => id !== thread._id),
                                );
                              }
                            }}
                          />
                        </span>
                      );
                    })()}

                    {/* Separator between the symbol and the subject. */}
                    <span className="h-9 w-px shrink-0 bg-input" />

                    {/* NOTIFICATION - min-w-0 is what lets this truncate
                        instead of pushing the columns off the right edge. */}
                    <div className="min-w-0 flex-1">
                      {/* The subject and the New tag share a row, with the
                          subject truncating so a long one cannot push the tag
                          off the edge. An unread thread also reads bolder,
                          which is the usual mail convention and does not rely
                          on spotting a small green tag. */}
                      <div className="flex items-center gap-2">
                        <div
                          className={`min-w-0 truncate text-sm text-foreground ${
                            thread.latest?.isRead ? "" : "font-semibold"
                          }`}
                        >
                          {renderLinkedSubject(thread.latest?.subject, navigate)}
                        </div>

                        {!thread.latest?.isRead && (
                          <span
                            title="Not opened yet"
                            className="shrink-0 rounded-full bg-emerald-500 px-1.5 py-0.5 text-[10px] font-semibold leading-none text-white"
                          >
                            New
                          </span>
                        )}
                      </div>
                      <div className="truncate text-xs text-muted-foreground">
                        {(() => {
                          const preview = getPreview(thread.latest?.body || "");
                          return preview.length > 120
                            ? `${preview.slice(0, 120).trimEnd()}...`
                            : preview;
                        })()}
                      </div>
                    </div>

                    {/* DATE */}
                    {/* tabular-nums keeps every digit the same width, so the
                        column cannot shift with the value; left-aligned in a
                        fixed cell means the date always starts at the same
                        x down the whole list. */}
                    <div className="w-[170px] shrink-0 whitespace-nowrap text-left text-xs tabular-nums text-muted-foreground">
                      {formatDate(thread.latest?.messageDate)}
                    </div>

                    {/* ATTACHMENT */}
                    <div className="w-[150px] shrink-0 text-right">
                      {thread.latest?.attachments?.[0] ? (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            openAttachment(thread.latest.attachments[0]);
                          }}
                          className="inline-flex max-w-full items-center gap-1 text-xs text-blue-600 hover:underline"
                          title={thread.latest.attachments[0].filename}
                        >
                          <Paperclip className="h-3.5 w-3.5 shrink-0" />
                          <span className="truncate">
                            {thread.latest.attachments[0].filename}
                          </span>
                        </button>
                      ) : (
                        <span className="text-xs text-muted-foreground/70">&mdash;</span>
                      )}
                    </div>

                    {/* MARK AS READ */}
                    <div className="w-9 shrink-0 text-center">
                      {thread.latest?.isRead ? (
                        <span
                          title="Already read"
                          className="inline-flex h-8 w-8 items-center justify-center text-muted-foreground/70"
                        >
                          <MailOpen className="h-[18px] w-[18px]" />
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleMarkAsRead(thread._id);
                          }}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                          title="Mark as read"
                          aria-label="Mark as read"
                        >
                          <MailOpen className="h-[18px] w-[18px]" />
                        </button>
                      )}
                    </div>

                    {/* ARCHIVE - a bare tick used to sit here, which said
                        nothing about what it would do. */}
                    <div className="w-9 shrink-0 text-center">
                      {viewMode === "inbox" ? (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleArchiveThread(thread._id);
                          }}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                          title="Archive - move out of Inbox"
                          aria-label="Archive notification"
                        >
                          <Archive className="h-[18px] w-[18px]" />
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleUnarchiveThread(thread._id);
                          }}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-md text-emerald-600 transition-colors hover:bg-emerald-50"
                          title="Restore to Inbox"
                          aria-label="Restore to Inbox"
                        >
                          <Undo2 className="h-[18px] w-[18px]" />
                        </button>
                      )}
                    </div>

                    {/* OPEN - kept, but placed after Archive so the requested
                        column order holds and the shortcut is not lost. */}
                    <div className="w-9 shrink-0 text-center">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          const mongoId = extractMongoId(thread.latest?.subject);
                          if (!mongoId) {
                            showToast({
                              title: "Not Available",
                              description:
                                "No account link found for this notification",
                              type: "warning",
                              duration: 3000,
                            });
                            return;
                          }
                          navigate(buildAccountPath(mongoId));
                        }}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-md text-blue-600 transition-colors hover:bg-blue-50"
                        title="Open the related account"
                        aria-label="Open the related account"
                      >
                        <ExternalLink className="h-[18px] w-[18px]" />
                      </button>
                    </div>
                  </div>

                  {expandedRows.includes(thread._id) && (
                        <div className="border-t bg-card">
                          {/* PMS-129: every file in the thread in one place
                              when it is spread over several messages. */}
                          {(thread.messages || []).filter(
                            (m) => m?.attachments?.length > 0,
                          ).length > 1 && (
                            <div className="border-b border-border bg-muted/30 px-5 py-4">
                              <AttachmentGrid
                                title="All attachments in this thread"
                                attachments={threadAttachments(thread)}
                                onOpen={openAttachment}
                                onDownload={downloadAttachment}
                                onOpenDocuments={
                                  accountDocumentsPath(
                                    extractMongoId(thread.latest?.subject),
                                  )
                                    ? () =>
                                        openClientDocuments(
                                          extractMongoId(thread.latest?.subject),
                                        )
                                    : undefined
                                }
                              />
                            </div>
                          )}
                          {thread.messages?.map((msg, index) => (
                            <div key={index} className="p-5">
                              {/* Header */}
                              <div className="flex items-start justify-between">
                                <div className="flex gap-3">
                                  {/* <FileText
                                    size={18}
                                    className="text-muted-foreground mt-1"
                                  /> */}

                                  <div>
                                    {/* <div className="text-sm font-medium text-foreground">
                                      {renderLinkedSubject(
                                        thread.latest?.subject,
                                      )}
                                    </div> */}

                                    {/* <div className="text-xs text-muted-foreground mt-1">
                                      {msg.from}
                                    </div> */}
                                  </div>
                                </div>

                                <div className="text-xs text-muted-foreground">
                                  {formatDate(msg.messageDate)}
                                </div>
                              </div>

                              {/* Body */}
                              <div className="mt-4 pl-8">
                                <div
                                  dangerouslySetInnerHTML={{
                                    __html: msg.body || "",
                                  }}
                                  className="email-body"
                                />
                              </div>

                              {/* Attachments */}
                              {/* PMS-129: file cards, right-click for
                                  Open / Download / client's Documents. */}
                              {msg.attachments?.length > 0 && (
                                <div className="mt-5 pl-8">
                                  <AttachmentGrid
                                    title={
                                      msg.attachments.length > 1
                                        ? "Attachments"
                                        : "Attachment"
                                    }
                                    attachments={msg.attachments}
                                    onOpen={openAttachment}
                                    onDownload={downloadAttachment}
                                    onOpenDocuments={
                                      accountDocumentsPath(
                                        msg.accountId ||
                                          extractMongoId(thread.latest?.subject),
                                      )
                                        ? () =>
                                            openClientDocuments(
                                              msg.accountId ||
                                                extractMongoId(
                                                  thread.latest?.subject,
                                                ),
                                            )
                                        : undefined
                                    }
                                  />
                                </div>
                              )}

                              {/* Action Bar */}
                              <div className="mt-6 flex items-center gap-8 border-t pt-4 text-sm">
                                <button
                                  onClick={() =>
                                    handleArchiveThread(thread._id)
                                  }
                                  className="flex items-center gap-2 text-teal-600 hover:text-teal-700"
                                >
                                  <Archive size={15} />
                                  Archive for me
                                </button>

                                {/* <button className="flex items-center gap-2 text-teal-600 hover:text-teal-700">
                                  <RefreshCw size={15} />
                                  Archive for everyone
                                </button> */}

                               <button
  onClick={() => {
    const mongoId = extractMongoId(thread.latest?.subject);

    if (!mongoId) {
      showToast({
        title: "Not Available",
        description: "No account link found for this notification",
        type: "warning",
        duration: 3000,
      });
      return;
    }

    navigate(buildAccountPath(mongoId));
  }}
  className="flex items-center gap-2 text-muted-foreground hover:text-foreground"
>
  <ExternalLink size={15} />
  Go to...
</button>

{/* Same destination, but in its own window, so the record can be worked
    on alongside the inbox - or alongside another copy of itself. Opening
    it more than once simply gives another window. */}
<button
  onClick={() => {
    const mongoId = extractMongoId(thread.latest?.subject);

    if (!mongoId) {
      showToast({
        title: "Not Available",
        description: "No account link found for this notification",
        type: "warning",
        duration: 3000,
      });
      return;
    }

    // A new tab is outside the router, so it needs the /admin basename -
    // buildAccountPath (router-relative) opened a 404 page here.
    const win = window.open(accountWindowUrl(mongoId), "_blank");
    if (win) {
      // Severed directly rather than via the "noopener" feature, which
      // makes window.open return null even on success and would cost us
      // the blocked-popup check below.
      try {
        win.opener = null;
      } catch {
        // Cross-origin; nothing to do.
      }
    } else {
      showToast({
        title: "Pop-up blocked",
        description:
          "Allow pop-ups for this site to open it in a separate window.",
        type: "warning",
        duration: 4000,
      });
    }
  }}
  className="flex items-center gap-2 text-muted-foreground hover:text-foreground"
>
  <Copy size={15} />
  Open in new window
</button>
                              </div>
                            </div>
                          ))}
                        </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>

      {selectedThread && (
        <div className="fixed inset-0 bg-black/40 z-50 flex justify-end">
          <div className="w-[700px] bg-card h-full overflow-auto">
            <div className="flex justify-between items-center p-4 border-b sticky top-0 bg-card z-10">
              <h2 className="font-semibold text-lg">
                {renderLinkedSubject(selectedThread.latest?.subject, navigate)}
              </h2>
              <div className="flex gap-2">
                {viewMode === "inbox" ? (
                  <ShadButton
                    variant="outline"
                    size="sm"
                    onClick={() => handleArchiveThread(selectedThread._id)}
                  >
                    <Archive size={14} />
                  </ShadButton>
                ) : (
                  <ShadButton
                    variant="outline"
                    size="sm"
                    onClick={() => handleUnarchiveThread(selectedThread._id)}
                    className="text-green-600"
                  >
                    <Undo2 size={14} />
                  </ShadButton>
                )}

                <ShadButton
                  variant="ghost"
                  size="sm"
                  onClick={() => setSelectedThread(null)}
                >
                  <X size={16} />
                </ShadButton>
              </div>
            </div>

            <div className="p-6 space-y-6">
              {selectedThread.messages?.map((msg, index) => (
                <div
                  key={msg.messageId || index}
                  className="border rounded-lg p-4 bg-card shadow-sm"
                >
                  {/* Message Body */}
                  <div className="prose max-w-none mb-4">
                    {msg.body ? (
                      <div
                        dangerouslySetInnerHTML={{ __html: msg.body }}
                        className="email-body"
                      />
                    ) : (
                      <p className="text-muted-foreground italic">
                        No content available
                      </p>
                    )}
                  </div>

                  {/* Attachments */}
                  {msg.attachments && msg.attachments.length > 0 && (
                    <div className="mt-4 pt-3 border-t">
                      <div className="text-sm font-medium text-foreground mb-2">
                        Attachments ({msg.attachments.length}):
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {msg.attachments.map((attachment, idx) => (
                          <button
                            key={idx}
                            onClick={() => openAttachment(attachment)}
                            className="flex items-center gap-2 px-3 py-2 bg-blue-50 hover:bg-blue-100 rounded-md text-sm text-blue-700 transition-colors border border-blue-200"
                          >
                            <Paperclip size={14} />
                            <span>
                              {attachment.filename || `Attachment ${idx + 1}`}
                            </span>
                            {attachment.size && (
                              <span className="text-xs text-muted-foreground ml-1">
                                ({formatFileSize(attachment.size)})
                              </span>
                            )}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* <Sheet open={filterDrawerOpen} onOpenChange={setFilterDrawerOpen}>
        <SheetContent side="right">
          <SheetHeader>
            <SheetTitle>Filters</SheetTitle>
          </SheetHeader>

          <div className="mt-6 space-y-6">
           
            <div>
              <h4 className="text-sm font-medium text-muted-foreground mb-3">
                Categories
              </h4>
              <div className="space-y-2">
                {filterCategories.map((category) => (
                  <button
                    key={category.key}
                    onClick={() => handleFilterChange(category.key)}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-md transition-colors ${
                      activeFilters[category.key]
                        ? "bg-blue-50 text-blue-700 border border-blue-200"
                        : "hover:bg-accent/60 text-gray-700"
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-sm">{category.label}</span>
                      {category.key !== "all" && (
                        <span className="text-xs text-muted-foreground/70">
                          ({category.keywords.length} keywords)
                        </span>
                      )}
                    </div>
                    {activeFilters[category.key] && (
                      <Check size={16} className="text-blue-600" />
                    )}
                  </button>
                ))}
              </div>
            </div>

            
            {!activeFilters.all &&
              Object.keys(activeFilters).some(
                (key) => key !== "all" && activeFilters[key],
              ) && (
                <div className="p-3 bg-blue-50 rounded-md">
                  <p className="text-xs text-blue-700">
                    <span className="font-medium">Active filters:</span>{" "}
                    {Object.keys(activeFilters)
                      .filter((key) => key !== "all" && activeFilters[key])
                      .map(
                        (key) =>
                          filterCategories.find((f) => f.key === key)?.label,
                      )
                      .filter(Boolean)
                      .join(", ")}
                  </p>
                  <p className="text-xs text-blue-600 mt-1">
                    Searching in subject, body, and sender
                  </p>
                </div>
              )}

            
            <div className="pt-4 border-t">
              <ShadButton
                variant="outline"
                size="sm"
                className="w-full"
                onClick={() => {
                  const newFilters = {};
                  Object.keys(activeFilters).forEach((key) => {
                    newFilters[key] = key === "all";
                  });
                  setActiveFilters(newFilters);
                }}
              >
                Clear All Filters
              </ShadButton>
            </div>

            
            <ShadButton
              className="w-full bg-blue-600 hover:bg-blue-700"
              onClick={() => setFilterDrawerOpen(false)}
            >
              Apply Filters
            </ShadButton>
          </div>
        </SheetContent>
      </Sheet> */}
<Sheet open={filterDrawerOpen} onOpenChange={setFilterDrawerOpen}>
  <SheetContent side="right" className="flex flex-col p-0">
    <SheetHeader className="px-6 pt-6">
      <SheetTitle>Filters</SheetTitle>
    </SheetHeader>

    {/* Scrollable middle section */}
    <div className="flex-1 overflow-y-auto px-6 mt-6 space-y-6">
      {/* Filter Categories */}
      <div>
        <h4 className="text-sm font-medium text-muted-foreground mb-3">
          Categories
        </h4>
        <div className="space-y-2">
          {filterCategories.map((category) => (
            <button
              key={category.key}
              onClick={() => handleFilterChange(category.key)}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-md transition-colors ${
                activeFilters[category.key]
                  ? "bg-blue-50 text-blue-700 border border-blue-200"
                  : "hover:bg-accent/60 text-gray-700"
              }`}
            >
              <div className="flex items-center gap-2">
                <span className="text-sm">{category.label}</span>
                {category.key !== "all" && (
                  <span className="text-xs text-muted-foreground/70">
                    ({category.keywords.length} keywords)
                  </span>
                )}
              </div>
              {activeFilters[category.key] && (
                <Check size={16} className="text-blue-600" />
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Active Filters Summary */}
      {!activeFilters.all &&
        Object.keys(activeFilters).some(
          (key) => key !== "all" && activeFilters[key],
        ) && (
          <div className="p-3 bg-blue-50 rounded-md">
            <p className="text-xs text-blue-700">
              <span className="font-medium">Active filters:</span>{" "}
              {Object.keys(activeFilters)
                .filter((key) => key !== "all" && activeFilters[key])
                .map(
                  (key) =>
                    filterCategories.find((f) => f.key === key)?.label,
                )
                .filter(Boolean)
                .join(", ")}
            </p>
            <p className="text-xs text-blue-600 mt-1">
              Searching in subject, body, and sender
            </p>
          </div>
        )}
    </div>

    {/* Fixed footer with action buttons */}
    <div className="px-6 pb-6 pt-4 border-t space-y-3">
      <ShadButton
        variant="outline"
        size="sm"
        className="w-full"
        onClick={() => {
          const newFilters = {};
          Object.keys(activeFilters).forEach((key) => {
            newFilters[key] = key === "all";
          });
          setActiveFilters(newFilters);
        }}
      >
        Clear All Filters
      </ShadButton>

      <ShadButton
        className="w-full bg-blue-600 hover:bg-blue-700"
        onClick={() => setFilterDrawerOpen(false)}
      >
        Apply Filters
      </ShadButton>
    </div>
  </SheetContent>
</Sheet>
    </div>
  );
}

