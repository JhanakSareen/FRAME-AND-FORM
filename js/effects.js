/* effects.js
   Finishing effects that sit on top of the existing site:
     1. Intro loading screen  (once per visit, with a Skip button)
     2. Custom cursor         (a ring that grows over photos and shrinks over text)
     3. Headings that slide up letter by letter out of a mask
     4. Film grain and a soft vignette
     5. Smooth, weighted mouse-wheel scrolling
     6. Magnetic buttons that lean toward the pointer
   Everything except the (static) grain and vignette switches off for visitors who
   prefer reduced motion. The cursor is only used with a mouse, never on touch screens.
   The "FX" button (fx.js) also stops the moving grain by adding .fx-off to <html>. */

(function () {
  "use strict";

  const root = document.documentElement;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const hasMouse = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const INTRO_KEY = "ff-intro";

  function make(tag, className) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    return element;
  }

  /* Other effects (the heading reveal) wait here until the intro has finished. */
  let introDone = false;
  const waiting = [];
  function whenIntroDone(callback) {
    if (introDone) callback();
    else waiting.push(callback);
  }
  function finishIntro() {
    if (introDone) return;
    introDone = true;
    root.classList.remove("intro-pending", "intro-active");
    waiting.splice(0).forEach(callback => callback());
  }

  /* ---------- 4. Film grain and vignette ---------- */
  function addGrainAndVignette() {
    const vignette = make("div", "fx-vignette");
    const grain = make("div", "fx-grain");
    vignette.setAttribute("aria-hidden", "true");
    grain.setAttribute("aria-hidden", "true");
    document.body.append(vignette, grain);
  }

  /* ---------- 1. Intro loading screen ---------- */
  function runIntro() {
    let seen = true;
    try { seen = sessionStorage.getItem(INTRO_KEY) === "1"; } catch (error) { /* storage blocked: skip the intro */ }
    if (reduceMotion || seen) { finishIntro(); return; }
    try { sessionStorage.setItem(INTRO_KEY, "1"); } catch (error) { /* ignore */ }

    const intro = make("div", "intro");
    intro.setAttribute("role", "status");
    intro.setAttribute("aria-label", "Loading VYNC FRAME & FORM");
    intro.innerHTML = `
      <div class="intro-panel intro-top"></div>
      <div class="intro-panel intro-bottom"></div>
      <div class="intro-content">
        <svg class="intro-logo" viewBox="0 0 900 130" role="img" aria-label="VYNC FRAME &amp; FORM">
          <text x="450" y="94" text-anchor="middle">VYNC FRAME &amp; FORM</text>
        </svg>
        <p class="intro-tag">The Art of Seeing</p>
        <p class="intro-count" aria-hidden="true"><span id="intro-number">000</span></p>
        <div class="intro-line" aria-hidden="true"><i id="intro-bar"></i></div>
        <button class="intro-skip" type="button">Skip</button>
      </div>`;
    document.body.append(intro);
    root.classList.add("intro-active");
    root.classList.remove("intro-pending");   // the real screen is now in place of the black cover

    const number = intro.querySelector("#intro-number");
    const bar = intro.querySelector("#intro-bar");
    const skip = intro.querySelector(".intro-skip");
    const COUNT_MS = 1400;
    const start = performance.now();
    let frame = 0;
    let opened = false;

    function open() {
      if (opened) return;
      opened = true;
      cancelAnimationFrame(frame);
      number.textContent = "100";
      bar.style.transform = "scaleX(1)";
      intro.classList.add("intro-out");                          // text fades first
      setTimeout(() => {
        intro.classList.add("intro-open");                       // then the screen splits open
        root.classList.remove("intro-active");                   // scrolling is allowed again
        setTimeout(finishIntro, 350);                            // headings begin as it opens
        setTimeout(() => intro.remove(), 1100);
      }, 280);
    }

    function step(now) {
      const t = Math.min(1, (now - start) / COUNT_MS);
      const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;   // slow, fast, slow
      const value = Math.round(eased * 100);
      number.textContent = String(value).padStart(3, "0");
      bar.style.transform = `scaleX(${eased})`;
      if (t < 1) frame = requestAnimationFrame(step);
      else setTimeout(open, 120);
    }
    frame = requestAnimationFrame(step);

    skip.addEventListener("click", open);
    document.addEventListener("keydown", function onKey(event) {
      if (event.key === "Escape" || event.key === "Enter" || event.key === " ") {
        if (!document.body.contains(intro)) { document.removeEventListener("keydown", onKey); return; }
        event.preventDefault();
        open();
      }
    });
    try { skip.focus({ preventScroll: true }); } catch (error) { /* ignore */ }

    // Safety net: the intro can never trap the visitor.
    setTimeout(() => { if (document.body.contains(intro)) { open(); } }, 6000);
  }

  /* ---------- 2. Custom cursor ---------- */
  function initCursor() {
    if (reduceMotion || !hasMouse) return;

    const cursor = make("div", "fx-cursor");
    const ring = make("div", "fx-cursor-ring");
    const label = make("span", "fx-cursor-label");
    const dot = make("div", "fx-cursor-dot");
    ring.append(label);
    cursor.append(ring);
    cursor.setAttribute("aria-hidden", "true");
    dot.setAttribute("aria-hidden", "true");
    document.body.append(cursor, dot);
    root.classList.add("has-cursor");

    let x = -100, y = -100, ringX = -100, ringY = -100, frame = 0;

    function loop() {
      ringX += (x - ringX) * 0.18;
      ringY += (y - ringY) * 0.18;
      cursor.style.transform = `translate3d(${ringX.toFixed(1)}px, ${ringY.toFixed(1)}px, 0)`;
      if (Math.abs(x - ringX) > 0.1 || Math.abs(y - ringY) > 0.1) frame = requestAnimationFrame(loop);
      else frame = 0;
    }

    // What is under the pointer decides the ring's look.
    function stateFor(target) {
      if (!(target instanceof Element)) return "";
      if (target.closest("input, textarea, select, [contenteditable]")) return "hidden";
      if (target.closest(".compare-stage")) return "drag";
      const link = target.closest("a");
      if (link && link.querySelector("img")) return "view";            // a photograph you can open
      if (target.closest("a, button, summary, label, .swatch, .chip, .filter-btn")) return "link";
      if (target.closest("p, h1, h2, h3, h4, li, dt, dd, th, td, figcaption, blockquote")) return "text";
      return "";
    }

    function setState(state) {
      ring.dataset.state = state;
      dot.dataset.state = state;
      label.textContent = state === "view" ? "View" : state === "drag" ? "Drag" : "";
    }

    document.addEventListener("pointermove", event => {
      if (event.pointerType !== "mouse") return;
      x = event.clientX;
      y = event.clientY;
      dot.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      if (!cursor.classList.contains("on")) {
        ringX = x; ringY = y;                      // appear in place instead of flying in
        cursor.classList.add("on");
        dot.classList.add("on");
      }
      if (!frame) frame = requestAnimationFrame(loop);
    }, { passive: true });

    document.addEventListener("pointerover", event => setState(stateFor(event.target)), { passive: true });
    document.addEventListener("pointerdown", () => ring.classList.add("press"));
    document.addEventListener("pointerup", () => ring.classList.remove("press"));
    document.documentElement.addEventListener("pointerleave", () => {
      cursor.classList.remove("on");
      dot.classList.remove("on");
    });
  }

  /* ---------- 3. Headings: letter by letter, out of a mask ---------- */
  const HEADINGS = "main h1, main h2";
  const SKIP_HEADINGS = ".small-heading, #hud-title, #exhibition-heading";

  function splitHeading(heading) {
    heading.setAttribute("aria-label", heading.textContent.replace(/\s+/g, " ").trim());
    let index = 0;

    function walk(node) {
      Array.from(node.childNodes).forEach(child => {
        if (child.nodeType === Node.TEXT_NODE) {
          const fragment = document.createDocumentFragment();
          child.textContent.split(/(\s+)/).forEach(part => {
            if (part === "") return;
            if (/^\s+$/.test(part)) { fragment.appendChild(document.createTextNode(" ")); return; }
            const word = make("span", "tx-w");
            word.setAttribute("aria-hidden", "true");
            Array.from(part).forEach(letter => {
              const char = make("span", "tx-c");
              char.textContent = letter;
              char.style.setProperty("--d", String(Math.min(index * 22, 900)));
              index++;
              word.appendChild(char);
            });
            fragment.appendChild(word);
          });
          child.replaceWith(fragment);
        } else if (child.nodeType === Node.ELEMENT_NODE && child.tagName !== "BR") {
          walk(child);                                  // keeps <em> and its colour
        }
      });
    }
    walk(heading);
    heading.classList.add("tx");
    return Math.min(index * 22, 900);
  }

  function initHeadings() {
    if (reduceMotion || !("IntersectionObserver" in window)) return;
    const headings = Array.from(document.querySelectorAll(HEADINGS))
      .filter(heading => !heading.matches(SKIP_HEADINGS) && heading.textContent.trim() !== "");
    const delays = new Map(headings.map(heading => [heading, splitHeading(heading)]));

    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        const heading = entry.target;
        heading.classList.add("tx-in");
        observer.unobserve(heading);
        // When the animation has finished, drop the mask so the text renders normally.
        setTimeout(() => heading.classList.add("tx-done"), delays.get(heading) + 1100);
      });
    }, { threshold: 0.2 });

    whenIntroDone(() => headings.forEach(heading => observer.observe(heading)));
  }

  /* ---------- 5. Smooth, weighted scrolling (mouse wheel) ---------- */
  function initSmoothScroll() {
    if (reduceMotion || !hasMouse) return;          // touch screens keep their own native momentum
    let target = window.scrollY;
    let current = target;
    let lastSet = target;
    let frame = 0;
    let lastTime = 0;
    const maxScroll = () => root.scrollHeight - window.innerHeight;

    function loop(now) {
      const dt = Math.min(64, now - (lastTime || now - 16));
      lastTime = now;
      current += (target - current) * (1 - Math.exp(-dt / 140));
      if (Math.abs(target - current) < 0.4) current = target;
      lastSet = current;
      window.scrollTo({ top: current, behavior: "instant" });   // every other scroll effect keeps working
      if (current === target) { frame = 0; lastTime = 0; } else frame = requestAnimationFrame(loop);
    }

    window.addEventListener("wheel", event => {
      if (event.defaultPrevented || event.ctrlKey) return;                         // pinch-zoom, Immersive View
      if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
      if (root.classList.contains("intro-active") || maxScroll() <= 0) return;
      if (event.target instanceof Element && event.target.closest("textarea, select")) return;
      event.preventDefault();
      let delta = event.deltaY;
      if (event.deltaMode === 1) delta *= 32;
      else if (event.deltaMode === 2) delta *= window.innerHeight;
      target = Math.max(0, Math.min(maxScroll(), target + delta));
      if (!frame) frame = requestAnimationFrame(loop);
    }, { passive: false });

    // Scrollbar dragging, keyboard, links to #sections: follow along instead of fighting them.
    window.addEventListener("scroll", () => {
      if (Math.abs(window.scrollY - lastSet) > 2) {
        cancelAnimationFrame(frame);
        frame = 0;
        target = current = lastSet = window.scrollY;
      }
    }, { passive: true });
  }

  /* ---------- 6. Magnetic buttons ---------- */
  function initMagnets() {
    if (reduceMotion || !hasMouse) return;
    const RANGE = 70;      // how close the pointer must come (px)
    const PULL = 0.32;     // how far the button leans toward it
    const magnets = new Map();
    let frame = 0;
    let lastTime = 0;
    let pointer = null;

    function stateOf(element) {
      if (!magnets.has(element)) magnets.set(element, { x: 0, y: 0, tx: 0, ty: 0 });
      return magnets.get(element);
    }

    function aim() {
      document.querySelectorAll(".btn, .sh-chip").forEach(element => {
        const state = stateOf(element);
        const box = element.getBoundingClientRect();
        if (box.width === 0) return;
        const left = box.left - state.x, top = box.top - state.y;       // where the button rests, without the lean
        const near = pointer.x > left - RANGE && pointer.x < left + box.width + RANGE &&
                     pointer.y > top - RANGE && pointer.y < top + box.height + RANGE;
        state.tx = near ? (pointer.x - (left + box.width / 2)) * PULL : 0;
        state.ty = near ? (pointer.y - (top + box.height / 2)) * PULL : 0;
      });
    }

    function move(now) {
      const dt = Math.min(64, now - (lastTime || now - 16));
      lastTime = now;
      const ease = 1 - Math.exp(-dt / 90);
      let moving = false;
      magnets.forEach((state, element) => {
        state.x += (state.tx - state.x) * ease;
        state.y += (state.ty - state.y) * ease;
        if (Math.abs(state.tx - state.x) < 0.05 && Math.abs(state.ty - state.y) < 0.05) {
          state.x = state.tx; state.y = state.ty;
        } else moving = true;
        element.style.translate = state.x || state.y ? `${state.x.toFixed(2)}px ${state.y.toFixed(2)}px` : "";
      });
      if (moving) frame = requestAnimationFrame(move);
      else { frame = 0; lastTime = 0; }
    }

    document.addEventListener("pointermove", event => {
      if (event.pointerType !== "mouse") return;
      pointer = { x: event.clientX, y: event.clientY };
      aim();
      if (!frame) frame = requestAnimationFrame(move);
    }, { passive: true });
    document.documentElement.addEventListener("pointerleave", () => {
      magnets.forEach(state => { state.tx = 0; state.ty = 0; });
      if (!frame) frame = requestAnimationFrame(move);
    });
  }

  /* ---------- Start ---------- */
  function start() {
    try {
      addGrainAndVignette();
      initCursor();
      initHeadings();
      initSmoothScroll();
      initMagnets();
      runIntro();
    } catch (error) {
      console.warn("Effects could not start", error);
      finishIntro();
      document.querySelectorAll(".intro").forEach(element => element.remove());
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
