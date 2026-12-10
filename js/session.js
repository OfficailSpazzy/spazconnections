// Header login/logout control and scroll border.
import { subscribeMember, getMemberState, logout } from "/js/wix/member-store.js";
import { esc } from "/js/lh.js?v=36";
import { hasUnseen } from "/js/news.js?v=6";

const top = document.querySelector(".top");
if (top) {
  const onScroll = () => top.classList.toggle("scrolled", window.scrollY > 4);
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
}

export function mountSession(el, { dashboardLink = true } = {}) {
  function render(s) {
    if (s.loading) {
      el.innerHTML = '<span class="skel" aria-hidden="true"></span>';
      return;
    }
    if (!s.loggedIn) {
      el.innerHTML = '<a class="link wn" href="/search.html" aria-label="Search" title="Search"><svg viewBox="0 0 24 24" aria-hidden="true" style="fill:none;stroke:currentColor;stroke-width:2.4;stroke-linecap:round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg><span>Search</span></a><a class="link wn" href="/whatsnew.html" aria-label="What\'s new" title="What\'s new"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z"/></svg><span>What\'s new</span>' + (hasUnseen() ? '<i class="dot" aria-label="New"></i>' : "") + '</a><a class="link" href="/login.html?returnTo=/dashboard.html">Log in</a>'
        + '<a class="btn sm" href="/login.html?mode=up&returnTo=/dashboard.html">Sign up</a>';
      return;
    }
    const m = s.member || {};
    el.innerHTML = '<a class="link wn" href="/search.html" aria-label="Search" title="Search"><svg viewBox="0 0 24 24" aria-hidden="true" style="fill:none;stroke:currentColor;stroke-width:2.4;stroke-linecap:round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg><span>Search</span></a><a class="link wn" href="/whatsnew.html" aria-label="What\'s new" title="What\'s new"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z"/></svg><span>What\'s new</span>' + (hasUnseen() ? '<i class="dot" aria-label="New"></i>' : "") + '</a>' + (dashboardLink ? '<a class="btn sm" href="/dashboard.html">Dashboard</a>' : '<span class="hint">' + esc(m.displayName || "") + "</span>")
      + '<button class="link" type="button" data-logout>Log out</button>';
  }
  el.addEventListener("click", (e) => {
    if (e.target.closest("[data-logout]")) {
      try { localStorage.removeItem("sc_dash"); } catch {}
      logout("/index.html").catch(() => {});
    }
  });
  subscribeMember(render);
  render(getMemberState());
}
