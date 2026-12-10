import "/js/visit.js?v=1";
import { moderate, loadModeration, announcementHtml, sendReport, REPORT_REASONS } from "/js/mod.js?v=33";
import { wirePublicExtras } from "/js/extras.js?v=10";
import { addPageSearch } from "/js/psearch.js?v=1";
import { api } from "/js/server.js?v=2";
import { renderPage, wireScrollFade, wireSound, wireVideo, wireMusic, pageBackground, profileByUsername, FONT_LINK, esc } from "/js/lh.js?v=41";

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
    const [p0, mod] = await Promise.all([profileByUsername(username), loadModeration([username]).catch(() => ({ site: {}, users: {} }))]);
    const ann = announcementHtml(mod.site);
    if (ann) document.body.insertAdjacentHTML("afterbegin", ann);
    if (p0 && (mod.users[p0.username] || {}).banned) {
      el.innerHTML = "<h1>Page unavailable</h1><p class=\"bio\">This page was removed for breaking the SpazConnections rules.</p>";
      document.title = "Unavailable | SpazConnections";
      return;
    }
    const p = p0 && moderate(p0, mod);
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
    wirePublicExtras(el, p);
    if (((p.theme && p.theme.about) || {}).searchBtn !== false) addPageSearch(p.username);
    countView(p);
    document.body.style.background = el.classList.contains("has-ambi") ? "#000" : getComputedStyle(el).getPropertyValue("--p-bg");
    const name = p.displayName || "@" + p.username;
    document.title = name + " | SpazConnections";
    setMeta("description", p.bio || "All of " + name + "'s links in one place.");
    setMeta("og:title", name);
    setMeta("og:description", p.bio || "All my links in one place.");
    addReport(p.username);
  } catch {
    el.innerHTML = '<h1>Couldn\'t load this page</h1><p class="bio">Check your connection and refresh.</p>';
  }
}
load();

// Small "Report" link at the very bottom so visitors can flag a page for the admin.
function addReport(target) {
  const a = document.createElement("button");
  a.type = "button"; a.className = "report-link"; a.textContent = "⚑ Report this page";
  el.appendChild(a);
  a.addEventListener("click", () => {
    const d = document.createElement("div");
    d.className = "rep-modal";
    d.innerHTML = '<form class="rep-card"><h2>Report @' + esc(target) + '</h2><p>Why are you reporting this page?</p>'
      + REPORT_REASONS.map((r, i) => '<label class="rep-opt"><input type="radio" name="r" value="' + esc(r) + '"' + (i ? "" : " checked") + "> " + esc(r) + "</label>").join("")
      + '<textarea name="d" maxlength="400" placeholder="Anything else we should know? (optional)"></textarea>'
      + '<p class="rep-msg" aria-live="polite"></p><div class="rep-row"><button type="button" class="rep-cancel">Cancel</button><button type="submit" class="rep-send">Send report</button></div></form>';
    document.body.appendChild(d);
    const f = d.querySelector("form"), msg = d.querySelector(".rep-msg");
    const close = () => d.remove();
    d.addEventListener("click", (e) => { if (e.target === d) close(); });
    d.querySelector(".rep-cancel").addEventListener("click", close);
    f.addEventListener("submit", async (e) => {
      e.preventDefault();
      const key = "sc_rep_" + target;
      try { if (Date.now() - Number(localStorage.getItem(key) || 0) < 3600e3) { msg.textContent = "You already reported this page. Thanks!"; return; } } catch {}
      f.querySelector(".rep-send").disabled = true;
      msg.textContent = "Sending…";
      try {
        await sendReport(target, f.r.value, f.d.value.trim());
        try { localStorage.setItem(key, String(Date.now())); } catch {}
        f.innerHTML = "<h2>Thanks</h2><p>Your report was sent to the admin.</p>";
        setTimeout(close, 1800);
      } catch {
        msg.textContent = "Couldn't send. Try again.";
        f.querySelector(".rep-send").disabled = false;
      }
    });
  });
}

// One view per visitor every 6 hours. The number only shows if the owner turned it on.
async function countView(p) {
  const key = "sc_v_" + p.username;
  let recent = false;
  try { recent = Date.now() - Number(localStorage.getItem(key) || 0) < 6 * 3600e3; } catch {}
  try {
    const r = recent ? await api("/public/view?u=" + encodeURIComponent(p.username)) : await api("/public/view", { method: "POST", body: { u: p.username } });
    if (!recent) try { localStorage.setItem(key, String(Date.now())); } catch {}
    const b = el.querySelector(".views b");
    if (b && typeof r.count === "number") b.textContent = r.count.toLocaleString();
  } catch {}
}
