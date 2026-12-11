import { mountSession } from "/js/session.js?v=13";
import { subscribeMember, getMemberState } from "/js/wix/member-store.js";
import { esc, safeUrl, profileByOwner, pageUrl } from "/js/lh.js?v=41";
import { loadProducts, money, accessStatus, applyForAccess, checkout, saveProduct, deleteProduct, uploadProductImage } from "/js/shopdata.js?v=10";
import { ADMIN_ID } from "/js/mod.js?v=33";
import { api } from "/js/server.js?v=2";

mountSession(document.getElementById("session"));
const grid = document.getElementById("grid"), chips = document.getElementById("chips");
let items = [], cat = "All", isAdmin = false, editMode = false, vendorList = null;
// Verified vendors get a "My items" view where they add and change their own items.
let isVendor = false, mine = [];
const vendorMode = () => isVendor && !isAdmin && editMode;
// Options (colors, sizes…). Members get them ready-made from the server; the admin builds them from the saved list.
function optionsOf(p) {
  if (Array.isArray(p.options)) return p.options;
  return (Array.isArray(p.variants) ? p.variants : []).filter((v) => v && v.name).map((v) => ({
    id: v.id, name: v.name, price: v.price === null || v.price === "" || v.price === undefined ? +p.price || 0 : +v.price,
    soldOut: !!(p.soldOut || v.soldOut), media: v.media === "" || v.media === null || v.media === undefined ? null : +v.media,
    buyable: !p.soldOut && !v.soldOut && !!(v.buyUrl || v.shopifyVariantId || p.buyUrl || p.shopifyVariantId)
  }));
}
const allSoldOut = (p) => { const o = optionsOf(p); return !!p.soldOut || (o.length > 0 && o.every((x) => x.soldOut)); };
const forSale = (p) => { const o = optionsOf(p); if (o.length) return o.some((x) => x.buyable); return p.buyable !== undefined ? p.buyable : !p.soldOut && !!(p.buyUrl || p.shopifyVariantId); };
function priceLabel(p) {
  const prices = optionsOf(p).map((o) => +o.price || 0);
  if (!prices.length) return money(p.price);
  const lo = Math.min(...prices), hi = Math.max(...prices);
  return lo === hi ? money(lo) : "From " + money(lo);
}

const galleryOf = (p) => (Array.isArray(p.gallery) ? p.gallery : p.image ? [{ url: p.image, type: p.media || "image" }] : []).filter((g) => g && safeUrl(g.url));
function mediaHtml(g, alt, opts) {
  opts = opts || {};
  if (!g) return "";
  const u = esc(safeUrl(g.url));
  if (g.type === "video") return '<video src="' + u + '" muted playsinline loop preload="metadata"' + (opts.controls ? " controls" : " autoplay") + (opts.autoplay ? " autoplay" : "") + "></video>";
  return '<img src="' + u + '" alt="' + esc(alt || "") + '" loading="lazy">';
}
function img(p) {
  const g = galleryOf(p);
  if (!g.length) return '<span class="ph">' + esc((p.name || "?").charAt(0).toUpperCase()) + "</span>";
  return mediaHtml(g[0], p.name) + (g.length > 1 ? '<span class="count" aria-label="' + g.length + ' photos and videos">' + g.length + "</span>" : "");
}
function badge(p) {
  if (editMode && p.hidden) return '<span class="badge out">Hidden</span>';
  if (allSoldOut(p)) return '<span class="badge out">Sold out</span>';
  if (!forSale(p)) return '<span class="badge">Coming soon</span>';
  return "";
}
// An item's categories (tags). Older items have one plain category.
function catsOf(p) {
  const list = Array.isArray(p.categories) ? p.categories : String(p.category || "").split(",");
  const out = [];
  for (const c of list) { const t = String(c || "").trim(); if (t && !out.some((o) => o.toLowerCase() === t.toLowerCase())) out.push(t); }
  return out;
}
// Who sells an item: { username, name, avatar } from their account, or null.
const vendorOf = (p) => (p && p.vendor && typeof p.vendor === "object" && p.vendor.username ? p.vendor : null);
function vAvatar(v, cls) {
  const u = v && v.avatar && safeUrl(v.avatar);
  return u ? '<img class="' + cls + '" src="' + esc(u) + '" alt="" loading="lazy">' : '<span class="' + cls + '" aria-hidden="true">' + esc(((v && (v.name || v.username)) || "?").charAt(0).toUpperCase()) + "</span>";
}
function card(p, tag) {
  tag = tag || "button";
  return "<" + tag + (tag === "button" ? ' type="button"' : "") + ' class="prod' + (p.hidden && editMode ? " is-hidden" : "") + '" data-id="' + esc(p._id || "") + '"><div class="img">' + img(p) + badge(p) + '</div><div class="body">'
    + (catsOf(p).length ? '<span class="cat">' + catsOf(p).slice(0, 2).map(esc).join(" · ") + (catsOf(p).length > 2 ? " +" + (catsOf(p).length - 2) : "") + "</span>" : "") + '<span class="nm">' + esc(p.name || "New item") + "</span>" + (vendorOf(p) ? '<span class="by">by ' + esc(vendorOf(p).name) + "</span>" : "") + '<span class="pr">' + priceLabel(p) + "</span></div></" + tag + ">";
}

