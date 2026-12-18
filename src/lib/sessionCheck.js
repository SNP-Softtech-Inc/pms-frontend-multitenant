// "Am I signed in?" for the app (v1.113.0).
//
// The app used to ask POST /api/auth/refresh-token when it opened, and the
// server answers a missing or ended session with 401/403. Browsers print every
// 4xx response in red in the console and the page cannot hide it, so a plain
// visit to /admin/ while signed out showed "403 (Forbidden)" (twice: two
// callers asked at once). signup-login v1.59.0 adds POST /api/auth/session-check,
// which gives "no session" as 200 { signedIn: false }.
//
// Result:
//   { status: "signed-in", accessToken, session }
//   { status: "signed-out" }   the session is over - sign in again
//   { status: "unknown" }      network error / 5xx - keep the session, retry later
//
// If the auth server has no session-check yet (404), it falls back to
// refresh-token, so this works whichever side is deployed first.
// Callers asking at the same moment share one request.
import axios from "axios";

let inFlight = null;

const signedIn = (data) =>
  data?.accessToken
    ? { status: "signed-in", accessToken: data.accessToken, session: data.session }
    : { status: "signed-out" };

const ask = async (authUrl, post) => {
  const options = { withCredentials: true };
  try {
    const { data } = await post(`${authUrl}/api/auth/session-check`, {}, options);
    return data?.signedIn ? signedIn(data) : { status: "signed-out" };
  } catch (err) {
    if (err?.response?.status !== 404) return { status: "unknown" };
  }

  try {
    const { data } = await post(`${authUrl}/api/auth/refresh-token`, {}, options);
    return signedIn(data);
  } catch (err) {
    const status = err?.response?.status;
    return status === 401 || status === 403 ? { status: "signed-out" } : { status: "unknown" };
  }
};

export const checkSession = (authUrl, post = axios.post) => {
  if (!inFlight) {
    inFlight = ask(authUrl, post).finally(() => {
      inFlight = null;
    });
  }
  return inFlight;
};

// Tests only.
export const _resetSessionCheck = () => {
  inFlight = null;
};
