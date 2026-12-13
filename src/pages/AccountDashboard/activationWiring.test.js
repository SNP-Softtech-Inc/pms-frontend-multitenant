// v1.106.0: the screens use contactActivation.js. Read from source, as the
// pages are too heavy to mount here. Only live (uncommented) code counts:
// these files carry commented-out copies of themselves.
const fs = require("fs");
const path = require("path");

const live = (rel) =>
  fs
    .readFileSync(path.join(__dirname, "..", rel), "utf8")
    .split(/\r?\n/)
    .filter((line) => !/^\s*\/\//.test(line))
    .join("\n");

describe("account page contact menu", () => {
  const menu = live("AccountDashboard/MenuDropdown.js");
  const info = live("AccountDashboard/Info.js");

  it("offers Resend activation email only to contacts who need it", () => {
    expect(menu).toMatch(/onResendActivation && needsActivation\(contact\)/);
    expect(menu).toContain("Resend activation email");
  });

  it("is wired to the resend endpoint", () => {
    expect(info).toMatch(/onResendActivation=\{handleResendActivation\}/);
    expect(info).toMatch(/sendContactActivation\(contact, contactsAPI\.resendActivationEmail\)/);
  });

  it("sends Reset Password for a not-activated contact to the activation email", () => {
    const reset = info.slice(info.indexOf("const handleResetPassword"));
    expect(reset.indexOf("needsActivation(contact)")).toBeGreaterThan(-1);
    expect(reset.indexOf("needsActivation(contact)")).toBeLessThan(reset.indexOf("sendContactPasswordReset"));
  });
});

describe("account creation", () => {
  const form = live("Account-Contact/AccountContactForm.js");

  it("reads the activation outcome of each created contact", () => {
    expect(form).toMatch(/data\.activationEmail\.ok === false/);
  });

  it("awaits the activation emails of linked contacts instead of fire-and-forget", () => {
    expect(form).toMatch(/await Promise\.all\(\s*selectedContacts/);
  });

  it("warns the admin when any activation email failed", () => {
    expect(form).toMatch(/if \(activationFailures\.length\)/);
    expect(form).toMatch(/activationFailuresText\(activationFailures\)/);
    expect(form).toMatch(/type: "warning"/);
  });
});
