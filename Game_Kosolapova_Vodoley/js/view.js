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
    const fallbackId = task.solved ? "next" : task.timedOut ? "restart" : "undo";
    const focusTarget = control?.disabled ? document.getElementById(fallbackId) : control;
    if (focusTarget && !focusTarget.disabled && !focusTarget.hidden) {
      focusTarget.focus({ preventScroll: true });
    }
  }
}

function renderGameStats(task) {
  document.getElementById("level").textContent = game.currentLevel + 1;
  document.getElementById("task").textContent = game.currentTask + 1;
  document.getElementById("points").textContent = calculateScore();
  document.getElementById("moves").textContent = task.moves + " из " + getCurrentSettings().moveLimit;
  document.getElementById("goal").textContent = "Получите " + task.targetAmount +
    " л в сосуде " + JAR_LETTERS[task.targetJar];
}

function renderTaskDescription(task) {
  const description = document.getElementById("task-description");
  if (game.currentLevel === 0) {
    description.textContent = task.flowerBloomed
      ? "Цветок полит."
      : `Для полива нужно ${task.flowerAmount} л в сосуде ${JAR_LETTERS[task.flowerJar]}.`;
  } else if (game.currentLevel === 1) {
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
    label.textContent = "Уровень " + (levelIndex + 1);
    group.append(label);
    for (let taskIndex = 0; taskIndex < TASKS_PER_LEVEL; taskIndex++) {
      group.append(createTaskMenuButton(levelIndex, taskIndex));
    }
    menu.append(group);
  }
}

function createTaskMenuButton(levelIndex, taskIndex) {
  const button = document.createElement("button");
  button.className = "gray";
  button.textContent = "Задача " + (taskIndex + 1);
  button.dataset.gameFocus = `task-${levelIndex}-${taskIndex}`;
  const task = game.levels[levelIndex][taskIndex];
  const isCurrent = levelIndex === game.currentLevel && taskIndex === game.currentTask;
  if (task && task.solved) button.textContent += " ✓";
  button.classList.toggle("current-task", isCurrent);
  button.classList.toggle("done-task", Boolean(task && task.solved));
  button.disabled = levelIndex > game.unlockedLevel;
  button.setAttribute("aria-label", `Уровень ${levelIndex + 1}, задача ${taskIndex + 1}${task?.solved ? ", решена" : ""}`);
  button.setAttribute("aria-pressed", String(isCurrent));
  button.title = button.disabled ? "Сначала решите все задачи предыдущего уровня" : "Открыть задание";
  button.addEventListener("click", () => openTask(levelIndex, taskIndex));
  return button;
}

function getJarMarks(task, jarIndex) {
  const marks = [];
  if (jarIndex === task.targetJar) {
    marks.push({ amount: task.targetAmount });
  }
  if (jarIndex === task.flowerJar) {
    marks.push({ amount: task.flowerAmount });
  }
  if (jarIndex === task.duckJar) {
    marks.push({ amount: 0 });
  }
  return marks;
}

function createVolumeMark(mark, capacity) {
  const height = mark.amount / capacity * 100;
  // Верхние подписи располагаем под линией, чтобы их не обрезал край стакана.
  const labelPosition = height > 50 ? " label-below" : "";
  return `<span class="volume-line${labelPosition}" style="bottom:${height}%">
    <span>${mark.amount} л</span>
  </span>`;
}

function createDuckImage(task, jarIndex) {
  if (jarIndex !== task.duckJar) return "";
  const floating = task.water[jarIndex] > 0;
  const bottom = getDuckBottom(task.water[jarIndex], task.capacities[jarIndex]);
  return `<img src="images/duck.png" class="duck${floating ? " floating" : ""}"
    style="bottom:${bottom}" alt="Уточка ${floating ? "на плаву" : "на дне"}" draggable="false">`;
}

function getJarTitle(task, index) {
  let title = "Вместимость " + task.capacities[index] + " л, клавиша " + (index + 1);
  if (index === task.flowerJar) {
    title += task.flowerBloomed ? ". Цветок ожил" : ". Наберите " + task.flowerAmount + " л для цветка справа";
  }
  if (index === task.duckJar) title += ". Уточка " + (task.water[index] > 0 ? "на плаву" : "на дне");
  return title;
}

