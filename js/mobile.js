/* mobile.js
   Phone extras (the layout itself is in mobile.css):
   - a bottom tab bar like a phone app, with a count of saved photographs
   - a "More" sheet with the other pages and the display switches
   - swipe left or right on a photograph to see the next or previous one */

(function () {
  const root = document.documentElement;
  const page = window.location.pathname.split("/").pop() || "index.html";

  const icon = path => `<svg viewBox="0 0 24 24" aria-hidden="true">${path}</svg>`;
  const tabs = [
    { label: "Home", href: "index.html", pages: ["index.html"],
      icon: icon('<path d="M4 11l8-7 8 7v9a1 1 0 0 1-1 1h-4v-6h-6v6H5a1 1 0 0 1-1-1z"/>') },
    { label: "Gallery", href: "gallery.html", pages: ["gallery.html", "nature.html", "architecture.html", "portraits.html", "details.html"],
      icon: icon('<rect x="4" y="4" width="7" height="9" rx="1"/><rect x="13" y="4" width="7" height="5" rx="1"/><rect x="13" y="11" width="7" height="9" rx="1"/><rect x="4" y="15" width="7" height="5" rx="1"/>') },
    { label: "3D", href: "immersive.html", pages: ["immersive.html"],
      icon: icon('<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M12 12l8-4.5M12 12L4 7.5M12 12v9"/>') },
    { label: "Saved", href: "exhibition.html", pages: ["exhibition.html"], badge: true,
      icon: icon('<path d="M6 4h12v17l-6-4-6 4z"/>') }
  ];

  /* ---------- Bottom tab bar ---------- */
  const bar = document.createElement("nav");
  bar.className = "m-bar";
  bar.setAttribute("aria-label", "Main");
  bar.innerHTML = tabs.map(tab => {
    const current = tab.pages.includes(page);
    return `<a class="m-tab${current ? " active" : ""}" href="${tab.href}"${current ? ' aria-current="page"' : ""}>
      ${tab.icon}<span>${tab.label}</span>${tab.badge ? '<b class="m-badge" hidden>0</b>' : ""}</a>`;
  }).join("") + `
    <button class="m-tab" id="m-more" type="button" aria-haspopup="dialog" aria-expanded="false">
      ${icon('<circle cx="5" cy="12" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="19" cy="12" r="1.2"/>')}<span>More</span>
    </button>`;
  document.body.append(bar);

  const badge = bar.querySelector(".m-badge");
  function updateBadge() {
    const count = getExhibition().length;
    badge.textContent = count;
    badge.hidden = count === 0;
  }
  document.addEventListener("exhibitionchange", updateBadge);
  window.addEventListener("storage", updateBadge);
  updateBadge();

  /* ---------- "More" sheet ---------- */
  const extra = [
    ["Photo Stories", "stories.html"], ["Compare", "compare.html"],
    ["Walk-through Room", "room.html"], ["Time Tunnel", "timeline.html"], ["Colour Universe", "universe.html"],
    ["Nature", "nature.html"], ["Architecture", "architecture.html"],
    ["Portraits", "portraits.html"], ["About", "about.html"], ["Contact", "contact.html"]
  ];
  const backdrop = document.createElement("div");
  backdrop.className = "m-backdrop";
  const sheet = document.createElement("div");
  sheet.className = "m-sheet";
  sheet.setAttribute("role", "dialog");
  sheet.setAttribute("aria-modal", "true");
  sheet.setAttribute("aria-label", "More");
  sheet.innerHTML = `
    <div class="m-grip"></div>
    <p class="eyebrow">Explore</p>
    <div class="m-grid">${extra.map(([name, href]) => `<a class="m-link" href="${href}">${name}</a>`).join("")}</div>
    <p class="eyebrow">Display</p>
    <button class="m-toggle" id="m-fx" type="button">Animated background <b></b></button>
    <button class="m-toggle" id="m-light" type="button">Light of day <b></b></button>
    <button class="m-toggle" id="m-cards" type="button" hidden>Card flip mode <b></b></button>
    <button class="m-close" id="m-close" type="button">Close</button>`;
  document.body.append(backdrop, sheet);

  const moreButton = document.getElementById("m-more");

  // The switches reuse the controls fx.js and holo.js already created.
  function showToggles() {
    const fx = document.getElementById("sh-fx");
    const cards = document.getElementById("sh-cards");
    const light = document.getElementById("sh-light");
    if (light) sheet.querySelector("#m-light b").textContent = light.textContent.replace("Light: ", "");
    sheet.querySelector("#m-fx b").textContent = fx && fx.getAttribute("aria-pressed") === "true" ? "On" : "Off";
    const cardsButton = document.getElementById("m-cards");
    cardsButton.hidden = !cards;
    if (cards) cardsButton.querySelector("b").textContent = cards.getAttribute("aria-pressed") === "true" ? "Flip" : "Open";
  }

  function setOpen(open) {
    root.classList.toggle("m-open", open);
    moreButton.setAttribute("aria-expanded", String(open));
    if (open) {
      showToggles();
      document.getElementById("m-close").focus();
    } else {
      moreButton.focus();
    }
  }

  moreButton.addEventListener("click", () => setOpen(!root.classList.contains("m-open")));
  backdrop.addEventListener("click", () => setOpen(false));
  document.getElementById("m-close").addEventListener("click", () => setOpen(false));
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && root.classList.contains("m-open")) setOpen(false);
  });
  document.getElementById("m-fx").addEventListener("click", () => {
    const fx = document.getElementById("sh-fx");
    if (fx) fx.click();
    showToggles();
  });
  document.getElementById("m-light").addEventListener("click", () => {
    const light = document.getElementById("sh-light");
    if (light) light.click();
    showToggles();
  });
  document.getElementById("m-cards").addEventListener("click", () => {
    const cards = document.getElementById("sh-cards");
    if (cards) cards.click();
    showToggles();
  });

  /* ---------- Swipe between photographs on the detail page ---------- */
  const figure = document.querySelector(".detail-figure");
  if (figure) {
    const hint = document.createElement("p");
    hint.className = "m-hint";
    hint.textContent = "Swipe the photograph for the next one";
    figure.after(hint);

    let startX = 0;
    let startY = 0;
    figure.addEventListener("touchstart", event => {
      startX = event.touches[0].clientX;
      startY = event.touches[0].clientY;
    }, { passive: true });
    figure.addEventListener("touchend", event => {
      const dx = event.changedTouches[0].clientX - startX;
      const dy = event.changedTouches[0].clientY - startY;
      if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.5) return;   // mostly vertical: just scrolling
      const links = document.querySelectorAll(".detail-nav a");              // [0] previous, [1] next
      const link = dx < 0 ? links[1] : links[0];
      if (link) link.click();
    }, { passive: true });
  }
})();
