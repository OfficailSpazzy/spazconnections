// Extra page customization: name styles, profile details, badges, picture shape/animation,
// card, button styles, animated backgrounds, cursor trails, entrance animations, enter screen,
// tab title and view counter. Every list is split into "static" and "animated" options.
// Self-contained on purpose: lh.js imports this file, so this file must not import lh.js back
// (a two-way import loop can stop pages loading on iPhones).
const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const O = (name, anim, extra) => Object.assign({ name, anim: !!anim }, extra || {});

// Fonts just for your name (loaded only when picked).
export const NAME_FONTS = {
  page: { name: "Same as page", css: "" },
  bangers: { name: "Bangers", css: "Bangers,cursive", g: "Bangers" },
  pacifico: { name: "Pacifico", css: "Pacifico,cursive", g: "Pacifico" },
  pixel: { name: "Pixel", css: "'Press Start 2P',monospace", g: "Press+Start+2P", small: true },
  orbitron: { name: "Orbitron", css: "Orbitron,sans-serif", g: "Orbitron:wght@700;900" },
  marker: { name: "Marker", css: "'Permanent Marker',cursive", g: "Permanent+Marker" },
  righteous: { name: "Righteous", css: "Righteous,sans-serif", g: "Righteous" },
  lobster: { name: "Lobster", css: "Lobster,cursive", g: "Lobster" },
  creepster: { name: "Creepster", css: "Creepster,cursive", g: "Creepster" },
  audiowide: { name: "Audiowide", css: "Audiowide,sans-serif", g: "Audiowide" },
  monoton: { name: "Monoton", css: "Monoton,cursive", g: "Monoton" },
  silkscreen: { name: "Silkscreen", css: "Silkscreen,monospace", g: "Silkscreen" },
  caveat: { name: "Handwritten", css: "Caveat,cursive", g: "Caveat:wght@700", big: true },
  bebas: { name: "Bebas", css: "'Bebas Neue',sans-serif", g: "Bebas+Neue", big: true },
  cinzel: { name: "Cinzel", css: "Cinzel,serif", g: "Cinzel:wght@700" },
  gothic: { name: "Gothic", css: "'Grenze Gotisch',serif", g: "Grenze+Gotisch:wght@700" },
  vt323: { name: "Terminal", css: "VT323,monospace", g: "VT323", big: true },
  glitchy: { name: "Glitchy", css: "'Rubik Glitch',sans-serif", g: "Rubik+Glitch" },
  bubble: { name: "Bubble", css: "'Rubik Bubbles',sans-serif", g: "Rubik+Bubbles" },
  sixcaps: { name: "Tall", css: "'Six Caps',sans-serif", g: "Six+Caps", big: true },
  comfortaa: { name: "Comfortaa", css: "Comfortaa,sans-serif", g: "Comfortaa:wght@700" },
  syne: { name: "Syne", css: "Syne,sans-serif", g: "Syne:wght@800" }
};
export const NAME_FX = {
  none: O("Plain", 0), gradient: O("Gradient", 0), outline: O("Outline", 0), retro: O("Retro 3D", 0), chrome: O("Chrome", 0), glow: O("Glow", 0), toon: O("Toon", 0),
  rainbow: O("Rainbow", 1), shimmer: O("Shimmer", 1), neon: O("Neon flicker", 1), glitch: O("Glitch", 1), wave: O("Wave", 1), bounce: O("Bounce", 1),
  fire: O("Fire", 1), sparkle: O("Sparkle", 1), typewriter: O("Typewriter", 1), pulse: O("Pulse", 1), holo: O("Holographic", 1), flow: O("Gradient flow", 1)
};
export const BIO_FX = {
  none: O("Plain", 0), gradient: O("Gradient", 0), quote: O("Quote", 0),
  typewriter: O("Typewriter", 1), rotate: O("Swap lines", 1), glow: O("Glow pulse", 1), fadein: O("Fade in", 1)
};
export const AV_SHAPES = { circle: "Circle", squircle: "Squircle", rounded: "Rounded", square: "Square", hexagon: "Hexagon", octagon: "Octagon", diamond: "Diamond", heart: "Heart", star: "Star", blob: "Blob" };
export const AV_SIZES = { s: "Small", m: "Medium", l: "Large", xl: "Huge" };
export const AV_FX = {
  none: O("None", 0), shadow: O("Shadow", 0), border: O("Border", 0), glow: O("Glow", 0), mono: O("Black & white", 0),
  spin: O("Rainbow spin", 1), pulse: O("Pulse", 1), float: O("Float", 1), wobble: O("Wobble", 1), breathe: O("Breathe", 1), glitch: O("Glitch", 1), hue: O("Color shift", 1)
};
export const CARDS = {
  none: O("No card", 0), glass: O("Glass", 0), solid: O("Solid", 0), outline: O("Outline", 0), float: O("Floating", 0), paper: O("Paper", 0),
  neon: O("Neon pulse", 1), rainbow: O("Rainbow border", 1), flow: O("Flowing border", 1), aurora: O("Aurora", 1)
};
export const BTN_STYLES = {
  default: O("Theme", 0), glass: O("Glass", 0), hard: O("3D", 0), neon: O("Neon", 0), gradient: O("Gradient", 0), brutal: O("Brutal", 0), minimal: O("Minimal", 0), soft: O("Soft shadow", 0),
  flow: O("Gradient flow", 1), rainbow: O("Rainbow border", 1), glowpulse: O("Glow pulse", 1), holo: O("Holographic", 1)
};
export const BTN_HOVER = { lift: "Lift", grow: "Grow", glow: "Glow", shake: "Shake", tilt: "Tilt", fill: "Fill", none: "None" };
export const BG_FX = {
  none: O("None", 0), grain: O("Film grain", 0), vignette: O("Vignette", 0), dots: O("Dots", 0), grid: O("Grid", 0), stripes: O("Stripes", 0), checker: O("Checker", 0), paper: O("Paper", 0),
  shift: O("Color shift", 1), aurora: O("Aurora", 1), stars: O("Starfield", 1), hyper: O("Hyperspace", 1), matrix: O("Matrix", 1), synth: O("Synthwave", 1), waves: O("Waves", 1),
  bubbles: O("Bubbles", 1), lava: O("Lava lamp", 1), fireflies: O("Fireflies", 1), network: O("Particles", 1), rainbowbg: O("Rainbow", 1), scan: O("CRT scanlines", 1)
};
export const CURSORS = { none: "Normal", "✨": "✨", "🔥": "🔥", "💀": "💀", "👑": "👑", "🍀": "🍀", "💎": "💎", "⭐": "⭐", "🎮": "🎮", "🗡️": "🗡️", "🌸": "🌸", "👻": "👻", custom: "Your emoji" };
// Cursor trails, drawn on a canvas so they're smooth. "line" = a glowing path, "particle" = little
// bits that drift and fade, "emoji" = emoji. Colors come from Effect colors (or the glow color).
export const TRAIL_GROUPS = { line: "Lines", aline: "Animated lines", particle: "Particles", emoji: "Emoji" };
export const TRAILS = {
  none: O("None", 1, { g: "" }),
  ribbon: O("Ribbon", 1, { g: "line" }), neon: O("Neon", 1, { g: "line" }), rainbow: O("Rainbow", 1, { g: "line" }), comet: O("Comet", 1, { g: "line" }),
  electric: O("Electric", 1, { g: "line" }), snake: O("Snake", 1, { g: "line" }),
  wave: O("Wave", 1, { g: "aline" }), helix: O("DNA", 1, { g: "aline" }), pulse: O("Pulse", 1, { g: "aline" }), dashes: O("Marching ants", 1, { g: "aline" }),
  laser: O("Laser", 1, { g: "aline" }), glitch: O("Glitch", 1, { g: "aline" }), flow: O("Color flow", 1, { g: "aline" }), beads: O("Beads", 1, { g: "aline" }),
  scribble: O("Scribble", 1, { g: "aline" }), zigzag: O("Zigzag", 1, { g: "aline" }),
  sparkles: O("Sparkles", 1, { g: "particle" }), dust: O("Stardust", 1, { g: "particle" }), bubbles: O("Bubbles", 1, { g: "particle" }), smoke: O("Smoke", 1, { g: "particle" }),
  fire: O("Fire", 1, { g: "particle" }), pixels: O("Pixels", 1, { g: "particle" }), ripples: O("Ripples", 1, { g: "particle" }), ghost: O("Echo", 1, { g: "particle" }),
  hearts: O("Hearts", 1, { g: "emoji", c: ["💖", "💕", "💗"] }), stars: O("Stars", 1, { g: "emoji", c: ["⭐", "🌟"] }), snow: O("Snow", 1, { g: "emoji", c: ["❄️"] }),
  money: O("Money", 1, { g: "emoji", c: ["💸", "💵"] }), leaves: O("Leaves", 1, { g: "emoji", c: ["🍃", "🌿"] }), cursor: O("Your cursor emoji", 1, { g: "emoji" })
};
export const TRAIL_SIZES = { s: "Small", m: "Medium", l: "Big" };
export const INTROS = { none: O("None", 1), fade: O("Fade up", 1), zoom: O("Zoom", 1), slide: O("Slide in", 1), blur: O("Blur in", 1), flip: O("Flip", 1), bounce: O("Bounce", 1), cascade: O("Cascade", 1), drop: O("Drop", 1) };
export const TAB_FX = { none: "Off", scroll: "Scrolling", typing: "Typing", blink: "Blinking" };
export const BADGES = {
  og: ["👑", "OG"], verifiedfan: ["💯", "Real"], gamer: ["🎮", "Gamer"], music: ["🎵", "Music"], artist: ["🎨", "Artist"], dev: ["💻", "Dev"],
  creator: ["📸", "Creator"], streamer: ["🎥", "Streamer"], rich: ["💎", "Rich"], fire: ["🔥", "Hot"], goat: ["🐐", "GOAT"], night: ["🌙", "Night owl"],
  skater: ["🛹", "Skater"], anime: ["🌸", "Anime"], athlete: ["🏆", "Athlete"], car: ["🏎️", "Car guy"], chef: ["🍳", "Chef"], plant: ["🌿", "420"],
  pet: ["🐾", "Pet lover"], traveler: ["✈️", "Traveler"], photo: ["📷", "Photographer"], writer: ["✍️", "Writer"], business: ["💼", "Business"], coffee: ["☕", "Coffee"],
  early: ["🌅", "Early supporter"], ghost: ["👻", "Lurker"], devil: ["😈", "Menace"], angel: ["😇", "Angel"], alien: ["👽", "Alien"], bot: ["🤖", "Bot"]
};
// The settings this module owns (so "reset" and saved designs know about them).
export const EXTRA_KEYS = ["nameFont", "nameFx", "nameC1", "nameC2", "bioFx", "avShape", "avSize", "avFx", "card", "cardOp", "tilt", "btnStyle", "btnHover", "brandIcons", "align", "bg2", "bgAngle", "bgFx", "cursor", "cursorEmoji", "trail", "trailSize", "intro", "splash", "splashText", "tabFx", "showViews"];

