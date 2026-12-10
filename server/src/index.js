// SpazConnections server — a Cloudflare Worker that sits between the website and Wix.
// It holds the Wix admin API key (secret WIX_API_KEY), so the private tables (moderation,
// reports, shop products, applications) can be locked to admins only, and everything goes
// through checks here: who is logged in, whether they are the admin, whether they are approved.

const WIX = "https://www.wixapis.com";

// ---------- helpers ----------
function cors(req, env) {
  const origin = req.headers.get("Origin") || "";
  const allowed = String(env.ALLOWED_ORIGINS || "").split(",").map((s) => s.trim());
  const ok = allowed.includes(origin) || /^http:\/\/localhost(:\d+)?$/.test(origin);
  return {
    "Access-Control-Allow-Origin": ok ? origin : allowed[0] || "*",
    "Access-Control-Allow-Methods": "GET,POST,DELETE,OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type,Authorization",
    "Access-Control-Max-Age": "86400",
    Vary: "Origin"
  };
}
const json = (data, status, headers) => new Response(JSON.stringify(data), { status: status || 200, headers: Object.assign({ "Content-Type": "application/json", "Cache-Control": "no-store" }, headers) });
class HttpError extends Error { constructor(status, msg) { super(msg); this.status = status; } }

async function wix(env, method, path, body) {
  const r = await fetch(WIX + path, {
    method,
    headers: { Authorization: env.WIX_API_KEY, "wix-site-id": env.WIX_SITE_ID, "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined
  });
  const text = await r.text();
  let data = {};
  try { data = text ? JSON.parse(text) : {}; } catch { data = { raw: text }; }
  if (!r.ok) throw new HttpError(502, "Wix " + r.status + ": " + (data.message || text).slice(0, 200));
  return data;
}

// Flatten Wix's { id, data } items into { _id, ...fields }.
function flat(it) {
  const o = Object.assign({}, it.data || {}, { _id: it.id || (it.data && it.data._id) });
  for (const k of Object.keys(o)) if (o[k] && typeof o[k] === "object" && "$date" in o[k]) o[k] = o[k].$date;
  return o;
}

async function query(env, collection, filter, opts) {
  opts = opts || {};
  const out = [];
  let offset = 0;
  for (let i = 0; i < (opts.pages || 20); i++) {
    const q = { filter: filter || {}, paging: { limit: 100, offset } };
    if (opts.sort) q.sort = opts.sort;
    const d = await wix(env, "POST", "/wix-data/v2/items/query", { dataCollectionId: collection, query: q });
    const items = (d.dataItems || []).map(flat);
    out.push(...items);
    if (items.length < 100 || opts.one) break;
    offset += 100;
  }
  return out;
}
const insert = (env, collection, data) => wix(env, "POST", "/wix-data/v2/items", { dataCollectionId: collection, dataItem: { data } }).then((d) => flat(d.dataItem));
const update = (env, collection, id, data) => wix(env, "PUT", "/wix-data/v2/items/" + encodeURIComponent(id), { dataCollectionId: collection, dataItem: { id, data: Object.assign({}, data, { _id: id }) } }).then((d) => flat(d.dataItem));
const remove = (env, collection, id) => wix(env, "DELETE", "/wix-data/v2/items/" + encodeURIComponent(id) + "?dataCollectionId=" + encodeURIComponent(collection));
// Change only the given fields of an item; everything else on it stays as it is.
const patch = (env, collection, id, fields) => wix(env, "PATCH", "/wix-data/v2/items/" + encodeURIComponent(id), {
  dataCollectionId: collection,
  patch: { dataItemId: id, fieldModifications: Object.entries(fields).map(([fieldPath, value]) => ({ fieldPath, action: "SET_FIELD", setFieldOptions: { value } })) }
}).then((d) => flat(d.dataItem));
const parse = (s) => { try { const o = JSON.parse(s || "{}"); return o && typeof o === "object" ? o : {}; } catch { return {}; } };

// Who is calling? The site sends the member's own Wix access token; Wix tells us who it belongs to.
async function whoIs(req) {
  const tok = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
  if (!tok) return null;
  const r = await fetch(WIX + "/members/v1/members/my", { headers: { Authorization: tok } });
  if (!r.ok) return null;
  const d = await r.json().catch(() => ({}));
  return d.member && d.member.id ? { id: d.member.id } : null;
}
async function needMember(req) { const m = await whoIs(req); if (!m) throw new HttpError(401, "Log in first."); return m; }
async function needAdmin(req, env) { const m = await needMember(req); if (m.id !== env.ADMIN_ID) throw new HttpError(403, "Admins only."); return m; }

// ---------- moderation ----------
async function modRows(env, targets) {
  const filter = targets ? { target: { $hasSome: targets } } : {};
  return query(env, "Moderation", filter);
}
function modShape(rows) {
  const out = { site: {}, users: {}, access: {}, rows: {} };
  for (const r of rows) {
    out.rows[r.target] = { _id: r._id };
    if (r.target === "site") out.site = parse(r.data);
    else if (String(r.target).startsWith("u:")) out.users[r.target.slice(2)] = parse(r.data);
    else if (String(r.target).startsWith("a:")) out.access[r.target.slice(2)] = parse(r.data);
  }
  return out;
}
async function putMod(env, target, data) {
  const kind = target === "site" ? "site" : target.startsWith("a:") ? "access" : "user";
  const existing = (await query(env, "Moderation", { target }, { one: true }))[0];
  const row = { kind, target, data: JSON.stringify(data) };
  return existing ? update(env, "Moderation", existing._id, row) : insert(env, "Moderation", row);
}
// What the public is allowed to see: the site row and one user's row, minus admin-only notes.
function publicMod(m, username) {
  const site = Object.assign({}, m.site); delete site.dismissed;
  const u = Object.assign({}, m.users[username] || {}); delete u.note;
  return { site, users: username ? { [username]: u } : {} };
}

async function usernameOf(env, memberId) {
  const r = (await query(env, "Profiles", { _owner: memberId }, { one: true }))[0];
  return r ? String(r.username || "") : "";
}
async function accessStatus(env, memberId) {
  if (!memberId) return "none";
  if (memberId === env.ADMIN_ID) return "approved";
  // Banned accounts never get into the shop.
  const uname = await usernameOf(env, memberId);
  if (uname) {
    const ban = (await query(env, "Moderation", { target: "u:" + uname }, { one: true }))[0];
    if (ban && parse(ban.data).banned) return "denied";
  }
  const row = (await query(env, "Moderation", { target: "a:" + memberId }, { one: true }))[0];
  const st = row && parse(row.data).status;
  if (st === "approved" || st === "denied") return st;
  const mine = await query(env, "Applications", { $or: [{ applicant: memberId }, { _owner: memberId }] }, { one: true });
  return mine.length ? "pending" : "none";
}


// ---------- account recovery and help ----------
const USERNAME = /^[a-z0-9_.-]{3,24}$/;
const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
// "ethan@gmail.com" -> "e•••n@g•••.com": enough to recognise, not enough to leak.
function maskEmail(e) {
  const [u, d] = String(e || "").split("@");
  if (!u || !d) return "";
  const parts = d.split("."), tld = parts.pop();
  return u[0] + "•••" + (u.length > 2 ? u.slice(-1) : "") + "@" + (parts.join(".")[0] || "") + "•••." + tld;
}
// Simple counters kept in KV that expire on their own (used to slow down guessing and spam).
async function allow(env, key, max, secs) {
  if (!env.SHOP_IMAGES) return true;
  const k = "cd_" + key, n = +(await env.SHOP_IMAGES.get(k)) || 0;
  if (n >= max) return false;
  await env.SHOP_IMAGES.put(k, String(n + 1), { expirationTtl: Math.max(60, secs) });
  return true;
}
const profileByName = async (env, u) => (await query(env, "Profiles", { username: u }, { one: true }))[0];
// The site's public login-app ID (same one the website uses). Reset emails send people back to our login page.
const CLIENT_ID = "2eb7c6bc-271b-4663-a5cb-53ce1ed3ec56";
const RESET_RETURN = "https://spazconnections.com/login.html";
// Wix emails a one-time password reset link. Tries Wix's headless recovery email (returns to our
// login page) and falls back to the members "set password" email.
async function emailReset(env, email) {
  try {
    const t = await fetch(WIX + "/oauth2/token", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ clientId: CLIENT_ID, grantType: "anonymous" }) }).then((r) => r.json());
    const r = await fetch(WIX + "/_api/iam/recovery/v1/send-email", {
      method: "POST", headers: { Authorization: t.access_token, "Content-Type": "application/json" },
      body: JSON.stringify({ email, redirect: { url: RESET_RETURN, clientId: CLIENT_ID } })
    });
    if (r.ok) return "recovery";
  } catch {}
  await wix(env, "POST", "/members/v1/auth/members/send-set-password-email", { email, hideIgnoreMessage: true });
  return "set-password";
}
async function sendReset(env, memberId) {
  const d = await wix(env, "GET", "/members/v1/members/" + encodeURIComponent(memberId) + "?fieldsets=FULL");
  const email = d.member && d.member.loginEmail;
  if (!email) throw new HttpError(404, "That account has no email on file. Send a help request instead.");
  await emailReset(env, email);
  return maskEmail(email);
}
const helpShape = (r) => ({ _id: r._id, kind: r.kind, username: r.username, wanted: r.wanted, status: r.status || "open", note: r.note || "", _createdDate: r._createdDate });

