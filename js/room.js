/* room.js
   The Gallery Room: a 3D hall you walk through. Photographs hang on all four walls.
   W A S D (or the arrow keys) walk, Shift runs, Q / E or dragging looks around, and Enter opens
   the photograph you are standing in front of. On a phone, use the on-screen buttons and drag.
   Everything is built from CSS 3D planes; the camera is one transform on the "world".
   The floor, ceiling and long walls are cut into short tiles: one huge plane that passes
   through the camera is what made the first version flicker. */

(function () {
  const stage = document.getElementById("room-stage");
  const world = document.getElementById("room-world");
  const map = document.getElementById("room-map");
  const titleBox = document.getElementById("hud-title");
  const counterBox = document.getElementById("room-counter");
  const metaBox = document.getElementById("room-meta");
  const openLink = document.getElementById("room-open");

  const W = 1400;           // hall width
  const H = 760;            // hall height
  const L = 4000;           // hall length (the camera looks towards -z)
  const TILE = 400;         // length of one floor / ceiling / wall tile
  const SPEED = 380;        // walking speed, px per second
  const RUN = 1.8;          // Shift multiplies the speed by this
  const TURN = 100;         // turning speed with the keys, degrees per second
  const MAP_SCALE = 0.05;
  const SIDE_COUNT = 8;     // photographs on each long wall

  let camX = 0;
  let camZ = -320;
  let heading = 0;          // 0 = looking down the hall; positive = turning right
  let headingGoal = 0;      // the camera eases towards these, so looking around feels smooth
  let pitch = 0;
  let pitchGoal = 0;
  let forwardSpeed = 0;
  let sideSpeed = 0;
  let items = [];           // { photo, element, x, z }
  let focusIndex = -1;
  let moved = 0;
  let lastX = 0;
  let lastY = 0;
  let dragging = false;
  let running = false;
  let visible = true;
  let lastTime = 0;
  const keys = new Set();

  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

  /* ---------- Build the hall ---------- */
  function plane(className, width, height, transform) {
    return `<div class="room-plane ${className}" style="width:${width}px;height:${height}px;margin:${-height / 2}px 0 0 ${-width / 2}px;transform:${transform}"></div>`;
  }

  // Evenly spaced positions across a wall of the given width.
  function spread(count, width) {
    return Array.from({ length: count }, (_, i) => (count === 1 ? 0 : -width / 2 + (width * i) / (count - 1)));
  }

  function build() {
    const count = Math.ceil(L / TILE);
    let walls = "";
    for (let i = 0; i < count; i++) {
      const z = -(i + 0.5) * TILE;
      walls +=
        plane("room-floor", W, TILE + 2, `translate3d(0, ${H / 2}px, ${z}px) rotateX(90deg)`) +
        plane("room-ceiling", W, TILE + 2, `translate3d(0, ${-H / 2}px, ${z}px) rotateX(-90deg)`) +
        plane("room-wall", TILE + 2, H, `translate3d(${-W / 2}px, 0, ${z}px) rotateY(90deg)`) +
        plane("room-wall", TILE + 2, H, `translate3d(${W / 2}px, 0, ${z}px) rotateY(-90deg)`);
    }
    walls += plane("room-wall room-end", W, H, `translate3d(0, 0, ${-L}px)`) +
             plane("room-wall room-end", W, H, "translate3d(0, 0, 0) rotateY(180deg)");

    // Nature on the left wall, architecture on the right, the rest on the two end walls.
    const left = photographs.slice(0, SIDE_COUNT);
    const right = photographs.slice(SIDE_COUNT, SIDE_COUNT * 2);
    const rest = photographs.slice(SIDE_COUNT * 2);
    const far = rest.slice(0, Math.ceil(rest.length / 2));
    const near = rest.slice(far.length);
    const gap = (L - 1040) / (SIDE_COUNT - 1);
    const frames = [];
    const add = (photo, x, z, turn) => {
      const portrait = photo.category === "Portraits";
      frames.push({ photo, x, z, turn, width: portrait ? 250 : 380, height: portrait ? 333 : 254 });
    };
    left.forEach((photo, i) => add(photo, -W / 2 + 8, -(520 + i * gap), 90));
    right.forEach((photo, i) => add(photo, W / 2 - 8, -(520 + i * gap), -90));
    spread(far.length, W - 200).forEach((x, i) => add(far[i], x, -L + 8, 0));
    spread(near.length, W - 200).forEach((x, i) => add(near[i], x, -8, 180));

    world.innerHTML = walls + frames.map(f => `
      <a class="room-photo" href="details.html?id=${f.photo.id}"
         style="width:${f.width}px;height:${f.height}px;margin:${-f.height / 2 - 20}px 0 0 ${-f.width / 2}px;
                transform:translate3d(${f.x}px, 0, ${f.z}px) rotateY(${f.turn}deg)">
        <img src="${f.photo.thumbnail}" alt="${f.photo.altText}" draggable="false">
        <span class="room-label">${f.photo.title}</span>
      </a>`).join("");

    const elements = world.querySelectorAll(".room-photo");
    items = frames.map((f, i) => ({ photo: f.photo, x: f.x, z: f.z, element: elements[i] }));

    // A small top-down map: the hall, one dot per photograph and an arrow for you.
    map.innerHTML = `<rect x="0.5" y="0.5" width="${W * MAP_SCALE - 1}" height="${L * MAP_SCALE - 1}" class="map-hall"/>` +
      items.map(item => `<circle cx="${(item.x + W / 2) * MAP_SCALE}" cy="${(item.z + L) * MAP_SCALE}" r="1.5" class="map-dot"/>`).join("") +
      '<polygon id="map-you" points="0,-4 2.8,3 -2.8,3" class="map-you"/>';
  }

  /* ---------- Moving the camera ---------- */
  function update(dt) {
    const forward = (keys.has("w") || keys.has("arrowup") || keys.has("pad-f") ? 1 : 0) -
                    (keys.has("s") || keys.has("arrowdown") || keys.has("pad-b") ? 1 : 0);
    const strafe = (keys.has("d") ? 1 : 0) - (keys.has("a") ? 1 : 0);
    const turn = (keys.has("e") || keys.has("arrowright") || keys.has("pad-r") ? 1 : 0) -
                 (keys.has("q") || keys.has("arrowleft") || keys.has("pad-l") ? 1 : 0);
    const run = keys.has("shift") ? RUN : 1;

    // speeds build up and fade out instead of starting and stopping suddenly
    forwardSpeed += (forward * run - forwardSpeed) * Math.min(1, dt * 7);
    sideSpeed += (strafe * run - sideSpeed) * Math.min(1, dt * 7);
    headingGoal += turn * TURN * dt;
    heading += (headingGoal - heading) * Math.min(1, dt * 10);
    pitch += (pitchGoal - pitch) * Math.min(1, dt * 10);

    const angle = heading * Math.PI / 180;
    const fx = Math.sin(angle), fz = -Math.cos(angle);      // where we are looking
    const rx = Math.cos(angle), rz = Math.sin(angle);       // our right-hand side
    camX += (fx * forwardSpeed + rx * sideSpeed) * SPEED * dt;
    camZ += (fz * forwardSpeed + rz * sideSpeed) * SPEED * dt;
    camX = clamp(camX, -W / 2 + 120, W / 2 - 120);          // stay well inside the hall
    camZ = clamp(camZ, -L + 260, -140);

    // the whole world moves the opposite way to the camera
    world.style.transform = `rotateX(${pitch}deg) rotateY(${heading}deg) translate3d(${-camX}px, 0, ${-camZ}px)`;
    const you = document.getElementById("map-you");
    if (you) you.setAttribute("transform", `translate(${(camX + W / 2) * MAP_SCALE} ${(camZ + L) * MAP_SCALE}) rotate(${heading})`);
    return { fx, fz };
  }

  // The photograph in front of us (close and roughly straight ahead).
  function findFocus(fx, fz) {
    let best = -1;
    let bestDistance = 950;
    items.forEach((item, index) => {
      const dx = item.x - camX;
      const dz = item.z - camZ;
      const distance = Math.hypot(dx, dz);
      const facing = (dx * fx + dz * fz) / distance;          // 1 = straight ahead
      if (distance < bestDistance && facing > 0.75) { best = index; bestDistance = distance; }
    });
    if (best === focusIndex) return;
    if (focusIndex >= 0) items[focusIndex].element.classList.remove("near");
    focusIndex = best;
    if (best < 0) {
      counterBox.textContent = "Walk up to a photograph";
      titleBox.textContent = "The Gallery Room";
      metaBox.textContent = "";
      openLink.hidden = true;
      return;
    }
    const photo = items[best].photo;
    items[best].element.classList.add("near");
    counterBox.textContent = `${photo.category}  \u00B7  ${formatDate(photo.dateAdded)}`;
    titleBox.textContent = photo.title;
    metaBox.textContent = photo.caption;
    openLink.href = `details.html?id=${photo.id}`;
    openLink.hidden = false;
  }

  function tick(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000 || 0);
    lastTime = now;
    const view = update(dt);
    findFocus(view.fx, view.fz);
    const settling = Math.abs(forwardSpeed) > 0.01 || Math.abs(sideSpeed) > 0.01 ||
      Math.abs(headingGoal - heading) > 0.05 || Math.abs(pitchGoal - pitch) > 0.05;
    if (visible && !document.hidden && (keys.size || dragging || settling)) requestAnimationFrame(tick);
    else running = false;
  }

  function wake() {
    if (running || !visible || document.hidden) return;
    running = true;
    lastTime = performance.now();
    requestAnimationFrame(tick);
  }

  /* ---------- Controls ---------- */
  const handled = ["w", "a", "s", "d", "q", "e", "arrowup", "arrowdown", "arrowleft", "arrowright"];
  document.addEventListener("keydown", event => {
    if (event.target instanceof Element && event.target.closest("input, textarea, select")) return;
    const key = event.key.toLowerCase();
    if (key === "enter" && focusIndex >= 0 && !(event.target instanceof Element && event.target.closest("a, button"))) {
      openLink.click();
      return;
    }
    if (key === "shift") { keys.add(key); return; }
    if (!handled.includes(key)) return;
    keys.add(key);
    event.preventDefault();
    wake();
  });
  document.addEventListener("keyup", event => keys.delete(event.key.toLowerCase()));
  window.addEventListener("blur", () => keys.clear());

  // On-screen buttons (phones): hold to move.
  document.querySelectorAll("[data-pad]").forEach(button => {
    const name = `pad-${button.dataset.pad}`;
    const press = event => { event.preventDefault(); keys.add(name); wake(); };
    const release = () => keys.delete(name);
    button.addEventListener("pointerdown", press);
    ["pointerup", "pointerleave", "pointercancel"].forEach(type => button.addEventListener(type, release));
  });

  // Drag to look around (left and right turn, up and down tilt your view a little).
  function onMove(event) {
    const dx = event.clientX - lastX;
    const dy = event.clientY - lastY;
    lastX = event.clientX;
    lastY = event.clientY;
    moved += Math.abs(dx) + Math.abs(dy);
    headingGoal += dx * 0.25;
    pitchGoal = clamp(pitchGoal - dy * 0.18, -30, 30);
    wake();
  }
  function endDrag() {
    dragging = false;
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("pointerup", endDrag);
    window.removeEventListener("pointercancel", endDrag);
    pitchGoal = 0;                                        // the view settles back to level
    wake();
  }
  stage.addEventListener("pointerdown", event => {
    if (event.button !== 0) return;
    dragging = true;
    moved = 0;
    lastX = event.clientX;
    lastY = event.clientY;
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", endDrag);
    window.addEventListener("pointercancel", endDrag);
    wake();
  });
  stage.addEventListener("click", event => { if (moved > 6) event.preventDefault(); }, true);

  if ("IntersectionObserver" in window) {
    new IntersectionObserver(entries => {
      visible = entries.some(entry => entry.isIntersecting);
      if (visible) wake();
    }).observe(stage);
  }
  document.addEventListener("visibilitychange", wake);

  build();
  const start = update(0);
  findFocus(start.fx, start.fz);
  wake();
})();
