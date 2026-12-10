function renderGame() {
  const task = getCurrentTask();
  const focusKey = document.activeElement?.dataset.gameFocus;
  renderGameStats(task);
  renderTaskDescription(task);
  renderRules(task);
  renderPlant(task);
  renderTaskMenu();
  renderJars(task);
  renderTaskMessage(task);
  renderControlButtons(task);

  if (focusKey) {
    const control = document.querySelector(`[data-game-focus="${focusKey}"]`);
    let focusTarget = control;
    if (control?.disabled) {
      const fallbackId = task.solved ? "next" : task.timedOut ? "restart" : "undo";
      focusTarget = document.getElementById(fallbackId);
    }
    if (focusTarget && !focusTarget.disabled && !focusTarget.hidden) {
      focusTarget.focus({ preventScroll: true });
    }
  }
}

function renderGameStats(task) {
  document.getElementById("level").textContent = game.currentLevel + 1;
  document.getElementById("task").textContent = game.currentTask + 1;
  document.getElementById("points").textContent = calculateScore();
  document.getElementById("moves").textContent = `${task.moves} из ${getCurrentSettings().moveLimit}`;
  document.getElementById("goal").textContent =
    `Получите ${task.targetAmount} л в сосуде ${JAR_LETTERS[task.targetJar]}`;
}

function renderTaskDescription(task) {
  const description = document.getElementById("task-description");
  if (task.flowerJar !== undefined) {
    description.textContent = task.flowerBloomed
      ? "Цветок полит."
      : `Для полива нужно ${task.flowerAmount} л в сосуде ${JAR_LETTERS[task.flowerJar]}.`;
  } else if (task.duckJar !== undefined) {
    description.textContent = `Опустошите сосуд ${JAR_LETTERS[task.duckJar]} с уточкой.`;
  } else {
    description.textContent = "При каждом переливании теряется 1 л.";
  }
}

function renderPlant(task) {
  const hasFlower = task.flowerJar !== undefined;
  const plant = document.getElementById("plant-sprite");
  document.getElementById("plant-card").hidden = !hasFlower;
  document.getElementById("play-area").classList.toggle("with-plant", hasFlower);
  plant.classList.toggle("watered", task.flowerBloomed === true);
  plant.setAttribute("aria-label", task.flowerBloomed ? "Весёлое растение" : "Грустное растение");
  document.getElementById("plant-caption").textContent = task.flowerBloomed ? "Теперь счастлив!" : "Нужна вода";
}

function renderTaskMenu() {
  const menu = document.getElementById("task-menu");
  menu.replaceChildren();
  for (let levelIndex = 0; levelIndex < LEVELS.length; levelIndex++) {
    const group = document.createElement("div");
    group.className = "task-group";
    const label = document.createElement("span");
    label.textContent = `Уровень ${levelIndex + 1}`;
    group.append(label);
    for (let taskIndex = 0; taskIndex < TASKS_PER_LEVEL; taskIndex++) {
      group.append(createTaskMenuButton(levelIndex, taskIndex));
    }
    menu.append(group);
  }
}

function createTaskMenuButton(levelIndex, taskIndex) {
  const button = document.createElement("button");
  const task = game.levels[levelIndex][taskIndex];
  const isSolved = Boolean(task?.solved);
  const isCurrent = levelIndex === game.currentLevel && taskIndex === game.currentTask;

  button.type = "button";
  button.className = "gray";
  button.textContent = `Задача ${taskIndex + 1}${isSolved ? " ✓" : ""}`;
  button.dataset.gameFocus = `task-${levelIndex}-${taskIndex}`;
  button.classList.toggle("current-task", isCurrent);
  button.classList.toggle("done-task", isSolved);
  button.disabled = levelIndex > game.unlockedLevel;
  button.setAttribute("aria-label", `Уровень ${levelIndex + 1}, задача ${taskIndex + 1}${isSolved ? ", решена" : ""}`);
  button.setAttribute("aria-pressed", String(isCurrent));
  button.title = button.disabled ? "Сначала решите все задачи предыдущего уровня" : "Открыть задание";
  button.addEventListener("click", () => openTask(levelIndex, taskIndex));
  return button;
}

function createVolumeMark(amount, capacity) {
  const height = amount / capacity * 100;
  const mark = document.createElement("span");
  const label = document.createElement("span");
  mark.className = "volume-line";
  // Верхние подписи располагаем под линией, чтобы их не обрезал край стакана.
  mark.classList.toggle("label-below", height > 50);
  mark.style.bottom = `${height}%`;
  label.textContent = `${amount} л`;
  mark.append(label);
  return mark;
}

