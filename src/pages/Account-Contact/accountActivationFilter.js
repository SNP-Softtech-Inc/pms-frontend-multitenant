// src/pages/Account-Contact/accountActivationFilter.js
//
// The Accounts list Status filter (Go/No-Go #11): Activated accounts /
// Not activated / Pending.
//
// Reads account.activation, which account-contact (v1.19.0) puts on every
// account in the list:
//   { total, active, pending, expired, notActivated,
//     statuses: ["activated" | "not_activated" | "pending"] }
// An account matches a status when any of its contacts is in that group, so a
// partly activated firm shows under more than one - nobody who still needs an
// activation email is hidden. "Not activated" means no activation email is
// known to have gone out (contacts from before tracking included); expired
// links count as Pending and are flagged in the summary.

export const ACTIVATION_FILTER_OPTIONS = [
  { value: "activated", label: "Activated accounts" },
  { value: "not_activated", label: "Not activated" },
  { value: "pending", label: "Pending" },
];

const KNOWN = new Set(ACTIVATION_FILTER_OPTIONS.map((o) => o.value));

export const matchesActivationFilter = (account, value) => {
  // No choice, or a stale value kept in local storage: filter nothing.
  if (!value || !KNOWN.has(value)) return true;
  const statuses = account?.activation?.statuses;
  return Array.isArray(statuses) && statuses.includes(value);
};

export const activationSummaryText = (account) => {
  const a = account?.activation;
  if (!a || !a.total) return "";
  let text = `${a.active || 0} of ${a.total} active`;
  if (a.pending) {
    text += ` · ${a.pending} pending`;
    if (a.expired) text += ` (${a.expired} expired)`;
  }
  return text;
};