// ---------- visitor log ----------
// One row per page load in the admin-only Visits table.
function deviceOf(ua) {
  const u = String(ua || "");
  const device = /iPad/.test(u) ? "iPad" : /iPhone/.test(u) ? "iPhone" : /Android/.test(u) ? (/Mobile/.test(u) ? "Android phone" : "Android tablet")
    : /CrOS/.test(u) ? "Chromebook" : /Windows/.test(u) ? "Windows PC" : /Macintosh|Mac OS X/.test(u) ? "Mac" : /Linux/.test(u) ? "Linux PC" : /bot|crawl|spider|preview/i.test(u) ? "Bot" : "Unknown";
  const browser = /bot|crawl|spider/i.test(u) ? "Bot" : /Edg\//.test(u) ? "Edge" : /OPR\/|Opera/.test(u) ? "Opera" : /SamsungBrowser/.test(u) ? "Samsung Internet" : /CriOS|Chrome\//.test(u) ? "Chrome"
    : /FxiOS|Firefox\//.test(u) ? "Firefox" : /Instagram/.test(u) ? "Instagram app" : /TikTok|musical_ly/i.test(u) ? "TikTok app" : /Safari\//.test(u) ? "Safari" : "Other";
  return { device, browser };
}
function memberInfo(mb) {
  if (!mb) return null;
  const c = mb.contact || {}, pr = mb.profile || {};
  return {
    id: mb.id, email: mb.loginEmail || "", emailVerified: !!mb.loginEmailVerified, status: mb.status || "", activity: mb.activityStatus || "", privacy: mb.privacyStatus || "",
    nickname: pr.nickname || "", slug: pr.slug || "", photo: (pr.photo && pr.photo.url) || "",
    firstName: c.firstName || "", lastName: c.lastName || "", phones: c.phones || [], emails: c.emails || [], birthdate: c.birthdate || "", company: c.company || "", jobTitle: c.jobTitle || "",
    created: mb.createdDate || "", updated: mb.updatedDate || "", lastLogin: mb.lastLoginDate || ""
  };
}

