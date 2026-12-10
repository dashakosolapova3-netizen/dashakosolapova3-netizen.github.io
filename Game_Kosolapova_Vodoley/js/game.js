const LEVELS = [task1, task2, task3];
const TASKS_PER_LEVEL = 3;
const TOTAL_TASKS = LEVELS.length * TASKS_PER_LEVEL;
const RUN_SECONDS = 15 * 60;
const SPILL_PENALTY = 5;
const HINT_COSTS = { source: 10, move: 25 };
const JAR_LETTERS = ["А", "Б", "В"];

const game = {
  currentLevel: 0,
  currentTask: 0,
  unlockedLevel: 0,
  selectedJar: -1,
  points: 0,
  penalties: 0,
  teacherMode: false,
  finished: false,
  animating: false,
  startedAt: null,
  deadline: null,
  timerId: null,
  levels: LEVELS.map(() => [])
};

function getCurrentTask() {
  return game.levels[game.currentLevel][game.currentTask];
}

function getCurrentSettings() {
  return LEVELS[game.currentLevel];
}

function calculateScore() {
  return Math.max(0, game.points - game.penalties);
}

// Штрафы задачи сохраняются даже после отмены и перезапуска.
function addPenalty(task, amount) {
  task.penalties += amount;
  game.penalties += amount;
}

function countSolvedTasks() {
  return game.levels.flat().filter(task => task.solved).length;
}

// Генерация: для каждой сложности выбираем случайный шаблон, масштаб и порядок сосудов.
function shuffleJarOrder(count) {
  const order = Array.from({ length: count }, (_, index) => index);
  for (let i = count - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}

function createLevelTask(levelIndex, question) {
  const settings = LEVELS[levelIndex];
  const multiplier = Math.floor(Math.random() * 2) + 1;
  const jarOrder = shuffleJarOrder(question.capacities.length);
  const capacities = jarOrder.map(index => question.capacities[index] * multiplier);
  const task = {
    capacities,
    water: jarOrder.map((index, jar) => index === 0 ? capacities[jar] : 0),
    targetJar: jarOrder.indexOf(question.targetJar),
    targetAmount: question.targetAmount * multiplier,
    moves: 0,
    remainingSeconds: settings.seconds,
    deadline: null,
    timedOut: false,
    spilled: 0,
    penalties: 0,
    solved: false,
    history: [],
    hint: null,
    message: "Выберите сосуд с водой, затем сосуд-получатель."
  };
  if (levelIndex === 0) setupFlowerTask(task, question, jarOrder, multiplier);
  else if (levelIndex === 1) setupStationaryDuckTask(task, question, jarOrder);
  task.initialPosition = capturePosition(task);
  return task;
}

function prepareLevel(levelIndex) {
  const tasks = game.levels[levelIndex];
  if (tasks.length > 0) return;

  const questions = LEVELS[levelIndex].questions;
  for (let tier = 1; tier <= TASKS_PER_LEVEL; tier++) {
    const matches = questions.filter(question => question.tier === tier);
    const question = matches[Math.floor(Math.random() * matches.length)];
    tasks.push(createLevelTask(levelIndex, question));
  }
}

// Одна запись хранит всё, что нужно вернуть при отмене переливания.
function capturePosition(task) {
  return {
    water: task.water.slice(),
    flowerBloomed: task.flowerBloomed,
    spilled: task.spilled
  };
}

function restorePosition(task, position) {
  task.water = position.water.slice();
  task.flowerBloomed = position.flowerBloomed;
  task.spilled = position.spilled;
}

function isLevelComplete(levelIndex) {
  const tasks = game.levels[levelIndex];
  return tasks.length === TASKS_PER_LEVEL && tasks.every(task => task.solved);
}

function canUseJars(task) {
  return !game.finished && !game.animating && !task.solved && !task.timedOut &&
    task.moves < getCurrentSettings().moveLimit;
}

function isJarIndex(task, index) {
  return Number.isInteger(index) && index >= 0 && index < task.capacities.length;
}

function openTask(levelIndex, taskIndex) {
  if (game.finished || game.animating || levelIndex > game.unlockedLevel) return;
  const task = game.levels[levelIndex]?.[taskIndex];
  if (!task) return;

  const now = Date.now();
  updateGameTimer(now);
  if (game.finished) return;
  if (task !== getCurrentTask()) pauseTaskTimer(getCurrentTask(), now);
  game.currentLevel = levelIndex;
  game.currentTask = taskIndex;
  game.selectedJar = -1;
  startTaskTimer(task, now);
  renderGame();
  updateGameTimer(now);
}

function chooseJar(index) {
  const task = getCurrentTask();
  if (!canUseJars(task) || !isJarIndex(task, index) || !updateGameTimer()) return;

  if (game.selectedJar === index) {
    clearJarSelection();
  } else if (game.selectedJar === -1) {
    if (task.water[index] === 0) {
      task.message = "В этом сосуде нет воды.";
      renderTaskMessage(task);
      animateJarFeedback(index);
      return;
    }
    game.selectedJar = index;
    renderJarSelection();
  } else {
    pourWater(game.selectedJar, index);
  }
}

function clearJarSelection() {
  if (game.animating || game.finished || game.selectedJar === -1) return;
  game.selectedJar = -1;
  renderJarSelection();
}

function getHintPrice(task, type) {
  return HINT_COSTS[type] - (HINT_COSTS[task.hint?.type] ?? 0);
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
    addPenalty(task, price);
    game.selectedJar = -1;
    renderJarSelection();
    renderGameStats(task);
  } else {
    task.hint = { unavailable: true };
  }
  renderHintControls(task);
}

