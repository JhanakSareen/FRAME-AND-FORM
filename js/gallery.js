/* gallery.js
   Gallery page (filters, search, directory table) and the
   three category pages (photo grid and category navigation). */

/* ---------- Gallery page ---------- */
const galleryGrid = document.getElementById("gallery-grid");

let activeCategory = "All";
let searchText = "";
let colourRank = null;   // list of photo ids set by the colour search (null = no colour filter)

function matchesSearch(photo, text) {
  if (text === "") return true;
  const searchable = [photo.title, photo.category, photo.caption, ...photo.keywords]
    .join(" ")
    .toLowerCase();
  return searchable.includes(text);
}

function getVisiblePhotos() {
  let list = photographs.filter(photo => {
    const categoryMatch = activeCategory === "All" || photo.category === activeCategory;
    return categoryMatch && matchesSearch(photo, searchText);
  });
  // The colour search also decides the order (closest match first).
  if (colourRank) {
    list = colourRank.map(id => list.find(photo => photo.id === id)).filter(Boolean);
  }
  return list;
}

function renderGallery() {
  const visible = getVisiblePhotos();
  galleryGrid.innerHTML = visible.map(renderCard).join("");
  document.getElementById("gallery-empty").hidden = visible.length > 0;
  document.getElementById("shown-count").textContent = visible.length;
}

function setupFilters() {
  const buttons = document.querySelectorAll(".filter-btn");
  buttons.forEach(button => {
    button.addEventListener("click", () => {
      activeCategory = button.dataset.category;
      buttons.forEach(b => {
        b.classList.toggle("active", b === button);
        b.setAttribute("aria-pressed", String(b === button));
      });
      renderGallery();
    });
  });
}

function setupSearch() {
  document.getElementById("search-input").addEventListener("input", event => {
    searchText = event.target.value.trim().toLowerCase();
    renderGallery();
  });
}

// The directory table lists every photograph, newest first.
function renderDirectory() {
  const body = document.getElementById("directory-body");
  const sorted = [...photographs].sort((a, b) => b.dateAdded.localeCompare(a.dateAdded));
  body.innerHTML = sorted.map(photo => `
    <tr>
      <td><a href="details.html?id=${photo.id}">${photo.title}</a></td>
      <td>${photo.category}</td>
      <td>${formatDate(photo.dateAdded)}</td>
    </tr>`).join("");
}

// Total number of photographs in each category (requirement 16), calculated from the dataset.
function renderCategoryCounts() {
  const list = document.getElementById("count-list");
  list.innerHTML = categories.map(category => `
    <li><a href="${category.page}"><span class="count-number">${getPhotosByCategory(category.name).length}</span>
      <span class="count-name">${category.name}</span></a></li>`).join("") + `
    <li class="count-total"><span class="count-number">${photographs.length}</span>
      <span class="count-name">Total</span></li>`;
}

function initGallery() {
  document.getElementById("total-count").textContent = photographs.length;
  renderCategoryCounts();
  setupFilters();
  setupSearch();
  // Allow links such as gallery.html?category=Nature
  const requested = new URLSearchParams(window.location.search).get("category");
  const requestedButton = document.querySelector(`.filter-btn[data-category="${requested}"]`);
  if (requestedButton) requestedButton.click();
  renderGallery();
  renderDirectory();
}

/* ---------- Category pages ---------- */
const categoryGrid = document.getElementById("category-grid");

function initCategoryPage() {
  const name = document.body.dataset.category;
  const items = getPhotosByCategory(name);
  categoryGrid.innerHTML = items.map(renderCard).join("");
  document.getElementById("category-count").textContent = items.length;

  // Previous / next category, wrapping at both ends.
  const index = categories.findIndex(category => category.name === name);
  const previous = categories[(index - 1 + categories.length) % categories.length];
  const next = categories[(index + 1) % categories.length];

  const previousLink = document.getElementById("previous-category");
  const nextLink = document.getElementById("next-category");
  previousLink.href = previous.page;
  previousLink.textContent = `Previous: ${previous.name}`;
  nextLink.href = next.page;
  nextLink.textContent = `Next: ${next.name}`;
}

if (galleryGrid) initGallery();
if (categoryGrid) initCategoryPage();
