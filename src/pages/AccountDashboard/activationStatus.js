// src/pages/AccountDashboard/activationStatus.js
//
// Which activation badge a login-enabled contact gets on the account page.
//
// Read from the contact itself (account details populates it), where
// account-contact keeps the truth: isActivated, and when the last activation
// link expires. The badge used to read activationStatus / isActivated from
// the account's contact entry - fields the backend does not send - so every
// login-enabled contact showed "Pending Activation", including clients who
// had been using the portal for weeks.
//
// Go/No-Go #11: a link alone doesn't mean an email went out (bulk import and
// failed sends leave links behind), so pending / expired also need
// activationEmailSentAt (account-contact v1.19.0) - the same rule as the
// Accounts list Status filter, so the two never disagree.
//
// Returns a key of ACTIVATION_BADGES in Info.js.
const timeOf = (value) => (value ? new Date(value).getTime() : NaN);

export const activationStatusOf = (contact, now = Date.now()) => {
  if (!contact) return "not_sent";
  if (contact.isActivated) return "activated";

  if (Number.isNaN(timeOf(contact.activationEmailSentAt))) return "not_sent";

  const expires = timeOf(contact.activationTokenExpires);
  return !Number.isNaN(expires) && expires >= now ? "pending" : "expired";
};
