// MealPlan — seed data (sample meals for the current week)
export const SEED_MEALS = [
  { id: 's1', name: 'Oatmeal với chuối', date: 'today', slot: 'breakfast', calories: 380, protein: 12, carbs: 68, done: false },
  { id: 's2', name: 'Cơm gà xào rau', date: 'today', slot: 'lunch', calories: 540, protein: 32, carbs: 64, done: false },
  { id: 's3', name: 'Salad cá hồi', date: 'today', slot: 'dinner', calories: 420, protein: 38, carbs: 18, done: false },
  { id: 's4', name: 'Sữa chua Hy Lạp', date: 'today', slot: 'snack', calories: 160, protein: 16, carbs: 12, done: false },
];

export const MEAL_SLOT_LABELS = {
  breakfast: '🍳 Bữa sáng',
  lunch: '🍱 Bữa trưa',
  dinner: '🌙 Bữa tối',
  snack: '🍎 Bữa phụ',
};

export const SLOT_ORDER = ['breakfast', 'lunch', 'dinner', 'snack'];