async function pourWater(from, to) {
  const task = getCurrentTask();
  if (!canUseJars(task) || !isJarIndex(task, from) || !isJarIndex(task, to) ||
      from === to || task.water[from] === 0 || !updateGameTimer()) return;

  const move = planPour(task, task, from, to, getCurrentSettings());
  game.selectedJar = -1;

  if (!move) {
    addPenalty(task, 3);
    task.message = "Сосуд уже полон. Штраф 3 балла.";
    renderJarSelection();
    renderGameStats(task);
    renderTaskMessage(task);
    animateJarFeedback(to);
    return;
  }

  const { sourceWater, targetWater, received, lost, watered } = move;
  game.animating = true;
  renderJarSelection();
  renderControlButtons(task);
  try {
    await animatePour(from, to, sourceWater, targetWater, lost);
    const now = Date.now();
    if (!updateGameTimer(now)) return;

    // Вода, штраф и проверка победы применяются вместе после проверки времени.
    task.history.push(capturePosition(task));
    task.duckCelebrationPending = task.water[task.duckJar] > 0 && move.water[task.duckJar] === 0;
    task.water = move.water;
    task.flowerBloomed = move.flowerBloomed;
    task.hint = null;
    task.spilled += lost;
    addPenalty(task, lost * SPILL_PENALTY);
    task.moves++;

    applyMoveResult(task, received, lost, watered, now);
    if (watered) await animateFlowerWatering(task);
  } finally {
    game.animating = false;
    if (!game.finished) renderGame();
  }

  if (game.finished || !task.solved) return;
  const allSolved = countSolvedTasks() === TOTAL_TASKS;
  const intensity = allSolved ? "game" : isLevelComplete(game.currentLevel) ? "level" : "task";
  if (allSolved && !game.teacherMode) {
    const delay = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 650;
    finishGame("Все уровни пройдены", { delay });
  }
  showWaterSuccess(document.getElementById("jars"), intensity);
}

function applyMoveResult(task, received, lost, watered, now) {
  const settings = getCurrentSettings();

  if (isPuzzleSolved(task, task)) {
    completeCurrentTask(task, settings, now);
  } else if (lost && task.water.reduce((total, volume) => total + volume, 0) < task.targetAmount) {
    task.message = "Воды осталось меньше цели. Отмените ход или начните заново.";
  } else if (task.moves >= settings.moveLimit) {
    task.message = "Ходы закончились. Отмените ход или начните заново.";
  } else if (task.water[task.targetJar] === task.targetAmount) {
    task.message = settings.incompleteMessage;
  } else if (watered) {
    task.message = "Цветок полит! Теперь соберите нужный объём.";
  } else if (lost) {
    task.message = `Перелито ${received} л. Пролился 1 л. Штраф ${SPILL_PENALTY} баллов.`;
  } else {
    task.message = `Перелито ${received} л.`;
  }
}

function completeCurrentTask(task, settings, now) {
  pauseTaskTimer(task, now);
  task.solved = true;
  game.points += settings.reward;
  const taskResult = settings.reward - task.penalties;
  const signedResult = taskResult < 0 ? `−${Math.abs(taskResult)}` : `+${taskResult}`;
  task.message = `Задача решена! ${signedResult} баллов.`;

  if (game.currentLevel === game.unlockedLevel &&
      game.unlockedLevel < LEVELS.length - 1 && isLevelComplete(game.currentLevel)) {
    game.unlockedLevel++;
    prepareLevel(game.unlockedLevel);
  }
}

function undoMove() {
  const task = getCurrentTask();
  if (game.finished || game.animating || task.solved || task.history.length === 0 || !updateGameTimer()) return;
  restorePosition(task, task.history.pop());
  task.moves--;
  task.hint = null;
  addPenalty(task, 5);
  game.selectedJar = -1;
  task.message = "Ход отменён. Штраф 5 баллов.";
  renderGame();
}

