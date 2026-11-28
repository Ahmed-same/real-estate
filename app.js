// AqarHub — listings, filters, favorites (localStorage), detail modal.
"use strict";

const grid = document.getElementById("grid");
const emptyState = document.getElementById("emptyState");
const resultCount = document.getElementById("resultCount");
const searchInput = document.getElementById("searchInput");
const purposeChips = document.getElementById("purposeChips");
const typeFilter = document.getElementById("typeFilter");
const areaFilter = document.getElementById("areaFilter");
const sortSelect = document.getElementById("sortSelect");
const favOnly = document.getElementById("favOnly");
const favBtn = document.getElementById("favBtn");
const favCount = document.getElementById("favCount");
const modal = document.getElementById("modal");
const toast = document.getElementById("toast");

const state = { q: "", purpose: "all", type: "all", area: "all", sort: "featured", favsOnly: false };
const favs = new Set(JSON.parse(localStorage.getItem("aqarhub-favs") || "[]"));

const IC = {
  bed:'<svg class="spec-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 20v-8a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v8"/><path d="M4 10V6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v4"/><path d="M2 17h20"/></svg>',
  bath:'<svg class="spec-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12h16a1 1 0 0 1 1 1 6 6 0 0 1-6 6H9a6 6 0 0 1-6-6 1 1 0 0 1 1-1z"/><path d="M6 12V5a2 2 0 0 1 4 0"/><path d="M8 19l-1 2M16 19l1 2"/></svg>',
  area:'<svg class="spec-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M9 21V9"/></svg>',
  pin:'<svg class="spec-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 0 1 16 0z"/><circle cx="12" cy="10" r="3"/></svg>'
};
const fmt = n => n.toLocaleString("en-EG");
const priceLabel = l => fmt(l.price) + " EGP" + (l.purpose === "Rent" ? "<small> /month</small>" : "");

function saveFavs() {
  localStorage.setItem("aqarhub-favs", JSON.stringify([...favs]));
  favCount.textContent = favs.size;
  favCount.hidden = favs.size === 0;
}

function showToast(msg) {
  toast.textContent = msg;
  toast.hidden = false;
  clearTimeout(showToast.t);
  showToast.t = setTimeout(() => (toast.hidden = true), 2600);
}

function filtered() {
  let list = LISTINGS.filter(l => {
    if (state.purpose !== "all" && l.purpose !== state.purpose) return false;
    if (state.type !== "all" && l.type !== state.type) return false;
    if (state.area !== "all" && l.area !== state.area) return false;
    if (state.favsOnly && !favs.has(l.id)) return false;
    if (state.q) {
      const hay = (l.title + " " + l.area + " " + l.type).toLowerCase();
      if (!hay.includes(state.q)) return false;
    }
    return true;
  });
  if (state.sort === "price-asc") list = [...list].sort((a, b) => a.price - b.price);
  if (state.sort === "price-desc") list = [...list].sort((a, b) => b.price - a.price);
  if (state.sort === "size-desc") list = [...list].sort((a, b) => b.size - a.size);
  return list;
}

function cardHTML(l) {
  const on = favs.has(l.id) ? " on" : "";
  return `
  <article class="card reveal" data-id="${l.id}">
    <div class="card-media">
      <img src="${l.img}" alt="${l.title}" loading="lazy" onerror="this.style.display='none'">
      <span class="badge ${l.purpose === "Sale" ? "sale" : "rent"}">${l.purpose === "Sale" ? "For sale" : "For rent"}</span>
      <button class="card-fav${on}" data-fav="${l.id}" aria-label="Save this home">
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.6l-1-1a5.5 5.5 0 0 0-7.8 7.8l1 1L12 21.2l7.8-7.8 1-1a5.5 5.5 0 0 0 0-7.8z"/></svg>
      </button>
    </div>
    <div class="card-body">
      <p class="card-price">${priceLabel(l)}</p>
      <h3 class="card-title">${l.title}</h3>
      <p class="card-area">${IC.pin} ${l.area} · ${l.type}</p>
      <div class="card-specs">
        <span>${IC.bed} ${l.beds} bd</span><span>${IC.bath} ${l.baths} ba</span><span>${IC.area} ${l.size} m²</span>
      </div>
    </div>
  </article>`;
}

function render() {
  const list = filtered();
  grid.innerHTML = list.map(cardHTML).join("");
  emptyState.hidden = list.length > 0;
  resultCount.textContent = list.length + (list.length === 1 ? " home found" : " homes found");
  observeReveals();
}

