const RUN_SECONDS = 15 * 60;
const TIMER_REFRESH_MS = 250;

function startRunClock() {
  game.startedAt = Date.now();
  game.deadline = game.startedAt + RUN_SECONDS * 1000;
  game.timerId = setInterval(updateGameTimer, TIMER_REFRESH_MS);
  document.addEventListener("visibilitychange", syncGameClock);
}

function stopRunClock() {
  clearInterval(game.timerId);
  document.removeEventListener("visibilitychange", syncGameClock);
}

function syncGameClock() {
  updateGameTimer();
}

// Из таймеров задач идёт только открытый, общий отсчёт не приостанавливается.
function startTaskTimer(task, now) {
  if (task.deadline === null && !task.solved && !task.timedOut) {
    task.deadline = now + task.remainingSeconds * 1000;
  }
}

function pauseTaskTimer(task, now) {
  if (task.deadline !== null) {
    task.remainingSeconds = Math.max(0, (task.deadline - now) / 1000);
    task.deadline = null;
  }
}

function secondsUntil(deadline, now) {
  return Math.max(0, Math.ceil((deadline - now) / 1000));
}

function updateRunTimer(now) {
  if (game.finished) return false;
  if (game.teacherMode) return true;

  const seconds = secondsUntil(game.deadline, now);
  renderRunTimer(seconds);
  if (seconds > 0) return true;

  finishGame("Время игры истекло");
  return false;
}

function updateGameTimer(now = Date.now()) {
  if (!updateRunTimer(now)) return false;

  const task = getCurrentTask();
  const seconds = task.deadline === null ? Math.ceil(task.remainingSeconds) : secondsUntil(task.deadline, now);
  renderTimer(seconds, getCurrentSettings().seconds, task.solved);
  if (seconds > 0 || task.solved) return true;

  if (!task.timedOut) {
    task.timedOut = true;
    task.remainingSeconds = 0;
    task.deadline = null;
    task.hint = null;
    game.selectedJar = -1;
    task.message = "Время задачи истекло. Начните заново или выберите другое задание.";
    renderGame();
  }
  return false;
}

function formatTime(seconds) {
  return Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
}
