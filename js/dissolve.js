/* dissolve.js
   Photo dissolve: the old photograph breaks into small tiles that spin away in 3D and
   reveal the next one underneath. It only shows images (no pixel reading), so it works
   with online photographs as well as your own.
   Use:  dissolveSwap(imgElement, newSrc, newAlt, callbackAfterSwap)            */

(function () {
  const reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const COLS = 10;
  const ROWS = 7;

  window.dissolveSwap = function (img, newSrc, newAlt, afterSwap) {
    const host = img.parentElement;
    const oldSrc = img.currentSrc || img.src;
    const swap = () => {
      img.src = newSrc;
      img.alt = newAlt;
      if (afterSwap) afterSwap();
    };
    if (reduceMotion || !img.complete || !img.clientWidth || !oldSrc) { swap(); return; }

    const next = new Image();
    next.onload = next.onerror = () => {
      if (host.querySelector(".dissolve")) host.querySelector(".dissolve").remove();
      const width = img.clientWidth;
      const height = img.clientHeight;
      const overlay = document.createElement("div");
      overlay.className = "dissolve";
      overlay.style.cssText = `left:${img.offsetLeft}px;top:${img.offsetTop}px;width:${width}px;height:${height}px`;

      const tileW = width / COLS;
      const tileH = height / ROWS;
      const tiles = [];
      for (let row = 0; row < ROWS; row++) {
        for (let col = 0; col < COLS; col++) {
          const tile = document.createElement("div");
          tile.className = "dissolve-tile";
          tile.style.cssText = `left:${col * tileW}px;top:${row * tileH}px;width:${tileW + 1}px;height:${tileH + 1}px`;
          const piece = document.createElement("img");
          piece.src = oldSrc;
          piece.alt = "";
          piece.style.cssText = `width:${width}px;height:${height}px;left:${-col * tileW}px;top:${-row * tileH}px`;
          tile.append(piece);
          overlay.append(tile);
          tiles.push({ tile, col, row });
        }
      }
      host.append(overlay);
      swap();                                   // the new photograph now sits under the tiles

      let finished = 0;
      tiles.forEach(({ tile, col, row }) => {
        const dx = (col + 0.5) / COLS - 0.5;    // direction away from the centre
        const dy = (row + 0.5) / ROWS - 0.5;
        const away = Math.hypot(dx, dy);
        const animation = tile.animate([
          { transform: "translate3d(0, 0, 0) rotate(0deg) scale(1)", opacity: 1 },
          { transform: `translate3d(${dx * 360 + (Math.random() - 0.5) * 60}px, ${dy * 360 + (Math.random() - 0.5) * 60}px, ${80 + Math.random() * 160}px)
                        rotateX(${(Math.random() - 0.5) * 220}deg) rotateY(${(Math.random() - 0.5) * 220}deg) scale(0.2)`, opacity: 0 }
        ], { duration: 800, delay: away * 420 + Math.random() * 120, easing: "cubic-bezier(0.4, 0, 0.2, 1)", fill: "forwards" });
        animation.onfinish = () => { if (++finished === tiles.length) overlay.remove(); };
      });
    };
    next.src = newSrc;
  };
})();