function restartTask() {
  const task = getCurrentTask();
  if (game.finished || game.animating || task.solved) return;
  const now = Date.now();
  updateGameTimer(now);
  if (game.finished || (task.moves === 0 && !task.timedOut)) return;
  const timeExpired = task.timedOut;
  restorePosition(task, task.initialPosition);
  task.history = [];
  task.moves = 0;
  task.hint = null;
  if (timeExpired) {
    task.timedOut = false;
    task.remainingSeconds = getCurrentSettings().seconds;
    startTaskTimer(task, now);
  }
  addPenalty(task, 15);
  game.selectedJar = -1;
  task.message = "Задача начата заново. Штраф 15 баллов.";
  renderGame();
  updateGameTimer(now);
}

function goToNextTask() {
  if (game.finished || game.animating || !getCurrentTask().solved || !updateGameTimer()) return;
  const nextIndex = game.levels[game.currentLevel].findIndex(task => !task.solved);
  if (nextIndex !== -1) {
    openTask(game.currentLevel, nextIndex);
  } else if (game.currentLevel < LEVELS.length - 1) {
    openTask(game.currentLevel + 1, 0);
  } else {
    finishGame(countSolvedTasks() === TOTAL_TASKS ? "Все уровни пройдены" : "Проверка завершена");
  }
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
  if (seconds === 0 && !task.solved) {
    if (!task.timedOut) {
      task.timedOut = true;
      task.remainingSeconds = 0;
      task.deadline = null;
      game.selectedJar = -1;
      task.hint = null;
      task.message = "Время задачи истекло. Начните заново или выберите другое задание.";
      renderGame();
    }
    return false;
  }
  return true;
}

function formatTime(seconds) {
  return Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
}

function confirmGameEnd(returnHome = false) {
  if (!updateRunTimer(Date.now())) return;
  const prompt = game.teacherMode
    ? "Завершить проверку и вернуться на главную?"
    : "Завершить текущий уровень и всю игру? Решённые задачи и набранные очки сохранятся.";
  if (window.confirm(prompt) && updateRunTimer(Date.now())) {
    finishGame(`Уровень ${game.currentLevel + 1} завершён досрочно`, { returnHome });
  }
}

function finishGame(reason, { delay = 0, returnHome = false } = {}) {
  if (game.finished) return;
  game.finished = true;
  clearInterval(game.timerId);
  if (game.teacherMode) {
    location.replace("index.html");
    return;
  }
  const now = Date.now();
  const result = {
    name: document.getElementById("player").textContent,
    score: calculateScore(),
    solved: countSolvedTasks(),
    totalTasks: TOTAL_TASKS,
    level: game.currentLevel + 1,
    elapsedSeconds: Math.min(RUN_SECONDS, Math.max(0, Math.floor((now - game.startedAt) / 1000))),
    completedAt: new Date(now).toISOString(),
    reason
  };
  const saved = saveGameResult(result);
  const navigate = () => {
    if (saved && returnHome) location.replace("index.html");
    else openResultPage(result, saved);
  };
  if (delay > 0) {
    renderControlButtons(getCurrentTask());
    setTimeout(navigate, delay);
  } else {
    navigate();
  }
}

function handleGameKeys(event) {
  if (event.ctrlKey || event.altKey || event.metaKey || event.repeat) return;
  if (event.key === "1" || event.key === "2" || event.key === "3") {
    event.preventDefault();
    chooseJar(Number(event.key) - 1);
  }
  if (event.key === "Escape") clearJarSelection();
}

function initializeGame() {
  const playerName = loadPlayerName();
  if (!playerName) {
    location.replace("index.html");
    return;
  }
  game.teacherMode = new URLSearchParams(location.search).get("teacher") === "1";
  game.startedAt = Date.now();
  game.deadline = game.startedAt + RUN_SECONDS * 1000;
  document.getElementById("player").textContent = playerName;
  document.getElementById("teacher-notice").hidden = !game.teacherMode;
  document.getElementById("run-time-indicator").hidden = game.teacherMode;
  const finish = document.getElementById("finish");
  finish.textContent = game.teacherMode ? "Завершить проверку" : "Завершить уровень";
  finish.addEventListener("click", () => confirmGameEnd());
  document.getElementById("game-home").addEventListener("click", event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    confirmGameEnd(true);
  });
  document.getElementById("undo").addEventListener("click", undoMove);
  document.getElementById("restart").addEventListener("click", restartTask);
  document.getElementById("next").addEventListener("click", goToNextTask);
  document.getElementById("hint-source").addEventListener("click", () => requestHint("source"));
  document.getElementById("hint-move").addEventListener("click", () => requestHint("move"));
  prepareLevel(0);
  if (game.teacherMode) {
    game.unlockedLevel = LEVELS.length - 1;
    for (let i = 1; i < LEVELS.length; i++) prepareLevel(i);
  }
  openTask(0, 0);
  game.timerId = setInterval(updateGameTimer, 250);
  document.addEventListener("visibilitychange", () => updateGameTimer());
  document.addEventListener("keydown", handleGameKeys);
}

initializeGame();
