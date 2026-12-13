// Accounts list → More actions → Send activation emails (v1.107.0).
//
// The admin sends activation emails for a small batch of accounts at once.
// The server (account-contact v1.23.0, POST
// /api/clientaccounts/send-activation-emails) decides who is emailed: Login
// on, not activated, has an email. This file only words the result.

// The server refuses more than this too; the limit here just says so before
// anything is sent.
export const MAX_ACTIVATION_ACCOUNTS = 15;

export const batchProblem = (count) => {
  if (!count) return "Select at least one account.";
  if (count > MAX_ACTIVATION_ACCOUNTS) {
    return `Send activation emails for at most ${MAX_ACTIVATION_ACCOUNTS} accounts at a time - ${count} are selected. Untick some and send the rest as the next batch.`;
  }
  return null;
};

const PARTS = [
  ["sent", "Sent"],
  ["alreadyActivated", "Already activated"],
  ["loginOff", "Login off"],
  ["noEmail", "No email"],
  ["failed", "Failed"],
  ["notAttempted", "Not attempted"],
  ["accountsNotFound", "Accounts not found"],
];

export const summaryParts = (summary = {}) => {
  const parts = PARTS.filter(([key]) => summary[key] > 0).map(([key, label]) => `${label} ${summary[key]}`);
  return parts.length ? parts : ["No contacts on these accounts"];
};

// Who the admin may need to do something about, most urgent first.
const ATTENTION_ORDER = ["failed", "not_attempted", "login_off", "no_email"];

export const rowsNeedingAttention = (results) =>
  (results || [])
    .filter((r) => ATTENTION_ORDER.includes(r.outcome))
    .sort((a, b) => ATTENTION_ORDER.indexOf(a.outcome) - ATTENTION_ORDER.indexOf(b.outcome));

export const OUTCOME_LABELS = {
  failed: "Failed",
  not_attempted: "Not attempted",
  login_off: "Login off",
  no_email: "No email",
};

export const requestErrorText = (error) =>
  error?.response?.data?.error || "The server could not be reached. Nothing was sent. Please try again.";
