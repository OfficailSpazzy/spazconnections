// Search button on people's pages: a small magnifying glass in the top corner that opens a
// search panel over the page (SpazConnections usernames + the usernames on links).
// Self-contained so it doesn't slow the page down; owners can hide it in Settings.
import { api } from "/js/server.js?v=2";

const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const APPS = { instagram: "Instagram", tiktok: "TikTok", youtube: "YouTube", x: "X", snapchat: "Snapchat", twitch: "Twitch", discord: "Discord", spotify: "Spotify", github: "GitHub", facebook: "Facebook", threads: "Threads", soundcloud: "SoundCloud", pinterest: "Pinterest", reddit: "Reddit", kick: "Kick", cashapp: "Cash App", venmo: "Venmo", linkedin: "LinkedIn", telegram: "Telegram", whatsapp: "WhatsApp", steam: "Steam", roblox: "Roblox", onlyfans: "OnlyFans", patreon: "Patreon", bluesky: "Bluesky" };
const ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>';
const pageLink = (u) => "/p.html?u=" + encodeURIComponent(u);
const safeImg = (u) => (/^https:\/\//i.test(String(u || "")) ? String(u) : "");

export function addPageSearch(current) {
  if (document.querySelector(".ps-btn")) return;
  const btn = document.createElement("button");
  btn.type = "button"; btn.className = "ps-btn"; btn.setAttribute("aria-label", "Search SpazConnections"); btn.title = "Search";
  btn.innerHTML = ICON;
  document.body.appendChild(btn);
  btn.addEventListener("click", () => open(current));
}

function open(current) {
  const prevOverflow = document.documentElement.style.overflow;
  const d = document.createElement("div");
  d.className = "ps-modal";
  d.innerHTML = '<div class="ps-sheet" role="dialog" aria-modal="true" aria-label="Search">'
    + '<div class="ps-bar">' + ICON + '<input type="search" placeholder="Search a username" autocomplete="off" autocapitalize="none" spellcheck="false" enterkeyhint="search" aria-label="Search usernames"><button type="button" class="ps-x">Cancel</button></div>'
    + '<p class="ps-msg" aria-live="polite">Find people by their SpazConnections @ or the usernames on their links.</p><div class="ps-res"></div>'
    + '<a class="ps-more" href="/search.html">Open full search</a></div>';
  document.body.appendChild(d);
  document.documentElement.style.overflow = "hidden";
  const q = d.querySelector("input"), res = d.querySelector(".ps-res"), msg = d.querySelector(".ps-msg"), more = d.querySelector(".ps-more");
  const close = () => { d.remove(); document.documentElement.style.overflow = prevOverflow; document.removeEventListener("keydown", onKey); };
  const onKey = (e) => { if (e.key === "Escape") close(); };
  document.addEventListener("keydown", onKey);
  d.addEventListener("click", (e) => { if (e.target === d || e.target.closest(".ps-x")) close(); });
  let timer = 0, seq = 0;
  const run = async () => {
    const text = q.value.trim();
    more.href = "/search.html" + (text ? "?q=" + encodeURIComponent(text) : "");
    if (text.replace(/^[@$]/, "").length < 2) { res.innerHTML = ""; msg.textContent = text ? "Type at least 2 letters." : "Find people by their SpazConnections @ or the usernames on their links."; return; }
    const mine = ++seq;
    msg.textContent = "Searching…";
    try {
      const r = await api("/public/search?q=" + encodeURIComponent(text));
      if (mine !== seq) return;
      const items = r.items || [];
      msg.textContent = items.length ? "" : "No one found for “" + text + "”.";
      res.innerHTML = items.map((p) => {
        const av = safeImg(p.avatar);
        return '<a class="ps-r" href="' + esc(pageLink(p.username)) + '">'
          + (av ? '<img src="' + esc(av) + '" alt="" loading="lazy">' : '<span class="ps-av" aria-hidden="true">' + esc((p.displayName || p.username).charAt(0).toUpperCase()) + "</span>")
          + '<span class="ps-t"><b>' + esc(p.displayName || "@" + p.username) + (p.verified ? ' <i aria-label="Verified">✓</i>' : "") + "</b>"
          + "<small>@" + esc(p.username) + (p.username === current ? " · this page" : "") + "</small>"
          + (p.via ? '<em>' + esc(APPS[p.via.type] || "Link") + " · " + esc(p.via.handle) + "</em>" : "") + "</span></a>";
      }).join("");
    } catch {
      if (mine === seq) msg.textContent = "Search isn't working right now. Try again in a moment.";
    }
  };
  q.addEventListener("input", () => { clearTimeout(timer); timer = setTimeout(run, 280); });
  q.addEventListener("keydown", (e) => { if (e.key === "Enter") { clearTimeout(timer); run(); } });
  setTimeout(() => q.focus(), 50);
}
