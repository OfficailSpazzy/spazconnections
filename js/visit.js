// Logs one visit per page load for the admin's Visitors list: which page, the device, and the
// account if the visitor is logged in. Runs after the page has settled so it never slows it down.
import { API_BASE } from "/js/server.js?v=2";
import { loadTokens, accessToken } from "/js/wix/client.js";

let sent = false;
function visitorId() {
  try {
    let v = localStorage.getItem("sc_vid");
    if (!v) { v = (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2)); localStorage.setItem("sc_vid", v); }
    return v;
  } catch { return ""; }
}
export function logVisit() {
  if (sent || !API_BASE) return;
  sent = true;
  setTimeout(async () => {
    try {
      const t = loadTokens();
      const headers = { "Content-Type": "application/json" };
      if (t && t.role === "member") headers.Authorization = await accessToken();
      const body = {
        visitor: visitorId(), path: (location.pathname + location.search).slice(0, 200), ref: (document.referrer || "").slice(0, 200),
        lang: navigator.language || "", tz: (Intl.DateTimeFormat().resolvedOptions().timeZone || ""), screen: screen.width + "x" + screen.height
      };
      fetch(API_BASE + "/public/visit", { method: "POST", headers, body: JSON.stringify(body), keepalive: true }).catch(() => {});
    } catch {}
  }, 1200);
}
logVisit();
