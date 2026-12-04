import { getMemberState, subscribeMember } from "/js/wix/member-store.js";
import { startWixLogin } from "/js/wixlogin.js?v=4";

const params = new URLSearchParams(location.search);
const rawReturn = params.get("returnTo") || "/dashboard.html";
const returnTo = rawReturn.startsWith("/") && !rawReturn.startsWith("//") ? rawReturn : "/dashboard.html";
const $ = (id) => document.getElementById(id);

if (params.get("mode") === "up") {
  $("title").textContent = "Create your page";
  $("sub").textContent = "Free forever. Takes a minute.";
  $("go").textContent = "Sign up";
}

subscribeMember((s) => { if (!s.loading && s.loggedIn) location.replace(returnTo); });
if (getMemberState().loggedIn) location.replace(returnTo);

$("go").addEventListener("click", async () => {
  const btn = $("go");
  btn.disabled = true;
  $("msg").textContent = "";
  try {
    await startWixLogin(returnTo);
  } catch (e) {
    $("msg").textContent = e?.message || "Couldn't open the login page. Try again.";
    btn.disabled = false;
  }
});
