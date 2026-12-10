const DRAG_START_DISTANCE = 8;
let resetActiveDrag = null;

function cancelJarDrag() {
  resetActiveDrag?.();
}

// Перетаскивание работает через Pointer Events: мышью, пером и пальцем.
function setupJarControls(button, sourceIndex) {
  const field = document.getElementById("jars");
  let drag = null;
  let suppressPointerClick = false;

  function destinationAt(event) {
    const jar = document.elementFromPoint(event.clientX, event.clientY)?.closest(".jar");
    if (!jar || jar === button || !field.contains(jar)) return null;
    return jar;
  }

  function setDestination(jar) {
    if (drag.destination === jar) return;
    drag.destination?.classList.remove("drag-target");
    drag.destination = jar;
    jar?.classList.add("drag-target");
  }

  function startDrag(event) {
    const isSecondaryClick = event.pointerType === "mouse" && event.button !== 0;
    if (resetActiveDrag || !event.isPrimary || isSecondaryClick) return;
    suppressPointerClick = false;
    const task = getCurrentTask();
    if (!canUseJars(task) || task.water[sourceIndex] === 0) return;

    drag = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      task,
      preview: null,
      destination: null
    };
    button.setPointerCapture(event.pointerId);
    resetActiveDrag = clearDrag;
  }

  function moveDrag(event) {
    if (drag?.pointerId !== event.pointerId) return;
    if (!drag.preview) {
      const dx = event.clientX - drag.startX;
      const dy = event.clientY - drag.startY;
      if (Math.hypot(dx, dy) < DRAG_START_DISTANCE) return;

      clearJarSelection();
      const glass = button.querySelector(".glass");
      const bounds = glass.getBoundingClientRect();
      drag.preview = glass.cloneNode(true);
      drag.preview.classList.add("drag-ghost");
      drag.preview.style.width = `${bounds.width}px`;
      drag.preview.style.height = `${bounds.height}px`;
      drag.preview.setAttribute("aria-hidden", "true");
      document.body.append(drag.preview);
      button.classList.add("drag-source");
    }
    event.preventDefault();
    drag.preview.style.left = `${event.clientX}px`;
    drag.preview.style.top = `${event.clientY}px`;
    setDestination(destinationAt(event));
  }

  function clearDrag() {
    const { pointerId, preview, destination } = drag;
    drag = null;
    resetActiveDrag = null;
    preview?.remove();
    destination?.classList.remove("drag-target");
    button.classList.remove("drag-source");
    if (button.hasPointerCapture(pointerId)) button.releasePointerCapture(pointerId);
  }

  function finishDrag(event, cancelled) {
    if (drag?.pointerId !== event.pointerId) return;
    const current = drag;
    clearDrag();
    if (!current.preview) return;

    suppressPointerClick = true;
    if (cancelled || current.task !== getCurrentTask()) return;

    const destination = destinationAt(event);
    const destinationIndex = Array.from(field.children).indexOf(destination);
    if (destinationIndex >= 0) {
      pourWater(sourceIndex, destinationIndex);
    }
  }

  button.addEventListener("click", event => {
    // После перетаскивания браузер может отправить click на исходный сосуд.
    if (suppressPointerClick && event.detail > 0) return;
    chooseJar(sourceIndex);
  });
  button.addEventListener("pointerdown", startDrag);
  button.addEventListener("pointermove", moveDrag);
  button.addEventListener("pointerup", event => finishDrag(event, false));
  button.addEventListener("pointercancel", event => finishDrag(event, true));
  button.addEventListener("lostpointercapture", event => finishDrag(event, true));
}
