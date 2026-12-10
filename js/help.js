// Help centre: username claims, contact form and the member's own requests (with our replies).
import { mountSession } from "/js/session.js?v=12";
import { subscribeMember, getMemberState } from "/js/wix/member-store.js";
import { esc, profileByUsername, profileByOwner, USERNAME_RE } from "/js/lh.js?v=41";
import { api } from "/js/server.js?v=2";

mountSession(document.getElementById("session"));
const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
let me = null, myName = "";

const KIND = { claim: "Username claim", recovery: "Account recovery", other: "Message" };
const STATUS = { open: "Waiting", done: "Done", declined: "Declined" };
const ago = (iso) => {
  const s = (Date.now() - new Date(iso)) / 1000;
  if (!iso || isNaN(s)) return "";
  if (s < 3600) return Math.max(1, Math.round(s / 60)) + "m ago";
  if (s < 86400) return Math.round(s / 3600) + "h ago";
  return Math.round(s / 86400) + "d ago";
};

async function loadMine() {
  if (!me) { $("mine").hidden = true; return; }
  let items = [];
  try { items = (await api("/help/mine", { auth: true })).items || []; } catch { return; }
  $("mine").hidden = !items.length;
  $("reqs").innerHTML = items.map((r) => '<div class="req"><div class="t"><b>' + esc(KIND[r.kind] || "Request") + (r.wanted ? " · @" + esc(r.wanted) : "")
    + '<span class="pill ' + esc(r.status) + '">' + esc(STATUS[r.status] || r.status) + "</span></b><span>" + ago(r._createdDate) + "</span></div>"
    + (r.note ? '<div class="reply">' + esc(r.note) + "</div>" : r.status === "open" ? '<span class="hint">We\'ll reply here.</span>' : "") + "</div>").join("");
}

// Live check on the wanted name: free names can just be taken in Settings.
const want = $("cWant"), hint = $("cHint");
let timer = null, wantOk = "";
function checkWant() {
  const v = want.value.toLowerCase().replace(/^@/, "").replace(/[^a-z0-9_.-]/g, "");
  if (v !== want.value) want.value = v;
  wantOk = ""; clearTimeout(timer);
  if (!v) { hint.className = "hint"; hint.textContent = "3–24 letters, numbers, . _ or -"; return; }
  if (!USERNAME_RE.test(v)) { hint.className = "hint"; hint.textContent = "3–24 letters, numbers, . _ or -"; return; }
  if (v === myName) { hint.className = "hint ok-t"; hint.textContent = "@" + v + " is already yours."; return; }
  hint.className = "hint"; hint.textContent = "Checking…";
  timer = setTimeout(async () => {
    let p = null;
    try { p = await profileByUsername(v); } catch {}
    if (want.value !== v) return;
    if (!p) { hint.className = "hint ok-t"; hint.innerHTML = "@" + esc(v) + ' is free. <a href="/dashboard.html">Take it in Settings</a>, no claim needed.'; return; }
    wantOk = v; hint.className = "hint"; hint.textContent = "@" + v + " is taken. Send a claim below.";
  }, 350);
}
want.addEventListener("input", checkWant);

function wire(id, run) {
  const f = $(id), msg = f.querySelector(".msg"), btn = f.querySelector("[type=submit]");
  f.addEventListener("submit", async (e) => {
    e.preventDefault();
    msg.className = "msg"; msg.textContent = "";
    btn.disabled = true;
    try { await run(f, msg); }
    catch (err) { msg.className = "msg err"; msg.textContent = (err && err.message) || "Something went wrong. Try again."; }
    btn.disabled = false;
  });
}

wire("claimForm", async (f, msg) => {
  const wanted = want.value.trim();
  if (!USERNAME_RE.test(wanted)) throw new Error("Enter the username you want.");
  const extra = $("cMsg").value.trim();
  const message = $("cWhy").value + (extra ? ": " + extra : "");
  if (message.length < 10) throw new Error("Tell us a bit more.");
  await api("/help/request", { method: "POST", auth: true, body: { kind: "claim", wanted, message, links: $("cLinks").value.trim(), contact: $("cContact").value.trim() } });
  f.reset(); hint.className = "hint"; hint.textContent = "";
  msg.className = "msg ok"; msg.textContent = "Claim sent. You'll see our answer at the top of this page.";
  await loadMine();
  $("mine").scrollIntoView({ behavior: "smooth", block: "start" });
});

wire("contactForm", async (f, msg) => {
  const message = $("oMsg").value.trim(), contact = $("oContact").value.trim();
  if (message.length < 10) throw new Error("Tell us a bit more (at least a sentence).");
  if (!me && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(contact)) throw new Error("Add an email we can reach you at.");
  await api("/help/request", { method: "POST", auth: !!me, body: { kind: "other", message, contact } });
  f.reset();
  msg.className = "msg ok"; msg.textContent = me ? "Sent. Our reply will show at the top of this page." : "Sent. We'll reply by email.";
  loadMine();
});

let started = false;
async function onState(s) {
  if (s.loading || started) return;
  started = true;
  me = s.loggedIn ? s.member : null;
  $("claimGate").hidden = !!me;
  $("claimForm").hidden = !me;
  $("oContactF").querySelector("label").innerHTML = me ? 'Your email <span class="opt">(optional, we also reply here)</span>' : "Your email";
  if (me) {
    try { const p = await profileByOwner(me.id); myName = (p && p.username) || ""; } catch {}
    loadMine();
  }
  // /help.html?claim=name prefills the claim form (linked from "that name is taken" hints).
  const c = params.get("claim");
  if (c) {
    want.value = c; if (me) checkWant();
    const back = encodeURIComponent("/help.html?claim=" + c + "#claim");
    $("claimLogin").href = "/login.html?returnTo=" + back;
    $("claimSignup").href = "/login.html?mode=up&returnTo=" + back;
    setTimeout(() => $("claim").scrollIntoView({ block: "start" }), 50);
  }
}
subscribeMember(onState);
onState(getMemberState());
