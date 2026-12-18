// Fictional examples, in Canadian dollars. No commercial or government estimates.
// Use annual totals for electricity, water and other costs, including maintenance.
export const defaults = {
  extras: 0, rebate: 0, electricity: 0, oldKwh: 0, newKwh: 0,
  water: 0, oldWater: 0, newWater: 0, oldOther: 0, newOther: 0
};

export const presets = [
  {id: 'fridge', name: 'Refrigerator', quote: 240, price: 1200, years: 4, lifespan: 10,
    electricity: 0.15, oldKwh: 600, newKwh: 400},
  {id: 'washer', name: 'Washing machine', quote: 310, price: 900, extras: 100,
    years: 3, lifespan: 10, electricity: 0.16, oldKwh: 290, newKwh: 190,
    water: 3.25, oldWater: 25, newWater: 12},
  {id: 'dishwasher', name: 'Dishwasher', quote: 190, price: 840, extras: 180,
    rebate: 60, years: 4, lifespan: 12, electricity: 0.14, oldKwh: 320,
    newKwh: 245, water: 4, oldWater: 4.5, newWater: 3},
  {id: 'dryer', name: 'Electric dryer', quote: 260, price: 950, extras: 50,
    years: 5, lifespan: 10, electricity: 0.18, oldKwh: 800, newKwh: 430},
  {id: 'freezer', name: 'Chest freezer', quote: 125, price: 650, years: 6,
    lifespan: 13, electricity: 0.21, oldKwh: 380, newKwh: 270}
];
export const limits = {money: 1_000_000, usage: 1_000_000, rate: 1000, life: 100};
