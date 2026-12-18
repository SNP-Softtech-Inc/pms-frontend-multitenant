// checkSession (v1.113.0): the app's "am I signed in?" without red 403 lines
// in the console. See sessionCheck.js.
import { checkSession, _resetSessionCheck } from "./sessionCheck";

const URL = "https://auth.example";

const httpError = (status) => Object.assign(new Error(`HTTP ${status}`), { response: { status } });

beforeEach(() => _resetSessionCheck());

describe("checkSession", () => {
  it("asks session-check, with the cookie, and returns a valid session", async () => {
    const post = jest.fn().mockResolvedValue({
      data: { signedIn: true, accessToken: "at", session: { expiresAt: "x" } },
    });

    const result = await checkSession(URL, post);

    expect(post).toHaveBeenCalledTimes(1);
    expect(post).toHaveBeenCalledWith(`${URL}/api/auth/session-check`, {}, { withCredentials: true });
    expect(result).toEqual({ status: "signed-in", accessToken: "at", session: { expiresAt: "x" } });
  });

  it("returns signed out for { signedIn: false } - a 200, so nothing red in the console", async () => {
    const post = jest.fn().mockResolvedValue({ data: { signedIn: false } });

    expect(await checkSession(URL, post)).toEqual({ status: "signed-out" });
    expect(post).toHaveBeenCalledTimes(1);
  });

  it("treats signedIn true without a token as signed out", async () => {
    const post = jest.fn().mockResolvedValue({ data: { signedIn: true } });

    expect(await checkSession(URL, post)).toEqual({ status: "signed-out" });
  });

  it("is unknown (keep the session, retry later) on a network error or 5xx", async () => {
    const network = jest.fn().mockRejectedValue(new Error("Network Error"));
    expect(await checkSession(URL, network)).toEqual({ status: "unknown" });

    _resetSessionCheck();
    const server = jest.fn().mockRejectedValue(httpError(500));
    expect(await checkSession(URL, server)).toEqual({ status: "unknown" });
  });

  describe("a server without session-check yet (404)", () => {
    it("falls back to refresh-token and returns its session", async () => {
      const post = jest
        .fn()
        .mockRejectedValueOnce(httpError(404))
        .mockResolvedValueOnce({ data: { accessToken: "old-at", session: { expiresAt: "y" } } });

      const result = await checkSession(URL, post);

      expect(post).toHaveBeenNthCalledWith(2, `${URL}/api/auth/refresh-token`, {}, { withCredentials: true });
      expect(result).toEqual({ status: "signed-in", accessToken: "old-at", session: { expiresAt: "y" } });
    });

    it.each([401, 403])("reads refresh-token's %i as signed out", async (status) => {
      const post = jest.fn().mockRejectedValueOnce(httpError(404)).mockRejectedValueOnce(httpError(status));

      expect(await checkSession(URL, post)).toEqual({ status: "signed-out" });
    });

    it("is unknown if refresh-token fails for another reason", async () => {
      const post = jest.fn().mockRejectedValueOnce(httpError(404)).mockRejectedValueOnce(httpError(502));

      expect(await checkSession(URL, post)).toEqual({ status: "unknown" });
    });
  });

  it("shares one request between callers at the same moment (no duplicate calls)", async () => {
    let resolve;
    const post = jest.fn(() => new Promise((r) => (resolve = r)));

    const a = checkSession(URL, post);
    const b = checkSession(URL, post);
    resolve({ data: { signedIn: false } });

    expect(await a).toEqual({ status: "signed-out" });
    expect(await b).toEqual({ status: "signed-out" });
    expect(post).toHaveBeenCalledTimes(1);
  });

  it("is what the app's session code and the 401 retry use - not refresh-token directly", () => {
    const fs = require("fs");
    const path = require("path");
    for (const rel of ["../context/AuthContext.js", "../services/api.js"]) {
      const live = fs
        .readFileSync(path.join(__dirname, rel), "utf8")
        .split(/\r?\n/)
        .filter((line) => !line.trim().startsWith("//"))
        .join("\n");
      expect(live).toMatch(/checkSession\(AUTH_USER_URL\)/);
      expect(live).not.toMatch(/post\(\s*`\$\{AUTH_USER_URL\}\/api\/auth\/refresh-token`/);
    }
  });

  it("asks again once the earlier request has finished", async () => {
    const post = jest.fn().mockResolvedValue({ data: { signedIn: false } });

    await checkSession(URL, post);
    await checkSession(URL, post);

    expect(post).toHaveBeenCalledTimes(2);
  });
});