const hex = (v, d) => (/^#[0-9a-f]{6}$/i.test(v || "") ? v : d);
const pick = (map, v, d) => (Object.prototype.hasOwnProperty.call(map, v) ? v : d);
export function graphemes(str) {
  try { return [...new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(String(str || ""))].map((s) => s.segment); } catch { return Array.from(String(str || "")); }
}
const noMotion = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

// ---- name, profile details, badges (HTML that goes into the page header)
export function nameHtml(name, t) {
  const fx = pick(NAME_FX, t.nameFx, "none");
  if (fx === "wave" || fx === "bounce" || fx === "sparkle") {
    return '<span class="nm" data-text="' + esc(name) + '">' + graphemes(name).map((ch, i) => '<span class="ch" style="--c:' + i + '">' + (ch === " " ? "&nbsp;" : esc(ch)) + "</span>").join("") + "</span>";
  }
  return '<span class="nm" data-text="' + esc(name) + '">' + esc(name) + "</span>";
}
export function detailsHtml(p) {
  const a = (p.theme && p.theme.about) || {};
  const bits = [];
  if (a.pronouns) bits.push('<span>' + esc(String(a.pronouns).slice(0, 24)) + "</span>");
  if (a.location) bits.push('<span>📍 ' + esc(String(a.location).slice(0, 40)) + "</span>");
  if (p.theme && p.theme.showViews) bits.push('<span class="views" title="Page views">👁 <b>' + (typeof p.views === "number" ? p.views.toLocaleString() : "–") + "</b></span>");
  let html = bits.length ? '<div class="meta" data-k="meta">' + bits.join("") + "</div>" : "";
  if (a.status) html += '<div class="status" data-k="status">' + (a.statusEmoji ? '<span class="se">' + esc(graphemes(a.statusEmoji)[0] || "") + "</span>" : "") + "<span>" + esc(String(a.status).slice(0, 80)) + "</span></div>";
  const bs = (Array.isArray(a.badges) ? a.badges : []).filter((k) => BADGES[k]).slice(0, 8);
  if (bs.length) html += '<div class="badges" data-k="badges">' + bs.map((k) => '<span class="bdg" title="' + esc(BADGES[k][1]) + '"><i>' + BADGES[k][0] + "</i>" + esc(BADGES[k][1]) + "</span>").join("") + "</div>";
  return html;
}

// ---- animated background layer
function bgHtml(t, fixed) {
  const k = pick(BG_FX, t.bgFx, "none");
  if (k === "none") return "";
  let inner = "";
  const rnd = (a, b) => (a + Math.random() * (b - a)).toFixed(1);
  if (k === "stars") for (let i = 0; i < 70; i++) inner += '<i style="left:' + rnd(0, 100) + "%;top:" + rnd(0, 100) + "%;--s:" + rnd(1, 3) + "px;animation-delay:-" + rnd(0, 4) + 's"></i>';
  if (k === "fireflies") for (let i = 0; i < 22; i++) inner += '<i style="left:' + rnd(0, 100) + "%;top:" + rnd(10, 95) + "%;animation-duration:" + rnd(6, 12) + "s," + rnd(2, 4) + "s;animation-delay:-" + rnd(0, 10) + "s,-" + rnd(0, 3) + 's"></i>';
  if (k === "bubbles") for (let i = 0; i < 18; i++) inner += '<i style="left:' + rnd(0, 100) + "%;--s:" + rnd(10, 42) + "px;animation-duration:" + rnd(8, 18) + "s;animation-delay:-" + rnd(0, 18) + 's"></i>';
  if (k === "lava") for (let i = 0; i < 6; i++) inner += '<i style="left:' + rnd(5, 80) + "%;--s:" + rnd(90, 200) + "px;animation-duration:" + rnd(14, 26) + "s;animation-delay:-" + rnd(0, 20) + 's"></i>';
  if (k === "aurora") inner = "<i></i><i></i><i></i>";
  if (k === "waves") inner = "<i></i><i></i><i></i>";
  if (k === "synth") inner = '<i class="sun"></i><i class="floor"></i>';
  if (k === "matrix" || k === "network" || k === "hyper") inner = "<canvas></canvas>";
  return '<div class="bgfx bg-' + k + (fixed ? " fixed" : "") + '" aria-hidden="true">' + inner + "</div>";
}
function runCanvas(el) {
  const c = el.querySelector(".bgfx canvas");
  if (!c || noMotion()) return;
  const kind = el.dataset.bgfx, ctx = c.getContext("2d");
  let w = 0, h = 0, raf = 0, last = 0, cols = [], pts = [], stars = [];
  const accent = getComputedStyle(el).getPropertyValue("--fxc").trim() || "#a78bfa";
  const size = () => {
    const r = c.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1);
    w = Math.max(1, r.width); h = Math.max(1, r.height);
    c.width = w * d; c.height = h * d; ctx.setTransform(d, 0, 0, d, 0, 0);
    cols = Array.from({ length: Math.ceil(w / 14) }, () => Math.random() * -h);
    pts = Array.from({ length: Math.min(70, Math.round((w * h) / 9000)) }, () => ({ x: Math.random() * w, y: Math.random() * h, vx: (Math.random() - 0.5) * 0.5, vy: (Math.random() - 0.5) * 0.5 }));
    stars = Array.from({ length: 160 }, () => ({ x: (Math.random() - 0.5) * w, y: (Math.random() - 0.5) * h, z: Math.random() * w }));
  };
  const glyphs = "アイウエオカキクケコサシスセソ0123456789$+-*/<>";
  const frame = (ts) => {
    raf = requestAnimationFrame(frame);
    if (document.hidden || !c.isConnected) return;
    if (kind === "matrix") {
      if (ts - last < 50) return; last = ts;
      ctx.fillStyle = "rgba(0,0,0,.08)"; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = accent; ctx.font = "14px monospace";
      cols.forEach((y, i) => { ctx.fillText(glyphs[(Math.random() * glyphs.length) | 0], i * 14, y); cols[i] = y > h + Math.random() * 400 ? 0 : y + 14; });
    } else if (kind === "network") {
      ctx.clearRect(0, 0, w, h);
      for (const p of pts) { p.x += p.vx; p.y += p.vy; if (p.x < 0 || p.x > w) p.vx *= -1; if (p.y < 0 || p.y > h) p.vy *= -1; }
      ctx.fillStyle = accent; ctx.strokeStyle = accent;
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i];
        ctx.globalAlpha = 0.9; ctx.beginPath(); ctx.arc(a.x, a.y, 1.8, 0, 7); ctx.fill();
        for (let j = i + 1; j < pts.length; j++) {
          const b = pts[j], d = Math.hypot(a.x - b.x, a.y - b.y);
          if (d < 120) { ctx.globalAlpha = (1 - d / 120) * 0.5; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
        }
      }
      ctx.globalAlpha = 1;
    } else if (kind === "hyper") {
      ctx.fillStyle = "rgba(0,0,0,.3)"; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = el.dataset.pal ? accent : "#fff";
      for (const s of stars) {
        s.z -= 6; if (s.z < 1) { s.z = w; s.x = (Math.random() - 0.5) * w; s.y = (Math.random() - 0.5) * h; }
        const k = 128 / s.z, x = s.x * k + w / 2, y = s.y * k + h / 2, r = Math.max(0.3, (1 - s.z / w) * 2.4);
        ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
      }
    }
  };
  size();
  if (c._ro) c._ro.disconnect();
  c._ro = new ResizeObserver(size); c._ro.observe(c);
  raf = requestAnimationFrame(frame);
}

