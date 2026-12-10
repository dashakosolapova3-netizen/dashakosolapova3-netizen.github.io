// Фоновые пузырьки и короткие декоративные эффекты.
const waterMotionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");

function waterMotionOn() {
  return !waterMotionPreference.matches && !document.hidden;
}

const waterAmbience = document.querySelector(".water-ambience");

if (waterAmbience) {
  const home = Boolean(document.querySelector(".home-page"));
  const lanes = [4, 17, 81, 95, 10, 90, 28, 73, 2, 98, 13, 61, 43, 86, 21, 94];

  function refreshBubbles() {
    if (waterMotionPreference.matches) {
      waterAmbience.replaceChildren();
      return;
    }

    const bubbles = lanes.slice(0, home ? lanes.length : 10).map(function (lane, index) {
      const bubble = document.createElement("span");
      const seconds = 13 + index * 11 % 16;
      bubble.className = "ambient-bubble";
      bubble.style.setProperty("--lane", lane + "%");
      bubble.style.setProperty("--size", 9 + index * 19 % 51 + "px");
      bubble.style.setProperty("--drift", (index % 2 === 0 ? 1 : -1) * (12 + index * 7 % 36) + "px");
      bubble.style.setProperty("--seconds", seconds + "s");
      bubble.style.setProperty("--phase", -(seconds * ((index * 37 + 16) % 100) / 100) + "s");
      return bubble;
    });
    waterAmbience.replaceChildren(...bubbles);
  }

  function pauseHiddenAmbience() {
    waterAmbience.toggleAttribute("data-paused", document.hidden);
  }

  refreshBubbles();
  pauseHiddenAmbience();
  waterMotionPreference.addEventListener("change", refreshBubbles);
  document.addEventListener("visibilitychange", pauseHiddenAmbience);
}

function showWaterSplash(x, y, count, celebration = false) {
  if (!waterMotionOn()) return;

  const splash = document.createElement("span");
  splash.className = celebration ? "water-splash water-celebration" : "water-splash";
  splash.setAttribute("aria-hidden", "true");
  splash.style.left = x + "px";
  splash.style.top = y + "px";
  const spread = celebration ? 92 : 44;

  for (let index = 0; index < count; index++) {
    const drop = document.createElement("span");
    const position = index / (count - 1) - .5;
    drop.className = "water-particle";
    drop.style.setProperty("--offset-x", position * spread * 2 + "px");
    drop.style.setProperty("--rise", 14 + (1 - Math.abs(position)) * spread * .64 + index * 7 % 13 + "px");
    drop.style.setProperty("--size", 3 + index * 3 % 8 + "px");
    drop.style.setProperty("--delay", index * 13 + "ms");
    splash.append(drop);
  }

  document.body.append(splash);
  setTimeout(function () { splash.remove(); }, 950);
}

function showWaterSuccess(target, intensity = "task") {
  if (!target || !waterMotionOn()) return;

  const bounds = target.getBoundingClientRect();
  const x = bounds.left + bounds.width / 2;
  const y = bounds.top + Math.min(bounds.height * .28, 60);
  const levelComplete = intensity === "level" || intensity === "game";
  showWaterSplash(x, y, levelComplete ? 12 : 8, true);

  if (levelComplete) {
    const offset = Math.min(bounds.width * .26, 140);
    showWaterSplash(x - offset, y + 23, 6, true);
    showWaterSplash(x + offset, y + 23, 6, true);
  }
}
