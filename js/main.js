/* main.js
   Code used on every page: navigation, shared card template,
   image fallback and the homepage sections. */

/* ---------- Navigation ---------- */
const navToggle = document.getElementById("nav-toggle");
const navMenu = document.getElementById("nav-menu");
const dropdownToggle = document.getElementById("dropdown-toggle");
const dropdownMenu = document.getElementById("dropdown-menu");

function closeDropdown() {
  dropdownMenu.classList.remove("open");
  dropdownToggle.setAttribute("aria-expanded", "false");
}

function closeMobileMenu() {
  navMenu.classList.remove("open");
  navToggle.setAttribute("aria-expanded", "false");
}

navToggle.addEventListener("click", () => {
  const isOpen = navMenu.classList.toggle("open");
  navToggle.setAttribute("aria-expanded", String(isOpen));
});

dropdownToggle.addEventListener("click", () => {
  const isOpen = dropdownMenu.classList.toggle("open");
  dropdownToggle.setAttribute("aria-expanded", String(isOpen));
});

// Clicking anywhere outside closes the menus.
document.addEventListener("click", event => {
  if (!event.target.closest(".dropdown")) closeDropdown();
  if (!event.target.closest(".site-header")) closeMobileMenu();
});

// The Escape key also closes them.
document.addEventListener("keydown", event => {
  if (event.key === "Escape") {
    closeDropdown();
    closeMobileMenu();
  }
});

/* ---------- Shared card template ---------- */
function renderCard(photo) {
  return `
    <a class="photo-card" href="details.html?id=${photo.id}">
      <div class="photo-card-image">
        <img src="${photo.thumbnail}" alt="${photo.altText}" loading="lazy">
      </div>
      <div class="photo-card-text">
        <span class="photo-category">${photo.category}</span>
        <h3>${photo.title}</h3>
        <p>${photo.caption}</p>
        <span class="view-link">View details</span>
      </div>
      <div class="card-back" aria-hidden="true">
        <span class="photo-category">${photo.category}</span>
        <h3>${photo.title}</h3>
        <p class="meta">Added ${formatDate(photo.dateAdded)}</p>
        <p>${photo.caption}</p>
        <span class="view-link">Click again to open</span>
      </div>
    </a>`;
}

/* If an image fails to load, swap in a plain grey placeholder
   so the layout never breaks. */
document.addEventListener("error", event => {
  const img = event.target;
  if (img.tagName === "IMG" && !img.dataset.failed) {
    img.dataset.failed = "true";
    img.src = "data:image/svg+xml;utf8," + encodeURIComponent(
      "<svg xmlns='http://www.w3.org/2000/svg' width='600' height='400'><rect width='100%' height='100%' fill='#E6E3DC'/><text x='50%' y='50%' fill='#777' font-family='sans-serif' font-size='20' text-anchor='middle'>Image unavailable</text></svg>");
  }
}, true);

/* ---------- Exhibition (the visitor's saved selection) ---------- */
const EXHIBITION_KEY = "ff-exhibition";

function getExhibition() {
  try {
    const ids = JSON.parse(localStorage.getItem(EXHIBITION_KEY) || "[]");
    return ids.filter(id => getPhotoById(id));
  } catch (error) {
    return [];
  }
}

function saveExhibition(ids) {
  try {
    localStorage.setItem(EXHIBITION_KEY, JSON.stringify(ids));
  } catch (error) {
    console.warn("Could not save the exhibition", error);
  }
  document.dispatchEvent(new Event("exhibitionchange"));
}

// Adds the photo if it is missing, removes it if present. Returns true when added.
function toggleExhibition(id) {
  const ids = getExhibition();
  const position = ids.indexOf(id);
  if (position >= 0) ids.splice(position, 1);
  else ids.push(id);
  saveExhibition(ids);
  return position < 0;
}

/* ---------- Static images that take their data from the dataset ---------- */
function fillStaticImages() {
  document.querySelectorAll("img[data-photo-id]").forEach(img => {
    const photo = getPhotoById(img.dataset.photoId);
    if (photo) {
      img.src = img.dataset.size === "thumb" ? photo.thumbnail : photo.image;
      img.alt = photo.altText;
    }
  });
  document.querySelectorAll("[data-photo-caption]").forEach(element => {
    const photo = getPhotoById(element.dataset.photoCaption);
    if (photo) element.textContent = `${photo.title}, ${photo.category}`;
  });
}

/* ---------- Homepage sections ---------- */
function showFeatured() {
  const box = document.getElementById("featured");
  const photo = getPhotoOfTheDay();
  if (!box || !photo) return;
  box.innerHTML = `
    <img src="${photo.image}" alt="${photo.altText}" class="featured-image">
    <div class="featured-text">
      <span class="photo-category">${photo.category}</span>
      <h3>${photo.title}</h3>
      <p>${photo.description}</p>
      <p class="meta">Added ${formatDate(photo.dateAdded)}</p>
      <a class="btn btn-dark" href="details.html?id=${photo.id}">View Photograph</a>
    </div>`;
}

function showCategories() {
  const list = document.getElementById("category-list");
  if (!list) return;
  const descriptions = {
    Nature: "Discover the extraordinary beauty of landscapes, wildlife, forests and the natural world.",
    Architecture: "Explore the relationship between structures, design, geometry and the spaces we inhabit.",
    Portraits: "Discover expressions, personalities and stories captured through human photography."
  };
  list.innerHTML = categories.map((category, index) => {
    const items = getPhotosByCategory(category.name);
    const cover = items[0];
    return `
      <article class="category-tile">
        <a href="${category.page}" class="category-tile-image">
          <img src="${cover.thumbnail}" alt="${cover.altText}" loading="lazy">
        </a>
        <p class="meta">Category 0${index + 1}</p>
        <h3>${category.name}</h3>
        <p>${descriptions[category.name]}</p>
        <p class="meta">${items.length} photographs</p>
        <a class="btn btn-outline" href="${category.page}">Explore ${category.name}</a>
      </article>`;
  }).join("");
}

function showRecent() {
  const grid = document.getElementById("recent-grid");
  if (!grid) return;
  grid.innerHTML = getNewestPhotos(4).map(photo => `
    <a class="recent-item" href="details.html?id=${photo.id}">
      <img src="${photo.thumbnail}" alt="${photo.altText}" loading="lazy">
      <h3>${photo.title}</h3>
      <p class="meta">${photo.category} &middot; ${formatDate(photo.dateAdded)}</p>
    </a>`).join("");
}

function showStatistics() {
  const total = document.getElementById("stat-total");
  if (!total) return;
  // "Recently added" = photos added within 30 days of the newest photo.
  const newest = new Date(getNewestPhotos(1)[0].dateAdded);
  const recentCount = photographs.filter(photo => {
    const days = (newest - new Date(photo.dateAdded)) / (1000 * 60 * 60 * 24);
    return days <= 30;
  }).length;
  total.textContent = photographs.length;
  document.getElementById("stat-categories").textContent = categories.length;
  document.getElementById("stat-recent").textContent = recentCount;
}

fillStaticImages();
showFeatured();
showCategories();
showRecent();
showStatistics();