// ---- effect colors
export const PALETTES = {
  fire: ["Fire", "#ff3b00", "#ffb000", "#ff006e"], ice: ["Ice", "#7dd3fc", "#e0f2fe", "#6366f1"], toxic: ["Toxic", "#39ff14", "#d4ff00", "#00ffa3"],
  vapor: ["Vaporwave", "#ff71ce", "#01cdfe", "#b967ff"], gold: ["Gold", "#ffd700", "#fff3b0", "#c9a227"], blood: ["Blood", "#c1121f", "#ff4d6d", "#590d22"],
  ocean: ["Ocean", "#00b4d8", "#0077b6", "#90e0ef"], sunset: ["Sunset", "#ff7b54", "#ffb26b", "#d1495b"], mono: ["Black & white", "#ffffff", "#9ca3af", "#4b5563"],
  candy: ["Candy", "#ff8fab", "#a2d2ff", "#fdffb6"], royal: ["Royal", "#7c3aed", "#facc15", "#c084fc"], forest: ["Forest", "#4caf50", "#a3e635", "#2d6a4f"]
};
// ---- Color everything: every part of the page can have its own color, or follow one "lock" color.
// theme.colors = { lock: "#hex" or "", skip: [keys left out of the lock], c: { key: "#hex" } }
// The first four (background, text, buttons, button text) keep using the theme's own color slots.
export const COLOR_ITEMS = [
  ["Page", [["bg", "Background", 0], ["bg2", "Gradient second color", 0], ["text", "Main text", 1]]],
  ["Profile", [["name", "Name", 1], ["handle", "@username", 1], ["bio", "Bio", 1], ["details", "Pronouns, location & status", 1], ["badges", "Badges", 1], ["verified", "Verified check", 1], ["avatar", "Profile picture ring", 1]]],
  ["Buttons", [["btn", "Button fill", 0], ["btnText", "Button text", 1], ["btnBorder", "Button outline", 1], ["icons", "Link icons", 1]]],
  ["Card", [["card", "Card panel", 1]]],
  ["Effects", [["glow", "Glow", 1], ["fx", "Animations & backgrounds", 1], ["emoji", "Emoji decorations (tint)", 1], ["trail", "Cursor trail", 1], ["cursor", "Mouse arrow", 1]]],
  ["Extras", [["music", "Music button", 1], ["search", "Search button", 1], ["enter", "Enter screen text", 1]]]
];
export const COLOR_BASE = { bg: "bg", text: "text", btn: "btn", btnText: "btnText" };
export const LOCK_SKIP_DEFAULT = COLOR_ITEMS.flatMap(([, l]) => l).filter((x) => !x[2]).map((x) => x[0]);
// The colors that actually apply, by key. Lock wins unless the item was left out of it.
export function colorMap(t) {
  const cs = (t && t.colors) || {}, out = {};
  const lock = hex(cs.lock, ""), skip = new Set(Array.isArray(cs.skip) ? cs.skip : LOCK_SKIP_DEFAULT), own = cs.c || {};
  for (const [, list] of COLOR_ITEMS) for (const [k] of list) {
    const v = lock && !skip.has(k) ? lock : COLOR_BASE[k] ? "" : hex(own[k], "");
    if (v) out[k] = v;
  }
  // Same color on itself can't be read: text locked onto a locked background (or button text on a locked
  // button) switches to black or white automatically.
  if (lock) {
    const flip = (h) => { const n = parseInt(h.slice(1), 16); return ((n >> 16) * 299 + ((n >> 8) & 255) * 587 + (n & 255) * 114) / 1000 > 150 ? "#111111" : "#ffffff"; };
    if (out.bg === lock) for (const k of ["text", "name", "handle", "bio", "details", "badges"]) if (out[k] === lock) out[k] = flip(lock);
    if (out.btn === lock) for (const k of ["btnText", "icons"]) if (out[k] === lock) out[k] = flip(lock);
  }
  return out;
}
// Brightness of a color (0-255); works on #hex only, other values count as unknown.
function lum(h) { if (!/^#[0-9a-f]{6}$/i.test(h || "")) return -1; const n = parseInt(h.slice(1), 16); return ((n >> 16) * 299 + ((n >> 8) & 255) * 587 + (n & 255) * 114) / 1000; }
function tooClose(a, b) { const x = lum(a), y = lum(b); return x >= 0 && y >= 0 && Math.abs(x - y) < 45 && Math.abs(parseInt(a.slice(1, 3), 16) - parseInt(b.slice(1, 3), 16)) < 70; }
function flipOf(bg) { return lum(bg) > 150 ? "#111111" : "#ffffff"; }
// Lighter / darker versions of a color, for effects that need a few shades.
export function shade(h, amt) {
  const n = parseInt(h.slice(1), 16), to = amt > 0 ? 255 : 0, a = Math.abs(amt);
  const ch = (v) => Math.round(v + (to - v) * a).toString(16).padStart(2, "0");
  return "#" + ch(n >> 16) + ch((n >> 8) & 255) + ch(n & 255);
}
export function paletteOf(t) {
  const fx = colorMap(t).fx;
  if (fx) return [fx, shade(fx, 0.35), shade(fx, -0.3)];
  if (!t || t.palette !== "custom") return null;
  return [hex(t.pal1, "#ff3d77"), hex(t.pal2, "#7c5cff"), hex(t.pal3, "#22d3ee")];
}
// A CSS filter that shifts emoji toward a color (sepia makes them one hue, then we rotate to the target).
export function tintFilter(h) {
  const r = parseInt(h.slice(1, 3), 16) / 255, g = parseInt(h.slice(3, 5), 16) / 255, b = parseInt(h.slice(5, 7), 16) / 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, dd = mx - mn;
  let hue = 0;
  if (dd) hue = mx === r ? ((g - b) / dd) % 6 : mx === g ? (b - r) / dd + 2 : (r - g) / dd + 4;
  hue = Math.round(hue * 60 + 360) % 360;
  const sat = dd ? dd / (1 - Math.abs(2 * l - 1)) : 0;
  if (sat < 0.12) return "grayscale(1) brightness(" + (0.6 + l * 0.8).toFixed(2) + ")";
  return "sepia(1) saturate(" + (2 + sat * 4).toFixed(1) + ") hue-rotate(" + (hue - 38) + "deg) brightness(" + (0.75 + l * 0.5).toFixed(2) + ")";
}

// ---- fonts
const loadedFonts = new Set();
function loadFont(key) {
  const f = NAME_FONTS[key];
  if (!f || !f.g || loadedFonts.has(key)) return;
  loadedFonts.add(key);
  const l = document.createElement("link");
  l.rel = "stylesheet"; l.href = "https://fonts.googleapis.com/css2?family=" + f.g + "&display=swap";
  document.head.appendChild(l);
}

// ---- called by renderPage after the page HTML is in place
// The entrance animation runs once, then steps aside so button and picture animations can run
// (they share the same CSS animation slot, so the entrance would otherwise block them forever).
export function finishIntro(el) {
  clearTimeout(el._introT);
  if (!el.dataset.intro || el.dataset.intro === "none") return;
  const n = el.querySelectorAll("[data-k], .lk").length;
  el._introT = setTimeout(() => { el.dataset.intro = "none"; }, 1100 + n * 90);
}
function applyColors(el, t, fixed) {
  const cm = colorMap(t), set = (k, v) => el.style.setProperty(k, v);
  // With the lock on, unticked things with no color of their own keep the theme's color
  // (instead of picking up the locked main text they'd normally follow).
  const cs = t.colors || {};
  if (hex(cs.lock, "")) {
    const skip = new Set(Array.isArray(cs.skip) ? cs.skip : LOCK_SKIP_DEFAULT);
    const orig = { text: el.style.getPropertyValue("--p-text"), btnText: el.style.getPropertyValue("--p-btn-text") };
    const from = { name: "text", handle: "text", bio: "text", details: "text", badges: "text", icons: "btnText" };
    for (const [k, src] of Object.entries(from)) if (!cm[k] && skip.has(k) && orig[src]) cm[k] = orig[src].trim();
  }
  el.dataset.cc = Object.keys(cm).join(" ");
  for (const [k, v] of Object.entries(cm)) set("--c-" + k, v);
  // Locked text that ends up the same color as the background behind it flips to black or white.
  if (hex(cs.lock, "")) {
    const bgc = cm.bg || el.style.getPropertyValue("--p-bg").trim();
    const btnc = cm.btn || el.style.getPropertyValue("--p-btn").trim();
    for (const k of ["text", "name", "handle", "bio", "details", "badges"]) if (cm[k] && tooClose(cm[k], bgc)) cm[k] = flipOf(bgc);
    for (const k of ["btnText", "icons"]) if (cm[k] && tooClose(cm[k], btnc)) cm[k] = flipOf(btnc);
  }
  if (cm.bg) { set("--p-bg", cm.bg); if (!t.bgImage) el.style.background = cm.bg; else el.style.background = String(el.style.background).replace(/,\s*(#[0-9a-f]{3,8}|rgb[^)]*\))\s*$/i, ", " + cm.bg); }
  if (cm.text) set("--p-text", cm.text);
  if (cm.btn) set("--p-btn", cm.btn);
  if (cm.btnText) set("--p-btn-text", cm.btnText);
  if (cm.btnBorder && el.style.getPropertyValue("--p-border").trim() !== "0") set("--p-border", "2px solid " + cm.btnBorder);
  if (cm.glow) set("--fxc", cm.glow);
  if (cm.name) { set("--n1", cm.name); set("--n2", shade(cm.name, 0.4)); }
  if (cm.emoji) { set("--tint", tintFilter(cm.emoji)); el.dataset.tint = "1"; }
  // The search button and enter screen sit outside the page box, so they read the colors from the root.
  if (fixed) {
    const r = document.documentElement;
    for (const k of ["search", "enter"]) { if (cm[k]) { r.style.setProperty("--c-" + k, cm[k]); r.dataset["cc" + k] = "1"; } else { r.style.removeProperty("--c-" + k); delete r.dataset["cc" + k]; } }
  }
}
export function applyExtras(el, p, preview, baseBg) {
  const t = p.theme || {};
  const fixed = el.id === "page" && !preview;
  const d = el.dataset;
  d.nfx = pick(NAME_FX, t.nameFx, "none");
  d.bfx = pick(BIO_FX, t.bioFx, "none");
  d.avshape = pick(AV_SHAPES, t.avShape, "circle");
  d.avsize = pick(AV_SIZES, t.avSize, "m");
  d.avfx = pick(AV_FX, t.avFx, "none");
  d.card = pick(CARDS, t.card, "none");
  d.btnstyle = pick(BTN_STYLES, t.btnStyle, "default");
  d.hover = pick(BTN_HOVER, t.btnHover, "lift");
  d.align = t.align === "left" ? "left" : "center";
  d.bgfx = pick(BG_FX, t.bgFx, "none");
  d.intro = pick(INTROS, t.intro, "none");
  finishIntro(el);
  d.brand = t.brandIcons ? "1" : "";
  el.style.setProperty("--n1", hex(t.nameC1, "#ff5ec4"));
  el.style.setProperty("--n2", hex(t.nameC2, "#7c5cff"));
  // Effect colors: "default" leaves every effect its own colors; "custom" recolors everything.
  const pal = paletteOf(t);
  d.pal = pal ? "custom" : "";
  d.tint = pal && t.palTint ? "1" : "";
  if (pal) {
    el.style.setProperty("--pa", pal[0]); el.style.setProperty("--pb", pal[1]); el.style.setProperty("--pc", pal[2]);
    el.style.setProperty("--fxc", pal[0]); el.style.setProperty("--n1", pal[0]); el.style.setProperty("--n2", pal[1]);
    el.style.setProperty("--tint", tintFilter(pal[0]));
  }
  applyColors(el, t, fixed, baseBg);
  el.style.setProperty("--cardop", String(Math.max(0, Math.min(100, t.cardOp === undefined ? 60 : +t.cardOp)) / 100));
  const nf = NAME_FONTS[pick(NAME_FONTS, t.nameFont, "page")];
  el.style.setProperty("--nfont", nf.css || "inherit");
  el.style.setProperty("--nscale", nf.small ? ".72" : nf.big ? "1.35" : "1");
  if (nf.g) loadFont(t.nameFont);
  // Two-color background (Discord-style profile theme).
  if (/^#[0-9a-f]{6}$/i.test(t.bg2 || "") && !t.bgImage) {
    const cm = colorMap(t), bg2 = cm.bg2 || t.bg2;
    const bg0 = String(cm.bg || baseBg || "");
    const c1 = /^#[0-9a-f]{6}$/i.test(bg0) ? bg0 : (bg0.match(/#[0-9a-f]{6}/i) || ["#0f0f17"])[0];
    el.style.background = "linear-gradient(" + (Number.isFinite(+t.bgAngle) ? +t.bgAngle : 160) + "deg," + c1 + "," + bg2 + ")";
    el.style.setProperty("--g1", c1); el.style.setProperty("--g2", bg2);
  }
  const bg = bgHtml(t, fixed);
  if (bg) el.insertAdjacentHTML("afterbegin", bg);
  if (d.bgfx === "matrix" || d.bgfx === "network" || d.bgfx === "hyper") requestAnimationFrame(() => runCanvas(el));
  el.querySelectorAll(".links .lk, [data-k]").forEach((x, i) => x.style.setProperty("--n", i));
  wireText(el);
  if (t.tilt && !noMotion()) wireTilt(el);
  wireCursor(el, t, preview);
}

// Typewriter / swapping text for the name and bio.
function wireText(el) {
  if (el._textT) { el._textT.forEach(clearTimeout); }
  el._textT = [];
  const later = (fn, ms) => el._textT.push(setTimeout(fn, ms));
  const nm = el.querySelector("h1 .nm");
  if (nm && el.dataset.nfx === "typewriter" && !noMotion()) {
    const full = graphemes(nm.dataset.text || nm.textContent);
    const step = (i, dir) => {
      if (!nm.isConnected) return;
      nm.textContent = full.slice(0, i).join("");
      if (dir > 0 && i >= full.length) return later(() => step(i - 1, -1), 2600);
      if (dir < 0 && i <= 0) return later(() => step(1, 1), 500);
      later(() => step(i + dir, dir), dir > 0 ? 110 : 45);
    };
    step(0, 1);
  }
  const bio = el.querySelector(".bio");
  if (!bio || noMotion()) return;
  const text = bio.textContent;
  if (el.dataset.bfx === "typewriter") {
    const g = graphemes(text);
    bio.textContent = "";
    const step = (i) => { if (!bio.isConnected) return; bio.textContent = g.slice(0, i).join(""); if (i < g.length) later(() => step(i + 1), 35); };
    later(() => step(1), 400);
  } else if (el.dataset.bfx === "rotate") {
    const lines = text.split(/\n+/).map((s) => s.trim()).filter(Boolean);
    if (lines.length < 2) return;
    let i = 0;
    bio.textContent = lines[0];
    const swap = () => {
      if (!bio.isConnected) return;
      bio.classList.add("out");
      later(() => { i = (i + 1) % lines.length; bio.textContent = lines[i]; bio.classList.remove("out"); later(swap, 3000); }, 380);
    };
    later(swap, 3000);
  }
}

function wireTilt(el) {
  const card = el.querySelector(".pcard") || el.querySelector(".links");
  if (!card || el._tilt) return;
  el._tilt = true;
  el.addEventListener("pointermove", (e) => {
    const r = card.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
    card.style.transform = "perspective(900px) rotateX(" + (-y * 8).toFixed(2) + "deg) rotateY(" + (x * 10).toFixed(2) + "deg)";
  });
  el.addEventListener("pointerleave", () => { card.style.transform = ""; });
}

// ---- cursor trail engine (one canvas, smooth 60fps, sleeps when nothing is moving)
const FIRE = ["#fff3b0", "#ffc300", "#ff7b00", "#ff3c00", "#b0101e"];
export function cursorChar(t) { return t.cursor === "custom" ? graphemes(t.cursorEmoji || "")[0] || "" : CURSORS[t.cursor] && t.cursor !== "none" ? t.cursor : ""; }
function trailOpts(t, color) {
  const pal = paletteOf(t);
  const kind = pick(TRAILS, t.trail, "none");
  const cur = cursorChar(t);
  return {
    kind, group: TRAILS[kind].g, size: { s: 0.7, m: 1, l: 1.45 }[t.trailSize] || 1,
    cols: colorMap(t).trail ? [colorMap(t).trail, shade(colorMap(t).trail, 0.35), shade(colorMap(t).trail, -0.25)] : pal || [colorMap(t).glow || color || hex(t.fxColor, "#a78bfa")], pal,
    chars: kind === "cursor" ? [cur || "✨"] : TRAILS[kind].c || null,
    tint: pal && t.palTint ? tintFilter(pal[0]) : ""
  };
}
function makeTrail(canvas) {
  const ctx = canvas.getContext("2d");
  let o = { kind: "none" }, pts = [], parts = [], snake = [], raf = 0, last = null, w = 0, h = 0, clip = null, hue = 0, lastSpawn = 0, ring = 0;
  const fit = () => {
    const r = canvas.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1);
    if (Math.round(r.width * d) !== canvas.width || Math.round(r.height * d) !== canvas.height) { canvas.width = Math.round(r.width * d); canvas.height = Math.round(r.height * d); }
    w = r.width; h = r.height; ctx.setTransform(d, 0, 0, d, 0, 0);
  };
  const col = (i) => o.cols[((i % o.cols.length) + o.cols.length) % o.cols.length];
  const rainbow = (i) => (o.pal ? col(i) : "hsl(" + ((hue + i * 14) % 360) + ",95%,62%)");
  const P = (x, y, extra) => { if (parts.length < 320) parts.push(Object.assign({ x, y, vx: 0, vy: 0, age: 0, life: 700, r: 3, c: col(0) }, extra)); };
  function spawn(x, y, dist) {
    const S = o.size, k = o.kind, now = performance.now(), R = Math.random;
    const n = Math.min(4, Math.max(1, Math.round(dist / 14)));
    if (k === "sparkles") for (let i = 0; i < n; i++) P(x + (R() - 0.5) * 10, y + (R() - 0.5) * 10, { vx: (R() - 0.5) * 0.06, vy: (R() - 0.5) * 0.06, life: 650 + R() * 300, r: (3 + R() * 4) * S, c: col(i), rot: R() * 3 });
    else if (k === "dust") for (let i = 0; i < n + 1; i++) P(x + (R() - 0.5) * 8, y + (R() - 0.5) * 8, { vx: (R() - 0.5) * 0.04, vy: 0.02 + R() * 0.04, life: 900 + R() * 500, r: (0.8 + R() * 1.6) * S, c: col(i) });
    else if (k === "bubbles") { if (now - lastSpawn > 70) { lastSpawn = now; P(x, y, { vx: (R() - 0.5) * 0.03, vy: -0.05 - R() * 0.04, life: 1300, r: (4 + R() * 7) * S, c: col((R() * 3) | 0), ph: R() * 6 }); } }
    else if (k === "smoke") { if (now - lastSpawn > 40) { lastSpawn = now; P(x, y, { vx: (R() - 0.5) * 0.03, vy: -0.03, life: 1200, r: 6 * S, grow: 0.025 * S, c: col(0) }); } }
    else if (k === "fire") for (let i = 0; i < n + 1; i++) P(x + (R() - 0.5) * 6, y, { vx: (R() - 0.5) * 0.05, vy: -0.06 - R() * 0.07, life: 500 + R() * 350, r: (4 + R() * 5) * S, fire: true });
    else if (k === "pixels") for (let i = 0; i < n; i++) { const g = 6 * S; P(Math.round((x + (R() - 0.5) * 18) / g) * g, Math.round((y + (R() - 0.5) * 18) / g) * g, { life: 500 + R() * 300, r: g, c: col((R() * 3) | 0) }); }
    else if (k === "ripples") { if (now - lastSpawn > 110) { lastSpawn = now; P(x, y, { life: 800, r: 3, grow: 0.055 * S, c: col(ring++) }); } }
    else if (k === "ghost") { if (now - lastSpawn > 30) { lastSpawn = now; P(x, y, { life: 500, r: 7 * S, c: col(0) }); } }
    else if (o.group === "emoji" && o.chars) { if (now - lastSpawn > 95) { lastSpawn = now; P(x, y, { vx: (R() - 0.5) * 0.04, vy: 0.035, life: 850, r: 17 * S, ch: o.chars[(R() * o.chars.length) | 0], rot: (R() - 0.5) * 0.6 }); } }
  }
  function star(x, y, r) { ctx.beginPath(); for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4, rr = i % 2 ? r * 0.32 : r; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } ctx.closePath(); ctx.fill(); }
  function drawLine(now) {
    const S = o.size, life = (k0 => (k0 === "electric" ? 420 : 650))(o.kind) * (0.8 + S * 0.2), k = o.kind;
    pts = pts.filter((p) => now - p.t < life);
    if (pts.length < 2) return;
    ctx.lineCap = "round"; ctx.lineJoin = "round";
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i], f = 1 - (now - b.t) / life;
      if (f <= 0) continue;
      let ax = a.x, ay = a.y, bx = b.x, by = b.y;
      if (k === "electric") { const j = 5 * S; ax += (Math.random() - 0.5) * j; ay += (Math.random() - 0.5) * j; bx += (Math.random() - 0.5) * j; by += (Math.random() - 0.5) * j; }
      const c = k === "rainbow" ? rainbow(i) : col(0);
      const width = (k === "comet" ? 8 : k === "electric" ? 3 : k === "neon" ? 5 : 7) * S * (k === "electric" ? 1 : 0.25 + f * 0.75);
      ctx.globalAlpha = k === "electric" ? f * (0.6 + Math.random() * 0.4) : f;
      ctx.strokeStyle = c; ctx.lineWidth = Math.max(0.5, width);
      if (k === "neon" || k === "electric" || k === "comet") { ctx.shadowBlur = 14 * S; ctx.shadowColor = c; }
      ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
      if (k === "electric") { ctx.shadowBlur = 0; ctx.strokeStyle = "#fff"; ctx.lineWidth = 1; ctx.stroke(); }
      if (k === "neon") { ctx.shadowBlur = 0; ctx.strokeStyle = "#fff"; ctx.globalAlpha = f * 0.9; ctx.lineWidth = Math.max(0.6, width * 0.4); ctx.stroke(); }
    }
    ctx.shadowBlur = 0; ctx.globalAlpha = 1;
    if (k === "comet") { const p = pts[pts.length - 1], f = 1 - (now - p.t) / life; ctx.globalAlpha = f; ctx.fillStyle = "#fff"; ctx.shadowBlur = 18 * S; ctx.shadowColor = col(0); ctx.beginPath(); ctx.arc(p.x, p.y, 4.5 * S, 0, 7); ctx.fill(); ctx.shadowBlur = 0; ctx.globalAlpha = 1; }
  }
  // Animated lines: the path itself moves (waves travel, dashes march, strands twist...).
  const hsh = (a, b) => { const v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return v - Math.floor(v); };
  function mix(c1, c2, f) {
    const p = (c) => { const n = parseInt(c.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
    if (!/^#[0-9a-f]{6}$/i.test(c1) || !/^#[0-9a-f]{6}$/i.test(c2)) return c1;
    const a = p(c1), b = p(c2);
    return "rgb(" + a.map((v, i) => Math.round(v + (b[i] - v) * f)).join(",") + ")";
  }
  function drawAnim(now) {
    const S = o.size, k = o.kind, life = (k === "laser" ? 520 : 760) * (0.8 + S * 0.2);
    pts = pts.filter((p) => now - p.t < life);
    const n = pts.length;
    if (n < 2) return;
    const T = now / 1000, nx = [], ny = [], d = [0];
    for (let i = 0; i < n; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], L = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      nx.push(-(b.y - a.y) / L); ny.push((b.x - a.x) / L);
      if (i) d.push(d[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y));
    }
    const F = (i) => Math.max(0, 1 - (now - pts[i].t) / life);
    const at = (i, amt) => [pts[i].x + nx[i] * amt, pts[i].y + ny[i] * amt];
    const seg = (p1, p2, c, w, a, glow) => {
      ctx.globalAlpha = Math.max(0, Math.min(1, a)); ctx.strokeStyle = c; ctx.lineWidth = Math.max(0.5, w);
      ctx.shadowBlur = glow || 0; ctx.shadowColor = c;
      ctx.beginPath(); ctx.moveTo(p1[0], p1[1]); ctx.lineTo(p2[0], p2[1]); ctx.stroke();
    };
    ctx.lineCap = "round"; ctx.lineJoin = "round";
    const c0 = col(0), c1 = o.cols[1] || "#ffffff";
    if (k === "wave" || k === "zigzag") {
      for (let i = 1; i < n; i++) {
        const f = F(i), amp = 7 * S * (0.3 + 0.7 * f);
        const ph = (j) => k === "wave" ? Math.sin(d[j] / 13 - T * 11) : (Math.floor(d[j] / 9 - T * 22) % 2 ? 1 : -1) * 0.8;
        seg(at(i - 1, ph(i - 1) * amp), at(i, ph(i) * amp), c0, (k === "wave" ? 4 : 3) * S * (0.35 + 0.65 * f), f, 10 * S);
      }
    } else if (k === "helix") {
      for (const strand of [0, 1]) for (let i = 1; i < n; i++) {
        const f = F(i), amp = 8 * S * (0.4 + 0.6 * f), q = (j) => Math.sin(d[j] / 11 - T * 7 + strand * Math.PI);
        const depth = 0.55 + 0.45 * Math.cos(d[i] / 11 - T * 7 + strand * Math.PI);
        seg(at(i - 1, q(i - 1) * amp), at(i, q(i) * amp), strand ? c1 : c0, 3 * S * depth, f * (0.45 + 0.55 * depth), 6 * S);
      }
      for (let i = 2; i < n; i += 3) {
        const f = F(i), amp = 8 * S * (0.4 + 0.6 * f), q = Math.sin(d[i] / 11 - T * 7);
        seg(at(i, q * amp), at(i, -q * amp), mix(c0, c1, 0.5), 1.2 * S, f * 0.5, 0);
      }
    } else if (k === "pulse") {
      for (let i = 1; i < n; i++) {
        const f = F(i), beat = 0.5 + 0.5 * Math.sin(d[i] / 9 - T * 16);
        seg(at(i - 1, 0), at(i, 0), c0, (2 + 7 * beat) * S * (0.3 + 0.7 * f), f * (0.5 + 0.5 * beat), 14 * S * beat);
      }
    } else if (k === "dashes") {
      ctx.setLineDash([9 * S, 7 * S]);
      for (let i = 1; i < n; i++) { const f = F(i); ctx.lineDashOffset = d[i - 1] - T * 70; seg(at(i - 1, 0), at(i, 0), c0, 3.5 * S, f, 6 * S); }
      ctx.setLineDash([]); ctx.lineDashOffset = 0;
    } else if (k === "laser") {
      const flick = 0.75 + 0.25 * Math.sin(T * 47);
      for (let i = 1; i < n; i++) { const f = F(i); seg(at(i - 1, 0), at(i, 0), c0, 7 * S * f, f * 0.55 * flick, 22 * S); }
      for (let i = 1; i < n; i++) { const f = F(i); seg(at(i - 1, 0), at(i, 0), "#ffffff", 1.8 * S, f, 0); }
      const total = d[n - 1];
      for (let j = 0; j < 3 && total > 20; j++) {
        const pos = total - ((T * 520 + j * total / 3) % total);
        let i = 1; while (i < n - 1 && d[i] < pos) i++;
        const t0 = (pos - d[i - 1]) / ((d[i] - d[i - 1]) || 1), x = pts[i - 1].x + (pts[i].x - pts[i - 1].x) * t0, y = pts[i - 1].y + (pts[i].y - pts[i - 1].y) * t0;
        ctx.globalAlpha = F(i); ctx.fillStyle = "#fff"; ctx.shadowBlur = 14 * S; ctx.shadowColor = c0;
        ctx.beginPath(); ctx.arc(x, y, 2.6 * S, 0, 7); ctx.fill();
      }
    } else if (k === "glitch") {
      const fr = Math.floor(T * 14);
      const split = [[c0, -1], [c1, 1], ["#ffffff", 0]];
      for (const [c, side] of split) for (let i = 1; i < n; i++) {
        const f = F(i), r = hsh(i, fr), jump = r > 0.82 ? (hsh(i + 7, fr) - 0.5) * 16 * S : 0, sh = side * 2.2 * S;
        ctx.globalCompositeOperation = side ? "lighter" : "source-over";
        seg([pts[i - 1].x + sh + jump, pts[i - 1].y], [pts[i].x + sh + jump, pts[i].y], c, (side ? 3.5 : 1.6) * S, f * (side ? 0.85 : 0.9), 0);
      }
      ctx.globalCompositeOperation = "source-over";
    } else if (k === "flow") {
      const cs = o.cols.length > 1 ? o.cols : null;
      for (let i = 1; i < n; i++) {
        const f = F(i), u = d[i] / 70 - T * 1.6;
        let c;
        if (cs) { const x = ((u % cs.length) + cs.length) % cs.length, a = Math.floor(x); c = mix(cs[a], cs[(a + 1) % cs.length], x - a); }
        else c = "hsl(" + (((d[i] * 2.4 - T * 260) % 360) + 360) % 360 + ",95%,62%)";
        seg(at(i - 1, 0), at(i, 0), c, 7 * S * (0.3 + 0.7 * f), f, 8 * S);
      }
    } else if (k === "beads") {
      const sp = 13 * S, total = d[n - 1], shift = (T * 46) % sp;
      let i = 1, b = 0;
      for (let pos = total - shift; pos > 0; pos -= sp, b++) {
        while (i > 1 && d[i - 1] > pos) i--;
        while (i < n - 1 && d[i] < pos) i++;
        const t0 = (pos - d[i - 1]) / ((d[i] - d[i - 1]) || 1), x = pts[i - 1].x + (pts[i].x - pts[i - 1].x) * t0, y = pts[i - 1].y + (pts[i].y - pts[i - 1].y) * t0, f = F(i);
        ctx.globalAlpha = f; ctx.fillStyle = o.cols.length > 1 ? col(b) : c0; ctx.shadowBlur = 8 * S; ctx.shadowColor = ctx.fillStyle;
        ctx.beginPath(); ctx.arc(x, y, (1.5 + 3.2 * f) * S, 0, 7); ctx.fill();
      }
    } else if (k === "scribble") {
      const fr = Math.floor(T * 12);
      for (let s2 = 0; s2 < 3; s2++) for (let i = 1; i < n; i++) {
        const f = F(i), j = (q) => (hsh(q * 3 + s2, fr) - 0.5) * 7 * S;
        seg([pts[i - 1].x + j(i - 1), pts[i - 1].y + j(i + 40)], [pts[i].x + j(i), pts[i].y + j(i + 41)], s2 === 1 && o.cols.length > 1 ? c1 : c0, 1.6 * S, f * 0.8, 0);
      }
    }
    ctx.shadowBlur = 0; ctx.globalAlpha = 1;
  }
  function drawSnake(now) {
    if (!last) return false;
    const N = 18;
    if (snake.length !== N) snake = Array.from({ length: N }, () => ({ x: last.x, y: last.y }));
    let moving = false;
    snake.forEach((s, i) => {
      const tgt = i ? snake[i - 1] : last, k = 0.38;
      const dx = tgt.x - s.x, dy = tgt.y - s.y;
      if (Math.abs(dx) + Math.abs(dy) > 0.3) moving = true;
      s.x += dx * k; s.y += dy * k;
    });
    for (let i = N - 1; i >= 0; i--) {
      const s = snake[i], f = 1 - i / N;
      ctx.globalAlpha = 0.25 + f * 0.75; ctx.fillStyle = o.pal ? col(i % 3) : col(0);
      ctx.shadowBlur = 8 * o.size; ctx.shadowColor = ctx.fillStyle;
      ctx.beginPath(); ctx.arc(s.x, s.y, (2 + f * 5) * o.size, 0, 7); ctx.fill();
    }
    ctx.shadowBlur = 0; ctx.globalAlpha = 1;
    return moving || now - last.t < 300;
  }
  function drawParts(dt) {
    parts = parts.filter((p) => (p.age += dt) < p.life);
    for (const p of parts) {
      const f = 1 - p.age / p.life;
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.grow) p.r += p.grow * dt;
      const k = o.kind;
      if (p.ch) {
        ctx.save(); ctx.globalAlpha = f; ctx.translate(p.x, p.y + (1 - f) * 10); ctx.rotate(p.rot * (1 - f));
        if (o.tint) ctx.filter = o.tint;
        ctx.font = Math.round(p.r) + "px system-ui,'Apple Color Emoji','Segoe UI Emoji',sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillText(p.ch, 0, 0); ctx.restore(); continue;
      }
      if (p.fire) {
        ctx.globalCompositeOperation = "lighter";
        const fc = o.pal ? col(Math.floor((1 - f) * 3)) : FIRE[Math.min(FIRE.length - 1, Math.floor((1 - f) * FIRE.length))];
        ctx.globalAlpha = f * 0.9; ctx.fillStyle = fc; ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(0.3, p.r * f), 0, 7); ctx.fill();
        ctx.globalCompositeOperation = "source-over"; continue;
      }
      ctx.globalAlpha = k === "smoke" ? f * 0.35 : f;
      ctx.fillStyle = ctx.strokeStyle = p.c;
      if (k === "sparkles") { ctx.shadowBlur = 10; ctx.shadowColor = p.c; star(p.x, p.y, p.r * (0.6 + 0.4 * Math.sin(p.age / 60 + p.rot))); ctx.shadowBlur = 0; }
      else if (k === "dust") { ctx.shadowBlur = 6; ctx.shadowColor = p.c; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill(); ctx.shadowBlur = 0; }
      else if (k === "bubbles") { ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(p.x + Math.sin(p.age / 180 + p.ph) * 4, p.y, p.r, 0, 7); ctx.stroke(); ctx.globalAlpha = f * 0.5; ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(p.x + Math.sin(p.age / 180 + p.ph) * 4 - p.r * 0.35, p.y - p.r * 0.35, p.r * 0.22, 0, 7); ctx.fill(); }
      else if (k === "smoke") { const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r); g.addColorStop(0, p.c); g.addColorStop(1, "transparent"); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill(); }
      else if (k === "pixels") { ctx.fillRect(p.x - p.r / 2, p.y - p.r / 2, p.r - 1, p.r - 1); }
      else if (k === "ripples") { ctx.lineWidth = 2 * o.size * f; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.stroke(); }
      else if (k === "ghost") { ctx.globalAlpha = f * 0.45; ctx.shadowBlur = 10; ctx.shadowColor = p.c; ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (0.6 + 0.4 * f), 0, 7); ctx.fill(); ctx.shadowBlur = 0; }
    }
    ctx.globalAlpha = 1;
  }
  let prev = 0;
  const frame = (now) => {
    raf = 0;
    if (!canvas.isConnected) return;
    const dt = Math.min(50, prev ? now - prev : 16); prev = now;
    fit(); ctx.clearRect(0, 0, w, h);
    hue = (hue + dt * 0.12) % 360;
    ctx.save();
    if (clip) { const r = clip(); ctx.beginPath(); ctx.rect(r.left, r.top, r.width, r.height); ctx.clip(); }
    let busy = false;
    if (o.group === "line" && o.kind !== "snake") { drawLine(now); busy = pts.length > 1; }
    if (o.group === "aline") { drawAnim(now); busy = pts.length > 1; }
    if (o.kind === "snake") busy = drawSnake(now);
    drawParts(dt); busy = busy || parts.length > 0;
    ctx.restore();
    if (busy) raf = requestAnimationFrame(frame); else { prev = 0; ctx.clearRect(0, 0, w, h); }
  };
  return {
    set(opts, clipFn) { o = opts; clip = clipFn || null; pts = []; parts = []; snake = []; },
    add(x, y) {
      if (o.kind === "none" || noMotion()) return;
      const now = performance.now();
      const dist = last ? Math.hypot(x - last.x, y - last.y) : 0;
      last = { x, y, t: now };
      if (o.group === "line" || o.group === "aline") pts.push({ x, y, t: now });
      spawn(x, y, dist);
      if (!raf) raf = requestAnimationFrame(frame);
    },
    tap(x, y) { if (o.kind === "ripples") { lastSpawn = 0; this.add(x, y); } else this.add(x, y); }
  };
}
// One full-screen trail canvas shared by the page (and the dashboard preview, clipped to the phone).
let screenTrail = null;
function getScreenTrail() {
  let c = document.getElementById("trailCanvas");
  if (!c) {
    c = document.createElement("canvas");
    c.id = "trailCanvas";
    c.setAttribute("aria-hidden", "true");
    c.style.cssText = "position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:9999";
    document.body.appendChild(c);
    screenTrail = makeTrail(c);
  }
  return screenTrail;
}
// Custom cursor + trail. On phones the trail follows your finger.
function wireCursor(el, t, preview) {
  const cur = cursorChar(t);
  el.style.cursor = cur ? 'url("data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32"><text x="16" y="17" font-size="24" text-anchor="middle" dominant-baseline="middle">' + cur + "</text></svg>") + '") 16 16, auto'
    : colorMap(t).cursor ? 'url("data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><path d="M4 2l15 11-7 1.2 4.3 7.3-2.6 1.5-4.3-7.4L4 20z" fill="' + colorMap(t).cursor + '" stroke="#111" stroke-width="1.4" stroke-linejoin="round"/></svg>') + '") 4 2, auto' : "";
  if (el._trailOff) { el._trailOff(); el._trailOff = null; }
  const tr = pick(TRAILS, t.trail, "none");
  if (tr === "none" || noMotion()) return;
  const eng = getScreenTrail();
  eng.set(trailOpts(t, getComputedStyle(el).getPropertyValue("--fxc").trim()), preview ? () => el.getBoundingClientRect() : null);
  const mv = (e) => { if (e.pointerType === "touch") return; eng.add(e.clientX, e.clientY); };
  const tm = (e) => { const p = e.touches && e.touches[0]; if (p) eng.add(p.clientX, p.clientY); };
  const dn = (e) => eng.tap(e.clientX, e.clientY);
  el.addEventListener("pointermove", mv, { passive: true });
  el.addEventListener("touchmove", tm, { passive: true });
  el.addEventListener("pointerdown", dn, { passive: true });
  el._trailOff = () => { el.removeEventListener("pointermove", mv); el.removeEventListener("touchmove", tm); el.removeEventListener("pointerdown", dn); };
}

