const startForm = document.getElementById("start-form");
const playerInput = document.getElementById("name");
const startError = document.getElementById("error");

playerInput.value = loadPlayerName();

function startGame(teacherMode) {
  const name = playerInput.value.trim() || (teacherMode ? "Елена Викторовна" : "");
  if (!name) {
    startError.textContent = "Введите имя игрока.";
    playerInput.focus();
    return;
  }
  if (!savePlayerName(name)) {
    startError.textContent = "Браузер блокирует сохранение. Способ запуска через localhost описан в README.txt.";
    return;
  }
  location.href = teacherMode ? "game.html?teacher=1" : "game.html";
}

startForm.addEventListener("submit", (event) => {
  event.preventDefault();
  startGame(false);
});
document.getElementById("teacher-start").addEventListener("click", () => startGame(true));
playerInput.addEventListener("input", () => { startError.textContent = ""; });
