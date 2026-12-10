// Moderation. Anyone can write rows to the Moderation table, but only rows written by the admin
// account count: Wix stamps every row with its writer's member id (_owner), which can't be faked.
import { queryItems, insertItem, updateItem } from "/js/wix/items.js";
import { esc } from "/js/lh.js?v=39";
import { API_BASE, api } from "/js/server.js?v=2";

export const ADMIN_ID = "8b5d22e0-25d2-4b2a-855d-f5cb5f09e236";
const MOD = "Moderation", REPORTS = "Reports";
export const REPORT_REASONS = ["Spam or scam", "Inappropriate content", "Pretending to be someone", "Harassment or hate", "Something else"];

const parse = (s) => { try { const o = JSON.parse(s || "{}"); return o && typeof o === "object" ? o : {}; } catch { return {}; } };

// Moderation rows for the given usernames plus the site-wide row. Returns { site, users: { name: data }, rows }.
export async function loadModeration(usernames) {
  if (API_BASE && usernames) {
    const d = usernames.length ? await api("/public/moderation?u=" + encodeURIComponent(usernames[0])) : { site: (await api("/public/site")).site, users: {} };
    return { site: d.site || {}, users: d.users || {}, access: {}, rows: {} };
  }
  const filters = [{ field: "_owner", op: "eq", value: ADMIN_ID }];
  if (usernames) filters.push({ field: "target", op: "in", value: ["site"].concat(usernames.map((u) => "u:" + u)) });
  const out = { site: {}, users: {}, access: {}, rows: {} };
  let skip = 0, page;
  do {
    page = await queryItems(MOD, { filters, limit: 100, skip });
    for (const it of page.items) {
      out.rows[it.target] = it;
      if (it.target === "site") out.site = parse(it.data);
      else if (String(it.target).startsWith("u:")) out.users[it.target.slice(2)] = parse(it.data);
      else if (String(it.target).startsWith("a:")) out.access[it.target.slice(2)] = parse(it.data);
    }
    skip += 100;
  } while (page.hasNext && !usernames && skip < 2000);
  return out;
}

// Admin only: create or replace the row for "site" or "u:<username>".
export async function saveModeration(target, data, existingRow) {
  if (API_BASE) return (await api("/admin/moderation", { method: "POST", body: { target, data }, auth: true })).row;
  const body = { kind: target === "site" ? "site" : target.startsWith("a:") ? "access" : "user", target, data: JSON.stringify(data) };
  if (existingRow && existingRow._id) return updateItem(MOD, Object.assign({}, existingRow, body));
  return insertItem(MOD, body);
}

export async function loadReports() {
  const page = await queryItems(REPORTS, { sort: [{ field: "_createdDate", direction: "desc" }], limit: 100 });
  return page.items;
}

export async function sendReport(target, reason, details) {
  if (API_BASE) return api("/report", { method: "POST", body: { target, reason, details } });
  return insertItem(REPORTS, { target: String(target).slice(0, 40), reason: String(reason).slice(0, 60), details: String(details || "").slice(0, 400) });
}

function maskWords(text, words) {
  if (!text || !words || !words.length) return text;
  let out = String(text);
  for (const w of words) {
    const t = String(w).trim();
    if (!t) continue;
    out = out.replace(new RegExp(t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi"), (m) => "*".repeat(m.length));
  }
  return out;
}

// Apply the admin's decisions to a profile before it is shown. Returns null when the page is banned.
export function moderate(p, mod) {
  const m = (mod.users && mod.users[p.username]) || {};
  if (m.banned) return null;
  const words = (mod.site && mod.site.blockedWords) || [];
  const q = Object.assign({}, p);
  if (m.hideAvatar) q.avatar = "";
  if (m.hideBio) q.bio = "";
  if (m.hideLinks) q.links = [];
  if (m.hideMedia) { q.sound = null; q.music = null; }
  if (m.verified) q.verified = true;
  q.displayName = maskWords(q.displayName, words);
  q.bio = maskWords(q.bio, words);
  q.links = (q.links || []).map((l) => Object.assign({}, l, { label: maskWords(l.label, words) }));
  return q;
}

export function announcementHtml(site) {
  if (!site || !site.announcement || !String(site.announcement).trim()) return "";
  return '<div class="announce ' + (site.announceStyle === "warn" ? "warn" : "info") + '" role="status">' + esc(site.announcement) + "</div>";
}