/* ---------- modal ---------- */
let currentId = null;
function openModal(id) {
  const l = LISTINGS.find(x => x.id === id);
  if (!l) return;
  currentId = id;
  document.getElementById("mImg").src = l.img;
  document.getElementById("mPurpose").textContent = l.purpose === "Sale" ? "For sale" : "For rent";
  document.getElementById("mPurpose").className = "badge " + (l.purpose === "Sale" ? "sale" : "rent");
  document.getElementById("mTitle").textContent = l.title;
  document.getElementById("mArea").textContent = l.area + " · " + l.type;
  document.getElementById("mPrice").innerHTML = priceLabel(l);
  document.getElementById("mSpecs").innerHTML =
    `<span>${IC.bed} ${l.beds} bedrooms</span><span>${IC.bath} ${l.baths} bathrooms</span><span>${IC.area} ${l.size} m²</span>`;
  document.getElementById("mDesc").textContent = l.desc;
  document.getElementById("mFeatures").innerHTML = l.features.map(f => `<span>${f}</span>`).join("");
  syncModalFav();
  modal.hidden = false;
  document.body.style.overflow = "hidden";
}
function closeModal() {
  modal.hidden = true;
  document.body.style.overflow = "";
  currentId = null;
}
function syncModalFav() {
  const b = document.getElementById("mFav");
  const on = favs.has(currentId);
  b.textContent = on ? "Saved ✓" : "Save to favorites";
  b.classList.toggle("on", on);
}
function toggleFav(id) {
  if (favs.has(id)) { favs.delete(id); showToast("Removed from saved homes"); }
  else { favs.add(id); showToast("Saved — find it under the heart"); }
  saveFavs();
  render();
  if (currentId === id) syncModalFav();
}

/* ---------- areas section ---------- */
function renderAreas() {
  const counts = {};
  LISTINGS.forEach(l => (counts[l.area] = (counts[l.area] || 0) + 1));
  document.getElementById("areaCards").innerHTML = Object.entries(counts)
    .sort((a, b) => b[1] - a[1])
    .map(([area, n]) => `<button class="area-card" data-area="${area}"><strong>${area}</strong><span>${n} ${n === 1 ? "home" : "homes"}</span></button>`)
    .join("");
  areaFilter.innerHTML = '<option value="all">All areas</option>' +
    Object.keys(counts).sort().map(a => `<option>${a}</option>`).join("");
}

/* ---------- reveal on scroll ---------- */
const io = new IntersectionObserver(es => es.forEach(e => {
  if (e.isIntersecting) { e.target.classList.add("visible"); io.unobserve(e.target); }
}), { threshold: 0.08 });
function observeReveals() { document.querySelectorAll(".reveal:not(.visible)").forEach(el => io.observe(el)); }

/* ---------- events ---------- */
document.getElementById("heroSearch").addEventListener("submit", e => {
  e.preventDefault();
  state.q = searchInput.value.trim().toLowerCase();
  render();
  document.getElementById("listings").scrollIntoView({ behavior: "smooth" });
});
searchInput.addEventListener("input", () => { state.q = searchInput.value.trim().toLowerCase(); render(); });
purposeChips.addEventListener("click", e => {
  const b = e.target.closest(".chip"); if (!b) return;
  purposeChips.querySelectorAll(".chip").forEach(c => c.classList.remove("active"));
  b.classList.add("active");
  state.purpose = b.dataset.purpose;
  render();
});
typeFilter.addEventListener("change", () => { state.type = typeFilter.value; render(); });
areaFilter.addEventListener("change", () => { state.area = areaFilter.value; render(); });
sortSelect.addEventListener("change", () => { state.sort = sortSelect.value; render(); });
favOnly.addEventListener("change", () => { state.favsOnly = favOnly.checked; render(); });
favBtn.addEventListener("click", () => {
  favOnly.checked = true; state.favsOnly = true; render();
  document.getElementById("listings").scrollIntoView({ behavior: "smooth" });
});
grid.addEventListener("click", e => {
  const fav = e.target.closest("[data-fav]");
  if (fav) { toggleFav(fav.dataset.fav); return; }
  const card = e.target.closest(".card");
  if (card) openModal(card.dataset.id);
});
document.getElementById("areaCards").addEventListener("click", e => {
  const b = e.target.closest("[data-area]"); if (!b) return;
  state.area = b.dataset.area; areaFilter.value = b.dataset.area; render();
  document.getElementById("listings").scrollIntoView({ behavior: "smooth" });
});
modal.addEventListener("click", e => { if (e.target.closest("[data-close]")) closeModal(); });
document.addEventListener("keydown", e => { if (e.key === "Escape") closeModal(); });
document.getElementById("mFav").addEventListener("click", () => currentId && toggleFav(currentId));
document.getElementById("mRequest").addEventListener("click", () => {
  closeModal();
  document.getElementById("contact").scrollIntoView({ behavior: "smooth" });
  showToast("Leave your number and we will arrange the viewing");
});
document.getElementById("contactForm").addEventListener("submit", e => {
  e.preventDefault();
  showToast("Thanks " + document.getElementById("cName").value.trim() + "! An agent will call you soon.");
  e.target.reset();
});

/* ---------- init ---------- */
renderAreas();
saveFavs();
render();
