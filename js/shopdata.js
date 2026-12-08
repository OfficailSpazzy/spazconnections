// Shop products. Like moderation, anyone could write rows to the Products table,
// but only rows written by the admin account are ever shown.
import { queryItems, insertItem, updateItem, removeItem } from "/js/wix/items.js";
import { ADMIN_ID } from "/js/mod.js?v=30";

const COL = "Products";

export async function loadProducts({ includeHidden = false } = {}) {
  const page = await queryItems(COL, { filters: [{ field: "_owner", op: "eq", value: ADMIN_ID }], sort: [{ field: "sort", direction: "asc" }], limit: 100 });
  return page.items.filter((p) => includeHidden || !p.hidden);
}

export async function saveProduct(p) {
  const data = {
    name: String(p.name || "").slice(0, 80),
    price: Number.isFinite(+p.price) ? Math.max(0, Math.round(+p.price * 100) / 100) : 0,
    description: String(p.description || "").slice(0, 1000),
    image: String(p.image || ""),
    category: String(p.category || "").slice(0, 30),
    buyUrl: String(p.buyUrl || "").trim(),
    soldOut: !!p.soldOut,
    hidden: !!p.hidden,
    sort: Number(p.sort) || 0
  };
  return p._id ? updateItem(COL, Object.assign({ _id: p._id }, data)) : insertItem(COL, data);
}

export async function deleteProduct(id) { return removeItem(COL, id); }

export function money(n) {
  const v = Number(n) || 0;
  return v === 0 ? "Free" : "$" + (v % 1 ? v.toFixed(2) : String(v));
}
