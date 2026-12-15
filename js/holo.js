/* holo.js
   Holographic photo cards. The shine and deeper tilt are pure CSS (depth.css).
   This file adds "flip mode": the first click turns a card over to show its caption,
   category and date on the back; a second click opens the photograph as usual.
   Flip mode is switched on and off with the "Cards" chip and is remembered. */

(function () {
  const MODE_KEY = "ff-cardmode";
  const root = document.documentElement;

  let flipMode = false;
  try {
    flipMode = localStorage.getItem(MODE_KEY) === "flip";
  } catch (error) { /* storage blocked: keep the default (open) */ }

  // The chip sits with the other small controls on the right of the screen.
  const chip = document.createElement("button");
  chip.className = "sh-chip";
  chip.type = "button";
  chip.id = "sh-cards";
  chip.title = "Choose what a click on a photo card does";
  const chipBox = document.querySelector(".sh-actions");
  if (chipBox) chipBox.append(chip);

  function unflipAll(except) {
    document.querySelectorAll(".photo-card.flipped").forEach(card => {
      if (card !== except) card.classList.remove("flipped");
    });
  }

  function showMode() {
    root.classList.toggle("flip-mode", flipMode);
    chip.setAttribute("aria-pressed", String(flipMode));
    chip.textContent = flipMode ? "Cards: flip" : "Cards: open";
    if (!flipMode) unflipAll();
  }

  chip.addEventListener("click", () => {
    flipMode = !flipMode;
    try { localStorage.setItem(MODE_KEY, flipMode ? "flip" : "open"); } catch (error) { /* ignore */ }
    showMode();
  });

  // Capture phase: this must run before the page-transition handler in fx.js.
  document.addEventListener("click", event => {
    if (!flipMode || !(event.target instanceof Element)) return;
    const card = event.target.closest(".photo-card");
    if (!card) { unflipAll(); return; }          // a click elsewhere turns cards back
    if (card.classList.contains("flipped")) return;   // second click: let the link open
    event.preventDefault();
    unflipAll(card);
    card.classList.add("flipped");
  }, true);

  document.addEventListener("keydown", event => {
    if (event.key === "Escape") unflipAll();
  });

  showMode();
})();
