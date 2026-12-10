const startForm = document.getElementById("start-form");
const playerInput = document.getElementById("name");
const startError = document.getElementById("error");

function clearStartForm() {
  startForm.reset();
  startError.textContent = "";
}

// При возврате по истории браузер может восстановить предыдущую страницу.
window.addEventListener("pagehide", clearStartForm);
window.addEventListener("pageshow", clearStartForm);

function startGame() {
  const name = playerInput.value.trim();
  if (!name) {
    startError.textContent = "Введите имя игрока.";
    playerInput.focus();
    return;
  }
  if (!savePlayerName(name)) {
    startError.textContent = "Браузер блокирует сохранение. Способ запуска через localhost описан в README.txt.";
    return;
  }
  location.href = "game.html";
}

startForm.addEventListener("submit", (event) => {
  event.preventDefault();
  startGame();
});
document.getElementById("teacher-start").addEventListener("click", () => {
  location.href = "game.html?teacher=1";
});
playerInput.addEventListener("input", () => { startError.textContent = ""; });