// ---------- search index ----------
// Same rules as the website uses to show "@name" on a link button.
const LINK_SKIP = new Set(["add", "u", "user", "users", "in", "id", "c", "channel", "profile", "profiles", "artist", "invite"]);
function handleOf(type, url) {
  const raw = String(url || "").trim();
  if (!raw || type === "email" || type === "link" || /^mailto:|^tel:/i.test(raw)) return "";
  let u;
  try { u = new URL(/^[a-z]+:\/\//i.test(raw) ? raw : "https://" + raw); } catch { return ""; }
  const segs = u.pathname.split("/").map((x) => { try { return decodeURIComponent(x); } catch { return x; } }).filter(Boolean).filter((x) => !LINK_SKIP.has(x.toLowerCase()));
  let name = (segs[0] || "").replace(/^@/, "");
  if (type === "cashapp") name = name.replace(/^\$/, "");
  if (!name || name.length > 32 || /^\d{6,}$/.test(name) || /^[A-Za-z0-9_-]{22,}$/.test(name) || /[^\w.\-]/.test(name)) return "";
  return (type === "cashapp" ? "$" : "@") + name;
}
// Built from every page, kept for 5 minutes so searches are fast and cheap.
async function searchIndex(env) {
  const cached = env.SHOP_IMAGES && (await env.SHOP_IMAGES.get("cd_searchidx", { type: "json" }));
  if (cached && Date.now() - cached.t < 300000) return cached.items;
  const [profiles, mod] = await Promise.all([query(env, "Profiles", {}, { pages: 50 }), modRows(env)]);
  const ms = modShape(mod);
  const items = [];
  for (const r of profiles) {
    const u = String(r.username || "").toLowerCase();
    if (!u) continue;
    const mu = ms.users[u] || {};
    if (mu.banned) continue;
    const about = parse(r.theme).about || {};
    if (about.search === false) continue;
    let links = [];
    try { links = JSON.parse(r.links || "[]"); } catch {}
    const h = [];
    if (about.linkSearch !== false && Array.isArray(links)) {
      for (const l of links.slice(0, 40)) { const x = handleOf(l && l.type, l && l.url); if (x && !h.some((y) => y[1].toLowerCase() === x.toLowerCase())) h.push([String(l.type || ""), x]); }
    }
    items.push({ u, n: String(r.displayName || "").slice(0, 60), a: /^https:\/\//i.test(String(r.avatar || "")) ? String(r.avatar) : "", v: !!mu.verified, h: h.slice(0, 20) });
  }
  if (env.SHOP_IMAGES) await env.SHOP_IMAGES.put("cd_searchidx", JSON.stringify({ t: Date.now(), items }), { expirationTtl: 600 }).catch(() => {});
  return items;
}

// ---------- shop: private images, product shapes, checkout ----------
const IMG_TTL = 3600; // signed image links last an hour
const b64url = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
async function hmac(env, text) {
  const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(env.IMG_SIGNING_KEY), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return b64url(await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(text)));
}
async function signedImage(env, base, ref) {
  if (!ref) return "";
  if (!String(ref).startsWith("kv:")) return ref; // older public image link
  const key = String(ref).slice(3), exp = Math.floor(Date.now() / 1000) + IMG_TTL;
  return base + "/img/" + encodeURIComponent(key) + "?e=" + exp + "&s=" + (await hmac(env, key + "." + exp));
}
// Stored videos use keys starting "vid_"; older public links are judged by their file ending.
// A product's "image" field holds one media reference, or a JSON list of them for a gallery.
function refsOf(v) {
  const t = String(v || "").trim();
  if (!t) return [];
  if (t.startsWith("[")) { try { const a = JSON.parse(t); return Array.isArray(a) ? a.map(String).filter(Boolean) : []; } catch { return []; } }
  return [t];
}
async function mediaList(env, base, v) {
  return Promise.all(refsOf(v).map(async (r) => ({ url: await signedImage(env, base, r), type: mediaOf(r) })));
}
const mediaOf = (ref) => /^kv:vid_/.test(String(ref || "")) || /\.(mp4|webm|mov|m4v)(\?|$)/i.test(String(ref || "")) ? "video" : "image";
// Options (colors, sizes…): each has a name and its own price; links stay on the server.
function variantsOf(x) {
  let a = [];
  try { a = JSON.parse(x.variants || "[]"); } catch {}
  return Array.isArray(a) ? a.filter((v) => v && v.id && v.name) : [];
}
function cleanVariants(list) {
  return (Array.isArray(list) ? list : []).slice(0, 40).map((v) => ({
    id: /^[\w-]{4,40}$/.test(String(v.id || "")) ? String(v.id) : crypto.randomUUID().slice(0, 8),
    name: String(v.name || "").trim().slice(0, 40),
    price: v.price === "" || v.price === null || v.price === undefined || isNaN(+v.price) ? null : Math.max(0, Math.round(+v.price * 100) / 100),
    soldOut: !!v.soldOut,
    media: Number.isInteger(+v.media) && +v.media >= 0 && +v.media < 10 && v.media !== "" && v.media !== null ? +v.media : null,
    buyUrl: /^https:\/\//i.test(String(v.buyUrl || "")) ? String(v.buyUrl) : "",
    shopifyVariantId: String(v.shopifyVariantId || "").replace(/[^\w:/]/g, "").slice(0, 80)
  })).filter((v) => v.name);
}
// Categories (tags): an item can be in several. Stored as one comma-separated text field.
function catsOf(v) {
  const list = Array.isArray(v) ? v : String(v || "").split(",");
  const out = [], seen = new Set();
  for (const c of list) {
    const t = String(c || "").replace(/[,<>]/g, "").replace(/\s+/g, " ").trim().slice(0, 30);
    if (t && !seen.has(t.toLowerCase())) { seen.add(t.toLowerCase()); out.push(t); }
  }
  return out.slice(0, 10);
}
// Vendors: an item stores the seller's account (member) ID. Their name, @ and photo are read
// from their page every time, so renames and new photos show up in the shop on their own.
async function vendorMap(env, products) {
  const ids = [...new Set(products.map((x) => x.vendor).filter(Boolean))];
  const map = {};
  if (!ids.length) return map;
  for (const r of await query(env, "Profiles", { _owner: { $hasSome: ids } })) {
    if (!r._owner || map[r._owner]) continue;
    map[r._owner] = { username: String(r.username || ""), name: String(r.displayName || r.username || ""), avatar: /^https:\/\//i.test(String(r.avatar || "")) ? String(r.avatar) : "" };
  }
  return map;
}
const vendorOf = (x, vmap) => (x.vendor && vmap[x.vendor] && vmap[x.vendor].username ? vmap[x.vendor] : null);
const canBuy = (x, v) => !!((v && (v.buyUrl || v.shopifyVariantId)) || x.buyUrl || x.shopifyVariantId);
// What an approved member sees: no checkout links, no Shopify IDs, short-lived image link.
async function memberProduct(env, base, x, vmap) {
  const vs = variantsOf(x);
  const options = vs.map((v) => ({ id: v.id, name: v.name, price: v.price === null ? x.price : v.price, soldOut: !!(x.soldOut || v.soldOut), media: v.media, buyable: !x.soldOut && !v.soldOut && canBuy(x, v) }));
  const allOut = !!x.soldOut || (options.length > 0 && options.every((o) => o.soldOut));
  return {
    _id: x._id, name: x.name, price: x.price, description: x.description, category: catsOf(x.category).join(", "), categories: catsOf(x.category),
    soldOut: allOut, buyable: options.length ? options.some((o) => o.buyable) : !x.soldOut && canBuy(x),
    vendor: vendorOf(x, vmap || {}), options, gallery: await mediaList(env, base, x.image)
  };
}
// What the admin sees: everything, plus a viewable image link.
async function adminProduct(env, base, x, vmap) {
  return Object.assign({}, x, { vendorId: x.vendor || "", vendor: vendorOf(x, vmap || {}), categories: catsOf(x.category), variants: variantsOf(x), mediaRefs: refsOf(x.image), gallery: await mediaList(env, base, x.image) });
}
async function shopifyCheckout(env, variantId) {
  const gid = String(variantId).startsWith("gid://") ? variantId : "gid://shopify/ProductVariant/" + variantId;
  const r = await fetch("https://" + env.SHOPIFY_DOMAIN + "/api/2025-10/graphql.json", {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Shopify-Storefront-Access-Token": env.SHOPIFY_STOREFRONT_TOKEN },
    body: JSON.stringify({
      query: "mutation($lines:[CartLineInput!]!){cartCreate(input:{lines:$lines}){cart{checkoutUrl} userErrors{message}}}",
      variables: { lines: [{ merchandiseId: gid, quantity: 1 }] }
    })
  });
  const d = await r.json().catch(() => ({}));
  const c = d && d.data && d.data.cartCreate;
  if (!r.ok || !c || !c.cart) throw new HttpError(502, "Checkout isn't available right now." + (c && c.userErrors && c.userErrors[0] ? " " + c.userErrors[0].message : ""));
  return c.cart.checkoutUrl;
}

// ---------- routes ----------
async function route(req, env, url) {
  const p = url.pathname.replace(/\/+$/, "") || "/";
  const m = req.method;
  const base = url.origin;

  // Private product image: only works with a fresh signed link handed to an approved member.
  const im = p.match(/^\/img\/([\w-]+)$/);
  if (im && m === "GET") {
    const exp = +url.searchParams.get("e") || 0, sig = url.searchParams.get("s") || "";
    if (exp < Date.now() / 1000 || sig !== (await hmac(env, im[1] + "." + exp))) return new Response("Link expired", { status: 403 });
    const obj = await env.SHOP_IMAGES.getWithMetadata(im[1], { type: "arrayBuffer" });
    if (!obj.value) return new Response("Not found", { status: 404 });
    const buf = obj.value, size = buf.byteLength;
    const headers = { "Content-Type": (obj.metadata && obj.metadata.type) || "image/jpeg", "Cache-Control": "private, max-age=" + Math.max(0, exp - Math.floor(Date.now() / 1000)), "X-Content-Type-Options": "nosniff", "Accept-Ranges": "bytes" };
    // Videos are fetched in pieces (iPhones require this to play them).
    const rg = /^bytes=(\d*)-(\d*)$/.exec(req.headers.get("Range") || "");
    if (rg && (rg[1] || rg[2])) {
      let start = rg[1] ? +rg[1] : Math.max(0, size - +rg[2]);
      let end = rg[1] && rg[2] ? Math.min(+rg[2], size - 1) : size - 1;
      if (start >= size || start > end) return new Response(null, { status: 416, headers: { "Content-Range": "bytes */" + size } });
      return new Response(buf.slice(start, end + 1), { status: 206, headers: Object.assign(headers, { "Content-Range": "bytes " + start + "-" + end + "/" + size, "Content-Length": String(end - start + 1) }) });
    }
    return new Response(buf, { headers: Object.assign(headers, { "Content-Length": String(size) }) });
  }
  if (p === "/admin/image" && m === "POST") {
    await needAdmin(req, env);
    const type = (req.headers.get("Content-Type") || "").split(";")[0];
    const isVideo = /^video\/(mp4|webm|quicktime)$/.test(type);
    if (!isVideo && !/^image\/(jpeg|png|webp|gif)$/.test(type)) throw new HttpError(400, "Upload a photo (JPG, PNG, WebP, GIF) or a video (MP4, WebM, MOV).");
    const buf = await req.arrayBuffer();
    const max = isVideo ? 24 : 5;
    if (buf.byteLength > max * 1024 * 1024) throw new HttpError(400, (isVideo ? "Video" : "Image") + " too big (" + max + " MB max).");
    const key = (isVideo ? "vid_" : "img_") + crypto.randomUUID().replace(/-/g, "");
    await env.SHOP_IMAGES.put(key, buf, { metadata: { type } });
    return { ref: "kv:" + key, url: await signedImage(env, base, "kv:" + key), media: isVideo ? "video" : "image" };
  }

  const body = m === "POST" ? await req.json().catch(() => ({})) : {};

  if (p === "/" || p === "/health") return { ok: true, service: "spazconnections-api" };

  // Public: moderation needed to show one page (bans, hidden parts, verified badge, announcement, blocked words).
  if (p === "/public/moderation" && m === "GET") {
    const u = (url.searchParams.get("u") || "").toLowerCase();
    return publicMod(modShape(await modRows(env, ["site"].concat(u ? ["u:" + u] : []))), u);
  }
  // Public: sign-up rules.
  if (p === "/public/site" && m === "GET") return { site: publicMod(modShape(await modRows(env, ["site"])), "").site };

  // Public: report a page.
  if (p === "/report" && m === "POST") {
    const target = String(body.target || "").toLowerCase().slice(0, 40);
    if (!target) throw new HttpError(400, "Missing page.");
    await insert(env, "Reports", { target, reason: String(body.reason || "").slice(0, 60), details: String(body.details || "").slice(0, 400) });
    return { ok: true };
  }

  // Page views: count one visit (the page only asks to count once per visitor every few hours)
  // or just read the number. Counts live in the admin-only Views table.
  if (p === "/public/view" && (m === "POST" || m === "GET")) {
    const u = String((m === "POST" ? body.u : url.searchParams.get("u")) || "").toLowerCase().replace(/^@/, "");
    if (!USERNAME.test(u)) throw new HttpError(400, "Bad username.");
    let row = (await query(env, "Views", { username: u }, { one: true }))[0];
    let count = row ? +row.count || 0 : 0;
    if (m === "POST") {
      const ip = req.headers.get("CF-Connecting-IP") || "x";
      let fresh = true;
      if (env.RL) { const { success } = await env.RL.limit({ key: "view:" + ip + ":" + u }); fresh = success; }
      if (fresh) {
        if (row) row = await patch(env, "Views", row._id, { count: count + 1 });
        else if (await profileByName(env, u)) row = await insert(env, "Views", { username: u, count: 1 });
        else throw new HttpError(404, "No such page.");
        count = +row.count || count + 1;
      }
    }
    return { count };
  }

  // Visitor log: one row per page load (the admin sees these in the Visitors tab).
  if (p === "/public/visit" && m === "POST") {
    const ip = req.headers.get("CF-Connecting-IP") || "";
    if (env.RL) { const { success } = await env.RL.limit({ key: "visit:" + ip }); if (!success) return { ok: true }; }
    const who = await whoIs(req).catch(() => null);
    const cf = req.cf || {}, ua = String(req.headers.get("User-Agent") || "").slice(0, 400), dv = deviceOf(ua);
    const clip = (v, n) => String(v || "").slice(0, n);
    await insert(env, "Visits", {
      visitor: clip(body.visitor, 64), member: who ? who.id : "", path: clip(body.path, 200), ref: clip(body.ref, 200),
      ip, country: cf.country || "", region: cf.region || "", city: cf.city || "", isp: clip(cf.asOrganization, 80),
      ua, device: dv.device, browser: dv.browser, lang: clip(body.lang, 20), tz: clip(body.tz, 60), screen: clip(body.screen, 20)
    });
    return { ok: true };
  }

  // Username search: SpazConnections @names and display names, plus the usernames people put in
  // their links. Pages can opt out (or opt out of link-username search) in Settings.
  if (p === "/public/search" && m === "GET") {
    const q = String(url.searchParams.get("q") || "").trim().toLowerCase().replace(/^[@$]/, "").slice(0, 40);
    if (q.length < 2) return { items: [] };
    const idx = await searchIndex(env);
    const out = [];
    for (const e of idx) {
      let score = 0, via = null;
      if (e.u === q) score = 100; else if (e.u.startsWith(q)) score = 80; else if (e.u.includes(q)) score = 60;
      const dn = e.n.toLowerCase();
      if (dn === q) score = Math.max(score, 85); else if (dn.includes(q)) score = Math.max(score, 50);
      for (const [type, h] of e.h) {
        const hh = h.toLowerCase().replace(/^[@$]/, "");
        const sc = hh === q ? 90 : hh.startsWith(q) ? 70 : hh.includes(q) ? 45 : 0;
        if (sc > score) { score = sc; via = { type, handle: h }; }
      }
      if (score) out.push({ username: e.u, displayName: e.n, avatar: e.a, verified: e.v, via, score });
    }
    out.sort((a, b) => b.score - a.score || a.username.localeCompare(b.username));
    return { items: out.slice(0, 20).map(({ score, ...x }) => x) };
  }

  // Forgot password: always the same answer, so nobody can use this to find out who has an account.
  if (p === "/recover/email" && m === "POST") {
    const email = String(body.email || "").trim().toLowerCase().slice(0, 120);
    if (!EMAIL.test(email)) throw new HttpError(400, "Enter the email you signed up with.");
    const ip = req.headers.get("CF-Connecting-IP") || "x";
    if (!(await allow(env, "rip_" + ip, 5, 900))) throw new HttpError(429, "Too many tries. Wait 15 minutes and try again.");
    if (await allow(env, "re_" + email, 1, 600)) await emailReset(env, email).catch(() => {});
    return { ok: true };
  }
  // Forgot your email? Give your username and we email that account a reset link (address shown masked).
  if (p === "/recover/username" && m === "POST") {
    const u = String(body.username || "").trim().toLowerCase().replace(/^@/, "");
    if (!USERNAME.test(u)) throw new HttpError(400, "Enter your username (3–24 letters, numbers, . _ or -).");
    const ip = req.headers.get("CF-Connecting-IP") || "x";
    if (!(await allow(env, "rip_" + ip, 5, 900))) throw new HttpError(429, "Too many tries. Wait 15 minutes and try again.");
    const prof = await profileByName(env, u);
    if (!prof || !prof._owner) throw new HttpError(404, "No account uses @" + u + ".");
    if (prof._owner === env.ADMIN_ID) throw new HttpError(403, "This account can't be recovered here.");
    if (!(await allow(env, "ru_" + u, 1, 600))) throw new HttpError(429, "A reset email for @" + u + " was just sent. Check your inbox and spam folder, or try again in 10 minutes.");
    return { ok: true, sentTo: await sendReset(env, prof._owner) };
  }
  // Help: claim a username, can't get into an account, anything else. Goes to the admin.
  if (p === "/help/request" && m === "POST") {
    const me = await whoIs(req);
    const kind = ["claim", "recovery", "other"].includes(body.kind) ? body.kind : "other";
    const contact = String(body.contact || "").trim().slice(0, 120);
    if (contact && !EMAIL.test(contact)) throw new HttpError(400, "That email doesn't look right.");
    if (!me && !contact) throw new HttpError(400, "Add an email we can reach you at.");
    const message = String(body.message || "").trim().slice(0, 1000);
    if (message.length < 10) throw new HttpError(400, "Tell us a bit more (at least a sentence).");
    let wanted = "";
    if (kind === "claim") {
      if (!me) throw new HttpError(401, "Log in (or make an account) to claim a username.");
      wanted = String(body.wanted || "").trim().toLowerCase().replace(/^@/, "");
      if (!USERNAME.test(wanted)) throw new HttpError(400, "Enter the username you want (3–24 letters, numbers, . _ or -).");
      const holder = await profileByName(env, wanted);
      if (!holder) throw new HttpError(409, "@" + wanted + " isn't taken, so you can grab it now in Settings on your dashboard.");
      if (holder._owner === me.id) throw new HttpError(409, "@" + wanted + " is already yours.");
      const open = await query(env, "HelpRequests", { member: me.id, kind: "claim", status: "open" }, { one: true });
      if (open.length) throw new HttpError(409, "You already have a username claim waiting. You'll see the answer on this page.");
    }
    // Only real submissions count toward the limit (not ones we turned back above).
    const ip = req.headers.get("CF-Connecting-IP") || "x";
    if (!(await allow(env, "hip_" + ip, 4, 3600))) throw new HttpError(429, "You've sent a few requests already. We'll get to them. Try again later.");
    const row = await insert(env, "HelpRequests", {
      kind, wanted, contact, message, links: String(body.links || "").trim().slice(0, 400),
      username: me ? await usernameOf(env, me.id) : String(body.username || "").trim().toLowerCase().replace(/^@/, "").slice(0, 24),
      member: me ? me.id : "", status: "open", note: ""
    });
    return { ok: true, request: helpShape(row) };
  }
  if (p === "/help/mine" && m === "GET") {
    const me = await needMember(req);
    const rows = await query(env, "HelpRequests", { member: me.id }, { sort: [{ fieldName: "_createdDate", order: "DESC" }], pages: 1 });
    return { items: rows.slice(0, 20).map(helpShape) };
  }

  // Members: shop access and products.
  if (p === "/shop/status" && m === "GET") { const me = await needMember(req); return { status: await accessStatus(env, me.id) }; }
  if (p === "/shop/apply" && m === "POST") {
    const me = await needMember(req);
    const st = await accessStatus(env, me.id);
    if (st !== "none") return { status: st };
    await insert(env, "Applications", { applicant: me.id, username: String(body.username || "").slice(0, 40), message: String(body.message || "").slice(0, 600), source: String(body.source || "").slice(0, 120) });
    return { status: "pending" };
  }
  if (p === "/shop/products" && m === "GET") {
    const me = await needMember(req);
    if ((await accessStatus(env, me.id)) !== "approved") throw new HttpError(403, "Not approved for the shop.");
    const all = await query(env, "Products", {}, { sort: [{ fieldName: "sort", order: "ASC" }] });
    const shown = me.id === env.ADMIN_ID ? all : all.filter((x) => !x.hidden);
    const vmap = await vendorMap(env, shown);
    return { items: await Promise.all(shown.map((x) => memberProduct(env, base, x, vmap))) };
  }
  // Checkout: only approved members, only for products that are for sale. Every attempt is logged.
  if (p === "/shop/checkout" && m === "POST") {
    const me = await needMember(req);
    if (env.RL) { const { success } = await env.RL.limit({ key: "checkout:" + me.id }); if (!success) throw new HttpError(429, "Slow down a little."); }
    if ((await accessStatus(env, me.id)) !== "approved") throw new HttpError(403, "Not approved for the shop.");
    const id = String(body.productId || "");
    const x = (await query(env, "Products", { _id: id }, { one: true }))[0];
    if (!x || (x.hidden && me.id !== env.ADMIN_ID)) throw new HttpError(404, "That item isn't available.");
    if (x.soldOut) throw new HttpError(409, "Sold out.");
    const vs = variantsOf(x);
    let v = null;
    if (vs.length) {
      v = vs.find((o) => o.id === String(body.variantId || ""));
      if (!v) throw new HttpError(400, "Pick an option first.");
      if (v.soldOut) throw new HttpError(409, v.name + " is sold out.");
    }
    const shopId = (v && v.shopifyVariantId) || x.shopifyVariantId, link = (v && v.buyUrl) || x.buyUrl;
    let url = "", kind = "";
    if (shopId && env.SHOPIFY_DOMAIN && env.SHOPIFY_STOREFRONT_TOKEN) { url = await shopifyCheckout(env, shopId); kind = "shopify"; }
    else if (link) { url = link; kind = "link"; }
    else throw new HttpError(409, "This item isn't for sale yet.");
    await insert(env, "Checkouts", { member: me.id, username: await usernameOf(env, me.id), productId: x._id, productName: x.name + (v ? " (" + v.name + ")" : ""), kind }).catch(() => {});
    return { url };
  }

  // Admin only.
  if (p.startsWith("/admin/")) {
    await needAdmin(req, env);
    if (p === "/admin/bootstrap" && m === "GET") {
      const [profiles, mod, reports, products, apps, checkouts, help] = await Promise.all([
        query(env, "Profiles", {}, { sort: [{ fieldName: "_createdDate", order: "DESC" }], pages: 50 }),
        modRows(env), query(env, "Reports", {}, { sort: [{ fieldName: "_createdDate", order: "DESC" }] }),
        query(env, "Products", {}, { sort: [{ fieldName: "sort", order: "ASC" }] }),
        query(env, "Applications", {}, { sort: [{ fieldName: "_createdDate", order: "DESC" }] }),
        query(env, "Checkouts", {}, { sort: [{ fieldName: "_createdDate", order: "DESC" }], pages: 1 }),
        query(env, "HelpRequests", {}, { sort: [{ fieldName: "_createdDate", order: "DESC" }], pages: 2 }).catch(() => [])
      ]);
      const vmap = await vendorMap(env, products);
      return { profiles, mod: modShape(mod), reports, checkouts, help, products: await Promise.all(products.map((x) => adminProduct(env, base, x, vmap))), apps: apps.map((a) => Object.assign({}, a, { _owner: a.applicant || a._owner })) };
    }
    // Visitors: recent visits, plus full account details for anyone who was (or has been) logged in.
    if (p === "/admin/visits" && m === "GET") {
      const pages = Math.max(1, Math.min(20, +url.searchParams.get("pages") || 5));
      const rows = await query(env, "Visits", {}, { sort: [{ fieldName: "_createdDate", order: "DESC" }], pages });
      const linked = {};
      for (const r of rows) if (r.member && r.visitor && !linked[r.visitor]) linked[r.visitor] = r.member;
      const ids = [...new Set(rows.map((r) => r.member || linked[r.visitor]).filter(Boolean))].slice(0, 200);
      const members = {}, profiles = {};
      await Promise.all(ids.map(async (id) => {
        try { members[id] = memberInfo((await wix(env, "GET", "/members/v1/members/" + encodeURIComponent(id) + "?fieldsets=FULL")).member); }
        catch { members[id] = { id, missing: true }; }
      }));
      if (ids.length) for (const pr of await query(env, "Profiles", { _owner: { $in: ids } }, { pages: 3 }).catch(() => []))
        profiles[pr._owner] = { username: pr.username || "", displayName: pr.displayName || "", avatar: /^https:\/\//i.test(String(pr.avatar || "")) ? pr.avatar : "", created: pr._createdDate || "" };
      const visits = rows.map((r) => ({ _id: r._id, at: r._createdDate, visitor: r.visitor || "", member: r.member || "", path: r.path || "", ref: r.ref || "", ip: r.ip || "",
        country: r.country || "", region: r.region || "", city: r.city || "", isp: r.isp || "", device: r.device || "", browser: r.browser || "", ua: r.ua || "", lang: r.lang || "", tz: r.tz || "", screen: r.screen || "" }));
      return { visits, linked, members, profiles, more: rows.length >= pages * 100 };
    }
    if (p === "/admin/visits/clear" && m === "POST") {
      const rows = await query(env, "Visits", {}, { pages: 50 });
      for (let i = 0; i < rows.length; i += 20) await Promise.all(rows.slice(i, i + 20).map((r) => remove(env, "Visits", r._id).catch(() => {})));
      return { removed: rows.length };
    }
    if (p === "/admin/products" && m === "GET") {
      const products = await query(env, "Products", {}, { sort: [{ fieldName: "sort", order: "ASC" }] });
      const vmap = await vendorMap(env, products);
      return { items: await Promise.all(products.map((x) => adminProduct(env, base, x, vmap))) };
    }
    // Every account that can be picked as a vendor (name, @, photo).
    if (p === "/admin/vendors" && m === "GET") {
      const rows = await query(env, "Profiles", {}, { pages: 50 });
      const seen = new Set(), items = [];
      for (const r of rows) {
        if (!r._owner || !r.username || seen.has(r._owner)) continue;
        seen.add(r._owner);
        items.push({ id: r._owner, username: String(r.username), name: String(r.displayName || r.username), avatar: /^https:\/\//i.test(String(r.avatar || "")) ? String(r.avatar) : "" });
      }
      items.sort((a, b) => a.name.localeCompare(b.name));
      return { items };
    }
    if (p === "/admin/products/order" && m === "POST") {
      const ids = Array.isArray(body.ids) ? body.ids.map(String).slice(0, 500) : [];
      const all = await query(env, "Products", {});
      for (const x of all) {
        const i = ids.indexOf(x._id);
        if (i >= 0 && x.sort !== i) await update(env, "Products", x._id, Object.assign({}, x, { sort: i }));
      }
      return { ok: true };
    }
    if (p === "/admin/moderation" && m === "POST") {
      const target = String(body.target || "");
      if (!/^(site|u:[a-z0-9._-]{1,40}|a:[\w-]{8,64})$/.test(target)) throw new HttpError(400, "Bad target.");
      return { row: await putMod(env, target, body.data || {}) };
    }
    if (p === "/admin/product" && m === "POST") {
      const x = body.product || {};
      const data = {
        name: String(x.name || "").slice(0, 80), price: Math.max(0, Math.round((+x.price || 0) * 100) / 100),
        description: String(x.description || "").slice(0, 1000), image: String(x.image || ""), category: catsOf(Array.isArray(x.categories) ? x.categories : x.category).join(", "),
        buyUrl: /^https:\/\//i.test(String(x.buyUrl || "")) ? String(x.buyUrl) : "", shopifyVariantId: String(x.shopifyVariantId || "").replace(/[^\w:/]/g, "").slice(0, 80),
        soldOut: !!x.soldOut, hidden: !!x.hidden, sort: +x.sort || 0,
        variants: JSON.stringify(cleanVariants(x.variants)),
        vendor: (() => { const v = String(x.vendorId !== undefined ? x.vendorId : typeof x.vendor === "string" ? x.vendor : ""); return /^[\w-]{3,64}$/.test(v) ? v : ""; })()
      };
      const refs = (Array.isArray(x.mediaRefs) ? x.mediaRefs : refsOf(x.imageRef !== undefined ? x.imageRef : x.image))
        .map(String).filter((r) => /^kv:(img|vid)_[a-f0-9]{32}$/.test(r) || /^https:\/\//i.test(r)).slice(0, 10);
      data.image = refs.length > 1 ? JSON.stringify(refs) : refs[0] || "";
      // Files dropped from the gallery are deleted from storage.
      if (x._id) {
        const old = (await query(env, "Products", { _id: x._id }, { one: true }))[0];
        for (const r of refsOf(old && old.image)) if (r.startsWith("kv:") && !refs.includes(r)) await env.SHOP_IMAGES.delete(r.slice(3));
      }
      const saved = x._id ? await update(env, "Products", x._id, data) : await insert(env, "Products", data);
      return { product: await adminProduct(env, base, saved, await vendorMap(env, [saved])) };
    }
    // Help requests: reply / close, give a claimed username, or email a reset link.
    const hr = p.match(/^\/admin\/help\/([\w-]+)(?:\/(give|reset))?$/);
    if (hr && m === "POST") {
      const row = (await query(env, "HelpRequests", { _id: hr[1] }, { one: true }))[0];
      if (!row) throw new HttpError(404, "Request not found.");
      if (!hr[2]) {
        const st = ["open", "done", "declined"].includes(body.status) ? body.status : row.status || "open";
        return { request: helpShape(await patch(env, "HelpRequests", row._id, { status: st, note: String(body.note ?? row.note ?? "").slice(0, 600) })) };
      }
      if (hr[2] === "reset") {
        let memberId = row.member;
        const u = String(body.username || row.username || "").toLowerCase();
        if (!memberId && u) { const pr = await profileByName(env, u); memberId = pr && pr._owner; }
        if (!memberId) throw new HttpError(404, "Couldn't find which account this is. Ask them for their username.");
        if (memberId === env.ADMIN_ID) throw new HttpError(400, "That's the admin account.");
        const sentTo = await sendReset(env, memberId);
        await patch(env, "HelpRequests", row._id, { note: String(body.note || "We emailed a password reset link to " + sentTo + ".").slice(0, 600) });
        return { ok: true, sentTo };
      }
      // give: move the wanted username to the person who asked for it.
      if (row.kind !== "claim" || !row.wanted || !row.member) throw new HttpError(400, "This isn't a username claim.");
      const mine = (await query(env, "Profiles", { _owner: row.member }, { one: true }))[0];
      if (!mine) throw new HttpError(404, "The person who asked has no page yet.");
      const holder = await profileByName(env, row.wanted);
      let movedTo = null;
      if (holder && holder._id !== mine._id) {
        if (!body.force) throw new HttpError(409, "@" + row.wanted + " is in use. Confirm to rename that page and hand the name over.");
        const base = row.wanted.slice(0, 18);
        for (let i = 0; i < 6 && !movedTo; i++) {
          const n = base + "-" + Math.floor(1000 + Math.random() * 9000);
          if (!(await profileByName(env, n))) movedTo = n;
        }
        if (!movedTo) throw new HttpError(500, "Couldn't find a free name for the current holder. Try again.");
        await patch(env, "Profiles", holder._id, { username: movedTo });
      }
      // Bans, badges and hidden parts are stored by @name, so they follow each page to its new name.
      const modRow = async (u) => u ? (await query(env, "Moderation", { target: "u:" + u }, { one: true }))[0] : null;
      const [heldRow, oldRow] = await Promise.all([modRow(row.wanted), mine.username !== row.wanted ? modRow(mine.username) : null]);
      if (heldRow) { if (movedTo) await patch(env, "Moderation", heldRow._id, { target: "u:" + movedTo }); else await remove(env, "Moderation", heldRow._id); }
      if (oldRow) await patch(env, "Moderation", oldRow._id, { target: "u:" + row.wanted });
      await patch(env, "Profiles", mine._id, { username: row.wanted, usernameChosen: true });
      const note = String(body.note || "Approved: @" + row.wanted + " is now yours.").slice(0, 600);
      return { ok: true, movedTo, request: helpShape(await patch(env, "HelpRequests", row._id, { status: "done", note })) };
    }
    const prod = p.match(/^\/admin\/product\/([\w-]+)$/);
    if (prod && m === "DELETE") {
      const x = (await query(env, "Products", { _id: prod[1] }, { one: true }))[0];
      await remove(env, "Products", prod[1]);
      for (const r of refsOf(x && x.image)) if (r.startsWith("kv:")) await env.SHOP_IMAGES.delete(r.slice(3));
      return { ok: true };
    }
    // Fully delete an account: their page row and their Wix member.
    const mem = p.match(/^\/admin\/member\/([\w-]+)$/);
    if (mem && m === "DELETE") {
      if (mem[1] === env.ADMIN_ID) throw new HttpError(400, "You can't delete the admin account.");
      const rows = await query(env, "Profiles", { _owner: mem[1] });
      for (const r of rows) await remove(env, "Profiles", r._id);
      await wix(env, "DELETE", "/members/v1/members/" + encodeURIComponent(mem[1]));
      return { ok: true, removedPages: rows.length };
    }
  }
  throw new HttpError(404, "Not found.");
}

export default {
  async fetch(req, env) {
    const h = cors(req, env);
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: h });
    if (!env.WIX_API_KEY) return json({ error: "Server isn't set up yet: add the WIX_API_KEY secret." }, 500, h);
    if (env.RL) {
      const ip = req.headers.get("CF-Connecting-IP") || "unknown";
      const { success } = await env.RL.limit({ key: "ip:" + ip });
      if (!success) return json({ error: "Too many requests. Try again in a minute." }, 429, Object.assign({ "Retry-After": "60" }, h));
    }
    try {
      const out = await route(req, env, new URL(req.url));
      if (out instanceof Response) { for (const [k, v] of Object.entries(h)) out.headers.set(k, v); return out; }
      return json(out, 200, h);
    } catch (e) {
      if (e instanceof Response) return e;
      return json({ error: e.message || "Server error" }, e.status || 500, h);
    }
  }
};
