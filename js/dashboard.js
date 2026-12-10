import { ADMIN_ID, loadModeration } from "/js/mod.js?v=33";
import { subscribeMember, getMemberState, logout } from "/js/wix/member-store.js";
import {
  esc, safeUrl, renderPage, wireScrollFade, layoutOf, applyLayout, GRID_COLS, GRID_ROW, pageUrl, youtubeId, profileByOwner, usernameFree, saveProfile, toast,
  PLATFORMS, PRESETS, FONTS, SHAPES, FONT_LINK, DEFAULT_THEME, USERNAME_RE, RESERVED, FX, FX_GROUPS, FRAMES, FRAME_GROUPS, RINGS, RING_GROUPS, BTNFX, STATIC_FRAMES, STATIC_RINGS, PRESET_RESET
} from "/js/lh.js?v=41";
import { mountSession } from "/js/session.js?v=11";
import { loggedInHint } from "/js/wix/auth.js";
import { uploadImage, uploadSound, uploadVideoOrGif } from "/js/upload.js?v=13";
import { api } from "/js/server.js?v=2";
import { findConflicts, STYLE_BORDER } from "/js/conflicts.js?v=1";
import { NAME_FONTS, NAME_FX, BIO_FX, AV_SHAPES, AV_SIZES, AV_FX, CARDS, BTN_STYLES, BTN_HOVER, BG_FX, CURSORS, TRAILS, INTROS, TAB_FX, BADGES, PALETTES, cursorDemo, TRAIL_GROUPS, TRAIL_SIZES, COLOR_ITEMS, COLOR_BASE, LOCK_SKIP_DEFAULT } from "/js/extras.js?v=10";

mountSession(document.getElementById("session"), { dashboardLink: false });
document.getElementById("fonts").href = FONT_LINK;

const $ = (id) => document.getElementById(id);
const clone = (o) => JSON.parse(JSON.stringify(o));
const uid = () => Math.random().toString(36).slice(2, 9);

let member = null;
let saved = null;
let draft = null;
let tab = "links";
let dirty = false;
let started = false;

// Show the last saved copy of your page instantly, then refresh it from Wix in the background.
const CACHE = "sc_dash";
function readCache() { try { return JSON.parse(localStorage.getItem(CACHE) || "null"); } catch { return null; } }
function writeCache() { try { localStorage.setItem(CACHE, JSON.stringify({ memberId: member ? member.id : (cached && cached.memberId), profile: saved })); } catch {} }
function dropCache() { try { localStorage.removeItem(CACHE); } catch {} }
const cached = loggedInHint() ? readCache() : null;
// Wait until the whole script has loaded (icons, handlers) before drawing.
if (cached && cached.profile) queueMicrotask(() => { if (!saved) show(cached.profile); });

function show(p) {
  saved = p;
  draft = clone(p);
  $("gate").hidden = true;
  $("app").hidden = false;
  updateUrl();
  renderPanel();
  touch(false);
}

subscribeMember(onMember);
onMember(getMemberState());

function onMember(s) {
  if (s.loading || started) return;
  if (!s.loggedIn) {
    dropCache();
    location.replace("/login.html?returnTo=/dashboard.html");
    return;
  }
  started = true;
  member = s.member;
  start().catch((e) => {
    $("gate").innerHTML = "<p>Couldn't load your page: " + esc(e?.message || "unknown error") + '</p><button class="btn" onclick="location.reload()">Try again</button>';
  });
}

function adminButton() {
  if (!member || member.id !== ADMIN_ID || document.getElementById("adminBtn")) return;
  const a = document.createElement("a");
  a.id = "adminBtn"; a.className = "btn sm admin-btn"; a.href = "/admin.html"; a.textContent = "Admin";
  document.querySelector("header.top").insertBefore(a, document.getElementById("session"));
}
async function checkSuspended(p) {
  if (!p || !p.username || member.id === ADMIN_ID) return false;
  const mod = await loadModeration([p.username]).catch(() => null);
  const m = mod && mod.users[p.username];
  if (!m || !m.banned) return false;
  $("app").hidden = true;
  $("gate").hidden = false;
  $("gate").innerHTML = '<div class="suspended"><h2>Your account is suspended</h2><p>Your page was taken down by the SpazConnections admin' + (m.reason ? ": " + esc(m.reason) : ".") + "</p><p>If you think this is a mistake, <a href=\"/help.html#contact\">contact us</a>.</p></div>";
  return true;
}

async function start() {
  adminButton();
  const warm = cached && cached.memberId === member.id;
  let p = await profileByOwner(member.id);
  if (await checkSuspended(p)) return;
  if (warm && p) {
    if (!dirty) show(p);
    writeCache();
    if (!p.usernameChosen) promptUsername();
    return;
  }
  if (!p) {
    let claim = "";
    try { claim = localStorage.getItem("sc_claim") || sessionStorage.getItem("claim") || ""; } catch {}
    claim = claim.toLowerCase();
    const okClaim = USERNAME_RE.test(claim) && !RESERVED.has(claim) && (await usernameFree(claim));
    let name = okClaim ? claim : "";
    if (!name) {
      const base = (member.nickname || (member.loginEmail || "").split("@")[0] || "user").toLowerCase().replace(/[^a-z0-9_.-]/g, "").slice(0, 18);
      name = (base.length >= 3 ? base : base + "user") + Math.floor(Math.random() * 9000 + 1000);
    }
    p = {
      username: name,
      usernameChosen: okClaim,
      displayName: member.displayName || name,
      bio: "",
      avatar: member.photoUrl || "",
      links: [],
      theme: clone(DEFAULT_THEME)
    };
    p = await saveProfile(p);
    try { localStorage.removeItem("sc_claim"); sessionStorage.removeItem("claim"); } catch {}
    toast("Your page is ready!");
  }
  show(p);
  writeCache();
  if (!p.usernameChosen) promptUsername();
}

function updateUrl() {
  const url = pageUrl(saved.username);
  $("myUrl").href = url;
  $("myUrl").textContent = url.replace(/^https?:\/\//, "");
}
$("copyBtn").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(pageUrl(saved.username));
    toast("Link copied");
  } catch {
    toast("Couldn't copy. Long-press the link instead.");
  }
});

// ---- Clashing settings: listed above the editor; a new clash asks which one to turn off.
let knownConflicts = null;
function conflictHtml(c, i) {
  return '<div class="cf' + (c.warn ? "" : " block") + '"><b><span aria-hidden="true">' + (c.warn ? "⚠️" : "⛔") + "</span>" + esc(c.title) + "</b><p>" + esc(c.msg) + (c.warn ? "" : " Turn one off to save.") + '</p><div class="cf-btns">'
    + c.opts.map((o, j) => '<button type="button" class="btn sm' + (j ? " ghost" : "") + '" data-cf="' + i + ":" + j + '">' + esc(o.label) + "</button>").join("") + "</div></div>";
}
function fixConflict(i, j) {
  const c = findConflicts(draft)[i];
  if (!c || !c.opts[j]) return;
  draft.theme = c.opts[j].fix(Object.assign({}, draft.theme));
  const y = scrollY; renderPanel(); scrollTo(scrollX, y);
  touch();
  toast("Done: " + c.opts[j].label.toLowerCase());
}
function askConflict(c) {
  if (document.querySelector(".cf-modal")) return;
  const i = findConflicts(draft).findIndex((x) => x.id === c.id);
  const m = document.createElement("div");
  m.className = "modal cf-modal";
  m.innerHTML = '<div class="card" role="dialog" aria-modal="true" aria-labelledby="cfT"><h2 id="cfT" style="font-size:19px">These two settings clash</h2>'
    + '<p class="sub" style="margin-top:6px"><b>' + esc(c.title) + "</b><br>" + esc(c.msg) + "</p><p class=\"sub\" style=\"margin-top:8px\">Which one do you want to turn off?</p>"
    + '<div class="cf-btns">' + c.opts.map((o, j) => '<button type="button" class="btn' + (j ? " ghost" : "") + '" data-cf="' + i + ":" + j + '">' + esc(o.label) + "</button>").join("")
    + '<button type="button" class="btn ghost" data-cfclose>Decide later</button></div></div>';
  document.body.appendChild(m);
  m.addEventListener("click", (e) => {
    const b = e.target.closest("[data-cf],[data-cfclose]");
    if (!b && e.target !== m) return;
    m.remove();
    if (b && b.dataset.cf) { const [a, z] = b.dataset.cf.split(":").map(Number); fixConflict(a, z); }
  });
}
function renderConflicts(ask) {
  const list = findConflicts(draft), box = $("conflicts");
  if (box) box.innerHTML = list.map(conflictHtml).join("");
  const ids = new Set(list.map((c) => c.id));
  if (ask && knownConflicts) { const fresh = list.find((c) => !c.warn && !knownConflicts.has(c.id)); if (fresh) askConflict(fresh); }
  knownConflicts = ids;
  return list;
}
document.addEventListener("click", (e) => {
  const b = e.target.closest("#conflicts [data-cf]");
  if (!b) return;
  const [i, j] = b.dataset.cf.split(":").map(Number);
  fixConflict(i, j);
});
function touch(mark = true) {
  renderConflicts(mark);
  if (mark) dirty = JSON.stringify(draft) !== JSON.stringify(saved);
  $("savebar").classList.toggle("show", dirty);
  renderPage($("preview"), draft, { preview: true });
  wireScrollFade($("preview"), $("preview"));
  decorateEditing();
}

document.querySelectorAll("[data-tab]").forEach((b) => b.addEventListener("click", () => {
  tab = b.dataset.tab;
  document.querySelectorAll("[data-tab]").forEach((x) => x.setAttribute("aria-selected", String(x === b)));
  renderPanel();
}));

// Long tabs (Style, Effects) become collapsible sections, each showing its current choice.
const openSecs = new Set(["look:Theme", "fx:Effect colors"]);
function summaryOf(body) {
  const pressed = [...body.querySelectorAll('[aria-pressed="true"]')].map((b) => b.textContent.trim()).filter(Boolean);
  if (pressed.length) return pressed.slice(0, 2).join(", ") + (pressed.length > 2 ? " +" + (pressed.length - 2) : "");
  const sel = body.querySelector("select");
  if (sel && sel.selectedOptions[0]) return sel.selectedOptions[0].textContent.trim();
  const on = body.querySelectorAll('input[type="checkbox"]:checked').length;
  return on ? on + " on" : "";
}
function makeSections(panel) {
  const blocks = [...panel.children].filter((b) => b.classList.contains("block") && b.querySelector(":scope > .sec"));
  if (blocks.length < 3) return;
  for (const b of blocks) {
    const title = b.querySelector(":scope > .sec").childNodes[0].textContent.trim();
    const key = tab + ":" + title;
    const anim = !!b.querySelector(".sub-sec.anim") && !b.querySelector(".sub-sec:not(.anim):not(.small)");
    const body = document.createElement("div");
    body.className = "acc-b";
    while (b.firstChild) body.appendChild(b.firstChild);
    const h = document.createElement("button");
    h.type = "button"; h.className = "acc-h"; h.setAttribute("aria-expanded", String(openSecs.has(key)));
    h.innerHTML = (anim ? '<i class="an" title="Animated"></i>' : "") + "<span>" + esc(title) + '</span><span class="v">' + esc(summaryOf(body)) + "</span>";
    b.classList.add("acc");
    b.classList.toggle("open", openSecs.has(key));
    b.dataset.key = key;
    b.append(h, body);
  }
  const tools = document.createElement("div");
  tools.className = "acc-tools";
  tools.innerHTML = '<button type="button" data-acc="open">Open all</button><button type="button" data-acc="close">Close all</button>';
  panel.prepend(tools);
}
function renderPanel() {
  const panel = $("panel");
  if (tab === "settings") panel.innerHTML = settingsHtml();
  else if (tab === "sound") panel.innerHTML = videoSection() + soundSection("music");
  else if (tab === "links") panel.innerHTML = linksHtml();
  else if (tab === "fx") { panel.innerHTML = effectsHtml(); cursorDemo($("curDemo"), draft.theme); }
  else if (tab === "cfg") panel.innerHTML = cfgHtml();
  else panel.innerHTML = lookHtml();
  addSectionColors(panel);
  if (tab === "look" || tab === "fx") makeSections(panel);
}

