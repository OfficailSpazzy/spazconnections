// Shared SpazConnections helpers: platforms, themes, page renderer and profile data.
import { queryItems, insertItem, updateItem } from "/js/wix/items.js";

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

export const FONTS = {
  inter: { name: "Inter", css: "Inter,system-ui,sans-serif" },
  poppins: { name: "Poppins", css: "Poppins,system-ui,sans-serif" },
  grotesk: { name: "Space Grotesk", css: "'Space Grotesk',system-ui,sans-serif" },
  serif: { name: "Playfair", css: "'Playfair Display',Georgia,serif" },
  mono: { name: "Mono", css: "'JetBrains Mono',ui-monospace,monospace" }
};
export const FONT_LINK = "https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700;800&family=Poppins:wght@400;600;700;800&family=Space+Grotesk:wght@400;600;700&family=Playfair+Display:wght@600;800&family=JetBrains+Mono:wght@400;700&display=swap";

export const SHAPES = { round: "999px", soft: "14px", square: "4px" };

export const PRESETS = {
  midnight: { name: "Midnight", bg: "#0f0f17", text: "#ffffff", btn: "#1e1e2e", btnText: "#ffffff", outline: false },
  violet: { name: "Violet", bg: "linear-gradient(160deg,#7c5cff,#2b1a7a)", text: "#ffffff", btn: "#ffffff", btnText: "#2b1a7a", outline: false },
  sunset: { name: "Sunset", bg: "linear-gradient(160deg,#ff7a59,#ff3d77 55%,#7b2ff7)", text: "#ffffff", btn: "rgba(255,255,255,.18)", btnText: "#ffffff", outline: true },
  paper: { name: "Paper", bg: "#f5f4f0", text: "#111111", btn: "#ffffff", btnText: "#111111", outline: true },
  mint: { name: "Mint", bg: "#d9f7e8", text: "#0b3d2a", btn: "#0b3d2a", btnText: "#d9f7e8", outline: false },
  ocean: { name: "Ocean", bg: "linear-gradient(180deg,#0a2540,#0f6cbd)", text: "#ffffff", btn: "#ffffff", btnText: "#0a2540", outline: false },
  neon: { name: "Neon", bg: "#050505", text: "#39ff14", btn: "transparent", btnText: "#39ff14", outline: true },
  blush: { name: "Blush", bg: "#ffe4ec", text: "#5a1630", btn: "#5a1630", btnText: "#ffe4ec", outline: false }
};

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
  const title = esc(snd.title || (snd.type === "youtube" ? "YouTube" : "My sound"));
  if (snd.type === "youtube") {
    const id = youtubeId(snd.url);
    if (!id) return "";
    if (preview) {
      return '<div class="snd yt"><img src="https://i.ytimg.com/vi/' + id + '/hqdefault.jpg" alt=""><span class="yt-play">' + PLAY + "</span></div>";
    }
    return '<div class="snd yt"><iframe src="https://www.youtube-nocookie.com/embed/' + id + '?playsinline=1&rel=0" title="' + title + '" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen loading="lazy"></iframe></div>';
  }
  const src = safeUrl(snd.url);
  if (!src) return "";
  const cover = snd.cover && safeUrl(snd.cover);
  const btn = '<button type="button" class="snd-btn" aria-label="Play">' + PLAY + "</button>";
  return '<div class="snd file">' + (cover ? '<div class="snd-art"><img src="' + esc(cover) + '" alt="">' + btn + "</div>" : btn)
    + '<div class="snd-meta"><b>' + title + '</b><div class="snd-bar"><i></i></div></div>'
    + (preview ? "" : '<audio preload="none" src="' + esc(src) + '"></audio>') + "</div>";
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
  audio.addEventListener("play", () => { btn.innerHTML = PAUSE; btn.setAttribute("aria-label", "Pause"); });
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

