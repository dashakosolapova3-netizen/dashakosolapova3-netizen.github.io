// Первый уровень: вода с точной отметки уходит в горшок, затем собираем основной объём.
const task1 = {
  seconds: 150,
  moveLimit: 12,
  reward: 100,
  questions: [
    // Задача 1: от трёх до четырёх переливаний.
    { tier: 1, capacities: [8, 5, 3], targetJar: 2, targetAmount: 1, flowerJar: 1, flowerAmount: 2 },
    { tier: 1, capacities: [9, 5, 4], targetJar: 2, targetAmount: 3, flowerJar: 1, flowerAmount: 1 },
    { tier: 1, capacities: [11, 10, 6], targetJar: 1, targetAmount: 6, flowerJar: 2, flowerAmount: 5 },
    // Задача 2: от шести до семи переливаний.
    { tier: 2, capacities: [12, 5, 4], targetJar: 2, targetAmount: 1, flowerJar: 1, flowerAmount: 1 },
    { tier: 2, capacities: [14, 4, 3], targetJar: 1, targetAmount: 3, flowerJar: 2, flowerAmount: 1 },
    { tier: 2, capacities: [15, 4, 3], targetJar: 2, targetAmount: 1, flowerJar: 1, flowerAmount: 1 },
    // Задача 3: от десяти до одиннадцати переливаний.
    { tier: 3, capacities: [10, 7, 3], targetJar: 1, targetAmount: 6, flowerJar: 2, flowerAmount: 2 },
    { tier: 3, capacities: [15, 11, 5], targetJar: 1, targetAmount: 1, flowerJar: 2, flowerAmount: 1 },
    { tier: 3, capacities: [11, 6, 5], targetJar: 1, targetAmount: 3, flowerJar: 2, flowerAmount: 3 }
  ],
  incompleteMessage: "Объём верный. Осталось полить цветок."
};

function setupFlowerTask(task, question, jarOrder, multiplier) {
  task.flowerJar = jarOrder.indexOf(question.flowerJar);
  task.flowerAmount = question.flowerAmount * multiplier;
  task.flowerBloomed = false;
}

function waterFlower(task, position) {
  if (position.flowerBloomed || position.water[task.flowerJar] !== task.flowerAmount) return false;
  position.water[task.flowerJar] = 0;
  position.flowerBloomed = true;
  return true;
}