// ---- Filters: category, sort, search, in stock only (remembered on this device)
const prefs = (() => { try { return JSON.parse(localStorage.getItem("sc_shopf") || "{}"); } catch { return {}; } })();
let sortBy = prefs.sort || "featured", query = "", inStock = !!prefs.inStock;
// Vendor filter by @username; /shop/?vendor=name opens the shop on one seller.
let vend = (new URLSearchParams(location.search).get("vendor") || "").toLowerCase().replace(/^@/, "") || "All";
const savePrefs = () => { try { localStorage.setItem("sc_shopf", JSON.stringify({ sort: sortBy, inStock })); } catch {} };
const SORTS = { featured: "Featured", low: "Price: low to high", high: "Price: high to low", az: "Name: A to Z", vendor: "Vendor: A to Z" };
function vendors() {
  const m = new Map();
  for (const p of visible()) {
    const v = vendorOf(p);
    if (!v) continue;
    const k = v.username.toLowerCase();
    if (!m.has(k)) m.set(k, Object.assign({ n: 0 }, v));
    m.get(k).n++;
  }
  return [...m.values()].sort((a, b) => b.n - a.n || a.name.localeCompare(b.name));
}
const visible = () => (vendorMode() ? mine : items).filter((p) => editMode || !p.hidden);
function categories() {
  const counts = new Map();
  for (const p of visible()) for (const c of catsOf(p)) counts.set(c, (counts.get(c) || 0) + 1);
  return counts;
}
function filtered() {
  const q = query.trim().toLowerCase();
  let list = visible().filter((p) => (cat === "All" || catsOf(p).includes(cat))
    && (vend === "All" || (vendorOf(p) && vendorOf(p).username.toLowerCase() === vend))
    && (!inStock || !p.soldOut)
    && (!q || [p.name, catsOf(p).join(" "), p.description, vendorOf(p) && vendorOf(p).name, vendorOf(p) && "@" + vendorOf(p).username].some((t) => String(t || "").toLowerCase().includes(q))));
  const price = (p) => +p.price || 0;
  if (sortBy === "low") list = list.slice().sort((a, b) => price(a) - price(b));
  else if (sortBy === "high") list = list.slice().sort((a, b) => price(b) - price(a));
  else if (sortBy === "az") list = list.slice().sort((a, b) => String(a.name || "").localeCompare(String(b.name || "")));
  else if (sortBy === "vendor") {
    const vn = (p) => (vendorOf(p) ? vendorOf(p).name.toLowerCase() : "\uffff"); // items with no vendor go last
    list = list.slice().sort((a, b) => vn(a).localeCompare(vn(b)) || String(a.name || "").localeCompare(String(b.name || "")));
  }
  return list;
}
function renderFilters() {
  const counts = categories();
  if (cat !== "All" && !counts.has(cat)) cat = "All";
  const f = document.getElementById("filters");
  f.hidden = !visible().length;
  chips.hidden = false;
  chips.innerHTML = '<button type="button" class="chip" data-c="All" aria-pressed="' + (cat === "All") + '">All <span>' + visible().length + "</span></button>"
    + [...counts].map(([c, n]) => '<button type="button" class="chip" data-c="' + esc(c) + '" aria-pressed="' + (c === cat) + '">' + esc(c) + " <span>" + n + "</span></button>").join("")
    + '<span class="chip-sep" aria-hidden="true"></span><button type="button" class="chip stock-chip" data-stock="1" aria-pressed="' + inStock + '">In stock</button>'
    + (isAdmin && editMode ? '<button type="button" class="chip manage" data-manage="1">Manage categories</button>' : "");
  // Vendors row: each seller with their photo and item count; tap to see only their items.
  const vs = vendors();
  if (vend !== "All" && !vs.some((v) => v.username.toLowerCase() === vend)) vend = "All";
  const vr = document.getElementById("vendors");
  vr.hidden = !vs.length;
  vr.innerHTML = vs.length ? '<p class="vlabel">Vendors</p><div class="vrow-list">'
    + '<button type="button" class="vend" data-v="All" aria-pressed="' + (vend === "All") + '"><span class="vav all" aria-hidden="true">★</span><span class="vn">All sellers</span></button>'
    + vs.map((v) => '<button type="button" class="vend" data-v="' + esc(v.username.toLowerCase()) + '" aria-pressed="' + (vend === v.username.toLowerCase()) + '">' + vAvatar(v, "vav") + '<span class="vn">' + esc(v.name) + '</span><span class="vc">' + v.n + "</span></button>").join("")
    + "</div>" : "";
  const sel = document.getElementById("sortSel");
  if (!sel.options.length) sel.innerHTML = Object.entries(SORTS).map(([k, v]) => '<option value="' + k + '">' + v + "</option>").join("");
  sel.value = sortBy;
}

function render() {
  renderFilters();
  const list = filtered();
  const add = editMode ? '<button type="button" class="prod add" data-add="1" aria-label="Add item"><span class="plus" aria-hidden="true">+</span><span class="addtx">Add item</span></button>' : "";
  const filtering = cat !== "All" || vend !== "All" || inStock || query.trim();
  grid.innerHTML = list.length || add
    ? '<div class="grid">' + list.map((p) => card(p)).join("") + add + "</div>"
    : filtering ? '<div class="empty"><h2>No matches</h2><p>Try another category, vendor or search.</p><button type="button" class="btn sm ghost" data-clear="1">Clear filters</button></div>'
    : '<div class="empty"><h2>Opening soon</h2><p>Nothing here yet. Check back later.</p></div>';
  if (vendorMode() && !list.length && !filtering) grid.innerHTML = '<div class="grid">' + add + "</div>";
  renderBar();
}
function renderBar() {
  const bar = document.getElementById("adminBar");
  if (!isAdmin && !isVendor) { bar.hidden = true; return; }
  bar.hidden = false;
  if (!isAdmin) {
    bar.innerHTML = '<div class="seg"><button type="button" data-mode="view" aria-selected="' + !editMode + '">Shop</button><button type="button" data-mode="edit" aria-selected="' + editMode + '">My items' + (mine.length ? " (" + mine.length + ")" : "") + "</button></div>";
    document.getElementById("shopSub").textContent = editMode ? "You're a verified vendor. Add items or tap one to change it." : "Members only.";
    return;
  }
  bar.innerHTML = '<div class="seg"><button type="button" data-mode="edit" aria-selected="' + editMode + '">Edit</button><button type="button" data-mode="view" aria-selected="' + !editMode + '">Customer view</button></div>';
  document.getElementById("shopSub").textContent = editMode ? "Tap an item to change it." : "What approved members see.";
}

