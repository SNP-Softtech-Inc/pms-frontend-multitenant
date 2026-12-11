// src/pages/inboxPlusAttachments.js
//
// What Inbox+ says when an attachment can't be opened (PMS-3 / PMS-79).
//
// signup-login answers 409 { code: "MAILBOX_NOT_CONNECTED", accountId } when
// the file is only in a mailbox the firm is no longer connected to (it was
// never stored). The client's account Documents is then the place to find
// it, so the toast offers to go there instead of a bare error.

const MONGO_ID = /^[a-f0-9]{24}$/i;

// Basename-relative, for navigate() (see buildAccountPath in InboxPlus.js).
export const accountDocumentsPath = (accountId) =>
  MONGO_ID.test(String(accountId || "")) ? `/clients/accounts/accountsdash/docs/${accountId}/documents` : null;

// A full URL for window.open: the app is served under /admin, and a new
// window is not inside the router (PMS-79 - "Open in new window" passed the
// router-relative path and opened the wrong page).
export const accountWindowUrl = (accountId) =>
  MONGO_ID.test(String(accountId || "")) ? `/admin/clients/accounts/accountsdash/overview/${accountId}` : null;

// ---- the attachment panel (PMS-129) ----

const extensionOf = (filename) => {
  const name = String(filename || "");
  const dot = name.lastIndexOf(".");
  return dot >= 0 ? name.slice(dot + 1).toLowerCase() : "";
};

export const fileKind = (attachment) => {
  const mime = String(attachment?.mimeType || "").toLowerCase();
  const ext = extensionOf(attachment?.filename);
  if (mime === "application/pdf" || ext === "pdf") return "pdf";
  if (mime.startsWith("image/") || ["jpg", "jpeg", "png", "gif", "webp", "heic", "heif", "bmp", "tif", "tiff"].includes(ext)) return "image";
  if (mime.includes("spreadsheet") || mime.includes("excel") || ["xls", "xlsx", "xlsm", "csv", "tsv", "ods"].includes(ext)) return "sheet";
  if (mime.includes("word") || ["doc", "docx", "odt", "rtf", "txt"].includes(ext)) return "doc";
  return "other";
};

export const formatFileSize = (bytes) => {
  const n = Number(bytes);
  if (!Number.isFinite(n) || n <= 0) return "";
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${Math.round(n / 1024)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1).replace(/\.0$/, "")} MB`;
};

// Every attachment in a thread, once, newest message first - the "all files
// in one place" view the ticket asks for, instead of hunting per message.
export const threadAttachments = (thread) => {
  const messages = Array.isArray(thread?.messages) ? [...thread.messages] : [];
  messages.sort((a, b) => new Date(b?.messageDate || 0) - new Date(a?.messageDate || 0));
  const seen = new Set();
  const out = [];
  for (const msg of messages) {
    for (const att of msg?.attachments || []) {
      if (!att?.attachmentId || seen.has(att.attachmentId)) continue;
      seen.add(att.attachmentId);
      out.push({ ...att, messageId: msg.messageId, messageDate: msg.messageDate });
    }
  }
  return out;
};

export const base64ToBytes = (data) => {
  let b64 = String(data || "");
  if (b64.includes("base64,")) b64 = b64.split("base64,")[1];
  b64 = b64.replace(/\s/g, "");
  const chars = atob(b64);
  const bytes = new Uint8Array(chars.length);
  for (let i = 0; i < chars.length; i += 1) bytes[i] = chars.charCodeAt(i);
  return bytes;
};

export const attachmentErrorAction = (error) => {
  const data = error?.response?.data || {};
  if (error?.response?.status === 409 && data.code === "MAILBOX_NOT_CONNECTED") {
    const accountPath = accountDocumentsPath(data.accountId);
    return {
      title: "File no longer in the mailbox",
      description: accountPath
        ? "This file came from a mailbox that is no longer connected. Opening the client's Documents, where uploaded files are kept."
        : "This file came from a mailbox that is no longer connected, so it can't be opened from Inbox+.",
      accountPath,
    };
  }
  return {
    title: "Error",
    description: `Failed to open attachment: ${data.message || error?.message || "unknown error"}`,
    accountPath: null,
  };
};
