/* timetunnel.js
   The Time Tunnel: every photograph sits along a tunnel in the order it was added,
   spiralling around the camera path. Drag the slider (or scroll, or use the arrow keys)
   to travel through time. "Play" runs it like a time-lapse. */

(function () {
  const world = document.getElementById("tt-world");
  const tilt = document.getElementById("tt-tilt");
  const range = document.getElementById("tt-range");
  const ticks = document.getElementById("tt-ticks");
  const room = document.getElementById("timeline");
  const playButton = document.getElementById("tt-play");
  const dateBox = document.getElementById("tt-date");
  const titleBox = document.getElementById("hud-title");
  const metaBox = document.getElementById("tt-meta");
  const openLink = document.getElementById("tt-open");
  const reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const SPACING = 620;
  const list = [...photographs].sort((a, b) => a.dateAdded.localeCompare(b.dateAdded) || a.id.localeCompare(b.id));
  const maxCamera = (list.length - 1) * SPACING;
  let planes = [];
  let camera = 0;
  let target = 0;
  let shown = -1;
  let playing = false;
  let tiltX = 0, tiltY = 0, tiltGoalX = 0, tiltGoalY = 0;
  let lastTime = 0;

  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

  function build() {
    const scale = clamp(room.clientWidth / 1100, 0.5, 1);
    world.innerHTML = "";
    planes = list.map((photo, index) => {
      const portrait = photo.category === "Portraits";
      const width = (portrait ? 230 : 340) * scale;
      const height = (portrait ? 300 : 230) * scale;
      const angle = index * 52 * Math.PI / 180;            // each photo steps round the tunnel
      const x = Math.cos(angle) * 300 * scale * 1.2;
      const y = Math.sin(angle) * 300 * scale * 0.7;
      const link = document.createElement("a");
      link.className = "plane";
      link.href = `details.html?id=${photo.id}`;
      link.style.cssText = `width:${width}px;height:${height}px;margin:${-height / 2}px 0 0 ${-width / 2}px;` +
        `transform:translate3d(${x}px,${y}px,${-index * SPACING}px) rotateY(${-x / 18}deg)`;
      link.innerHTML = `<img src="${photo.thumbnail}" alt="${photo.altText}" draggable="false">
        <span class="plane-label">${formatDate(photo.dateAdded)} &mdash; ${photo.title}</span>`;
      link.addEventListener("click", event => {
        if (index !== shown) { event.preventDefault(); target = index * SPACING; }
      });
      world.appendChild(link);
      return { element: link, z: -index * SPACING };
    });
    // Small marks under the slider: one per photograph, with the month where it changes.
    ticks.innerHTML = list.map((photo, index) => {
      const month = new Date(photo.dateAdded + "T00:00:00").toLocaleDateString("en-GB", { month: "short" });
      const previous = index > 0 ? new Date(list[index - 1].dateAdded + "T00:00:00").toLocaleDateString("en-GB", { month: "short" }) : "";
      const left = (index / (list.length - 1)) * 100;
      return `<i style="left:${left}%"></i>${month !== previous ? `<b style="left:${left}%">${month}</b>` : ""}`;
    }).join("");
    range.max = String(maxCamera);
    range.step = "1";
  }

  function opacityFor(relativeZ) {
    if (relativeZ > 0) return Math.max(0, 1 - relativeZ / 260);
    return Math.max(0, 1 - -relativeZ / (SPACING * 3.4));
  }

  function showHud(index) {
    if (index === shown) return;
    shown = index;
    const photo = list[index];
    dateBox.textContent = `${formatDate(photo.dateAdded)}  \u00B7  ${String(index + 1).padStart(2, "0")} / ${String(list.length).padStart(2, "0")}`;
    titleBox.textContent = photo.title;
    metaBox.textContent = photo.category;
    openLink.href = `details.html?id=${photo.id}`;
  }

  function tick(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000 || 0);
    lastTime = now;
    if (playing) {
      target += dt * (SPACING / 1.6);                    // one photograph every 1.6 seconds
      if (target >= maxCamera) { target = maxCamera; setPlaying(false); }
    }
    camera += (target - camera) * (reduceMotion ? 1 : Math.min(1, dt * 7));
    tiltX += (tiltGoalX - tiltX) * 0.06;
    tiltY += (tiltGoalY - tiltY) * 0.06;
    tilt.style.transform = `rotateX(${tiltX}deg) rotateY(${tiltY}deg)`;
    world.style.transform = `translateZ(${camera}px)`;
    planes.forEach(plane => {
      const opacity = opacityFor(plane.z + camera);
      plane.element.style.opacity = opacity.toFixed(3);
      plane.element.style.visibility = opacity < 0.01 ? "hidden" : "visible";
      plane.element.style.pointerEvents = opacity > 0.3 ? "auto" : "none";
    });
    showHud(clamp(Math.round(camera / SPACING), 0, list.length - 1));
    if (document.activeElement !== range) range.value = String(Math.round(camera));
    requestAnimationFrame(tick);
  }

  function setPlaying(on) {
    playing = on;
    playButton.textContent = on ? "Pause" : "Play";
    playButton.setAttribute("aria-pressed", String(on));
  }

  range.addEventListener("input", () => { setPlaying(false); target = Number(range.value); camera = target; });
  playButton.addEventListener("click", () => {
    if (!playing && target >= maxCamera) { target = 0; camera = 0; }
    setPlaying(!playing);
  });

  document.addEventListener("keydown", event => {
    if (event.target instanceof Element && event.target.closest("input, textarea")) return;
    const step = Math.round(target / SPACING);
    if (event.key === "ArrowRight" || event.key === "ArrowDown") target = clamp((step + 1) * SPACING, 0, maxCamera);
    else if (event.key === "ArrowLeft" || event.key === "ArrowUp") target = clamp((step - 1) * SPACING, 0, maxCamera);
    else return;
    setPlaying(false);
    event.preventDefault();
  });

  room.addEventListener("wheel", event => {
    const goingDown = event.deltaY > 0;
    if ((goingDown && target >= maxCamera) || (!goingDown && target <= 0)) return;   // let the page scroll at the ends
    event.preventDefault();
    setPlaying(false);
    target = clamp(target + event.deltaY * 1.1, 0, maxCamera);
  }, { passive: false });

  room.addEventListener("pointermove", event => {
    if (reduceMotion || event.pointerType !== "mouse") return;
    const rect = room.getBoundingClientRect();
    tiltGoalY = ((event.clientX - rect.left) / rect.width - 0.5) * 8;
    tiltGoalX = (0.5 - (event.clientY - rect.top) / rect.height) * 5;
  });

  let resizeTimer = 0;
  window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => { const keep = camera; build(); camera = target = keep; shown = -1; }, 200);
  });

  build();
  requestAnimationFrame(tick);
})();