function galleryHtml(p) {
  const g = galleryOf(p);
  if (!g.length) return img(p);
  return '<div class="slides">' + g.map((x, i) => '<div class="slide">' + mediaHtml(x, p.name, { controls: x.type === "video", autoplay: i === 0 }) + "</div>").join("") + "</div>"
    + (g.length > 1 ? '<div class="dots">' + g.map((_, i) => '<i' + (i ? "" : ' class="on"') + "></i>").join("") + "</div>" : "");
}
function wireGallery(root) {
  const sl = root.querySelector(".slides");
  if (!sl) return;
  const dots = [...root.querySelectorAll(".dots i")], vids = [...sl.querySelectorAll("video")];
  sl.addEventListener("scroll", () => {
    const i = Math.round(sl.scrollLeft / sl.clientWidth);
    dots.forEach((d, k) => d.classList.toggle("on", k === i));
    [...sl.children].forEach((c, k) => { const v = c.querySelector("video"); if (v) { if (k === i) v.play().catch(() => {}); else v.pause(); } });
  }, { passive: true });
  dots.forEach((d, k) => d.addEventListener("click", () => sl.scrollTo({ left: k * sl.clientWidth, behavior: "smooth" })));
  void vids;
}
function openProduct(p) {
  const opts = optionsOf(p);
  let pick = opts.find((o) => !o.soldOut) || opts[0] || null;
  const m = document.createElement("div");
  m.className = "modal";
  m.innerHTML = '<div class="sheet" role="dialog" aria-label="' + esc(p.name) + '"><button class="x" type="button" aria-label="Close">✕</button><div class="big">' + galleryHtml(p) + '</div><div class="info">'
    + (catsOf(p).length ? '<div class="tags">' + catsOf(p).map((c) => '<button type="button" class="tag" data-tag="' + esc(c) + '">' + esc(c) + "</button>").join("") + "</div>" : "") + "<h2>" + esc(p.name) + '</h2><div class="pr" data-price></div>'
    + (opts.length ? '<div class="opts-pick" role="radiogroup" aria-label="Options">' + opts.map((o) => '<button type="button" class="opt-chip" role="radio" data-opt="' + esc(o.id) + '"' + (o.soldOut ? ' data-out="1"' : "") + ">" + esc(o.name) + "</button>").join("") + "</div>" : "")
    + (p.description ? '<p class="desc">' + esc(p.description) + "</p>" : "")
    + '<div data-buyarea></div>'
    + (vendorOf(p) ? '<div class="seller">' + vAvatar(vendorOf(p), "vav") + '<div class="sw"><span class="hint">Sold by</span><b>' + esc(vendorOf(p).name) + '</b><span class="hint">@' + esc(vendorOf(p).username) + "</span></div>"
      + '<div class="sbtns"><button type="button" class="btn sm ghost" data-vend="' + esc(vendorOf(p).username.toLowerCase()) + '">More from them</button><a class="btn sm ghost" href="' + esc(pageUrl(vendorOf(p).username)) + '" target="_blank" rel="noopener">View page</a></div></div>' : "")
    + "</div></div>";
  document.body.appendChild(m);
  wireGallery(m);
  const show = () => {
    m.querySelector("[data-price]").textContent = pick ? money(pick.price) : money(p.price);
    m.querySelectorAll("[data-opt]").forEach((c) => c.setAttribute("aria-checked", !!pick && c.dataset.opt === pick.id));
    const out = pick ? pick.soldOut : allSoldOut(p), ok = pick ? pick.buyable : forSale(p);
    m.querySelector("[data-buyarea]").innerHTML = out ? '<button class="btn" disabled>' + (pick ? esc(pick.name) + " is sold out" : "Sold out") + "</button>"
      : ok ? '<button class="btn" type="button" data-buy="' + esc(p._id) + '">Buy now</button><p class="note" data-buymsg></p>'
      : '<button class="btn" disabled>Coming soon</button><p class="note">This ' + (pick ? "option" : "item") + " isn't for sale yet.</p>";
    // Jump the gallery to this option's photo, if it has one.
    const sl = m.querySelector(".slides");
    if (pick && pick.media !== null && pick.media !== undefined && sl && sl.children[pick.media]) sl.scrollTo({ left: pick.media * sl.clientWidth, behavior: "smooth" });
  };
  show();
  const close = () => { m.remove(); document.removeEventListener("keydown", esc_); };
  const esc_ = (e) => { if (e.key === "Escape") close(); };
  document.addEventListener("keydown", esc_);
  m.addEventListener("click", async (e) => {
    if (e.target === m || e.target.closest(".x")) return close();
    const tg = e.target.closest("[data-tag]");
    if (tg) { cat = tg.dataset.tag; close(); render(); return document.getElementById("filters").scrollIntoView({ behavior: "smooth" }); }
    const vb = e.target.closest("[data-vend]");
    if (vb) { vend = vb.dataset.vend; cat = "All"; close(); render(); return document.getElementById("filters").scrollIntoView({ behavior: "smooth" }); }
    const oc = e.target.closest("[data-opt]");
    if (oc) { pick = opts.find((o) => o.id === oc.dataset.opt); return show(); }
    const b = e.target.closest("[data-buy]");
    if (!b) return;
    const note = m.querySelector("[data-buymsg]");
    b.disabled = true; b.textContent = "Opening checkout…";
    try { location.href = await checkout(b.dataset.buy, pick ? pick.id : undefined); }
    catch (err) { b.disabled = false; b.textContent = "Buy now"; note.textContent = (err && err.message) || "Couldn't start checkout. Try again."; }
  });
}

grid.addEventListener("click", (e) => {
  const b = e.target.closest(".prod");
  if (!b) return;
  if (b.dataset.add) return openEditor(null);
  const p = (vendorMode() ? mine : items).find((x) => x._id === b.dataset.id);
  if (editMode) openEditor(p); else openProduct(p);
});
document.getElementById("adminBar").addEventListener("click", (e) => {
  const b = e.target.closest("[data-mode]");
  if (b) { editMode = b.dataset.mode === "edit"; render(); }
});

// ---- Admin: rename or remove a category on every item that uses it
function manageCategories() {
  const m = document.createElement("div");
  m.className = "modal";
  const draw = () => {
    const counts = new Map();
    for (const p of items) for (const c of catsOf(p)) counts.set(c, (counts.get(c) || 0) + 1);
    m.innerHTML = '<div class="sheet small" role="dialog" aria-label="Manage categories"><button class="x" type="button" aria-label="Close">✕</button><div class="info">'
      + "<h2>Categories</h2><p class=\"note\" style=\"text-align:left\">Categories come from your items. An item can be in more than one. To add one, open an item and add it under Categories.</p>"
      + (counts.size ? '<div class="catlist">' + [...counts].map(([c, n]) => '<div class="catrow" data-c="' + esc(c) + '"><input class="inp" value="' + esc(c) + '" maxlength="30" aria-label="Category name"><span class="n">' + n + (n === 1 ? " item" : " items") + '</span><button type="button" class="btn sm ghost" data-cat="rename">Rename</button><button type="button" class="btn sm warn" data-cat="remove">Remove</button></div>').join("") + "</div>"
        : '<p class="note">No categories yet.</p>')
      + '<p class="ed-status" aria-live="polite"></p></div></div>';
  };
  draw();
  document.body.appendChild(m);
  const close = () => { m.remove(); render(); };
  m.addEventListener("click", async (e) => {
    if (e.target === m || e.target.closest(".x")) return close();
    const b = e.target.closest("[data-cat]");
    if (!b) return;
    const row = b.closest(".catrow"), from = row.dataset.c;
    const to = b.dataset.cat === "remove" ? "" : row.querySelector("input").value.trim().slice(0, 30);
    if (b.dataset.cat === "rename" && (!to || to === from)) return;
    if (b.dataset.cat === "remove" && !confirm("Remove the \"" + from + "\" category? Its items stay in the shop, just without this category.")) return;
    const st = m.querySelector(".ed-status");
    const hit = items.filter((p) => catsOf(p).includes(from));
    m.querySelectorAll("button").forEach((x) => (x.disabled = true));
    let done = 0;
    try {
      for (const p of hit) {
        st.textContent = "Updating " + (++done) + " of " + hit.length + "…";
        // Swap or drop just this one tag; an item that already has the new name keeps it once.
        const next = catsOf(p).map((c) => (c === from ? to : c)).filter(Boolean);
        const body = Object.assign({}, p, { categories: next, category: next.join(", ") });
        delete body.gallery; delete body.image;
        const saved = await saveProduct(body);
        items[items.findIndex((x) => x._id === p._id)] = saved;
      }
      if (cat === from) cat = to || "All";
      draw();
      m.querySelector(".ed-status").textContent = b.dataset.cat === "remove" ? "Removed." : "Renamed.";
    } catch (x) {
      st.textContent = "Stopped: " + ((x && x.message) || "error");
      m.querySelectorAll("button").forEach((y) => (y.disabled = false));
    }
  });
}

