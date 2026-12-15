/* ring.js
   The 3D photo ring on the gallery page: photographs stand on a turning cylinder.
   Drag it, press the arrow keys, use the buttons, or scroll sideways (or Shift + wheel).
   The photograph in front is sharp; the others fade back. */

(function () {
  const stage = document.getElementById("ring-stage");
  if (!stage) return;

  const ring = document.getElementById("ring");
  const titleBox = document.getElementById("ring-title");
  const categoryBox = document.getElementById("ring-category");
  const dateBox = document.getElementById("ring-date");
  const openLink = document.getElementById("ring-open");
  const root = document.documentElement;
  const reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  let panels = [];            // { element, photo }
  let step = 0;               // degrees between two photographs
  let radius = 0;             // distance from the centre to each photograph
  let angle = 0;              // current rotation
  let target = 0;             // rotation we are heading towards
  let shown = -1;             // which photograph the text below describes
  let category = "All";
  let dragging = false;
  let hovering = false;
  let moved = 0;
  let lastX = 0;
  let visible = true;
  let running = false;
  let lastTime = 0;
  let snapTimer = 0;

  // Turns any angle into one between -180 and 180.
  const wrap180 = value => ((value + 180) % 360 + 360) % 360 - 180;

  function build() {
    const list = category === "All" ? photographs : getPhotosByCategory(category);
    const count = list.length;
    const width = stage.clientWidth < 600 ? 120 : 190;
    const height = Math.round(width * 1.3);
    step = 360 / count;
    radius = Math.round((width / 2) / Math.tan(Math.PI / count)) + 20;
    stage.style.height = `${height + 150}px`;

    ring.innerHTML = list.map((photo, index) => `
      <a class="ring-item" href="details.html?id=${photo.id}"
         style="width: ${width}px; height: ${height}px; margin: ${-height / 2}px 0 0 ${-width / 2}px;
                transform: rotateY(${index * step}deg) translateZ(${radius}px)">
        <img src="${photo.thumbnail}" alt="${photo.altText}" draggable="false">
        <span>${String(index + 1).padStart(2, "0")} / ${String(count).padStart(2, "0")}</span>
      </a>`).join("");

    panels = Array.from(ring.children).map((element, index) => ({ element, photo: list[index] }));
    angle = 0;
    target = 0;
    shown = -1;
    render();
  }

  function render() {
    ring.style.transform = `translateZ(${-radius}px) rotateY(${angle}deg)`;
    panels.forEach((panel, index) => {
      const distance = Math.abs(wrap180(index * step + angle));   // 0 = straight ahead
      const near = Math.max(0, 1 - distance / 90);
      panel.element.style.opacity = (0.12 + 0.88 * near).toFixed(3);
      panel.element.style.setProperty("--near", near.toFixed(3));
      panel.element.style.pointerEvents = distance < 95 ? "auto" : "none";
    });

    const front = ((Math.round(-angle / step) % panels.length) + panels.length) % panels.length;
    if (front !== shown) {
      shown = front;
      const photo = panels[front].photo;
      titleBox.textContent = photo.title;
      categoryBox.textContent = photo.category;
      dateBox.textContent = `Added ${formatDate(photo.dateAdded)}`;
      openLink.href = `details.html?id=${photo.id}`;
    }
  }

  function tick(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000 || 0);
    lastTime = now;
    const auto = !reduceMotion && !hovering && !dragging && !root.classList.contains("fx-off") &&
      document.activeElement !== stage;
    if (auto) target -= dt * 6;                          // a slow, idle turn
    if (!dragging) angle += (target - angle) * Math.min(1, dt * 8);
    render();
    const settled = !auto && !dragging && Math.abs(target - angle) < 0.05;
    if (visible && !document.hidden && !settled) requestAnimationFrame(tick);
    else running = false;
  }

  function wake() {
    if (running || !visible || document.hidden) return;
    running = true;
    lastTime = performance.now();
    requestAnimationFrame(tick);
  }

  function snap() {
    target = Math.round(target / step) * step;
    wake();
  }

  function turn(photos) {
    target = Math.round(target / step) * step - photos * step;
    wake();
  }

  /* ---------- Dragging ---------- */
  function onMove(event) {
    const dx = event.clientX - lastX;
    lastX = event.clientX;
    moved += Math.abs(dx);
    angle += dx * 0.3;
    target = angle;
    wake();
  }

  function endDrag() {
    dragging = false;
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("pointerup", endDrag);
    window.removeEventListener("pointercancel", endDrag);
    snap();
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

  // A drag must not count as a click. A click on a side photograph turns it to the front.
  stage.addEventListener("click", event => {
    if (moved > 6) { event.preventDefault(); return; }
    const item = event.target instanceof Element && event.target.closest(".ring-item");
    if (!item) return;
    const index = Array.from(ring.children).indexOf(item);
    if (index !== shown) {
      event.preventDefault();
      target = angle - wrap180(index * step + angle);
      wake();
    }
  }, true);

  /* ---------- Keyboard, wheel and buttons ---------- */
  stage.addEventListener("keydown", event => {
    if (event.key === "ArrowRight") turn(1);
    else if (event.key === "ArrowLeft") turn(-1);
    else return;
    event.preventDefault();
  });

  // Only sideways scrolling turns the ring, so the page still scrolls normally.
  stage.addEventListener("wheel", event => {
    const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : (event.shiftKey ? event.deltaY : 0);
    if (!delta) return;
    event.preventDefault();
    target -= delta * 0.15;
    clearTimeout(snapTimer);
    snapTimer = setTimeout(snap, 160);
    wake();
  }, { passive: false });

  document.getElementById("ring-prev").addEventListener("click", () => turn(-1));
  document.getElementById("ring-next").addEventListener("click", () => turn(1));

  stage.addEventListener("pointerenter", () => { hovering = true; });
  stage.addEventListener("pointerleave", () => { hovering = false; wake(); });
  stage.addEventListener("blur", wake);

  /* ---------- Category chips ---------- */
  const chips = document.querySelectorAll(".ring-chip");
  chips.forEach(chip => {
    chip.addEventListener("click", () => {
      category = chip.dataset.ring;
      chips.forEach(other => {
        other.classList.toggle("active", other === chip);
        other.setAttribute("aria-pressed", String(other === chip));
      });
      build();
      wake();
    });
  });

  let resizeTimer = 0;
  window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => { build(); wake(); }, 200);
  });

  if ("IntersectionObserver" in window) {
    new IntersectionObserver(entries => {
      visible = entries.some(entry => entry.isIntersecting);
      if (visible) wake();
    }).observe(stage);
  }
  document.addEventListener("visibilitychange", wake);

  build();
  wake();
})();