const ICON = {
  up: '<svg class="i" viewBox="0 0 24 24"><path d="m18 15-6-6-6 6"/></svg>',
  down: '<svg class="i" viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"/></svg>',
  eye: '<svg class="i" viewBox="0 0 24 24"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>',
  eyeOff: '<svg class="i" viewBox="0 0 24 24"><path d="M9.9 4.2A10 10 0 0 1 12 4c6.5 0 10 7 10 7a17 17 0 0 1-2.2 3.2M6.6 6.6A17 17 0 0 0 2 12s3.5 7 10 7a9.7 9.7 0 0 0 5.4-1.6"/><path d="m2 2 20 20"/><path d="M14.1 14.1a3 3 0 0 1-4.2-4.2"/></svg>',
  trash: '<svg class="i" viewBox="0 0 24 24"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/></svg>',
  plus: '<svg class="i" viewBox="0 0 24 24" style="width:14px;height:14px"><path d="M12 5v14M5 12h14"/></svg>'
};

function avatarPreview() {
  const name = draft.displayName || draft.username || "?";
  return draft.avatar && safeUrl(draft.avatar)
    ? '<img class="av-prev" src="' + esc(safeUrl(draft.avatar)) + '" alt="">'
    : '<div class="av-prev">' + esc(name.trim().charAt(0).toUpperCase() || "?") + "</div>";
}

function videoSection() {
  const v = draft.sound || { type: "none" };
  const type = v.url ? v.type : (v.type || "none");
  const seg = [["none", "None"], ["file", "Upload video / GIF"], ["youtube", "YouTube link"]]
    .map(([k, l]) => '<button type="button" data-sndkey="sound" data-sndtype="' + k + '" aria-selected="' + (type === k) + '">' + l + "</button>").join("");
  let body = "";
  if (type === "file") {
    const what = v.kind === "gif" ? "GIF uploaded ✓" : v.kind === "video" ? "Video uploaded ✓" : v.url ? "Uploaded ✓" : "MP4 video (up to 50 MB) or a GIF";
    body = '<div class="up-row"><label class="btn sm ghost" for="vidFile">' + (v.url ? "Replace" : "Choose file") + '</label><input id="vidFile" type="file" accept="video/*,image/gif,.mp4,.mov,.gif" hidden>'
      + '<span class="hint" id="vidStatus">' + what + "</span></div>";
  } else if (type === "youtube") {
    const bad = v.url && !youtubeId(v.url);
    body = '<input class="inp snd-yt' + (bad ? " bad" : "") + '" data-ytkey="sound" placeholder="https://youtube.com/watch?v=…" value="' + esc(v.type === "youtube" ? v.url : "") + '">'
      + '<span class="hint">Paste a YouTube link. The video shows on your page.</span>';
  }
  const extra = type === "none" ? "" :
    '<div class="field" style="margin:12px 0 0"><label>Title</label><input class="inp snd-title" data-titlekey="sound" maxlength="60" placeholder="Shown under the video" value="' + esc(v.title || "") + '"></div>'
    + '<label class="toggle" style="margin-top:12px">Backlight: page glows with the ' + (v.kind === "gif" ? "GIF" : "video") + '\'s colours<input type="checkbox" id="vidMatch"' + (v.matchBg ? " checked" : "") + "></label>"
    + '<span class="hint" style="display:block;margin-top:6px">Like TV backlighting: the background lights up with the colours on screen and changes as it plays. Overrides your theme background.</span>'
    + (v.kind === "gif" && type === "file" ? "" : '<span class="hint" style="display:block;margin-top:8px">Plays when your page opens. Sound comes on with the visitor\'s first tap, and they can mute it from the player.</span>');
  return '<div class="card"><p class="sec">Video player</p><div class="seg" style="margin-bottom:14px">' + seg + "</div>" + body + extra + "</div>";
}

function soundSection(key) {
  const isMusic = key === "music";
  const snd = draft[key] || { type: "none" };
  const type = snd.url ? snd.type : (snd.type || "none");
  const seg = [["none", "None"], ["file", "Upload song"], ["youtube", "YouTube link"]]
    .map(([k, l]) => '<button type="button" data-sndkey="' + key + '" data-sndtype="' + k + '" aria-selected="' + (type === k) + '">' + l + "</button>").join("");
  let body = "";
  if (type === "file") {
    body = '<div class="up-row"><label class="btn sm ghost" for="' + key + 'File">' + (snd.url ? "Replace file" : "Choose file") + '</label><input id="' + key + 'File" data-upkey="' + key + '" class="snd-file" type="file" accept="audio/*,video/mp4,.mp3,.mp4,.m4a,.wav" hidden>'
      + '<span class="hint" id="' + key + 'Status">' + (snd.url ? "Song uploaded ✓" : "Audio file (like an MP3), up to 25 MB") + "</span></div>";
    if (!isMusic) {
      body += '<div class="field" style="margin:14px 0 0"><label>Cover (photo or GIF)</label><div class="av-row">'
        + (snd.cover ? '<img class="cover-prev" src="' + esc(snd.cover) + '" alt="">' : '<div class="cover-prev"></div>')
        + '<div class="av-actions"><label class="btn sm ghost" for="coverFile">' + (snd.cover ? "Replace" : "Upload cover") + '</label><input id="coverFile" type="file" accept="image/*" hidden>'
        + (snd.cover ? '<button class="btn sm ghost" type="button" id="coverRemove">Remove</button>' : "")
        + '<span class="hint" id="coverStatus">Shows on the player</span></div></div></div>';
    }
  } else if (type === "youtube") {
    const bad = snd.url && !youtubeId(snd.url);
    body = '<input class="inp snd-yt' + (bad ? " bad" : "") + '" data-ytkey="' + key + '" placeholder="https://youtube.com/watch?v=…" value="' + esc(snd.type === "youtube" ? snd.url : "") + '">'
      + '<span class="hint">' + (isMusic ? "Plays the audio only. The video stays hidden." : "Paste a YouTube or YouTube Music link.") + "</span>";
  }
  const title = type === "none" ? "" : '<div class="field" style="margin:12px 0 0"><label>Title</label><input class="inp snd-title" data-titlekey="' + key + '" maxlength="60" placeholder="Song name" value="' + esc(snd.title || "") + '"></div>';
  const head = isMusic
    ? '<p class="sec">Background music</p><p class="hint" style="margin:-6px 0 12px">Loops quietly while people look at your page. Starts when they tap the page.</p>'
    : '<p class="sec">Sound player</p>';
  return '<div class="card" style="margin-top:16px">' + head + '<div class="seg" style="margin-bottom:14px">' + seg + "</div>" + body + title + "</div>";
}