// ---- Admin: edit right on the shop page
function openEditor(orig) {
  const isNew = !orig;
  const asVendor = vendorMode();
  const d = Object.assign({ name: "", price: "", category: "", description: "", buyUrl: "", shopifyVariantId: "", soldOut: false, hidden: false }, orig || {});
  // Gallery being edited: each entry knows its stored reference and a viewable link.
  const refs = Array.isArray(d.mediaRefs) ? d.mediaRefs : [];
  d.gallery = galleryOf(d).map((g, i) => ({ url: g.url, type: g.type, ref: refs[i] || g.url }));
  if (isNew) d.sort = items.length ? Math.max(...items.map((x) => +x.sort || 0)) + 1 : 0;
  d.categories = catsOf(d); d.category = d.categories.join(", ");
  d.vendorId = d.vendorId || "";
  const start = JSON.stringify(d);
  const allCats = () => { const s = []; for (const x of items) for (const c of catsOf(x)) if (!s.some((o) => o.toLowerCase() === c.toLowerCase())) s.push(c); return s; };
  const m = document.createElement("div");
  m.className = "modal";
  m.innerHTML = '<div class="sheet editor" role="dialog" aria-label="' + (isNew ? "Add item" : "Edit item") + '"><button class="x" type="button" aria-label="Close">✕</button>'
    + '<div class="ed-left"><p class="ed-label">Preview</p><div class="ed-card"></div>'
    + '<p class="ed-label">Photos &amp; videos <span class="ed-n"></span></p><div class="ed-strip"></div><input id="eImg" type="file" accept="image/*,video/mp4,video/webm,video/quicktime" multiple hidden>'
    + '<p class="hint">First one shows on the shop. Up to 10. Videos up to 24 MB.</p><p class="ed-status" aria-live="polite"></p>'
    + (isNew || asVendor ? "" : '<div class="ed-move"><span class="ed-label">Spot in the shop</span><button type="button" class="btn sm ghost" data-ed="left" aria-label="Move earlier">←</button><button type="button" class="btn sm ghost" data-ed="right" aria-label="Move later">→</button></div>')
    + '</div><form class="ed-form" novalidate><h2>' + (isNew ? "New item" : "Edit item") + "</h2>"
    + '<details class="ed-sec" data-sec="details" open><summary>Details<span class="v"></span></summary><div class="ed-in">'
    + '<div class="field"><label for="eName">Name</label><input class="inp" id="eName" maxlength="80" required placeholder="e.g. Spaz Hoodie"></div>'
    + '<div class="row2 one"><div class="field"><label for="ePrice">Price ($)</label><input class="inp" id="ePrice" type="number" min="0" step="0.01" inputmode="decimal" placeholder="0 = Free"></div>'
    + "</div>"
    + '<div class="field ed-cats"><label for="eCat">Categories</label><div class="ed-tags"></div>'
    + '<div class="ed-catadd"><input class="inp" id="eCat" maxlength="30" placeholder="Type a category, e.g. Hoodies" enterkeyhint="done" autocomplete="off"><button type="button" class="btn sm ghost" data-ct="add">Add</button></div>'
    + '<div class="ed-sugg"></div></div>'
    + (asVendor ? "" : '<div class="field"><label for="eVend">Vendor</label><select class="inp" id="eVend"><option value="">No vendor</option></select><p class="hint">Only verified vendors are listed. Their account name and photo show on the item.</p></div>')
    + '<div class="field"><label for="eDesc">Description</label><textarea class="inp" id="eDesc" maxlength="1000" placeholder="Sizes, materials, what\'s included…"></textarea></div>'
    + "</div></details>"
    + '<details class="ed-sec" data-sec="opts"' + ((d.variants || []).length ? " open" : "") + '><summary>Options <span class="hint">colors, sizes…</span><span class="v"></span></summary><div class="ed-in">'
    + '<div class="ed-opts"><div class="ed-opts-head"><span></span><button type="button" class="btn sm ghost" data-v="add">+ Add option</button></div><div class="ed-vlist"></div>'
    + '<p class="hint">Leave an option\'s price empty to use the item price. Each option can have its own photo and checkout.</p></div></div></details>'
    + '<details class="ed-sec" data-sec="buy"' + (isNew ? " open" : "") + '><summary>Checkout<span class="v"></span></summary><div class="ed-in">'
    + '<div class="field"><label for="eBuy">Checkout link (private)</label><input class="inp" id="eBuy" placeholder="https://buy.stripe.com/…" autocapitalize="none"><p class="hint">Only sent to approved members when they tap Buy now.</p></div>'
    + (asVendor ? '<input type="hidden" id="eShop">' : '<div class="field"><label for="eShop">Shopify variant ID</label><input class="inp" id="eShop" inputmode="numeric" placeholder="Used once Shopify is connected"></div>') + "</div></details>"
    + '<details class="ed-sec" data-sec="vis"><summary>Visibility<span class="v"></span></summary><div class="ed-in">'
    + '<div class="toggles"><label>Sold out<input type="checkbox" id="eSold"></label><label>Hide from shop<input type="checkbox" id="eHide"></label></div></div></details>'
    + '<p class="ed-err" aria-live="polite"></p>'
    + '<div class="ed-actions"><button type="submit" class="btn">' + (isNew ? "Add to shop" : "Save changes") + '</button><button type="button" class="btn ghost" data-ed="cancel">Cancel</button>'
    + (isNew ? "" : '<button type="button" class="btn warn" data-ed="delete">Delete</button>') + "</div></form></div>";
  document.body.appendChild(m);
  const $e = (id) => m.querySelector("#" + id);
  const f = { name: "eName", price: "ePrice", description: "eDesc", buyUrl: "eBuy", shopifyVariantId: "eShop" };
  for (const [k, id] of Object.entries(f)) $e(id).value = d[k] ?? "";
  $e("eSold").checked = !!d.soldOut; $e("eHide").checked = !!d.hidden;
  // Vendor picker: every account, loaded once. The item keeps the account, not the name.
  const fillVendors = (list) => {
    const sel = $e("eVend");
    const cur = list.some((a) => a.id === d.vendorId) || !d.vendorId ? "" : '<option value="' + esc(d.vendorId) + '">' + esc(vendorOf(d) ? vendorOf(d).name + " (@" + vendorOf(d).username + ")" : "Current vendor") + "</option>";
    sel.innerHTML = '<option value="">No vendor</option>' + cur + list.map((a) => '<option value="' + esc(a.id) + '">' + esc(a.name) + (a.name.toLowerCase() !== a.username.toLowerCase() ? " (@" + esc(a.username) + ")" : "") + "</option>").join("");
    sel.value = d.vendorId;
  };
  if (!asVendor) fillVendors(vendorList || []);
  if (!asVendor && !vendorList) api("/admin/vendors", { auth: true }).then((r) => { vendorList = r.items || []; if (m.isConnected) fillVendors(vendorList); }).catch(() => {});
  if (!asVendor) $e("eVend").addEventListener("change", () => {
    d.vendorId = $e("eVend").value;
    const a = (vendorList || []).find((x) => x.id === d.vendorId);
    d.vendor = a ? { username: a.username, name: a.name, avatar: a.avatar } : null;
    preview();
  });
  d.variants = (Array.isArray(d.variants) ? d.variants : []).map((v) => Object.assign({}, v));
  const vid = () => Math.random().toString(36).slice(2, 10);
  const drawVariants = () => {
    const box = m.querySelector(".ed-vlist");
    box.innerHTML = d.variants.map((v, i) => '<div class="vrow" data-i="' + i + '">'
      + '<input class="inp" data-vf="name" maxlength="40" placeholder="e.g. Black / L" value="' + esc(v.name || "") + '" aria-label="Option name">'
      + '<input class="inp" data-vf="price" type="number" min="0" step="0.01" inputmode="decimal" placeholder="' + esc(String(d.price || "Price")) + '" value="' + esc(v.price ?? "") + '" aria-label="Option price">'
      + '<select class="inp" data-vf="media" aria-label="Option photo"><option value="">No photo</option>' + d.gallery.map((g, k) => '<option value="' + k + '"' + (v.media === k ? " selected" : "") + ">" + (g.type === "video" ? "Video " : "Photo ") + (k + 1) + "</option>").join("") + "</select>"
      + '<label class="vsold"><input type="checkbox" data-vf="soldOut"' + (v.soldOut ? " checked" : "") + "> Sold out</label>"
      + '<div class="vbtns">' + (i ? '<button type="button" data-v="up" aria-label="Move up">↑</button>' : "") + (i < d.variants.length - 1 ? '<button type="button" data-v="down" aria-label="Move down">↓</button>' : "") + '<button type="button" data-v="del" aria-label="Remove option">✕</button></div>'
      + '<details class="vmore"' + (v.buyUrl || v.shopifyVariantId ? " open" : "") + '><summary>Checkout for this option</summary>'
      + (asVendor ? "" : '<input class="inp" data-vf="shopifyVariantId" inputmode="numeric" placeholder="Shopify variant ID" value="' + esc(v.shopifyVariantId || "") + '">')
      + '<input class="inp" data-vf="buyUrl" placeholder="Checkout link (https://…)" autocapitalize="none" value="' + esc(v.buyUrl || "") + '"></details></div>').join("");
  };
  drawVariants();
  m.querySelector(".ed-vlist").addEventListener("input", (e) => {
    const row = e.target.closest(".vrow"), f = e.target.dataset.vf;
    if (!row || !f) return;
    const v = d.variants[+row.dataset.i];
    v[f] = f === "soldOut" ? e.target.checked : f === "media" ? (e.target.value === "" ? null : +e.target.value) : e.target.value;
    preview();
  });
  m.querySelector(".ed-opts").addEventListener("click", (e) => {
    const b = e.target.closest("[data-v]");
    if (!b) return;
    e.preventDefault();
    if (b.dataset.v === "add") { d.variants.push({ id: vid(), name: "", price: "", soldOut: false, media: null }); drawVariants(); m.querySelector(".vrow:last-child [data-vf=name]").focus(); return preview(); }
    const i = +b.closest(".vrow").dataset.i;
    if (b.dataset.v === "del") d.variants.splice(i, 1);
    else { const j = b.dataset.v === "up" ? i - 1 : i + 1; [d.variants[i], d.variants[j]] = [d.variants[j], d.variants[i]]; }
    drawVariants(); preview();
  });
  // Categories: tap a suggestion or type a new one; ✕ removes it from this item.
  const drawCats = () => {
    m.querySelector(".ed-tags").innerHTML = d.categories.length ? d.categories.map((c, i) => '<span class="tag on">' + esc(c) + '<button type="button" data-ct="del" data-i="' + i + '" aria-label="Remove ' + esc(c) + '">✕</button></span>').join("") : '<span class="hint">None yet. Add one or more.</span>';
    const typed = $e("eCat").value.trim().toLowerCase();
    const sugg = allCats().filter((c) => !d.categories.some((o) => o.toLowerCase() === c.toLowerCase()) && (!typed || c.toLowerCase().includes(typed)));
    m.querySelector(".ed-sugg").innerHTML = sugg.length ? '<span class="hint">Tap to add:</span>' + sugg.map((c) => '<button type="button" class="tag" data-ct="pick" data-c="' + esc(c) + '">+ ' + esc(c) + "</button>").join("") : "";
  };
  const addCat = (name) => {
    const t = String(name || "").replace(/[,<>]/g, "").replace(/\s+/g, " ").trim().slice(0, 30);
    if (!t) return;
    if (d.categories.length >= 10) { err.textContent = "Up to 10 categories per item."; return; }
    // Match an existing category's spelling so "hoodies" joins "Hoodies".
    const same = allCats().find((c) => c.toLowerCase() === t.toLowerCase()) || t;
    if (!d.categories.some((c) => c.toLowerCase() === same.toLowerCase())) d.categories.push(same);
    $e("eCat").value = "";
    drawCats(); preview();
  };
  m.querySelector(".ed-cats").addEventListener("click", (e) => {
    const b = e.target.closest("[data-ct]");
    if (!b) return;
    e.preventDefault();
    if (b.dataset.ct === "add") addCat($e("eCat").value);
    else if (b.dataset.ct === "pick") addCat(b.dataset.c);
    else if (b.dataset.ct === "del") { d.categories.splice(+b.dataset.i, 1); drawCats(); preview(); }
  });
  $e("eCat").addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === ",") { e.preventDefault(); addCat($e("eCat").value); } });
  $e("eCat").addEventListener("input", () => { if ($e("eCat").value.includes(",")) addCat($e("eCat").value); else drawCats(); });
  const read = () => { for (const [k, id] of Object.entries(f)) d[k] = $e(id).value.trim(); d.category = d.categories.join(", "); d.soldOut = $e("eSold").checked; d.hidden = $e("eHide").checked; };
  const preview = () => {
    read();
    m.querySelector(".ed-card").innerHTML = card(d, "div");
    m.querySelector(".ed-n").textContent = d.gallery.length ? "(" + d.gallery.length + "/10)" : "";
    m.querySelector(".ed-strip").innerHTML = d.gallery.map((g, i) => '<div class="thumb">' + mediaHtml(g, "", { autoplay: false }) + (g.type === "video" ? '<span class="vtag">▶</span>' : "")
      + '<button type="button" class="tx" data-g="del" data-i="' + i + '" aria-label="Remove">✕</button>'
      + (i ? '<button type="button" class="tl" data-g="left" data-i="' + i + '" aria-label="Move earlier">‹</button>' : "")
      + (i < d.gallery.length - 1 ? '<button type="button" class="tr" data-g="right" data-i="' + i + '" aria-label="Move later">›</button>' : "") + "</div>").join("")
      + (d.gallery.length < 10 ? '<label class="thumb addm" for="eImg" aria-label="Add photos or videos"><span>+</span></label>' : "");
    m.querySelectorAll(".vrow [data-vf=media]").forEach((sel) => {
      const v = d.variants[+sel.closest(".vrow").dataset.i];
      if (v.media !== null && v.media >= d.gallery.length) v.media = null;
      if (sel.options.length !== d.gallery.length + 1) sel.innerHTML = '<option value="">No photo</option>' + d.gallery.map((g, k) => '<option value="' + k + '"' + (v.media === k ? " selected" : "") + ">" + (g.type === "video" ? "Video " : "Photo ") + (k + 1) + "</option>").join("");
    });
    // Short summary on each section header, so closed sections still say what's in them.
    const sum = (k, t) => { const el = m.querySelector('[data-sec="' + k + '"] .v'); if (el) el.textContent = t; };
    sum("details", [d.name, d.price === "" || d.price == null ? "" : +d.price ? "$" + (+d.price) : "Free"].filter(Boolean).join(" · "));
    sum("opts", d.variants.length ? d.variants.length + (d.variants.length === 1 ? " option" : " options") : "None");
    sum("buy", d.buyUrl ? "Link added" : d.shopifyVariantId ? "Shopify" : "No link yet");
    sum("vis", d.hidden ? "Hidden" : d.soldOut ? "Sold out" : "Showing");
  };
  preview(); drawCats();
  m.querySelector(".ed-form").addEventListener("input", preview);
  const status = m.querySelector(".ed-status"), err = m.querySelector(".ed-err");
  const close = (force) => {
    read();
    if (!force && JSON.stringify(d) !== start && !confirm("Discard your changes?")) return;
    m.remove(); document.removeEventListener("keydown", onKey);
  };
  const onKey = (e) => { if (e.key === "Escape") close(); };
  document.addEventListener("keydown", onKey);
  $e("eImg").addEventListener("change", async (e) => {
    const files = [...e.target.files].slice(0, 10 - d.gallery.length);
    e.target.value = "";
    let n = 0;
    for (const file of files) {
      n++;
      status.textContent = "Uploading " + n + " of " + files.length + (file.type.startsWith("video/") ? " (videos take a bit)…" : "…");
      try { const up = await uploadProductImage(file, asVendor ? "/vendor/image" : undefined); d.gallery.push({ url: up.url, type: up.media || "image", ref: up.ref }); preview(); }
      catch (x) { status.textContent = file.name + ": " + ((x && x.message) || "upload failed"); return; }
    }
    status.textContent = "";
  });
  m.querySelector(".ed-strip").addEventListener("click", (e) => {
    const b = e.target.closest("[data-g]");
    if (!b) return;
    e.preventDefault();
    const i = +b.dataset.i, gl = d.gallery;
    if (b.dataset.g === "del") gl.splice(i, 1);
    else { const j = b.dataset.g === "left" ? i - 1 : i + 1; [gl[i], gl[j]] = [gl[j], gl[i]]; }
    preview();
  });
  m.addEventListener("click", async (e) => {
    if (e.target === m || e.target.closest(".x")) return close();
    const b = e.target.closest("[data-ed]");
    if (!b) return;
    const a = b.dataset.ed;
    if (a === "cancel") return close();
    if (a === "left" || a === "right") {
      const i = items.findIndex((x) => x._id === d._id), j = a === "left" ? i - 1 : i + 1;
      if (i < 0 || j < 0 || j >= items.length) return;
      [items[i], items[j]] = [items[j], items[i]];
      items.forEach((x, k) => { x.sort = k; });
      render();
      try { await api("/admin/products/order", { method: "POST", body: { ids: items.map((x) => x._id) }, auth: true }); status.textContent = "Moved."; }
      catch { status.textContent = "Couldn't save the new order."; }
      return;
    }
    if (a === "delete") {
      if (!confirm("Delete " + (d.name || "this item") + " from the shop? This can't be undone.")) return;
      b.disabled = true;
      try {
        if (asVendor) { await api("/vendor/product/" + encodeURIComponent(d._id), { method: "DELETE", auth: true }); mine = mine.filter((x) => x._id !== d._id); }
        else await deleteProduct(d._id);
        items = items.filter((x) => x._id !== d._id); render(); close(true);
      }
      catch (x) { err.textContent = "Couldn't delete: " + ((x && x.message) || "error"); b.disabled = false; }
    }
  });
  m.querySelector(".ed-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    if ($e("eCat").value.trim()) addCat($e("eCat").value); // typed but not added yet
    read();
    if (!d.name) { err.textContent = "Give it a name first."; $e("eName").focus(); return; }
    if (d.buyUrl && !/^https:\/\//i.test(d.buyUrl)) { err.textContent = "The checkout link must start with https://"; $e("eBuy").focus(); return; }
    d.variants = d.variants.filter((v) => String(v.name || "").trim());
    const badV = d.variants.find((v) => v.buyUrl && !/^https:\/\//i.test(v.buyUrl));
    if (badV) { err.textContent = "The checkout link for " + badV.name + " must start with https://"; return; }
    const btn = m.querySelector('.ed-form [type="submit"]');
    btn.disabled = true; err.textContent = "";
    try {
      const body = Object.assign({}, d, { mediaRefs: d.gallery.map((g) => g.ref) });
      delete body.gallery; delete body.image; delete body.imageRef;
      if (asVendor) {
        delete body.vendor; delete body.vendorId; delete body.shopifyVariantId;
        const saved = (await api("/vendor/product", { method: "POST", auth: true, body: { product: body } })).product;
        const i = mine.findIndex((x) => x._id === saved._id);
        if (i >= 0) mine[i] = saved; else mine.push(saved);
        loadProducts().then((list) => { items = list; }).catch(() => {});
        render(); close(true);
        return;
      }
      const saved = await saveProduct(body);
      const i = items.findIndex((x) => x._id === saved._id);
      if (i >= 0) items[i] = saved; else items.push(saved);
      render(); close(true);
    } catch (x) { err.textContent = "Couldn't save: " + ((x && x.message) || "error"); btn.disabled = false; }
  });
}
document.getElementById("sortSel").addEventListener("change", (e) => { sortBy = e.target.value; savePrefs(); render(); });
document.getElementById("search").addEventListener("input", (e) => { query = e.target.value; render(); });
grid.addEventListener("click", (e) => {
  if (!e.target.closest("[data-clear]")) return;
  cat = "All"; vend = "All"; inStock = false; query = ""; document.getElementById("search").value = ""; savePrefs(); render();
});
document.getElementById("vendors").addEventListener("click", (e) => {
  const b = e.target.closest("[data-v]");
  if (b) { vend = b.dataset.v === vend ? "All" : b.dataset.v; render(); }
});
chips.addEventListener("click", (e) => {
  if (e.target.closest("[data-manage]")) return manageCategories();
  if (e.target.closest("[data-stock]")) { inStock = !inStock; savePrefs(); render(); return; }
  const b = e.target.closest(".chip");
  if (b) { cat = b.dataset.c; render(); }
});

