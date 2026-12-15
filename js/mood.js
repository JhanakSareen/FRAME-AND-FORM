/* mood.js
   The animated background takes on the colours of the photograph under the pointer.
   Colours are read from the picture when the browser allows it (your own files); for
   blocked online images it uses a tint for the photograph's category instead. */

(function () {
  const reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const root = document.documentElement;
  const IVORY = [242, 240, 232];
  const CATEGORY_TINT = {
    Nature: [[242, 240, 232], [142, 154, 116], [79, 90, 63]],
    Architecture: [[242, 240, 232], [154, 163, 176], [74, 85, 104]],
    Portraits: [[247, 235, 221], [199, 154, 120], [138, 90, 60]]
  };
  const PAGE_CATEGORY = { "nature.html": "Nature", "architecture.html": "Architecture", "portraits.html": "Portraits" };

  let current = null;       // colours shown right now, as [r, g, b] lists
  let frame = 0;
  let timer = 0;
  let latest = 0;           // ignores answers that arrive after the pointer moved on

  const hexToRgb = hex => { const n = parseInt(hex.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  const rgbToHex = c => "#" + c.map(v => Math.round(v).toString(16).padStart(2, "0")).join("");
  const mix = (a, b, amount) => a.map((v, i) => v + (b[i] - v) * amount);

  // Fades the background from its current colours to the new ones.
  function fadeTo(target) {
    if (!window.spaceSpiral) return;
    cancelAnimationFrame(frame);
    const from = current || window.spaceBase.colors.map(hexToRgb);
    const start = performance.now();
    (function step(now) {
      const t = Math.min(1, (now - start) / 600);
      const eased = 1 - Math.pow(1 - t, 3);
      current = target.map((colour, i) => mix(from[i % from.length], colour, eased));
      window.spaceSpiral.update({ colors: current.map(rgbToHex) });
      if (t < 1) frame = requestAnimationFrame(step);
    })(start);
  }

  function colourFromPalette(palette) {
    const main = [palette[0].r, palette[0].g, palette[0].b];
    const second = palette[1] ? [palette[1].r, palette[1].g, palette[1].b] : mix(main, [0, 0, 0], 0.35);
    return [mix(main, IVORY, 0.55), main, second];
  }

  async function show(link) {
    const id = ++latest;
    let colours = null;
    const url = new URL(link.href, window.location.href);
    const photo = getPhotoById(url.searchParams.get("id"));
    if (photo) {
      const palette = typeof getPalette === "function" ? await getPalette(photo) : null;
      colours = palette && palette.length ? colourFromPalette(palette) : CATEGORY_TINT[photo.category];
    } else {
      const category = PAGE_CATEGORY[url.pathname.split("/").pop()];
      if (category) colours = CATEGORY_TINT[category];
    }
    if (colours && id === latest) fadeTo(colours);
  }

  function restore() {
    latest++;
    current = null;
    fadeTo(window.spaceBase.colors.map(hexToRgb));
  }

  document.addEventListener("pointerover", event => {
    if (reduceMotion || event.pointerType !== "mouse" || root.classList.contains("fx-off")) return;
    const link = event.target instanceof Element && event.target.closest("a[href]");
    if (!link) return;
    clearTimeout(timer);
    if (/details\.html\?id=|(nature|architecture|portraits)\.html$/.test(link.getAttribute("href"))) show(link);
  });

  document.addEventListener("pointerout", event => {
    if (reduceMotion || event.pointerType !== "mouse" || !(event.target instanceof Element)) return;
    const link = event.target.closest("a[href]");
    if (!link || link.contains(event.relatedTarget)) return;
    clearTimeout(timer);
    timer = setTimeout(restore, 250);       // short pause so moving between cards does not flicker
  });
})();
