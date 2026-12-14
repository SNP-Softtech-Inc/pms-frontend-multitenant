// Accounts list → Activate from file (v1.108.0).
//
// The admin uploads a CSV / Excel file (or pastes a list) of client emails.
// The server (account-contact v1.24.0) previews what Send would do, then for
// each matched contact turns Login, Notify and Email sync on for all their
// accounts (v1.109.0) and sends the
// activation email. This file reads the emails out of the file and words
// the results; it decides nothing about who is emailed.
import * as XLSX from "xlsx";

// One file. The server refuses more too.
export const MAX_FILE_EMAILS = 200;
// Emails per send request: the progress bar moves per group, and the firm's
// mailbox is not handed the whole file at once. The server's own limit.
export const SEND_GROUP = 15;

// Anything that looks like an address, wherever it is in the text: any
// column, any separator. Validation proper is the server's.
const EMAIL_IN_TEXT = /[A-Za-z0-9._%+'-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;

export const extractEmails = (text) => (String(text || "").match(EMAIL_IN_TEXT) || []).map((e) => e.trim());

const readAs = (file, how) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error || new Error("The file could not be read."));
    reader[how](file);
  });

const isExcel = (file) => /\.(xlsx|xls)$/i.test(file?.name || "");

export async function emailsFromFile(file) {
  if (isExcel(file)) {
    const data = await readAs(file, "readAsArrayBuffer");
    const book = XLSX.read(data, { type: "array" });
    const text = book.SheetNames.map((name) => XLSX.utils.sheet_to_csv(book.Sheets[name])).join("\n");
    return extractEmails(text);
  }
  return extractEmails(await readAs(file, "readAsText"));
}

export const listProblem = (emails) => {
  if (!emails?.length) return "No email addresses found. Use a CSV or Excel file with a column of emails, or paste them.";
  if (emails.length > MAX_FILE_EMAILS) {
    return `Use at most ${MAX_FILE_EMAILS} email addresses per file - this one has ${emails.length}. Split it and send the rest as a second file.`;
  }
  return null;
};

export const groups = (list, size) => {
  const out = [];
  for (let i = 0; i < list.length; i += size) out.push(list.slice(i, i + size));
  return out;
};

const PREVIEW_PARTS = [
  ["ready", "Ready to send"],
  ["alreadyActivated", "Already activated"],
  ["alreadyWelcomed", "Welcome already sent"],
  ["noAccounts", "Not linked to an account"],
  ["multiple", "Matches more than one contact"],
  ["notFound", "Not found"],
  ["invalid", "Invalid"],
  ["duplicates", "Duplicates"],
];

export const previewParts = (summary = {}) =>
  PREVIEW_PARTS.filter(([k]) => summary[k] > 0).map(([k, label]) => `${label} ${summary[k]}`);

export const OUTCOME_LABELS = {
  ready: "Ready to send",
  sent: "Sent",
  failed: "Failed",
  not_attempted: "Not attempted",
  already_activated: "Already activated",
  already_welcomed: "Welcome already sent",
  no_accounts: "Not linked to an account",
  multiple: "Matches more than one contact",
  not_found: "Not found",
  invalid: "Invalid",
  duplicate: "Duplicate",
};

const RESULT_ORDER = ["sent", "failed", "not_attempted", "already_welcomed", "already_activated", "no_accounts", "multiple", "not_found", "invalid", "duplicate"];

export const resultParts = (rows = []) =>
  RESULT_ORDER.map((o) => [o, rows.filter((r) => r.outcome === o).length])
    .filter(([, n]) => n > 0)
    .map(([o, n]) => `${OUTCOME_LABELS[o]} ${n}`);

// A cell starting with = + - @ would run as a formula when the report is
// opened in Excel; a leading apostrophe keeps it as text.
const cell = (value) => {
  let text = String(value ?? "");
  if (/^[=+\-@]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
};

export const reportCsv = (rows = []) =>
  [
    ["Email", "Contact", "Result", "Accounts", "Details"].join(","),
    ...rows.map((r) =>
      [r.email, r.contactName || "", OUTCOME_LABELS[r.outcome] || r.outcome, (r.accounts || []).join("; "), r.reason || ""]
        .map(cell)
        .join(","),
    ),
  ].join("\n") + "\n";
