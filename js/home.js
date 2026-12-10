import { renderPage, logoHtml, profileByUsername, USERNAME_RE, RESERVED, PLATFORMS } from "/js/lh.js?v=40";
import { mountSession } from "/js/session.js?v=10";

mountSession(document.getElementById("session"));
document.getElementById("claimPrefix").textContent = location.host + "/";
const still = matchMedia("(prefers-reduced-motion: reduce)").matches;

// Demo page in the phone.
renderPage(document.getElementById("demo"), {
  username: "spazzy",
  displayName: "Spazzy",
  bio: "Gamer, builder, chaos enjoyer.",
  avatar: "",
  links: [
    { type: "tiktok", label: "TikTok", url: "https://tiktok.com/", on: true },
    { type: "youtube", label: "YouTube", url: "https://youtube.com/", on: true },
    { type: "instagram", label: "Instagram", url: "https://instagram.com/", on: true },
    { type: "discord", label: "Join my Discord", url: "https://discord.com/", on: true },
    { type: "twitch", label: "Twitch streams", url: "https://twitch.tv/", on: true }
  ],
  theme: { preset: "violet", font: "inter", shape: "round" }
}, { preview: true });

// Floating tags beside the phone.
document.getElementById("tag1").innerHTML = '<span class="ti">' + logoHtml("tiktok") + "</span>+2.4k clicks";
document.getElementById("tag2").innerHTML = '<span class="ti">' + logoHtml("discord") + "</span>New member joined";

// Scrolling logo band (two copies for a seamless loop).
const brands = ["instagram", "tiktok", "youtube", "x", "snapchat", "twitch", "discord", "spotify", "soundcloud", "threads", "reddit", "github", "pinterest", "steam", "kick", "roblox", "cashapp", "facebook"];
const one = brands.map((b) => logoHtml(b).replace('class="logo"', 'title="' + (PLATFORMS[b] ? PLATFORMS[b].name : b) + '"')).join("");
document.getElementById("track").innerHTML = one + one;

// Cycling app name in the sentence.
const names = ["TikTok", "Instagram", "YouTube", "Discord", "Twitch", "Snapchat", "Spotify", "Steam"];
const swap = document.getElementById("swap");
if (!still) {
  let i = 0;
  setInterval(() => {
    i = (i + 1) % names.length;
    swap.innerHTML = "<span>" + names[i] + "</span>";
  }, 1800);
}

// Fade sections in as they scroll into view.
const io = "IntersectionObserver" in window ? new IntersectionObserver((entries) => {
  for (const e of entries) if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
}, { threshold: 0.15 }) : null;
document.querySelectorAll(".reveal").forEach((el) => (io ? io.observe(el) : el.classList.add("in")));

// Claim box.
const form = document.getElementById("claim");
const input = document.getElementById("claimName");
const msg = document.getElementById("claimMsg");
form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const name = input.value.trim().toLowerCase();
  msg.textContent = "";
  if (!USERNAME_RE.test(name)) { msg.textContent = "Use 3–24 letters, numbers, dots, dashes or underscores."; return; }
  if (RESERVED.has(name)) { msg.textContent = "That name is reserved."; return; }
  try {
    if (await profileByUsername(name)) { msg.textContent = "That name is taken. Try another."; return; }
  } catch {}
  try { sessionStorage.setItem("claim", name); } catch {}
  location.href = "/login.html?mode=up&returnTo=/dashboard.html";
});