function settingsHtml() {
  return '<div class="card"><p class="sec">Profile</p>'
    + '<div class="field"><label>Profile picture</label><div class="av-row">' + avatarPreview()
    + '<div class="av-actions"><label class="btn sm" for="avFile">Change picture</label><input id="avFile" type="file" accept="image/*" hidden>'
    + (draft.avatar ? '<button class="btn sm ghost" type="button" id="avRemove">Remove</button>' : "")
    + '<span class="hint" id="avStatus">JPG, PNG or GIF</span></div></div></div>'
    + '<div class="field"><label for="f-username">Username</label><div class="at-inp"><span>@</span><input class="inp" id="f-username" data-k="username" value="' + esc(draft.username) + '" autocapitalize="none" spellcheck="false"></div><span class="hint" id="uhint">' + esc(location.host) + "/p.html?u=" + esc(draft.username) + "</span></div>"
    + '<div class="field"><label for="f-displayName">Display name</label><input class="inp" id="f-displayName" data-k="displayName" maxlength="40" value="' + esc(draft.displayName) + '"></div>'
    + '<div class="field" style="margin-bottom:0"><label for="f-bio">Bio</label><textarea class="inp" id="f-bio" data-k="bio" maxlength="200" placeholder="A line or two about you">' + esc(draft.bio) + "</textarea></div>"
    + "</div>" + detailsEditHtml()
    + '<div class="card" style="margin-top:16px"><p class="sec">Account</p>'
    + '<div class="acct-row"><span class="hint">Signed in as</span><b>' + esc((member && member.loginEmail) || "your account") + "</b></div>"
    + '<div class="acct-row"><span class="hint">Your link</span><a href="' + esc(pageUrl(saved.username)) + '" target="_blank" rel="noopener">' + esc(pageUrl(saved.username).replace(/^https?:\/\//, "")) + "</a></div>"
    + '<div class="acct-btns"><button class="btn ghost sm" type="button" id="resetPwBtn">Reset password</button><a class="btn ghost sm" href="/help.html">Help &amp; username claims</a></div>'
    + '<button class="btn ghost" type="button" id="logoutBtn" style="margin-top:8px">Log out</button>'
    + "</div>";
}

function linksHtml() {
  const opts = (sel) => Object.entries(PLATFORMS).map(([k, v]) => '<option value="' + k + '"' + (k === sel ? " selected" : "") + ">" + esc(v.name) + "</option>").join("");
  const n = draft.links.length;
  const rows = draft.links.map((l, i) => {
    const bad = l.url && !safeUrl(l.url);
    const hidden = l.on === false;
    return '<div class="lrow' + (hidden ? " off" : "") + '" data-i="' + i + '">'
      + '<div class="order"><button class="icon-btn" type="button" data-act="up" aria-label="Move up"' + (i === 0 ? " disabled" : "") + ">" + ICON.up + '</button><button class="icon-btn" type="button" data-act="down" aria-label="Move down"' + (i === n - 1 ? " disabled" : "") + ">" + ICON.down + "</button></div>"
      + '<div class="fields">'
      + '<select class="inp" data-lk="type" aria-label="Platform">' + opts(l.type) + "</select>"
      + '<input class="inp url' + (bad ? " bad" : "") + '" data-lk="url" placeholder="' + esc((PLATFORMS[l.type] || PLATFORMS.link).base) + 'yourname" value="' + esc(l.url) + '" aria-label="Link URL">'
      + '<input class="inp lbl" data-lk="label" placeholder="Button text (optional)" value="' + esc(l.label) + '" aria-label="Button text">'
      + "</div>"
      + '<div class="tools"><button class="icon-btn" type="button" data-act="toggle" aria-label="' + (hidden ? "Show on page" : "Hide from page") + '" title="' + (hidden ? "Hidden" : "Visible") + '">' + (hidden ? ICON.eyeOff : ICON.eye) + '</button><button class="icon-btn danger" type="button" data-act="del" aria-label="Delete">' + ICON.trash + "</button></div>"
      + "</div>";
  }).join("");
  const quick = ["instagram", "tiktok", "youtube", "x", "snapchat", "twitch", "discord", "spotify", "link"]
    .map((k) => '<button class="chip" type="button" data-add="' + k + '">' + ICON.plus + esc(PLATFORMS[k].name) + "</button>").join("");
  return '<div class="block"><p class="sec">Add a link</p><div class="chips">' + quick + "</div></div>"
    + '<div class="block"><p class="sec">Your links</p>'
    + (rows || '<div class="empty-state">No links yet. Pick a platform above to add your first one.</div>')
    + "</div>";
}

function lookHtml() {
  const t = draft.theme;
  const presets = Object.entries(PRESETS).map(([k, p]) => '<button type="button" class="preset" data-preset="' + k + '" aria-pressed="' + (t.preset === k && !t.custom) + '" aria-label="' + esc(p.name) + '" style="background:' + p.bg + ";color:" + p.text + '"><i style="background:' + p.btn + (p.outline ? ";box-shadow:inset 0 0 0 1.5px " + p.btnText : "") + '"></i><i style="background:' + p.btn + (p.outline ? ";box-shadow:inset 0 0 0 1.5px " + p.btnText : "") + '"></i><b>' + esc(p.name) + "</b></button>").join("");
  const fonts = Object.entries(FONTS).map(([k, f]) => '<button type="button" class="opt" data-font="' + k + '" aria-pressed="' + (t.font === k) + '" style="font-family:' + f.css.replace(/"/g, "'") + '">' + esc(f.name) + "</button>").join("");
  const shapes = Object.keys(SHAPES).map((k) => '<button type="button" class="opt" data-shape="' + k + '" aria-pressed="' + (t.shape === k) + '" style="border-radius:' + (k === "round" ? "999px" : SHAPES[k]) + '">' + k[0].toUpperCase() + k.slice(1) + "</button>").join("");
  const c = Object.assign({}, PRESETS[t.preset] || PRESETS.midnight, t.custom || {});
  const hex = (v, d) => (/^#[0-9a-f]{6}$/i.test(v) ? v : d);
  const bgImg = t.bgImage && safeUrl(t.bgImage);
  const bgBlock = '<div class="block"><p class="sec">Background image</p><div class="av-row">'
    + (bgImg ? '<img class="cover-prev wide" src="' + esc(bgImg) + '" alt="">' : '<div class="cover-prev wide"></div>')
    + '<div class="av-actions"><label class="btn sm" for="bgFile">' + (bgImg ? "Replace" : "Upload photo or GIF") + '</label><input id="bgFile" type="file" accept="image/*" hidden>'
    + (bgImg ? '<button class="btn sm ghost" type="button" id="bgRemove">Remove</button>' : "")
    + '<span class="hint" id="bgStatus">Sits behind everything on your page</span></div></div>'
    + (bgImg ? '<label class="toggle" style="margin-top:12px">Darken so text stays readable<input type="checkbox" id="bgDim"' + (t.bgDim === false ? "" : " checked") + "></label>" : "")
    + "</div>";
  return layoutBlock() + bgBlock + '<div class="block"><p class="sec">Theme</p><div class="presets">' + presets + "</div></div>"

    + '<div class="block"><p class="sec">Buttons</p><label class="toggle">Logo only (round app icons, no text)<input type="checkbox" id="iconsOnly"' + (t.iconsOnly ? " checked" : "") + '></label><label class="toggle" style="margin-top:8px">Show my username instead of the app name<input type="checkbox" id="showHandle"' + (t.showHandle ? " checked" : "") + '></label><label class="toggle" style="margin-top:8px">Outlined buttons<input type="checkbox" data-outline' + (c.outline && !STYLE_BORDER.includes(t.btnStyle) ? " checked" : "") + (STYLE_BORDER.includes(t.btnStyle) ? " disabled" : "") + "></label>"
    + (STYLE_BORDER.includes(t.btnStyle) ? '<p class="hint" style="margin-top:6px">Your button style draws its own border, so Outlined buttons is off. Pick the Theme button style to use it.</p>' : "") + "</div>"
    + '<div class="block"><p class="sec">Font</p><div class="opts">' + fonts + "</div></div>"
    + '<div class="block"><p class="sec">Button shape</p><div class="opts">' + shapes + "</div></div>"
    + styleExtrasHtml();
}

// ---- Colors: every part of the page. "Pick each" gives each thing its own color;
// "Lock to one color" makes everything one color, minus anything you untick.
const LOCK_SWATCHES = ["#ffffff", "#000000", "#ff3d77", "#ff7a00", "#ffd60a", "#39ff14", "#22d3ee", "#3b82f6", "#7c5cff", "#ff71ce", "#c1121f", "#a3a3a3"];
function colorsState() { const cs = draft.theme.colors || {}; return { lock: tHex(cs.lock, ""), last: tHex(cs.last, ""), skip: Array.isArray(cs.skip) ? cs.skip : LOCK_SKIP_DEFAULT.slice(), c: Object.assign({}, cs.c || {}) }; }
function setColors(cs) { draft.theme = Object.assign({}, draft.theme, { colors: cs }); }
const themeColors = () => Object.assign({}, PRESETS[draft.theme.preset] || PRESETS.midnight, draft.theme.custom || {});
const COLOR_LABEL = Object.fromEntries(COLOR_ITEMS.flatMap(([, l]) => l.map((x) => [x[0], x[1]])));
function ccRow(k, label, c, cs) {
  c = c || themeColors(); cs = cs || colorsState();
  const locked = !!cs.lock, skip = new Set(cs.skip);
  const fallback = { bg: "#0f0f17", text: "#ffffff", btn: "#1e1e2e", btnText: "#ffffff" };
  const v = COLOR_BASE[k] ? tHex(c[k], fallback[k]) : tHex(cs.c[k], "") || (k === "glow" ? tHex(draft.theme.fxColor, "") : "");
  const inLock = locked && !skip.has(k), isSet = !!v;
  const guess = { btnBorder: c.btnText, icons: c.btnText, card: c.bg, bg2: c.bg, music: "#0f0f14", search: "#14141c", verified: "#3b82f6" }[k] || c.text;
  const pickBox = '<input type="color" data-ccown="' + k + '" value="' + (v || tHex(guess, "#ffffff")) + '"' + (v ? "" : ' class="unset"') + ' aria-label="' + esc(label) + ' color">';
  const right = inLock ? '<span class="cc-lockdot" style="background:' + cs.lock + '" title="Uses the lock color"></span>'
    : (isSet || COLOR_BASE[k] ? pickBox + (COLOR_BASE[k] ? "" : '<button type="button" class="cc-reset" data-ccreset="' + k + '" aria-label="Back to theme color">↺</button>')
      : '<span class="cc-theme">Theme</span>' + pickBox);
  return '<div class="cc-row' + (inLock ? " in" : "") + '">'
    + (locked ? '<label class="cc-chk"><input type="checkbox" data-ccin="' + k + '"' + (inLock ? " checked" : "") + '><span>' + esc(label) + (inLock ? ' <small>🔒 lock color</small>' : "") + "</span></label>" : '<span class="cc-name">' + esc(label) + "</span>")
    + '<span class="cc-r">' + right + "</span></div>";
}
// The color rows for one section (Name style gets Name, Button style gets the button colors, and so on).
const SECTION_COLORS = {
  "look:Name style": ["name", "handle"], "look:Name font": ["name"], "look:Bio style": ["bio"], "look:Profile picture": ["avatar"], "look:Card": ["card"],
  "look:Button style": ["btn", "btnText", "btnBorder", "icons"], "look:Buttons": ["btn", "btnText", "icons"], "look:Gradient background": ["bg", "bg2"],
  "look:Theme": ["bg", "text"], "look:Font": ["text"],
  "fx:Frame around your page": ["fx", "glow"], "fx:Profile picture decoration": ["emoji", "glow"], "fx:Button animation": ["glow"], "fx:Falling effects": ["fx", "emoji"],
  "fx:Background pattern": ["fx"], "fx:Cursor": ["cursor", "trail"], "fx:Enter screen": ["enter"],
  "settings:Profile details": ["details", "badges", "verified", "search"], "sound:Background music": ["music"]
};
function addSectionColors(panel) {
  const c = themeColors(), cs = colorsState();
  for (const b of panel.querySelectorAll(".block, .card")) {
    const h = b.querySelector(":scope > .sec");
    if (!h) continue;
    const keys = SECTION_COLORS[tab + ":" + h.childNodes[0].textContent.trim()];
    if (!keys) continue;
    b.insertAdjacentHTML("beforeend", '<div class="cc-inline"><p class="sub-sec">Colors' + (cs.lock ? " · 🔒 locked" : "") + "</p>" + keys.map((k) => ccRow(k, COLOR_LABEL[k], c, cs)).join("") + "</div>");
  }
}
// Color lock: one color for everything. Each section has its own Colors rows where you can untick things.
function lockHtml() {
  const cs = colorsState(), locked = !!cs.lock;
  return '<p class="sub-sec" style="margin-top:16px">Color lock</p><div class="opts"><button type="button" class="opt" data-ccmode="each" aria-pressed="' + !locked + '">Off</button><button type="button" class="opt" data-ccmode="lock" aria-pressed="' + locked + '">🔒 Lock everything to one color</button></div>'
    + (locked
      ? '<div class="cc-lock"><label>Lock color<input type="color" data-cclock value="' + cs.lock + '"></label><div class="cc-sw">' + LOCK_SWATCHES.map((h) => '<button type="button" data-ccsw="' + h + '" style="background:' + h + '" aria-label="' + h + '"' + (h === cs.lock ? ' aria-pressed="true"' : "") + "></button>").join("") + "</div></div>"
        + '<p class="hint" style="margin:10px 0 0">Every section has its own Colors at the bottom. Untick something there to give it its own color. <button type="button" class="linkbtn" data-ccall="1">Tick all</button> · <button type="button" class="linkbtn" data-ccall="0">Untick all</button></p>'
      : '<p class="hint" style="margin:10px 0 0">Each section in Style and Effects has its own Colors at the bottom. Turn this on to make everything one color.</p>');
}
function colorsBlock(c) {
  const cs = colorsState(), locked = !!cs.lock;
  const groups = COLOR_ITEMS.map(([g, list]) => '<p class="sub-sec">' + esc(g) + "</p>" + list.map(([k, label]) => ccRow(k, label, c, cs)).join("")).join("");
  return '<div class="block cc-block"><p class="sec">Colors</p>'
    + '<div class="opts"><button type="button" class="opt" data-ccmode="each" aria-pressed="' + !locked + '">Pick each</button><button type="button" class="opt" data-ccmode="lock" aria-pressed="' + locked + '">🔒 Lock to one color</button></div>'
    + (locked
      ? '<div class="cc-lock"><label>Lock color<input type="color" data-cclock value="' + cs.lock + '"></label><div class="cc-sw">' + LOCK_SWATCHES.map((h) => '<button type="button" data-ccsw="' + h + '" style="background:' + h + '" aria-label="' + h + '"' + (h === cs.lock ? ' aria-pressed="true"' : "") + "></button>").join("") + "</div></div>"
        + '<p class="hint" style="margin:10px 0 0">Everything ticked uses the lock color. Untick anything to give it its own color. If text and the thing behind it are both ticked, the text turns black or white so you can still read it. <button type="button" class="linkbtn" data-ccall="1">Tick all</button> · <button type="button" class="linkbtn" data-ccall="0">Untick all</button></p>'
      : '<p class="hint" style="margin:10px 0 0">Give anything its own color. Things set to Theme use your theme\'s colors. <button type="button" class="linkbtn" data-ccclear="1">Reset all to theme</button></p>')
    + '<div class="cc-list">' + groups + "</div>"
    + '<label class="toggle" style="margin-top:12px">Outlined buttons<input type="checkbox" data-outline' + (c.outline ? " checked" : "") + "></label></div>";
}
// Which keys don't move. Lists show those first under "Static", then the rest under "Animated".
const staticSet = (map) => (map === FRAMES ? STATIC_FRAMES : map === RINGS ? STATIC_RINGS : new Set(["none"]));
function orderedKeys(map, groups) {
  const st = staticSet(map), keys = Object.keys(map), out = [];
  for (const anim of [false, true]) for (const g of groups) for (const k of keys) if (map[k].group === g && st.has(k) !== anim && k !== "none") out.push(k);
  return ["none"].concat(out);
}
function pickerHtml(map, groups, cur, id, step, label) {
  cur = map[cur] ? cur : "none";
  const keys = Object.keys(map), st = staticSet(map);
  const opt = (k) => '<option value="' + k + '"' + (k === cur ? " selected" : "") + ">" + (map[k].icon ? map[k].icon + "  " : "") + esc(map[k].name) + "</option>";
  let opts = opt("none");
  for (const anim of [false, true]) {
    for (const g of groups) {
      const o = keys.filter((k) => k !== "none" && map[k].group === g && st.has(k) !== anim).map(opt).join("");
      if (o) opts += '<optgroup label="' + (anim ? "Animated · " : "Static · ") + esc(g) + '">' + o + "</optgroup>";
    }
  }
  return '<div class="frame-pick"><button type="button" class="btn sm ghost sq" data-' + step + '="-1" aria-label="Previous">‹</button>'
    + '<div class="sel"><select class="inp" id="' + id + '" aria-label="' + label + '">' + opts + "</select></div>"
    + '<button type="button" class="btn sm ghost sq" data-' + step + '="1" aria-label="Next">›</button>'
    + '<button type="button" class="btn sm ghost" data-' + step + '="r" title="Random">🎲</button></div>';
}
const frameSelect = (cur) => pickerHtml(FRAMES, FRAME_GROUPS, cur, "frameSel", "fstep", "Frame");
function stepKey(map, cur, how) {
  const keys = orderedKeys(map, map === FRAMES ? FRAME_GROUPS : map === RINGS ? RING_GROUPS : FX_GROUPS).filter((k) => k !== "custom");
  let i = Math.max(0, keys.indexOf(cur || "none"));
  if (how === "r") { let j; do { j = 1 + Math.floor(Math.random() * (keys.length - 1)); } while (keys[j] === cur); return keys[j]; }
  return keys[(i + Number(how) + keys.length) % keys.length];
}

function effectsHtml() {
  const t = draft.theme;
  const pick = (map, key, attr, cur) => Object.entries(map).map(([k, v]) => {
    const name = typeof v === "string" ? v : v.name, icon = typeof v === "string" ? "" : v.icon;
    return '<button type="button" class="opt fxopt" ' + attr + '="' + k + '" aria-pressed="' + ((cur || "none") === k) + '">' + (icon ? '<span class="em">' + icon + "</span>" : "") + esc(name) + "</button>";
  }).join("");
  const bn = t.banner && safeUrl(t.banner);
  const fxOn = t.fx && t.fx !== "none";
  const dens = ["light", "normal", "heavy"].map((k) => '<button type="button" class="opt" data-fxn="' + k + '" aria-pressed="' + ((t.fxDensity || "normal") === k) + '">' + k[0].toUpperCase() + k.slice(1) + "</button>").join("");
  const hex = /^#[0-9a-f]{6}$/i.test(t.fxColor || "") ? t.fxColor : "#a78bfa";
  return paletteHtml() + '<div class="block"><p class="sec">Banner</p><div class="av-row">'
    + (bn ? '<img class="cover-prev wide" src="' + esc(bn) + '" alt="">' : '<div class="cover-prev wide"></div>')
    + '<div class="av-actions"><label class="btn sm" for="bnFile">' + (bn ? "Replace" : "Upload photo or GIF") + '</label><input id="bnFile" type="file" accept="image/*" hidden>'
    + (bn ? '<button class="btn sm ghost" type="button" id="bnRemove">Remove</button>' : "")
    + '<span class="hint" id="bnStatus">Art across the top of your page, behind your picture</span></div></div></div>'
    + '<div class="block"><p class="sec">Falling effects <span class="count">' + (Object.keys(FX).length - 1) + ' styles</span></p>' + pickerHtml(FX, FX_GROUPS, t.fx, "fxSel", "xstep", "Falling effect")
    + (t.fx === "custom" ? '<div class="field" style="margin:14px 0 0"><label for="fxEmoji">Your emoji (type one or a few)</label><input class="inp" id="fxEmoji" maxlength="24" placeholder="🍕👾💀" value="' + esc(t.fxEmoji || "") + '"></div>' : "")
    + (fxOn ? '<p class="sub-sec">Amount</p><div class="opts">' + dens + "</div>" : "") + "</div>"
    + '<div class="block"><p class="sec">Frame around your page <span class="count">' + (Object.keys(FRAMES).length - 1) + ' styles</span></p>' + frameSelect(t.frame)
    + (t.frame === "custom" ? '<div class="field" style="margin:14px 0 0"><label for="frameEmoji">Corner emoji</label><input class="inp" id="frameEmoji" maxlength="24" placeholder="👑💎" value="' + esc(t.frameEmoji || "") + '"></div>' : "") + "</div>"
    + '<div class="block"><p class="sec">Profile picture decoration <span class="count">' + (Object.keys(RINGS).length - 1) + ' styles</span></p>' + pickerHtml(RINGS, RING_GROUPS, t.ring, "ringSel", "rstep", "Picture decoration")
    + (t.ring === "custom" ? '<div class="field" style="margin:14px 0 0"><label for="ringEmoji">Emoji that circle your picture</label><input class="inp" id="ringEmoji" maxlength="24" placeholder="🍕⭐" value="' + esc(t.ringEmoji || "") + '"></div>' : "") + "</div>"
    + '<div class="block"><p class="sec">Button animation</p><div class="opts">' + pick(BTNFX, "btnFx", "data-btnfx", t.btnFx) + "</div></div>"

    + effectsExtrasHtml();
}

const panel = $("panel");
panel.addEventListener("input", (e) => {
  const el = e.target;
  if (el.dataset.k) {
    let v = el.value;
    if (el.dataset.k === "username") {
      v = v.toLowerCase().replace(/[^a-z0-9_.-]/g, "");
      if (v !== el.value) el.value = v;
      $("uhint").textContent = location.host + "/p.html?u=" + v;
      el.classList.toggle("bad", !USERNAME_RE.test(v) || RESERVED.has(v));
    }
    draft[el.dataset.k] = v;
  } else if (el.dataset.lk) {
    const i = Number(el.closest(".lrow").dataset.i);
    draft.links[i][el.dataset.lk] = el.value;
    if (el.dataset.lk === "url") el.classList.toggle("bad", !!el.value && !safeUrl(el.value));
  } else if (el.dataset.color) {
    draft.theme.custom = Object.assign({}, PRESETS[draft.theme.preset] || PRESETS.midnight, draft.theme.custom || {}, { [el.dataset.color]: el.value });
    document.querySelectorAll("[data-preset]").forEach((b) => b.setAttribute("aria-pressed", "false"));
  } else if (el.hasAttribute("data-outline")) {
    draft.theme.custom = Object.assign({}, PRESETS[draft.theme.preset] || PRESETS.midnight, draft.theme.custom || {}, { outline: el.checked });
  } else return;
  touch();
});

panel.addEventListener("change", (e) => {
  const el = e.target;
  if (el.dataset.lk === "type") {
    const i = Number(el.closest(".lrow").dataset.i);
    draft.links[i].type = el.value;
    renderPanel();
    touch();
  }
});

panel.addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  if (b.dataset.add) {
    const k = b.dataset.add;
    draft.links.push({ id: uid(), type: k, label: "", url: k === "link" ? "" : PLATFORMS[k].base, on: true });
    renderPanel();
    const inputs = panel.querySelectorAll('[data-lk="url"]');
    const last = inputs[inputs.length - 1];
    if (last) { last.focus(); last.setSelectionRange(last.value.length, last.value.length); }
  } else if (b.dataset.act) {
    const i = Number(b.closest(".lrow").dataset.i);
    const L = draft.links;
    if (b.dataset.act === "del") L.splice(i, 1);
    if (b.dataset.act === "toggle") L[i].on = L[i].on === false;
    if (b.dataset.act === "up" && i > 0) [L[i - 1], L[i]] = [L[i], L[i - 1]];
    if (b.dataset.act === "down" && i < L.length - 1) [L[i + 1], L[i]] = [L[i], L[i + 1]];
    renderPanel();
  } else if (b.dataset.preset) {
    const pr = PRESETS[b.dataset.preset] || {};
    const t = Object.assign({}, draft.theme);
    for (const k of PRESET_RESET) delete t[k];
    draft.theme = Object.assign(t, { preset: b.dataset.preset, custom: null }, pr.extras || {});
    if (draft.theme.nameFont) loadNameFonts();
    toast(pr.name + " applied: colors, fonts, name, card, buttons and effects. Tweak anything in Style and Effects.");
    renderPanel();
  } else if (b.dataset.font) {
    draft.theme.font = b.dataset.font;
    renderPanel();
  } else if (b.dataset.shape) {
    draft.theme.shape = b.dataset.shape;
    renderPanel();
  } else if (b.dataset.lay) {
    layoutClick(b);
    return;
  } else if (b.dataset.fstep || b.dataset.rstep || b.dataset.xstep) {
    const d = b.dataset;
    draft.theme = Object.assign({}, draft.theme, d.fstep ? { frame: stepKey(FRAMES, draft.theme.frame, d.fstep) } : d.rstep ? { ring: stepKey(RINGS, draft.theme.ring, d.rstep) } : { fx: stepKey(FX, draft.theme.fx, d.xstep) });
    renderPanel();
  } else if (b.dataset.fx || b.dataset.fxn || b.dataset.frame || b.dataset.ring || b.dataset.btnfx) {
    const d = b.dataset, set = {};
    if (d.fx) set.fx = d.fx;
    if (d.fxn) set.fxDensity = d.fxn;
    if (d.frame) set.frame = d.frame;
    if (d.ring) set.ring = d.ring;
    if (d.btnfx) set.btnFx = d.btnfx;
    draft.theme = Object.assign({}, draft.theme, set);
    renderPanel();
  } else return;
  touch();
});

// Uploads, sound and background controls.
function r0(f) { return (f.type === "image/gif" || /\.gif$/i.test(f.name)) ? "GIF uploaded." : "Video uploaded."; }
async function doUpload(statusId, fn, apply, okMsg) {
  const st = $(statusId);
  if (st) st.textContent = "Uploading…";
  try {
    apply(await fn());
    renderPanel();
    touch();
    toast(okMsg + " Tap Save to keep it.");
  } catch (err) {
    if (st) st.textContent = err.message;
    else toast(err.message);
  }
}
panel.addEventListener("change", (e) => {
  const el = e.target;
  const f = el.files && el.files[0];
  if (!f) return;
  if (el.id === "avFile") doUpload("avStatus", () => uploadImage(f, 512), (url) => { draft.avatar = url; }, "Picture uploaded.");
  else if (el.id === "coverFile") doUpload("coverStatus", () => uploadImage(f, 512), (url) => { draft.sound = Object.assign({}, draft.sound, { cover: url }); }, "Cover uploaded.");
  else if (el.id === "vidFile") doUpload("vidStatus", () => uploadVideoOrGif(f), (r) => {
    const cur = draft.sound || {};
    draft.sound = { type: "file", url: r.url, kind: r.kind, title: cur.title || "", matchBg: !!cur.matchBg };
  }, r0(f));
  else if (el.id === "bnFile") doUpload("bnStatus", () => uploadImage(f, 1400), (url) => { draft.theme = Object.assign({}, draft.theme, { banner: url }); }, "Banner uploaded.");
  else if (el.id === "bgFile") doUpload("bgStatus", () => uploadImage(f, 1400), (url) => { draft.theme = Object.assign({}, draft.theme, { bgImage: url }); }, "Background uploaded.");
  else if (el.dataset.upkey) {
    const key = el.dataset.upkey;
    doUpload(key + "Status", () => uploadSound(f), (url) => {
      const cur = draft[key] || {};
      draft[key] = Object.assign({}, cur, { type: "file", url, title: cur.title || f.name.replace(/\.\w+$/, "") });
    }, "Sound uploaded.");
  }
});
panel.addEventListener("input", (e) => {
  const el = e.target;
  if (el.dataset.ytkey) {
    const key = el.dataset.ytkey;
    draft[key] = { type: "youtube", url: el.value.trim(), title: (draft[key] && draft[key].title) || "", matchBg: !!(draft[key] && draft[key].matchBg) };
    el.classList.toggle("bad", !!el.value.trim() && !youtubeId(el.value));
    touch();
  } else if (el.dataset.titlekey) {
    const key = el.dataset.titlekey;
    draft[key] = Object.assign({}, draft[key] || {}, { title: el.value });
    touch();
  } else if (el.id === "iconsOnly" || el.id === "showHandle") {
    draft.theme = Object.assign({}, draft.theme, { [el.id]: el.checked });
    touch();
  } else if (el.id === "vidMatch") {
    draft.sound = Object.assign({}, draft.sound || {}, { matchBg: el.checked });
    touch();
  } else if (el.id === "frameSel" || el.id === "ringSel" || el.id === "fxSel") {
    draft.theme = Object.assign({}, draft.theme, { [el.id === "frameSel" ? "frame" : el.id === "ringSel" ? "ring" : "fx"]: el.value });
    renderPanel();
    touch();
  } else if (el.id === "fxEmoji" || el.id === "frameEmoji" || el.id === "ringEmoji" || el.id === "fxColor") {
    draft.theme = Object.assign({}, draft.theme, { [el.id]: el.value });
    touch();
  } else if (el.id === "bgDim") {
    draft.theme = Object.assign({}, draft.theme, { bgDim: el.checked });
    touch();
  }
});
panel.addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  if (b.id === "resetPwBtn") {
    const email = member && member.loginEmail;
    if (!email) { location.href = "/recover.html"; return; }
    b.disabled = true;
    api("/recover/email", { method: "POST", body: { email } })
      .then(() => { toast("Reset link sent to " + email + ". Check your inbox."); b.textContent = "Link sent"; })
      .catch((err) => { toast((err && err.message) || "Couldn't send. Try again."); b.disabled = false; });
    return;
  }
  if (b.id === "logoutBtn") {
    try { localStorage.removeItem("sc_dash"); } catch {}
    logout("/index.html").catch(() => {});
    return;
  }
  if (b.id === "avRemove") draft.avatar = "";
  else if (b.id === "coverRemove") draft.sound = Object.assign({}, draft.sound, { cover: "" });
  else if (b.id === "bnRemove") draft.theme = Object.assign({}, draft.theme, { banner: "" });
  else if (b.id === "bgRemove") draft.theme = Object.assign({}, draft.theme, { bgImage: "" });
  else if (b.dataset.sndtype) {
    const key = b.dataset.sndkey, t = b.dataset.sndtype;
    const cur = draft[key] || {};
    draft[key] = t === "none" ? null : (cur.type === t ? cur : { type: t, url: "", title: cur.title || "", cover: cur.cover || "", matchBg: !!cur.matchBg });
  } else return;
  renderPanel();
  touch();
});

// ---- Layout editor: Stacked / Grid lock / Free, drag and resize in the preview.
let editing = false;
const phoneEl = () => $("preview").parentElement;
function layoutBlock() {
  const lay = layoutOf(draft.theme);
  const seg = [["stack", "Stacked"], ["grid", "Grid lock"], ["free", "Free"]].map(([k, n]) => '<button type="button" class="opt" data-lay="' + k + '" aria-pressed="' + (lay.mode === k) + '">' + n + "</button>").join("");
  const hint = lay.mode === "stack" ? "Everything stays in one neat column, like now."
    : lay.mode === "grid" ? "Drag things in the preview. They snap to the grid so everything lines up. Drag the purple tab to change width."
    : "Drag things anywhere in the preview. Drag the purple tab to change width.";
  return '<div class="block"><p class="sec">Layout</p><div class="opts lay-seg">' + seg + '</div><p class="hint" style="margin:10px 0 0">' + hint + "</p>"
    + (lay.mode !== "stack" ? '<div class="lay-actions"><button type="button" class="btn sm' + (editing ? "" : " ghost") + '" data-lay="edit">' + (editing ? "✓ Done moving" : "✋ Move things") + '</button><button type="button" class="btn sm ghost" data-lay="reset">Reset positions</button></div>' : "")
    + "</div>";
}
function snapLay(mode, v) {
  if (mode !== "grid") return v;
  const col = 100 / GRID_COLS;
  const w = v.w ? Math.max(col * 2, Math.round(v.w / col) * col) : v.w;
  const ww = w || v.mw || 0;
  const left = Math.round((v.x - ww / 2) / col) * col;
  return { x: +(left + ww / 2).toFixed(3), y: Math.max(0, Math.round(v.y / GRID_ROW) * GRID_ROW), w };
}
// Measure where things sit in the normal stacked layout, so switching modes starts from there.
function captureLayout(mode) {
  // On phones the preview is shrunk in the corner; measure it at full size.
  const sideEl = document.querySelector(".side"), shrunk = sideEl && !sideEl.classList.contains("open") && matchMedia("(max-width:920px)").matches;
  if (shrunk) sideEl.classList.add("open");
  try { return captureLayout0(mode); } finally { if (shrunk) sideEl.classList.remove("open"); }
}
function captureLayout0(mode) {
  const pv = $("preview");
  renderPage(pv, Object.assign({}, draft, { theme: Object.assign({}, draft.theme, { layout: { mode: "stack", pos: {} } }) }), { preview: true });
  const cs = getComputedStyle(pv), lr = pv.getBoundingClientRect();
  const innerW = pv.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
  const refW = Math.min(innerW, 440), refL = lr.left + parseFloat(cs.paddingLeft) + (innerW - refW) / 2;
  const top0 = lr.top + parseFloat(cs.paddingTop) - pv.scrollTop;
  const pos = {};
  for (const it of pv.querySelectorAll("[data-k]")) {
    const r = it.getBoundingClientRect();
    const fixed = it.classList.contains("avw") || it.classList.contains("ic-only");
    const k = it.dataset.k, text = k === "name" || k === "handle" || k === "bio";
    const v = text ? { x: 50, y: r.top - top0, w: 100, mw: 100 }
      : { x: ((r.left + r.width / 2 - refL) / refW) * 100, y: r.top - top0, w: fixed ? undefined : Math.min(100, (r.width / refW) * 100), mw: (r.width / refW) * 100 };
    const sv = snapLay(mode, v);
    pos[it.dataset.k] = { x: +sv.x.toFixed(2), y: Math.round(sv.y) };
    if (sv.w) pos[it.dataset.k].w = +sv.w.toFixed(2);
  }
  return pos;
}
function setLayout(mode, pos) {
  draft.theme = Object.assign({}, draft.theme, { layout: { mode, pos: pos || layoutOf(draft.theme).pos } });
}
function decorateEditing() {
  const ph = phoneEl(), lay = layoutOf(draft.theme);
  const on = editing && lay.mode !== "stack";
  ph.classList.toggle("editing", on);
  if (!on) return;
  for (const it of $("preview").querySelectorAll(".canvas > [data-k]")) {
    if (!it.classList.contains("avw") && !it.classList.contains("ic-only")) it.insertAdjacentHTML("beforeend", '<i class="rz" aria-hidden="true"></i>');
  }
  applyLayout($("preview"), lay, 160);
}
function layoutClick(b) {
  const what = b.dataset.lay, lay = layoutOf(draft.theme);
  if (what === "edit") { editing = !editing; }
  else if (what === "reset") { if (!confirm("Put everything back in its starting spot?")) return; setLayout(lay.mode, captureLayout(lay.mode)); editing = true; }
  else if (what !== lay.mode) {
    if (what === "stack") setLayout("stack", lay.pos);
    else if (lay.mode === "stack" && !Object.keys(lay.pos).length) { setLayout(what, captureLayout(what)); }
    else {
      const pos = {};
      for (const [k, v] of Object.entries(lay.pos)) { const sv = snapLay(what, Object.assign({ mw: v.w || 20 }, v)); pos[k] = { x: +sv.x.toFixed(2), y: sv.y }; if (sv.w) pos[k].w = +sv.w.toFixed(2); }
      setLayout(what, what === "grid" ? pos : lay.pos);
    }
    editing = what !== "stack";
  }
  renderPanel(); touch();
  // On phones, moving things happens in the full-size preview.
  if (isPhone()) openPreview(editing);
}
(function wireDrag() {
  const pv = $("preview");
  let st = null;
  pv.addEventListener("click", (e) => { if (phoneEl().classList.contains("editing")) e.preventDefault(); }, true);
  pv.addEventListener("pointerdown", (e) => {
    if (!phoneEl().classList.contains("editing")) return;
    const it = e.target.closest(".canvas > [data-k]");
    if (!it) return;
    e.preventDefault();
    const cv = it.parentElement, lay = layoutOf(draft.theme);
    const W = cv.clientWidth;
    const cur = lay.pos[it.dataset.k] || { x: 50, y: it.offsetTop };
    st = { it, cv, W, mode: lay.mode, k: it.dataset.k, sx: e.clientX, sy: e.clientY, x: cur.x, y: cur.y,
      w: cur.w || (it.offsetWidth / W) * 100, fixed: it.classList.contains("avw") || it.classList.contains("ic-only"),
      resize: e.target.classList.contains("rz") };
    it.classList.add("drag");
    it.setPointerCapture(e.pointerId);
  });
  pv.addEventListener("pointermove", (e) => {
    if (!st) return;
    const dx = e.clientX - st.sx, dy = e.clientY - st.sy;
    let v;
    if (st.resize) {
      const left = st.x - st.w / 2;
      let w = Math.min(100 - left, Math.max(12, st.w + (dx / st.W) * 100));
      if (st.mode === "grid") { const col = 100 / GRID_COLS; w = Math.min(100 - left, Math.max(col * 2, Math.round(w / col) * col)); }
      v = { x: left + w / 2, y: st.y, w };
    } else {
      const w = st.w;
      v = snapLay(st.mode, { x: st.x + (dx / st.W) * 100, y: st.y + dy, w: st.fixed ? undefined : w, mw: w });
      v.x = Math.min(100 - w / 2, Math.max(w / 2, v.x));
      v.y = Math.max(0, v.y);
      if (!st.fixed) v.w = w;
    }
    st.v = v;
    st.it.style.left = v.x + "%"; st.it.style.top = v.y + "px";
    if (v.w && !st.fixed) st.it.style.width = v.w + "%";
    const need = st.it.offsetTop + st.it.offsetHeight + 160;
    if (need > st.cv.offsetHeight) st.cv.style.height = need + "px";
  });
  const end = () => {
    if (!st) return;
    const s0 = st; st = null;
    s0.it.classList.remove("drag");
    if (!s0.v) return;
    const lay = layoutOf(draft.theme);
    const pos = Object.assign({}, lay.pos);
    pos[s0.k] = { x: +s0.v.x.toFixed(2), y: Math.round(s0.v.y) };
    if (s0.v.w && !s0.fixed) pos[s0.k].w = +s0.v.w.toFixed(2);
    // Give everything else a fixed spot too, so nothing jumps around after the first move.
    for (const it of s0.cv.querySelectorAll(":scope > [data-k]")) {
      if (!pos[it.dataset.k]) pos[it.dataset.k] = { x: +((it.offsetLeft / s0.W) * 100).toFixed(2), y: it.offsetTop };
    }
    setLayout(lay.mode, pos);
    const keep = $("preview").scrollTop;
    touch();
    $("preview").scrollTop = keep;
  };
  pv.addEventListener("pointerup", end);
  pv.addEventListener("pointercancel", end);
})();

// ---- Cfgs: saved designs you can switch between, share as a code, or import.
const CFG_MAX = 20;
function designOf(theme) { const t = Object.assign({}, theme); delete t.cfgs; delete t.about; return JSON.parse(JSON.stringify(t)); }
function cfgList() { return Array.isArray(draft.theme.cfgs) ? draft.theme.cfgs : []; }
function cfgCode(c) { return "SPZ1:" + btoa(unescape(encodeURIComponent(JSON.stringify({ n: c.name, t: c.theme })))); }
function cfgFromCode(code) {
  const m = String(code || "").trim().match(/^SPZ1:([A-Za-z0-9+/=]+)$/);
  if (!m) throw new Error("That isn't a cfg code. It should start with SPZ1:");
  const o = JSON.parse(decodeURIComponent(escape(atob(m[1]))));
  if (!o || typeof o.t !== "object") throw new Error("That cfg code is broken.");
  return { name: String(o.n || "Imported").slice(0, 30), theme: designOf(o.t) };
}
function cfgSummary(t) {
  const bits = [];
  const pr = PRESETS[t.preset]; bits.push(t.custom ? "Custom colors" : (pr ? pr.name : "Theme"));
  if (t.fx && t.fx !== "none" && FX[t.fx]) bits.push(FX[t.fx].icon + " " + FX[t.fx].name);
  if (t.frame && t.frame !== "none" && FRAMES[t.frame]) bits.push(FRAMES[t.frame].icon + " " + FRAMES[t.frame].name);
  if (t.ring && t.ring !== "none" && RINGS[t.ring]) bits.push(RINGS[t.ring].icon + " " + RINGS[t.ring].name);
  return bits.join(" · ");
}
function cfgHtml() {
  const list = cfgList();
  const rows = list.map((c, i) => {
    const pr = Object.assign({}, PRESETS[c.theme.preset] || PRESETS.midnight, c.theme.custom || {});
    const bg = c.theme.bgImage && safeUrl(c.theme.bgImage) ? 'url("' + esc(safeUrl(c.theme.bgImage)) + '") center/cover' : pr.bg;
    return '<div class="cfg" data-ci="' + i + '"><span class="sw" style="background:' + esc(bg) + ";color:" + esc(pr.text) + '"><i style="background:' + esc(pr.btn) + '"></i></span>'
      + '<span class="ct"><b>' + esc(c.name) + "</b><small>" + esc(cfgSummary(c.theme)) + "</small></span>"
      + '<span class="ca"><button type="button" class="btn sm" data-cfg="load">Load</button>'
      + '<button type="button" class="btn sm ghost" data-cfg="menu" aria-label="More">•••</button></span>'
      + '<span class="cm" hidden><button type="button" class="btn sm ghost" data-cfg="update">Save current design here</button><button type="button" class="btn sm ghost" data-cfg="rename">Rename</button><button type="button" class="btn sm ghost" data-cfg="copy">Copy share code</button><button type="button" class="btn sm ghost danger" data-cfg="del">Delete</button></span></div>';
  }).join("");
  return '<div class="block"><p class="sec">Save this design as a cfg</p>'
    + '<p class="hint" style="margin:-4px 0 12px">Saves your colors, font, buttons, background, banner and all effects. Your links and music stay the same.</p>'
    + '<div class="cfg-new"><input class="inp" id="cfgName" maxlength="30" placeholder="Cfg ' + (list.length + 1) + '"><button type="button" class="btn" data-cfg="save">Save cfg</button></div></div>'
    + '<div class="block"><p class="sec">Your cfgs <span class="count">' + list.length + "/" + CFG_MAX + "</span></p>"
    + (rows || '<div class="empty-state">No cfgs yet. Style your page, then save it here so you can switch back any time.</div>') + "</div>"
    + '<div class="block"><p class="sec">Import a cfg</p><div class="cfg-new"><input class="inp" id="cfgImport" placeholder="Paste a code that starts with SPZ1:" autocapitalize="none" spellcheck="false"><button type="button" class="btn ghost" data-cfg="import">Import</button></div></div>';
}
function setCfgs(list) { draft.theme = Object.assign({}, draft.theme, { cfgs: list }); }
async function cfgAction(act, i) {
  const list = cfgList().slice();
  if (act === "save" || act === "import") {
    if (list.length >= CFG_MAX) { toast("You can keep " + CFG_MAX + " cfgs. Delete one first."); return; }
    let c;
    if (act === "save") {
      const nm = ($("cfgName").value || "").trim() || "Cfg " + (list.length + 1);
      c = { name: nm.slice(0, 30), theme: designOf(draft.theme) };
    } else {
      try { c = cfgFromCode($("cfgImport").value); } catch (e) { toast(e.message); return; }
    }
    list.push(c); setCfgs(list); renderPanel(); touch();
    toast((act === "save" ? "Saved “" : "Imported “") + c.name + "”. Tap Save to keep it.");
    return;
  }
  const c = list[i];
  if (!c) return;
  if (act === "load") {
    draft.theme = Object.assign({}, c.theme, { cfgs: list, about: draft.theme.about });
    document.getElementById("fonts").href = FONT_LINK;
    renderPanel(); touch();
    toast("Loaded “" + c.name + "”. Tap Save to put it on your page.");
  } else if (act === "update") {
    list[i] = { name: c.name, theme: designOf(draft.theme) }; setCfgs(list); renderPanel(); touch();
    toast("Updated “" + c.name + "”.");
  } else if (act === "rename") {
    const nm = prompt("New name", c.name);
    if (nm && nm.trim()) { list[i] = Object.assign({}, c, { name: nm.trim().slice(0, 30) }); setCfgs(list); renderPanel(); touch(); }
  } else if (act === "copy") {
    const code = cfgCode(c);
    try { await navigator.clipboard.writeText(code); toast("Code copied. Send it to a friend to share this design."); }
    catch { prompt("Copy this code", code); }
  } else if (act === "del") {
    if (!confirm("Delete “" + c.name + "”?")) return;
    list.splice(i, 1); setCfgs(list); renderPanel(); touch();
  }
}
panel.addEventListener("click", (e) => {
  const b = e.target.closest("[data-cfg]");
  if (!b) return;
  const row = b.closest(".cfg");
  if (b.dataset.cfg === "menu") { const m = row.querySelector(".cm"); m.hidden = !m.hidden; return; }
  cfgAction(b.dataset.cfg, row ? Number(row.dataset.ci) : -1);
});
panel.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && (e.target.id === "cfgName" || e.target.id === "cfgImport")) cfgAction(e.target.id === "cfgName" ? "save" : "import", -1);
});

