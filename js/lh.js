// Shared SpazConnections helpers: platforms, themes, page renderer and profile data.
import { queryItems, insertItem, updateItem } from "/js/wix/items.js";
import { nameHtml, detailsHtml, applyExtras, CARDS, paletteOf } from "/js/extras.js?v=10";

export const COLLECTION = "Profiles";
export const USERNAME_RE = /^[a-z0-9_.-]{3,24}$/;
export const RESERVED = new Set(["admin", "login", "dashboard", "index", "p", "www", "api", "help", "support", "settings", "spazconnections", "about", "signup", "logout"]);

export const PLATFORMS = {
  instagram: { name: "Instagram", color: "#E1306C", base: "https://instagram.com/" },
  tiktok: { name: "TikTok", color: "#111111", base: "https://tiktok.com/@" },
  youtube: { name: "YouTube", color: "#FF0000", base: "https://youtube.com/@" },
  x: { name: "X / Twitter", color: "#000000", base: "https://x.com/" },
  snapchat: { name: "Snapchat", color: "#E6C800", base: "https://snapchat.com/add/" },
  twitch: { name: "Twitch", color: "#9146FF", base: "https://twitch.tv/" },
  discord: { name: "Discord", color: "#5865F2", base: "https://discord.gg/" },
  spotify: { name: "Spotify", color: "#1DB954", base: "https://open.spotify.com/" },
  soundcloud: { name: "SoundCloud", color: "#FF5500", base: "https://soundcloud.com/" },
  facebook: { name: "Facebook", color: "#1877F2", base: "https://facebook.com/" },
  threads: { name: "Threads", color: "#000000", base: "https://threads.net/@" },
  reddit: { name: "Reddit", color: "#FF4500", base: "https://reddit.com/u/" },
  github: { name: "GitHub", color: "#24292F", base: "https://github.com/" },
  linkedin: { name: "LinkedIn", color: "#0A66C2", base: "https://linkedin.com/in/" },
  pinterest: { name: "Pinterest", color: "#E60023", base: "https://pinterest.com/" },
  steam: { name: "Steam", color: "#1B2838", base: "https://steamcommunity.com/id/" },
  kick: { name: "Kick", color: "#53FC18", base: "https://kick.com/" },
  roblox: { name: "Roblox", color: "#393B3D", base: "https://roblox.com/users/" },
  cashapp: { name: "Cash App", color: "#00D632", base: "https://cash.app/$" },
  email: { name: "Email", color: "#6B6A66", base: "mailto:" },
  link: { name: "Website", color: "#7C5CFF", base: "https://" }
};

// App logos come from Simple Icons (open-licensed brand icons), loaded from their CDN.
const LOGO_CDN = "https://cdn.jsdelivr.net/npm/simple-icons@13.21.0/icons/";
const LOGO_SLUG = { instagram: "instagram", tiktok: "tiktok", youtube: "youtube", x: "x", snapchat: "snapchat", twitch: "twitch", discord: "discord", spotify: "spotify", soundcloud: "soundcloud", facebook: "facebook", threads: "threads", reddit: "reddit", github: "github", linkedin: "linkedin", pinterest: "pinterest", steam: "steam", kick: "kick", roblox: "roblox", cashapp: "cashapp" };
const GENERIC_ICON = {
  email: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>',
  link: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/></svg>'
};
export function logoHtml(type) {
  const slug = LOGO_SLUG[type];
  if (slug) return '<i class="logo" style="--logo:url(' + LOGO_CDN + slug + '.svg)"></i>';
  return '<i class="glyph">' + (GENERIC_ICON[type] || GENERIC_ICON.link) + "</i>";
}

export const FONTS = {
  inter: { name: "Inter", css: "Inter,system-ui,sans-serif" },
  poppins: { name: "Poppins", css: "Poppins,system-ui,sans-serif" },
  grotesk: { name: "Space Grotesk", css: "'Space Grotesk',system-ui,sans-serif" },
  serif: { name: "Playfair", css: "'Playfair Display',Georgia,serif" },
  mono: { name: "Mono", css: "'JetBrains Mono',ui-monospace,monospace" }
};
export const FONT_LINK = "https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700;800&family=Poppins:wght@400;600;700;800&family=Space+Grotesk:wght@400;600;700&family=Playfair+Display:wght@600;800&family=JetBrains+Mono:wght@400;700&display=swap";

export const SHAPES = { round: "999px", soft: "14px", square: "4px" };

// Each preset is a complete design: colors plus fonts, name style, picture, card, buttons,
// background animation, effects and cursor. Picking one replaces the previous look.
export const PRESETS = {
  midnight: { name: "Midnight", bg: "#0f0f17", text: "#ffffff", btn: "#1e1e2e", btnText: "#ffffff", outline: false,
    extras: { font: "inter", shape: "soft", nameFont: "syne", nameFx: "glow", nameC1: "#a78bfa", nameC2: "#6d28d9", avFx: "glow", card: "glass", btnStyle: "glass", btnHover: "glow", bgFx: "stars", ring: "galaxy", intro: "fade", trail: "sparkles", fxColor: "#a78bfa" } },
  violet: { name: "Violet", bg: "linear-gradient(160deg,#7c5cff,#2b1a7a)", text: "#ffffff", btn: "#ffffff", btnText: "#2b1a7a", outline: false,
    extras: { font: "poppins", shape: "round", nameFont: "righteous", nameFx: "holo", avShape: "squircle", avFx: "float", card: "aurora", btnStyle: "soft", btnHover: "grow", bgFx: "lava", nameC1: "#f0abfc", nameC2: "#818cf8", ring: "sparkles", fx: "glitter", fxDensity: "light", intro: "zoom", trail: "stars", fxColor: "#c4b5fd" } },
  sunset: { name: "Sunset", bg: "linear-gradient(160deg,#ff7a59,#ff3d77 55%,#7b2ff7)", text: "#ffffff", btn: "rgba(255,255,255,.18)", btnText: "#ffffff", outline: true,
    extras: { font: "poppins", shape: "round", nameFont: "pacifico", nameFx: "gradient", nameC1: "#ffd23f", nameC2: "#ffffff", avFx: "breathe", card: "glass", btnStyle: "glass", btnHover: "lift", bgFx: "synth", ring: "glow", intro: "cascade", trail: "hearts", fxColor: "#ffd23f" } },
  paper: { name: "Paper", bg: "#f5f4f0", text: "#111111", btn: "#ffffff", btnText: "#111111", outline: true,
    extras: { font: "grotesk", shape: "square", nameFont: "caveat", nameFx: "none", avShape: "rounded", avFx: "shadow", card: "paper", btnStyle: "brutal", btnHover: "tilt", bgFx: "paper", frame: "sketch", intro: "drop", cursor: "custom", cursorEmoji: "✏️", bioFx: "typewriter" } },
  mint: { name: "Mint", bg: "#d9f7e8", text: "#0b3d2a", btn: "#0b3d2a", btnText: "#d9f7e8", outline: false,
    extras: { font: "poppins", shape: "round", nameFont: "comfortaa", nameFx: "gradient", nameC1: "#0b3d2a", nameC2: "#2ec27e", avShape: "blob", avFx: "float", card: "float", cardOp: 35, btnStyle: "soft", btnHover: "grow", bgFx: "bubbles", fx: "clovers", fxDensity: "light", ring: "flowers", intro: "bounce", trail: "leaves", fxColor: "#2ec27e" } },
  ocean: { name: "Ocean", bg: "linear-gradient(180deg,#0a2540,#0f6cbd)", text: "#ffffff", btn: "#ffffff", btnText: "#0a2540", outline: false,
    extras: { font: "inter", shape: "soft", nameFont: "bebas", nameFx: "shimmer", avFx: "float", card: "glass", btnStyle: "soft", btnHover: "lift", bgFx: "waves", fx: "bubbles", fxDensity: "light", ring: "glow", intro: "slide", trail: "bubbles", fxColor: "#7dd3fc", nameC1: "#7dd3fc", nameC2: "#ffffff" } },
  neon: { name: "Neon", bg: "#050505", text: "#39ff14", btn: "transparent", btnText: "#39ff14", outline: true,
    extras: { font: "mono", shape: "square", nameFont: "vt323", nameFx: "glitch", avShape: "hexagon", avFx: "glitch", card: "neon", cardOp: 70, btnStyle: "neon", btnHover: "glow", bgFx: "matrix", ring: "electric", intro: "flip", trail: "ghost", cursor: "🎮", tabFx: "typing", fxColor: "#39ff14", bioFx: "typewriter" } },
  blush: { name: "Blush", bg: "#ffe4ec", text: "#5a1630", btn: "#5a1630", btnText: "#ffe4ec", outline: false,
    extras: { font: "poppins", shape: "round", nameFont: "lobster", nameFx: "sparkle", nameC1: "#ff5ea8", nameC2: "#c026d3", avShape: "heart", avSize: "l", avFx: "pulse", card: "float", cardOp: 30, btnStyle: "soft", btnHover: "grow", fx: "sakura", fxDensity: "light", ring: "bunny", frame: "kawaii", intro: "bounce", trail: "hearts", fxColor: "#ff7eb6" } },
  green: { name: "Green", bg: "radial-gradient(circle at 50% -10%,#2f8f3a,#0f3a17 55%,#071c0b)", text: "#dcffd2", btn: "rgba(76,175,80,.22)", btnText: "#e8ffe0", outline: true,
    extras: { fx: "weed", frame: "smoke", ring: "leafcrown", font: "grotesk", shape: "soft", fxColor: "#4caf50", nameFont: "marker", nameFx: "flow", nameC1: "#9cff57", nameC2: "#2f8f3a", avFx: "float", card: "glass", btnStyle: "glass", btnHover: "glow", bgFx: "fireflies", intro: "blur", trail: "leaves" } },
  cyber: { name: "Cyber", bg: "#07070f", text: "#e0f7ff", btn: "rgba(0,240,255,.08)", btnText: "#00f0ff", outline: true,
    extras: { font: "grotesk", shape: "square", nameFont: "orbitron", nameFx: "neon", avShape: "octagon", avFx: "glitch", card: "flow", btnStyle: "neon", btnHover: "glow", bgFx: "network", frame: "cyber", ring: "neon2", intro: "flip", trail: "rainbow", tabFx: "scroll", cursor: "🗡️", palette: "custom", pal1: "#00f0ff", pal2: "#ff00e5", pal3: "#fcee0a" } },
  vapor: { name: "Vaporwave", bg: "linear-gradient(180deg,#1a0633,#5b1a7a 55%,#ff71ce)", text: "#ffffff", btn: "rgba(255,255,255,.14)", btnText: "#ffffff", outline: true,
    extras: { font: "grotesk", shape: "round", nameFont: "audiowide", nameFx: "retro", avShape: "diamond", avSize: "l", avFx: "hue", card: "glass", cardOp: 30, btnStyle: "holo", btnHover: "tilt", bgFx: "synth", intro: "zoom", trail: "rainbow", palette: "custom", pal1: "#ff71ce", pal2: "#01cdfe", pal3: "#b967ff" } },
  gold: { name: "Gold Rush", bg: "radial-gradient(circle at 50% 0,#3a2a00,#0d0a00 70%)", text: "#fff3c4", btn: "rgba(255,215,0,.1)", btnText: "#ffd700", outline: true,
    extras: { font: "serif", shape: "soft", nameFont: "cinzel", nameFx: "chrome", avFx: "glow", card: "outline", cardOp: 40, btnStyle: "default", btnHover: "glow", bgFx: "vignette", frame: "gold", ring: "crown", fx: "coins", fxDensity: "light", intro: "fade", trail: "money", cursor: "💎", palette: "custom", pal1: "#ffd700", pal2: "#fff3b0", pal3: "#c9a227" } },
  inferno: { name: "Inferno", bg: "radial-gradient(circle at 50% 115%,#ff4800,#2a0000 60%,#0a0000)", text: "#ffe0cc", btn: "rgba(255,72,0,.16)", btnText: "#ffd0b0", outline: true,
    extras: { font: "grotesk", shape: "soft", nameFont: "bangers", nameFx: "fire", avFx: "pulse", card: "glass", btnStyle: "glowpulse", btnHover: "shake", bgFx: "grain", fx: "embers", frame: "flames", ring: "fire", intro: "drop", trail: "fire", cursor: "🔥", fxColor: "#ff4800" } },
  frost: { name: "Frost", bg: "linear-gradient(180deg,#0b1d33,#1e3a5f)", text: "#e0f2fe", btn: "rgba(224,242,254,.1)", btnText: "#e0f2fe", outline: true,
    extras: { font: "inter", shape: "round", nameFont: "comfortaa", nameFx: "shimmer", avFx: "breathe", card: "glass", btnStyle: "glass", btnHover: "lift", bgFx: "aurora", fx: "snow", frame: "ice", ring: "snow", intro: "blur", trail: "snow", palette: "custom", pal1: "#7dd3fc", pal2: "#e0f2fe", pal3: "#6366f1" } },
  galaxy: { name: "Galaxy", bg: "radial-gradient(circle at 30% 20%,#3b1d6e,#0b0620 60%,#000)", text: "#ffffff", btn: "rgba(255,255,255,.08)", btnText: "#ffffff", outline: true,
    extras: { font: "grotesk", shape: "round", nameFont: "orbitron", nameFx: "holo", avFx: "spin", card: "glass", btnStyle: "glass", btnHover: "glow", bgFx: "hyper", frame: "space", ring: "planet", intro: "zoom", trail: "stars", cursor: "⭐", fxColor: "#a78bfa" } },
  haunted: { name: "Haunted", bg: "radial-gradient(circle at 50% 0,#2b2140,#0b0910 65%)", text: "#e9e4ff", btn: "rgba(233,228,255,.08)", btnText: "#e9e4ff", outline: true,
    extras: { font: "serif", shape: "soft", nameFont: "creepster", nameFx: "glow", nameC1: "#a3e635", nameC2: "#7c3aed", avFx: "wobble", card: "glass", btnStyle: "glass", btnHover: "shake", bgFx: "grain", fx: "halloween", fxDensity: "light", frame: "spooky", ring: "ghosts", intro: "blur", trail: "ghost", cursor: "👻", fxColor: "#a3e635" } }
};
// Everything a preset may set. Picking a preset clears these first, so nothing from the old look sticks around.
// (Your photos, banner, background image, enter screen, view counter and profile details are kept.)
export const PRESET_RESET = ["font", "shape", "fx", "fxDensity", "fxEmoji", "frame", "frameEmoji", "ring", "ringEmoji", "btnFx", "fxColor",
  "nameFont", "nameFx", "nameC1", "nameC2", "bioFx", "avShape", "avSize", "avFx", "card", "cardOp", "tilt", "btnStyle", "btnHover", "brandIcons", "align",
  "bg2", "bgAngle", "bgFx", "cursor", "cursorEmoji", "trail", "trailSize", "intro", "tabFx", "palette", "pal1", "pal2", "pal3", "palTint"];

