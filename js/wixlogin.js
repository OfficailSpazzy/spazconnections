// Sign-up and login through Wix's hosted login page (Wix runs the CAPTCHA and email checks).
import { WIX_CLIENT_ID } from "/js/wix/config.js";
import { wixRequest, mintTokens, setTokens } from "/js/wix/client.js";

const KEY = "sc_oauth";

function b64url(bytes) {
  let s = "";
  bytes.forEach((b) => { s += String.fromCharCode(b); });
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
export function randomString(n = 32) {
  const a = new Uint8Array(n);
  crypto.getRandomValues(a);
  return b64url(a);
}
// SHA-256 in plain JS, for pages served over http where crypto.subtle is missing.
function sha256(bytes) {
  const K = [0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2];
  const H = [0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19];
  const len = bytes.length;
  const total = ((len + 9 + 63) >> 6) << 6;
  const m = new Uint8Array(total);
  m.set(bytes);
  m[len] = 0x80;
  const bits = len * 8;
  m[total - 4] = (bits >>> 24) & 255; m[total - 3] = (bits >>> 16) & 255; m[total - 2] = (bits >>> 8) & 255; m[total - 1] = bits & 255;
  const w = new Uint32Array(64);
  const rot = (x, n) => (x >>> n) | (x << (32 - n));
  for (let off = 0; off < total; off += 64) {
    for (let i = 0; i < 16; i++) w[i] = (m[off + i * 4] << 24) | (m[off + i * 4 + 1] << 16) | (m[off + i * 4 + 2] << 8) | m[off + i * 4 + 3];
    for (let i = 16; i < 64; i++) {
      const s0 = rot(w[i - 15], 7) ^ rot(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rot(w[i - 2], 17) ^ rot(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0;
    }
    let [a, b, c, d, e, f, g, h] = H;
    for (let i = 0; i < 64; i++) {
      const t1 = (h + (rot(e, 6) ^ rot(e, 11) ^ rot(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + w[i]) | 0;
      const t2 = ((rot(a, 2) ^ rot(a, 13) ^ rot(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) | 0;
      h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
    }
    H[0] = (H[0] + a) | 0; H[1] = (H[1] + b) | 0; H[2] = (H[2] + c) | 0; H[3] = (H[3] + d) | 0;
    H[4] = (H[4] + e) | 0; H[5] = (H[5] + f) | 0; H[6] = (H[6] + g) | 0; H[7] = (H[7] + h) | 0;
  }
  const out = new Uint8Array(32);
  H.forEach((v, i) => { out[i * 4] = v >>> 24; out[i * 4 + 1] = (v >>> 16) & 255; out[i * 4 + 2] = (v >>> 8) & 255; out[i * 4 + 3] = v & 255; });
  return out;
}
export async function challengeFor(verifier) {
  const data = new TextEncoder().encode(verifier);
  if (globalThis.crypto && crypto.subtle) {
    try { return b64url(new Uint8Array(await crypto.subtle.digest("SHA-256", data))); } catch {}
  }
  return b64url(sha256(data));
}
export function save(data) {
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
