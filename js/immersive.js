/* immersive.js
   A fly-through version of the gallery. Photographs float along a "tunnel"
   (CSS 3D transforms) and the visitor moves the camera forward and back
   with the scroll wheel, arrow keys, buttons or a swipe. */

const room = document.getElementById("immersive");
const tilt = document.getElementById("tilt");
const world = document.getElementById("world");

const SPACING = 720;                       // distance between two photographs (px)
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// immersive.html?photos=id1,id2 shows just those photographs; ?start=id begins at one.
const urlParams = new URLSearchParams(window.location.search);
const customList = (urlParams.get("photos") || "").split(",").map(getPhotoById).filter(Boolean);

let activeCategory = "All";
let items = [];                            // { photo, element, z }
let maxCamera = 0;
let camera = 0;                            // where the camera is right now
let target = 0;                            // where the camera is heading
let focused = -1;                          // index of the photograph in front of us
let tiltX = 0, tiltY = 0, tiltGoalX = 0, tiltGoalY = 0;
let snapTimer = 0;

const hud = {
  counter: document.getElementById("hud-counter"),
  title: document.getElementById("hud-title"),
  meta: document.getElementById("hud-meta"),
  caption: document.getElementById("hud-caption"),
  open: document.getElementById("hud-open"),
  bar: document.getElementById("hud-bar")
};

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

// Smaller screens get smaller photographs.
function getScale() {
  return clamp(room.clientWidth / 1100, 0.5, 1);
}

/* ---------- Build the 3D scene from the dataset ---------- */
function buildWorld() {
  const source = customList.length ? customList : photographs;
  const list = activeCategory === "All" ? source : source.filter(photo => photo.category === activeCategory);
  const scale = getScale();
  world.innerHTML = "";

  items = list.map((photo, index) => {
    const isPortrait = photo.category === "Portraits";
    const width = (isPortrait ? 260 : 400) * scale;
    const height = (isPortrait ? 340 : 270) * scale;
    const side = index % 2 === 0 ? -1 : 1;                  // alternate left and right
    const x = side * (240 + (index * 97) % 150) * scale;
    const y = (((index * 53) % 160) - 80) * scale;
    const z = -index * SPACING;

    const link = document.createElement("a");
    link.className = "plane";
    link.href = `details.html?id=${photo.id}`;
    link.style.width = `${width}px`;
    link.style.height = `${height}px`;
    link.style.margin = `${-height / 2}px 0 0 ${-width / 2}px`;
    link.style.transform = `translate3d(${x}px, ${y}px, ${z}px) rotateY(${-side * 16}deg)`;
    link.innerHTML = `
      <img src="${photo.thumbnail}" alt="${photo.altText}" draggable="false">
      <span class="plane-label">${String(index + 1).padStart(2, "0")} &mdash; ${photo.title}</span>`;

    // Clicking a photograph that is not in front flies to it; the front one opens.
    link.addEventListener("click", event => {
      if (index !== focused) {
        event.preventDefault();
        flyTo(index);
      }
    });
    world.appendChild(link);
    return { photo, element: link, z };
  });

  maxCamera = Math.max(0, (items.length - 1) * SPACING);
  camera = 0;
  target = 0;
  focused = -1;
}

/* ---------- Camera movement ---------- */
function flyTo(index) {
  target = clamp(index * SPACING, 0, maxCamera);
}

function flyBy(step) {
  flyTo(Math.round(target / SPACING) + step);
}

// After scrolling stops, settle on the nearest photograph.
function snapToNearest() {
  flyTo(Math.round(target / SPACING));
}

// Photographs fade in from the distance and fade out as they pass the camera.
function getOpacity(relativeZ) {
  if (relativeZ > 0) return Math.max(0, 1 - relativeZ / 260);
  return Math.max(0, 1 - -relativeZ / (SPACING * 3.4));
}

function updateHud(index) {
  if (index === focused || !items[index]) return;
  focused = index;
  const photo = items[index].photo;
  hud.counter.textContent = `${String(index + 1).padStart(2, "0")} / ${String(items.length).padStart(2, "0")}`;
  hud.title.textContent = photo.title;
  hud.meta.textContent = `${photo.category} \u00B7 ${formatDate(photo.dateAdded)}`;
  hud.caption.textContent = photo.caption;
  hud.open.href = `details.html?id=${photo.id}`;
}

