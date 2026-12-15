/* room.js
   The Gallery Room: a 3D hall you walk through. Photographs hang on both walls.
   W A S D (or the arrow keys) walk, Q / E or dragging turns, Enter opens the photograph
   you are standing in front of. On a phone, use the on-screen buttons and drag to look.
   Everything is built from CSS 3D planes; the camera is one transform on the "world". */

(function () {
  const stage = document.getElementById("room-stage");
  const world = document.getElementById("room-world");
  const map = document.getElementById("room-map");
  const titleBox = document.getElementById("hud-title");
  const counterBox = document.getElementById("room-counter");
  const metaBox = document.getElementById("room-meta");
  const openLink = document.getElementById("room-open");

  const W = 900;            // hall width
  const H = 600;            // hall height
  const L = 3800;           // hall length (the camera looks towards -z)
  const SPEED = 340;        // walking speed, px per second
  const TURN = 90;          // turning speed with the keys, degrees per second
  const MAP_SCALE = 0.05;

  let camX = 0;
  let camZ = -260;
  let heading = 0;          // 0 = looking down the hall; positive = turning right
  let items = [];           // { photo, element, x, z }
  let focusIndex = -1;
  let moved = 0;
  let lastX = 0;
  let dragging = false;
  let running = false;
  let visible = true;
  let lastTime = 0;
  const keys = new Set();

  /* ---------- Build the hall ---------- */
  function plane(className, width, height, transform) {
    return `<div class="room-plane ${className}" style="width:${width}px;height:${height}px;margin:${-height / 2}px 0 0 ${-width / 2}px;transform:${transform}"></div>`;
  }

  function build() {
    const walls =
      plane("room-floor", W, L, `translate3d(0, ${H / 2}px, ${-L / 2}px) rotateX(90deg)`) +
      plane("room-ceiling", W, L, `translate3d(0, ${-H / 2}px, ${-L / 2}px) rotateX(-90deg)`) +
      plane("room-wall", L, H, `translate3d(${-W / 2}px, 0, ${-L / 2}px) rotateY(90deg)`) +
      plane("room-wall", L, H, `translate3d(${W / 2}px, 0, ${-L / 2}px) rotateY(-90deg)`) +
      plane("room-wall room-end", W, H, `translate3d(0, 0, ${-L}px)`) +
      plane("room-wall", W, H, "translate3d(0, 0, 0) rotateY(180deg)");

    const perWall = Math.ceil(photographs.length / 2);
    const gap = (L - 520) / (perWall - 1);
    const frames = photographs.map((photo, index) => {
      const left = index < perWall;                       // first half on the left wall
      const slot = left ? index : index - perWall;
      const portrait = photo.category === "Portraits";
      const width = portrait ? 150 : 230;
      const height = portrait ? 205 : 155;
      const x = left ? -W / 2 + 3 : W / 2 - 3;
      const z = -(260 + slot * gap);
      return { photo, left, x, z, width, height };
    });

    world.innerHTML = walls + frames.map(f => `
      <a class="room-photo" href="details.html?id=${f.photo.id}"
         style="width:${f.width}px;height:${f.height}px;margin:${-f.height / 2 - 10}px 0 0 ${-f.width / 2}px;
                transform:translate3d(${f.x}px, 0, ${f.z}px) rotateY(${f.left ? 90 : -90}deg)">
        <img src="${f.photo.thumbnail}" alt="${f.photo.altText}" draggable="false">
        <span class="room-label">${f.photo.title}</span>
      </a>`).join("");

    items = frames.map((f, i) => ({ photo: f.photo, x: f.x, z: f.z, element: world.querySelectorAll(".room-photo")[i] }));

    // A small top-down map: the hall, one dot per photograph and an arrow for you.
    map.innerHTML = `<rect x="0.5" y="0.5" width="${W * MAP_SCALE - 1}" height="${L * MAP_SCALE - 1}" class="map-hall"/>` +
      items.map(item => `<circle cx="${(item.x + W / 2) * MAP_SCALE}" cy="${(item.z + L) * MAP_SCALE}" r="1.3" class="map-dot"/>`).join("") +
      '<polygon id="map-you" points="0,-4 2.8,3 -2.8,3" class="map-you"/>';
  }

  /* ---------- Moving the camera ---------- */
  function update(dt) {
    const forward = (keys.has("w") || keys.has("arrowup") || keys.has("pad-f") ? 1 : 0) -
                    (keys.has("s") || keys.has("arrowdown") || keys.has("pad-b") ? 1 : 0);
    const strafe = (keys.has("d") ? 1 : 0) - (keys.has("a") ? 1 : 0);
    const turn = (keys.has("e") || keys.has("arrowright") || keys.has("pad-r") ? 1 : 0) -
                 (keys.has("q") || keys.has("arrowleft") || keys.has("pad-l") ? 1 : 0);

    heading += turn * TURN * dt;
    const angle = heading * Math.PI / 180;
    const fx = Math.sin(angle), fz = -Math.cos(angle);      // where we are looking
    const rx = Math.cos(angle), rz = Math.sin(angle);       // our right-hand side
    camX += (fx * forward + rx * strafe) * SPEED * dt;
    camZ += (fz * forward + rz * strafe) * SPEED * dt;
    camX = Math.max(-W / 2 + 70, Math.min(W / 2 - 70, camX));    // stay inside the hall
    camZ = Math.max(-L + 140, Math.min(-90, camZ));

    // the whole world moves the opposite way to the camera
    world.style.transform = `rotateY(${heading}deg) translate3d(${-camX}px, 0, ${-camZ}px)`;
    const you = document.getElementById("map-you");
    if (you) you.setAttribute("transform", `translate(${(camX + W / 2) * MAP_SCALE} ${(camZ + L) * MAP_SCALE}) rotate(${heading})`);
    return { fx, fz };
  }

  // The photograph in front of us (close and roughly straight ahead).
  function findFocus(fx, fz) {
    let best = -1;
    let bestDistance = 700;
    items.forEach((item, index) => {
      const dx = item.x - camX;
      const dz = item.z - camZ;
      const distance = Math.hypot(dx, dz);
      const facing = (dx * fx + dz * fz) / distance;          // 1 = straight ahead
      if (distance < bestDistance && facing > 0.8) { best = index; bestDistance = distance; }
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
    if (visible && !document.hidden && (keys.size || dragging)) requestAnimationFrame(tick);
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

  // Drag to look around.
  function onMove(event) {
    const dx = event.clientX - lastX;
    lastX = event.clientX;
    moved += Math.abs(dx);
    heading += dx * 0.22;
    wake();
    update(0);
  }
  function endDrag() {
    dragging = false;
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("pointerup", endDrag);
    window.removeEventListener("pointercancel", endDrag);
  }
  stage.addEventListener("pointerdown", event => {
    if (event.button !== 0) return;
    dragging = true;
    moved = 0;
    lastX = event.clientX;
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
  update(0);
  findFocus(0, -1);
  wake();
})();