function musicHtml(m, preview) {
  if (!m || !m.url) return "";
  if (m.type === "youtube" && !youtubeId(m.url)) return "";
  const title = esc(m.title || "Background music");
  return '<button type="button" class="bgm' + (preview ? " preview" : "") + '" aria-label="Play background music">'
    + '<span class="bgm-ic">' + NOTE + '</span><span class="bgm-t">' + title + '</span><span class="bgm-pp">' + PLAY + "</span></button>";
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

/** Background music on the public page: starts on the first tap (phones block sound before that). */
export function wireMusic(el, m) {
  const pill = el.querySelector(".bgm");
  if (!pill || !m || !m.url) return;
  const pp = pill.querySelector(".bgm-pp");
  let playing = false;
  let userPaused = false;
  const setUi = (on) => { playing = on; pp.innerHTML = on ? PAUSE : PLAY; pill.classList.toggle("on", on); pill.setAttribute("aria-label", on ? "Pause background music" : "Play background music"); };
  let play, pause;
  if (m.type === "youtube") {
    const id = youtubeId(m.url);
    const holder = document.createElement("div");
    holder.className = "bgm-yt";
    const inner = document.createElement("div");
    holder.appendChild(inner);
    document.body.appendChild(holder);
    let player = null;
    let wantPlay = false;
    loadYouTubeApi().then((YT) => {
      player = new YT.Player(inner, {
        videoId: id,
        width: 1, height: 1,
        playerVars: { playsinline: 1, controls: 0, loop: 1, playlist: id, rel: 0 },
        events: {
          onReady: () => { if (wantPlay) player.playVideo(); },
          onStateChange: (e) => { if (e.data === 1) setUi(true); else if (e.data === 2 || e.data === 0) setUi(false); }
        }
      });
    });
    play = () => { wantPlay = true; if (player && player.playVideo) player.playVideo(); };
    pause = () => { wantPlay = false; if (player && player.pauseVideo) player.pauseVideo(); };
  } else {
    const audio = new Audio(safeUrl(m.url));
    audio.loop = true;
    audio.preload = "auto";
    audio.addEventListener("play", () => setUi(true));
    audio.addEventListener("pause", () => setUi(false));
    play = () => audio.play().catch(() => {});
    pause = () => audio.pause();
  }
  pill.addEventListener("click", (e) => {
    e.stopPropagation();
    if (playing) { userPaused = true; pause(); } else { userPaused = false; play(); }
  });
  play();
  const firstTap = (e) => {
    if (e.target && e.target.closest && e.target.closest(".bgm")) return;
    document.removeEventListener("pointerdown", firstTap, true);
    if (!playing && !userPaused) play();
  };
  document.addEventListener("pointerdown", firstTap, true);
}

export function renderPage(el, p, { preview = false } = {}) {
  const vars = resolveTheme(p.theme);
  for (const [k, v] of Object.entries(vars)) el.style.setProperty(k, v);
  el.style.background = pageBackground(p.theme);
  el.style.paddingBottom = p.music && p.music.url ? "84px" : "";
  const name = p.displayName || p.username || "Your name";
  const initial = esc(name.trim().charAt(0).toUpperCase() || "?");
  const av = p.avatar && safeUrl(p.avatar)
    ? '<img class="av" src="' + esc(safeUrl(p.avatar)) + '" alt="' + esc(name) + '">'
    : '<div class="av" aria-hidden="true">' + initial + "</div>";
  const links = (p.links || []).filter((l) => l.on !== false && safeUrl(l.url));
  const items = links.map((l) => {
    const pl = PLATFORMS[l.type] || PLATFORMS.link;
    const label = l.label || pl.name;
    return '<a class="lk" href="' + esc(safeUrl(l.url)) + '" target="_blank" rel="noopener nofollow">'
      + '<span class="ic" aria-hidden="true">' + esc(pl.name.charAt(0)) + "</span>"
      + '<span class="tx">' + esc(label) + "</span></a>";
  }).join("");
  el.innerHTML = av
    + "<h1>" + esc(name) + "</h1>"
    + (p.username ? '<div class="handle">@' + esc(p.username) + "</div>" : "")
    + (p.bio ? '<p class="bio">' + esc(p.bio) + "</p>" : "")
    + soundHtml(p.sound, preview)
    + (items ? '<div class="links">' + items + "</div>" : '<p class="empty">' + (preview ? "Add a link to see it here." : "No links yet.") + "</p>")
    + '<a class="foot" href="/index.html">Made with SpazConnections</a>'
    + musicHtml(p.music, preview);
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
