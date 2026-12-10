const lastCard = document.getElementById("last");
const ratingTable = document.getElementById("rating-table");
const tableBody = document.getElementById("rating-body");
const clearButton = document.getElementById("clear-rating");
const ratingError = document.getElementById("rating-error");
let finalResult = loadFinalResult();

function solvedLabel(result) {
  const total = Number.isInteger(result.totalTasks) && result.totalTasks > 0 ? result.totalTasks : 9;
  return result.solved + " / " + total;
}

function renderLastResult(result, saved) {
  lastCard.hidden = !result;
  if (!result) return;
  const reason = typeof result.reason === "string" ? result.reason.replace(/[.!?]+$/, "") : "";
  document.getElementById("last-title").textContent = result.name;
  document.getElementById("last-score").textContent = result.score;
  document.getElementById("last-detail").textContent =
    (reason ? reason + ". " : "") + "Решено задач " + solvedLabel(result) + ".";
  document.getElementById("last-warning").hidden = saved;
}

function renderRating() {
  const results = loadResults();
  renderLastResult(finalResult?.result || results.at(-1), finalResult?.saved ?? true);
  results.sort((left, right) => right.score - left.score || right.solved - left.solved);
  tableBody.replaceChildren();

  results.slice(0, 10).forEach((result, index) => {
    const row = tableBody.insertRow();
    for (const value of [index + 1, result.name, solvedLabel(result), result.score]) {
      row.insertCell().textContent = value;
    }
  });
  const hasResults = results.length > 0;
  ratingTable.hidden = !hasResults;
  clearButton.hidden = !hasResults;
  document.getElementById("empty-rating").hidden = hasResults;
}

clearButton.addEventListener("click", () => {
  if (!window.confirm("Очистить все результаты игры на этом устройстве?")) return;
  if (!clearGameResults()) {
    ratingError.textContent = "Не удалось очистить рейтинг.";
    return;
  }
  ratingError.textContent = "";
  finalResult = null;
  history.replaceState(null, "", "rating.html");
  renderRating();
});

renderRating();
