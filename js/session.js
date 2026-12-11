import "/js/visit.js?v=1";
// Header login/logout control and scroll border.
import { subscribeMember, getMemberState, logout } from "/js/wix/member-store.js";
import { esc } from "/js/lh.js?v=41";
import { hasUnseen } from "/js/news.js?v=12";
import { api } from "/js/server.js?v=2";

// Shop button: only for people let into the shop (approved members, verified vendors, the admin).
// The answer is kept for this browser tab so every page doesn't have to ask again.
let shopOk = null, shopFor = "";
function checkShop(memberId, done) {
  if (shopFor === memberId) return;
  shopFor = memberId; shopOk = null;
  try { const c = JSON.parse(sessionStorage.getItem("sc_shopok") || "null"); if (c && c.id === memberId && Date.now() - c.t < 600000) { shopOk = c.ok; return; } } catch {}
  api("/shop/status", { auth: true }).then((r) => {
    shopOk = r.status === "approved";
    try { sessionStorage.setItem("sc_shopok", JSON.stringify({ id: memberId, ok: shopOk, t: Date.now() })); } catch {}
    done();
  }).catch(() => {});
}

const top = document.querySelector(".top");
if (top) {
  const onScroll = () => top.classList.toggle("scrolled", window.scrollY > 4);
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
}

const ICON_SEARCH = '<svg viewBox="0 0 24 24" aria-hidden="true" class="ln"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>';
const ICON_NEW = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z"/></svg>';
const ICON_DASH = '<svg viewBox="0 0 24 24" aria-hidden="true" class="ln"><rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/></svg>';
const ICON_HELP = '<svg viewBox="0 0 24 24" aria-hidden="true" class="ln"><circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .8-1 1.5V14M12 17.5v.01"/></svg>';
const ICON_IN = '<svg viewBox="0 0 24 24" aria-hidden="true" class="ln"><path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4M10 16l4-4-4-4M14 12H4"/></svg>';
const ICON_OUT = '<svg viewBox="0 0 24 24" aria-hidden="true" class="ln"><path d="M10 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4M15 16l4-4-4-4M19 12H9"/></svg>';
const ICON_SHOP = '<svg viewBox="0 0 24 24" aria-hidden="true" class="ln"><path d="M5 8h14l-1.2 11.2a2 2 0 0 1-2 1.8H8.2a2 2 0 0 1-2-1.8z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/></svg>';
const ICON_MENU = '<svg viewBox="0 0 24 24" aria-hidden="true" class="ln"><path d="M4 7h16M4 12h16M4 17h16"/></svg>';

// Header: full links on wide screens; on phones just search, one main button and a menu.
export function mountSession(el, { dashboardLink = true } = {}) {
  function render(s) {
    if (s.loading) { el.innerHTML = '<span class="skel" aria-hidden="true"></span>'; return; }
    const dot = hasUnseen() ? '<i class="dot" aria-label="New"></i>' : "";
    const m = s.member || {};
    if (s.loggedIn && m.id) checkShop(m.id, () => render(getMemberState()));
    const shop = s.loggedIn && shopOk && !location.pathname.startsWith("/shop");
    const main = !s.loggedIn ? '<a class="btn sm" href="/login.html?mode=up&returnTo=/dashboard.html">Sign up</a>'
      : dashboardLink ? '<a class="btn sm" href="/dashboard.html">Dashboard</a>' : "";
    const menu = [
      ['<a href="/search.html">', ICON_SEARCH + "Search"],
      ['<a href="/whatsnew.html">', ICON_NEW + "What's new" + dot],
      s.loggedIn && !dashboardLink ? null : s.loggedIn ? ['<a href="/dashboard.html">', ICON_DASH + "Dashboard"] : null,
      shop ? ['<a href="/shop/">', ICON_SHOP + "Shop"] : null,
      s.loggedIn ? ['<a href="/help.html">', ICON_HELP + "Help"] : null,
      s.loggedIn ? ['<button type="button" data-logout>', ICON_OUT + "Log out"] : ['<a href="/login.html?returnTo=/dashboard.html">', ICON_IN + "Log in"]
    ].filter(Boolean).map(([open, label]) => open + label + (open.startsWith("<a") ? "</a>" : "</button>")).join("");
    el.innerHTML =
      // wide screens
      '<span class="nav-full">'
      + '<a class="link wn" href="/search.html" aria-label="Search" title="Search">' + ICON_SEARCH + "<span>Search</span></a>"
      + '<a class="link wn" href="/whatsnew.html" aria-label="What\'s new" title="What\'s new">' + ICON_NEW + "<span>What's new</span>" + dot + "</a>"
      + (shop ? '<a class="link wn" href="/shop/" aria-label="Shop" title="Shop">' + ICON_SHOP + "<span>Shop</span></a>" : "")
      + (s.loggedIn ? (dashboardLink ? "" : '<span class="hint">' + esc(m.displayName || "") + "</span>") + main + '<button class="link" type="button" data-logout>Log out</button>'
        : '<a class="link" href="/login.html?returnTo=/dashboard.html">Log in</a>' + main)
      + "</span>"
      // phones
      + '<span class="nav-compact">'
      + '<a class="icon-btn" href="/search.html" aria-label="Search">' + ICON_SEARCH + "</a>"
      + (shop ? '<a class="icon-btn" href="/shop/" aria-label="Shop">' + ICON_SHOP + "</a>" : "")
      + main
      + '<button type="button" class="icon-btn menu-btn" aria-label="Menu" aria-expanded="false">' + ICON_MENU + dot + "</button>"
      + '<div class="nav-menu" hidden>' + menu + "</div></span>";
  }
  el.addEventListener("click", (e) => {
    const mb = e.target.closest(".menu-btn");
    if (mb) {
      const menu = el.querySelector(".nav-menu"), open = menu.hidden;
      menu.hidden = !open; mb.setAttribute("aria-expanded", String(open));
      if (open) setTimeout(() => document.addEventListener("click", function off(ev) { if (!ev.target.closest(".nav-compact")) { menu.hidden = true; mb.setAttribute("aria-expanded", "false"); document.removeEventListener("click", off); } }), 0);
      return;
    }
    if (e.target.closest("[data-logout]")) {
      try { localStorage.removeItem("sc_dash"); } catch {}
      logout("/index.html").catch(() => {});
    }
  });
  subscribeMember(render);
  render(getMemberState());
}