function createDuckImage(amount, capacity) {
  const duck = document.createElement("img");
  const floating = amount > 0;
  duck.src = "images/duck.png";
  duck.className = "duck";
  duck.classList.toggle("floating", floating);
  duck.style.bottom = getDuckBottom(amount, capacity);
  duck.alt = floating ? "Уточка на плаву" : "Уточка на дне";
  duck.draggable = false;
  return duck;
}

function getJarTitle(task, index) {
  let title = `Вместимость ${task.capacities[index]} л, клавиша ${index + 1}`;
  if (index === task.flowerJar) {
    title += task.flowerBloomed ? ". Цветок ожил" : `. Наберите ${task.flowerAmount} л для цветка справа`;
  }
  if (index === task.duckJar) {
    title += task.water[index] > 0 ? ". Уточка на плаву" : ". Уточка на дне";
  }
  return title;
}

function createJarButton(task, index, biggestCapacity, template) {
  const button = template.content.firstElementChild.cloneNode(true);
  const amount = task.water[index];
  const capacity = task.capacities[index];
  const isTarget = index === task.targetJar;
  const hasFlowerMark = index === task.flowerJar;
  const hasDuck = index === task.duckJar;
  const name = `Сосуд ${JAR_LETTERS[index]}`;
  const volume = `${amount} л из ${capacity} л`;

  button.dataset.gameFocus = `jar-${index}`;
  button.classList.toggle("target", isTarget);
  button.classList.toggle("flower-jar", hasFlowerMark);
  button.classList.toggle("duck-jar", hasDuck);
  button.disabled = !canUseJars(task);
  button.title = getJarTitle(task, index);
  button.setAttribute("aria-label", `${name}: ${amount} из ${capacity} л`);
  button.querySelector(".jar-name").textContent = isTarget ? `${name} (цель)` : name;
  button.querySelector(".jar-volume").textContent = volume;

  const glass = button.querySelector(".glass");
  const content = glass.querySelector(".glass-content");
  const water = content.querySelector(".water");
  glass.style.setProperty("--jar-scale", capacity / biggestCapacity);
  water.style.height = `${amount / capacity * 100}%`;
  water.classList.toggle("empty", amount === 0);

  if (isTarget) content.append(createVolumeMark(task.targetAmount, capacity));
  if (hasFlowerMark) content.append(createVolumeMark(task.flowerAmount, capacity));
  if (hasDuck) {
    content.append(createVolumeMark(0, capacity));
    glass.append(createDuckImage(amount, capacity));
  }

  setupJarControls(button, index);
  return button;
}

function renderJars(task) {
  const field = document.getElementById("jars");
  const template = document.getElementById("jar-template");
  const biggestCapacity = Math.max(...task.capacities);
  const jars = task.capacities.map((_, index) => createJarButton(task, index, biggestCapacity, template));
  cancelJarDrag();
  field.replaceChildren(...jars);
  if (task.duckCelebrationPending) {
    task.duckCelebrationPending = false;
    celebrateDuck(jars[task.duckJar]);
  }
  renderJarSelection();
}

function renderJarSelection() {
  const hint = getCurrentTask().hint;
  document.querySelectorAll("#jars .jar").forEach((button, index) => {
    const selected = index === game.selectedJar;
    button.classList.toggle("hint-source", hint?.step?.from === index);
    button.classList.toggle("hint-target", hint?.type === "move" && hint.step.to === index);
    button.classList.toggle("selected", selected);
    button.setAttribute("aria-pressed", String(selected));
  });
}

function renderTaskMessage(task) {
  const message = document.getElementById("message");
  message.textContent = task.message;
  message.classList.toggle("message-success", task.solved);
}

function getNextButtonText() {
  if (!isLevelComplete(game.currentLevel)) return "Следующая нерешённая задача";
  if (game.currentLevel < LEVELS.length - 1) return "Следующий уровень";
  return game.teacherMode ? "Завершить проверку" : "Результат";
}

function renderControlButtons(task) {
  const locked = game.finished || game.animating;
  document.getElementById("finish").disabled = game.finished;
  const undo = document.getElementById("undo");
  undo.disabled = locked || task.solved || task.timedOut || task.history.length === 0;
  const restart = document.getElementById("restart");
  restart.disabled = locked || task.solved || (task.moves === 0 && !task.timedOut);
  const next = document.getElementById("next");
  next.hidden = !task.solved;
  next.disabled = locked;
  next.textContent = getNextButtonText();
  renderHintControls(task);
}

