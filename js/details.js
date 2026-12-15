/* details.js
   Reads ?id=... from the URL and shows that photograph.
   Previous / Next move within the same category and wrap around. */

const detailBox = document.getElementById("detail");
const relatedBox = document.getElementById("related");

function showInvalidMessage() {
  relatedBox.hidden = true;
  detailBox.innerHTML = `
    <div class="message-box">
      <h1>Photograph not found</h1>
      <p>We could not find the photograph you asked for. It may have been removed, or the link may be incorrect.</p>
      <a class="btn btn-dark" href="gallery.html">Back to Gallery</a>
    </div>`;
}

function showPhoto(photo) {
  const sameCategory = getPhotosByCategory(photo.category);
  const index = sameCategory.findIndex(item => item.id === photo.id);
  const previous = sameCategory[(index - 1 + sameCategory.length) % sameCategory.length];
  const next = sameCategory[(index + 1) % sameCategory.length];
  const counter = `${String(index + 1).padStart(2, "0")} / ${String(sameCategory.length).padStart(2, "0")}`;
  const keywordTags = photo.keywords.map(word => `<li>${word}</li>`).join("");
  const inExhibition = getExhibition().includes(photo.id);

  document.title = `${photo.title} | VYNC FRAME & FORM`;

  detailBox.innerHTML = `
    <figure class="detail-figure">
      <img src="${photo.image}" alt="${photo.altText}">
      <figcaption>${photo.caption}</figcaption>
    </figure>
    <div class="detail-info">
      <p class="counter">${counter}</p>
      <span class="photo-category">${photo.category}</span>
      <h1>${photo.title}</h1>
      <p class="meta">Added ${formatDate(photo.dateAdded)}</p>
      <p>${photo.description}</p>
      <dl class="meta-list">
        <dt>Location</dt><dd>${photo.meta.location}</dd>
        <dt>Camera</dt><dd>${photo.meta.camera}</dd>
        <dt>Lens</dt><dd>${photo.meta.lens}</dd>
        <dt>Settings</dt><dd>${photo.meta.settings}</dd>
      </dl>
      <div id="palette-box" hidden>
        <h2 class="small-heading">Dominant colours</h2>
        <div class="palette" id="palette"></div>
      </div>
      <h2 class="small-heading">Keywords</h2>
      <ul class="keyword-list">${keywordTags}</ul>
      <div class="detail-actions">
        <button class="btn btn-ivory" id="exhibition-toggle" type="button">${inExhibition ? "Remove from exhibition" : "Add to my exhibition"}</button>
        <a class="btn btn-outline" href="compare.html?a=${photo.id}">Compare</a>
        <a class="btn btn-outline" href="immersive.html?start=${photo.id}">View in 3D</a>
      </div>
      <div class="detail-nav">
        <a class="btn btn-outline" href="details.html?id=${previous.id}">Previous Photograph</a>
        <a class="btn btn-outline" href="details.html?id=${next.id}">Next Photograph</a>
      </div>
      <div class="detail-links">
        <a href="${getCategoryPage(photo.category)}">Back to ${photo.category}</a>
        <a href="gallery.html">Back to Gallery</a>
      </div>
    </div>`;

  const toggleButton = document.getElementById("exhibition-toggle");
  toggleButton.addEventListener("click", () => {
    const added = toggleExhibition(photo.id);
    toggleButton.textContent = added ? "Remove from exhibition" : "Add to my exhibition";
  });

  // Colours are read from the picture itself; the row stays hidden if the browser blocks it.
  getPalette(photo).then(palette => {
    if (!palette || !palette.length) return;
    document.getElementById("palette").innerHTML = dotsHtml(palette);
    document.getElementById("palette-box").hidden = false;
  });
}

// Related = shared keywords first, then same category, then closest date added.
function showRelated(photo) {
  const dateGap = other => Math.abs(new Date(other.dateAdded) - new Date(photo.dateAdded));
  const related = photographs
    .filter(other => other.id !== photo.id)
    .map(other => ({
      other,
      score: other.keywords.filter(word => photo.keywords.includes(word)).length * 2 +
        (other.category === photo.category ? 1 : 0)
    }))
    .sort((a, b) => b.score - a.score || dateGap(a.other) - dateGap(b.other))
    .slice(0, 3);

  document.getElementById("related-grid").innerHTML = related.map(({ other }) => `
    <a class="recent-item" href="details.html?id=${other.id}">
      <img src="${other.thumbnail}" alt="${other.altText}" loading="lazy">
      <h3>${other.title}</h3>
      <p class="meta">${other.category} &middot; ${formatDate(other.dateAdded)}</p>
    </a>`).join("");
}

const photoId = new URLSearchParams(window.location.search).get("id");
const selectedPhoto = photoId ? getPhotoById(photoId) : null;

if (selectedPhoto) {
  showPhoto(selectedPhoto);
  showRelated(selectedPhoto);
} else {
  showInvalidMessage();
}
