import "/js/visit.js?v=1";
import { getMemberState, subscribeMember } from "/js/wix/member-store.js";
import { signUp, signIn, verifyCode, mountCaptcha, preloadCaptcha, setReturnTo } from "/js/memberauth.js?v=7";
import { accessToken } from "/js/wix/client.js";
import { profileByUsername, USERNAME_RE, RESERVED } from "/js/lh.js?v=41";

// Warm up: get the visitor token and the security-check script while the person types.
accessToken().catch(() => {});
preloadCaptcha();

const params = new URLSearchParams(location.search);
const rawReturn = params.get("returnTo") || "/dashboard.html";
const returnTo = rawReturn.startsWith("/") && !rawReturn.startsWith("//") ? rawReturn : "/dashboard.html";
let mode = params.get("mode") === "up" ? "up" : "in";
setReturnTo(returnTo);

const $ = (id) => document.getElementById(id);
const form = $("authForm");
const msg = $("msg");
const capEl = $("captcha");
let captcha = null;

async function showCaptcha() {
  capEl.hidden = false;
  if (captcha) return;
  try {
    captcha = await mountCaptcha(capEl);
  } catch (e) {
    capEl.hidden = true;
    msg.className = "msg err";
    msg.textContent = e.message;
  }
}

function setMode(m) {
  mode = m;
  const up = m === "up";
  $("tabIn").setAttribute("aria-selected", String(!up));
  $("tabUp").setAttribute("aria-selected", String(up));
  $("names").hidden = !up;
  $("uField").hidden = !up;
  $("title").textContent = up ? "Create your page" : "Welcome back";
  $("sub").textContent = up ? "Free forever. Takes a minute." : "Log in to edit your page.";
  $("submit").textContent = up ? "Create account" : "Log in";
  $("pw").autocomplete = up ? "new-password" : "current-password";
  $("forgot").hidden = up;
  msg.textContent = "";
  if (up) showCaptcha();
  else if (!captcha) capEl.hidden = true;
}
// Username: live availability check while typing.
const uInp = $("uname"), uHint = $("uHint");
let uOk = "", uTimer = null;
try { const c = sessionStorage.getItem("claim"); if (c) uInp.value = c; } catch {}
function checkName() {
  const v = uInp.value.toLowerCase().replace(/[^a-z0-9_.-]/g, "");
  if (v !== uInp.value) uInp.value = v;
  uOk = "";
  clearTimeout(uTimer);
  if (!v) { uHint.className = "hint"; uHint.textContent = "This is your @ and your page link."; return; }
  if (!USERNAME_RE.test(v)) { uHint.className = "hint"; uHint.textContent = "3–24 letters, numbers, . _ or -"; return; }
  if (RESERVED.has(v)) { uHint.className = "hint bad-t"; uHint.textContent = "That name is reserved."; return; }
  uHint.className = "hint"; uHint.textContent = "Checking…";
  uTimer = setTimeout(async () => {
    let taken = false;
    try { taken = !!(await profileByUsername(v)); } catch {}
    if (uInp.value !== v) return;
    if (taken) { uHint.className = "hint bad-t"; uHint.innerHTML = "@" + v + ' is taken. <a href="/help.html?claim=' + encodeURIComponent(v) + '">Is it yours?</a>'; }
    else { uOk = v; uHint.className = "hint ok-t"; uHint.textContent = "@" + v + " is available"; }
  }, 350);
}
uInp.addEventListener("input", checkName);
if (uInp.value) checkName();

$("forgot").addEventListener("click", () => { const e = $("email").value.trim(); if (e) $("forgot").href = "/recover.html?email=" + encodeURIComponent(e); });
$("tabIn").addEventListener("click", () => setMode("in"));
$("tabUp").addEventListener("click", () => setMode("up"));
setMode(mode);

function go() { location.href = returnTo; }
subscribeMember((s) => { if (!s.loading && s.loggedIn) go(); });
if (getMemberState().loggedIn) go();

function handle(res, el) {
  if (res.state === "SUCCESS") { go(); return; }
  if (res.state === "REDIRECTING") { el.className = "msg"; el.textContent = "Signing you in…"; return; }
  if (res.state === "EMAIL_VERIFICATION_REQUIRED") {
    form.hidden = true;
    $("verifyForm").hidden = false;
    $("title").textContent = "Check your email";
    $("sub").textContent = "We sent you a code. Enter it below to finish.";
    return;
  }
  if (res.state === "OWNER_APPROVAL_REQUIRED") {
    el.className = "msg ok";
    el.textContent = "Your account is waiting for approval.";
    return;
  }
  if (res.code === "captcha") showCaptcha();
  if (captcha) captcha.reset();
  el.className = "msg err";
  el.textContent = res.error || "Something went wrong. Try again.";
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const email = $("email").value.trim();
  const pw = $("pw").value;
  msg.className = "msg err";
  if (!email || !email.includes("@")) { msg.textContent = "Enter a valid email."; return; }
  if (pw.length < 6) { msg.textContent = "Password must be at least 6 characters."; return; }
  if (mode === "up") {
    const v = uInp.value;
    if (!v) { msg.textContent = "Pick a username."; uInp.focus(); return; }
    if (uOk !== v) {
      msg.textContent = uHint.classList.contains("bad-t") ? uHint.textContent : "Wait for the username check, then try again.";
      if (!uHint.classList.contains("bad-t")) checkName();
      return;
    }
    try { localStorage.setItem("sc_claim", v); } catch {}
  }
  if (mode === "up") {
    const site = await import("/js/mod.js?v=33").then((m) => m.loadModeration([])).then((m) => m.site).catch(() => ({}));
    if (site.signupsClosed) { msg.textContent = "New sign-ups are closed right now. Check back later."; return; }
    const bad = (site.blockedWords || []).find((w) => w && uInp.value.toLowerCase().includes(String(w).toLowerCase()));
    if (bad) { msg.textContent = "That username isn't allowed. Pick another one."; uInp.focus(); return; }
  }
  const token = captcha ? captcha.token() : "";
  if (mode === "up" && !token) { msg.textContent = "Tick \"I'm not a robot\" first."; showCaptcha(); return; }
  const btn = $("submit");
  btn.disabled = true;
  msg.className = "msg";
  msg.textContent = mode === "up" ? "Creating your account…" : "Logging in…";
  try {
    const res = mode === "up"
      ? await signUp(email, pw, { firstName: $("first").value.trim(), lastName: $("last").value.trim() }, token)
      : await signIn(email, pw, token || undefined);
    handle(res, msg);
  } catch (err) {
    msg.className = "msg err";
    msg.textContent = err?.message || "Something went wrong. Try again.";
  }
  btn.disabled = false;
});

$("verifyForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const vmsg = $("vmsg");
  vmsg.className = "msg";
  vmsg.textContent = "Checking…";
  try {
    handle(await verifyCode($("code").value.trim()), vmsg);
  } catch (err) {
    vmsg.className = "msg err";
    vmsg.textContent = err?.message || "That code didn't work.";
  }
});
