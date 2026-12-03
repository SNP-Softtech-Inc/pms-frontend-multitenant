// What turning Login on actually did, in words an admin can act on
// (PMS-104, v1.94.0).
//
// Turning Login on sends an activation email only to a contact who has not
// activated yet. A contact who already activated keeps their password and
// gets no email - by design - but the screen used to say only "updated", so
// it looked as if the email had been lost. The server already says whether
// it tried: its reply carries `activationEmail: { ok, ... }` when it did and
// nothing when it did not.

const NAMES_SHOWN = 3;

// { kind } for one contact, or null when Login was not being turned on.
//   sent              - activation email sent
//   failed            - the server tried and could not send; `reason` says why
//   already_activated - Login went from off to on, and no email was needed
//   already_on        - Login was on before, so nothing was sent again
export function loginOutcome({ requested, wasOn, response }) {
  if (requested !== true) return null;
  if (wasOn) return { kind: "already_on" };

  const email = response?.activationEmail;
  if (email?.ok === true) return { kind: "sent" };
  if (email && email.ok === false) {
    return { kind: "failed", reason: email.message || "" };
  }
  return { kind: "already_activated" };
}

const contacts = (n) => `${n} contact${n === 1 ? "" : "s"}`;

const nameList = (names) => {
  const shown = names.slice(0, NAMES_SHOWN).join(", ");
  const more = names.length - NAMES_SHOWN;
  return more > 0 ? `${shown} and ${more} more` : shown;
};

// One toast for a bulk update. Each result is
// { contactId, name, outcome: loginOutcome(...) | null, error: Error | null }.
export function summarizeLoginUpdates(results) {
  // A contact linked to two selected accounts is updated twice; say it once.
  const seen = new Set();
  const unique = results.filter((r) => {
    const key = `${r.error ? "error" : r.outcome?.kind || "none"}:${r.contactId}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  const failedSaves = unique.filter((r) => r.error);
  const byKind = (kind) => unique.filter((r) => !r.error && r.outcome?.kind === kind);
  const sent = byKind("sent");
  const failedEmails = byKind("failed");
  const activated = byKind("already_activated");
  const alreadyOn = byKind("already_on");

  const lines = [];
  if (failedSaves.length) {
    lines.push(
      `Could not save ${contacts(failedSaves.length)}: ${nameList(failedSaves.map((r) => r.name))}. Try again.`,
    );
  }
  if (sent.length) {
    lines.push(`Activation email sent to ${contacts(sent.length)}: ${nameList(sent.map((r) => r.name))}.`);
  }
  if (failedEmails.length) {
    const named = failedEmails.map((r) => (r.outcome.reason ? `${r.name} (${r.outcome.reason})` : r.name));
    lines.push(`Activation email could not be sent to ${contacts(failedEmails.length)}: ${nameList(named)}.`);
  }
  if (activated.length) {
    lines.push(
      `${contacts(activated.length)} already activated, so no email was needed: ${nameList(activated.map((r) => r.name))}. ` +
        "They sign in with their existing password; use Reset password if they have forgotten it.",
    );
  }
  if (alreadyOn.length) {
    lines.push(
      `Login was already on for ${contacts(alreadyOn.length)}, so no new email was sent: ${nameList(alreadyOn.map((r) => r.name))}.`,
    );
  }

  if (failedSaves.length) {
    return { type: "error", title: "Some contact settings were not saved", description: lines.join(" ") };
  }
  if (failedEmails.length) {
    return {
      type: "warning",
      title: "Contact settings updated, but an email was not sent",
      description: lines.join(" "),
    };
  }
  return {
    type: "success",
    title: "Contact settings updated",
    description: lines.length
      ? lines.join(" ")
      : "The selected contact settings have been updated successfully.",
  };
}
