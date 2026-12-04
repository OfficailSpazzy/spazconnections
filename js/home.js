import { renderPage, profileByUsername, USERNAME_RE, RESERVED } from "/js/lh.js?v=18";
import { mountSession } from "/js/session.js";

mountSession(document.getElementById("session"));
document.getElementById("claimPrefix").textContent = location.host + "/";

const demoEl = document.getElementById("demo");
const sample = {
  username: "spazzy",
  displayName: "Spazzy",
  bio: "Gamer, builder, chaos enjoyer.\nEvery account, one link.",
  avatar: "",
  links: [
    { type: "tiktok", label: "TikTok", url: "https://tiktok.com/", on: true },
    { type: "youtube", label: "YouTube", url: "https://youtube.com/", on: true },
    { type: "instagram", label: "Instagram", url: "https://instagram.com/", on: true },
    { type: "discord", label: "Join my Discord", url: "https://discord.com/", on: true },
    { type: "twitch", label: "Twitch streams", url: "https://twitch.tv/", on: true }
  ],
  theme: { preset: "violet", font: "inter", shape: "round" }
};
renderPage(demoEl, sample, { preview: true });

const form = document.getElementById("claim");
const input = document.getElementById("claimName");
const msg = document.getElementById("claimMsg");
form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const name = input.value.trim().toLowerCase();
  msg.textContent = "";
  if (!USERNAME_RE.test(name)) {
    msg.textContent = "Use 3–24 letters, numbers, dots, dashes or underscores.";
    return;
  }
  if (RESERVED.has(name)) {
    msg.textContent = "That name is reserved.";
    return;
  }
  try {
    if (await profileByUsername(name)) {
      msg.textContent = "That name is taken. Try another.";
      return;
    }
  } catch {
    // If the check fails, let the dashboard check it again on save.
  }
  try { sessionStorage.setItem("claim", name); } catch {}
  location.href = "/login.html?mode=up&returnTo=/dashboard.html";
});
