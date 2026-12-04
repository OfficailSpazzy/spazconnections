import { subscribeMember, getMemberState } from "/js/wix/member-store.js";
import {
  esc, safeUrl, renderPage, pageUrl, youtubeId, profileByOwner, usernameFree, saveProfile, toast,
  PLATFORMS, PRESETS, FONTS, SHAPES, FONT_LINK, DEFAULT_THEME, USERNAME_RE, RESERVED
} from "/js/lh.js?v=8";
import { mountSession } from "/js/session.js";
import { loggedInHint } from "/js/wix/auth.js";
import { uploadImage, uploadSound } from "/js/upload.js?v=8";

mountSession(document.getElementById("session"), { dashboardLink: false });
document.getElementById("fonts").href = FONT_LINK;

const $ = (id) => document.getElementById(id);
const clone = (o) => JSON.parse(JSON.stringify(o));
const uid = () => Math.random().toString(36).slice(2, 9);

let member = null;
let saved = null;
let draft = null;
let tab = "profile";
let dirty = false;
let started = false;

// Show the last saved copy of your page instantly, then refresh it from Wix in the background.
const CACHE = "sc_dash";
function readCache() { try { return JSON.parse(localStorage.getItem(CACHE) || "null"); } catch { return null; } }
function writeCache() { try { localStorage.setItem(CACHE, JSON.stringify({ memberId: member ? member.id : (cached && cached.memberId), profile: saved })); } catch {} }
function dropCache() { try { localStorage.removeItem(CACHE); } catch {} }
const cached = loggedInHint() ? readCache() : null;
if (cached && cached.profile) show(cached.profile);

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

async function start() {
  const warm = cached && cached.memberId === member.id;
  let p = await profileByOwner(member.id);
  if (warm && p) {
    if (!dirty) show(p);
    writeCache();
    return;
  }
  if (!p) {
    let claim = "";
    try { claim = sessionStorage.getItem("claim") || ""; } catch {}
    const base = (claim || member.nickname || (member.loginEmail || "").split("@")[0] || "user").toLowerCase().replace(/[^a-z0-9_.-]/g, "").slice(0, 20);
    let name = base.length >= 3 ? base : base + "user";
    if (RESERVED.has(name) || !(await usernameFree(name))) name = (name.slice(0, 18) + Math.floor(Math.random() * 9000 + 1000));
    p = {
      username: name,
      displayName: member.displayName || name,
      bio: "",
      avatar: member.photoUrl || "",
      links: [],
      theme: clone(DEFAULT_THEME)
    };
    p = await saveProfile(p);
    try { sessionStorage.removeItem("claim"); } catch {}
    toast("Your page is ready!");
  }
  show(p);
  writeCache();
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

function touch(mark = true) {
  if (mark) dirty = JSON.stringify(draft) !== JSON.stringify(saved);
  $("savebar").classList.toggle("show", dirty);
  renderPage($("preview"), draft, { preview: true });
}

document.querySelectorAll("[data-tab]").forEach((b) => b.addEventListener("click", () => {
  tab = b.dataset.tab;
  document.querySelectorAll("[data-tab]").forEach((x) => x.setAttribute("aria-selected", String(x === b)));
  renderPanel();
}));

function renderPanel() {
  const panel = $("panel");
  if (tab === "profile") panel.innerHTML = profileHtml();
  else if (tab === "links") panel.innerHTML = linksHtml();
  else panel.innerHTML = lookHtml();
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

function soundSection() {
  const snd = draft.sound || { type: "none" };
  const type = snd.url ? snd.type : (snd.type || "none");
  const seg = [["none", "None"], ["file", "Upload MP3/MP4"], ["youtube", "YouTube link"]]
    .map(([k, l]) => '<button type="button" data-sndtype="' + k + '" aria-selected="' + (type === k) + '">' + l + "</button>").join("");
  let body = "";
  if (type === "file") {
    body = '<div class="up-row"><label class="btn sm ghost" for="sndFile">' + (snd.url ? "Replace file" : "Choose file") + '</label><input id="sndFile" type="file" accept="audio/*,video/mp4,.mp3,.mp4,.m4a,.wav" hidden>'
      + '<span class="hint" id="sndStatus">' + (snd.url ? "File uploaded ✓" : "MP3 or MP4, up to 25 MB") + "</span></div>";
  } else if (type === "youtube") {
    const bad = snd.url && !youtubeId(snd.url);
    body = '<input class="inp' + (bad ? " bad" : "") + '" id="sndYt" placeholder="https://youtube.com/watch?v=…" value="' + esc(snd.type === "youtube" ? snd.url : "") + '">'
      + '<span class="hint">Paste a YouTube or YouTube Music link.</span>';
  }
  const title = type === "none" ? "" : '<div class="field" style="margin:12px 0 0"><label for="sndTitle">Title</label><input class="inp" id="sndTitle" maxlength="60" placeholder="Song name" value="' + esc(snd.title || "") + '"></div>';
  return '<div class="card" style="margin-top:16px"><p class="sec">Sound</p><div class="seg" style="margin-bottom:14px">' + seg + "</div>" + body + title + "</div>";
}

function profileHtml() {
  return '<div class="card">'
    + '<div class="field"><label>Profile picture</label><div class="av-row">' + avatarPreview()
    + '<div class="av-actions"><label class="btn sm" for="avFile">Upload photo</label><input id="avFile" type="file" accept="image/*" hidden>'
    + (draft.avatar ? '<button class="btn sm ghost" type="button" id="avRemove">Remove</button>' : "")
    + '<span class="hint" id="avStatus">JPG, PNG or GIF</span></div></div></div>'
    + '<div class="field"><label for="f-username">Username</label><input class="inp" id="f-username" data-k="username" value="' + esc(draft.username) + '" autocapitalize="none" spellcheck="false"><span class="hint" id="uhint">' + esc(location.host) + "/p.html?u=" + esc(draft.username) + "</span></div>"
    + '<div class="field"><label for="f-displayName">Display name</label><input class="inp" id="f-displayName" data-k="displayName" maxlength="40" value="' + esc(draft.displayName) + '"></div>'
    + '<div class="field" style="margin-bottom:0"><label for="f-bio">Bio</label><textarea class="inp" id="f-bio" data-k="bio" maxlength="200" placeholder="A line or two about you">' + esc(draft.bio) + "</textarea></div>"
    + "</div>" + soundSection();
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
  const color = (k, label, d) => "<label>" + label + '<input type="color" data-color="' + k + '" value="' + hex(c[k], d) + '"></label>';
  return '<div class="block"><p class="sec">Theme</p><div class="presets">' + presets + "</div></div>"
    + '<div class="block"><p class="sec">Colors</p><div class="colors">'
    + color("bg", "Background", "#0f0f17") + color("text", "Text", "#ffffff") + color("btn", "Buttons", "#1e1e2e") + color("btnText", "Button text", "#ffffff")
    + "</div>"
    + '<label class="toggle">Outlined buttons<input type="checkbox" data-outline' + (c.outline ? " checked" : "") + "></label></div>"
    + '<div class="block"><p class="sec">Font</p><div class="opts">' + fonts + "</div></div>"
    + '<div class="block"><p class="sec">Button shape</p><div class="opts">' + shapes + "</div></div>";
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
    draft.theme.preset = b.dataset.preset;
    draft.theme.custom = null;
    renderPanel();
  } else if (b.dataset.font) {
    draft.theme.font = b.dataset.font;
    renderPanel();
  } else if (b.dataset.shape) {
    draft.theme.shape = b.dataset.shape;
    renderPanel();
  } else return;
  touch();
});