/* ---------- Animation loop ---------- */
function tick() {
  const ease = reduceMotion ? 1 : 0.09;
  camera += (target - camera) * ease;
  if (Math.abs(target - camera) < 0.05) camera = target;

  tiltX += (tiltGoalX - tiltX) * 0.06;
  tiltY += (tiltGoalY - tiltY) * 0.06;
  tilt.style.transform = `rotateX(${tiltX}deg) rotateY(${tiltY}deg)`;
  world.style.transform = `translateZ(${camera}px)`;

  items.forEach(item => {
    const opacity = getOpacity(item.z + camera);
    item.element.style.opacity = opacity.toFixed(3);
    item.element.style.visibility = opacity < 0.01 ? "hidden" : "visible";
    item.element.style.pointerEvents = opacity > 0.3 ? "auto" : "none";
  });

  updateHud(clamp(Math.round(camera / SPACING), 0, items.length - 1));
  hud.bar.style.width = maxCamera ? `${(camera / maxCamera) * 100}%` : "100%";
  requestAnimationFrame(tick);
}

/* ---------- Controls ---------- */
room.addEventListener("wheel", event => {
  const goingDown = event.deltaY > 0;
  // At either end, let the page scroll normally (so the footer can be reached).
  if ((goingDown && target >= maxCamera) || (!goingDown && target <= 0)) return;
  event.preventDefault();
  target = clamp(target + event.deltaY * 1.1, 0, maxCamera);
  clearTimeout(snapTimer);
  snapTimer = setTimeout(snapToNearest, 180);
}, { passive: false });

document.addEventListener("keydown", event => {
  const inside = selector => event.target instanceof Element && event.target.closest(selector);
  if (inside("input, textarea")) return;
  const key = event.key;
  if (key === "ArrowDown" || key === "ArrowRight" || key === "PageDown") flyBy(1);
  else if (key === "ArrowUp" || key === "ArrowLeft" || key === "PageUp") flyBy(-1);
  else if (key === "Home") flyTo(0);
  else if (key === "End") flyTo(items.length - 1);
  else if (key === "Enter" && !inside("a, button")) hud.open.click();
  else return;
  if (key !== "Enter") event.preventDefault();
});

document.getElementById("hud-prev").addEventListener("click", () => flyBy(-1));
document.getElementById("hud-next").addEventListener("click", () => flyBy(1));

// Swipe (touch) or drag (mouse) sideways to move between photographs.
let dragStart = null;
room.addEventListener("pointerdown", event => { dragStart = { x: event.clientX, y: event.clientY }; });
room.addEventListener("pointerup", event => {
  if (!dragStart) return;
  const dx = event.clientX - dragStart.x;
  const dy = event.clientY - dragStart.y;
  dragStart = null;
  if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy)) flyBy(dx < 0 ? 1 : -1);
});

// The whole scene leans slightly towards the mouse.
room.addEventListener("pointermove", event => {
  if (reduceMotion || event.pointerType !== "mouse") return;
  const rect = room.getBoundingClientRect();
  tiltGoalY = ((event.clientX - rect.left) / rect.width - 0.5) * 8;
  tiltGoalX = (0.5 - (event.clientY - rect.top) / rect.height) * 5;
});

// Category chips rebuild the scene with just that category.
const chips = document.querySelectorAll(".chip");
chips.forEach(chip => {
  chip.addEventListener("click", () => {
    activeCategory = chip.dataset.category;
    chips.forEach(c => {
      c.classList.toggle("active", c === chip);
      c.setAttribute("aria-pressed", String(c === chip));
    });
    buildWorld();
  });
});

// Rebuild when the window size changes so the layout stays in proportion.
let resizeTimer = 0;
window.addEventListener("resize", () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => {
    const keep = Math.max(focused, 0);
    buildWorld();
    camera = target = keep * SPACING;
  }, 200);
});

buildWorld();
const startIndex = items.findIndex(item => item.photo.id === urlParams.get("start"));
if (startIndex > 0) camera = target = startIndex * SPACING;
requestAnimationFrame(tick);
