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
const canBuy = (x, v) => !!((v && (v.buyUrl || v.shopifyVariantId)) || x.buyUrl || x.shopifyVariantId);
// What an approved member sees: no checkout links, no Shopify IDs, short-lived image link.
async function memberProduct(env, base, x) {
  const vs = variantsOf(x);
  const options = vs.map((v) => ({ id: v.id, name: v.name, price: v.price === null ? x.price : v.price, soldOut: !!(x.soldOut || v.soldOut), media: v.media, buyable: !x.soldOut && !v.soldOut && canBuy(x, v) }));
  const allOut = !!x.soldOut || (options.length > 0 && options.every((o) => o.soldOut));
  return {
    _id: x._id, name: x.name, price: x.price, description: x.description, category: catsOf(x.category).join(", "), categories: catsOf(x.category),
    soldOut: allOut, buyable: options.length ? options.some((o) => o.buyable) : !x.soldOut && canBuy(x),
    options, gallery: await mediaList(env, base, x.image)
  };
}
// What the admin sees: everything, plus a viewable image link.
async function adminProduct(env, base, x) {
  return Object.assign({}, x, { categories: catsOf(x.category), variants: variantsOf(x), mediaRefs: refsOf(x.image), gallery: await mediaList(env, base, x.image) });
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
    return { items: await Promise.all(shown.map((x) => memberProduct(env, base, x))) };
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
      const [profiles, mod, reports, products, apps, checkouts] = await Promise.all([
        query(env, "Profiles", {}, { sort: [{ fieldName: "_createdDate", order: "DESC" }], pages: 50 }),
        modRows(env), query(env, "Reports", {}, { sort: [{ fieldName: "_createdDate", order: "DESC" }] }),
        query(env, "Products", {}, { sort: [{ fieldName: "sort", order: "ASC" }] }),
        query(env, "Applications", {}, { sort: [{ fieldName: "_createdDate", order: "DESC" }] }),
        query(env, "Checkouts", {}, { sort: [{ fieldName: "_createdDate", order: "DESC" }], pages: 1 })
      ]);
      return { profiles, mod: modShape(mod), reports, checkouts, products: await Promise.all(products.map((x) => adminProduct(env, base, x))), apps: apps.map((a) => Object.assign({}, a, { _owner: a.applicant || a._owner })) };
    }
    if (p === "/admin/products" && m === "GET") {
      const products = await query(env, "Products", {}, { sort: [{ fieldName: "sort", order: "ASC" }] });
      return { items: await Promise.all(products.map((x) => adminProduct(env, base, x))) };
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
        variants: JSON.stringify(cleanVariants(x.variants))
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
      return { product: await adminProduct(env, base, saved) };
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
