const HINT_COSTS = { source: 10, move: 25 };

function getHintPrice(task, type) {
  const paid = HINT_COSTS[task.hint?.type] ?? 0;
  return HINT_COSTS[type] - paid;
}

function requestHint(type) {
  const task = getCurrentTask();
  const price = getHintPrice(task, type);
  if (!Number.isInteger(price) || price <= 0 || task.hint?.unavailable ||
      !canUseJars(task) || !updateGameTimer()) return;

  const step = task.hint?.step || findHintMove(task, getCurrentSettings());
  if (!updateGameTimer()) return;

  if (step) {
    task.hint = { type, step, price };
    task.penalties += price;
    game.penalties += price;
    game.selectedJar = -1;
    renderJarSelection();
    renderGameStats(task);
  } else {
    task.hint = { unavailable: true };
  }
  renderHintControls(task);
}
