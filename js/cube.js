/* cube.js
   The 3D category cube on the homepage. It turns slowly by itself; drag to spin it
   and click a face to open that category. Each face is a real link, so it also works
   with the keyboard. */

(function () {
  const cube = document.getElementById("cube");
  if (!cube) return;

  const stage = document.getElementById("cube-stage");
  const root = document.documentElement;
  const reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const faces = [
    { name: "Nature", page: "nature.html", photos: getPhotosByCategory("Nature") },
    { name: "Architecture", page: "architecture.html", photos: getPhotosByCategory("Architecture") },
    { name: "Portraits", page: "portraits.html", photos: getPhotosByCategory("Portraits") },
    { name: "All photographs", page: "gallery.html", photos: photographs }
  ];

  // The "All photographs" face shows the photograph of the day.
  cube.innerHTML = faces.map((face, index) => {
    const cover = face.name === "All photographs" ? getPhotoOfTheDay() : face.photos[0];
    return `
      <a class="cube-face" href="${face.page}" style="--ry: ${index * 90}deg">
        <img src="${cover.thumbnail}" alt="" draggable="false">
        <span class="cube-label">
          <small>0${index + 1}</small>
          <b>${face.name}</b>
          <em>${face.photos.length} photographs</em>
        </span>
      </a>`;
  }).join("") +
    '<div class="cube-cap top"><span>VYNC</span></div><div class="cube-cap bottom"><span>FRAME &amp; FORM</span></div>';

  const AUTO_SPEED = 10;          // degrees per second when nobody is touching it
  let rotX = -14;
  let rotY = -25;
  let speed = AUTO_SPEED;         // current spin speed, eases back to AUTO_SPEED after a fling
  let dragging = false;
  let hovering = false;
  let moved = 0;
  let lastX = 0;
  let lastY = 0;
  let lastMove = 0;
  let visible = true;
  let running = false;
  let lastTime = 0;

  function tick(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000 || 0);
    lastTime = now;
    if (!dragging) {
      const auto = reduceMotion || hovering || root.classList.contains("fx-off") ? 0 : AUTO_SPEED;
      speed += (auto - speed) * Math.min(1, dt * 1.5);
      rotY += speed * dt;
      rotX += (-14 - rotX) * Math.min(1, dt * 2);       // tilt settles back
    }
    cube.style.transform = `rotateX(${rotX}deg) rotateY(${rotY}deg)`;
    const settled = !dragging && Math.abs(speed) < 0.05 && Math.abs(rotX + 14) < 0.05;
    if (visible && !document.hidden && !settled) requestAnimationFrame(tick);
    else running = false;
  }

  function wake() {
    if (running || !visible || document.hidden) return;
    running = true;
    lastTime = performance.now();
    requestAnimationFrame(tick);
  }

  /* ---------- Dragging ---------- */
  function onMove(event) {
    const now = performance.now();
    const dx = event.clientX - lastX;
    const dy = event.clientY - lastY;
    moved += Math.abs(dx) + Math.abs(dy);
    rotY += dx * 0.45;
    rotX = Math.max(-50, Math.min(50, rotX - dy * 0.3));
    const seconds = Math.max(0.008, (now - lastMove) / 1000);
    speed = Math.max(-300, Math.min(300, (dx * 0.45) / seconds));   // keeps the fling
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
    if (performance.now() - lastMove > 80) speed = 0;     // stopped before letting go: no fling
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

  // A drag must not open a category by accident.
  stage.addEventListener("click", event => {
    if (moved > 6) event.preventDefault();
  }, true);

  stage.addEventListener("pointerenter", () => { hovering = true; });
  stage.addEventListener("pointerleave", () => { hovering = false; wake(); });
  stage.addEventListener("focusin", () => { hovering = true; });
  stage.addEventListener("focusout", () => { hovering = false; wake(); });

  if ("IntersectionObserver" in window) {
    new IntersectionObserver(entries => {
      visible = entries.some(entry => entry.isIntersecting);
      if (visible) wake();
    }).observe(stage);
  }
  document.addEventListener("visibilitychange", wake);
  wake();
})();
