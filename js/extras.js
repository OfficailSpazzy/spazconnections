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
export const TRAILS = {
  none: O("None", 1), sparkles: O("Sparkles", 1, { c: ["✨", "⭐", "✦"] }), stars: O("Stars", 1, { c: ["⭐", "🌟"] }), hearts: O("Hearts", 1, { c: ["💖", "💕", "💗"] }),
  rainbow: O("Rainbow", 1), bubbles: O("Bubbles", 1), fire: O("Fire", 1, { c: ["🔥"] }), snow: O("Snow", 1, { c: ["❄️", "❅"] }), ghost: O("Ghost dots", 1),
  money: O("Money", 1, { c: ["💸", "💵"] }), leaves: O("Leaves", 1, { c: ["🍃", "🌿"] }), cursor: O("Your cursor emoji", 1)
};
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
export const EXTRA_KEYS = ["nameFont", "nameFx", "nameC1", "nameC2", "bioFx", "avShape", "avSize", "avFx", "card", "cardOp", "tilt", "btnStyle", "btnHover", "brandIcons", "align", "bg2", "bgAngle", "bgFx", "cursor", "cursorEmoji", "trail", "intro", "splash", "splashText", "tabFx", "showViews"];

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
export function paletteOf(t) {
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
  el.style.setProperty("--cardop", String(Math.max(0, Math.min(100, t.cardOp === undefined ? 60 : +t.cardOp)) / 100));
  const nf = NAME_FONTS[pick(NAME_FONTS, t.nameFont, "page")];
  el.style.setProperty("--nfont", nf.css || "inherit");
  el.style.setProperty("--nscale", nf.small ? ".72" : nf.big ? "1.35" : "1");
  if (nf.g) loadFont(t.nameFont);
  // Two-color background (Discord-style profile theme).
  if (/^#[0-9a-f]{6}$/i.test(t.bg2 || "") && !t.bgImage) {
    const bg0 = String(baseBg || "");
    const c1 = /^#[0-9a-f]{6}$/i.test(bg0) ? bg0 : (bg0.match(/#[0-9a-f]{6}/i) || ["#0f0f17"])[0];
    el.style.background = "linear-gradient(" + (Number.isFinite(+t.bgAngle) ? +t.bgAngle : 160) + "deg," + c1 + "," + t.bg2 + ")";
    el.style.setProperty("--g1", c1); el.style.setProperty("--g2", t.bg2);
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

// Custom cursor + trail. On phones the trail follows your finger.
function wireCursor(el, t, preview) {
  const cur = t.cursor === "custom" ? graphemes(t.cursorEmoji || "")[0] || "" : CURSORS[t.cursor] && t.cursor !== "none" ? t.cursor : "";
  el.style.cursor = cur ? 'url("data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32"><text x="2" y="24" font-size="24">' + cur + "</text></svg>") + '") 4 4, auto' : "";
  if (el._trailOff) el._trailOff();
  const tr = pick(TRAILS, t.trail, "none");
  if (tr === "none" || noMotion()) return;
  const host = preview ? el : document.body;
  const chars = tr === "cursor" ? (cur ? [cur] : ["✨"]) : TRAILS[tr].c;
  let last = 0, hue = 0;
  const spawn = (x, y) => {
    const now = performance.now();
    if (now - last < (chars ? 45 : 16)) return;
    last = now;
    const s = document.createElement("i");
    s.className = "trail t-" + tr;
    if (preview) { const r = el.getBoundingClientRect(); x = x - r.left + el.scrollLeft; y = y - r.top + el.scrollTop; s.classList.add("in"); }
    s.style.left = x + "px"; s.style.top = y + "px";
    if (chars) s.textContent = chars[(Math.random() * chars.length) | 0];
    const pal = paletteOf(t);
    if (tr === "rainbow") {
      if (pal) { hue = (hue + 1) % 3; s.style.background = pal[hue]; s.style.color = pal[hue]; s.classList.add("pal"); }
      else { hue = (hue + 18) % 360; s.style.background = "hsl(" + hue + ",95%,60%)"; }
    }
    if (pal && chars && t.palTint) { s.classList.add("tint"); s.style.setProperty("--tint", tintFilter(pal[0])); }
    s.style.setProperty("--dx", ((Math.random() - 0.5) * 40).toFixed(0) + "px");
    host.appendChild(s);
    setTimeout(() => s.remove(), 900);
  };
  const mv = (e) => { const p = e.touches ? e.touches[0] : e; if (p) spawn(p.clientX, p.clientY); };
  el.addEventListener("pointermove", mv, { passive: true });
  el.addEventListener("touchmove", mv, { passive: true });
  el._trailOff = () => { el.removeEventListener("pointermove", mv); el.removeEventListener("touchmove", mv); };
}

// ---- cursor preview pad for the dashboard (phones have no mouse cursor to see)
// The cursor and its trail glide around on their own; drag a finger in the pad to steer it.
const ARROW = '<svg viewBox="0 0 24 24" width="22" height="22"><path d="M4 2l15 11-7 1.2 4.3 7.3-2.6 1.5-4.3-7.4L4 20z" fill="#fff" stroke="#111" stroke-width="1.4" stroke-linejoin="round"/></svg>';
export function cursorDemo(box, t) {
  if (!box) return;
  if (box._stop) box._stop();
  const cur = t.cursor === "custom" ? graphemes(t.cursorEmoji || "")[0] || "" : CURSORS[t.cursor] && t.cursor !== "none" ? t.cursor : "";
  const tr = pick(TRAILS, t.trail, "none");
  const pal = paletteOf(t);
  box.innerHTML = '<span class="cd-cur">' + (cur ? '<b>' + esc(cur) + "</b>" : ARROW) + '</span><span class="cd-hint">Drag your finger here</span>';
  box.style.setProperty("--fxc", pal ? pal[0] : hex(t.fxColor, "#a78bfa"));
  const ce = box.querySelector(".cd-cur"), hint = box.querySelector(".cd-hint");
  const chars = tr === "cursor" ? (cur ? [cur] : ["✨"]) : tr !== "none" ? TRAILS[tr].c : null;
  let last = 0, hue = 0, manual = 0, raf = 0, a = 0;
  const spawn = (x, y) => {
    if (tr === "none") return;
    const now = performance.now();
    if (now - last < (chars ? 45 : 16)) return;
    last = now;
    const s = document.createElement("i");
    s.className = "trail in t-" + tr;
    s.style.left = x + "px"; s.style.top = y + "px";
    if (chars) s.textContent = chars[(Math.random() * chars.length) | 0];
    if (tr === "rainbow") {
      if (pal) { hue = (hue + 1) % 3; s.style.background = pal[hue]; s.style.color = pal[hue]; s.classList.add("pal"); }
      else { hue = (hue + 18) % 360; s.style.background = "hsl(" + hue + ",95%,60%)"; }
    }
    if (pal && chars && t.palTint) { s.classList.add("tint"); s.style.setProperty("--tint", tintFilter(pal[0])); }
    s.style.setProperty("--dx", ((Math.random() - 0.5) * 40).toFixed(0) + "px");
    box.appendChild(s);
    setTimeout(() => s.remove(), 900);
  };
  const place = (x, y) => { ce.style.transform = "translate(" + x + "px," + y + "px)"; spawn(x + 6, y + 6); };
  const loop = () => {
    if (!box.isConnected) return;
    raf = requestAnimationFrame(loop);
    if (performance.now() - manual < 2500) return;
    const w = box.clientWidth, h = box.clientHeight;
    a += noMotion() ? 0 : 0.022;
    place(w / 2 + Math.sin(a) * (w * 0.36) - 6, h / 2 + Math.sin(a * 2) * (h * 0.3) - 6);
  };
  const move = (e) => {
    const r = box.getBoundingClientRect();
    manual = performance.now(); hint.style.opacity = "0";
    place(e.clientX - r.left - 6, e.clientY - r.top - 6);
  };
  box.addEventListener("pointerdown", move);
  box.addEventListener("pointermove", move);
  raf = requestAnimationFrame(loop);
  box._stop = () => { cancelAnimationFrame(raf); box.removeEventListener("pointerdown", move); box.removeEventListener("pointermove", move); };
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
      if (intro && intro !== "none") requestAnimationFrame(() => { el.dataset.intro = intro; });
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