export const DEFAULT_THEME = { preset: "midnight", font: "inter", shape: "soft", custom: null };

export function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

export function safeUrl(u) {
  let s = String(u || "").trim();
  if (!s) return "";
  if (/^mailto:/i.test(s)) return s;
  if (!/^https?:\/\//i.test(s)) {
    if (s.includes("@") && !s.includes("/") && !s.includes(" ")) return "mailto:" + s;
    s = "https://" + s;
  }
  try {
    const url = new URL(s);
    return url.protocol === "https:" || url.protocol === "http:" ? url.href : "";
  } catch {
    return "";
  }
}

export function resolveTheme(t) {
  const theme = Object.assign({}, DEFAULT_THEME, t || {});
  const base = PRESETS[theme.preset] || PRESETS.midnight;
  const c = Object.assign({}, base, theme.custom || {});
  return {
    "--p-bg": c.bg,
    "--p-text": c.text,
    "--p-btn": c.btn,
    "--p-btn-text": c.btnText,
    "--p-border": c.outline ? "2px solid " + c.btnText : "0",
    "--p-radius": SHAPES[theme.shape] || SHAPES.soft,
    "--p-font": (FONTS[theme.font] || FONTS.inter).css
  };
}

export function parseProfile(item) {
  if (!item) return null;
  const parse = (v, d) => {
    try { return v ? JSON.parse(v) : d; } catch { return d; }
  };
  return {
    _id: item._id,
    _owner: item._owner,
    username: item.username || "",
    displayName: item.displayName || "",
    bio: item.bio || "",
    avatar: item.avatar || "",
    links: parse(item.links, []),
    theme: Object.assign({}, DEFAULT_THEME, parse(item.theme, {})),
    sound: parse(item.sound, null),
    music: parse(item.music, null),
    usernameChosen: !!item.usernameChosen
  };
}

export function youtubeId(url) {
  const m = String(url || "").match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/)|youtu\.be\/|music\.youtube\.com\/watch\?(?:.*&)?v=)([\w-]{11})/);
  return m ? m[1] : "";
}

const PLAY = '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M7 4.5v15l13-7.5z"/></svg>';
const PAUSE = '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M6 4h4v16H6zM14 4h4v16h-4z"/></svg>';

function soundHtml(snd, preview) {
  if (!snd || !snd.url) return "";
  const title = snd.title ? '<div class="snd-cap">' + esc(snd.title) + "</div>" : "";
  if (snd.type === "youtube") {
    const id = youtubeId(snd.url);
    if (!id) return "";
    if (preview) {
      return '<div class="vid"><div class="snd yt"><img src="https://i.ytimg.com/vi/' + id + '/hqdefault.jpg" alt="">'
        + '<span class="yt-play">' + PLAY + "</span></div>" + title + "</div>";
    }
    // Starts on its own (muted until the visitor's first tap, which phones require for sound).
    const q = "autoplay=1&mute=1&playsinline=1&rel=0&enablejsapi=1";
    return '<div class="vid"><div class="snd yt"><iframe src="https://www.youtube-nocookie.com/embed/' + id + "?" + q + '" title="' + esc(snd.title || "Video") + '" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen loading="lazy"></iframe></div>' + title + "</div>";
  }
  const src = safeUrl(snd.url);
  if (!src) return "";
  if (snd.kind === "gif") {
    return '<div class="vid"><div class="snd gif"><img src="' + esc(src) + '" alt="' + esc(snd.title || "") + '"></div>' + title + "</div>";
  }
  if (snd.kind === "video") {
    const attrs = preview ? " muted playsinline" : " autoplay muted controls playsinline";
    return '<div class="vid"><div class="snd video"><video src="' + esc(src) + '#t=0.1" preload="' + (preview ? "metadata" : "auto") + '"' + attrs + "></video></div>" + title + "</div>";
  }
  // Older uploads: audio files keep the compact player.
  const cover = snd.cover && safeUrl(snd.cover);
  const btn = '<button type="button" class="snd-btn" aria-label="Play">' + PLAY + "</button>";
  return '<div class="snd file">' + (cover ? '<div class="snd-art"><img src="' + esc(cover) + '" alt="">' + btn + "</div>" : btn)
    + '<div class="snd-meta"><b>' + esc(snd.title || "My sound") + '</b><div class="snd-bar"><i></i></div></div>'
    + (preview ? "" : '<audio preload="none" src="' + esc(src) + '"></audio>') + "</div>";
}

