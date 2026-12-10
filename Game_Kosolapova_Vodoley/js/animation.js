// Эффекты переливания обновляют только внешний вид сосудов.
let jarFeedbackAnimation;

function animateJarFeedback(index) {
  const jar = document.querySelectorAll(".jar")[index];
  const glass = jar?.querySelector(".glass");
  if (!glass || !waterMotionOn() || typeof glass.animate !== "function") return;

  jarFeedbackAnimation?.cancel();
  jarFeedbackAnimation = glass.animate([
    { transform: "translateX(0) rotate(0)" },
    { transform: "translateX(-4px) rotate(-4deg)" },
    { transform: "translateX(4px) rotate(4deg)" },
    { transform: "translateX(-2px) rotate(-2deg)" },
    { transform: "translateX(0) rotate(0)" }
  ], { duration: 360, easing: "ease-in-out" });
}

function animatePour(from, to, sourceWater, targetWater, lost) {
  const jars = document.querySelectorAll(".jar");
  const source = jars[from];
  const target = jars[to];
  if (!source || !target) return Promise.resolve();

  const task = getCurrentTask();
  const targetHeight = parseFloat(target.querySelector(".water").style.height);
  const received = targetWater / task.capacities[to] * 100 > targetHeight + .001;
  const duration = 800 - game.currentLevel * 145;

  return showWaterStream(source, target.querySelector(".glass"), duration, lost, received, function (animationDuration) {
    changeWaterHeight(source, sourceWater, task.capacities[from], animationDuration);
    changeWaterHeight(target, targetWater, task.capacities[to], animationDuration);
  });
}

function animateFlowerWatering(task) {
  const source = document.querySelectorAll(".jar")[task.flowerJar];
  const plant = document.getElementById("plant-sprite");
  if (!source || !plant) return Promise.resolve();

  return showWaterStream(source, plant, 680, 0, true, function (duration) {
    changeWaterHeight(source, 0, task.capacities[task.flowerJar], duration);
  });
}

function changeWaterHeight(jar, amount, capacity, duration) {
  const water = jar.querySelector(".water");
  water.style.transitionDuration = duration + "ms";
  water.classList.toggle("empty", amount === 0);
  water.style.height = amount / capacity * 100 + "%";
  updateDuckPosition(jar, amount, capacity, duration);
}

function makeWaterStream(startX, startY, endX, endY, duration) {
  const dx = endX - startX;
  const dy = endY - startY;
  const length = Math.hypot(dx, dy);
  const arc = Math.max(12, Math.min(37, length * .12));
  const mouth = arc + 4;
  const control = 5 - arc;
  const stream = document.createElement("span");

  stream.className = "pour-stream";
  stream.setAttribute("aria-hidden", "true");
  stream.style.left = startX + "px";
  stream.style.top = startY + "px";
  stream.style.width = length + "px";
  stream.style.transform = "rotate(" + Math.atan2(dy, dx) + "rad)";
  stream.style.setProperty("--mouth", mouth + "px");
  stream.style.setProperty("--pour-duration", duration + "ms");
  stream.style.setProperty("--stream-curve", `path("M 0 ${mouth - 3} Q ${length / 2} ${control} ${length} ${mouth - 2} L ${length} ${mouth + 2} Q ${length / 2} ${control + 10} 0 ${mouth + 3} Z")`);
  document.body.append(stream);

  return stream;
}

function makeSpilledDrop(x, y, liters, duration) {
  const drop = document.createElement("span");
  drop.className = "spilled-drop";
  drop.setAttribute("aria-hidden", "true");
  drop.textContent = "−" + liters + " л";
  drop.style.left = x + "px";
  drop.style.top = y + "px";
  drop.style.setProperty("--pour-duration", duration + "ms");
  document.body.append(drop);
  return drop;
}

function showWaterStream(source, target, duration, lost, received, changeHeights) {
  if (!target || !waterMotionOn()) {
    changeHeights(0);
    return Promise.resolve();
  }

  const start = source.querySelector(".glass").getBoundingClientRect();
  const end = target.getBoundingClientRect();
  const endX = end.left + end.width / 2;
  const endY = end.top + Math.min(18, end.height * .18);
  const goesRight = endX > start.left + start.width / 2;
  const startX = goesRight ? start.right - 5 : start.left + 5;
  const startY = start.top + 13;
  const tilt = goesRight ? "pouring-right" : "pouring-left";
  const stream = received ? makeWaterStream(startX, startY, endX, endY, duration) : null;
  const drop = lost ? makeSpilledDrop(
    received ? (startX + endX) / 2 : startX,
    received ? (startY + endY) / 2 + 5 : startY,
    lost,
    duration
  ) : null;

  source.classList.add(tilt);
  if (received) {
    target.classList.add("receiving-water");
    setTimeout(function () {
      if (!target.isConnected) return;
      const current = target.getBoundingClientRect();
      showWaterSplash(current.left + current.width / 2,
        current.top + Math.min(18, current.height * .18), 7);
    }, duration * .23);
  }
  changeHeights(duration);

  return new Promise(function (resolve) {
    setTimeout(function () {
      stream?.remove();
      drop?.remove();
      source.classList.remove(tilt);
      target.classList.remove("receiving-water");
      resolve();
    }, duration);
  });
}
