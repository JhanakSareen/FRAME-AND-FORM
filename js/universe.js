/* universe.js
   The Colour Universe: each photograph floats in 3D space at the position of its main colour.
   Hue goes around the circle, lightness goes up, and saturation moves a photograph away from
   the centre, so similar colours end up near each other. Drag to turn it.
   If the browser blocks colour reading (online images), photographs are grouped by category. */

(function () {
  const stage = document.getElementById("uni-stage");
  const world = document.getElementById("uni-world");
  const statusBox = document.getElementById("uni-status");
  const reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const root = document.documentElement;

  const CATEGORY_ANGLE = { Nature: 0, Architecture: 120, Portraits: 240 };
  const CATEGORY_ACCENT = { Nature: "#8E9A74", Architecture: "#9AA3B0", Portraits: "#C79A78" };

  let dots = [];            // { element, x, y, z }
  let rotX = -16;
  let rotY = 20;
  let speed = 8;            // spin speed in degrees per second
  let dragging = false;
  let hovering = false;
  let moved = 0;
  let lastX = 0;
  let lastY = 0;
  let lastMove = 0;
  let visible = true;
  let running = false;
  let lastTime = 0;

  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

  // Where a photograph goes: by colour when we know it, by category when we do not.
  function placeByColour(colour) {
    const { h, s, l } = rgbToHsl(colour);
    const angle = h * Math.PI / 180;
    const radius = 40 + s * 250;
    return { x: Math.cos(angle) * radius, y: (0.5 - l) * 440, z: Math.sin(angle) * radius };
  }

  function placeByCategory(photo, index) {
    const angle = (CATEGORY_ANGLE[photo.category] + (index % 8) * 11) * Math.PI / 180;
    const radius = 170 + (index % 3) * 40;
    return { x: Math.cos(angle) * radius, y: -190 + (index % 8) * 52, z: Math.sin(angle) * radius };
  }

  function build(palettes) {
    const scale = clamp(stage.clientWidth / 900, 0.55, 1);
    const byColour = photographs.filter(photo => palettes[photo.id]).length;
    world.innerHTML = '<div class="uni-ring"></div><div class="uni-axis"></div>' + photographs.map((photo, index) => {
      const palette = palettes[photo.id];
      const position = palette && palette.length ? placeByColour(palette[0]) : placeByCategory(photo, index);
      const border = palette && palette.length ? `rgb(${palette[0].r}, ${palette[0].g}, ${palette[0].b})` : CATEGORY_ACCENT[photo.category];
      return `<a class="uni-dot" href="details.html?id=${photo.id}" style="--border: ${border}" data-x="${position.x * scale}" data-y="${position.y * scale}" data-z="${position.z * scale}">
        <img src="${photo.thumbnail}" alt="${photo.altText}" draggable="false"><span>${photo.title}</span></a>`;
    }).join("");
    dots = Array.from(world.querySelectorAll(".uni-dot")).map(element => ({
      element, x: Number(element.dataset.x), y: Number(element.dataset.y), z: Number(element.dataset.z)
    }));
    stage.style.setProperty("--dot", `${Math.round(70 * scale)}px`);
    statusBox.textContent = byColour
      ? `${byColour} photographs placed by colour. Hue goes round, light goes up. Drag to turn.`
      : "Colours cannot be read from online photographs, so they are grouped by category. Add your own photos to see the colour layout.";
    render();
  }

  function render() {
    world.style.transform = `rotateX(${rotX}deg) rotateY(${rotY}deg)`;
    // Each photograph turns back to face us, so the faces never look sideways.
    dots.forEach(dot => {
      dot.element.style.transform = `translate3d(${dot.x}px, ${dot.y}px, ${dot.z}px) rotateY(${-rotY}deg) rotateX(${-rotX}deg)`;
    });
  }

  function tick(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000 || 0);
    lastTime = now;
    if (!dragging) {
      const auto = reduceMotion || hovering || root.classList.contains("fx-off") ? 0 : 8;
      speed += (auto - speed) * Math.min(1, dt * 1.5);
      rotY += speed * dt;
    }
    render();
    if (visible && !document.hidden && (dragging || Math.abs(speed) > 0.05 || (!reduceMotion && !hovering))) requestAnimationFrame(tick);
    else running = false;
  }

  function wake() {
    if (running || !visible || document.hidden) return;
    running = true;
    lastTime = performance.now();
    requestAnimationFrame(tick);
  }

  function onMove(event) {
    const now = performance.now();
    const dx = event.clientX - lastX;
    const dy = event.clientY - lastY;
    moved += Math.abs(dx) + Math.abs(dy);
    rotY += dx * 0.4;
    rotX = clamp(rotX - dy * 0.3, -70, 70);
    speed = clamp((dx * 0.4) / Math.max(0.008, (now - lastMove) / 1000), -240, 240);
    lastX = event.clientX;
    lastY = event.clientY;
    lastMove = now;
    wake();
  }
  function endDrag() {
    dragging = false;
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("pointerup", endDrag);
    window.removeEventListener("pointercancel", endDrag);
    if (performance.now() - lastMove > 80) speed = 0;
    wake();
  }
  stage.addEventListener("pointerdown", event => {
    if (event.button !== 0) return;
    dragging = true;
    moved = 0;
    lastX = event.clientX;
    lastY = event.clientY;
    lastMove = performance.now();
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", endDrag);
    window.addEventListener("pointercancel", endDrag);
    wake();
  });
  stage.addEventListener("click", event => { if (moved > 6) event.preventDefault(); }, true);
  stage.addEventListener("pointerenter", () => { hovering = true; });
  stage.addEventListener("pointerleave", () => { hovering = false; wake(); });

  if ("IntersectionObserver" in window) {
    new IntersectionObserver(entries => {
      visible = entries.some(entry => entry.isIntersecting);
      if (visible) wake();
    }).observe(stage);
  }
  document.addEventListener("visibilitychange", wake);

  // Show the category layout straight away, then switch to colours if they can be read.
  build({});
  statusBox.textContent = "Reading colours...";
  wake();
  readAllPalettes(statusBox).then(readable => {
    if (!readable) { build({}); return; }
    const palettes = {};
    photographs.forEach(photo => { palettes[photo.id] = paletteCache[photo.id]; });
    build(palettes);
  });
})();