// ---- cursor preview pad for the dashboard (phones have no mouse cursor to see)
// The cursor and its trail glide around on their own; drag a finger in the pad to steer it.
const ARROW = '<svg viewBox="0 0 24 24" width="22" height="22"><path d="M4 2l15 11-7 1.2 4.3 7.3-2.6 1.5-4.3-7.4L4 20z" fill="#fff" stroke="#111" stroke-width="1.4" stroke-linejoin="round"/></svg>';
export function cursorDemo(box, t) {
  if (!box) return;
  if (box._stop) box._stop();
  const cur = cursorChar(t);
  box.innerHTML = '<canvas class="cd-cv"></canvas><span class="cd-cur">' + (cur ? "<b>" + esc(cur) + "</b>" : colorMap(t).cursor ? ARROW.replace('fill="#fff"', 'fill="' + colorMap(t).cursor + '"') : ARROW) + '</span><span class="cd-hint">Drag your finger here</span>';
  const ce = box.querySelector(".cd-cur"), hint = box.querySelector(".cd-hint");
  const eng = makeTrail(box.querySelector("canvas"));
  eng.set(trailOpts(t));
  let manual = -1e9, raf = 0, a = 0;
  // Emoji cursors sit centered on the point (same as on the real page); the arrow's tip is the point.
  const place = (x, y, tap) => { ce.style.transform = cur ? "translate(" + x + "px," + y + "px) translate(-50%,-50%)" : "translate(" + (x - 4) + "px," + (y - 2) + "px)"; tap ? eng.tap(x, y) : eng.add(x, y); };
  const loop = () => {
    if (!box.isConnected) return;
    raf = requestAnimationFrame(loop);
    if (performance.now() - manual < 2500) return;
    const w = box.clientWidth, h = box.clientHeight;
    a += 0.024;
    place(w / 2 + Math.sin(a) * (w * 0.36), h / 2 + Math.sin(a * 2) * (h * 0.3));
  };
  const xy = (e) => { const r = box.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const down = (e) => { manual = performance.now(); hint.style.opacity = "0"; const [x, y] = xy(e); place(x, y, true); };
  const move = (e) => { manual = performance.now(); hint.style.opacity = "0"; const [x, y] = xy(e); place(x, y); };
  box.addEventListener("pointerdown", down);
  box.addEventListener("pointermove", move);
  raf = requestAnimationFrame(loop);
  box._stop = () => { cancelAnimationFrame(raf); box.removeEventListener("pointerdown", down); box.removeEventListener("pointermove", move); };
}

// ---- only on the real public page
export function wirePublicExtras(el, p, onEnter) {
  const t = p.theme || {};
  // "Click to enter" screen (also lets music start with sound).
  if (t.splash) {
    // Hold the entrance animation until they click in.
    const intro = el.dataset.intro;
    el.dataset.intro = "none";
    const s = document.createElement("button");
    s.type = "button"; s.className = "splash";
    s.innerHTML = '<span class="sp-in">' + esc(String(t.splashText || "click to enter").slice(0, 40)) + "</span>";
    document.body.appendChild(s);
    document.documentElement.style.overflow = "hidden";
    s.addEventListener("click", () => {
      s.classList.add("gone");
      document.documentElement.style.overflow = "";
      el.classList.add("entered");
      if (intro && intro !== "none") requestAnimationFrame(() => { el.dataset.intro = intro; finishIntro(el); });
      setTimeout(() => s.remove(), 700);
      if (onEnter) onEnter();
    }, { once: true });
  } else el.classList.add("entered");
  // Animated browser tab title.
  const name = p.displayName || "@" + p.username;
  const tf = TAB_FX[t.tabFx] && t.tabFx !== "none" ? t.tabFx : "";
  if (tf && !noMotion()) {
    const base = name + " | SpazConnections", g = graphemes(name);
    let i = 0, dir = 1;
    setInterval(() => {
      if (tf === "scroll") { const s = name + "   ·   "; i = (i + 1) % graphemes(s).length; const a = graphemes(s); document.title = a.slice(i).concat(a.slice(0, i)).join(""); }
      else if (tf === "typing") { i += dir; if (i >= g.length + 6) dir = -1; if (i <= 0) dir = 1; document.title = (g.slice(0, Math.min(i, g.length)).join("") || "‎") + (i <= g.length ? "|" : ""); }
      else { i++; document.title = i % 2 ? "✦ " + name + " ✦" : base; }
    }, tf === "blink" ? 900 : 260);
  }
}