// Uploads and sound controls on the Profile tab.
panel.addEventListener("change", async (e) => {
  const el = e.target;
  if (el.id === "avFile" && el.files[0]) {
    const st = $("avStatus");
    st.textContent = "Uploading…";
    try {
      draft.avatar = await uploadImage(el.files[0]);
      renderPanel();
      touch();
      toast("Picture uploaded. Tap Save to keep it.");
    } catch (err) {
      st.textContent = err.message;
    }
  }
  if (el.id === "sndFile" && el.files[0]) {
    const st = $("sndStatus");
    st.textContent = "Uploading… (big files take a bit)";
    try {
      const url = await uploadSound(el.files[0]);
      const title = (draft.sound && draft.sound.title) || el.files[0].name.replace(/\.\w+$/, "");
      draft.sound = { type: "file", url, title };
      renderPanel();
      touch();
      toast("Sound uploaded. Tap Save to keep it.");
    } catch (err) {
      st.textContent = err.message;
    }
  }
});
panel.addEventListener("input", (e) => {
  const el = e.target;
  if (el.id === "sndYt") {
    draft.sound = { type: "youtube", url: el.value.trim(), title: (draft.sound && draft.sound.title) || "" };
    el.classList.toggle("bad", !!el.value.trim() && !youtubeId(el.value));
    touch();
  } else if (el.id === "sndTitle") {
    draft.sound = Object.assign({}, draft.sound || {}, { title: el.value });
    touch();
  }
});
panel.addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  if (b.id === "avRemove") {
    draft.avatar = "";
    renderPanel();
    touch();
  } else if (b.dataset.sndtype) {
    const t = b.dataset.sndtype;
    const cur = draft.sound || {};
    draft.sound = t === "none" ? null : (cur.type === t ? cur : { type: t, url: "", title: cur.title || "" });
    renderPanel();
    touch();
  }
});

const saveBtn = $("saveBtn");
saveBtn.addEventListener("click", async () => {
  const name = (draft.username || "").toLowerCase();
  if (!USERNAME_RE.test(name) || RESERVED.has(name)) {
    tab = "profile";
    document.querySelectorAll("[data-tab]").forEach((x) => x.setAttribute("aria-selected", String(x.dataset.tab === "profile")));
    renderPanel();
    toast("Pick a username: 3–24 letters, numbers, . _ or -");
    return;
  }
  if (draft.sound && draft.sound.type === "youtube" && draft.sound.url && !youtubeId(draft.sound.url)) {
    toast("That YouTube link doesn't look right");
    return;
  }
  if (draft.sound && !draft.sound.url) draft.sound = null;
  if (draft.links.some((l) => l.url && !safeUrl(l.url))) {
    toast("Fix the link marked in red first");
    return;
  }
  saveBtn.disabled = true;
  $("saveText").textContent = "Saving…";
  try {
    if (name !== saved.username && !(await usernameFree(name, saved._id))) throw new Error("That username is taken.");
    draft.username = name;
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
