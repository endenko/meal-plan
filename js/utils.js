// MealPlan — pure helpers (no DOM, no localStorage)
export const STORAGE_KEY = 'meal-plan:state:v1';
export const WEEK_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
export const MEAL_SLOTS = ['breakfast', 'lunch', 'dinner', 'snack'];

export function dateStr(d = new Date()) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function addDays(d, n) {
  const out = new Date(d);
  out.setDate(out.getDate() + n);
  return out;
}

// Monday-start week start for any date
export function weekStart(d = new Date()) {
  const out = new Date(d);
  const day = out.getDay(); // 0=Sun
  const offset = day === 0 ? -6 : 1 - day;
  out.setDate(out.getDate() + offset);
  out.setHours(0, 0, 0, 0);
  return out;
}

export function weekDays(d = new Date()) {
  const start = weekStart(d);
  return Array.from({ length: 7 }, (_, i) => dateStr(addDays(start, i)));
}

export function mealTotals(meals) {
  const totals = { calories: 0, protein: 0, carbs: 0, meals: 0, done: 0 };
  (meals || []).forEach(m => {
    if (!m) return;
    totals.calories += Math.round(Number(m.calories) || 0);
    totals.protein += Math.round(Number(m.protein) || 0);
    totals.carbs += Math.round(Number(m.carbs) || 0);
    totals.meals += 1;
    if (m.done) totals.done += 1;
  });
  return totals;
}

export function dayMeals(meals, date) {
  return (meals || []).filter(m => m && m.date === date);
}

export function weekMeals(meals, weekStartDate) {
  return (meals || []).filter(m => {
    if (!m || !m.date) return false;
    const start = dateStr(weekStart(new Date(weekStartDate)));
    return m.date >= start && m.date <= dateStr(addDays(weekStart(new Date(weekStartDate)), 6));
  });
}

export function isToday(date) {
  return date === dateStr(new Date());
}

export function mealStreak(meals, today = dateStr(new Date())) {
  // consecutive days ending today with >=1 done meal
  const dates = new Set((meals || []).filter(m => m && m.done).map(m => m.date));
  if (!dates.has(today)) return 0;
  let streak = 0;
  let d = new Date(today);
  while (dates.has(dateStr(d))) {
    streak++;
    d = addDays(d, -1);
  }
  return streak;
}

export function genId(prefix = 'm') {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function normalizeMeal(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const date = /^\d{4}-\d{2}-\d{2}$/.test(raw.date || '') ? raw.date : dateStr();
  const slot = MEAL_SLOTS.includes(raw.slot) ? raw.slot : 'lunch';
  return {
    id: raw.id || genId(),
    name: String(raw.name || '').trim().slice(0, 120) || 'Bữa chưa đặt tên',
    date,
    slot,
    calories: Math.max(0, Math.round(Number(raw.calories) || 0)),
    protein: Math.max(0, Math.round(Number(raw.protein) || 0)),
    carbs: Math.max(0, Math.round(Number(raw.carbs) || 0)),
    done: !!raw.done,
    createdAt: raw.createdAt || new Date().toISOString(),
  };
}

export function normalizeState(raw) {
  const base = { version: 1, meals: [] };
  if (!raw || typeof raw !== 'object') return base;
  const meals = Array.isArray(raw.meals) ? raw.meals.map(normalizeMeal).filter(Boolean) : [];
  return { version: 1, meals };
}

export function validateState(raw) {
  const normalized = normalizeState(raw);
  return normalized;
}

export function completionRate(meals) {
  if (!meals || meals.length === 0) return 0;
  const done = meals.filter(m => m.done).length;
  return Math.round((done / meals.length) * 100);
}

export function formatDayLabel(dateStr) {
  const d = new Date(dateStr + 'T00:00:00');
  const day = d.getDay();
  const idx = day === 0 ? 6 : day - 1;
  const n = String(d.getDate()).padStart(2, '0');
  const m = String(d.getMonth() + 1).padStart(2, '0');
  return `${WEEK_DAYS[idx]} ${n}/${m}`;
}
