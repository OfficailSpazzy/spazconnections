import { mountSession } from "/js/session.js";
import { esc, safeUrl } from "/js/lh.js?v=30";
import { loadProducts, money } from "/js/shopdata.js?v=1";

mountSession(document.getElementById("session"));
const grid = document.getElementById("grid"), chips = document.getElementById("chips");
let items = [], cat = "All";

function img(p, cls) {
  const u = p.image && safeUrl(p.image);
  return u ? '<img src="' + esc(u) + '" alt="' + esc(p.name) + '" loading="lazy">' : '<span class="ph">' + esc((p.name || "?").charAt(0).toUpperCase()) + "</span>";
}
function badge(p) {
  if (p.soldOut) return '<span class="badge out">Sold out</span>';
  if (!p.buyUrl) return '<span class="badge">Coming soon</span>';
  return "";
}

function render() {
  const cats = ["All", ...new Set(items.map((p) => p.category).filter(Boolean))];
  chips.hidden = cats.length < 3;
  chips.innerHTML = cats.map((c) => '<button type="button" class="chip" data-c="' + esc(c) + '" aria-pressed="' + (c === cat) + '">' + esc(c) + "</button>").join("");
  const list = items.filter((p) => cat === "All" || p.category === cat);
  grid.innerHTML = list.length
    ? '<div class="grid">' + list.map((p) => '<button type="button" class="prod" data-id="' + esc(p._id) + '"><div class="img">' + img(p) + badge(p) + '</div><div class="body">'
      + (p.category ? '<span class="cat">' + esc(p.category) + "</span>" : "") + '<span class="nm">' + esc(p.name) + '</span><span class="pr">' + money(p.price) + "</span></div></button>").join("") + "</div>"
    : '<div class="empty"><h2>Opening soon</h2><p>Nothing here yet. Check back later.</p></div>';
}

function openProduct(p) {
  const buy = p.buyUrl && safeUrl(p.buyUrl);
  const m = document.createElement("div");
  m.className = "modal";
  m.innerHTML = '<div class="sheet" role="dialog" aria-label="' + esc(p.name) + '"><button class="x" type="button" aria-label="Close">✕</button><div class="big">' + img(p) + '</div><div class="info">'
    + (p.category ? '<span class="hint">' + esc(p.category) + "</span>" : "") + "<h2>" + esc(p.name) + '</h2><div class="pr">' + money(p.price) + "</div>"
    + (p.description ? '<p class="desc">' + esc(p.description) + "</p>" : "")
    + (p.soldOut ? '<button class="btn" disabled>Sold out</button>'
      : buy ? '<a class="btn" href="' + esc(buy) + '" target="_blank" rel="noopener">Buy now</a>'
      : '<button class="btn" disabled>Coming soon</button><p class="note">This item isn\'t for sale yet.</p>')
    + "</div></div>";
  document.body.appendChild(m);
  const close = () => { m.remove(); document.removeEventListener("keydown", esc_); };
  const esc_ = (e) => { if (e.key === "Escape") close(); };
  document.addEventListener("keydown", esc_);
  m.addEventListener("click", (e) => { if (e.target === m || e.target.closest(".x")) close(); });
}

grid.addEventListener("click", (e) => {
  const b = e.target.closest(".prod");
  if (b) openProduct(items.find((p) => p._id === b.dataset.id));
});
chips.addEventListener("click", (e) => {
  const b = e.target.closest(".chip");
  if (b) { cat = b.dataset.c; render(); }
});

loadProducts().then((p) => { items = p; render(); }).catch(() => {
  grid.innerHTML = '<div class="empty"><h2>Couldn\'t load the shop</h2><p>Check your connection and refresh.</p></div>';
});
