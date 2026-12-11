// Shop products. Like moderation, anyone could write rows to the Products table,
// but only rows written by the admin account are ever shown.
import { queryItems, insertItem, updateItem, removeItem } from "/js/wix/items.js";
import { ADMIN_ID, saveModeration } from "/js/mod.js?v=33";
import { API_BASE, api } from "/js/server.js?v=2";

const COL = "Products";

export async function loadProducts({ includeHidden = false } = {}) {
  if (API_BASE) return (await api("/shop/products", { auth: true })).items.filter((p) => includeHidden || !p.hidden);
  const page = await queryItems(COL, { filters: [{ field: "_owner", op: "eq", value: ADMIN_ID }], sort: [{ field: "sort", direction: "asc" }], limit: 100 });
  return page.items.filter((p) => includeHidden || !p.hidden);
}

export async function saveProduct(p) {
  if (API_BASE) return (await api("/admin/product", { method: "POST", body: { product: p }, auth: true })).product;
  const data = {
    name: String(p.name || "").slice(0, 80),
    price: Number.isFinite(+p.price) ? Math.max(0, Math.round(+p.price * 100) / 100) : 0,
    description: String(p.description || "").slice(0, 1000),
    image: String(p.image || ""),
    category: (Array.isArray(p.categories) ? p.categories.join(", ") : String(p.category || "")).slice(0, 200),
    buyUrl: String(p.buyUrl || "").trim(),
    soldOut: !!p.soldOut,
    hidden: !!p.hidden,
    sort: Number(p.sort) || 0
  };
  return p._id ? updateItem(COL, Object.assign({ _id: p._id }, data)) : insertItem(COL, data);
}

export async function deleteProduct(id) {
  if (API_BASE) return api("/admin/product/" + encodeURIComponent(id), { method: "DELETE", auth: true });
  return removeItem(COL, id);
}

export function money(n) {
  const v = Number(n) || 0;
  return v === 0 ? "Free" : "$" + (v % 1 ? v.toFixed(2) : String(v));
}

// ---- Whitelist. The admin's decision for a member lives in a Moderation row "a:<memberId>".
export async function accessStatus(memberId) {
  if (!memberId) return "none";
  if (memberId === ADMIN_ID) return "approved";
  if (API_BASE) return (await api("/shop/status", { auth: true })).status;
  const page = await queryItems("Moderation", { filters: [{ field: "_owner", op: "eq", value: ADMIN_ID }, { field: "target", op: "eq", value: "a:" + memberId }], limit: 1 });
  const row = page.items[0];
  if (row) { try { const d = JSON.parse(row.data || "{}"); if (d.status === "approved" || d.status === "denied") return d.status; } catch {} }
  const mine = await queryItems("Applications", { filters: [{ field: "_owner", op: "eq", value: memberId }], limit: 1 });
  return mine.items.length ? "pending" : "none";
}

export async function applyForAccess(username, message, source) {
  if (API_BASE) return api("/shop/apply", { method: "POST", body: { username, message, source }, auth: true });
  return insertItem("Applications", { username: String(username || "").slice(0, 40), message: String(message || "").slice(0, 600), source: String(source || "").slice(0, 120) });
}

export async function loadApplications() {
  const page = await queryItems("Applications", { sort: [{ field: "_createdDate", direction: "desc" }], limit: 100 });
  return page.items;
}

// Admin only: approve, deny or revoke ("none") a member.
export async function setAccess(memberId, username, status, existingRow) {
  return saveModeration("a:" + memberId, { status, username, at: new Date().toISOString() }, existingRow);
}

// ---- Locked-down shop (server only)
// Tap "Buy": the server checks you're approved, logs it, and hands back a checkout address.
export async function checkout(productId, variantId) {
  return (await api("/shop/checkout", { method: "POST", body: { productId, variantId }, auth: true })).url;
}

// Shrink a picture in the browser (GIFs are kept as they are), then store it privately on the server.
export async function uploadProductImage(file, path = "/admin/image") {
  let blob = file, type = file.type;
  if (type.startsWith("video/")) {
    if (file.size > 24 * 1024 * 1024) throw new Error("Video too big (24 MB max). Try a shorter clip.");
    if (type === "video/quicktime" || type === "video/mp4" || type === "video/webm") { /* sent as-is */ }
    else throw new Error("Use an MP4, MOV or WebM video.");
  } else if (type !== "image/gif") {
    const img = await createImageBitmap(file);
    const scale = Math.min(1, 1200 / Math.max(img.width, img.height));
    const c = document.createElement("canvas");
    c.width = Math.round(img.width * scale); c.height = Math.round(img.height * scale);
    c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
    blob = await new Promise((r) => c.toBlob(r, "image/webp", 0.86));
    type = "image/webp";
  }
  const { accessToken } = await import("/js/wix/client.js");
  const r = await fetch(API_BASE + path, { method: "POST", headers: { "Content-Type": type, Authorization: await accessToken() }, body: blob });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.error || "Upload failed");
  return d; // { ref, url }
}