// ---- Invite-only gate
const gate = (title, text, extra) => '<div class="empty gate"><span class="lock" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg></span><h2>' + title + "</h2><p>" + text + "</p>" + (extra || "") + "</div>";
const back = encodeURIComponent("/shop/");

function showGate(state, username) {
  chips.hidden = true;
  document.body.classList.toggle("is404", state === "out");
  if (state === "out") {
    // Logged-out visitors get a "not found" page, so the shop isn't advertised to the public.
    document.title = "Page not found — SpazConnections";
    grid.innerHTML = '<div class="empty gate nf"><span class="code" aria-hidden="true">404</span><h2>Page not found</h2><p>This page is private. Please make an account to apply for access, or log in if you already have one.</p>'
      + '<div class="gate-btns"><a class="btn" href="/login.html?mode=up&returnTo=' + back + '">Create account</a><a class="btn ghost" href="/login.html?returnTo=' + back + '">Log in</a></div></div>';
  } else if (state === "pending") {
    grid.innerHTML = gate("Application sent", "Thanks" + (username ? ", @" + esc(username) : "") + ". You'll get in as soon as it's approved. Check back here.");
  } else if (state === "denied") {
    grid.innerHTML = gate("Not approved", "Your application for shop access wasn't approved.");
  } else {
    grid.innerHTML = gate("Apply for access", "The shop is invite-only right now. Tell us a bit about yourself.",
      '<form class="apply" id="apply"><div class="field"><label for="aMsg">Why do you want access?</label><textarea class="inp" id="aMsg" maxlength="600" required></textarea></div>'
      + '<div class="field"><label for="aSrc">How did you find SpazConnections? <span class="opt">(optional)</span></label><input class="inp" id="aSrc" maxlength="120"></div>'
      + '<p class="msg" id="aErr" aria-live="polite"></p><button class="btn" type="submit">Send application</button></form>');
    const f = document.getElementById("apply");
    f.addEventListener("submit", async (e) => {
      e.preventDefault();
      const msg = document.getElementById("aMsg").value.trim();
      if (msg.length < 5) { document.getElementById("aErr").textContent = "Write a little more first."; return; }
      f.querySelector("button").disabled = true;
      try { await applyForAccess(username, msg, document.getElementById("aSrc").value.trim()); showGate("pending", username); }
      catch { document.getElementById("aErr").textContent = "Couldn't send. Try again."; f.querySelector("button").disabled = false; }
    });
  }
}

