// Accounts → contact → Resend activation email (v1.106.0).
//
// A client whose first activation email never arrived used to have no way
// back: the only option was Reset Password, which the server refuses for an
// account that is not activated yet. This sends a new activation link through
// the contacts service (POST /api/contacts/:id/resend-activation, which makes
// a fresh link and refuses already-activated contacts).
//
// Returns { ok, message } for the admin; it only says "sent" when the server
// says the email went (account-contact v1.22.0 answers 502 with a plain
// reason when it did not).

// A login-enabled contact with an email who has not activated yet.
export const needsActivation = (c) =>
  Boolean(c && c.canLogin && c.contact && !c.contact.isActivated && (c.contact.email || "").trim());

export async function sendContactActivation(c, resendActivationEmail) {
  const email = (c?.contact?.email || "").trim();
  if (!email) {
    return { ok: false, message: "Activation email not sent: this contact has no email address." };
  }
  try {
    const { data } = await resendActivationEmail(c.contact._id, {});
    if (data?.alreadyActivated) {
      return { ok: true, message: `${c.contact.contactName || email} has already activated their account; no email was sent.` };
    }
    return { ok: true, message: `Activation email sent to ${email}.` };
  } catch (err) {
    const reason = err?.response?.data?.error;
    return {
      ok: false,
      message: `Activation email not sent: ${reason || "the server could not be reached. Please try again."}`,
    };
  }
}

// Account creation: one line per contact whose activation email failed.
// failures: [{ name, reason }]
export const activationFailuresText = (failures) => {
  if (!failures || !failures.length) return "";
  const lines = failures.map((f) => `${f.name}: ${f.reason || "the email could not be sent."}`);
  return `${lines.join(" ")} Open the account, then use the contact's menu (⋮) → Resend activation email.`;
};
