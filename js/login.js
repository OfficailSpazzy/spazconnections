import { getMemberState, subscribeMember } from "/js/wix/member-store.js";
import { signUp, signIn, verifyCode, mountCaptcha, preloadCaptcha, setReturnTo } from "/js/memberauth.js?v=7";
import { accessToken } from "/js/wix/client.js";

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
  $("title").textContent = up ? "Create your page" : "Welcome back";
  $("sub").textContent = up ? "Free forever. Takes a minute." : "Log in to edit your page.";
  $("submit").textContent = up ? "Create account" : "Log in";
  $("pw").autocomplete = up ? "new-password" : "current-password";
  msg.textContent = "";
  if (up) showCaptcha();
  else if (!captcha) capEl.hidden = true;
}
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
