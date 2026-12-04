// Sign-up and login through Wix's hosted login page (Wix runs the CAPTCHA and email checks).
import { WIX_CLIENT_ID } from "/js/wix/config.js";
import { wixRequest, mintTokens, setTokens } from "/js/wix/client.js";

const KEY = "sc_oauth";

function b64url(bytes) {
  let s = "";
  bytes.forEach((b) => { s += String.fromCharCode(b); });
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function randomString(n = 32) {
  const a = new Uint8Array(n);
  crypto.getRandomValues(a);
  return b64url(a);
}
async function challengeFor(verifier) {
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier));
  return b64url(new Uint8Array(hash));
}
function save(data) {
  const v = JSON.stringify(data);
  try { localStorage.setItem(KEY, v); } catch {}
  try { sessionStorage.setItem(KEY, v); } catch {}
}
function load() {
  let v = null;
  try { v = localStorage.getItem(KEY); } catch {}
  if (!v) { try { v = sessionStorage.getItem(KEY); } catch {} }
  try { return v ? JSON.parse(v) : null; } catch { return null; }
}
function clear() {
  try { localStorage.removeItem(KEY); } catch {}
  try { sessionStorage.removeItem(KEY); } catch {}
}

export function callbackUri() {
  return location.origin + "/callback.html";
}

/** Send the visitor to Wix's login / sign-up page. */
export async function startWixLogin(returnTo = "/dashboard.html") {
  const verifier = randomString(48);
  const state = randomString(24);
  const redirectUri = callbackUri();
  save({ verifier, state, redirectUri, returnTo });
  const res = await wixRequest("/_api/redirects-api/v1/redirect-session", {
    body: {
      auth: {
        authRequest: {
          redirectUri,
          clientId: WIX_CLIENT_ID,
          codeChallenge: await challengeFor(verifier),
          codeChallengeMethod: "S256",
          responseMode: "fragment",
          responseType: "code",
          scope: "offline_access",
          state
        }
      }
    }
  });
  const url = res?.redirectSession?.fullUrl;
  if (!url) throw new Error("Couldn't open the login page. Try again.");
  location.assign(url);
}

/** On callback.html: turn the code Wix sent back into member tokens. Returns where to go next. */
export async function finishWixLogin() {
  const params = new URLSearchParams(location.hash.slice(1) || location.search.slice(1));
  const saved = load();
  const error = params.get("error");
  if (error) throw new Error(params.get("errorDescription") || params.get("error_description") || "Login was cancelled.");
  const code = params.get("code");
  if (!code || !saved) throw new Error("This login link has expired. Please try again.");
  if (params.get("state") !== saved.state) throw new Error("Login check failed. Please try again.");
  const tokens = await mintTokens({ grantType: "authorization_code", code, codeVerifier: saved.verifier, redirectUri: saved.redirectUri }, "member");
  setTokens(tokens);
  clear();
  const r = saved.returnTo || "/dashboard.html";
  return r.startsWith("/") && !r.startsWith("//") ? r : "/dashboard.html";
}
