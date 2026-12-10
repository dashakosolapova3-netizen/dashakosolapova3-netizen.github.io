// Перетаскивание работает через Pointer Events: мышью, пером и пальцем.
function setupJarControls(button, sourceIndex) {
  const field = document.getElementById("jars");
  let drag = null;
  let dragged = false;

  function destinationAt(x, y) {
    const jar = document.elementFromPoint(x, y)?.closest(".jar");
    if (!jar || jar === button || !field.contains(jar)) return null;
    return jar;
  }

  function setDestination(jar) {
    if (drag.destination === jar) return;
    if (drag.destination) drag.destination.classList.remove("drag-target");
    drag.destination = jar;
    if (jar) jar.classList.add("drag-target");
  }

  button.addEventListener("click", event => {
    // После перетаскивания браузер может отправить click на исходный сосуд.
    if (dragged && event.detail > 0) return;
    chooseJar(sourceIndex);
  });
  button.addEventListener("pointerdown", event => {
    if (drag || !event.isPrimary || (event.pointerType === "mouse" && event.button !== 0)) return;
    dragged = false;
    const task = getCurrentTask();
    if (!canUseJars(task) || task.water[sourceIndex] === 0) return;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, task, ghost: null, destination: null };
    button.setPointerCapture(event.pointerId);
  });

  button.addEventListener("pointermove", event => {
    if (!drag || drag.id !== event.pointerId) return;
    if (!drag.ghost) {
      if (Math.hypot(event.clientX - drag.x, event.clientY - drag.y) < 8) return;
      clearJarSelection();
      const glass = button.querySelector(".glass");
      const bounds = glass.getBoundingClientRect();
      drag.ghost = glass.cloneNode(true);
      drag.ghost.classList.add("drag-ghost");
      drag.ghost.style.width = bounds.width + "px";
      drag.ghost.style.height = bounds.height + "px";
      drag.ghost.setAttribute("aria-hidden", "true");
      document.body.append(drag.ghost);
      button.classList.add("drag-source");
    }
    event.preventDefault();
    drag.ghost.style.left = event.clientX + "px";
    drag.ghost.style.top = event.clientY + "px";
    setDestination(destinationAt(event.clientX, event.clientY));
  });

  function finishDrag(event, cancelled) {
    if (!drag || drag.id !== event.pointerId) return;
    const current = drag;
    drag = null;
    if (!current.ghost) return;

    dragged = true;
    current.ghost.remove();
    current.destination?.classList.remove("drag-target");
    button.classList.remove("drag-source");
    if (cancelled || current.task !== getCurrentTask()) return;

    const destination = destinationAt(event.clientX, event.clientY);
    const destinationIndex = Array.from(field.children).indexOf(destination);
    if (destinationIndex >= 0) {
      pourWater(sourceIndex, destinationIndex);
    }
  }

  button.addEventListener("pointerup", event => finishDrag(event, false));
  button.addEventListener("pointercancel", event => finishDrag(event, true));
  button.addEventListener("lostpointercapture", event => finishDrag(event, true));
}
