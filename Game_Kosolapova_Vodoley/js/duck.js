const duckQuack = new Audio("audio/quack.wav");

function getDuckBottom(amount, capacity) {
  if (amount === 0) return "3px";
  const percent = amount / capacity * 80;
  return "calc(" + percent + "% - 8px)";
}

function updateDuckPosition(jar, amount, capacity, duration) {
  const duck = jar.querySelector(".duck");
  if (!duck) return;
  duck.style.transitionDuration = duration + "ms";
  duck.style.bottom = getDuckBottom(amount, capacity);
  duck.classList.toggle("floating", amount > 0);
  duck.alt = amount > 0 ? "Уточка на плаву" : "Уточка на дне";
}


function celebrateDuck(jar) {
  const duck = jar && jar.querySelector(".duck");
  const glass = jar && jar.querySelector(".glass");
  if (!duck || !glass) return;
  if (!document.hidden) {
    duckQuack.currentTime = 0;
    duckQuack.play().catch(() => {});
  }

  const bubble = document.createElement("span");
  bubble.className = "duck-cheer";
  bubble.textContent = "Кря!";
  bubble.setAttribute("aria-hidden", "true");
  glass.append(bubble);

  const reduceMotion = window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!reduceMotion && typeof duck.animate === "function") {
    duck.animate([
      { transform: "translate(-50%, 0) rotate(0)" },
      { transform: "translate(-50%, -10px) rotate(-8deg)" },
      { transform: "translate(-50%, 0) rotate(6deg)" },
      { transform: "translate(-50%, -5px) rotate(-3deg)" },
      { transform: "translate(-50%, 0) rotate(0)" }
    ], { duration: 780, easing: "ease-out" });
  }
  setTimeout(function () { bubble.remove(); }, 1800);
}
