// Header login/logout control.
import { subscribeMember, getMemberState, logout } from "/js/wix/member-store.js";
import { esc } from "/js/lh.js";

export function mountSession(el, { dashboardLink = true } = {}) {
  function render(s) {
    if (s.loading) {
      el.innerHTML = '<span class="skel" aria-hidden="true"></span>';
      return;
    }
    if (!s.loggedIn) {
      el.innerHTML = '<a class="link" href="/login.html?returnTo=/dashboard.html">Log in</a>'
        + '<a class="btn sm" href="/login.html?mode=up&returnTo=/dashboard.html">Sign up free</a>';
      return;
    }
    const m = s.member || {};
    el.innerHTML = (dashboardLink ? '<a class="btn sm" href="/dashboard.html">Dashboard</a>' : "<span>" + esc(m.displayName || "") + "</span>")
      + '<button class="link" type="button" data-logout>Log out</button>';
  }
  el.addEventListener("click", (e) => {
    if (e.target.closest("[data-logout]")) logout("/index.html").catch(() => {});
  });
  subscribeMember(render);
  render(getMemberState());
}
