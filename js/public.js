import { renderPage, wireScrollFade, wireSound, wireVideo, wireMusic, pageBackground, profileByUsername, FONT_LINK, esc } from "/js/lh.js?v=27";

const el = document.getElementById("page");
const params = new URLSearchParams(location.search);
const username = (params.get("u") || location.hash.slice(1) || "").trim().toLowerCase();

function setMeta(name, value) {
  document.querySelectorAll('meta[name="' + name + '"],meta[property="' + name + '"]').forEach((m) => m.setAttribute("content", value));
}

async function load() {
  if (!username) {
    location.replace("/index.html");
    return;
  }
  try {
    const p = await profileByUsername(username);
    if (!p) {
      el.innerHTML = "<h1>Page not found</h1><p class=\"bio\">Nobody has claimed @" + esc(username) + " yet.</p>"
        + '<div class="links"><a class="lk" style="--p-btn:#7c5cff;--p-btn-text:#fff;--p-radius:999px" href="/login.html?mode=up&returnTo=/dashboard.html"><span class="tx" style="text-align:center">Claim it now</span></a></div>';
      document.title = "Not found — SpazConnections";
      return;
    }
    document.getElementById("fonts").href = FONT_LINK;
    renderPage(el, p);
    wireSound(el);
    wireVideo(el);
    wireMusic(el, p.music);
    wireScrollFade(el);
    document.body.style.background = el.classList.contains("has-ambi") ? "#000" : getComputedStyle(el).getPropertyValue("--p-bg");
    const name = p.displayName || "@" + p.username;
    document.title = name + " | SpazConnections";
    setMeta("description", p.bio || "All of " + name + "'s links in one place.");
    setMeta("og:title", name);
    setMeta("og:description", p.bio || "All my links in one place.");
  } catch {
    el.innerHTML = '<h1>Couldn\'t load this page</h1><p class="bio">Check your connection and refresh.</p>';
  }
}
load();
