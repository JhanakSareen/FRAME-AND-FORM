/* colour.js
   Reads the main colours of a photograph with a <canvas>.
   - gallery page: search by colour, or match a photo chosen from the visitor's device
   - detail page: shows a photograph's dominant colours
   NOTE: browsers only let a page read an image's pixels if the image comes from the
   same site (your own files in assets/images) or from a server that allows it. */

const colourFamilies = ["Red", "Orange", "Yellow", "Green", "Blue", "Purple", "Grey", "Dark", "Light"];
const familySwatch = {
  Red: "#b5483a", Orange: "#d08a3c", Yellow: "#d9c24a", Green: "#6f8f5a", Blue: "#4a76b0",
  Purple: "#8a62a8", Grey: "#8a8a85", Dark: "#2a2a28", Light: "#e8e4da"
};
const paletteCache = {};

function rgbToHsl({ r, g, b }) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
  }
  return { h, s, l };
}

// Puts one colour into one of the nine families shown as swatches.
function getColourFamily(colour) {
  const { h, s, l } = rgbToHsl(colour);
  if (l < 0.16) return "Dark";
  if (l > 0.86) return "Light";
  if (s < 0.14) return "Grey";
  if (h < 15 || h >= 345) return "Red";
  if (h < 45) return "Orange";
  if (h < 70) return "Yellow";
  if (h < 170) return "Green";
  if (h < 260) return "Blue";
  return "Purple";
}

function colourDistance(a, b) {
  return Math.hypot(a.r - b.r, a.g - b.g, a.b - b.b);
}

// Shrinks the image, groups similar pixels together and returns the 3 biggest groups.
function extractPalette(img) {
  const size = 40;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) return null;
  let data;
  try {
    context.drawImage(img, 0, 0, size, size);
    data = context.getImageData(0, 0, size, size).data;
  } catch (error) {
    return null;            // the browser blocked reading this image
  }
  const groups = {};
  for (let i = 0; i < data.length; i += 4) {
    const key = (data[i] >> 5) * 64 + (data[i + 1] >> 5) * 8 + (data[i + 2] >> 5);
    const group = groups[key] || (groups[key] = { r: 0, g: 0, b: 0, count: 0 });
    group.r += data[i];
    group.g += data[i + 1];
    group.b += data[i + 2];
    group.count++;
  }
  const sorted = Object.values(groups)
    .sort((a, b) => b.count - a.count)
    .map(group => ({
      r: Math.round(group.r / group.count),
      g: Math.round(group.g / group.count),
      b: Math.round(group.b / group.count),
      share: group.count / (size * size)
    }));
  const chosen = [];
  for (const colour of sorted) {
    if (chosen.every(other => colourDistance(other, colour) > 70)) chosen.push(colour);
    if (chosen.length === 3) break;
  }
  return chosen;
}

function loadImage(src) {
  return new Promise(resolve => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    setTimeout(() => resolve(null), 8000);   // never wait forever on a slow image
    img.src = src;
  });
}

async function getPalette(photo) {
  if (!(photo.id in paletteCache)) {
    const img = await loadImage(photo.thumbnail);
    paletteCache[photo.id] = img ? extractPalette(img) : null;
  }
  return paletteCache[photo.id];
}

function dotsHtml(palette) {
  return palette.map(c => `<i style="background: rgb(${c.r}, ${c.g}, ${c.b})"></i>`).join("");
}

/* ---------- Gallery page: colour search ---------- */
const swatchList = document.getElementById("swatch-list");
let palettesRead = false;
let palettesReadable = 0;

// Reads every photograph's colours (six at a time) the first time it is needed.
async function readAllPalettes(statusBox) {
  if (palettesRead) return palettesReadable;
  const queue = [...photographs];
  let done = 0;
  const workers = Array.from({ length: 6 }, async () => {
    while (queue.length) {
      const photo = queue.shift();
      const palette = await getPalette(photo);
      done++;
      if (palette) palettesReadable++;
      statusBox.textContent = `Reading colours ${done} / ${photographs.length}...`;
    }
  });
  await Promise.all(workers);
  palettesRead = true;
  return palettesReadable;
}

// Lower score = more similar palettes.
function paletteScore(query, palette) {
  const toward = (from, to) => from.reduce((sum, a) =>
    sum + a.share * Math.min(...to.map(b => colourDistance(a, b))), 0);
  return toward(query, palette) + toward(palette, query);
}

function initColourSearch() {
  const status = document.getElementById("colour-status");
  const fileInput = document.getElementById("colour-file");
  const blockedMessage = "The browser is blocking colour reading for these online photographs. " +
    "Put your own photos in assets/images (see the README) and this will work.";

  swatchList.innerHTML = `<button class="swatch active" data-family="" aria-pressed="true">Any colour</button>` +
    colourFamilies.map(name => `
      <button class="swatch" data-family="${name}" aria-pressed="false">
        <i style="background: ${familySwatch[name]}"></i>${name}
      </button>`).join("");

  function markActive(button) {
    swatchList.querySelectorAll(".swatch").forEach(item => {
      item.classList.toggle("active", item === button);
      item.setAttribute("aria-pressed", String(item === button));
    });
  }

  swatchList.addEventListener("click", async event => {
    const button = event.target.closest(".swatch");
    if (!button) return;
    markActive(button);
    const family = button.dataset.family;
    if (!family) {
      colourRank = null;
      status.textContent = "";
      renderGallery();
      return;
    }
    if (await readAllPalettes(status) === 0) {
      colourRank = null;
      status.textContent = blockedMessage;
      renderGallery();
      return;
    }
    colourRank = photographs
      .filter(photo => paletteCache[photo.id] &&
        paletteCache[photo.id].slice(0, 2).some(colour => getColourFamily(colour) === family))
      .map(photo => photo.id);
    status.textContent = `${colourRank.length} photograph${colourRank.length === 1 ? "" : "s"} with ${family.toLowerCase()} tones`;
    renderGallery();
  });

  // Match a photo from the visitor's own device. Nothing is uploaded anywhere.
  fileInput.addEventListener("change", async () => {
    const file = fileInput.files[0];
    if (!file) return;
    status.textContent = "Reading your photo...";
    const address = URL.createObjectURL(file);
    const img = await loadImage(address);
    const query = img ? extractPalette(img) : null;
    URL.revokeObjectURL(address);
    if (!query || !query.length) {
      status.textContent = "Sorry, that file could not be read as a photograph.";
      return;
    }
    if (await readAllPalettes(status) === 0) {
      status.textContent = blockedMessage;
      return;
    }
    colourRank = photographs
      .filter(photo => paletteCache[photo.id])
      .map(photo => ({ id: photo.id, score: paletteScore(query, paletteCache[photo.id]) }))
      .sort((a, b) => a.score - b.score)
      .slice(0, 8)
      .map(item => item.id);
    markActive(null);
    status.innerHTML = `Closest matches to your photo <span class="inline-dots">${dotsHtml(query)}</span>`;
    renderGallery();
    fileInput.value = "";
  });
}

if (swatchList) initColourSearch();