const saveBtn = $("saveBtn");
saveBtn.addEventListener("click", async () => {
  const name = (draft.username || "").toLowerCase();
  if (!USERNAME_RE.test(name) || RESERVED.has(name)) {
    tab = "settings";
    document.querySelectorAll("[data-tab]").forEach((x) => x.setAttribute("aria-selected", String(x.dataset.tab === "settings")));
    renderPanel();
    toast("Pick a username: 3–24 letters, numbers, . _ or -");
    return;
  }
  for (const key of ["sound", "music"]) {
    if (draft[key] && draft[key].type === "youtube" && draft[key].url && !youtubeId(draft[key].url)) {
      toast("That YouTube link doesn't look right");
      return;
    }
    if (draft[key] && !draft[key].url) draft[key] = null;
  }
  if (draft.links.some((l) => l.url && !safeUrl(l.url))) {
    toast("Fix the link marked in red first");
    return;
  }
  const clash = findConflicts(draft).find((c) => !c.warn);
  if (clash) { askConflict(clash); return; }
  saveBtn.disabled = true;
  $("saveText").textContent = "Saving…";
  try {
    if (name !== saved.username && !(await usernameFree(name, saved._id))) throw new Error("@" + name + " is taken. If it's yours, claim it from Help.");
    draft.username = name;
    if (name !== saved.username) draft.usernameChosen = true;
    draft.links = draft.links.filter((l) => l.url && l.url !== (PLATFORMS[l.type] || {}).base).map((l) => Object.assign({}, l, { url: safeUrl(l.url) }));
    saved = await saveProfile(draft);
    draft = clone(saved);
    writeCache();
    updateUrl();
    renderPanel();
    touch();
    toast("Saved");
  } catch (e) {
    toast(e?.message || "Couldn't save");
  }
  saveBtn.disabled = false;
  $("saveText").textContent = "Unsaved changes";
});

