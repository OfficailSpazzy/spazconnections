import "/js/visit.js?v=1";
import { subscribeMember, getMemberState } from "/js/wix/member-store.js";
import { queryItems } from "/js/wix/items.js";
import { esc, safeUrl, toast, PLATFORMS, COLLECTION, pageUrl, parseProfile, renderPage, wireScrollFade, FONT_LINK, FX, FRAMES, RINGS, PRESETS, FONTS, layoutOf } from "/js/lh.js?v=41";
import { loadProducts, saveProduct, deleteProduct, money, loadApplications, setAccess, uploadProductImage } from "/js/shopdata.js?v=10";
import { uploadImage } from "/js/upload.js?v=13";
import { API_BASE, api } from "/js/server.js?v=2";
import { ADMIN_ID, loadModeration, saveModeration, loadReports, moderate } from "/js/mod.js?v=33";

const $ = (id) => document.getElementById(id);
const WEEK = 7 * 864e5;
let accounts = [], mod = { site: {}, users: {}, rows: {} }, reports = [], open = new Set(), viewRaw = new Set();

const parse = (s, d) => { try { return JSON.parse(s || "") ?? d; } catch { return d; } };
const when = (iso) => { if (!iso) return "unknown"; const d = new Date(iso); return d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" }); };
const ago = (iso) => {
  const s = (Date.now() - new Date(iso)) / 1000;
  if (!iso || isNaN(s)) return "";
  if (s < 3600) return Math.max(1, Math.round(s / 60)) + "m ago";
  if (s < 86400) return Math.round(s / 3600) + "h ago";
  return Math.round(s / 86400) + "d ago";
};

async function loadAccounts() {
  const all = [];
  let skip = 0, page;
  do {
    page = await queryItems(COLLECTION, { limit: 100, skip, sort: [{ field: "_createdDate", direction: "desc" }] });
    all.push(...page.items);
    skip += 100;
  } while (page.hasNext && skip < 5000);
  return toAccounts(all);
}
function toAccounts(all) {
  return all.map((it) => ({
    id: it._id, owner: it._owner, username: it.username || "", name: it.displayName || "", bio: it.bio || "",
    avatar: it.avatar || "", links: parse(it.links, []) || [], created: it._createdDate, updated: it._updatedDate,
    profile: parseProfile(it)
  }));
}

const dismissed = () => new Set((mod.site && mod.site.dismissed) || []);
const openReports = () => { const d = dismissed(); return reports.filter((r) => !d.has(r._id)); };
const modOf = (u) => mod.users[u] || {};
// Verified vendors: can sell in the shop and add their own items there.
const isVend = (a) => !!(a && a.owner && mod.vendors && mod.vendors[a.owner] && mod.vendors[a.owner].on);

function renderStats() {
  const now = Date.now();
  const fresh = accounts.filter((a) => now - new Date(a.created) < WEEK).length;
  const banned = accounts.filter((a) => modOf(a.username).banned).length;
  const rep = openReports().length;
  $("stats").innerHTML = [[accounts.length, "Accounts"], [fresh, "Joined this week"], [banned, "Banned"], [rep, "Open reports", rep > 0]]
    .map(([n, l, dot]) => '<div class="stat"><b>' + n + "</b><span>" + l + (dot ? '<i class="dot"></i>' : "") + "</span></div>").join("");
  $("repN").textContent = rep ? " " + rep : "";
}

function tagsFor(a) {
  const m = modOf(a.username), t = [];
  if (a.owner === ADMIN_ID) t.push("<span>Admin</span>");
  if (m.banned) t.push('<span class="ban">Banned</span>');
  if (m.verified) t.push('<span class="ver">Verified</span>');
  if (isVend(a)) t.push('<span class="ver">Vendor</span>');
  if (m.hideAvatar || m.hideBio || m.hideLinks || m.hideMedia) t.push("<span>Partly hidden</span>");
  const r = openReports().filter((x) => x.target === a.username).length;
  if (r) t.push('<span class="ban">' + r + (r > 1 ? " reports" : " report") + "</span>");
  return t.join("");
}

function accountBody(a) {
  const m = modOf(a.username), me = a.owner === ADMIN_ID;
  const tg = (id, label, on) => "<label>" + label + '<input type="checkbox" data-f="' + id + '"' + (on ? " checked" : "") + "></label>";
  const links = a.links.length
    ? a.links.map((l) => { const u = safeUrl(l.url); return '<span class="k">' + esc((PLATFORMS[l.type] || PLATFORMS.link).name) + "</span> " + (u ? '<a href="' + esc(u) + '" target="_blank" rel="noopener nofollow">' + esc(l.url) + "</a>" : esc(l.url || "")) + (l.on === false ? ' <span class="k">(hidden)</span>' : ""); }).join("<br>")
    : '<span class="k">No links</span>';
  const p = a.profile || {}, t = p.theme || {};
  const nm = (map, k) => (map[k] && k !== "none" ? map[k].name : "None");
  const lay = layoutOf(t).mode;
  const style = [
    ["Theme", t.custom ? "Custom colors" : (PRESETS[t.preset] ? PRESETS[t.preset].name : "Default")],
    ["Font", FONTS[t.font] ? FONTS[t.font].name : "Default"],
    ["Layout", lay === "grid" ? "Grid lock" : lay === "free" ? "Free" : "Stacked"],
    ["Falling effect", nm(FX, t.fx)], ["Frame", nm(FRAMES, t.frame)], ["Picture decoration", nm(RINGS, t.ring)],
    ["Video", p.sound && p.sound.url ? (p.sound.title || p.sound.type || "Yes") : "None"],
    ["Music", p.music && p.music.url ? (p.music.title || "Yes") : "None"],
    ["Saved cfgs", String((t.cfgs || []).length)]
  ].map(([k, v]) => '<span class="k">' + k + "</span> " + esc(v)).join("<br>");
  const raw = viewRaw.has(a.username);
  return '<div class="view"><div class="pv-col"><div class="seg small pv-seg"><button type="button" data-pv="mod" aria-selected="' + !raw + '">Public view</button><button type="button" data-pv="raw" aria-selected="' + raw + '">Original</button></div>'
    + '<div class="phone"><div class="lh" data-preview="' + esc(a.username) + '"></div></div></div>'
    + '<div class="info-col"><div class="meta"><span class="k">Joined</span> ' + when(a.created) + ' &nbsp;·&nbsp; <span class="k">Edited</span> ' + (ago(a.updated) || "unknown")
    + (a.bio ? '<br><span class="k">Bio</span> ' + esc(a.bio) : "") + "<br>" + links + "</div>"
    + '<div><p class="sec">Style</p><div class="meta">' + style + "</div></div>"
    + '<div><p class="sec">Visibility</p><div class="group">' + tg("verified", "Verified badge", m.verified) + tg("hideAvatar", "Hide picture", m.hideAvatar)
    + tg("hideBio", "Hide bio", m.hideBio) + tg("hideLinks", "Hide links", m.hideLinks) + tg("hideMedia", "Hide video and music", m.hideMedia) + "</div></div>"
    + (API_BASE ? '<div><p class="sec">Shop vendor</p><p class="hint" style="margin:-4px 0 8px">' + (isVend(a)
        ? "Verified vendor. They can get into the shop, add and change their own items there, and show as a seller."
        : "Not a vendor. Make them a verified vendor to let them add items to the shop and show as a seller.") + "</p>"
      + (isVend(a) ? '<button type="button" class="btn sm ghost" data-act="vendor-off">Remove vendor</button>' : '<button type="button" class="btn sm" data-act="vendor-on">Make verified vendor</button>') + "</div>" : "")
    + '<div class="two"><div class="field"><label>Private note</label><input class="inp" data-f="note" maxlength="300" placeholder="Only visible here" value="' + esc(m.note || "") + '"></div>'
    + (me ? "" : '<div class="field"><label>Ban reason</label><input class="inp" data-f="reason" maxlength="200" placeholder="Shown to them if banned" value="' + esc(m.reason || "") + '"></div>') + "</div>"
    + '<div class="actions"><button type="button" class="btn sm" data-act="save">Save</button>'
    + '<a class="btn sm ghost" href="' + esc(pageUrl(a.username)) + '" target="_blank" rel="noopener">View page</a>'
    + (me ? "" : m.banned ? '<button type="button" class="btn sm ghost" data-act="unban">Unban</button>' : '<button type="button" class="btn sm warn" data-act="ban">Ban</button>')
    + (me || !API_BASE ? "" : '<button type="button" class="btn sm warn" data-act="delete">Delete account</button>')
    + "</div></div></div>";
}

// Draw each open account's page into its phone preview.
function drawPreviews() {
  for (const el of document.querySelectorAll("[data-preview]")) {
    const a = accounts.find((x) => x.username === el.dataset.preview);
    if (!a || !a.profile) continue;
    const raw = viewRaw.has(a.username);
    const banned = modOf(a.username).banned;
    if (!raw && banned) {
      el.removeAttribute("style"); el.className = "lh";
      el.style.background = "#111"; el.style.color = "#fff";
      el.innerHTML = '<h1>Page unavailable</h1><p class="bio">This page was removed for breaking the SpazConnections rules.</p>';
      continue;
    }
    const p = raw ? a.profile : moderate(a.profile, mod);
    renderPage(el, p, { preview: true });
    wireScrollFade(el, el);
  }
}

function renderAccounts() {
  const q = $("q").value.trim().toLowerCase().replace(/^@/, ""), f = $("filter").value, so = $("sort").value;
  const now = Date.now(), repT = new Set(openReports().map((r) => r.target));
  let list = accounts.filter((a) => {
    const m = modOf(a.username);
    if (q && !(a.username.includes(q) || a.name.toLowerCase().includes(q) || a.bio.toLowerCase().includes(q))) return false;
    if (f === "new") return now - new Date(a.created) < WEEK;
    if (f === "banned") return m.banned;
    if (f === "verified") return m.verified;
    if (f === "vendors") return isVend(a);
    if (f === "limited") return m.hideAvatar || m.hideBio || m.hideLinks || m.hideMedia;
    if (f === "reported") return repT.has(a.username);
    return true;
  });
  list.sort((x, y) => so === "old" ? new Date(x.created) - new Date(y.created) : so === "az" ? x.username.localeCompare(y.username) : so === "links" ? y.links.length - x.links.length : new Date(y.created) - new Date(x.created));
  $("list").innerHTML = list.length ? list.map((a) => {
    const av = a.avatar && safeUrl(a.avatar) ? '<img src="' + esc(safeUrl(a.avatar)) + '" alt="" loading="lazy">' : '<span class="ph">' + esc((a.name || a.username || "?").charAt(0).toUpperCase()) + "</span>";
    return '<div class="acct' + (open.has(a.username) ? " open" : "") + '" data-u="' + esc(a.username) + '"><div class="acct-row">' + av
      + '<div class="who"><b>' + esc(a.name || a.username || "(no name)") + "</b><small>@" + esc(a.username || "?") + " · " + a.links.length + (a.links.length === 1 ? " link" : " links") + " · joined " + (ago(a.created) || "?") + "</small></div>"
      + '<div class="flags">' + tagsFor(a) + '</div><svg class="chev" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m6 4 4 4-4 4"/></svg></div>'
      + (open.has(a.username) ? '<div class="acct-body">' + accountBody(a) + "</div>" : "") + "</div>";
  }).join("") : "";
  $("list").innerHTML = list.length ? '<div class="list">' + $("list").innerHTML + "</div>" : '<div class="list"><div class="empty-state">No accounts match.</div></div>';
  drawPreviews();
}

async function saveUser(username, patch) {
  const cur = Object.assign({}, modOf(username), patch);
  const row = await saveModeration("u:" + username, cur, mod.rows["u:" + username]);
  mod.rows["u:" + username] = row;
  mod.users[username] = cur;
}

async function saveSite(patch) {
  const cur = Object.assign({}, mod.site, patch);
  if (Array.isArray(cur.dismissed)) cur.dismissed = cur.dismissed.slice(-500);
  const row = await saveModeration("site", cur, mod.rows.site);
  mod.rows.site = row;
  mod.site = cur;
}

$("list").addEventListener("click", async (e) => {
  const card = e.target.closest(".acct");
  if (!card) return;
  const u = card.dataset.u;
  if (e.target.closest(".acct-row")) {
    open.has(u) ? open.delete(u) : open.add(u);
    renderAccounts();
    return;
  }
  const pv = e.target.closest("[data-pv]");
  if (pv) {
    pv.dataset.pv === "raw" ? viewRaw.add(u) : viewRaw.delete(u);
    renderAccounts();
    return;
  }
  const b = e.target.closest("[data-act]");
  if (!b) return;
  if (b.dataset.act === "vendor-on" || b.dataset.act === "vendor-off") {
    const acct = accounts.find((x) => x.username === u), on = b.dataset.act === "vendor-on";
    if (!acct) return;
    if (!on && !confirm("Remove @" + u + " as a vendor? Their items stay in the shop but won't show them as the seller, and they can't change them anymore.")) return;
    b.disabled = true;
    try {
      await api("/admin/vendor", { method: "POST", auth: true, body: { memberId: acct.owner, on } });
      mod.vendors = mod.vendors || {};
      if (on) mod.vendors[acct.owner] = { on: true, username: u }; else delete mod.vendors[acct.owner];
      vendorOpts = null;
      toast(on ? "@" + u + " is now a verified vendor." : "@" + u + " is no longer a vendor.");
    } catch (err) { toast("Couldn't change it: " + (err && err.message ? err.message : "error")); }
    renderAccounts();
    return;
  }
  if (b.dataset.act === "delete") {
    const acct = accounts.find((x) => x.username === u);
    if (!acct || !confirm("Permanently delete @" + u + "? Their page and login are removed for good. This can't be undone.")) return;
    b.disabled = true;
    try {
      await api("/admin/member/" + encodeURIComponent(acct.owner), { method: "DELETE", auth: true });
      accounts = accounts.filter((x) => x !== acct); open.delete(u);
      toast("@" + u + " was deleted.");
    } catch (err) { toast("Couldn't delete: " + (err && err.message ? err.message : "error")); b.disabled = false; }
    renderStats(); renderAccounts();
    return;
  }
  const body = card.querySelector(".acct-body");
  const val = (f) => { const i = body.querySelector('[data-f="' + f + '"]'); return i ? (i.type === "checkbox" ? i.checked : i.value.trim()) : undefined; };
  const patch = { verified: val("verified"), hideAvatar: val("hideAvatar"), hideBio: val("hideBio"), hideLinks: val("hideLinks"), hideMedia: val("hideMedia"), note: val("note") };
  if (val("reason") !== undefined) patch.reason = val("reason");
  if (b.dataset.act === "ban") {
    if (!confirm("Ban @" + u + "? Their page will show as removed and they won't be able to edit it.")) return;
    patch.banned = true;
  }
  if (b.dataset.act === "unban") patch.banned = false;
  b.disabled = true;
  try {
    await saveUser(u, patch);
    toast(b.dataset.act === "ban" ? "@" + u + " is banned." : b.dataset.act === "unban" ? "@" + u + " is unbanned." : "Saved.");
  } catch (err) {
    toast("Couldn't save: " + (err && err.message ? err.message : "error"));
  }
  renderStats(); renderAccounts();
});

function renderReports() {
  const d = dismissed(), all = $("showDone").checked;
  const list = reports.filter((r) => all || !d.has(r._id));
  const counts = {};
  for (const r of reports) if (!d.has(r._id)) counts[r.target] = (counts[r.target] || 0) + 1;
  $("reports").innerHTML = list.length ? list.map((r) => {
    const done = d.has(r._id), banned = modOf(r.target).banned;
    return '<div class="rep' + (done ? " done" : "") + '" data-id="' + esc(r._id) + '" data-u="' + esc(r.target) + '"><div class="rtop"><b>' + esc(r.reason || "Report") + "</b><span>" + ago(r._createdDate) + "</span></div>"
      + '<div class="sub">@' + esc(r.target) + (counts[r.target] > 1 ? " · " + counts[r.target] + " open reports" : "") + (banned ? " · banned" : "") + (done ? " · dismissed" : "") + "</div>"
      + (r.details ? '<div class="det">' + esc(r.details) + "</div>" : "")
      + '<div class="actions"><a class="btn sm ghost" href="' + esc(pageUrl(r.target)) + '" target="_blank" rel="noopener">View page</a><button type="button" class="btn sm ghost" data-r="acct">Open account</button>'
      + (done ? "" : '<button type="button" class="btn sm ghost" data-r="dismiss">Dismiss</button>')
      + (banned ? "" : '<button type="button" class="btn sm warn" data-r="ban">Ban</button>') + "</div></div>";
  }).join("") : "";
  $("reports").innerHTML = '<div class="list">' + ($("reports").innerHTML || '<div class="empty-state">' + (reports.length ? "No open reports." : "No reports yet. Visitors can report a page from the link at the bottom of it.") + "</div>") + "</div>";
}

$("reports").addEventListener("click", async (e) => {
  const b = e.target.closest("[data-r]");
  if (!b) return;
  const card = b.closest(".rep"), u = card.dataset.u, id = card.dataset.id;
  if (b.dataset.r === "acct") { switchTab("accounts"); $("q").value = u; $("filter").value = "all"; open.add(u); renderAccounts(); return; }
  b.disabled = true;
  try {
    if (b.dataset.r === "ban") {
      if (u === accounts.find((a) => a.owner === ADMIN_ID)?.username) { toast("That's your own account."); return; }
      if (!confirm("Ban @" + u + "?")) { b.disabled = false; return; }
      const rep = reports.find((r) => r._id === id);
      await saveUser(u, { banned: true, reason: modOf(u).reason || (rep && rep.reason) || "" });
      await saveSite({ dismissed: [...dismissed()].concat(reports.filter((r) => r.target === u).map((r) => r._id)) });
      toast("@" + u + " is banned and their reports are closed.");
    } else {
      await saveSite({ dismissed: [...dismissed(), id] });
      toast("Report dismissed.");
    }
  } catch (err) { toast("Couldn't save: " + (err && err.message ? err.message : "error")); }
  renderStats(); renderReports(); renderAccounts();
});
$("showDone").addEventListener("change", renderReports);

let annStyle = "info";
function renderSite() {
  const s = mod.site || {};
  $("annText").value = s.announcement || "";
  annStyle = s.announceStyle === "warn" ? "warn" : "info";
  document.querySelectorAll("[data-ann]").forEach((b) => b.setAttribute("aria-selected", b.dataset.ann === annStyle));
  $("words").value = (s.blockedWords || []).join("\n");
  $("closed").checked = !!s.signupsClosed;
}
document.querySelectorAll("[data-ann]").forEach((b) => b.addEventListener("click", () => {
  annStyle = b.dataset.ann;
  document.querySelectorAll("[data-ann]").forEach((x) => x.setAttribute("aria-selected", x === b));
}));
$("saveSite").addEventListener("click", async () => {
  const words = $("words").value.split(/[\n,]+/).map((w) => w.trim()).filter(Boolean).slice(0, 300);
  $("saveSite").disabled = true;
  try {
    await saveSite({ announcement: $("annText").value.trim(), announceStyle: annStyle, blockedWords: words, signupsClosed: $("closed").checked });
    toast("Site settings saved.");
  } catch (err) { toast("Couldn't save: " + (err && err.message ? err.message : "error")); }
  $("saveSite").disabled = false;
});

// ---- Shop products
let products = [], editing = null, checkouts = [];
function renderCheckouts() {
  $("coN").textContent = checkouts.length ? "· " + checkouts.length : "";
  $("checkouts").innerHTML = '<div class="list">' + (checkouts.length ? checkouts.slice(0, 50).map((c) => '<div class="okrow"><span>@' + esc(c.username || "unknown") + " · " + esc(c.productName || "item") + " <small>" + (c.kind === "shopify" ? "Shopify" : "checkout link") + "</small></span><small>" + ago(c._createdDate) + "</small></div>").join("")
    : '<div class="empty-state">No checkouts yet.</div>') + "</div>";
}
function renderProducts() {
  $("prods").innerHTML = '<div class="list">' + (products.length ? products.map((p, i) => {
    const g0 = (p.gallery || [])[0], u = g0 && safeUrl(g0.url);
    const state = [p.hidden ? "Hidden" : "", p.soldOut ? "Sold out" : "", !(p.buyUrl || p.shopifyVariantId) ? "Coming soon" : p.shopifyVariantId ? "Shopify" : "Checkout link"].filter(Boolean).join(" · ");
    return '<div class="prow" data-id="' + esc(p._id) + '">' + (u ? (g0.type === "video" ? '<video class="th" src="' + esc(u) + '" muted playsinline preload="metadata"></video>' : '<img class="th" src="' + esc(u) + '" alt="">') : '<span class="th">' + esc((p.name || "?").charAt(0)) + "</span>")
      + '<div class="who"><b>' + esc(p.name) + (p.source ? '<span class="ptag" title="Updates on its own from a watched store">' + (p.gone ? "Gone from store" : "Auto") + "</span>" : "") + "</b><small>" + money(p.price) + ((p.categories || []).length ? " · " + esc(p.categories.join(", ")) : p.category ? " · " + esc(p.category) : "") + (p.vendor && p.vendor.username ? " · by @" + esc(p.vendor.username) : "") + (state ? " · " + state : "") + "</small></div>"
      + '<div class="acts"><button type="button" class="icon-btn" data-p="up" aria-label="Move up"' + (i ? "" : " disabled") + '>↑</button><button type="button" class="icon-btn" data-p="down" aria-label="Move down"' + (i < products.length - 1 ? "" : " disabled") + '>↓</button>'
      + '<button type="button" class="btn sm ghost" data-p="edit">Edit</button></div></div>';
  }).join("") : '<div class="empty-state">No products yet. Tap "Add product" to make your first one.</div>') + "</div>";
}
function editorHtml(p) {
  const g0 = (p.gallery || [])[0], u = g0 && safeUrl(g0.url);
  const n = (p.mediaRefs || []).length;
  return '<div class="editor"><h3>' + (p._id ? "Edit product" : "New product") + "</h3>"
    + (p.source ? '<p class="hint" style="margin:-6px 0 12px">From a watched store' + (p.sourceUrl ? ' (<a href="' + esc(safeUrl(p.sourceUrl) || "#") + '" target="_blank" rel="noopener">see it there</a>)' : "") + ". Price, stock, options and vendor update on their own; your name, photos, description and categories stay as you set them.</p>" : "")
    + '<div class="ed-img">' + (u ? (g0.type === "video" ? '<video class="th" src="' + esc(u) + '" muted playsinline autoplay loop></video>' : '<img class="th" src="' + esc(u) + '" alt="">') : '<span class="th"></span>') + '<div><label class="btn sm ghost" for="pImg">Add photos or videos</label><input id="pImg" type="file" accept="image/*,video/mp4,video/webm,video/quicktime" multiple hidden><p class="hint" id="pImgS" style="margin-top:6px">' + n + (n === 1 ? " item" : " items") + ' in the gallery. Reorder or remove them on the <a href="/shop/" target="_blank" rel="noopener">shop page</a>.</p></div></div>'
    + '<div class="three"><div class="field"><label for="pName">Name</label><input class="inp" id="pName" maxlength="80" value="' + esc(p.name || "") + '"></div>'
    + '<div class="field"><label for="pPrice">Price ($)</label><input class="inp" id="pPrice" type="number" min="0" step="0.01" inputmode="decimal" value="' + esc(p.price ?? "") + '"></div>'
    + '<div class="field"><label for="pCat">Categories</label><input class="inp" id="pCat" maxlength="200" placeholder="e.g. Hoodies, Merch" value="' + esc((p.categories || [p.category]).filter(Boolean).join(", ")) + '"></div></div>'
    + '<div class="field"><label for="pVend">Vendor</label><select class="inp" id="pVend"><option value="">No vendor</option>'
    + accounts.filter((a) => a.owner && a.username && (isVend(a) || a.owner === p.vendorId)).slice().sort((a, b) => (a.name || a.username).localeCompare(b.name || b.username))
      .map((a) => '<option value="' + esc(a.owner) + '"' + (a.owner === p.vendorId ? " selected" : "") + ">" + esc(a.name || a.username) + " (@" + esc(a.username) + ")</option>").join("")
    + '</select><p class="hint">Only verified vendors are listed (make one in Accounts). Their name and photo show on the item.</p></div>'
    + '<div class="field"><label for="pDesc">Description</label><textarea class="inp" id="pDesc" maxlength="1000">' + esc(p.description || "") + "</textarea></div>"
    + '<div class="field"><label for="pShop">Shopify variant ID (optional)</label><input class="inp" id="pShop" inputmode="numeric" placeholder="Used once Shopify is connected" value="' + esc(p.shopifyVariantId || "") + '"></div>'
    + '<div class="field"><label for="pBuy">Checkout link (optional, private)</label><input class="inp" id="pBuy" placeholder="Stripe or PayPal link. Only approved members are sent here." value="' + esc(p.buyUrl || "") + '"></div>'
    + '<div class="group"><label>Sold out<input type="checkbox" id="pSold"' + (p.soldOut ? " checked" : "") + '></label><label>Hide from shop<input type="checkbox" id="pHide"' + (p.hidden ? " checked" : "") + "></label></div>"
    + '<div class="actions"><button type="button" class="btn sm" data-p="save">Save product</button><button type="button" class="btn sm ghost" data-p="cancel">Cancel</button>'
    + (p._id ? '<button type="button" class="btn sm warn" data-p="delete">Delete</button>' : "") + "</div></div>";
}
function openEditor(p) { editing = Object.assign({}, p); $("prodEdit").innerHTML = editorHtml(editing); $("prodEdit").scrollIntoView({ behavior: "smooth", block: "start" }); }
function closeEditor() { editing = null; $("prodEdit").innerHTML = ""; }
$("addProd").addEventListener("click", () => openEditor({ price: "", sort: products.length ? Math.max(...products.map((p) => p.sort || 0)) + 1 : 0 }));
$("prods").addEventListener("click", async (e) => {
  const b = e.target.closest("[data-p]");
  if (!b) return;
  const id = b.closest(".prow").dataset.id, i = products.findIndex((p) => p._id === id);
  if (b.dataset.p === "edit") return openEditor(products[i]);
  const j = b.dataset.p === "up" ? i - 1 : i + 1;
  if (j < 0 || j >= products.length) return;
  [products[i], products[j]] = [products[j], products[i]];
  products.forEach((p, k) => { p.sort = k; });
  renderProducts();
  try { await Promise.all([saveProduct(products[i]), saveProduct(products[j])]); } catch { toast("Couldn't save the new order."); }
});
$("prodEdit").addEventListener("change", async (e) => {
  if (e.target.id !== "pImg" || !e.target.files[0]) return;
  $("pImgS").textContent = "Uploading…";
  try {
    readEditor();
    editing.mediaRefs = (editing.mediaRefs || []).slice();
    editing.gallery = (editing.gallery || []).slice();
    for (const file of [...e.target.files].slice(0, 10 - editing.mediaRefs.length)) {
      const up = await uploadProductImage(file);
      editing.mediaRefs.push(up.ref); editing.gallery.push({ url: up.url, type: up.media || "image" });
    }
    $("prodEdit").innerHTML = editorHtml(editing);
  } catch (err) { $("pImgS").textContent = "Upload failed: " + (err && err.message ? err.message : "error"); }
});
function readEditor() {
  Object.assign(editing, { name: $("pName").value.trim(), price: $("pPrice").value, category: $("pCat").value.trim(), categories: $("pCat").value.split(",").map((c) => c.trim()).filter(Boolean), description: $("pDesc").value.trim(), buyUrl: $("pBuy").value.trim(), shopifyVariantId: $("pShop").value.trim(), soldOut: $("pSold").checked, hidden: $("pHide").checked, vendorId: $("pVend").value });
}
$("prodEdit").addEventListener("click", async (e) => {
  const b = e.target.closest("[data-p]");
  if (!b) return;
  if (b.dataset.p === "cancel") return closeEditor();
  if (b.dataset.p === "delete") {
    if (!confirm("Delete " + (editing.name || "this product") + "?")) return;
    try { await deleteProduct(editing._id); products = products.filter((p) => p._id !== editing._id); closeEditor(); renderProducts(); toast("Product deleted."); }
    catch (err) { toast("Couldn't delete: " + (err && err.message ? err.message : "error")); }
    return;
  }
  readEditor();
  if (!editing.name) { toast("Give it a name first."); $("pName").focus(); return; }
  if (editing.buyUrl && !safeUrl(editing.buyUrl)) { toast("That buy link doesn't look right. It should start with https://"); return; }
  b.disabled = true;
  try {
    const saved = await saveProduct(editing);
    const i = products.findIndex((p) => p._id === saved._id);
    if (i >= 0) products[i] = saved; else products.push(saved);
    closeEditor(); renderProducts(); toast("Product saved.");
  } catch (err) { toast("Couldn't save: " + (err && err.message ? err.message : "error")); b.disabled = false; }
});

// ---- Shop access (whitelist)
let apps = [];
const accessOf = (id) => (mod.access && mod.access[id]) || {};
function renderAccess() {
  const latest = new Map();
  for (const a of apps) if (a._owner && !latest.has(a._owner)) latest.set(a._owner, a); // newest first already
  const pending = [...latest.values()].filter((a) => !accessOf(a._owner).status || accessOf(a._owner).status === "none");
  const nameOf = (id, fallback) => (accounts.find((x) => x.owner === id) || {}).username || fallback || "unknown";
  $("appN").textContent = pending.length ? " " + pending.length : "";
  $("apps").innerHTML = '<div class="list">' + (pending.length ? pending.map((a) => {
    const u = nameOf(a._owner, a.username);
    return '<div class="app" data-m="' + esc(a._owner) + '" data-u="' + esc(u) + '"><div class="rtop"><b>@' + esc(u) + "</b><span>" + ago(a._createdDate) + "</span></div>"
      + '<div class="det">' + esc(a.message || "") + "</div>" + (a.source ? '<div class="sub">Found us via: ' + esc(a.source) + "</div>" : "")
      + '<div class="actions"><button type="button" class="btn sm" data-ap="approved">Approve</button><button type="button" class="btn sm ghost" data-ap="denied">Deny</button><button type="button" class="btn sm ghost" data-ap="acct">View account</button></div></div>';
  }).join("") : '<div class="empty-state">No requests waiting.</div>') + "</div>";
  const ok = Object.entries(mod.access || {}).filter(([, v]) => v.status === "approved");
  const denied = Object.entries(mod.access || {}).filter(([, v]) => v.status === "denied");
  $("okN").textContent = ok.length ? "· " + ok.length : "";
  $("approved").innerHTML = '<div class="list">' + (ok.length || denied.length ? ok.concat(denied).map(([id, v]) => '<div class="okrow" data-m="' + esc(id) + '" data-u="' + esc(nameOf(id, v.username)) + '"><span>@' + esc(nameOf(id, v.username)) + " <small>" + (v.status === "denied" ? "denied" : "approved") + " " + ago(v.at) + "</small></span>"
    + (v.status === "denied" ? '<button type="button" class="btn sm ghost" data-ap="approved">Approve</button>' : '<button type="button" class="btn sm ghost" data-ap="revoke">Remove access</button>') + "</div>").join("")
    : '<div class="empty-state">Nobody yet. You always have access.</div>') + "</div>";
}
async function accessClick(e) {
  const b = e.target.closest("[data-ap]");
  if (!b) return;
  const row = b.closest("[data-m]"), id = row.dataset.m, u = row.dataset.u;
  if (b.dataset.ap === "acct") { switchTab("accounts"); $("q").value = u; $("filter").value = "all"; open.add(u); renderAccounts(); return; }
  if (b.dataset.ap === "revoke" && !confirm("Remove @" + u + "'s shop access?")) return;
  b.disabled = true;
  try {
    const st = b.dataset.ap === "revoke" ? "denied" : b.dataset.ap;
    const saved = await setAccess(id, u, st, mod.rows["a:" + id]);
    mod.rows["a:" + id] = saved;
    mod.access[id] = { status: st, username: u, at: new Date().toISOString() };
    toast(st === "approved" ? "@" + u + " can now use the shop." : b.dataset.ap === "denied" ? "@" + u + " was denied." : "@" + u + " lost shop access.");
  } catch (err) { toast("Couldn't save: " + (err && err.message ? err.message : "error")); }
  renderAccess();
}
$("apps").addEventListener("click", accessClick);
$("approved").addEventListener("click", accessClick);

// ---- Help requests: username claims, account recovery, messages
let help = [];
const HKIND = { claim: "Username claim", recovery: "Can't get in", other: "Message" };
function renderHelp() {
  const all = $("helpAll").checked;
  const openN = help.filter((h) => (h.status || "open") === "open").length;
  $("helpN").textContent = openN ? " " + openN : "";
  const list = help.filter((h) => all || (h.status || "open") === "open");
  const acct = (u) => accounts.find((a) => a.username === u);
  const links = (s) => String(s || "").split(/[\s,]+/).filter(Boolean).map((l) => { const u = safeUrl(/^https?:/i.test(l) ? l : "https://" + l); return u ? '<a href="' + esc(u) + '" target="_blank" rel="noopener noreferrer">' + esc(l) + "</a>" : esc(l); }).join(" · ");
  $("help").innerHTML = '<div class="list">' + (list.length ? list.map((h) => {
    const st = h.status || "open", who = h.username ? "@" + h.username : h.member ? "member" : "not logged in";
    let holder = "";
    if (h.kind === "claim" && h.wanted) {
      const a = acct(h.wanted);
      holder = '<div class="holder">' + (a ? "@" + esc(h.wanted) + " is used by a page with " + a.links.length + (a.links.length === 1 ? " link" : " links") + ", joined " + when(a.created) + ", last updated " + when(a.updated) + '. <a href="' + esc(pageUrl(h.wanted)) + '" target="_blank" rel="noopener">View page</a>'
        : "@" + esc(h.wanted) + " looks free now.") + "</div>";
    }
    return '<div class="hreq' + (st === "open" ? "" : " closed") + '" data-id="' + esc(h._id) + '"><div class="rtop"><b>' + esc(HKIND[h.kind] || "Request") + '<span class="tag ' + esc(h.kind) + '">' + esc(st) + "</span></b><span>" + ago(h._createdDate) + "</span></div>"
      + '<div class="sub">From ' + esc(who) + (h.contact ? " · " + esc(h.contact) : "") + (h.kind === "claim" ? " · wants <b>@" + esc(h.wanted) + "</b>" : "") + "</div>"
      + '<div class="det">' + esc(h.message || "") + "</div>"
      + (h.links ? '<div class="sub">Proof: ' + links(h.links) + "</div>" : "") + holder
      + '<textarea class="inp" data-note maxlength="600" placeholder="Reply (they see this on the Help page' + (h.member ? "" : "; this person isn't logged in, so also email them") + ')">' + esc(h.note || "") + "</textarea>"
      + '<div class="actions">'
      + (h.kind === "claim" && st === "open" ? '<button type="button" class="btn sm" data-h="give">Give @' + esc(h.wanted) + "</button>" : "")
      + (h.kind !== "claim" && st === "open" ? '<button type="button" class="btn sm" data-h="reset">Send reset email</button>' : "")
      + (st === "open" ? '<button type="button" class="btn sm ghost" data-h="done">Mark done</button><button type="button" class="btn sm warn" data-h="declined">Decline</button>' : '<button type="button" class="btn sm ghost" data-h="open">Reopen</button>')
      + '<button type="button" class="btn sm ghost" data-h="save">Save reply</button>'
      + (h.username && acct(h.username) ? '<button type="button" class="btn sm ghost" data-h="acct">Open account</button>' : "")
      + "</div></div>";
  }).join("") : '<div class="empty-state">' + (help.length ? "No open requests." : "No help requests yet. People send them from the Help and account recovery pages.") + "</div>") + "</div>";
}
$("helpAll").addEventListener("change", renderHelp);
$("help").addEventListener("click", async (e) => {
  const b = e.target.closest("[data-h]");
  if (!b) return;
  const card = b.closest(".hreq"), id = card.dataset.id, h = help.find((x) => x._id === id), note = card.querySelector("[data-note]").value.trim();
  const a = b.dataset.h;
  if (a === "acct") { switchTab("accounts"); $("q").value = h.username; $("filter").value = "all"; open.add(h.username); renderAccounts(); return; }
  b.disabled = true;
  try {
    if (a === "give") {
      let r;
      try { r = await api("/admin/help/" + id + "/give", { method: "POST", auth: true, body: { note } }); }
      catch (err) {
        if (!/Confirm/.test(err.message || "")) throw err;
        if (!confirm(err.message + "\n\nThe current page keeps everything; only its @ changes.")) { b.disabled = false; return; }
        r = await api("/admin/help/" + id + "/give", { method: "POST", auth: true, body: { note, force: true } });
      }
      Object.assign(h, r.request);
      const oldName = (accounts.find((x) => x.owner === h.member) || {}).username;
      const held = mod.users[h.wanted];
      delete mod.users[h.wanted];
      if (held && r.movedTo) mod.users[r.movedTo] = held;
      if (oldName && mod.users[oldName]) { mod.users[h.wanted] = mod.users[oldName]; delete mod.users[oldName]; }
      for (const x of accounts) {
        if (r.movedTo && x.username === h.wanted) x.username = r.movedTo;
        if (x.owner === h.member) x.username = h.wanted;
      }
      toast("@" + h.wanted + " handed over" + (r.movedTo ? ". The old page is now @" + r.movedTo : "") + ".");
      renderAccounts();
    } else if (a === "reset") {
      const r = await api("/admin/help/" + id + "/reset", { method: "POST", auth: true, body: { note } });
      h.note = note || "We emailed a password reset link to " + r.sentTo + ".";
      toast("Reset link sent to " + r.sentTo + ".");
    } else {
      const status = a === "save" ? h.status || "open" : a;
      Object.assign(h, (await api("/admin/help/" + id, { method: "POST", auth: true, body: { status, note } })).request);
      toast(a === "save" ? "Reply saved." : a === "open" ? "Reopened." : a === "done" ? "Marked done." : "Declined.");
    }
  } catch (err) { toast("Couldn't do that: " + ((err && err.message) || "error")); b.disabled = false; return; }
  renderHelp();
});

function switchTab(t) {
  document.querySelectorAll(".seg [data-t]").forEach((b) => b.setAttribute("aria-selected", b.dataset.t === t));
  for (const k of ["accounts", "reports", "shop", "help", "visitors", "site"]) $("tab-" + k).hidden = k !== t;
  if (t === "visitors" && !visitData) loadVisitors();
  if (t === "shop" && !vendorOpts) loadSources();
  if (t === "shop") { renderNotice(); updatePurge(); loadNotify(); }
}
document.querySelectorAll(".seg [data-t]").forEach((b) => b.addEventListener("click", () => switchTab(b.dataset.t)));
for (const id of ["q", "filter", "sort"]) $(id).addEventListener("input", renderAccounts);

async function boot(member) {
  const f = document.createElement("link"); f.rel = "stylesheet"; f.href = FONT_LINK; document.head.appendChild(f);
  if (member.id !== ADMIN_ID) {
    $("gate").innerHTML = '<div class="deny"><h2>Not available</h2><p>This page is only for the site admin.</p><a class="btn sm ghost" href="/dashboard.html">Back to dashboard</a></div>';
    return;
  }
  if (API_BASE) {
    const d = await api("/admin/bootstrap", { auth: true });
    accounts = toAccounts(d.profiles); mod = d.mod; reports = d.reports; products = d.products; apps = d.apps; checkouts = d.checkouts || []; help = d.help || [];
    $("gate").hidden = true; $("app").hidden = false;
    renderStats(); renderAccounts(); renderReports(); renderSite(); renderProducts(); renderAccess(); renderCheckouts(); renderHelp();
    return;
  }
  const [a, m, r, pr, ap] = await Promise.all([loadAccounts(), loadModeration(), loadReports().catch(() => []), loadProducts({ includeHidden: true }).catch(() => []), loadApplications().catch(() => [])]);
  accounts = a; mod = m; reports = r; products = pr; apps = ap;
  $("gate").hidden = true;
  $("app").hidden = false;
  renderStats(); renderAccounts(); renderReports(); renderSite(); renderProducts(); renderAccess();
}

let started = false;
function onState(s) {
  if (started || s.loading) return;
  if (!s.member) { location.replace("/login.html?returnTo=/admin.html"); return; }
  started = true;
  boot(s.member).catch((e) => { $("gate").innerHTML = '<p>Couldn\'t load: ' + esc(e && e.message ? e.message : "error") + '</p><button class="btn" onclick="location.reload()">Try again</button>'; });
}
subscribeMember(onState);
onState(getMemberState());

// ---- Visitors: everyone who opens a page, grouped by device, with their account if they have one.
let visitData = null, visitPages = 5;
const fmtTime = (iso) => { const d = new Date(iso); return isNaN(d) ? "" : d.toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }); };
async function loadVisitors() {
  $("visitors").innerHTML = '<p class="hint">Loading visitors…</p>';
  try { visitData = await api("/admin/visits?pages=" + visitPages, { auth: true }); }
  catch (e) { $("visitors").innerHTML = '<p class="hint">Couldn\'t load visitors: ' + esc(e.message || "error") + "</p>"; return; }
  $("vMore").hidden = !visitData.more;
  renderVisitors();
}
function visitorGroups() {
  const d = visitData, groups = new Map();
  for (const v of d.visits) {
    const key = v.visitor || "ip:" + v.ip;
    if (!groups.has(key)) groups.set(key, { key, visits: [] });
    groups.get(key).visits.push(v);
  }
  return [...groups.values()].map((g) => {
    const last = g.visits[0], mid = g.visits.find((v) => v.member)?.member || d.linked[g.key] || "";
    return Object.assign(g, { last, member: mid, acct: mid ? d.members[mid] : null, prof: mid ? d.profiles[mid] : null, loggedNow: !!last.member });
  });
}
function renderVisitors() {
  if (!visitData) return;
  const all = visitorGroups(), day = Date.now() - 86400000;
  const today = all.filter((g) => new Date(g.last.at) > day);
  $("vstats").innerHTML = [[all.length, "Visitors"], [visitData.visits.length, "Page views"], [today.length, "Visitors today"], [all.filter((g) => g.member).length, "With an account"]]
    .map(([n, l]) => "<div><b>" + n + "</b><span>" + l + "</span></div>").join("");
  const q = $("vq").value.trim().toLowerCase(), f = $("vfilter").value;
  const list = all.filter((g) => {
    if (f === "acct" && !g.member) return false;
    if (f === "noacct" && g.member) return false;
    if (f === "today" && new Date(g.last.at) <= day) return false;
    if (!q) return true;
    const a = g.acct || {}, p = g.prof || {};
    const hay = [a.email, a.firstName, a.lastName, a.nickname, p.username, p.displayName, g.member].concat(g.visits.flatMap((v) => [v.ip, v.city, v.region, v.country, v.path, v.ref, v.device, v.browser])).join(" ").toLowerCase();
    return hay.includes(q);
  });
  if (!list.length) { $("visitors").innerHTML = '<p class="hint">' + (all.length ? "No visitors match." : "No visits logged yet. They show up here as people open the site.") + "</p>"; return; }
  $("visitors").innerHTML = '<div class="list">' + list.slice(0, 300).map((g) => {
    const a = g.acct, p = g.prof, l = g.last;
    const name = p && p.username ? "@" + p.username : a && (a.nickname || a.email) ? (a.nickname || a.email) : "Visitor " + g.key.slice(0, 6);
    const place = [l.city, l.region, l.country].filter(Boolean).join(", ");
    const pic = p && p.avatar ? '<img src="' + esc(p.avatar) + '" alt="">' : '<span class="ph">' + esc((name.replace("@", "")[0] || "?").toUpperCase()) + "</span>";
    return '<div class="acct" data-vk="' + esc(g.key) + '"><div class="acct-row">' + pic
      + '<div class="who"><b>' + esc(name) + '</b><small>' + esc([l.device, l.browser, place].filter(Boolean).join(" · ")) + "</small></div>"
      + '<div class="flags">' + (g.member ? '<span class="vtag acct">Account' + (g.loggedNow ? "" : " (seen before)") + "</span>" : '<span class="vtag">No account</span>') + "<span>" + esc(ago(l.at)) + "</span><span>" + g.visits.length + (g.visits.length === 1 ? " view" : " views") + "</span></div>"
      + '<svg class="chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m9 6 6 6-6 6"/></svg></div></div>';
  }).join("") + "</div>";
}
function visitorBody(g) {
  const a = g.acct, p = g.prof, l = g.last;
  const row = (k, v) => (v ? "<dt>" + esc(k) + "</dt><dd>" + v + "</dd>" : "");
  let acctHtml;
  if (!g.member) acctHtml = '<p class="hint">No account. They haven\'t logged in on this device.</p>';
  else if (!a || a.missing) acctHtml = '<p class="hint">Account ' + esc(g.member) + " (deleted or couldn\'t be loaded).</p>";
  else acctHtml = '<dl class="vkv">'
    + row("Page", p && p.username ? '<a href="/p.html?u=' + encodeURIComponent(p.username) + '" target="_blank" rel="noopener">@' + esc(p.username) + "</a>" + (p.displayName ? " · " + esc(p.displayName) : "") : "No page yet")
    + row("Email", esc(a.email) + (a.email ? (a.emailVerified ? " ✓ verified" : " (not verified)") : ""))
    + row("Name", esc([a.firstName, a.lastName].filter(Boolean).join(" ")))
    + row("Nickname", esc(a.nickname))
    + row("Other emails", esc((a.emails || []).filter((e) => e !== a.email).join(", ")))
    + row("Phone", esc((a.phones || []).join(", ")))
    + row("Birthday", esc(a.birthdate))
    + row("Company", esc([a.company, a.jobTitle].filter(Boolean).join(" · ")))
    + row("Status", esc([a.status, a.activity, a.privacy].filter(Boolean).join(" · ").toLowerCase()))
    + row("Joined", esc(fmtTime(a.created)))
    + row("Last login", esc(fmtTime(a.lastLogin)))
    + row("Member ID", "<code>" + esc(a.id) + "</code>")
    + "</dl>";
  const dev = '<dl class="vkv">' + row("Device", esc([l.device, l.browser].filter(Boolean).join(" · "))) + row("Screen", esc(l.screen)) + row("IP address", esc(l.ip))
    + row("Location", esc([l.city, l.region, l.country].filter(Boolean).join(", "))) + row("Internet", esc(l.isp)) + row("Language", esc(l.lang)) + row("Time zone", esc(l.tz))
    + row("First seen", esc(fmtTime(g.visits[g.visits.length - 1].at))) + row("Browser info", "<small>" + esc(l.ua) + "</small>") + row("Device ID", "<code>" + esc(g.key) + "</code>") + "</dl>";
  const hist = '<div class="vhist">' + g.visits.slice(0, 60).map((v) => "<div><span>" + esc(fmtTime(v.at)) + "</span><span>" + esc(v.path || "/") + (v.member ? " · logged in" : "")
    + (v.ref ? "<small>from " + esc(v.ref) + "</small>" : "") + (v.ip !== l.ip ? "<small>" + esc([v.ip, v.city, v.device].filter(Boolean).join(" · ")) + "</small>" : "") + "</span></div>").join("") + "</div>";
  return '<div class="acct-body"><div><p class="sec">Account</p>' + acctHtml + '</div><div><p class="sec">Device</p>' + dev + '</div><div><p class="sec">Visits (' + g.visits.length + ")</p>" + hist + "</div></div>";
}
$("visitors").addEventListener("click", (e) => {
  const r = e.target.closest(".acct-row");
  if (!r || e.target.closest("a")) return;
  const box = r.parentElement, open = !box.classList.contains("open");
  box.classList.toggle("open", open);
  const body = box.querySelector(".acct-body");
  if (body) body.remove();
  if (open) { const g = visitorGroups().find((x) => x.key === box.dataset.vk); if (g) box.insertAdjacentHTML("beforeend", visitorBody(g)); }
});
for (const id of ["vq", "vfilter"]) $(id).addEventListener("input", renderVisitors);
$("vRefresh").addEventListener("click", loadVisitors);
$("vMore").addEventListener("click", () => { visitPages = Math.min(20, visitPages + 5); loadVisitors(); });
$("vClear").addEventListener("click", async () => {
  if (!confirm("Delete every logged visit? This can't be undone.")) return;
  try { const r = await api("/admin/visits/clear", { method: "POST", auth: true, body: {} }); toast("Removed " + r.removed + " visits."); visitData = null; loadVisitors(); }
  catch (e) { toast("Couldn't clear: " + (e.message || "error")); }
});

