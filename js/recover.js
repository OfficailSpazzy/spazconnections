import "/js/visit.js?v=1";
// Account recovery: reset by email, find the account by username, or ask support for help.
import { api } from "/js/server.js?v=2";
import { esc } from "/js/lh.js?v=41";

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const TABS = ["pw", "email", "stuck"];

function show(tab) {
  for (const t of TABS) $("r-" + t).hidden = t !== tab;
  $("r-done").hidden = true;
  document.querySelectorAll("[data-r]").forEach((b) => b.setAttribute("aria-selected", b.dataset.r === tab));
}
document.querySelectorAll("[data-r]").forEach((b) => b.addEventListener("click", () => show(b.dataset.r)));

function done(title, html, again) {
  for (const t of TABS) $("r-" + t).hidden = true;
  const d = $("r-done");
  d.hidden = false;
  d.innerHTML = '<span class="ic" aria-hidden="true">✓</span><h2>' + esc(title) + "</h2><p>" + html + "</p>"
    + '<p class="tips">The link works once and expires after a few hours. Can\'t find it? Check spam or promotions, then try again in 10 minutes.</p>'
    + '<a class="btn hi wide" href="/login.html">Back to log in</a>'
    + (again ? '<button class="btn ghost wide" type="button" data-again="' + again + '">Try something else</button>' : "");
}
$("r-done").addEventListener("click", (e) => { const b = e.target.closest("[data-again]"); if (b) show(b.dataset.again); });

// Shared submit handling: disable the button, show errors under the form.
function wire(id, run) {
  const f = $(id), msg = f.querySelector(".msg"), btn = f.querySelector("[type=submit]");
  f.addEventListener("submit", async (e) => {
    e.preventDefault();
    msg.className = "msg"; msg.textContent = "";
    const label = btn.textContent;
    btn.disabled = true; btn.textContent = "Sending…";
    try { await run(f); }
    catch (err) { msg.className = "msg err"; msg.textContent = (err && err.message) || "Something went wrong. Try again."; }
    btn.disabled = false; btn.textContent = label;
  });
}
const cleanName = (v) => String(v || "").trim().toLowerCase().replace(/^@/, "");

wire("r-pw", async () => {
  const email = $("pwEmail").value.trim();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new Error("Enter the email you signed up with.");
  await api("/recover/email", { method: "POST", body: { email } });
  done("Check your email", "If an account uses <b>" + esc(email) + "</b>, a reset link is on its way.", "email");
});

wire("r-email", async () => {
  const username = cleanName($("uName").value);
  if (!/^[a-z0-9_.-]{3,24}$/.test(username)) throw new Error("Enter your username (3–24 letters, numbers, . _ or -).");
  const r = await api("/recover/username", { method: "POST", body: { username } });
  done("Found it", "We sent a reset link for <b>@" + esc(username) + "</b> to <b>" + esc(r.sentTo) + "</b>. Log in with that email once you've set your new password.", "stuck");
});

wire("r-stuck", async () => {
  const contact = $("sContact").value.trim(), message = $("sMsg").value.trim();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(contact)) throw new Error("Add an email we can reach you at.");
  if (message.length < 10) throw new Error("Tell us a bit more (at least a sentence).");
  await api("/help/request", { method: "POST", body: { kind: "recovery", username: cleanName($("sName").value), contact, message, links: $("sLinks").value.trim() } });
  for (const t of TABS) $("r-" + t).hidden = true;
  const d = $("r-done");
  d.hidden = false;
  d.innerHTML = '<span class="ic" aria-hidden="true">✓</span><h2>Request sent</h2><p>We\'ll look into it and reply to <b>' + esc(contact) + "</b>. This can take a day or two.</p>"
    + '<a class="btn ghost wide" href="/index.html">Back to home</a>';
});

// Links can open a specific tab and prefill: /recover.html?tab=email&u=name or ?email=...
const tab = params.get("tab");
if (TABS.includes(tab)) show(tab);
if (params.get("email")) $("pwEmail").value = params.get("email");
if (params.get("u")) { $("uName").value = cleanName(params.get("u")); $("sName").value = cleanName(params.get("u")); }
