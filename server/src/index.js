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
const json = (data, status, headers) => new Response(JSON.stringify(data), { status: status || 200, headers: Object.assign({ "Content-Type": "application/json" }, headers) });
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

async function accessStatus(env, memberId) {
  if (!memberId) return "none";
  if (memberId === env.ADMIN_ID) return "approved";
  const row = (await query(env, "Moderation", { target: "a:" + memberId }, { one: true }))[0];
  const st = row && parse(row.data).status;
  if (st === "approved" || st === "denied") return st;
  const mine = await query(env, "Applications", { $or: [{ applicant: memberId }, { _owner: memberId }] }, { one: true });
  return mine.length ? "pending" : "none";
}

// ---------- routes ----------
async function route(req, env, url) {
  const p = url.pathname.replace(/\/+$/, "") || "/";
  const m = req.method;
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
    return { items: me.id === env.ADMIN_ID ? all : all.filter((x) => !x.hidden) };
  }

  // Admin only.
  if (p.startsWith("/admin/")) {
    await needAdmin(req, env);
    if (p === "/admin/bootstrap" && m === "GET") {
      const [profiles, mod, reports, products, apps] = await Promise.all([
        query(env, "Profiles", {}, { sort: [{ fieldName: "_createdDate", order: "DESC" }], pages: 50 }),
        modRows(env), query(env, "Reports", {}, { sort: [{ fieldName: "_createdDate", order: "DESC" }] }),
        query(env, "Products", {}, { sort: [{ fieldName: "sort", order: "ASC" }] }),
        query(env, "Applications", {}, { sort: [{ fieldName: "_createdDate", order: "DESC" }] })
      ]);
      return { profiles, mod: modShape(mod), reports, products, apps: apps.map((a) => Object.assign({}, a, { _owner: a.applicant || a._owner })) };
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
        description: String(x.description || "").slice(0, 1000), image: String(x.image || ""), category: String(x.category || "").slice(0, 30),
        buyUrl: String(x.buyUrl || ""), soldOut: !!x.soldOut, hidden: !!x.hidden, sort: +x.sort || 0
      };
      return { product: x._id ? await update(env, "Products", x._id, data) : await insert(env, "Products", data) };
    }
    const prod = p.match(/^\/admin\/product\/([\w-]+)$/);
    if (prod && m === "DELETE") { await remove(env, "Products", prod[1]); return { ok: true }; }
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
    try {
      return json(await route(req, env, new URL(req.url)), 200, h);
    } catch (e) {
      return json({ error: e.message || "Server error" }, e.status || 500, h);
    }
  }
};
