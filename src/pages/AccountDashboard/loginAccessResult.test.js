import fs from "fs";
import path from "path";
import { loginOutcome, summarizeLoginUpdates } from "./loginAccessResult";

describe("loginOutcome", () => {
  it("is null when Login is not being turned on", () => {
    expect(loginOutcome({ requested: undefined, wasOn: false, response: {} })).toBeNull();
    expect(loginOutcome({ requested: false, wasOn: true, response: {} })).toBeNull();
  });

  it("says the email was sent when the server sent it", () => {
    const response = { activationEmail: { ok: true, channel: "mail-service" } };
    expect(loginOutcome({ requested: true, wasOn: false, response })).toEqual({ kind: "sent" });
  });

  it("gives the server's reason when the email could not be sent", () => {
    const response = { activationEmail: { ok: false, message: "No mailbox connected" } };
    expect(loginOutcome({ requested: true, wasOn: false, response })).toEqual({
      kind: "failed",
      reason: "No mailbox connected",
    });
  });

  it("treats no email attempt on a newly enabled Login as already activated", () => {
    expect(loginOutcome({ requested: true, wasOn: false, response: { message: "ok" } })).toEqual({
      kind: "already_activated",
    });
    expect(loginOutcome({ requested: true, wasOn: false, response: undefined })).toEqual({
      kind: "already_activated",
    });
  });

  it("says Login was already on when it was", () => {
    expect(loginOutcome({ requested: true, wasOn: true, response: {} })).toEqual({ kind: "already_on" });
  });
});

describe("summarizeLoginUpdates", () => {
  const ok = (id, name, outcome) => ({ contactId: id, name, outcome, error: null });

  it("is a plain success when Login was not part of the change", () => {
    const s = summarizeLoginUpdates([ok("1", "A", null), ok("2", "B", null)]);
    expect(s.type).toBe("success");
    expect(s.title).toBe("Contact settings updated");
    expect(s.description).toBe("The selected contact settings have been updated successfully.");
  });

  it("names who was emailed and who was already activated", () => {
    const s = summarizeLoginUpdates([
      ok("1", "Ann", { kind: "sent" }),
      ok("2", "Bob", { kind: "already_activated" }),
    ]);
    expect(s.type).toBe("success");
    expect(s.description).toContain("Activation email sent to 1 contact: Ann.");
    expect(s.description).toContain("1 contact already activated, so no email was needed: Bob.");
    expect(s.description).toContain("Reset password");
  });

  it("warns when an activation email could not be sent, with the reason", () => {
    const s = summarizeLoginUpdates([ok("1", "Ann", { kind: "failed", reason: "No mailbox connected" })]);
    expect(s.type).toBe("warning");
    expect(s.title).toBe("Contact settings updated, but an email was not sent");
    expect(s.description).toContain("Activation email could not be sent to 1 contact: Ann (No mailbox connected).");
  });

  it("says when Login was already on and no new email went out", () => {
    const s = summarizeLoginUpdates([ok("1", "Ann", { kind: "already_on" })]);
    expect(s.description).toContain("Login was already on for 1 contact, so no new email was sent: Ann.");
  });

  it("reports failed saves as an error and still lists what worked", () => {
    const s = summarizeLoginUpdates([
      ok("1", "Ann", { kind: "sent" }),
      { contactId: "2", name: "Bob", outcome: null, error: new Error("500") },
    ]);
    expect(s.type).toBe("error");
    expect(s.title).toBe("Some contact settings were not saved");
    expect(s.description).toContain("Could not save 1 contact: Bob.");
    expect(s.description).toContain("Activation email sent to 1 contact: Ann.");
  });

  it("counts a contact once even when it appears in two selected accounts", () => {
    const s = summarizeLoginUpdates([
      ok("1", "Ann", { kind: "already_activated" }),
      ok("1", "Ann", { kind: "already_activated" }),
    ]);
    expect(s.description).toContain("1 contact already activated");
  });

  it("lists three names, then how many more", () => {
    const s = summarizeLoginUpdates(
      ["A", "B", "C", "D", "E"].map((n) => ok(n, n, { kind: "sent" })),
    );
    expect(s.description).toContain("Activation email sent to 5 contacts: A, B, C and 2 more.");
  });
});

// Render tests are blocked in this repo, so the wiring is checked in the source.
const read = (rel) => fs.readFileSync(path.join(__dirname, rel), "utf8");
const liveCode = (src) =>
  src
    .split(/\r?\n/)
    .filter((l) => !l.trim().startsWith("//"))
    .join("\n");

describe("wiring", () => {
  it("Manage Contact Settings reports what turning Login on did", () => {
    const src = liveCode(read("../BulkActions/ManageContactSettings.js"));
    expect(src).toMatch(/from "\.\.\/AccountDashboard\/loginAccessResult"/);
    expect(src).toContain("Promise.allSettled(");
    expect(src).toContain("loginOutcome(");
    expect(src).toContain("summarizeLoginUpdates(");
  });

  it("the account page shows the activation badge whatever the Login switch says", () => {
    const src = liveCode(read("./Info.js"));
    expect(src).not.toMatch(/const badge = c\.canLogin/);
    expect(src).toMatch(/const badge =\s*ACTIVATION_BADGES\[activationStatusOf\(c\.contact\)\]/);
  });
});
