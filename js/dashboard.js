import { subscribeMember, getMemberState } from "/js/wix/member-store.js";
import {
  esc, safeUrl, renderPage, pageUrl, profileByOwner, usernameFree, saveProfile, toast,
  PLATFORMS, PRESETS, FONTS, SHAPES, FONT_LINK, DEFAULT_THEME, USERNAME_RE, RESERVED
} from "/js/lh.js";
import { mountSession } from "/js/session.js";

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

subscribeMember(onMember);
onMember(getMemberState());

function onMember(s) {
  if (s.loading || started) return;
  if (!s.loggedIn) {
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
  let p = await profileByOwner(member.id);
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
  saved = p;
  draft = clone(p);
  $("gate").hidden = true;
  $("app").hidden = false;
  updateUrl();
  renderPanel();
  touch(false);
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

function profileHtml() {
  return '<div class="card">'
    + '<div class="field"><label for="f-username">Username (your URL)</label><input class="inp" id="f-username" data-k="username" value="' + esc(draft.username) + '" autocapitalize="none" spellcheck="false"><small id="uhint" style="color:var(--mute)">' + esc(location.host) + "/p.html?u=" + esc(draft.username) + "</small></div>"
    + '<div class="field"><label for="f-displayName">Display name</label><input class="inp" id="f-displayName" data-k="displayName" maxlength="40" value="' + esc(draft.displayName) + '"></div>'
    + '<div class="field"><label for="f-bio">Bio</label><textarea class="inp" id="f-bio" data-k="bio" maxlength="200">' + esc(draft.bio) + "</textarea></div>"
    + '<div class="field"><label for="f-avatar">Profile picture URL</label><input class="inp" id="f-avatar" data-k="avatar" placeholder="https://…/photo.jpg" value="' + esc(draft.avatar) + '"><small style="color:var(--mute)">Paste a link to an image. Leave empty to show your first initial.</small></div>'
    + "</div>";
}

function linksHtml() {
  const opts = (sel) => Object.entries(PLATFORMS).map(([k, v]) => '<option value="' + k + '"' + (k === sel ? " selected" : "") + ">" + esc(v.name) + "</option>").join("");
  const rows = draft.links.map((l, i) => {
    const bad = l.url && !safeUrl(l.url);
    return '<div class="lrow' + (l.on === false ? " off" : "") + '" data-i="' + i + '">'
      + '<div class="grip"><button class="mv" type="button" data-act="up" aria-label="Move up">&uarr;</button><button class="mv" type="button" data-act="down" aria-label="Move down">&darr;</button></div>'
      + '<select class="inp" data-lk="type" aria-label="Platform">' + opts(l.type) + "</select>"
      + '<input class="inp url' + (bad ? " bad" : "") + '" data-lk="url" placeholder="' + esc((PLATFORMS[l.type] || PLATFORMS.link).base) + 'yourname" value="' + esc(l.url) + '" aria-label="Link URL">'
      + '<div class="tools"><button type="button" data-act="toggle" aria-label="Show or hide">' + (l.on === false ? "&#9675;" : "&#9679;") + '</button><button type="button" data-act="del" aria-label="Delete">&times;</button></div>'
      + '<input class="inp lbl" data-lk="label" placeholder="Button text (optional)" value="' + esc(l.label) + '" aria-label="Button text">'
      + "</div>";
  }).join("");
  const quick = ["instagram", "tiktok", "youtube", "x", "snapchat", "twitch", "discord", "spotify", "link"]
    .map((k) => '<button class="chip" type="button" data-add="' + k + '">+ ' + esc(PLATFORMS[k].name) + "</button>").join("");
  return '<h2 class="sec">Add a link</h2><div style="margin-bottom:14px">' + quick + "</div>"
    + (rows || '<p style="color:var(--mute)">No links yet. Tap a platform above to add one.</p>')
    + '<p style="color:var(--mute);font-size:13px">&#9679; shown on your page &nbsp; &#9675; hidden</p>';
}

function lookHtml() {
  const t = draft.theme;
  const presets = Object.entries(PRESETS).map(([k, p]) => '<button type="button" class="preset" data-preset="' + k + '" aria-pressed="' + (t.preset === k && !t.custom) + '" style="background:' + p.bg + ";color:" + p.text + '">' + esc(p.name) + "</button>").join("");
  const fonts = Object.entries(FONTS).map(([k, f]) => '<button type="button" class="opt" data-font="' + k + '" aria-pressed="' + (t.font === k) + '" style="font-family:' + f.css.replace(/"/g, "'") + '">' + esc(f.name) + "</button>").join("");
  const shapes = Object.keys(SHAPES).map((k) => '<button type="button" class="opt" data-shape="' + k + '" aria-pressed="' + (t.shape === k) + '" style="border-radius:' + SHAPES[k] + '">' + k[0].toUpperCase() + k.slice(1) + "</button>").join("");
  const c = Object.assign({}, PRESETS[t.preset] || PRESETS.midnight, t.custom || {});
  const hex = (v, d) => (/^#[0-9a-f]{6}$/i.test(v) ? v : d);
  const color = (k, label, d) => '<label>' + label + '<input type="color" data-color="' + k + '" value="' + hex(c[k], d) + '"></label>';
  return '<h2 class="sec">Theme</h2><div class="presets">' + presets + "</div>"
    + '<h2 class="sec">Custom colors</h2><div class="colors">'
    + color("bg", "Background", "#0f0f17") + color("text", "Text", "#ffffff") + color("btn", "Buttons", "#1e1e2e") + color("btnText", "Button text", "#ffffff")
    + "</div>"
    + '<label class="check"><input type="checkbox" data-outline' + (c.outline ? " checked" : "") + "> Outlined buttons</label>"
    + '<h2 class="sec">Font</h2><div class="opts">' + fonts + "</div>"
    + '<h2 class="sec">Button shape</h2><div class="opts">' + shapes + "</div>";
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
    updateUrl();
    renderPanel();
    touch();
    toast("Saved");
  } catch (e) {
    toast(e?.message || "Couldn't save");
  }
  saveBtn.disabled = false;
  $("saveText").textContent = "You have unsaved changes";
});

$("discardBtn").addEventListener("click", () => {
  draft = clone(saved);
  renderPanel();
  touch();
});

window.addEventListener("beforeunload", (e) => {
  if (dirty) { e.preventDefault(); e.returnValue = ""; }
});
