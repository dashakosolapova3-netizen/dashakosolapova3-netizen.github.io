function planPour(task, position, from, to, settings) {
  const freeSpace = task.capacities[to] - position.water[to];
  if (from === to || position.water[from] === 0 || freeSpace === 0) return null;

  const lost = settings.spillPerMove ?? 0;
  const amount = Math.min(position.water[from], freeSpace + lost);
  const received = amount - lost;
  const sourceWater = position.water[from] - amount;
  const targetWater = position.water[to] + received;
  const water = position.water.slice();
  water[from] = sourceWater;
  water[to] = targetWater;

  const nextPosition = { water, flowerBloomed: position.flowerBloomed };
  // Анимация показывает переливание до того, как цветок заберёт воду.
  const watered = task.flowerJar !== undefined && waterFlower(task, nextPosition);
  return { ...nextPosition, sourceWater, targetWater, received, lost, watered };
}

function isPuzzleSolved(task, position) {
  return position.water[task.targetJar] === task.targetAmount &&
    (task.flowerJar === undefined || position.flowerBloomed) &&
    (task.duckJar === undefined || position.water[task.duckJar] === 0);
}

function puzzlePositionKey(position) {
  return position.water.join(",") + "|" + Boolean(position.flowerBloomed);
}

// Ищем первый ход кратчайшего решения в пределах оставшихся ходов.
function findHintMove(task, settings) {
  const remainingMoves = settings.moveLimit - task.moves;
  const queue = [{ position: task, depth: 0, firstMove: null }];
  const visited = new Set([puzzlePositionKey(task)]);

  for (const { position, depth, firstMove } of queue) {
    if (depth >= remainingMoves) continue;

    for (let from = 0; from < task.capacities.length; from++) {
      for (let to = 0; to < task.capacities.length; to++) {
        const nextPosition = planPour(task, position, from, to, settings);
        if (!nextPosition) continue;

        const key = puzzlePositionKey(nextPosition);
        if (visited.has(key)) continue;
        const move = firstMove || { from, to };
        if (isPuzzleSolved(task, nextPosition)) return move;

        visited.add(key);
        queue.push({ position: nextPosition, depth: depth + 1, firstMove: move });
      }
    }
  }
  return null;
}