$("discardBtn").addEventListener("click", () => {
  draft = clone(saved);
  renderPanel();
  touch();
});

window.addEventListener("beforeunload", (e) => {
  if (dirty) { e.preventDefault(); e.returnValue = ""; }
});

// Pick-your-@ pop-up for accounts that never chose a username.
function promptUsername() {
  const m = $("uModal");
  if (!m || !m.hidden) return;
  const inp = $("uInput"), hint = $("uHint"), go = $("uSave");
  inp.value = saved.username;
  $("uKeep").textContent = "Keep @" + saved.username;
  m.hidden = false;
  let timer = null;
  let okName = saved.username;
  const check = () => {
    const v = inp.value.toLowerCase().replace(/[^a-z0-9_.-]/g, "");
    if (v !== inp.value) inp.value = v;
    okName = null;
    go.disabled = true;
    if (!USERNAME_RE.test(v)) { hint.className = "hint"; hint.textContent = "3–24 letters, numbers, . _ or -"; return; }
    if (RESERVED.has(v)) { hint.className = "hint bad-t"; hint.textContent = "That name is reserved."; return; }
    hint.className = "hint"; hint.textContent = "Checking…";
    clearTimeout(timer);
    timer = setTimeout(async () => {
      const free = await usernameFree(v, saved._id).catch(() => false);
      if (inp.value !== v) return;
      if (free) { okName = v; go.disabled = false; hint.className = "hint ok-t"; hint.textContent = "@" + v + " is available"; }
      else { hint.className = "hint bad-t"; hint.innerHTML = "@" + esc(v) + ' is taken. <a href="/help.html?claim=' + encodeURIComponent(v) + '">Is it yours?</a>'; }
    }, 350);
  };
  inp.oninput = check;
  check();
  const finish = async (name) => {
    go.disabled = true;
    $("uKeep").disabled = true;
    hint.className = "hint"; hint.textContent = "Saving…";
    try {
      saved = await saveProfile(Object.assign({}, saved, { username: name, usernameChosen: true }));
      draft = dirty ? Object.assign(clone(draft), { username: saved.username, usernameChosen: true }) : clone(saved);
      writeCache();
      updateUrl();
      renderPanel();
      touch();
      m.hidden = true;
      toast("You're @" + saved.username);
    } catch (e) {
      hint.className = "hint bad-t"; hint.textContent = e.message || "Couldn't save. Try again.";
      go.disabled = false;
    }
    $("uKeep").disabled = false;
  };
  go.onclick = () => { if (okName) finish(okName); };
  $("uKeep").onclick = () => finish(saved.username);
}


