/* daylight.js
   Time-of-day lighting: the site's light follows the visitor's local time.
   Dawn, daylight, golden hour, dusk and night each tint the page and recolour the
   animated background. The side chip (or ?light=night in the address) lets you preview them. */

(function () {
  const LIGHT_KEY = "ff-light";
  const root = document.documentElement;

  const PHASES = {
    dawn:   { label: "Dawn",        colors: ["#FFE9D6", "#E8A598", "#9E8CC2"], tint: "rgba(232, 165, 152, 0.07)", brightness: 0.6 },
    day:    { label: "Daylight",    colors: ["#F2F0E8", "#A77B5B", "#777F63"], tint: "rgba(0, 0, 0, 0)",          brightness: 0.6 },
    golden: { label: "Golden hour", colors: ["#FFF1D0", "#E0A458", "#A77B5B"], tint: "rgba(224, 164, 88, 0.08)",  brightness: 0.65 },
    dusk:   { label: "Dusk",        colors: ["#E8E4F5", "#8E7CC3", "#3F4C8C"], tint: "rgba(90, 80, 160, 0.08)",   brightness: 0.55 },
    night:  { label: "Night",       colors: ["#DDE6F5", "#5B7BB0", "#2A3F6B"], tint: "rgba(40, 70, 130, 0.10)",   brightness: 0.5 }
  };
  const MODES = ["auto", "dawn", "day", "golden", "dusk", "night"];

  function phaseForHour(hour) {
    if (hour >= 5 && hour < 8) return "dawn";
    if (hour >= 8 && hour < 17) return "day";
    if (hour >= 17 && hour < 19.5) return "golden";
    if (hour >= 19.5 && hour < 21.5) return "dusk";
    return "night";
  }

  let mode = "auto";
  try {
    const saved = localStorage.getItem(LIGHT_KEY);
    if (MODES.includes(saved)) mode = saved;
  } catch (error) { /* storage blocked: stay on auto */ }
  const requested = new URLSearchParams(window.location.search).get("light");
  if (MODES.includes(requested)) mode = requested;          // a preview link, not saved

  // The other scripts read the current "base" colours from here.
  window.spaceBase = { colors: PHASES.day.colors.slice(), brightness: PHASES.day.brightness };

  const overlay = document.createElement("div");
  overlay.className = "daylight";
  overlay.setAttribute("aria-hidden", "true");
  document.body.append(overlay);

  const chip = document.createElement("button");
  chip.className = "sh-chip";
  chip.id = "sh-light";
  chip.type = "button";
  chip.title = "Preview the light at different times of day";
  const chipBox = document.querySelector(".sh-actions");
  if (chipBox) chipBox.append(chip);

  const footerLine = document.createElement("p");
  footerLine.className = "daylight-label";
  const footerBox = document.querySelector(".footer-bottom");
  if (footerBox) footerBox.append(footerLine);

  function apply() {
    const now = new Date();
    const hour = now.getHours() + now.getMinutes() / 60;
    const key = mode === "auto" ? phaseForHour(hour) : mode;
    const phase = PHASES[key];
    overlay.style.backgroundColor = phase.tint;
    window.spaceBase = { colors: phase.colors.slice(), brightness: phase.brightness };
    if (window.spaceSpiral) window.spaceSpiral.update({ colors: phase.colors, brightness: phase.brightness });
    root.dataset.light = key;
    const time = now.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
    footerLine.textContent = mode === "auto" ? `Light: ${phase.label} (${time}, your local time)` : `Light preview: ${phase.label}`;
    chip.textContent = `Light: ${mode === "auto" ? "auto" : phase.label.toLowerCase()}`;
  }

  chip.addEventListener("click", () => {
    mode = MODES[(MODES.indexOf(mode) + 1) % MODES.length];
    try { localStorage.setItem(LIGHT_KEY, mode); } catch (error) { /* ignore */ }
    apply();
  });

  apply();
  setInterval(() => { if (mode === "auto") apply(); }, 5 * 60 * 1000);   // follows the clock
})();
