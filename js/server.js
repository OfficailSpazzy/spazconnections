// Address of the SpazConnections server (Cloudflare Worker). Empty = not set up yet, and the
// site keeps talking to Wix directly like before. Once the server is live, put its URL here,
// e.g. "https://spazconnections-api.<your-subdomain>.workers.dev", and everything switches over.
export const API_BASE = "https://spazconnections-api.spazconnections.workers.dev";

import { accessToken } from "/js/wix/client.js";

export async function api(path, { method = "GET", body, auth = false } = {}) {
  const headers = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (auth) headers.Authorization = await accessToken();
  const r = await fetch(API_BASE + path, { method, headers, body: body !== undefined ? JSON.stringify(body) : undefined });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.error || "Server error " + r.status);
  return d;
}
