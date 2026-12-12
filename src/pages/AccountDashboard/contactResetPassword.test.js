import fs from "fs";
import path from "path";
import { sendContactPasswordReset } from "./contactResetPassword";

// v1.100.0: Accounts → contact → Reset Password used to POST to
// `${REACT_APP_AUTH_USER}/auth/forgot-password`: no such route (the login
// service serves /api/auth/...), and the wrong service anyway (it resets team
// members, not contacts). It then said "sent" whatever happened.

const contact = (over = {}) => ({
  canLogin: true,
  contact: { contactName: "Jordan Lee", email: "jordan@example.com", ...over },
});

describe("sendContactPasswordReset", () => {
  it("asks the contacts service to send the reset email to the contact", async () => {
    const forgot = jest.fn().mockResolvedValue({ data: { success: true } });
    const out = await sendContactPasswordReset(contact(), forgot);
    expect(forgot).toHaveBeenCalledWith({ email: "jordan@example.com" });
    expect(out).toEqual({ ok: true, message: "Password reset email sent to jordan@example.com." });
  });

  it("does not call the server when the contact has no email", async () => {
    const forgot = jest.fn();
    const out = await sendContactPasswordReset(contact({ email: "  " }), forgot);
    expect(forgot).not.toHaveBeenCalled();
    expect(out.ok).toBe(false);
    expect(out.message).toMatch(/no email address/i);
  });

  it("shows the server's reason, e.g. a contact who has not activated yet", async () => {
    const err = Object.assign(new Error("Request failed"), {
      response: { status: 400, data: { error: "Account is not activated. Please activate your account first." } },
    });
    const out = await sendContactPasswordReset(contact(), jest.fn().mockRejectedValue(err));
    expect(out).toEqual({
      ok: false,
      message: "Reset email not sent: Account is not activated. Please activate your account first.",
    });
  });

  it("never claims success when the request fails without a reason", async () => {
    const out = await sendContactPasswordReset(contact(), jest.fn().mockRejectedValue(new Error("Network Error")));
    expect(out.ok).toBe(false);
    expect(out.message).toMatch(/^Reset email not sent/);
  });
});

describe("wiring", () => {
  const read = (p) => fs.readFileSync(path.join(__dirname, p), "utf8");
  const live = (src) => src.split("\n").filter((l) => !l.trim().startsWith("//")).join("\n");

  it("the contacts API calls the contacts service's forgot-password route", () => {
    expect(live(read("../../services/api.js"))).toMatch(
      /forgotPassword:\s*\(data\)\s*=>\s*accountcontactApi\.post\(\s*"\/api\/contactauth\/forgot-password",\s*data/
    );
  });

  it("Info.js no longer posts to the old auth route", () => {
    const info = live(read("Info.js"));
    expect(info).not.toMatch(/\/auth\/forgot-password/);
    expect(info).toMatch(/sendContactPasswordReset\(/);
  });
});