/** The video player turns its sound on with the visitor's first tap anywhere on the page. */
export function wireVideo(el) {
  const yt = el.querySelector(".snd.yt iframe");
  const vid = el.querySelector(".snd.video video");
  if (!yt && !vid) return;
  let touched = false;
  if (vid) vid.addEventListener("volumechange", () => { if (vid.muted && touched) vid.dataset.userMuted = "1"; });
  const unmute = (e) => {
    if (touched) return;
    touched = true;
    document.removeEventListener("pointerdown", unmute, true);
    document.removeEventListener("keydown", unmute, true);
    // Phones won't let the page turn YouTube's sound on from outside the player: it shows as
    // unmuted but stays silent. There, leave it muted so one tap on YouTube's speaker works.
    const touch = (e && e.pointerType === "touch") || matchMedia("(pointer: coarse)").matches;
    if (yt && yt.contentWindow && !touch) {
      const send = (func) => yt.contentWindow.postMessage(JSON.stringify({ event: "command", func, args: [] }), "*");
      send("unMute");
      send("playVideo");
    }
    if (vid && !vid.dataset.userMuted) {
      vid.muted = false;
      vid.play().catch(() => {});
    }
  };
  if (vid) vid.addEventListener("volumechange", () => { if (!vid.muted && !vid.paused) window.dispatchEvent(new Event("sc-sound")); });
  if (vid) vid.addEventListener("play", () => { if (!vid.muted) window.dispatchEvent(new Event("sc-sound")); });
  window.addEventListener("sc-music", () => {
    if (vid) vid.muted = true;
    if (yt && yt.contentWindow) yt.contentWindow.postMessage(JSON.stringify({ event: "command", func: "mute", args: [] }), "*");
  });
  // With background music on, the video stays muted (one sound at a time). Visitors can still unmute it.
  if (el.querySelector(".bgm")) return;
  document.addEventListener("pointerdown", unmute, true);
  document.addEventListener("keydown", unmute, true);
}

/** Hooks up the play button of an uploaded sound on the public page. */
export function wireSound(el) {
  const box = el.querySelector(".snd.file");
  if (!box) return;
  const audio = box.querySelector("audio");
  const btn = box.querySelector(".snd-btn");
  const bar = box.querySelector(".snd-bar i");
  if (!audio || !btn) return;
  btn.addEventListener("click", () => { if (audio.paused) audio.play().catch(() => {}); else audio.pause(); });
  audio.addEventListener("play", () => { btn.innerHTML = PAUSE; btn.setAttribute("aria-label", "Pause"); window.dispatchEvent(new Event("sc-sound")); });
  window.addEventListener("sc-music", () => audio.pause());
  audio.addEventListener("pause", () => { btn.innerHTML = PLAY; btn.setAttribute("aria-label", "Play"); });
  audio.addEventListener("timeupdate", () => { if (audio.duration) bar.style.width = (audio.currentTime / audio.duration * 100) + "%"; });
  audio.addEventListener("ended", () => { bar.style.width = "0"; });
  box.querySelector(".snd-bar").addEventListener("click", (e) => {
    if (!audio.duration) return;
    const r = e.currentTarget.getBoundingClientRect();
    audio.currentTime = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * audio.duration;
  });
}

const NOTE = '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M9 3v10.6A4 4 0 1 0 11 17V7h8V3z"/></svg>';

const NOTE_OFF = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M10 15.5V7l6-1.5v7" stroke-width="1.8"/><circle cx="8.5" cy="15.5" r="1.8" fill="currentColor" stroke="none"/><circle cx="14.5" cy="13.5" r="1.8" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="10"/><path d="M4.9 4.9l14.2 14.2"/></svg>';
const NOTE_ON = '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="M9 3v10.6A4 4 0 1 0 11 17V7h8V3z"/></svg>';

function musicHtml(m, preview) {
  if (!m || !m.url) return "";
  if (m.type === "youtube" && !youtubeId(m.url)) return "";
  const title = esc(m.title || "Background music");
  return '<button type="button" class="bgm on' + (preview ? " preview" : "") + '" aria-label="Turn music off" title="' + title + '">' + NOTE_ON + "</button>";
}