function createJarButton(task, index) {
  const marks = getJarMarks(task, index);
  // Сравниваем вместимость с самым большим сосудом этой задачи.
  const biggestCapacity = Math.max(...task.capacities);
  const jarScale = task.capacities[index] / biggestCapacity;
  const button = document.createElement("button");
  button.className = "jar";
  button.dataset.gameFocus = `jar-${index}`;
  button.classList.toggle("target", index === task.targetJar);
  button.classList.toggle("flower-jar", index === task.flowerJar);
  button.classList.toggle("duck-jar", index === task.duckJar);
  button.disabled = !canUseJars(task);
  button.title = getJarTitle(task, index);
  button.setAttribute("aria-label", "Сосуд " + JAR_LETTERS[index] + ": " +
    task.water[index] + " из " + task.capacities[index] + " л");
  // В шаблоне только игровые числа и фиксированные буквы. Имя выводится через textContent.
  let marksHTML = "";
  for (const mark of marks) marksHTML += createVolumeMark(mark, task.capacities[index]);
  button.innerHTML = `
    <span class="jar-name">Сосуд ${JAR_LETTERS[index]}${index === task.targetJar ? " (цель)" : ""}</span>
    <span class="glass" style="--jar-scale: ${jarScale}">
      <span class="glass-content">
        <span class="water${task.water[index] === 0 ? " empty" : ""}" style="height:${task.water[index] / task.capacities[index] * 100}%"></span>
        ${marksHTML}
      </span>
      ${createDuckImage(task, index)}
    </span>
    <span>${task.water[index]} л из ${task.capacities[index]} л</span>`;
  setupJarControls(button, index);
  return button;
}

function renderJars(task) {
  const field = document.getElementById("jars");
  field.replaceChildren();
  for (let i = 0; i < task.capacities.length; i++) field.append(createJarButton(task, i));
  if (task.duckCelebrationPending) {
    task.duckCelebrationPending = false;
    celebrateDuck(field.children[task.duckJar]);
  }
  renderJarSelection();
}

function renderJarSelection() {
  const hint = getCurrentTask().hint;
  document.querySelectorAll(".jar").forEach(function (button, index) {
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
  document.getElementById("undo").disabled = locked || task.solved || task.timedOut || task.history.length === 0;
  document.getElementById("restart").disabled = locked || task.solved || (task.moves === 0 && !task.timedOut);
  const next = document.getElementById("next");
  next.hidden = !task.solved;
  next.disabled = locked;
  next.textContent = getNextButtonText();
  renderHintControls(task);
}

function renderHintControls(task) {
  const hint = task.hint;
  const locked = !canUseJars(task) || hint?.unavailable;
  for (const type of Object.keys(HINT_COSTS)) {
    const button = document.getElementById("hint-" + type);
    const price = getHintPrice(task, type);
    button.disabled = Boolean(locked || price <= 0);
    button.querySelector("small").textContent = price > 0 ? "−" + price : "показано";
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
  list.replaceChildren();
  let steps;
  if (game.currentLevel === 0) {
    title.textContent = "Полейте цветок";
    steps = [
      "Перетащите сосуд с водой на другой или нажмите на них по очереди.",
      "Наберите ровно " + task.flowerAmount + " л в сосуде " + JAR_LETTERS[task.flowerJar] + ".",
      "Вода автоматически уйдёт в горшок. Стакан станет пустым, цветок оживёт.",
      "После полива получите " + task.targetAmount + " л в сосуде " + JAR_LETTERS[task.targetJar] + "."
    ];
  } else if (game.currentLevel === 1) {
    title.textContent = "Помогите уточке";
    steps = [
      "Перетащите сосуд с водой на другой или нажмите на них по очереди.",
      "Слейте всю воду из стакана " + JAR_LETTERS[task.duckJar] + ": уточка должна оказаться на дне.",
      "Одновременно получите " + task.targetAmount + " л в сосуде " + JAR_LETTERS[task.targetJar] + "."
    ];
  } else {
    title.textContent = "Берегите воду";
    steps = [
      "При каждом переливании теряется 1 л и снимается 5 баллов. Из 4 л попадёт 3 л.",
      "Вода льётся, пока второй стакан не наполнится или первый не опустеет. Последний литр прольётся целиком.",
      "Получите " + task.targetAmount + " л в сосуде " + JAR_LETTERS[task.targetJar] + ". При отмене вода вернётся, а штраф останется."
    ];
  }
  for (const text of steps) {
    const item = document.createElement("li");
    item.textContent = text;
    list.append(item);
  }
  document.getElementById("rules-reward").textContent = getCurrentSettings().reward + " баллов за задачу";
  document.getElementById("spill-summary").hidden = game.currentLevel !== 2;
  document.getElementById("spill-total").textContent = task.spilled + " л";
}
