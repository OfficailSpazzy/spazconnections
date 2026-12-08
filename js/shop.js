import { mountSession } from "/js/session.js";
import { subscribeMember, getMemberState } from "/js/wix/member-store.js";
import { esc, safeUrl, profileByOwner } from "/js/lh.js?v=30";
import { loadProducts, money, accessStatus, applyForAccess, checkout } from "/js/shopdata.js?v=5";

mountSession(document.getElementById("session"));
const grid = document.getElementById("grid"), chips = document.getElementById("chips");
let items = [], cat = "All";

function img(p, cls) {
  const u = p.image && safeUrl(p.image);
  return u ? '<img src="' + esc(u) + '" alt="' + esc(p.name) + '" loading="lazy">' : '<span class="ph">' + esc((p.name || "?").charAt(0).toUpperCase()) + "</span>";
}
function badge(p) {
  if (p.soldOut) return '<span class="badge out">Sold out</span>';
  if (!p.buyable) return '<span class="badge">Coming soon</span>';
  return "";
}

function render() {
  const cats = ["All", ...new Set(items.map((p) => p.category).filter(Boolean))];
  chips.hidden = cats.length < 3;
  chips.innerHTML = cats.map((c) => '<button type="button" class="chip" data-c="' + esc(c) + '" aria-pressed="' + (c === cat) + '">' + esc(c) + "</button>").join("");
  const list = items.filter((p) => cat === "All" || p.category === cat);
  grid.innerHTML = list.length
    ? '<div class="grid">' + list.map((p) => '<button type="button" class="prod" data-id="' + esc(p._id) + '"><div class="img">' + img(p) + badge(p) + '</div><div class="body">'
      + (p.category ? '<span class="cat">' + esc(p.category) + "</span>" : "") + '<span class="nm">' + esc(p.name) + '</span><span class="pr">' + money(p.price) + "</span></div></button>").join("") + "</div>"
    : '<div class="empty"><h2>Opening soon</h2><p>Nothing here yet. Check back later.</p></div>';
}

function openProduct(p) {

  const m = document.createElement("div");
  m.className = "modal";
  m.innerHTML = '<div class="sheet" role="dialog" aria-label="' + esc(p.name) + '"><button class="x" type="button" aria-label="Close">✕</button><div class="big">' + img(p) + '</div><div class="info">'
    + (p.category ? '<span class="hint">' + esc(p.category) + "</span>" : "") + "<h2>" + esc(p.name) + '</h2><div class="pr">' + money(p.price) + "</div>"
    + (p.description ? '<p class="desc">' + esc(p.description) + "</p>" : "")
    + (p.soldOut ? '<button class="btn" disabled>Sold out</button>'
      : p.buyable ? '<button class="btn" type="button" data-buy="' + esc(p._id) + '">Buy now</button><p class="note" data-buymsg></p>'
      : '<button class="btn" disabled>Coming soon</button><p class="note">This item isn\'t for sale yet.</p>')
    + "</div></div>";
  document.body.appendChild(m);
  const close = () => { m.remove(); document.removeEventListener("keydown", esc_); };
  const esc_ = (e) => { if (e.key === "Escape") close(); };
  document.addEventListener("keydown", esc_);
  m.addEventListener("click", async (e) => {
    if (e.target === m || e.target.closest(".x")) return close();
    const b = e.target.closest("[data-buy]");
    if (!b) return;
    const note = m.querySelector("[data-buymsg]");
    b.disabled = true; b.textContent = "Opening checkout…";
    try { location.href = await checkout(b.dataset.buy); }
    catch (err) { b.disabled = false; b.textContent = "Buy now"; note.textContent = (err && err.message) || "Couldn't start checkout. Try again."; }
  });
}

grid.addEventListener("click", (e) => {
  const b = e.target.closest(".prod");
  if (b) openProduct(items.find((p) => p._id === b.dataset.id));
});
chips.addEventListener("click", (e) => {
  const b = e.target.closest(".chip");
  if (b) { cat = b.dataset.c; render(); }
});

// ---- Invite-only gate
const gate = (title, text, extra) => '<div class="empty gate"><span class="lock" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg></span><h2>' + title + "</h2><p>" + text + "</p>" + (extra || "") + "</div>";
const back = encodeURIComponent("/shop/");

function showGate(state, username) {
  chips.hidden = true;
  if (state === "out") {
    grid.innerHTML = gate("Invite only", "The shop is only open to approved members. Log in or make a free account to apply.",
      '<div class="gate-btns"><a class="btn" href="/login.html?mode=up&returnTo=' + back + '">Create account</a><a class="btn ghost" href="/login.html?returnTo=' + back + '">Log in</a></div>');
  } else if (state === "pending") {
    grid.innerHTML = gate("Application sent", "Thanks" + (username ? ", @" + esc(username) : "") + ". You'll get in as soon as it's approved. Check back here.");
  } else if (state === "denied") {
    grid.innerHTML = gate("Not approved", "Your application for shop access wasn't approved.");
  } else {
    grid.innerHTML = gate("Apply for access", "The shop is invite-only right now. Tell us a bit about yourself.",
      '<form class="apply" id="apply"><div class="field"><label for="aMsg">Why do you want access?</label><textarea class="inp" id="aMsg" maxlength="600" required></textarea></div>'
      + '<div class="field"><label for="aSrc">How did you find SpazConnections? <span class="opt">(optional)</span></label><input class="inp" id="aSrc" maxlength="120"></div>'
      + '<p class="msg" id="aErr" aria-live="polite"></p><button class="btn" type="submit">Send application</button></form>');
    const f = document.getElementById("apply");
    f.addEventListener("submit", async (e) => {
      e.preventDefault();
      const msg = document.getElementById("aMsg").value.trim();
      if (msg.length < 5) { document.getElementById("aErr").textContent = "Write a little more first."; return; }
      f.querySelector("button").disabled = true;
      try { await applyForAccess(username, msg, document.getElementById("aSrc").value.trim()); showGate("pending", username); }
      catch { document.getElementById("aErr").textContent = "Couldn't send. Try again."; f.querySelector("button").disabled = false; }
    });
  }
}

let started = false;
async function boot(s) {
  if (started || s.loading) return;
  started = true;
  if (!s.member) { showGate("out"); return; }
  try {
    const [status, prof] = await Promise.all([accessStatus(s.member.id), profileByOwner(s.member.id).catch(() => null)]);
    if (status !== "approved") { showGate(status, (prof && prof.username) || s.member.nickname || ""); return; }
    items = await loadProducts();
    render();
  } catch {
    grid.innerHTML = '<div class="empty"><h2>Couldn\'t load the shop</h2><p>Check your connection and refresh.</p></div>';
  }
}
subscribeMember(boot);
boot(getMemberState());
