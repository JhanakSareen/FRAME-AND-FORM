/* compare.js
   Compare two photographs with a draggable divider and a small table.
   compare.html?a=nature01&b=architecture02 opens with those two selected. */

const pickA = document.getElementById("pick-a");
const pickB = document.getElementById("pick-b");
const stage = document.getElementById("compare-stage");
const imageA = document.getElementById("image-a");
const imageB = document.getElementById("image-b");
const handle = document.getElementById("compare-handle");
const tableBody = document.getElementById("compare-body");
const note = document.getElementById("compare-note");

// Both drop-downs list every photograph, grouped by category.
function fillSelect(select) {
  select.innerHTML = categories.map(category => `
    <optgroup label="${category.name}">
      ${getPhotosByCategory(category.name).map(photo => `<option value="${photo.id}">${photo.title}</option>`).join("")}
    </optgroup>`).join("");
}

function showComparison() {
  const a = getPhotoById(pickA.value);
  const b = getPhotoById(pickB.value);
  imageA.src = a.image;
  imageA.alt = a.altText;
  imageB.src = b.image;
  imageB.alt = b.altText;

  const rows = [
    ["Category", a.category, b.category],
    ["Date added", formatDate(a.dateAdded), formatDate(b.dateAdded)],
    ["Location", a.meta.location, b.meta.location],
    ["Camera", a.meta.camera, b.meta.camera],
    ["Settings", a.meta.settings, b.meta.settings]
  ];
  tableBody.innerHTML = [["Title", a.title, b.title], ...rows]
    .map(([label, left, right]) => `<tr><th scope="row">${label}</th><td>${left}</td><td>${right}</td></tr>`)
    .join("");

  const shared = a.keywords.filter(word => b.keywords.includes(word));
  const sameCategory = a.category === b.category ? "They belong to the same category." : "They belong to different categories.";
  note.textContent = shared.length
    ? `Shared keywords: ${shared.join(", ")}. ${sameCategory}`
    : `These two share no keywords. ${sameCategory}`;

  try {
    history.replaceState(null, "", `?a=${a.id}&b=${b.id}`);   // keeps the link shareable
  } catch (error) { /* some browsers block this for local files */ }
}

/* ---------- Draggable divider ---------- */
function setSplit(clientX) {
  const rect = stage.getBoundingClientRect();
  const percent = Math.min(100, Math.max(0, ((clientX - rect.left) / rect.width) * 100));
  stage.style.setProperty("--split", `${percent}%`);
  handle.setAttribute("aria-valuenow", String(Math.round(percent)));
}

let dragging = false;
stage.addEventListener("pointerdown", event => {
  dragging = true;
  stage.setPointerCapture(event.pointerId);
  setSplit(event.clientX);
});
stage.addEventListener("pointermove", event => { if (dragging) setSplit(event.clientX); });
stage.addEventListener("pointerup", () => { dragging = false; });

handle.addEventListener("keydown", event => {
  const current = Number(handle.getAttribute("aria-valuenow"));
  if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
  const next = Math.min(100, Math.max(0, current + (event.key === "ArrowRight" ? 5 : -5)));
  stage.style.setProperty("--split", `${next}%`);
  handle.setAttribute("aria-valuenow", String(next));
  event.preventDefault();
});

fillSelect(pickA);
fillSelect(pickB);
const query = new URLSearchParams(window.location.search);
pickA.value = getPhotoById(query.get("a")) ? query.get("a") : "nature01";
pickB.value = getPhotoById(query.get("b")) ? query.get("b") : "architecture01";
pickA.addEventListener("change", showComparison);
pickB.addEventListener("change", showComparison);
showComparison();
