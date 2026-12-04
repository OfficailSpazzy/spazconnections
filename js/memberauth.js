// Sign up / log in on our own form. Wix needs a reCAPTCHA token for sign-up on this site, so the
// form shows Google's "I'm not a robot" box using Wix's public site key; then we swap Wix's
// session token for member tokens.
import { WIX_CLIENT_ID } from "/js/wix/config.js";
import { wixRequest, mintTokens, setTokens, WixApiError } from "/js/wix/client.js";
import { randomString, challengeFor } from "/js/wixlogin.js?v=5";

const VISIBLE_KEY = "6Ld0J8IcAAAAANyrnxzrRlX1xrrdXsOmsepUYosy";
const CAPTCHA_CODES = new Set(["-19971", "-19970"]);

let pendingStateToken = null;
let scriptPromise = null;

function loadRecaptcha() {
  if (scriptPromise) return scriptPromise;
  scriptPromise = new Promise((resolve, reject) => {
    window.__scRecaptchaReady = () => resolve(window.grecaptcha.enterprise);
    const s = document.createElement("script");
    s.src = "https://www.google.com/recaptcha/enterprise.js?onload=__scRecaptchaReady&render=explicit";
    s.async = true;
    s.onerror = () => { scriptPromise = null; reject(new Error("Couldn't load the security check. Check your connection and reload.")); };
    document.head.appendChild(s);
  });
  return scriptPromise;
}

export function preloadCaptcha() {
  loadRecaptcha().catch(() => {});
}

/** Renders the "I'm not a robot" box into `el`. Returns { token(), reset() }. */
export async function mountCaptcha(el) {
  const g = await loadRecaptcha();
  let token = "";
  const id = g.render(el, {
    sitekey: VISIBLE_KEY,
    callback: (t) => { token = t; },
    "expired-callback": () => { token = ""; }
  });
  return {
    token: () => token,
    reset: () => { token = ""; try { g.reset(id); } catch {} }
  };
}

function fail(msg, code) {
  return { state: "FAILURE", error: msg, code };
}

function friendly(e, kind) {
  const code = e instanceof WixApiError ? e.code : undefined;
  if (code === "-19995") return fail("That email already has an account. Log in instead.", code);
  if (code === "-19976" || code === "-19999") return fail("Wrong email or password.", code);
  if (CAPTCHA_CODES.has(code)) return fail("Please tick \"I'm not a robot\" and try again.", "captcha");
  const m = (e && e.message) || "";
  if (/password/i.test(m) && kind === "up") return fail("Pick a stronger password (at least 6 characters).", code);
  return fail(m || "Something went wrong. Try again.", code);
}

// Session token → member tokens: Wix authorizes it in a hidden frame and posts back a code.
async function tokensForSession(sessionToken) {
  const verifier = randomString(48);
  const state = randomString(24);
  const res = await wixRequest("/_api/redirects-api/v1/redirect-session", {
    body: {
      auth: {
        authRequest: {
          clientId: WIX_CLIENT_ID,
          codeChallenge: await challengeFor(verifier),
          codeChallengeMethod: "S256",
          responseMode: "web_message",
          responseType: "code",
          scope: "offline_access",
          state,
          sessionToken
        },
        prompt: "none"
      }
    }
  });
  const url = res?.redirectSession?.fullUrl;
  if (!url) throw new Error("Login couldn't finish. Try again.");
  const code = await new Promise((resolve, reject) => {
    const frame = document.createElement("iframe");
    frame.style.display = "none";
    const done = () => { window.removeEventListener("message", onMsg); clearTimeout(timer); frame.remove(); };
    const onMsg = (e) => {
      const d = e.data;
      if (!d || d.state !== state) return;
      done();
      if (d.error) reject(new Error("Login was refused: " + d.error));
      else if (d.code) resolve(d.code);
      else reject(new Error("Login couldn't finish. Try again."));
    };
    const timer = setTimeout(() => { done(); reject(new Error("Login timed out. Try again.")); }, 60000);
    window.addEventListener("message", onMsg);
    frame.src = url;
    document.body.appendChild(frame);
  });
  return mintTokens({ grantType: "authorization_code", code, codeVerifier: verifier }, "member");
}

async function finish(raw) {
  const state = raw?.state;
  if (state === "SUCCESS") {
    pendingStateToken = null;
    if (!raw.sessionToken) return fail("Wix didn't return a session. Try again.");
    setTokens(await tokensForSession(raw.sessionToken));
    try { localStorage.removeItem("sc_dash"); } catch {}
    return { state: "SUCCESS" };
  }
  if (raw?.stateToken) pendingStateToken = raw.stateToken;
  if (state === "REQUIRE_EMAIL_VERIFICATION") return { state: "EMAIL_VERIFICATION_REQUIRED" };
  if (state === "REQUIRE_OWNER_APPROVAL") return { state: "OWNER_APPROVAL_REQUIRED" };
  return fail("Something went wrong. Try again.");
}

async function send(path, body, kind, captchaToken) {
  const b = captchaToken ? Object.assign({}, body, { captchaTokens: [{ Recaptcha: captchaToken }] }) : body;
  try {
    return await finish(await wixRequest(path, { body: b }));
  } catch (e) {
    return friendly(e, kind);
  }
}

export function signUp(email, password, profile, captchaToken) {
  const body = { loginId: { email }, password };
  if (profile && (profile.firstName || profile.lastName)) body.profile = profile;
  return send("/_api/iam/authentication/v2/register", body, "up", captchaToken);
}

export function signIn(email, password, captchaToken) {
  return send("/_api/iam/authentication/v2/login", { loginId: { email }, password }, "in", captchaToken);
}

export async function verifyCode(code) {
  if (!pendingStateToken) return fail("Nothing is waiting for a code. Start again.");
  try {
    return await finish(await wixRequest("/_api/iam/verification/v1/auth/verify", { body: { code, stateToken: pendingStateToken } }));
  } catch (e) {
    return fail((e && e.message) || "That code didn't work.");
  }
}