function renderHintControls(task) {
  const hint = task.hint;
  const locked = !canUseJars(task) || Boolean(hint?.unavailable);
  const balance = calculateScore();
  const movePrice = getHintPrice(task, "move");
  for (const type of Object.keys(HINT_COSTS)) {
    const button = document.getElementById("hint-" + type);
    const price = getHintPrice(task, type);
    button.disabled = locked || price <= 0 || price > balance;
    button.querySelector("small").textContent = price > 0 ? `−${price}` : "показано";
  }

  let text = "";
  if (hint?.unavailable) {
    text = "В оставшиеся ходы решения нет. Отмените ход или начните заново. Баллы за подсказку не сняты.";
  } else if (hint?.step) {
    const from = JAR_LETTERS[hint.step.from];
    const to = JAR_LETTERS[hint.step.to];
    text = hint.type === "source"
      ? `Начните с сосуда ${from}. Штраф −${hint.price} баллов.`
      : `Перелейте из сосуда ${from} в сосуд ${to}. Штраф за подсказки к этому ходу −${HINT_COSTS.move} баллов.`;
    if (!locked && hint.type === "source" && balance < movePrice) {
      text += ` Для уточнения нужно ${movePrice} б. Доступно ${balance} б.`;
    }
  } else if (!locked && balance < getHintPrice(task, "source")) {
    text = "Решите задачу, чтобы заработать баллы на подсказки.";
  } else if (!locked && balance < movePrice) {
    text = `Для точной подсказки нужно ${movePrice} б. Доступно ${balance} б.`;
  }
  const feedback = document.getElementById("hint-feedback");
  if (feedback.textContent !== text) feedback.textContent = text;
}

function renderRunTimer(seconds) {
  const time = document.getElementById("run-time");
  const text = formatTime(seconds);
  if (time.textContent !== text) time.textContent = text;
  document.getElementById("run-time-indicator").classList.toggle("timer-warning", seconds <= 60);
}

function renderTimer(seconds, totalSeconds, solved) {
  const indicator = document.getElementById("timer-indicator");
  const progress = document.getElementById("timer-progress");
  const fill = document.getElementById("timer-progress-fill");
  const text = formatTime(seconds);
  const limit = formatTime(totalSeconds);
  const percent = Math.max(0, Math.min(100, seconds / totalSeconds * 100));
  const isLow = !solved && seconds <= 30;

  const time = document.getElementById("time");
  const timeLimit = document.getElementById("time-limit");
  if (time.textContent !== text) time.textContent = text;
  if (timeLimit.textContent !== limit) timeLimit.textContent = limit;
  indicator.classList.toggle("timer-warning", isLow);
  progress.classList.toggle("timer-warning", isLow);
  progress.setAttribute("aria-valuenow", String(Math.round(percent)));
  progress.setAttribute("aria-valuetext", "Осталось " + text);
  fill.style.width = percent + "%";
}

// Правая памятка всегда показывает условия открытого задания.
function renderRules(task) {
  const title = document.getElementById("rules-title");
  const list = document.getElementById("rules-steps");
  const settings = getCurrentSettings();
  const pourInstruction = "Перетащите сосуд с водой на другой или нажмите на них по очереди.";
  const targetJar = JAR_LETTERS[task.targetJar];
  let steps;

  if (task.flowerJar !== undefined) {
    title.textContent = "Полейте цветок";
    steps = [
      pourInstruction,
      `Наберите ровно ${task.flowerAmount} л в сосуде ${JAR_LETTERS[task.flowerJar]}.`,
      "Вода автоматически уйдёт в горшок. Стакан станет пустым, цветок оживёт.",
      `После полива получите ${task.targetAmount} л в сосуде ${targetJar}.`
    ];
  } else if (task.duckJar !== undefined) {
    title.textContent = "Помогите уточке";
    steps = [
      pourInstruction,
      `Слейте всю воду из стакана ${JAR_LETTERS[task.duckJar]}. Уточка должна оказаться на дне.`,
      `Одновременно получите ${task.targetAmount} л в сосуде ${targetJar}.`
    ];
  } else {
    title.textContent = "Берегите воду";
    steps = [
      "При каждом переливании теряется 1 л. Из 4 л попадёт 3 л.",
      "Вода льётся, пока второй стакан не наполнится или первый не опустеет. Последний литр прольётся целиком.",
      `Получите ${task.targetAmount} л в сосуде ${targetJar}.`
    ];
  }
  const items = steps.map(text => {
    const item = document.createElement("li");
    item.textContent = text;
    return item;
  });
  list.replaceChildren(...items);
  document.getElementById("rules-reward").textContent = `${settings.reward} баллов за задачу`;
  document.getElementById("spill-summary").hidden = !settings.spillPerMove;
  document.getElementById("spill-total").textContent = `${task.spilled} л`;
}
