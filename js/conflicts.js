// Settings that clash: two options that can't both work, or one that does nothing because of another.
// Each conflict names both settings and offers to turn one of them off. "warn" ones don't block saving.
import { colorMap, cursorChar, BTN_STYLES, CARDS } from "/js/extras.js?v=10";

export const STYLE_BORDER = ["glass", "neon", "gradient", "brutal", "minimal", "rainbow"];
const STYLE_ANIM = ["flow", "glowpulse", "holo"];
const FX_ANIM = { pulse: "Pulse", float: "Wave", pop: "Pop in" };
const BTNFX_NAMES = { shine: "Shine", pulse: "Pulse", float: "Wave", pop: "Pop in" };
const nm = (map, k) => { const v = map[k]; return v ? (typeof v === "string" ? v : v.name) : k; };
const layoutMode = (t) => (t.layout && (t.layout.mode === "grid" || t.layout.mode === "free") ? t.layout.mode : "stack");
const without = (t, ...keys) => { const n = Object.assign({}, t); for (const k of keys) delete n[k]; return n; };

export function findConflicts(p) {
  const t = (p && p.theme) || {}, out = [];
  const add = (id, title, msg, a, b, warn) => out.push({ id, title, msg, opts: [a, b].filter(Boolean), warn: !!warn });
  const mode = layoutMode(t);
  const card = t.card && t.card !== "none" && CARDS[t.card];
  const toStack = { label: "Switch layout to Stacked", fix: (th) => Object.assign({}, th, { layout: Object.assign({}, th.layout || {}, { mode: "stack" }) }) };

  if (card && mode !== "stack")
    add("card-layout", "Card + " + (mode === "grid" ? "Grid lock" : "Free") + " layout", "A card only shows with the Stacked layout, so your " + nm(CARDS, t.card) + " card isn't showing.",
      { label: "Turn off the card", fix: (th) => Object.assign({}, th, { card: "none" }) }, toStack);
  if (t.tilt && mode !== "stack")
    add("tilt-layout", "3D tilt + " + (mode === "grid" ? "Grid lock" : "Free") + " layout", "3D tilt only works with the Stacked layout.",
      { label: "Turn off 3D tilt", fix: (th) => without(th, "tilt") }, toStack);
  if (t.iconsOnly && t.showHandle)
    add("icons-handle", "Logo only + Show my username", "Logo-only buttons have no text, so your usernames can't show on them.",
      { label: "Turn off Logo only", fix: (th) => without(th, "iconsOnly") }, { label: "Turn off Show my username", fix: (th) => without(th, "showHandle") });
  if (t.iconsOnly && t.align === "left")
    add("icons-left", "Logo only + Text on the left", "Logo-only buttons have no text to put on the left.",
      { label: "Turn off Logo only", fix: (th) => without(th, "iconsOnly") }, { label: "Turn off Text on the left", fix: (th) => without(th, "align") });
  if (t.bgImage && /^#[0-9a-f]{6}$/i.test(t.bg2 || ""))
    add("img-grad", "Background image + Gradient background", "Your background image covers the gradient, so the gradient isn't showing.",
      { label: "Remove the background image", fix: (th) => without(th, "bgImage", "bgDim") }, { label: "Turn off the gradient", fix: (th) => without(th, "bg2", "bgAngle") });
  if (FX_ANIM[t.btnFx] && STYLE_ANIM.includes(t.btnStyle))
    add("btnfx-style", FX_ANIM[t.btnFx] + " button animation + " + nm(BTN_STYLES, t.btnStyle) + " button style", "Both animate your buttons, and only one animation can run on a button at a time.",
      { label: "Turn off the " + FX_ANIM[t.btnFx] + " animation", fix: (th) => Object.assign({}, th, { btnFx: "none" }) },
      { label: "Use the Theme button style", fix: (th) => Object.assign({}, th, { btnStyle: "default" }) });
  if (t.btnFx === "shine" && t.btnStyle === "rainbow")
    add("shine-rainbow", "Shine button animation + Rainbow border", "Shine and the rainbow border both draw over your buttons in the same spot, so one hides the other.",
      { label: "Turn off Shine", fix: (th) => Object.assign({}, th, { btnFx: "none" }) }, { label: "Use the Theme button style", fix: (th) => Object.assign({}, th, { btnStyle: "default" }) });
  if (t.btnHover === "glow" && t.btnStyle === "glowpulse")
    add("hover-glowpulse", "Glow hover + Glow pulse button style", "Glow pulse is always glowing, so the Glow hover effect doesn't show.",
      { label: "Use the Lift hover", fix: (th) => Object.assign({}, th, { btnHover: "lift" }) }, { label: "Use the Theme button style", fix: (th) => Object.assign({}, th, { btnStyle: "default" }) });
  if (t.trail === "cursor" && !cursorChar(t))
    add("trail-cursor", "\"Your cursor emoji\" trail + Normal cursor", "This trail uses your cursor emoji, but your cursor is Normal" + (t.cursor === "custom" ? " (no emoji typed yet)" : "") + ".",
      { label: "Use the ✨ cursor", fix: (th) => Object.assign({}, th, { cursor: "✨" }) }, { label: "Turn off the trail", fix: (th) => Object.assign({}, th, { trail: "none" }) });
  const cm = colorMap(t);
  if (t.palette === "custom" && cm.fx)
    add("pal-fx", "Effect colors + Animations color", "Your Animations color (" + ((t.colors || {}).lock ? "from the color lock" : "set in a section") + ") replaces the Custom effect colors, so they do nothing.",
      { label: "Turn off Custom effect colors", fix: (th) => Object.assign({}, th, { palette: "default" }) },
      { label: "Clear the Animations color", fix: (th) => { const cs = Object.assign({ c: {} }, th.colors || {}); const c = Object.assign({}, cs.c); delete c.fx; const skip = Array.isArray(cs.skip) ? cs.skip.slice() : null; const s2 = skip || []; if (cs.lock && !s2.includes("fx")) s2.push("fx"); return Object.assign({}, th, { colors: Object.assign({}, cs, { c, skip: cs.lock ? s2 : cs.skip }) }); } });
  // Settings that need something filled in.
  if (t.cursor === "custom" && !cursorChar(t))
    add("cursor-empty", "Custom cursor with no emoji", "Type an emoji for your cursor, or go back to the normal cursor.", { label: "Use the normal cursor", fix: (th) => Object.assign({}, th, { cursor: "none" }) }, null, true);
  if (t.ring === "custom" && !String(t.ringEmoji || "").trim())
    add("ring-empty", "Custom picture decoration with no emoji", "Type the emoji that circle your picture, or pick another decoration.", { label: "Turn off the decoration", fix: (th) => Object.assign({}, th, { ring: "none" }) }, null, true);
  if (t.fx === "custom" && !String(t.fxEmoji || "").trim())
    add("fx-empty", "Custom falling effect with no emoji", "Type the emoji that should fall, or pick another effect.", { label: "Turn off falling effects", fix: (th) => Object.assign({}, th, { fx: "none" }) }, null, true);
  if (t.frame === "custom" && !String(t.frameEmoji || "").trim())
    add("frame-empty", "Custom frame with no emoji", "Type the emoji for your frame, or pick another frame.", { label: "Turn off the frame", fix: (th) => Object.assign({}, th, { frame: "none" }) }, null, true);
  if (t.bioFx === "rotate" && String(p.bio || "").split("\n").filter((x) => x.trim()).length < 2)
    add("rotate-oneline", "Rotating bio with one line", "Rotate takes turns showing each line of your bio, but your bio has " + (String(p.bio || "").trim() ? "only one line" : "no text") + ". Add more lines in Links, or turn it off.",
      { label: "Turn off Rotate", fix: (th) => Object.assign({}, th, { bioFx: "none" }) }, null, true);
  return out;
}
