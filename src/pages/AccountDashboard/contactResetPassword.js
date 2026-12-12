// Accounts → contact → Reset Password (v1.100.0).
//
// Sends the contact the same reset email as the client portal's "Forgot
// password" page: the contacts service, POST /api/contactauth/forgot-password.
// Returns { ok, message } for the admin; it only says "sent" when the server
// accepted the request.

export async function sendContactPasswordReset(contact, forgotPassword) {
  const email = (contact?.contact?.email || "").trim();
  if (!email) {
    return { ok: false, message: "Reset email not sent: this contact has no email address." };
  }
  try {
    await forgotPassword({ email });
    return { ok: true, message: `Password reset email sent to ${email}.` };
  } catch (err) {
    const reason = err?.response?.data?.error || err?.response?.data?.message;
    return {
      ok: false,
      message: `Reset email not sent: ${reason || "the server could not be reached. Please try again."}`,
    };
  }
}
