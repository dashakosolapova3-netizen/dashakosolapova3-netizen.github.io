// Второй уровень: уточка остаётся в своём стакане, который нужно опустошить.
const task2 = {
  seconds: 90,
  moveLimit: 16,
  reward: 200,
  questions: [
    // Задача 1: три переливания.
    { tier: 1, capacities: [11, 9, 8], targetJar: 2, targetAmount: 3, duckJar: 0 },
    { tier: 1, capacities: [8, 7, 5], targetJar: 1, targetAmount: 5, duckJar: 0 },
    { tier: 1, capacities: [17, 13, 12], targetJar: 1, targetAmount: 12, duckJar: 0 },
    // Задача 2: семь переливаний.
    { tier: 2, capacities: [16, 14, 5], targetJar: 2, targetAmount: 4, duckJar: 0 },
    { tier: 2, capacities: [17, 16, 7], targetJar: 2, targetAmount: 2, duckJar: 0 },
    { tier: 2, capacities: [15, 13, 4], targetJar: 2, targetAmount: 3, duckJar: 0 },
    // Задача 3: девять переливаний.
    { tier: 3, capacities: [15, 11, 7], targetJar: 1, targetAmount: 10, duckJar: 0 },
    { tier: 3, capacities: [17, 12, 9], targetJar: 2, targetAmount: 6, duckJar: 0 },
    { tier: 3, capacities: [10, 7, 5], targetJar: 1, targetAmount: 6, duckJar: 0 }
  ],
  incompleteMessage: "Объём верный. Опустошите сосуд с уточкой."
};

function setupStationaryDuckTask(task, question, jarOrder) {
  task.duckJar = jarOrder.indexOf(question.duckJar);
}
