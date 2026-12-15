/* exhibition.js
   "Your exhibition": photographs the visitor has collected (saved in the browser).
   The page can also open someone else's exhibition from a shared link:
   exhibition.html?name=Quiet+Hours&photos=nature01,architecture04              */

const params = new URLSearchParams(window.location.search);
const sharedIds = (params.get("photos") || "").split(",").filter(id => getPhotoById(id));
const sharedMode = sharedIds.length > 0;

const grid = document.getElementById("exhibition-grid");
const emptyBox = document.getElementById("exhibition-empty");
const nameInput = document.getElementById("exhibition-name");
const nameWrap = document.getElementById("name-wrap");
const heading = document.getElementById("exhibition-heading");
const lead = document.getElementById("exhibition-lead");
const copyButton = document.getElementById("copy-link");
const saveButton = document.getElementById("save-copy");
const flyLink = document.getElementById("fly-link");
const status = document.getElementById("exhibition-status");
const NAME_KEY = "ff-exhibition-name";

function getName() {
  if (sharedMode) return params.get("name") || "Untitled exhibition";
  try {
    return localStorage.getItem(NAME_KEY) || "";
  } catch (error) {
    return "";
  }
}

function getIds() {
  return sharedMode ? sharedIds : getExhibition();
}

function makeLink() {
  const url = new URL("exhibition.html", window.location.href);
  url.searchParams.set("name", getName() || "My exhibition");
  url.searchParams.set("photos", getIds().join(","));
  return url.href;
}

function render() {
  const ids = getIds();
  const photos = ids.map(getPhotoById);
  grid.innerHTML = photos.map(photo => sharedMode
    ? renderCard(photo)
    : `<div class="exhibition-item">${renderCard(photo)}
         <button class="exhibition-remove" type="button" data-id="${photo.id}">Remove</button>
       </div>`).join("");
  emptyBox.hidden = ids.length > 0;
  copyButton.disabled = ids.length === 0;
  flyLink.hidden = ids.length === 0;
  flyLink.href = `immersive.html?photos=${ids.join(",")}`;
}

if (sharedMode) {
  document.getElementById("exhibition-mode").textContent = "Shared exhibition";
  heading.textContent = getName();
  lead.textContent = `${sharedIds.length} photographs, chosen by someone who visited VYNC FRAME & FORM.`;
  nameWrap.hidden = true;
  saveButton.hidden = false;
  saveButton.addEventListener("click", () => {
    const merged = [...new Set([...getExhibition(), ...sharedIds])];
    saveExhibition(merged);
    status.textContent = "Saved to your own exhibition.";
  });
} else {
  nameInput.value = getName();
  nameInput.addEventListener("input", () => {
    try { localStorage.setItem(NAME_KEY, nameInput.value.trim()); } catch (error) { /* ignore */ }
  });
  grid.addEventListener("click", event => {
    const button = event.target.closest(".exhibition-remove");
    if (!button) return;
    toggleExhibition(button.dataset.id);
    render();
  });
}

copyButton.addEventListener("click", () => {
  const link = makeLink();
  if (navigator.clipboard) {
    navigator.clipboard.writeText(link)
      .then(() => { status.textContent = "Link copied. Anyone who opens it sees this exhibition."; })
      .catch(() => { status.textContent = link; });
  } else {
    status.textContent = link;
  }
});

render();