// ---- Watched stores: paste a store link; its products sync into the shop and go to the picked vendor.
let sources = [], vendorOpts = null;
const vendorOptions = (cur) => '<option value="">No vendor</option>' + (vendorOpts || []).map((v) => '<option value="' + esc(v.id) + '"' + (v.id === cur ? " selected" : "") + ">" + esc(v.name) + (v.name.toLowerCase() !== v.username.toLowerCase() ? " (@" + esc(v.username) + ")" : "") + "</option>").join("");
const SOLD = { show: "Sold out: show as sold out", hide: "Sold out: hide them", delete: "Sold out: delete them" };
const GONE = { hide: "Hide gone items", soldout: "Gone items show sold out", delete: "Delete gone items" };
async function loadSources() {
  try {
    const [s, v] = await Promise.all([api("/admin/sources", { auth: true }), vendorOpts ? null : api("/admin/vendors", { auth: true }).catch(() => ({ items: [] }))]);
    if (v) vendorOpts = v.items || [];
    sources = s.items || [];
  } catch (e) { $("sources").innerHTML = '<p class="hint">Couldn\'t load watched stores: ' + esc(e.message || "error") + "</p>"; return; }
  $("srcVendor").innerHTML = vendorOptions($("srcVendor").value);
  renderSources();
}
function renderSources() {
  $("srcN").textContent = sources.length ? "(" + sources.length + ")" : "";
  $("sources").innerHTML = sources.map((s) => {
    const err = /^Error/.test(s.lastStatus || "");
    return '<div class="src' + (s.paused ? " paused" : "") + '" data-src="' + esc(s._id) + '"><div style="min-width:0"><b>' + esc(s.name || s.url) + (s.paused ? '<span class="ptag">Paused</span>' : "") + "</b>"
      + '<small><a href="' + esc(safeUrl(s.url) || "#") + '" target="_blank" rel="noopener">' + esc(s.url) + "</a></small>"
      + "<small>" + (s.vendor && s.vendor.username ? "Vendor: @" + esc(s.vendor.username) : "No vendor") + " · " + s.counts.live + " in the shop" + (s.counts.items > s.counts.live ? " (" + (s.counts.items - s.counts.live) + " hidden)" : "") + (s.kind ? " · " + ({ shopify: "Shopify", woo: "WooCommerce", page: "Product page" }[s.kind] || s.kind) : "") + "</small>"
      + '<small class="' + (err ? "err" : "") + '">' + (s.lastRun ? "Checked " + esc(ago(s.lastRun)) + ": " : "") + esc(s.lastStatus || "Not checked yet") + "</small></div>"
      + '<div class="src-btns"><button type="button" class="btn sm ghost" data-s="sync">Check now</button><button type="button" class="btn sm ghost" data-s="pause">' + (s.paused ? "Resume" : "Pause") + '</button><button type="button" class="btn sm warn" data-s="remove">Remove</button></div>'
      + '<div class="src-set"><select class="inp" data-s="vendor" aria-label="Vendor for this store">' + vendorOptions(s.vendorId) + '</select><select class="inp" data-s="sold" aria-label="When an item sells out">'
      + Object.entries(SOLD).map(([k, l]) => '<option value="' + k + '"' + ((s.whenSold || "show") === k ? " selected" : "") + ">" + l + "</option>").join("") + "</select>"
      + '<select class="inp" data-s="gone" aria-label="When an item is gone">'
      + Object.entries(GONE).map(([k, l]) => '<option value="' + k + '"' + ((s.whenGone || "hide") === k ? " selected" : "") + ">" + l + "</option>").join("") + "</select></div></div>";
  }).join("") || '<p class="hint">No stores yet.</p>';
}
async function refreshProducts() {
  try { const d = await api("/admin/products", { auth: true }); products = d.items || products; renderProducts(); } catch {}
}
$("srcAdd").addEventListener("click", async () => {
  const url = $("srcUrl").value.trim(), b = $("srcAdd");
  if (!/^https?:\/\//i.test(url)) { $("srcMsg").textContent = "Paste the full link, starting with https://"; return; }
  b.disabled = true; $("srcMsg").textContent = "Reading the store… this can take a few seconds.";
  try {
    const r = await api("/admin/sources", { method: "POST", auth: true, body: { url, vendorId: $("srcVendor").value, whenSold: $("srcSold").value, whenGone: $("srcGone").value } });
    $("srcMsg").textContent = "Watching it now. " + (r.result && r.result.status ? r.result.status + "." : "");
    $("srcUrl").value = "";
    await Promise.all([loadSources(), refreshProducts()]);
  } catch (e) { $("srcMsg").textContent = e.message || "Couldn't add that store."; }
  b.disabled = false;
});
$("sources").addEventListener("click", async (e) => {
  const b = e.target.closest("button[data-s]");
  if (!b) return;
  const id = b.closest("[data-src]").dataset.src, s = sources.find((x) => x._id === id);
  b.disabled = true;
  try {
    if (b.dataset.s === "sync") { const r = await api("/admin/sources/" + id + "/sync", { method: "POST", auth: true, body: {} }); toast(r.result.error || "Checked: " + r.result.status); await refreshProducts(); }
    else if (b.dataset.s === "pause") await api("/admin/sources/" + id, { method: "POST", auth: true, body: { paused: !s.paused } });
    else if (b.dataset.s === "remove") {
      if (!confirm("Stop watching " + (s.name || s.url) + "?")) { b.disabled = false; return; }
      const drop = s.counts.items ? confirm("Also delete the " + s.counts.items + " items it added?\n\nOK = delete them\nCancel = keep them as normal items") : false;
      await api("/admin/sources/" + id + "?items=" + (drop ? "remove" : "keep"), { method: "DELETE", auth: true });
      toast(drop ? "Removed the store and its items." : "Stopped watching. Its items stay in the shop.");
      await refreshProducts();
    }
  } catch (err) { toast("Couldn't do that: " + (err.message || "error")); }
  await loadSources();
});
$("sources").addEventListener("change", async (e) => {
  const sel = e.target.closest("select[data-s]");
  if (!sel) return;
  const id = sel.closest("[data-src]").dataset.src;
  const kind = sel.dataset.s;
  if (kind === "sold" && sel.value === "delete" && !confirm("Delete every item from this store that's sold out right now? Sold-out items will keep being deleted on each check. If an item comes back in stock, it's added again.")) { await loadSources(); return; }
  sel.disabled = true;
  try {
    const r = await api("/admin/sources/" + id, { method: "POST", auth: true, body: kind === "vendor" ? { vendorId: sel.value } : kind === "sold" ? { whenSold: sel.value } : { whenGone: sel.value } });
    toast(kind === "vendor" ? "Vendor changed for everything from this store." : kind === "sold" ? (r.result && r.result.error ? r.result.error : "Applied: " + (r.result ? r.result.status : "saved")) : "Saved.");
    if (kind === "vendor" || kind === "sold") await refreshProducts();
  } catch (err) { toast("Couldn't save: " + (err.message || "error")); }
  await loadSources();
});

// ---- Shop notice (bar and/or pop-up in the shop) and purge.
const NT_ICON = { info: "ℹ️", success: "✅", warn: "⚠️", danger: "⛔" };
function noticeDraft() {
  return { on: $("ntOn").checked, style: $("ntStyle").value, display: $("ntDisplay").value, title: $("ntTitle").value.trim(), message: $("ntMsg").value.trim(), link: $("ntLink").value.trim(), linkText: $("ntLinkText").value.trim() };
}
function drawNoticePreview() {
  const n = noticeDraft();
  $("ntPreview").innerHTML = n.title || n.message
    ? '<div class="notice-bar ' + esc(n.style) + '"><span aria-hidden="true">' + NT_ICON[n.style] + "</span><div>" + (n.title ? "<b>" + esc(n.title) + "</b>" : "") + (n.message ? "<p>" + esc(n.message) + "</p>" : "") + (safeUrl(n.link) ? '<a href="' + esc(safeUrl(n.link)) + '" target="_blank" rel="noopener">' + esc(n.linkText || "Learn more") + " →</a>" : "") + "</div></div>"
      + (n.on ? "" : '<p class="hint" style="margin-top:6px">Off: nobody sees it until you turn it on and save.</p>')
    : '<p class="hint">Write a title or message to see it here.</p>';
}
function renderNotice() {
  const n = ((mod.shop || {}).notice) || {};
  $("ntOn").checked = !!n.on; $("ntStyle").value = n.style || "info"; $("ntDisplay").value = n.display || "banner";
  $("ntTitle").value = n.title || ""; $("ntMsg").value = n.message || ""; $("ntLink").value = n.link || ""; $("ntLinkText").value = n.linkText || "";
  drawNoticePreview();
}
for (const id of ["ntOn", "ntStyle", "ntDisplay", "ntTitle", "ntMsg", "ntLink", "ntLinkText"]) $(id).addEventListener("input", drawNoticePreview);
$("ntSave").addEventListener("click", async () => {
  const n = noticeDraft();
  if (n.link && !/^https:\/\//i.test(n.link)) { toast("The button link has to start with https://"); return; }
  if (n.on && !n.title && !n.message) { toast("Add a title or message first."); return; }
  const prev = (mod.shop || {}).notice || {};
  const changed = ["style", "display", "title", "message", "link", "linkText"].some((k) => (prev[k] || "") !== (n[k] || ""));
  // A new id makes the pop-up show again for people who already closed the old one.
  n.id = changed || !prev.id ? Date.now().toString(36) : prev.id;
  $("ntSave").disabled = true;
  try {
    const cur = Object.assign({}, mod.shop || {}, { notice: n });
    mod.rows.shop = await saveModeration("shop", cur, mod.rows.shop);
    mod.shop = cur;
    toast(n.on ? "Notice saved. It's showing in the shop." : "Notice saved (turned off).");
  } catch (err) { toast("Couldn't save: " + (err && err.message ? err.message : "error")); }
  $("ntSave").disabled = false;
});
const PURGE_LABEL = { all: "everything", watched: "items from watched stores", manual: "items you added yourself", soldout: "sold-out items", hidden: "hidden items" };
function purgePick(which) {
  return products.filter((x) => which === "all" || (which === "watched" && x.source) || (which === "manual" && !x.source) || (which === "soldout" && x.soldOut) || (which === "hidden" && x.hidden));
}
function updatePurge() {
  const which = $("pgWhich").value, n = which ? purgePick(which).length : 0;
  $("pgCount").textContent = which ? n + (n === 1 ? " item" : " items") + " will be deleted." : "";
  $("pgStopWrap").hidden = !(which === "all" || which === "watched");
  $("pgGo").disabled = !which || !n || $("pgConfirm").value.trim().toUpperCase() !== "PURGE";
}
for (const id of ["pgWhich", "pgConfirm"]) $(id).addEventListener("input", updatePurge);
$("pgGo").addEventListener("click", async () => {
  const which = $("pgWhich").value, n = purgePick(which).length;
  if (!confirm("Delete " + n + " " + PURGE_LABEL[which] + " from the shop? This can't be undone.")) return;
  $("pgGo").disabled = true;
  try {
    const r = await api("/admin/products/purge", { method: "POST", auth: true, body: { which, confirm: "PURGE", stopWatching: !$("pgStopWrap").hidden && $("pgStop").checked } });
    toast("Deleted " + r.removed + (r.removed === 1 ? " item" : " items") + (r.stores ? " and stopped watching " + r.stores + (r.stores === 1 ? " store" : " stores") : "") + ".");
    $("pgConfirm").value = ""; $("pgWhich").value = ""; $("pgStop").checked = false;
    await refreshProducts();
    if (r.stores) await loadSources();
  } catch (err) { toast("Couldn't purge: " + (err && err.message ? err.message : "error")); }
  updatePurge();
});

// ---- Notifications: on/off for the whole shop, which topics, sending status and who's signed up.
let notifyInfo = null;
function notifyCfgUI() {
  const n = ((mod.shop || {}).notify) || {};
  $("nfEnabled").checked = n.enabled !== false;
  document.querySelectorAll("[data-nftopic]").forEach((i) => { i.checked = !(n.topics && n.topics[i.dataset.nftopic] === false); i.disabled = !$("nfEnabled").checked; });
}
$("nfEnabled").addEventListener("change", () => document.querySelectorAll("[data-nftopic]").forEach((i) => (i.disabled = !$("nfEnabled").checked)));
async function loadNotify() {
  notifyCfgUI();
  try { notifyInfo = await api("/admin/notify", { auth: true }); }
  catch (e) { $("nfStatus").innerHTML = '<p class="hint">Couldn\'t load: ' + esc(e.message || "error") + "</p>"; return; }
  const d = notifyInfo, on = d.subscribers.filter((x) => x.on);
  $("nfN").textContent = on.length ? "(" + on.length + " signed up)" : "";
  $("nfStatus").innerHTML = '<div class="nf-st">'
    + "<span>" + (d.email ? "✅ Email is ready to send." : "⏸️ Email isn't set up yet. Add the <b>RESEND_API_KEY</b> and <b>RESEND_FROM</b> secrets to the server in Cloudflare.") + "</span>"
    + "<span>" + (d.sms ? "✅ Texts are ready to send." : "⏸️ Texts aren't set up yet. Add the <b>TWILIO_SID</b>, <b>TWILIO_TOKEN</b> and <b>TWILIO_FROM</b> secrets to the server in Cloudflare.") + "</span>"
    + "<span>📬 " + d.queued + (d.queued === 1 ? " update waiting" : " updates waiting") + " to go out.</span></div>";
  $("nfSubs").innerHTML = d.subscribers.length ? '<div class="group">' + d.subscribers.map((x) => '<div class="nf-sub"><b>' + (x.user ? "@" + esc(x.user) : "Member") + (x.on ? "" : ' <span class="ptag">Off</span>') + "</b><small>" + (x.lastSent ? "Last sent " + esc(ago(x.lastSent)) : "Nothing sent yet") + "</small>"
    + "<small>" + esc([x.email && "✉️ " + x.email, x.phone && "📱 " + x.phone].filter(Boolean).join("  ") || "No email or phone on") + "</small><small>" + esc(["new", "restock", "notice"].filter((k) => x.topics[k] !== false).map((k) => ({ new: "new", restock: "restocks", notice: "notices" }[k])).join(", ")) + "</small></div>").join("") + "</div>" : '<p class="hint">Nobody has signed up yet.</p>';
}
$("nfSaveCfg").addEventListener("click", async () => {
  const topics = {};
  document.querySelectorAll("[data-nftopic]").forEach((i) => (topics[i.dataset.nftopic] = i.checked));
  const cur = Object.assign({}, mod.shop || {}, { notify: { enabled: $("nfEnabled").checked, topics } });
  $("nfSaveCfg").disabled = true;
  try { mod.rows.shop = await saveModeration("shop", cur, mod.rows.shop); mod.shop = cur; toast(cur.notify.enabled ? "Saved. Members can turn on notifications." : "Saved. Notifications are off for everyone."); }
  catch (e) { toast("Couldn't save: " + (e.message || "error")); }
  $("nfSaveCfg").disabled = false;
});
$("nfSendNow").addEventListener("click", async () => {
  $("nfSendNow").disabled = true;
  try { const r = await api("/admin/notify/send", { method: "POST", auth: true, body: {} }); toast(r.idle ? "Nothing waiting to send." : r.dropped ? "Nothing sent (notifications are off or not set up)." : "Sent " + r.sent + (r.sent === 1 ? " message" : " messages") + "."); }
  catch (e) { toast("Couldn't send: " + (e.message || "error")); }
  $("nfSendNow").disabled = false;
  loadNotify();
});