export function pageBackground(theme) {
  const t = Object.assign({}, DEFAULT_THEME, theme || {});
  const base = resolveTheme(t)["--p-bg"];
  const img = t.bgImage && safeUrl(t.bgImage);
  if (!img) return base;
  const dim = t.bgDim === false ? 0 : 0.35;
  return "linear-gradient(rgba(0,0,0," + dim + "),rgba(0,0,0," + dim + ")), url(\"" + img.replace(/"/g, "%22") + "\") center / cover no-repeat, " + base;
}

let ytApi = null;
function loadYouTubeApi() {
  if (ytApi) return ytApi;
  ytApi = new Promise((resolve) => {
    if (window.YT && window.YT.Player) return resolve(window.YT);
    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => { if (prev) prev(); resolve(window.YT); };
    const s = document.createElement("script");
    s.src = "https://www.youtube.com/iframe_api";
    document.head.appendChild(s);
  });
  return ytApi;
}

/** Background music: starts on its own (muted until the first tap, which phones require for sound). */
export function wireMusic(el, m) {
  const btn = el.querySelector(".bgm");
  if (!btn || !m || !m.url) return;
  let on = true;          // what the button shows: music on or off
  let unlocked = false;   // a tap has happened, so sound is allowed
  let unlockAt = 0;
  const show = () => {
    btn.innerHTML = on ? NOTE_ON : NOTE_OFF;
    btn.classList.toggle("on", on);
    btn.setAttribute("aria-label", on ? "Turn music off" : "Turn music on");
  };
  let start, stop, unmute;
  if (m.type === "youtube") {
    const id = youtubeId(m.url);
    const holder = document.createElement("div");
    holder.className = "bgm-yt";
    const inner = document.createElement("div");
    holder.appendChild(inner);
    document.body.appendChild(holder);
    let player = null;
    loadYouTubeApi().then((YT) => {
      player = new YT.Player(inner, {
        videoId: id,
        width: 1, height: 1,
        playerVars: { autoplay: 1, mute: 1, playsinline: 1, controls: 0, loop: 1, playlist: id, rel: 0 },
        events: {
          onReady: () => {
            if (!on) return;
            if (unlocked) player.unMute();
            player.playVideo();
          }
        }
      });
    });
    start = () => { if (player && player.playVideo) { if (unlocked) player.unMute(); player.playVideo(); } };
    stop = () => { if (player && player.pauseVideo) player.pauseVideo(); };
    unmute = () => { if (player && player.unMute) { player.unMute(); player.playVideo(); } };
  } else {
    const audio = new Audio(safeUrl(m.url));
    audio.loop = true;
    audio.preload = "auto";
    audio.setAttribute("playsinline", "");
    start = () => {
      audio.muted = !unlocked;
      audio.play().catch(() => { audio.muted = true; audio.play().catch(() => {}); });
    };
    stop = () => audio.pause();
    unmute = () => { audio.muted = false; audio.play().catch(() => {}); };
    // Try with sound first; if the browser blocks it, fall back to muted until the first tap.
    audio.play().then(() => { unlocked = true; }).catch(() => { audio.muted = true; audio.play().catch(() => {}); });
  }
  show();
  if (m.type === "youtube") start();
  const firstTap = () => {
    if (unlocked) return;
    unlocked = true;
    unlockAt = Date.now();
    document.removeEventListener("pointerdown", firstTap, true);
    document.removeEventListener("keydown", firstTap, true);
    if (on) unmute();
  };
  document.addEventListener("pointerdown", firstTap, true);
  document.addEventListener("keydown", firstTap, true);
  btn.addEventListener("click", (e) => {
    e.stopPropagation();
    // The tap that unlocks sound on the button itself just turns the sound on.
    if (Date.now() - unlockAt < 500 && on) return;
    on = !on;
    if (on) { start(); window.dispatchEvent(new Event("sc-music")); } else stop();
    show();
  });
  // One sound at a time: the music pauses when the sound player or video starts, and the other way round.
  window.addEventListener("sc-sound", () => { if (on) { on = false; stop(); show(); } });
}

// Average colour around the edges of an image or video frame (for "match background").
const edgeCache = new Map();
function edgeColorOf(source, w, h) {
  const c = document.createElement("canvas");
  c.width = 48; c.height = 48;
  const g = c.getContext("2d", { willReadFrequently: true });
  g.drawImage(source, 0, 0, 48, 48);
  const d = g.getImageData(0, 0, 48, 48).data;
  let r = 0, gg = 0, b = 0, n = 0;
  for (let y = 0; y < 48; y++) for (let x = 0; x < 48; x++) {
    if (x > 1 && x < 46 && y > 1 && y < 46) continue;
    const i = (y * 48 + x) * 4;
    if (d[i + 3] < 20) continue;
    r += d[i]; gg += d[i + 1]; b += d[i + 2]; n++;
  }
  if (!n) return null;
  return [Math.round(r / n), Math.round(gg / n), Math.round(b / n)];
}
function sampleEdges(url, isVideo) {
  if (edgeCache.has(url)) return edgeCache.get(url);
  const p = new Promise((resolve) => {
    const done = (v) => resolve(v);
    setTimeout(() => done(null), 8000);
    try {
      if (isVideo) {
        const v = document.createElement("video");
        v.crossOrigin = "anonymous";
        v.muted = true;
        v.playsInline = true;
        v.preload = "auto";
        v.src = url + "#t=0.1";
        v.addEventListener("loadeddata", () => { try { done(edgeColorOf(v)); } catch { done(null); } }, { once: true });
        v.addEventListener("error", () => done(null), { once: true });
      } else {
        const img = new Image();
        img.crossOrigin = "anonymous";
        img.onload = () => { try { done(edgeColorOf(img)); } catch { done(null); } };
        img.onerror = () => done(null);
        img.src = url;
      }
    } catch { done(null); }
  });
  edgeCache.set(url, p);
  return p;
}
function matchSource(snd) {
  if (!snd || !snd.url || !snd.matchBg) return null;
  if (snd.type === "youtube") { const id = youtubeId(snd.url); return id ? { url: "https://i.ytimg.com/vi/" + id + "/mqdefault.jpg", video: false } : null; }
  const u = safeUrl(snd.url);
  if (!u) return null;
  return { url: u, video: snd.kind === "video" };
}
// "TV backlight": a big blurred live copy of the GIF/video sits behind the page, so every part of
// the background glows with the colours of the picture as it plays.
function applyBacklight(el, snd) {
  const old = el.querySelector(":scope > .ambi");
  if (old) old.remove();
  if (el._ambiStop) { el._ambiStop(); el._ambiStop = null; }
  if (!snd || !snd.url || !snd.matchBg) { el.classList.remove("has-ambi"); return; }
  const layer = document.createElement("div");
  layer.className = "ambi" + (el.id === "page" ? " fixed" : "");
  layer.setAttribute("aria-hidden", "true");
  if (snd.type === "youtube") {
    const id = youtubeId(snd.url);
    if (!id) return;
    const img = document.createElement("img");
    img.src = "https://i.ytimg.com/vi/" + id + "/hqdefault.jpg";
    img.alt = "";
    layer.appendChild(img);
  } else if (snd.kind === "gif") {
    const img = document.createElement("img");
    img.src = safeUrl(snd.url);
    img.alt = "";
    layer.appendChild(img);
  } else if (snd.kind === "video") {
    const cv = document.createElement("canvas");
    cv.width = 64; cv.height = 36;
    layer.appendChild(cv);
    const g = cv.getContext("2d");
    let raf = 0, alive = true;
    const tick = () => {
      if (!alive) return;
      const v = el.querySelector(".snd.video video");
      if (v && v.readyState >= 2) { try { g.drawImage(v, 0, 0, cv.width, cv.height); } catch {} }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    el._ambiStop = () => { alive = false; cancelAnimationFrame(raf); };
  } else {
    return;
  }
  el.classList.add("has-ambi");
  el.insertBefore(layer, el.firstChild);
}


// ---- Decorations: falling effects, frames around the page, banner, picture ring, button animation.
const X = (name, icon, group, extra) => Object.assign({ name, icon, group }, extra || {});
export const FX_GROUPS = ["Weather & sky", "Nature", "Party & love", "Money & bling", "Food", "Gaming & tech", "Animals", "Holidays", "Make your own"];
export const FX = {
  none: X("None", "", "Weather & sky"),
  snow: X("Snow", "❄️", "Weather & sky", { chars: ["❄︎", "❅", "❆"], cls: "snow" }),
  blizzard: X("Blizzard", "🌨️", "Weather & sky", { chars: ["❄︎", "❅", "•"], cls: "snow", speed: 2.2, sway: 3.5 }),
  rain: X("Rain", "🌧️", "Weather & sky", { kind: "rain" }),
  storm: X("Thunderstorm", "⛈️", "Weather & sky", { kind: "rain", cls: "storm", speed: 1.3 }),
  hail: X("Hail", "🧊", "Weather & sky", { kind: "hail", speed: 3 }),
  starry: X("Starry night", "🌃", "Weather & sky", { kind: "twinkle", still: true }),
  meteors: X("Shooting stars", "🌠", "Weather & sky", { kind: "meteor", speed: 4, max: 8 }),
  stars: X("Stars", "⭐", "Weather & sky", { chars: ["⭐", "✨", "🌟"] }),
  drops: X("Water drops", "💧", "Weather & sky", { chars: ["💧"], speed: 1.6 }),
  bubbles: X("Bubbles", "🫧", "Weather & sky", { kind: "bubble", up: true }),
  weed: X("Green leaves", "🍃", "Nature", { kind: "weed", sway: 1.4 }),
  sakura: X("Cherry petals", "🌸", "Nature", { chars: ["🌸", "🌸", "💮"] }),
  leaves: X("Autumn leaves", "🍂", "Nature", { chars: ["🍂", "🍁", "🍃"] }),
  roses: X("Rose petals", "🌹", "Nature", { chars: ["🌹", "🥀", "🌹"] }),
  clovers: X("Lucky clovers", "🍀", "Nature", { chars: ["🍀", "☘️"] }),
  feathers: X("Feathers", "🪶", "Nature", { chars: ["🪶"], speed: 0.6, sway: 2.5 }),
  fireflies: X("Fireflies", "✨", "Nature", { kind: "firefly", up: true, speed: 0.45, sway: 2.5 }),
  embers: X("Embers", "🔥", "Nature", { kind: "ember", up: true }),
  ash: X("Ash", "🌫️", "Nature", { kind: "ash", speed: 0.6, sway: 2 }),
  hearts: X("Hearts", "💖", "Party & love", { chars: ["💖", "💗", "💕", "❤️"] }),
  confetti: X("Confetti", "🎉", "Party & love", { kind: "confetti" }),
  balloons: X("Balloons", "🎈", "Party & love", { chars: ["🎈"], up: true, speed: 0.8 }),
  party: X("Party time", "🥳", "Party & love", { chars: ["🎉", "🥳", "🎊", "🪩"] }),
  letters: X("Love letters", "💌", "Party & love", { chars: ["💌", "💘", "💝"] }),
  kisses: X("Kisses", "💋", "Party & love", { chars: ["💋", "😘"] }),
  glitter: X("Glitter", "🪩", "Party & love", { kind: "glitter", speed: 0.7 }),
  money: X("Money", "💸", "Money & bling", { chars: ["💸", "💵", "💰"] }),
  coins: X("Gold coins", "🪙", "Money & bling", { chars: ["🪙"], speed: 1.4 }),
  diamonds: X("Diamonds", "💎", "Money & bling", { chars: ["💎"] }),
  crowns: X("Crowns", "👑", "Money & bling", { chars: ["👑"] }),
  pizza: X("Pizza", "🍕", "Food", { chars: ["🍕"] }),
  donuts: X("Donuts", "🍩", "Food", { chars: ["🍩"] }),
  candy: X("Candy", "🍭", "Food", { chars: ["🍬", "🍭", "🍫"] }),
  fruit: X("Fruit", "🍓", "Food", { chars: ["🍓", "🍉", "🍒", "🍊"] }),
  fastfood: X("Fast food", "🍔", "Food", { chars: ["🍔", "🍟", "🌭"] }),
  cookies: X("Cookies", "🍪", "Food", { chars: ["🍪"] }),
  matrix: X("Matrix code", "💾", "Gaming & tech", { kind: "matrix", speed: 1.6 }),
  pixels: X("8-bit pixels", "🟪", "Gaming & tech", { kind: "pixel", steps: true }),
  controllers: X("Controllers", "🎮", "Gaming & tech", { chars: ["🎮", "🕹️"] }),
  aliens: X("Aliens", "👾", "Gaming & tech", { chars: ["👾", "👽", "🛸"] }),
  rockets: X("Rockets", "🚀", "Gaming & tech", { chars: ["🚀"], up: true, speed: 1.5, sway: 0.3 }),
  lightning: X("Lightning", "⚡", "Gaming & tech", { chars: ["⚡"], speed: 1.8 }),
  flames: X("Fire", "🔥", "Gaming & tech", { chars: ["🔥"], up: true }),
  skulls: X("Skulls", "💀", "Gaming & tech", { chars: ["💀", "☠️"] }),
  eyes: X("Eyes", "👀", "Gaming & tech", { chars: ["👀"] }),
  sports: X("Sports balls", "⚽", "Gaming & tech", { chars: ["⚽", "🏀", "🏈", "⚾"] }),
  cats: X("Cats", "🐱", "Animals", { chars: ["🐱", "😺", "🐈"] }),
  dogs: X("Dogs", "🐶", "Animals", { chars: ["🐶", "🐕", "🦴"] }),
  butterflies: X("Butterflies", "🦋", "Animals", { chars: ["🦋"], up: true, speed: 0.7, sway: 3 }),
  bees: X("Bees", "🐝", "Animals", { chars: ["🐝", "🌼"], sway: 2.5 }),
  ducks: X("Ducklings", "🐤", "Animals", { chars: ["🐤", "🐥"] }),
  halloween: X("Halloween", "🎃", "Holidays", { chars: ["🎃", "👻", "🦇", "🍬"] }),
  christmas: X("Christmas", "🎄", "Holidays", { chars: ["🎄", "🎁", "⭐", "❄️"] }),
  easter: X("Easter", "🐣", "Holidays", { chars: ["🥚", "🐣", "🐰", "🌷"] }),
  thanksgiving: X("Thanksgiving", "🦃", "Holidays", { chars: ["🦃", "🍂", "🥧"] }),
  newyear: X("New Year", "🎆", "Holidays", { chars: ["🎆", "🥂", "✨", "🎇"] }),
  custom: X("Your emoji", "😀", "Make your own")
};
const F = (name, icon, group, extra) => Object.assign({ name, icon, group }, extra || {});
export const FRAME_GROUPS = ["Classic", "Glow & tech", "Retro", "Scenes", "Cute & fun", "Spooky & seasonal", "Make your own"];
export const FRAMES = {
  none: F("None", "", "Classic"),
  gold: F("Gold museum", "🖼️", "Classic"),
  wood: F("Wooden", "🪵", "Classic"),
  polaroid: F("Polaroid", "📸", "Classic", { pad: "b" }),
  film: F("Film strip", "🎞️", "Classic", { pad: "x" }),
  sketch: F("Hand-drawn", "✏️", "Classic"),
  stitched: F("Stitched", "🧵", "Classic"),
  royal: F("Royal", "👑", "Classic", { corner: ["💎", "✨", "💎"] }),
  neon: F("Neon", "💡", "Glow & tech"),
  rainbow: F("Rainbow", "🌈", "Glow & tech"),
  aurora: F("Aurora", "🌌", "Glow & tech", { under: true }),
  glitch: F("Glitch", "👾", "Glow & tech"),
  cyber: F("Cyberpunk", "🦾", "Glow & tech"),
  matrix: F("Matrix code", "💾", "Glow & tech"),
  lightning: F("Lightning", "⚡", "Glow & tech", { corner: ["⚡", "✨", "⚡"] }),
  gamer: F("Gamer", "🎮", "Glow & tech"),
  hud: F("Game HUD", "🕹️", "Retro"),
  win98: F("Retro window", "🪟", "Retro", { pad: "t" }),
  terminal: F("Terminal", "💻", "Retro", { pad: "t" }),
  vhs: F("VHS tape", "📼", "Retro"),
  camera: F("Camcorder", "🎥", "Retro"),
  tv: F("Old TV", "📺", "Retro"),
  marquee: F("Marquee lights", "🎭", "Retro"),
  comic: F("Comic book", "💥", "Retro"),
  ocean: F("Ocean waves", "🌊", "Scenes", { pad: "b" }),
  underwater: F("Under the sea", "🐠", "Scenes", { under: true, top: ["🫧", "🫧", "🫧"], bottom: ["🪸", "🐚", "🪸"], fly: ["🐠", "🐟", "🐡"] }),
  city: F("City at night", "🌃", "Scenes", { pad: "b" }),
  mountains: F("Mountains", "🏔️", "Scenes", { pad: "b", fly: ["🦅"] }),
  garden: F("Garden", "🌷", "Scenes", { pad: "b", row: ["🌷", "🌻", "🌼", "🌱", "🌷", "🌸", "🌻", "🌿", "🌼"], fly: ["🦋", "🐝"] }),
  clouds: F("Clouds", "☁️", "Scenes", { clouds: true }),
  space: F("Outer space", "🪐", "Scenes", { corner: ["🪐", "⭐", "🌙"], fly: ["🚀", "🛸"] }),
  flames: F("Flames", "🔥", "Scenes"),
  smoke: F("Smoke haze", "💨", "Scenes", { under: true }),
  sparkle: F("Sparkles", "✨", "Cute & fun", { corner: ["✨", "⭐", "✨"] }),
  flowers: F("Flowers", "🌸", "Cute & fun", { corner: ["🌸", "🌿", "🌺"] }),
  hearts: F("Hearts", "💖", "Cute & fun", { corner: ["💖", "💕", "💗"] }),
  kawaii: F("Kawaii", "🎀", "Cute & fun", { corner: ["🎀", "⭐", "🌸"] }),
  money: F("Rich", "💰", "Cute & fun", { corner: ["💰", "💎", "💸"], fly: ["💸"] }),
  caution: F("Caution tape", "🚧", "Cute & fun", { pad: "b" }),
  candy: F("Candy cane", "🍬", "Spooky & seasonal"),
  lights: F("String lights", "🎄", "Spooky & seasonal"),
  ice: F("Frozen", "🧊", "Spooky & seasonal", { under: true, corner: ["❄️", "✨", "❄️"] }),
  spooky: F("Spooky", "🎃", "Spooky & seasonal", { under: true, top: ["🕸️", "🕷️", "🕸️"], bottom: ["🎃", "👻", "🎃"], fly: ["🦇", "🦇"] }),
  custom: F("Your emoji", "😀", "Make your own")
};
const D = (name, icon, group, extra) => Object.assign({ name, icon, group }, extra || {});
export const RING_GROUPS = ["Rings & glows", "Orbits", "Ears & horns", "Hats & crowns", "Pets on your head", "Floating", "Fun extras", "Make your own"];
export const RINGS = {
  none: D("None", "", "Rings & glows"),
  glow: D("Glow", "🟣", "Rings & glows"),
  rainbow: D("Rainbow", "🌈", "Rings & glows"),
  pulse: D("Pulse", "📡", "Rings & glows"),
  neon2: D("Double neon", "💡", "Rings & glows"),
  loading: D("Loading", "🔄", "Rings & glows", { back: '<i class="spinr"></i>' }),
  fire: D("On fire", "🔥", "Rings & glows", { arc: { c: ["🔥"], n: 9, from: 100, to: 260, r: 50, size: 20, flick: true } }),
  electric: D("Electric", "⚡", "Rings & glows", { arc: { c: ["⚡"], n: 6, from: 0, to: 300, r: 50, size: 18, out: true, flick: true } }),
  portal: D("Portal", "🌀", "Rings & glows", { back: '<i class="portal"></i>' }),
  forcefield: D("Force field", "🛡️", "Rings & glows", { front: '<i class="bubble"></i>' }),
  vinyl: D("Vinyl record", "💿", "Rings & glows", { back: '<i class="vinyl"></i>' }),
  glitch: D("Glitch", "👾", "Rings & glows"),
  galaxy: D("Galaxy", "🌌", "Orbits", { orbit: ["⭐", "✨", "🌟", "✨"], dur: 9 }),
  sparkles: D("Sparkles", "✨", "Orbits", { orbit: ["✨", "✨", "✨"], dur: 6 }),
  hearts: D("Hearts", "💕", "Orbits", { orbit: ["💖", "💕", "💗", "💞"], dur: 8 }),
  planet: D("Planet ring", "🪐", "Orbits", { back: '<i class="saturn back"></i>', front: '<i class="saturn front"></i>' }),
  dizzy: D("Dizzy", "💫", "Orbits", { dizzy: ["💫", "⭐", "💫"] }),
  ghosts: D("Ghosts", "👻", "Orbits", { orbit: ["👻", "👻", "👻"], dur: 10 }),
  snow: D("Snowflakes", "❄️", "Orbits", { orbit: ["❄️", "❄️", "❄️", "❄️"], dur: 12 }),
  leafcrown: D("Leaf crown", "🍃", "Ears & horns", { arc: { c: ["🍃", "🌿", "🍃", "🌿", "🍃", "🌿", "🍃"], n: 7, from: -80, to: 80, r: 44, size: 18, out: true } }),
  smoke: D("Smoke", "💨", "Floating", { float: ["💨", "💨", "💨"] }),
  flowers: D("Flower crown", "🌸", "Ears & horns", { arc: { c: ["🌸", "🌿", "🌼", "🌺", "🌿", "🌸", "🌼"], n: 7, from: -75, to: 75, r: 44, size: 18, out: true } }),
  catears: D("Cat ears", "🐱", "Ears & horns", { svg: '<path class="c" d="M8 30 L10 -12 L40 4 Z"/><path class="pk" d="M15 23 L15 -2 L32 6 Z"/><path class="c" d="M92 30 L90 -12 L60 4 Z"/><path class="pk" d="M85 23 L85 -2 L68 6 Z"/>' }),
  bunny: D("Bunny ears", "🐰", "Ears & horns", { svg: '<g class="ear l"><ellipse cx="36" cy="-16" rx="8" ry="24" fill="#f4f4f6"/><ellipse cx="36" cy="-14" rx="4" ry="16" fill="#ffb6d1"/></g><g class="ear r"><ellipse cx="64" cy="-16" rx="8" ry="24" fill="#f4f4f6"/><ellipse cx="64" cy="-14" rx="4" ry="16" fill="#ffb6d1"/></g>' }),
  horns: D("Devil horns", "😈", "Ears & horns", { svg: '<defs><linearGradient id="lhHorn" x1="0" y1="1" x2="0" y2="0"><stop stop-color="#8b0000"/><stop offset="1" stop-color="#ff3b3b"/></linearGradient></defs><path fill="url(#lhHorn)" d="M22 20 Q6 4 14 -16 Q24 4 42 8 Z"/><path fill="url(#lhHorn)" d="M78 20 Q94 4 86 -16 Q76 4 58 8 Z"/>' }),
  halo: D("Angel halo", "😇", "Ears & horns", { svg: '<ellipse class="halo" cx="50" cy="-14" rx="26" ry="7"/>', cls: "bob" }),
  unicorn: D("Unicorn horn", "🦄", "Ears & horns", { svg: '<defs><linearGradient id="lhUni" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fff6b0"/><stop offset=".5" stop-color="#ffb3e6"/><stop offset="1" stop-color="#b3d4ff"/></linearGradient></defs><path fill="url(#lhUni)" d="M42 8 L50 -32 L58 8 Z"/><path d="M44 -2 L56 -6 M46 -12 L54 -15 M47.5 -21 L52.5 -23" stroke="#fff" stroke-width="1.5"/>' }),
  alien: D("Alien antennae", "👽", "Ears & horns", { svg: '<g class="ant l"><path d="M38 6 L28 -18" stroke="#7CFC00" stroke-width="2.5" stroke-linecap="round"/><circle cx="28" cy="-20" r="5" fill="#7CFC00"/></g><g class="ant r"><path d="M62 6 L72 -18" stroke="#7CFC00" stroke-width="2.5" stroke-linecap="round"/><circle cx="72" cy="-20" r="5" fill="#7CFC00"/></g>' }),
  headphones: D("Headphones", "🎧", "Ears & horns", { svg: '<path d="M3 58 Q3 -10 50 -10 Q97 -10 97 58" fill="none" stroke="#1d1d22" stroke-width="6" stroke-linecap="round"/><rect x="-6" y="42" width="17" height="30" rx="8" fill="#1d1d22"/><rect x="89" y="42" width="17" height="30" rx="8" fill="#1d1d22"/><rect x="-2" y="48" width="4" height="18" rx="2" class="acc"/><rect x="98" y="48" width="4" height="18" rx="2" class="acc"/>' }),
  crown: D("Crown", "👑", "Hats & crowns", { top: { e: "👑", size: 40, y: -8, rot: -12, x: 40 } }),
  tophat: D("Top hat", "🎩", "Hats & crowns", { top: { e: "🎩", size: 46, y: -14, rot: 10, x: 58 } }),
  cap: D("Cap", "🧢", "Hats & crowns", { top: { e: "🧢", size: 44, y: -8, rot: -14, x: 44 } }),
  grad: D("Graduation", "🎓", "Hats & crowns", { top: { e: "🎓", size: 46, y: -12, rot: 8, x: 54 } }),
  santa: D("Santa hat", "🎅", "Hats & crowns", { svg: '<path fill="#d62828" d="M18 6 Q28 -36 64 -32 Q88 -28 100 -6 L92 -2 Q82 -18 80 6 Z"/><rect x="12" y="0" width="76" height="13" rx="6.5" fill="#fff"/><circle cx="97" cy="-1" r="7" fill="#fff"/>' }),
  witch: D("Witch hat", "🧙", "Hats & crowns", { svg: '<path fill="#3a1d5c" d="M30 2 L60 -52 L70 2 Z"/><rect x="31" y="-8" width="38" height="7" fill="#f4a261"/><ellipse cx="50" cy="4" rx="42" ry="8" fill="#2a1244"/>' }),
  cat: D("Cat", "🐈", "Pets on your head", { top: { e: "🐈", size: 38, y: -6, rot: 0, x: 50, bob: true } }),
  frog: D("Frog", "🐸", "Pets on your head", { top: { e: "🐸", size: 34, y: -4, rot: 0, x: 50, bob: true } }),
  duck: D("Duckie", "🦆", "Pets on your head", { top: { e: "🦆", size: 36, y: -6, rot: 0, x: 52, bob: true } }),
  bird: D("Birdie", "🐦", "Pets on your head", { top: { e: "🐦", size: 32, y: -4, rot: 0, x: 58, bob: true } }),
  spider: D("Hanging spider", "🕷️", "Pets on your head", { front: '<i class="spider"><b>🕷️</b></i>' }),
  music: D("Music notes", "🎵", "Floating", { float: ["🎵", "🎶", "🎵"] }),
  zzz: D("Sleepy", "💤", "Floating", { float: ["💤", "💤"] }),
  love: D("In love", "💗", "Floating", { float: ["💗", "💖", "💕"] }),
  cash: D("Cash", "💸", "Floating", { float: ["💸", "💵", "💸"] }),
  petals: D("Petals", "🌸", "Floating", { fall: ["🌸", "🌸", "💮"] }),
  rain: D("Rain cloud", "🌧️", "Floating", { front: '<b class="cloud1">☁️</b><i class="drop" style="left:40%"></i><i class="drop" style="left:52%;animation-delay:-.3s"></i><i class="drop" style="left:62%;animation-delay:-.6s"></i>' }),
  live: D("LIVE badge", "🔴", "Fun extras", { front: '<b class="badge live"><i></i>LIVE</b>' }),
  level: D("Level 99", "⭐", "Fun extras", { front: '<b class="badge lvl">LV 99</b>' }),
  gg: D("GG bubble", "💬", "Fun extras", { front: '<b class="speech">gg!</b>' }),
  shades: D("Shades", "🕶️", "Fun extras", { top: { e: "🕶️", size: 46, y: 36, rot: 0, x: 50 } }),
  idea: D("Big idea", "💡", "Fun extras", { top: { e: "💡", size: 30, y: -10, rot: 0, x: 76, bob: true } }),
  thinking: D("Thinking", "💭", "Fun extras", { top: { e: "💭", size: 32, y: -6, rot: 0, x: 84, bob: true } }),
  angry: D("Angry", "💢", "Fun extras", { top: { e: "💢", size: 28, y: 2, rot: 0, x: 84, pop: true } }),
  custom: D("Your emoji", "😀", "Make your own")
};
// Frames and decorations with no motion (everything else animates). Used to split the lists.
export const STATIC_FRAMES = new Set(["none", "gold", "wood", "polaroid", "stitched", "cyber", "win98", "city"]);
export const STATIC_RINGS = new Set(["none", "glow", "neon2", "planet", "leafcrown", "flowers", "catears", "horns", "unicorn", "headphones", "crown", "tophat", "cap", "grad", "santa", "witch", "level", "shades"]);
export const BTNFX = { none: "None", shine: "Shine", pulse: "Pulse", float: "Wave", pop: "Pop in" };
const DENSITY = { light: 12, normal: 22, heavy: 40 };
const CONFETTI = ["#ff4d6d", "#ffd23f", "#3ec1d3", "#7c5cff", "#2ee59d", "#ff8c42"];

function graphemes(str) {
  const s = String(str || "").trim().slice(0, 24);
  if (!s) return [];
  try { return Array.from(new Intl.Segmenter().segment(s), (x) => x.segment).filter((g) => g.trim()); }
  catch { return Array.from(s).filter((g) => g.trim()); }
}
const rnd = (a, b) => a + Math.random() * (b - a);

function fxHtml(t) {
  const fx = FX[t.fx];
  if (!fx || t.fx === "none") return "";
  const COLS = paletteOf(t) || CONFETTI;
  const chars = t.fx === "custom" ? graphemes(t.fxEmoji) : fx.chars;
  if (!fx.kind && (!chars || !chars.length)) return "";
  let n = DENSITY[t.fxDensity] || DENSITY.normal;
  if (fx.max) n = Math.min(n, fx.max);
  if (fx.still) n = Math.round(n * 1.8);
  const sp = fx.speed || 1, swm = fx.sway || 1;
  const glyphs = "01アカサタナハマヤラワｦｱｳｴｵ";
  let out = "";
  for (let i = 0; i < n; i++) {
    const rain = fx.kind === "rain";
    const dur = (rain ? rnd(0.7, 1.3) : rnd(7, 15)) / sp;
    let st = "left:" + rnd(-2, 98).toFixed(1) + "%;--d:" + dur.toFixed(2) + "s;--dl:-" + rnd(0, dur).toFixed(2) + "s;--s:" + (rain ? 1 : rnd(0.65, 1.35)).toFixed(2)
      + ";--sw:" + (rnd(3, 6) / Math.max(1, swm * 0.6)).toFixed(1) + "s;--sx:" + (rnd(10, 40) * swm).toFixed(0) + "px;--r:" + (Math.random() < 0.5 ? -1 : 1) * Math.round(rnd(120, 360)) + "deg";
    if (fx.still) st += ";top:" + rnd(2, 96).toFixed(1) + "%";
    let inner;
    if (fx.kind === "confetti") inner = '<span class="cf" style="background:' + COLS[i % COLS.length] + '"></span>';
    else if (fx.kind === "pixel") inner = '<span class="pixel" style="background:' + COLS[i % COLS.length] + '"></span>';
    else if (fx.kind === "matrix") { let g = ""; for (let j = 0; j < 9; j++) g += glyphs[(i * 5 + j * 7) % glyphs.length]; inner = '<span class="matrix">' + g + "</span>"; }
    else if (fx.kind) inner = '<span class="' + fx.kind + '"></span>';
    else inner = "<span>" + esc(chars[i % chars.length]) + "</span>";
    out += '<i style="' + st + '">' + inner + "</i>";
  }
  return '<div class="fx fx-' + esc(t.fx) + (fx.up ? " up" : "") + (fx.still ? " still" : "") + (fx.steps ? " steps" : "") + (fx.cls ? " " + fx.cls : "") + '" aria-hidden="true">' + out + "</div>";
}

function frameHtml(t) {
  const f = FRAMES[t.frame];
  if (!f || t.frame === "none") return "";
  const k = t.frame;
  let inner = "";
  const top = k === "custom" ? graphemes(t.frameEmoji) : (f.top || f.corner);
  const bottom = k === "custom" ? top : (f.bottom || f.corner);
  if (top && bottom) {
    if (!top.length) return "";
    const spots = [[34, 6, 6], [18, 46, 12], [20, 10, 46]];
    for (const c of ["tl", "tr", "bl", "br"]) {
      const set = c[0] === "t" ? top : bottom;
      const h = c[1] === "l" ? "left" : "right", v = c[0] === "t" ? "top" : "bottom";
      inner += '<span class="cn">' + spots.map(([sz, x, y], i) => '<b style="font-size:' + sz + "px;" + h + ":" + x + "px;" + v + ":" + y + "px;animation-delay:" + (i * 0.7 + (c === "tr" || c === "bl" ? 1.1 : 0)).toFixed(1) + 's">' + esc(set[(i + (c[1] === "r" ? 1 : 0)) % set.length]) + "</b>").join("") + "</span>";
    }
  }
  if (f.row) inner += '<div class="row">' + f.row.map((e, i) => '<b style="left:' + (i * (100 / f.row.length) + 1).toFixed(1) + "%;animation-delay:-" + (i * 0.43 % 2).toFixed(2) + 's">' + e + "</b>").join("") + "</div>";
  if (f.fly) inner += f.fly.map((e, i) => '<b class="fly" style="top:' + (18 + i * 27) + "%;animation-duration:" + (14 + i * 5) + "s;animation-delay:-" + (i * 6) + 's"><span>' + e + "</span></b>").join("");
  if (f.clouds) for (let i = 0; i < 5; i++) inner += '<b class="cloud" style="top:' + [6, 20, 2, 30, 12][i] + "px;font-size:" + [44, 30, 36, 26, 40][i] + "px;animation-duration:" + (38 + i * 9) + "s;animation-delay:-" + (i * 11) + 's">☁️</b>';
  switch (k) {
    case "flames":
      for (let i = 0; i < 9; i++) inner += '<b style="left:' + (i * 11.6 - 3).toFixed(1) + "%;animation-delay:-" + (i * 0.37 % 1.6).toFixed(2) + 's">🔥</b>';
      break;
    case "gamer":
      inner += '<span class="br tl"></span><span class="br tr"></span><span class="br bl"></span><span class="br br2"></span>';
      break;
    case "camera":
      inner += '<span class="br tl"></span><span class="br tr"></span><span class="br bl"></span><span class="br br2"></span>'
        + '<span class="tag tl"><i class="dot"></i>REC</span><span class="tag tr"><i class="bat"><i></i></i></span><span class="tag bl">4K · 60FPS</span><span class="tag br2 clock">00:00:42</span><span class="cross"></span>';
      break;
    case "vhs":
      inner += '<span class="tag tl">PLAY ▶</span><span class="tag tr">SP</span><span class="tag bl">JAN 01 \'99</span><span class="tag br2">12:00</span><span class="track"></span>';
      break;
    case "hud":
      inner += '<span class="tag tl">❤️❤️❤️🖤</span><span class="tag tr">SCORE<br>013370</span><span class="tag bl">LV 7 <i class="xp"><i></i></i></span><span class="tag br2">🪙 x99</span>';
      break;
    case "win98":
      inner += '<div class="bar"><span>my_links.exe</span><i>_</i><i>□</i><i>✕</i></div>';
      break;
    case "terminal":
      inner += '<div class="bar"><i></i><i></i><i></i><span>~/links — zsh</span></div><span class="cur">$ <u>_</u></span>';
      break;
    case "cyber":
      inner += '<span class="tag tl">// SYS.ONLINE</span><span class="tag br2">NET_LINK 98%</span>';
      break;
    case "comic":
      inner += '<span class="burst b1">POW!</span><span class="burst b2">WOW!</span>';
      break;
    case "polaroid":
      inner += '<span class="cap">my links ♡</span>';
      break;
    case "royal":
      inner += '<span class="crown">👑</span>';
      break;
    case "marquee":
      inner += '<i class="e t"></i><i class="e b"></i><i class="e l"></i><i class="e r"></i>';
      break;
    case "film":
      inner += '<i class="sprk l"></i><i class="sprk r"></i>';
      break;
    case "matrix": {
      const glyphs = "01アカサタナハマヤラワ01ｦｱｳｴｵ10";
      for (let i = 0; i < 6; i++) {
        let txt = "";
        for (let j = 0; j < 30; j++) txt += glyphs[(i * 7 + j * 13) % glyphs.length];
        const side = i % 2, n = Math.floor(i / 2);
        const left = side ? "auto" : (1 + n * 6) + "%", right = side ? (1 + n * 6) + "%" : "auto";
        inner += '<b class="col" style="left:' + left + ";right:" + right + ";animation-duration:" + (5 + (i % 3) * 2) + "s;animation-delay:-" + i * 1.3 + 's">' + txt + "</b>";
      }
      break;
    }
    case "ocean":
      inner += '<svg class="wave w1" viewBox="0 0 1200 80" preserveAspectRatio="none"><path d="M0 40 Q150 5 300 40 T600 40 T900 40 T1200 40 V80 H0Z"/></svg>'
        + '<svg class="wave w2" viewBox="0 0 1200 80" preserveAspectRatio="none"><path d="M0 45 Q150 15 300 45 T600 45 T900 45 T1200 45 V80 H0Z"/></svg><b class="boat">⛵</b>';
      break;
    case "city": {
      let r = "", x = 0, i = 0;
      while (x < 400) { const w = 14 + (i * 37 % 22), h = 30 + (i * 53 % 60); r += '<rect x="' + x + '" y="' + (100 - h) + '" width="' + w + '" height="' + h + '"/>'; x += w + (i % 3 === 0 ? 2 : 0); i++; }
      inner += '<svg class="city" viewBox="0 0 400 100" preserveAspectRatio="none"><defs><pattern id="lhWin" width="6" height="8" patternUnits="userSpaceOnUse"><rect x="1.5" y="2" width="2" height="3" fill="#ffd76a"/></pattern></defs><g fill="#0b0b1a">' + r + '</g><g fill="url(#lhWin)" opacity=".55">' + r + '</g></svg><b class="moon">🌙</b>';
      break;
    }
    case "mountains":
      inner += '<svg class="mtn" viewBox="0 0 400 100" preserveAspectRatio="none"><path class="m1" d="M0 100 L0 60 L40 30 L80 55 L130 15 L180 50 L230 25 L290 60 L340 20 L400 50 L400 100Z"/><path class="m2" d="M0 100 L0 75 L60 50 L110 80 L170 45 L240 85 L300 55 L360 80 L400 65 L400 100Z"/></svg>';
      break;
    case "lights": {
      const cols = ["#ff4d4d", "#ffd23f", "#2ee59d", "#3ec1d3", "#ff7ad9"];
      let pts = "", bulbs = "";
      for (let i = 0; i <= 12; i++) {
        const x = i * (100 / 12), y = 8 + Math.abs(Math.sin(i * Math.PI / 2)) * 16;
        pts += x.toFixed(1) + "," + y.toFixed(1) + " ";
        if (i > 0 && i < 12) bulbs += '<i style="left:' + x.toFixed(1) + "%;top:" + (y + 2).toFixed(0) + "px;--c:" + cols[i % cols.length] + ";animation-delay:" + (i % 3) * 0.6 + 's"></i>';
      }
      inner += '<svg class="wire" viewBox="0 0 100 40" preserveAspectRatio="none"><polyline points="' + pts.trim() + '"/></svg>' + bulbs;
      break;
    }
    case "smoke":
      for (let i = 0; i < 8; i++) inner += '<i class="puff" style="left:' + (i * 13 - 6) + "%;animation-delay:-" + (i * 1.7).toFixed(1) + "s;animation-duration:" + (11 + (i % 3) * 3) + 's"></i>';
      break;
    case "caution":
      inner += '<div class="tape t1"><span>' + "CAUTION ⚠ ".repeat(12) + '</span></div><div class="tape t2"><span>' + "DO NOT CROSS ⚠ ".repeat(10) + "</span></div>";
      break;
  }
  return '<div class="frame fr-' + esc(k) + (f.under ? " under" : "") + '" aria-hidden="true">' + inner + "</div>";
}

// Discord-style picture decorations: pieces that sit on, orbit or pop out of the profile picture.
function decoParts(t) {
  const k = RINGS[t.ring] ? t.ring : "none";
  const d = RINGS[k];
  let back = d.back || "", front = d.front || "";
  const C = 66; // centre of the 132px decoration box
  const at = (deg, r) => [C + r * Math.sin(deg * Math.PI / 180), C - r * Math.cos(deg * Math.PI / 180)];
  const orbit = k === "custom" ? graphemes(t.ringEmoji) : d.orbit;
  if (orbit && orbit.length) {
    const n = orbit.length < 3 ? orbit.length * 2 : orbit.length;
    let items = "";
    for (let i = 0; i < n; i++) items += '<b style="--a:' + (i * 360 / n).toFixed(0) + 'deg"><span style="animation-duration:' + (d.dur || 9) + 's">' + esc(orbit[i % orbit.length]) + "</span></b>";
    front += '<div class="orb" style="animation-duration:' + (d.dur || 9) + 's">' + items + "</div>";
  }
  if (d.arc) {
    const a = d.arc;
    for (let i = 0; i < a.n; i++) {
      const deg = a.from + (a.to - a.from) * (a.n === 1 ? 0.5 : i / (a.n - 1));
      const [x, y] = at(deg, a.r);
      front += '<b class="arc' + (a.flick ? " flick" : "") + '" style="left:' + x.toFixed(1) + "px;top:" + y.toFixed(1) + "px;font-size:" + a.size + "px;--rot:" + (a.out ? deg : 0).toFixed(0) + "deg;animation-delay:-" + (i * 0.23).toFixed(2) + 's">' + a.c[i % a.c.length] + "</b>";
    }
  }
  if (d.top) {
    const p = d.top;
    front += '<b class="topper' + (p.bob ? " bob" : "") + (p.pop ? " pop" : "") + '" style="left:' + (22 + p.x * 0.88).toFixed(1) + "px;top:" + (22 + p.y * 0.88).toFixed(1) + "px;font-size:" + p.size + "px;--rot:" + p.rot + 'deg">' + p.e + "</b>";
  }
  if (d.svg) front += '<svg class="dsvg' + (d.cls ? " " + d.cls : "") + '" viewBox="0 0 100 100" aria-hidden="true">' + d.svg + "</svg>";
  if (d.float) front += d.float.map((e, i) => '<b class="flt" style="left:' + (58 + i * 14) + "%;animation-delay:-" + (i * 1.1).toFixed(1) + 's">' + e + "</b>").join("");
  if (d.fall) for (let i = 0; i < 6; i++) front += '<b class="fl" style="left:' + (8 + i * 16) + "%;animation-delay:-" + (i * 0.9).toFixed(1) + 's">' + d.fall[i % d.fall.length] + "</b>";
  if (d.dizzy) front += d.dizzy.map((e, i) => '<b class="dz" style="animation-delay:-' + (i * 0.8).toFixed(1) + 's">' + e + "</b>").join("");
  return { k, back, front };
}
function avatarHtml(av, t) {
  const { k, back, front } = decoParts(t || {});
  return '<div class="avw" data-deco="' + k + '">' + (back ? '<div class="decb" aria-hidden="true">' + back + "</div>" : "") + av
    + (front ? '<div class="dec" aria-hidden="true">' + front + "</div>" : "") + "</div>";
}

function applyDecor(el, p, preview) {
  const t = Object.assign({}, DEFAULT_THEME, p.theme || {});
  el.dataset.ring = RINGS[t.ring] ? t.ring : "none";
  el.dataset.btnfx = BTNFX[t.btnFx] ? t.btnFx : "none";
  el.style.setProperty("--fxc", /^#[0-9a-f]{6}$/i.test(t.fxColor || "") ? t.fxColor : "#a78bfa");
  const fixed = el.id === "page" && !preview;
  const banner = t.banner && safeUrl(t.banner);
  el.classList.toggle("has-banner", !!banner);
  const fr0 = FRAMES[t.frame];
  el.dataset.fpad = fr0 && fr0.pad ? fr0.pad : "";
  let html = "";
  if (banner) html += '<div class="banner" aria-hidden="true" style="background-image:url(&quot;' + esc(banner.replace(/"/g, "%22")) + '&quot;)"></div>';
  const fx = fxHtml(t), fr = frameHtml(t);
  const wrap = (h) => (fixed ? h.replace(/^<div class="(fx|frame)/, '<div class="$1 fixed') : h);
  html += (fx ? wrap(fx) : "") + (fr ? wrap(fr) : "");
  if (html) el.insertAdjacentHTML("afterbegin", html);
  el.querySelectorAll(".links .lk").forEach((a, i) => a.style.setProperty("--i", i));
}

// Pulls the account name out of a link, e.g. https://tiktok.com/@spazzy -> @spazzy. Empty when there isn't one.
export function handleFromUrl(type, url) {
  const raw = String(url || "").trim();
  if (!raw) return "";
  if (type === "email" || /^mailto:/i.test(raw)) return raw.replace(/^mailto:/i, "").split("?")[0];
  let u;
  try { u = new URL(/^[a-z]+:\/\//i.test(raw) ? raw : "https://" + raw); } catch { return ""; }
  const host = u.hostname.replace(/^www\./, "");
  if (type === "link" || !PLATFORMS[type]) return host + (u.pathname.length > 1 ? u.pathname.replace(/\/$/, "") : "");
  const skip = new Set(["add", "u", "user", "users", "in", "id", "c", "channel", "profile", "profiles", "artist", "invite"]);
  const segs = u.pathname.split("/").map((x) => decodeURIComponent(x)).filter(Boolean).filter((x) => !skip.has(x.toLowerCase()));
  let name = segs[0] || "";
  if (type === "discord") return name ? (host.includes("discord.gg") ? "discord.gg/" : "") + name : "";
  if (type === "cashapp") return name ? "$" + name.replace(/^\$/, "") : "";
  name = name.replace(/^@/, "");
  if (!name || name.length > 32 || /^\d{6,}$/.test(name) || /^[A-Za-z0-9_-]{22,}$/.test(name)) return "";
  return "@" + name;
}

export function renderPage(el, p, { preview = false } = {}) {
  const vars = resolveTheme(p.theme);
  for (const [k, v] of Object.entries(vars)) el.style.setProperty(k, v);
  el.style.background = pageBackground(p.theme);
  el.style.paddingBottom = "";
  const name = p.displayName || p.username || "Your name";
  const initial = esc(name.trim().charAt(0).toUpperCase() || "?");
  const av = p.avatar && safeUrl(p.avatar)
    ? '<img class="av" src="' + esc(safeUrl(p.avatar)) + '" alt="' + esc(name) + '">'
    : '<div class="av" aria-hidden="true">' + initial + "</div>";
  const links = (p.links || []).filter((l) => l.on !== false && safeUrl(l.url));
  const iconsOnly = !!(p.theme && p.theme.iconsOnly);
  const showHandle = !!(p.theme && p.theme.showHandle);
  const tagK = (html, k) => html.replace(/^<([a-z0-9]+)/i, '<$1 data-k="' + esc(k) + '"');
  const linkEls = links.map((l, i) => {
    const pl = PLATFORMS[l.type] || PLATFORMS.link;
    const custom = l.type === "link" && l.label;
    const label = custom || (showHandle && handleFromUrl(l.type, l.url)) || l.label || pl.name;
    const k = "link:" + (l.id || i);
    if (iconsOnly) {
      return '<a class="lk ic-only" style="--brand:' + (pl.color || "#888") + '" data-k="' + esc(k) + '" href="' + esc(safeUrl(l.url)) + '" target="_blank" rel="noopener nofollow" aria-label="' + esc(label) + '" title="' + esc(label) + '">' + logoHtml(l.type) + "</a>";
    }
    return '<a class="lk" style="--brand:' + (pl.color || "#888") + '" data-k="' + esc(k) + '" href="' + esc(safeUrl(l.url)) + '" target="_blank" rel="noopener nofollow">'
      + '<span class="ic" aria-hidden="true">' + logoHtml(l.type) + "</span>"
      + '<span class="tx">' + esc(label) + "</span></a>";
  });
  const items = linkEls.join("");
  const lay = layoutOf(p.theme);
  const head = tagK(avatarHtml(av, p.theme), "avatar")
    + '<h1 data-k="name">' + nameHtml(name, p.theme || {}) + (p.verified ? '<span class="verified" title="Verified by SpazConnections" aria-label="Verified">✓</span>' : "") + "</h1>"
    + (p.username ? '<div class="handle" data-k="handle">@' + esc(p.username) + "</div>" : "")
    + detailsHtml(p)
    + (p.bio ? '<p class="bio" data-k="bio">' + esc(p.bio) + "</p>" : "")
    + (soundHtml(p.sound, preview) ? tagK(soundHtml(p.sound, preview), "video") : "");
  if (lay.mode === "stack") {
    const body = head
      + (items ? '<div class="links' + (iconsOnly ? " icons" : "") + '">' + items + "</div>" : '<p class="empty">' + (preview ? "Add a link to see it here." : "No links yet.") + "</p>");
    // A card puts your profile on a panel (glass, neon...) in front of the background.
    const card = p.theme && CARDS[p.theme.card] && p.theme.card !== "none";
    el.innerHTML = (card ? '<div class="pcard">' + body + "</div>" : body) + musicHtml(p.music, preview);
  } else {
    el.innerHTML = '<div class="canvas' + (lay.mode === "grid" ? " grid" : " free") + '">' + head + items + "</div>" + musicHtml(p.music, preview);
  }
  el.dataset.layout = lay.mode;
  applyDecor(el, p, preview);
  applyBacklight(el, p.sound);
  applyExtras(el, p, preview, vars["--p-bg"]);
  if (lay.mode !== "stack") applyLayout(el, lay);
}

// ---- Layout: "stack" (normal), "grid" (snaps to a 12-column grid) or "free" (anywhere).
// Positions: x = centre as % of the canvas width, y = px from the top, w = width as % (optional).
export const GRID_COLS = 12, GRID_ROW = 16;
export function layoutOf(theme) {
  const l = (theme && theme.layout) || {};
  return { mode: l.mode === "grid" || l.mode === "free" ? l.mode : "stack", pos: l.pos && typeof l.pos === "object" ? l.pos : {} };
}
const FULL_W = { name: 100, handle: 100, bio: 92, video: 100 };
export function applyLayout(el, lay, extra = 0) {
  const cv = el.querySelector(".canvas");
  if (!cv) return;
  let bottom = 0;
  const loose = [];
  for (const it of cv.querySelectorAll(":scope > [data-k]")) {
    const k = it.dataset.k, p = lay.pos[k];
    const fixedW = it.classList.contains("avw") || it.classList.contains("ic-only");
    if (!fixedW) it.style.width = ((p && p.w) || (k.startsWith("link:") ? 100 : FULL_W[k] || 100)) + "%";
    if (p) { it.style.left = p.x + "%"; it.style.top = p.y + "px"; }
    else loose.push(it);
  }
  for (const it of cv.querySelectorAll(":scope > [data-k]")) if (!loose.includes(it)) bottom = Math.max(bottom, it.offsetTop + it.offsetHeight);
  for (const it of loose) {
    // Items without a saved spot (like a newly added link) go under everything else.
    const y = bottom ? bottom + 12 : 0;
    it.style.left = "50%"; it.style.top = y + "px";
    bottom = y + it.offsetHeight;
  }
  cv.style.height = Math.ceil(bottom + 8 + extra) + "px";
}

export function pageUrl(username) {
  return location.origin + "/p.html?u=" + encodeURIComponent(username);
}

export async function profileByUsername(username) {
  const page = await queryItems(COLLECTION, { filters: [{ field: "username", op: "eq", value: String(username).toLowerCase() }], limit: 1 });
  return parseProfile(page.items[0]);
}

export async function profileByOwner(memberId) {
  const page = await queryItems(COLLECTION, { filters: [{ field: "_owner", op: "eq", value: memberId }], limit: 1 });
  return parseProfile(page.items[0]);
}

export async function usernameFree(username, myId) {
  const p = await profileByUsername(username);
  return !p || p._id === myId;
}

export async function saveProfile(p) {
  const data = {
    username: p.username,
    displayName: p.displayName,
    bio: p.bio,
    avatar: p.avatar,
    links: JSON.stringify(p.links || []),
    theme: JSON.stringify(p.theme || DEFAULT_THEME),
    sound: p.sound && p.sound.url ? JSON.stringify(p.sound) : "",
    music: p.music && p.music.url ? JSON.stringify(p.music) : "",
    usernameChosen: !!p.usernameChosen
  };
  const item = p._id ? await updateItem(COLLECTION, Object.assign({ _id: p._id }, data)) : await insertItem(COLLECTION, data);
  return parseProfile(item);
}

export function toast(text) {
  let t = document.querySelector(".toast");
  if (!t) {
    t = document.createElement("div");
    t.className = "toast";
    t.setAttribute("role", "status");
    document.body.appendChild(t);
  }
  t.textContent = text;
  t.classList.add("show");
  clearTimeout(t._h);
  t._h = setTimeout(() => t.classList.remove("show"), 2200);
}

// Content fades out as it scrolls off the top (and in from the bottom) instead of being cut off.
export function wireScrollFade(el, scroller) {
  if (el._fadeOff) el._fadeOff();
  const win = !scroller || scroller === window;
  const target = win ? window : scroller;
  let raf = 0;
  const run = () => {
    raf = 0;
    const box = win ? { top: 0, bottom: innerHeight } : scroller.getBoundingClientRect();
    const h = box.bottom - box.top;
    const sc = win ? document.scrollingElement || document.documentElement : scroller;
    const scrolled = sc.scrollTop, left = sc.scrollHeight - sc.clientHeight - sc.scrollTop;
    // Only fade once there's something to scroll past, so nothing looks dim on a fresh page.
    const topZone = Math.min(130, h * 0.18, scrolled), botZone = Math.min(70, h * 0.1, Math.max(0, left));
    const sel = [".avw", "h1", ".handle", ".meta", ".status", ".badges", ".bio", ".vid", ".snd", ".links > .lk", ".foot", ".empty"];
    const items = el.querySelectorAll(sel.map((x) => ":scope > " + x + ", :scope > .pcard > " + x).join(", ") + ", :scope > .canvas > [data-k]");
    for (const it of items) {
      const r = it.getBoundingClientRect();
      const mid = r.top + r.height / 2 - box.top;
      let o = 1;
      if (topZone > 0 && mid < topZone) o = Math.max(0, mid / topZone);
      else if (botZone > 0 && mid > h - botZone) o = Math.max(0, (h - mid) / botZone);
      it.style.opacity = o >= 0.99 ? "" : o.toFixed(3);
    }
  };
  const on = () => { if (!raf) raf = requestAnimationFrame(run); };
  target.addEventListener("scroll", on, { passive: true });
  addEventListener("resize", on);
  run();
  el._fadeOff = () => { target.removeEventListener("scroll", on); removeEventListener("resize", on); };
}
