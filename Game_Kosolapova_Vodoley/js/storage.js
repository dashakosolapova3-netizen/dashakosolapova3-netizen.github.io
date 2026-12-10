const PLAYER_NAME_KEY = "kosolapova_vodoley_player_v2";
const LEGACY_PLAYER_NAME_KEY = "kosolapova_vodoley_player";
const RESULTS_KEY = "kosolapova_vodoley_results";
const FINAL_RESULT_KEY = "kosolapova_vodoley_final";

function loadPlayerName() {
  try {
    const playerName = localStorage.getItem(PLAYER_NAME_KEY);
    if (playerName !== null) return playerName.trim().slice(0, 24);

    // Ранее режим преподавателя мог записать имя по умолчанию как имя игрока.
    const legacyName = (localStorage.getItem(LEGACY_PLAYER_NAME_KEY) || "").trim();
    return legacyName === "Елена Викторовна" ? "" : legacyName.slice(0, 24);
  } catch {
    return "";
  }
}

function savePlayerName(playerName) {
  try {
    localStorage.setItem(PLAYER_NAME_KEY, playerName);
    return true;
  } catch {
    return false;
  }
}

function isGameResult(value) {
  return value !== null && typeof value === "object" &&
    typeof value.name === "string" && value.name.trim().length > 0 &&
    Number.isInteger(value.score) && value.score >= 0 &&
    Number.isInteger(value.solved) && value.solved >= 0;
}

function loadResults() {
  try {
    const results = JSON.parse(localStorage.getItem(RESULTS_KEY) || "[]");
    return Array.isArray(results) ? results.filter(isGameResult) : [];
  } catch {
    return [];
  }
}

function saveGameResult(result) {
  try {
    const results = loadResults();
    results.push(result);
    localStorage.setItem(RESULTS_KEY, JSON.stringify(results.slice(-100)));
    return true;
  } catch {
    return false;
  }
}

function clearGameResults() {
  try {
    localStorage.removeItem(RESULTS_KEY);
    return true;
  } catch {
    return false;
  }
}

function openResultPage(result, saved) {
  const finalResult = JSON.stringify({ result, saved });
  let destination = "rating.html?final";
  try {
    sessionStorage.setItem(FINAL_RESULT_KEY, finalResult);
  } catch {
    destination += "#" + encodeURIComponent(finalResult);
  }
  location.replace(destination);
}

function loadFinalResult() {
  if (!new URLSearchParams(location.search).has("final")) return null;
  try {
    const json = location.hash ? decodeURIComponent(location.hash.slice(1)) :
      sessionStorage.getItem(FINAL_RESULT_KEY);
    const value = JSON.parse(json);
    if (value && isGameResult(value.result) && typeof value.saved === "boolean") return value;
  } catch {
    return null;
  }
  return null;
}
