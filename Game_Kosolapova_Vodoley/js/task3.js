// Третий уровень: при каждом переливании теряется ровно один литр.
const task3 = {
  seconds: 60,
  moveLimit: 18,
  reward: 300,
  spillPerMove: 1,
  questions: [
    // Задача 1: от трёх до четырёх переливаний.
    { tier: 1, capacities: [14, 5, 3], targetJar: 2, targetAmount: 1 },
    { tier: 1, capacities: [9, 7, 4], targetJar: 2, targetAmount: 3 },
    { tier: 1, capacities: [9, 7, 5], targetJar: 2, targetAmount: 4 },
    // Задача 2: от пяти до семи переливаний.
    { tier: 2, capacities: [13, 11, 10], targetJar: 1, targetAmount: 8 },
    { tier: 2, capacities: [10, 9, 6], targetJar: 1, targetAmount: 4 },
    { tier: 2, capacities: [12, 4, 3], targetJar: 1, targetAmount: 1 },
    // Задача 3: от восьми до одиннадцати переливаний.
    { tier: 3, capacities: [13, 11, 10], targetJar: 2, targetAmount: 5 },
    { tier: 3, capacities: [15, 13, 10], targetJar: 2, targetAmount: 5 },
    { tier: 3, capacities: [19, 17, 15], targetJar: 2, targetAmount: 10 }
  ]
};