// ---------- more customization (name, picture, card, buttons, backgrounds, cursor, intro...) ----------
// Every list is split into "Static" and "Animated".
function setBtns(map, key, cur, def, filter) {
  return Object.entries(map).filter(([k, v]) => !filter || filter(k, v)).map(([k, v]) => '<button type="button" class="opt" data-set="' + key + '" data-val="' + esc(k) + '" aria-pressed="' + ((cur || def) === k) + '">' + esc(typeof v === "string" ? v : v.name) + "</button>").join("");
}
function splitBtns(map, key, def) {
  const cur = draft.theme[key] || def;
  const st = setBtns(map, key, cur, def, (k, v) => !v.anim), an = setBtns(map, key, cur, def, (k, v) => v.anim);
  return (st ? '<p class="sub-sec">Static</p><div class="opts">' + st + "</div>" : "") + (an ? '<p class="sub-sec anim">Animated</p><div class="opts">' + an + "</div>" : "");
}
const tHex = (v, d) => (/^#[0-9a-f]{6}$/i.test(v || "") ? v : d);
let namesLoaded = false;
function loadNameFonts() {
  if (namesLoaded) return;
  namesLoaded = true;
  const fams = Object.values(NAME_FONTS).filter((f) => f.g).map((f) => "family=" + f.g).join("&");
  const l = document.createElement("link");
  l.rel = "stylesheet"; l.href = "https://fonts.googleapis.com/css2?" + fams + "&display=swap";
  document.head.appendChild(l);
}
function styleExtrasHtml() {
  const t = draft.theme;
  loadNameFonts();
  const nfont = Object.entries(NAME_FONTS).map(([k, f]) => '<button type="button" class="opt" data-set="nameFont" data-val="' + k + '" aria-pressed="' + ((t.nameFont || "page") === k) + '"' + (f.css ? ' style="font-family:' + f.css.replace(/"/g, "'") + '"' : "") + ">" + esc(f.name) + "</button>").join("");
  const c = Object.assign({}, PRESETS[t.preset] || PRESETS.midnight, t.custom || {});
  const grad = /^#[0-9a-f]{6}$/i.test(t.bg2 || "");
  return '<div class="block"><p class="sec">Name font</p><div class="opts fontgrid">' + nfont + "</div></div>"
    + '<div class="block"><p class="sec">Name style</p>' + splitBtns(NAME_FX, "nameFx", "none")
    + (t.palette === "custom"
      ? '<p class="hint" style="margin-top:10px">Using your custom effect colors. Change them at the top of the Effects tab.</p></div>'
      : '<div class="colors" style="margin-top:12px"><label>Color 1<input type="color" data-tset="nameC1" value="' + tHex(t.nameC1, "#ff5ec4") + '"></label><label>Color 2<input type="color" data-tset="nameC2" value="' + tHex(t.nameC2, "#7c5cff") + '"></label></div>'
        + '<p class="hint" style="margin-top:6px">Gradient, glow and neon styles (plus gradient buttons and the bio gradient) use these colors. To recolor everything at once, use Effect colors at the top of the Effects tab.</p></div>')
    + '<div class="block"><p class="sec">Bio style</p>' + splitBtns(BIO_FX, "bioFx", "none")
    + (t.bioFx === "rotate" ? '<p class="hint" style="margin-top:8px">Put each line of your bio on its own line. They take turns showing.</p>' : "") + "</div>"
    + '<div class="block"><p class="sec">Profile picture</p><p class="sub-sec">Shape</p><div class="opts">' + setBtns(AV_SHAPES, "avShape", t.avShape, "circle")
    + '</div><p class="sub-sec">Size</p><div class="opts">' + setBtns(AV_SIZES, "avSize", t.avSize, "m") + "</div>"
    + '<p class="sub-sec">Effect</p>' + splitBtns(AV_FX, "avFx", "none") + "</div>"
    + '<div class="block"><p class="sec">Card</p><p class="hint" style="margin:-4px 0 4px">Puts your profile on a panel in front of the background.</p>' + splitBtns(CARDS, "card", "none")
    + (t.card && t.card !== "none" ? '<label class="range">See-through<input type="range" min="0" max="100" step="5" data-tset="cardOp" value="' + (t.cardOp === undefined ? 60 : t.cardOp) + '"><span>Solid</span></label>' : "")
    + '<label class="toggle" style="margin-top:10px">3D tilt when you move your mouse or finger <small class="anim-tag">Animated</small><input type="checkbox" data-tcheck="tilt"' + (t.tilt ? " checked" : "") + "></label></div>"
    + '<div class="block"><p class="sec">Button style</p>' + splitBtns(BTN_STYLES, "btnStyle", "default")
    + '<p class="sub-sec anim">Hover effect</p><div class="opts">' + setBtns(BTN_HOVER, "btnHover", t.btnHover, "lift") + "</div>"
    + '<label class="toggle" style="margin-top:12px">App-colored logos<input type="checkbox" data-tcheck="brandIcons"' + (t.brandIcons ? " checked" : "") + "></label>"
    + '<label class="toggle" style="margin-top:8px">Text on the left<input type="checkbox" data-tcheck="alignLeft"' + (t.align === "left" ? " checked" : "") + "></label></div>"
    + '<div class="block"><p class="sec">Gradient background</p><label class="toggle">Blend into a second color<input type="checkbox" data-tcheck="grad"' + (grad ? " checked" : "") + "></label>"
    + (grad ? '<div class="colors" style="margin-top:12px"><label>Second color<input type="color" data-tset="bg2" value="' + t.bg2 + '"></label></div><label class="range">Angle<input type="range" min="0" max="360" step="15" data-tset="bgAngle" value="' + (Number.isFinite(+t.bgAngle) && t.bgAngle !== undefined ? t.bgAngle : 160) + '"><span>' + (Number.isFinite(+t.bgAngle) && t.bgAngle !== undefined ? t.bgAngle : 160) + "°</span></label>" : "")
    + (t.bgImage ? '<p class="hint" style="margin-top:8px">Your background image covers the gradient. Remove it to see the gradient.</p>' : "")
    + (grad || c ? "" : "") + "</div>";
}
function effectsExtrasHtml() {
  const t = draft.theme;
  const cur = t.cursor || "none";
  return '<div class="block"><p class="sec">Background pattern</p>' + splitBtns(BG_FX, "bgFx", "none") + "</div>"
    + '<div class="block"><p class="sec">Cursor</p><p class="sub-sec">Static</p><div class="opts">' + setBtns(CURSORS, "cursor", cur, "none") + "</div>"
    + (cur === "custom" ? '<div class="field" style="margin:12px 0 0"><label for="curEmoji">Your cursor emoji</label><input class="inp" id="curEmoji" maxlength="8" data-tset="cursorEmoji" placeholder="🦈" value="' + esc(t.cursorEmoji || "") + '"></div>' : "")
    + '<p class="sub-sec anim">Animated trail</p><div class="opts">' + setBtns(TRAILS, "trail", t.trail, "none", (k) => k === "none") + "</div>"
    + Object.entries(TRAIL_GROUPS).map(([g, label]) => '<p class="sub-sec small">' + label + '</p><div class="opts">' + setBtns(TRAILS, "trail", t.trail, "none", (k, v) => v.g === g) + "</div>").join("")
    + (t.trail && t.trail !== "none" ? '<p class="sub-sec small">Trail size</p><div class="opts">' + setBtns(TRAIL_SIZES, "trailSize", t.trailSize, "m") + "</div>" : "")
    + '<p class="sub-sec">Preview</p><div class="cur-demo" id="curDemo" aria-label="Cursor preview"></div>'
    + '<p class="hint" style="margin-top:8px">Phones don\'t have a cursor, so this shows what visitors on a computer see. The trail also follows people\'s fingers on phones.</p></div>'
    + '<div class="block"><p class="sec">Entrance animation</p><p class="sub-sec anim">Animated</p><div class="opts">' + setBtns(INTROS, "intro", t.intro, "none") + "</div>"
    + '<button type="button" class="btn sm ghost" data-replay style="margin-top:10px">▶ Replay</button></div>'
    + '<div class="block"><p class="sec">Tab title</p><p class="sub-sec anim">Animated</p><div class="opts">' + setBtns(TAB_FX, "tabFx", t.tabFx, "none") + "</div>"
    + '<p class="hint" style="margin-top:8px">Animates your name in the browser tab on your page.</p></div>'
    + '<div class="block"><p class="sec">Enter screen</p><label class="toggle">"Click to enter" screen before your page<input type="checkbox" data-tcheck="splash"' + (t.splash ? " checked" : "") + "></label>"
    + (t.splash ? '<div class="field" style="margin:12px 0 0"><label for="spText">Text</label><input class="inp" id="spText" maxlength="40" data-tset="splashText" placeholder="click to enter" value="' + esc(t.splashText || "") + '"></div><p class="hint" style="margin-top:6px">Visitors tap it first, so your music starts with sound. Shows on your real page, not in this preview.</p>' : "")
    + "</div>";
}
function detailsEditHtml() {
  const a = draft.theme.about || {};
  const picked = Array.isArray(a.badges) ? a.badges : [];
  const badges = Object.entries(BADGES).map(([k, [e, n]]) => '<button type="button" class="opt badge-opt" data-badge="' + k + '" aria-pressed="' + picked.includes(k) + '">' + e + " " + esc(n) + "</button>").join("");
  return '<div class="card" style="margin-top:16px"><p class="sec">Profile details</p>'
    + '<div class="row2x"><div class="field"><label for="ab-pr">Pronouns</label><input class="inp" id="ab-pr" data-about="pronouns" maxlength="24" placeholder="he/him" value="' + esc(a.pronouns || "") + '"></div>'
    + '<div class="field"><label for="ab-loc">Location</label><input class="inp" id="ab-loc" data-about="location" maxlength="40" placeholder="Indiana" value="' + esc(a.location || "") + '"></div></div>'
    + '<div class="field"><label for="ab-st">Status</label><div class="status-in"><input class="inp" id="ab-se" data-about="statusEmoji" maxlength="8" placeholder="🎮" value="' + esc(a.statusEmoji || "") + '" aria-label="Status emoji"><input class="inp" id="ab-st" data-about="status" maxlength="80" placeholder="What are you up to?" value="' + esc(a.status || "") + '"></div></div>'
    + '<div class="field"><label>Badges <span class="hint">(pick up to 8)</span></label><div class="opts">' + badges + "</div></div>"
    + '<label class="toggle">Show how many people viewed my page<input type="checkbox" data-tcheck="showViews"' + (draft.theme.showViews ? " checked" : "") + "></label>"
    + '<p class="sec" style="margin-top:18px">Search</p>'
    + '<label class="toggle">Search button on my page (🔍 in the top corner)<input type="checkbox" data-about-check="searchBtn"' + (a.searchBtn !== false ? " checked" : "") + "></label>"
    + '<label class="toggle" style="margin-top:8px">Show my page in search<input type="checkbox" data-about-check="search"' + (a.search !== false ? " checked" : "") + "></label>"
    + '<label class="toggle" style="margin-top:8px">Let people find me by the usernames in my links<input type="checkbox" data-about-check="linkSearch"' + (a.linkSearch !== false && a.search !== false ? " checked" : "") + (a.search === false ? " disabled" : "") + "></label>"
    + '<p class="hint" style="margin-top:6px">Search finds your @' + esc(draft.username || "username") + ' and, if the second switch is on, handles like your TikTok or Instagram @. Changes show up in search within about 5 minutes.</p>'
    + "</div>";
}
panel.addEventListener("click", (e) => {
  const b = e.target.closest("[data-set],[data-badge],[data-replay]");
  if (!b) return;
  if (b.hasAttribute("data-replay")) { touch(false); return; }
  if (b.dataset.badge) {
    const a = Object.assign({}, draft.theme.about || {});
    const list = Array.isArray(a.badges) ? a.badges.slice() : [];
    const i = list.indexOf(b.dataset.badge);
    if (i >= 0) list.splice(i, 1);
    else if (list.length >= 8) { toast("You can show up to 8 badges."); return; }
    else list.push(b.dataset.badge);
    a.badges = list;
    draft.theme = Object.assign({}, draft.theme, { about: a });
  } else {
    draft.theme = Object.assign({}, draft.theme, { [b.dataset.set]: b.dataset.val });
  }
  const y = panel.scrollTop, wy = scrollY;
  renderPanel();
  panel.scrollTop = y; scrollTo(scrollX, wy);
  touch();
});
panel.addEventListener("input", (e) => {
  const el = e.target;
  if (el.dataset.tset) {
    const k = el.dataset.tset, v = el.type === "range" ? Number(el.value) : el.value;
    draft.theme = Object.assign({}, draft.theme, { [k]: v });
    if (el.type === "range" && el.nextElementSibling && k === "bgAngle") el.nextElementSibling.textContent = v + "°";
    if ($("curDemo") && /^(cursorEmoji|pal[123])$/.test(k)) cursorDemo($("curDemo"), draft.theme);
    touch();
  } else if (el.dataset.about) {
    const a = Object.assign({}, draft.theme.about || {}, { [el.dataset.about]: el.value });
    draft.theme = Object.assign({}, draft.theme, { about: a });
    touch();
  }
});
panel.addEventListener("change", (e) => {
  const el = e.target;
  if (!el.dataset.tcheck) return;
  const k = el.dataset.tcheck, set = {};
  if (k === "alignLeft") set.align = el.checked ? "left" : "center";
  else if (k === "grad") set.bg2 = el.checked ? "#7c5cff" : "";
  else set[k] = el.checked;
  draft.theme = Object.assign({}, draft.theme, set);
  if (k === "grad" || k === "splash") renderPanel();
  touch();
});

// Effect colors: Default keeps each effect's own colors; Custom recolors everything (animations too).
function paletteHtml() {
  const t = draft.theme, custom = t.palette === "custom";
  const c = [tHex(t.pal1, "#ff3d77"), tHex(t.pal2, "#7c5cff"), tHex(t.pal3, "#22d3ee")];
  const presets = Object.entries(PALETTES).map(([k, [n, a, b, d]]) => '<button type="button" class="palopt" data-palpick="' + k + '" aria-pressed="' + (custom && c[0] === a && c[1] === b && c[2] === d) + '"><i style="background:linear-gradient(135deg,' + a + " 0 33%," + b + " 33% 66%," + d + ' 66%)"></i>' + esc(n) + "</button>").join("");
  return '<div class="block pal-block"><p class="sec">Effect colors</p><div class="opts">'
    + '<button type="button" class="opt" data-set="palette" data-val="default" aria-pressed="' + !custom + '">Default</button>'
    + '<button type="button" class="opt" data-set="palette" data-val="custom" aria-pressed="' + custom + '">Custom colors</button></div>'
    + (custom
      ? '<p class="hint" style="margin-top:10px">Recolors every effect: glows, rainbows, animated backgrounds, name and button styles, cards, confetti and cursor trails.</p>'
        + '<div class="colors" style="margin-top:12px"><label>Main<input type="color" data-tset="pal1" value="' + c[0] + '"></label><label>Second<input type="color" data-tset="pal2" value="' + c[1] + '"></label><label>Third<input type="color" data-tset="pal3" value="' + c[2] + '"></label></div>'
        + '<p class="sub-sec">Quick picks</p><div class="opts">' + presets + "</div>"
        + '<label class="toggle" style="margin-top:12px">Tint emoji to match (falling emoji, decorations, frames)<input type="checkbox" data-tcheck="palTint"' + (t.palTint ? " checked" : "") + "></label>"
      : '<p class="hint" style="margin-top:10px">Every effect uses its own colors. Pick Custom colors to make everything match.</p>')
    + lockHtml() + "</div>";
}
panel.addEventListener("click", (e) => {
  const b = e.target.closest("[data-palpick]");
  if (!b) return;
  const p = PALETTES[b.dataset.palpick];
  draft.theme = Object.assign({}, draft.theme, { palette: "custom", pal1: p[1], pal2: p[2], pal3: p[3] });
  const y = panel.scrollTop, wy = scrollY;
  renderPanel(); panel.scrollTop = y; scrollTo(scrollX, wy);
  touch();
});

panel.addEventListener("change", (e) => {
  const el = e.target;
  if (!el.dataset.aboutCheck) return;
  const a = Object.assign({}, draft.theme.about || {}, { [el.dataset.aboutCheck]: el.checked });
  draft.theme = Object.assign({}, draft.theme, { about: a });
  if (el.dataset.aboutCheck === "search") renderPanel();
  touch();
});

// Section headers: open/close, and "Open all" / "Close all".
panel.addEventListener("click", (e) => {
  const h = e.target.closest(".acc-h");
  const all = e.target.closest("[data-acc]");
  if (all) {
    panel.querySelectorAll(".acc").forEach((b) => { b.classList.toggle("open", all.dataset.acc === "open"); b.querySelector(".acc-h").setAttribute("aria-expanded", String(all.dataset.acc === "open")); if (all.dataset.acc === "open") openSecs.add(b.dataset.key); else openSecs.delete(b.dataset.key); });
    return;
  }
  if (!h) return;
  const b = h.parentElement, open = !b.classList.contains("open");
  b.classList.toggle("open", open);
  h.setAttribute("aria-expanded", String(open));
  if (open) openSecs.add(b.dataset.key); else openSecs.delete(b.dataset.key);
});
// Keep each section's summary up to date as you change things.
const refreshSummaries = () => panel.querySelectorAll(".acc").forEach((b) => { const v = b.querySelector(".acc-h .v"); if (v) v.textContent = summaryOf(b.querySelector(".acc-b")); });
panel.addEventListener("change", () => setTimeout(refreshSummaries, 0));

// Phones: the preview is a small live window in the corner; tap it to see it full size.
const side = document.querySelector(".side");
const isPhone = () => matchMedia("(max-width:920px)").matches;
function openPreview(on) {
  if (!side) return;
  side.classList.toggle("open", on);
  document.body.classList.toggle("pv-lock", on && isPhone());
}
side && side.querySelector(".pv-open").addEventListener("click", () => openPreview(true));
side && side.querySelector(".pv-close").addEventListener("click", () => {
  openPreview(false);
  // Done also stops "Move things" so the page scrolls normally again.
  if (editing) { editing = false; renderPanel(); touch(); }
});
side && side.addEventListener("click", (e) => { if (e.target === side && isPhone()) openPreview(false); });

// Colors section handlers
panel.addEventListener("input", (e) => {
  const el = e.target;
  if (el.dataset.ccown) {
    const k = el.dataset.ccown;
    if (COLOR_BASE[k]) {
      draft.theme.custom = Object.assign({}, PRESETS[draft.theme.preset] || PRESETS.midnight, draft.theme.custom || {}, { [k]: el.value });
      document.querySelectorAll("[data-preset]").forEach((b) => b.setAttribute("aria-pressed", "false"));
    } else { const cs = colorsState(); cs.c[k] = el.value; setColors(cs); }
    el.classList.remove("unset");
    const row = el.closest(".cc-row"), th = row && row.querySelector(".cc-theme");
    if (th) th.replaceWith(Object.assign(document.createElement("button"), { type: "button", className: "cc-reset", textContent: "↺", ariaLabel: "Back to theme color" }));
    const rb = row && row.querySelector(".cc-reset"); if (rb) rb.dataset.ccreset = k;
    touch();
  } else if (el.hasAttribute("data-cclock")) {
    const cs = colorsState(); cs.lock = el.value; cs.last = el.value; setColors(cs);
    panel.querySelectorAll(".cc-lockdot").forEach((d) => (d.style.background = el.value));
    panel.querySelectorAll("[data-ccsw]").forEach((b) => b.removeAttribute("aria-pressed"));
    touch();
  }
});
const keepScroll = (fn) => { const y = scrollY; fn(); renderPanel(); scrollTo(scrollX, y); touch(); };
panel.addEventListener("click", (e) => {
  const b = e.target.closest("[data-ccmode],[data-ccsw],[data-ccreset],[data-ccall],[data-ccclear]");
  if (!b) return;
  const cs = colorsState();
  keepScroll(() => {
    if (b.dataset.ccmode === "lock" && !cs.lock) { cs.lock = cs.last || tHex((draft.theme.custom || {}).text, "") || "#7c5cff"; cs.last = cs.lock; }
    else if (b.dataset.ccmode === "each") cs.lock = "";
    else if (b.dataset.ccsw) { cs.lock = cs.last = b.dataset.ccsw; }
    else if (b.dataset.ccreset) { delete cs.c[b.dataset.ccreset]; if (b.dataset.ccreset === "glow") { const t2 = Object.assign({}, draft.theme); delete t2.fxColor; draft.theme = t2; } }
    else if (b.dataset.ccall) cs.skip = b.dataset.ccall === "1" ? [] : COLOR_ITEMS.flatMap(([, l]) => l.map((x) => x[0]));
    else if (b.dataset.ccclear) { if (!confirm("Set every color back to your theme's colors?")) return; cs.c = {}; const t = Object.assign({}, draft.theme); delete t.custom; draft.theme = t; }
    setColors(cs);
  });
});
panel.addEventListener("change", (e) => {
  const el = e.target;
  if (!el.dataset.ccin) return;
  const cs = colorsState(), k = el.dataset.ccin;
  cs.skip = cs.skip.filter((x) => x !== k);
  if (!el.checked) cs.skip.push(k);
  keepScroll(() => setColors(cs));
});
