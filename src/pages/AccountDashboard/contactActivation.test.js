// Accounts → contact → Resend activation email (v1.106.0), and what account
// creation tells the admin about activation emails.
import {
  sendContactActivation,
  needsActivation,
  activationFailuresText,
} from "./contactActivation";

const contact = (overrides = {}) => ({
  canLogin: true,
  contact: { _id: "c1", contactName: "Janavi Test", email: "janavi@client.test", isActivated: false, ...overrides },
});

describe("needsActivation", () => {
  it("is true for a login-enabled contact who has not activated", () => {
    expect(needsActivation(contact())).toBe(true);
  });

  it("is false once activated, without Login, or without an email", () => {
    expect(needsActivation(contact({ isActivated: true }))).toBe(false);
    expect(needsActivation({ ...contact(), canLogin: false })).toBe(false);
    expect(needsActivation(contact({ email: "" }))).toBe(false);
    expect(needsActivation(undefined)).toBe(false);
  });
});

describe("sendContactActivation", () => {
  let mockResend;
  beforeEach(() => {
    mockResend = jest.fn();
  });

  it("calls the resend endpoint for the contact and says it was sent", async () => {
    mockResend.mockResolvedValue({ data: { success: true, activationEmail: { ok: true } } });

    const r = await sendContactActivation(contact(), mockResend);

    expect(mockResend).toHaveBeenCalledWith("c1", {});
    expect(r).toEqual({ ok: true, message: "Activation email sent to janavi@client.test." });
  });

  it("says so when the contact has already activated", async () => {
    mockResend.mockResolvedValue({ data: { success: true, alreadyActivated: true } });

    const r = await sendContactActivation(contact(), mockResend);

    expect(r.ok).toBe(true);
    expect(r.message).toMatch(/already activated/i);
  });

  it("gives the server's reason when the send failed", async () => {
    mockResend.mockRejectedValue({
      response: { status: 502, data: { success: false, error: "The firm's email account is not connected." } },
    });

    const r = await sendContactActivation(contact(), mockResend);

    expect(r).toEqual({ ok: false, message: "Activation email not sent: The firm's email account is not connected." });
  });

  it("has a fallback when the server gives no reason", async () => {
    mockResend.mockRejectedValue(new Error("Network Error"));

    const r = await sendContactActivation(contact(), mockResend);

    expect(r.ok).toBe(false);
    expect(r.message).toMatch(/^Activation email not sent: /);
    expect(r.message).not.toMatch(/Network Error/);
  });

  it("does not call the server for a contact without an email", async () => {
    const r = await sendContactActivation(contact({ email: "" }), mockResend);

    expect(mockResend).not.toHaveBeenCalled();
    expect(r).toEqual({ ok: false, message: "Activation email not sent: this contact has no email address." });
  });
});

describe("activationFailuresText", () => {
  it("is empty when nothing failed", () => {
    expect(activationFailuresText([])).toBe("");
  });

  it("names each contact and the reason, and says how to resend", () => {
    const text = activationFailuresText([
      { name: "Janavi Test", reason: "The firm's email account is not connected." },
      { name: "Ravi K", reason: "" },
    ]);

    expect(text).toContain("Janavi Test: The firm's email account is not connected.");
    expect(text).toContain("Ravi K: the email could not be sent.");
    expect(text).toMatch(/Resend activation email/);
  });
});
