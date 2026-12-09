// The account page's activation badge, decided from the contact record.
import { activationStatusOf } from "./activationStatus";

const NOW = new Date("2026-10-30T12:00:00Z").getTime();

describe("activationStatusOf", () => {
  it("shows an activated client as active", () => {
    expect(activationStatusOf({ isActivated: true }, NOW)).toBe("activated");
  });

  it("shows active even when an old link expiry is still stored", () => {
    expect(activationStatusOf({ isActivated: true, activationTokenExpires: "2026-10-01T00:00:00Z" }, NOW)).toBe("activated");
  });

  // An email went out (activationEmailSentAt, account-contact v1.19.0).
  const SENT = "2026-10-20T00:00:00Z";

  it("shows pending while an emailed link is still valid", () => {
    expect(activationStatusOf({ isActivated: false, activationEmailSentAt: SENT, activationTokenExpires: "2026-11-05T00:00:00Z" }, NOW)).toBe("pending");
  });

  it("shows expired once an emailed link has run out", () => {
    expect(activationStatusOf({ isActivated: false, activationEmailSentAt: SENT, activationTokenExpires: "2026-10-24T06:57:01.703Z" }, NOW)).toBe("expired");
  });

  // Same rule as the Accounts list Status filter (Go/No-Go #11): a link alone
  // isn't an email - bulk import and failed sends leave links behind.
  it("shows not activated for a link that no email is known to have carried", () => {
    expect(activationStatusOf({ isActivated: false, activationTokenExpires: "2026-11-05T00:00:00Z" }, NOW)).toBe("not_sent");
    expect(activationStatusOf({ isActivated: false, activationTokenExpires: "2026-10-24T06:57:01.703Z" }, NOW)).toBe("not_sent");
  });

  it("shows not activated when no link was ever sent", () => {
    expect(activationStatusOf({ isActivated: false }, NOW)).toBe("not_sent");
    expect(activationStatusOf({}, NOW)).toBe("not_sent");
  });

  it("does not guess from a missing contact", () => {
    expect(activationStatusOf(undefined, NOW)).toBe("not_sent");
    expect(activationStatusOf(null, NOW)).toBe("not_sent");
  });

  it("treats an emailed contact with an unreadable expiry as expired (needs a resend)", () => {
    expect(activationStatusOf({ isActivated: false, activationEmailSentAt: SENT, activationTokenExpires: "not a date" }, NOW)).toBe("expired");
  });

  it("treats an unreadable sent date as not sent", () => {
    expect(activationStatusOf({ isActivated: false, activationEmailSentAt: "not a date", activationTokenExpires: "2026-11-05T00:00:00Z" }, NOW)).toBe("not_sent");
  });
});
