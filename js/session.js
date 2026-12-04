// Header login/logout control and scroll border.
import { subscribeMember, getMemberState, logout } from "/js/wix/member-store.js";
import { esc } from "/js/lh.js";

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
      el.innerHTML = '<a class="link" href="/login.html?returnTo=/dashboard.html">Log in</a>'
        + '<a class="btn sm" href="/login.html?mode=up&returnTo=/dashboard.html">Sign up</a>';
      return;
    }
    const m = s.member || {};
    el.innerHTML = (dashboardLink ? '<a class="btn sm" href="/dashboard.html">Dashboard</a>' : '<span class="hint">' + esc(m.displayName || "") + "</span>")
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
