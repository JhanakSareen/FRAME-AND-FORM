/* fx.js
   The shared "space" layer used on every page: animated background, HUD chips,
   3D card tilt, scroll reveal and page-to-page transitions. */

(function () {
  const FX_KEY = "ff-fx";
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const root = document.documentElement;

  // Elements that lean towards the pointer, and elements that rise into view on scroll.
  const TILT_TARGETS = ".photo-card, .recent-item, .category-tile, .stats > div, .featured-image, .mode";
  const REVEAL_TARGETS = ".section-head, .photo-card, .recent-item, .category-tile, .stats > div, " +
    ".about-block, .about-categories > div, .featured, .mode, .story-intro, .page-intro .container > *";

  const smallScreen = window.matchMedia && window.matchMedia("(max-width: 820px)").matches;   // phones render the background at lower quality

  let effectsOn = !reduceMotion;
  try {
    if (localStorage.getItem(FX_KEY) === "off") effectsOn = false;
  } catch (error) { /* storage unavailable: keep the default */ }

  if (document.getElementById("immersive")) document.body.classList.add("is-immersive");

  /* ---------- Animated background (LineSpiral) ---------- */
  const background = document.createElement("div");
  background.className = "space-bg";
  background.setAttribute("aria-hidden", "true");
  document.body.prepend(background);

  const spiral = window.LineSpiral
    ? new LineSpiral(background, {
        colors: ["#F2F0E8", "#A77B5B", "#777F63"],
        lines: 6, layers: 3, twist: 1.1, speed: 0.6, spin: 0.12, streaks: 0.5,
        glow: 0.55, brightness: 0.6, dpr: smallScreen ? 0.75 : 1, paused: !effectsOn
      })
    : null;
  window.spaceSpiral = spiral;       // daylight.js and mood.js recolour it

  /* ---------- HUD: exhibition count and FX switch ---------- */
  const hud = document.createElement("div");
  hud.innerHTML = `
    <div class="sh-actions">
      <a class="sh-chip" href="exhibition.html" title="Your exhibition">Exhibition <b id="sh-count">0</b></a>
      <button class="sh-chip" id="sh-fx" type="button" title="Turn the animated background on or off"></button>
    </div>`;
  document.body.append(hud);

  const countText = document.getElementById("sh-count");
  const fxButton = document.getElementById("sh-fx");

  function showEffectsState() {
    fxButton.setAttribute("aria-pressed", String(effectsOn));
    fxButton.textContent = effectsOn ? "FX on" : "FX off";
    root.classList.toggle("fx-off", !effectsOn);
  }

  fxButton.addEventListener("click", () => {
    effectsOn = !effectsOn;
    if (spiral) spiral.update({ paused: !effectsOn });
    showEffectsState();
    try { localStorage.setItem(FX_KEY, effectsOn ? "on" : "off"); } catch (error) { /* ignore */ }
  });

  function updateCount() { countText.textContent = getExhibition().length; }
  document.addEventListener("exhibitionchange", updateCount);
  window.addEventListener("storage", updateCount);

  /* ---------- Pointer: hero parallax and card tilt ---------- */
  let readoutQueued = false;
  let lastPointer = null;

  function updateReadout() {
    readoutQueued = false;
    const nx = (lastPointer.clientX / window.innerWidth) * 2 - 1;
    const ny = (lastPointer.clientY / window.innerHeight) * 2 - 1;
    root.style.setProperty("--px", nx.toFixed(3));
    root.style.setProperty("--py", ny.toFixed(3));
  }

  function tiltCard(event) {
    if (reduceMotion || event.pointerType !== "mouse" || !(event.target instanceof Element)) return;
    const card = event.target.closest(TILT_TARGETS);
    if (!card) return;
    const rect = card.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width;
    const y = (event.clientY - rect.top) / rect.height;
    const depth = card.matches(".photo-card") ? 16 : 12;      // photo cards tilt a little deeper
    card.style.setProperty("--ry", `${((x - 0.5) * depth).toFixed(2)}deg`);
    card.style.setProperty("--rx", `${((0.5 - y) * depth).toFixed(2)}deg`);
    card.style.setProperty("--mx", `${(x * 100).toFixed(0)}%`);
    card.style.setProperty("--my", `${(y * 100).toFixed(0)}%`);
  }

  document.addEventListener("pointermove", event => {
    tiltCard(event);
    lastPointer = event;
    if (!readoutQueued && !reduceMotion) {
      readoutQueued = true;
      requestAnimationFrame(updateReadout);
    }
  }, { passive: true });

  // Cards settle flat again when the pointer leaves them.
  document.addEventListener("pointerout", event => {
    const card = event.target instanceof Element && event.target.closest(TILT_TARGETS);
    if (card && !card.contains(event.relatedTarget)) {
      card.style.setProperty("--rx", "0deg");
      card.style.setProperty("--ry", "0deg");
    }
  });

  /* ---------- Scroll reveal ---------- */
  function setupReveal() {
    if (reduceMotion || !("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add("in");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    document.querySelectorAll(REVEAL_TARGETS).forEach((element, index) => {
      element.style.setProperty("--i", String(index % 6));   // small stagger
      element.classList.add("reveal");
      observer.observe(element);
    });
  }

  /* ---------- Page transition: the page recedes before the next one loads ---------- */
  document.addEventListener("click", event => {
    if (reduceMotion || event.defaultPrevented || event.button !== 0) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target instanceof Element && event.target.closest("a[href]");
    if (!link || link.target || link.hasAttribute("download")) return;
    const url = new URL(link.href, window.location.href);
    if (!/^(https?|file):$/.test(url.protocol) || url.origin !== window.location.origin) return;
    if (url.pathname === window.location.pathname && url.search === window.location.search) return;
    event.preventDefault();
    document.body.classList.add("leaving");
    setTimeout(() => { window.location.href = link.href; }, 350);
  });
  window.addEventListener("pageshow", event => {
    if (event.persisted) document.body.classList.remove("leaving");
  });

  showEffectsState();
  updateCount();
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", setupReveal);
  else setupReveal();
})();