// Shop notice from the admin: a bar above the shop and/or a pop-up (shown once until the notice changes).
const NT_ICON = { info: "ℹ️", success: "✅", warn: "⚠️", danger: "⛔" };
function noticeInner(n) {
  return "<div>" + (n.title ? "<b>" + esc(n.title) + "</b>" : "") + (n.message ? "<p>" + esc(n.message) + "</p>" : "")
    + (n.link && /^https:\/\//i.test(n.link) ? '<a href="' + esc(n.link) + '" target="_blank" rel="noopener">' + esc(n.linkText || "Learn more") + " →</a>" : "") + "</div>";
}
function showNotice(n) {
  document.querySelectorAll(".shop-notice,.notice-pop").forEach((x) => x.remove());
  if (!n) return;
  if (n.display === "banner" || n.display === "both") {
    const bar = document.createElement("div");
    bar.className = "shop-notice " + n.style;
    bar.setAttribute("role", n.style === "danger" || n.style === "warn" ? "alert" : "status");
    bar.innerHTML = '<span class="ic" aria-hidden="true">' + NT_ICON[n.style] + "</span>" + noticeInner(n);
    const head = document.querySelector("main .head");
    if (head) head.after(bar);
  }
  let seen = "";
  try { seen = localStorage.getItem("sc_shop_notice") || ""; } catch {}
  if ((n.display === "popup" || n.display === "both") && seen !== n.id) {
    const m = document.createElement("div");
    m.className = "notice-pop";
    m.innerHTML = '<div class="np-card ' + n.style + '" role="dialog" aria-modal="true"><div class="np-ic" aria-hidden="true">' + NT_ICON[n.style] + "</div>" + noticeInner(n) + '<button type="button" class="btn np-ok">Got it</button></div>';
    const close = () => { m.remove(); try { localStorage.setItem("sc_shop_notice", n.id); } catch {} };
    m.addEventListener("click", (e) => { if (e.target === m || e.target.closest(".np-ok")) close(); });
    document.body.appendChild(m);
    m.querySelector(".np-ok").focus();
  }
}

// ---- Notification settings (email / text) for this member.
let notif = null;
function setupBell(d) {
  notif = d;
  const b = document.getElementById("bellBtn");
  if (!d || !d.enabled) { b.hidden = true; return; }
  b.hidden = false;
  document.getElementById("bellDot").hidden = !d.on;
  b.title = d.on ? "Notifications are on" : "Get notified";
}
function openNotify() {
  const d = notif, av = d.available || {};
  const m = document.createElement("div");
  m.className = "modal nf";
  const T = { new: "New items", restock: "Items back in stock", notice: "Shop notices" };
  m.innerHTML = '<div class="sheet" role="dialog" aria-modal="true" aria-labelledby="nfT"><div class="nf-body">'
    + '<h2 id="nfT">Shop notifications</h2><p class="hint" style="margin:-6px 0 0">Get a short message when something happens in the shop. You can turn it off any time.</p>'
    + '<label class="nf-row">Get notifications<input type="checkbox" id="nfOn"' + (d.on ? " checked" : "") + "></label>"
    + '<div id="nfOpts">'
    + '<div class="nf-box"><label class="nf-row">Email<input type="checkbox" id="nfEmailOn"' + (d.emailOn ? " checked" : "") + '></label><input class="inp" id="nfEmail" type="email" inputmode="email" autocomplete="email" placeholder="you@email.com" value="' + esc(d.email) + '">' + (av.email ? "" : '<p class="hint" style="margin:0">Email notifications are coming soon. You can save your email now.</p>') + "</div>"
    + '<div class="nf-box" style="margin-top:10px"><label class="nf-row">Text messages<input type="checkbox" id="nfSmsOn"' + (d.smsOn ? " checked" : "") + '></label><input class="inp" id="nfPhone" type="tel" inputmode="tel" autocomplete="tel" placeholder="(317) 555-0123" value="' + esc(d.phone) + '">'
    + '<label class="nf-consent"><input type="checkbox" id="nfConsent"' + (d.smsOn ? " checked" : "") + '><span>I agree to get shop texts from SpazConnections at this number. Message and data rates may apply. Reply STOP to stop.</span></label>' + (av.sms ? "" : '<p class="hint" style="margin:0">Texts are coming soon. You can save your number now.</p>') + "</div>"
    + '<p class="sec" style="margin:14px 0 6px">Tell me about</p><div class="nf-topics">'
    + Object.entries(T).filter(([k]) => !av.topics || av.topics[k] !== false).map(([k, l]) => '<label><input type="checkbox" data-topic="' + k + '"' + (d.topics[k] !== false ? " checked" : "") + ">" + l + "</label>").join("") + "</div></div>"
    + '<p class="nf-msg" id="nfMsg" aria-live="polite"></p>'
    + '<div class="nf-actions"><button type="button" class="btn" id="nfSave">Save</button>' + (d.on && (av.email || av.sms) ? '<button type="button" class="btn ghost" id="nfTest">Send me a test</button>' : "") + '<button type="button" class="btn ghost" id="nfClose">Close</button></div>'
    + "</div></div>";
  document.body.appendChild(m);
  const $m = (id) => m.querySelector("#" + id);
  const sync = () => {
    const on = $m("nfOn").checked;
    $m("nfOpts").style.opacity = on ? "" : ".5";
    $m("nfOpts").querySelectorAll("input").forEach((i) => (i.disabled = !on));
    m.querySelectorAll(".nf-box")[0].classList.toggle("off", !$m("nfEmailOn").checked);
    m.querySelectorAll(".nf-box")[1].classList.toggle("off", !$m("nfSmsOn").checked);
  };
  sync();
  m.addEventListener("input", sync);
  const close = () => m.remove();
  m.addEventListener("click", (e) => { if (e.target === m) close(); });
  $m("nfClose").addEventListener("click", close);
  const msg = (t, err) => { $m("nfMsg").textContent = t; $m("nfMsg").classList.toggle("err", !!err); };
  $m("nfSave").addEventListener("click", async () => {
    const topics = {};
    m.querySelectorAll("[data-topic]").forEach((i) => (topics[i.dataset.topic] = i.checked));
    const body = { on: $m("nfOn").checked, email: $m("nfEmail").value.trim(), emailOn: $m("nfEmailOn").checked, phone: $m("nfPhone").value.trim(), smsOn: $m("nfSmsOn").checked, smsConsent: $m("nfConsent").checked, topics };
    if (body.on && body.smsOn && !body.smsConsent) { msg("Tick the box to agree to get texts.", true); return; }
    $m("nfSave").disabled = true;
    try { const r = await api("/shop/notify", { method: "POST", auth: true, body }); setupBell(r); msg(r.on ? "Saved. You'll get notified." : "Saved. Notifications are off."); setTimeout(close, 900); }
    catch (e) { msg(e.message || "Couldn't save.", true); }
    $m("nfSave").disabled = false;
  });
  const t = $m("nfTest");
  if (t) t.addEventListener("click", async () => {
    t.disabled = true;
    try { await api("/shop/notify/test", { method: "POST", auth: true, body: {} }); msg("Test sent. Check your email or phone."); }
    catch (e) { msg(e.message || "Couldn't send a test.", true); }
    t.disabled = false;
  });
}
document.getElementById("bellBtn").addEventListener("click", () => { if (notif && notif.enabled) openNotify(); });

let started = false;
async function boot(s) {
  if (started || s.loading) return;
  started = true;
  if (!s.member) { showGate("out"); return; }
  try {
    const [st, prof] = await Promise.all([api("/shop/status", { auth: true }), profileByOwner(s.member.id).catch(() => null)]);
    const status = s.member.id === ADMIN_ID ? "approved" : st.status;
    if (status !== "approved") { showGate(status, (prof && prof.username) || s.member.nickname || ""); return; }
    isAdmin = s.member.id === ADMIN_ID;
    isVendor = !!st.vendor;
    if (isVendor && !isAdmin) mine = (await api("/vendor/products", { auth: true })).items || [];
    editMode = isAdmin || (isVendor && new URLSearchParams(location.search).get("mine") === "1");
    items = isAdmin ? (await api("/admin/products", { auth: true })).items : await loadProducts();
    render();
    api("/shop/notice", { auth: true }).then((d) => showNotice(d.notice)).catch(() => {});
    api("/shop/notify", { auth: true }).then(setupBell).catch(() => {});
  } catch {
    grid.innerHTML = '<div class="empty"><h2>Couldn\'t load the shop</h2><p>Check your connection and refresh.</p></div>';
  }
}
subscribeMember(boot);
boot(getMemberState());
