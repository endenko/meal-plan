import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  dateStr, addDays, weekStart, weekDays, mealTotals, dayMeals,
  weekMeals, isToday, mealStreak, normalizeMeal, normalizeState,
  completionRate, formatDayLabel, MEAL_SLOTS,
} from '../js/utils.js';
import { SEED_MEALS, MEAL_SLOT_LABELS, SLOT_ORDER } from '../js/data.js';

test('dateStr formats YYYY-MM-DD', () => {
  assert.equal(dateStr(new Date(2026, 11, 26)), '2026-12-26');
});

test('addDays shifts a date', () => {
  const d = addDays(new Date(2026, 0, 30), 2);
  assert.equal(dateStr(d), '2026-02-01');
});

test('weekStart returns Monday', () => {
  // 2026-12-26 is a Saturday
  const start = weekStart(new Date(2026, 11, 26));
  assert.equal(start.getDay(), 1);
  assert.equal(dateStr(start), '2026-12-21');
});

test('weekDays returns 7 consecutive dates', () => {
  const days = weekDays(new Date(2026, 11, 26));
  assert.equal(days.length, 7);
  assert.equal(days[0], '2026-12-21');
  assert.equal(days[6], '2026-12-27');
});

test('mealTotals sums calories/protein/carbs and counts done', () => {
  const meals = [
    { calories: 400, protein: 20, carbs: 40, done: true },
    { calories: 600, protein: 30, carbs: 80, done: false },
    { calories: 100, protein: 5, carbs: 10, done: true },
  ];
  const t = mealTotals(meals);
  assert.equal(t.calories, 1100);
  assert.equal(t.protein, 55);
  assert.equal(t.carbs, 130);
  assert.equal(t.meals, 3);
  assert.equal(t.done, 2);
});

test('mealTotals handles null/garbage', () => {
  assert.deepEqual(mealTotals(null), { calories: 0, protein: 0, carbs: 0, meals: 0, done: 0 });
});

test('dayMeals filters by date', () => {
  const meals = [
    { date: '2026-12-26', name: 'a' },
    { date: '2026-12-27', name: 'b' },
  ];
  assert.equal(dayMeals(meals, '2026-12-26').length, 1);
});

test('weekMeals returns meals in the same week', () => {
  const meals = [
    { date: '2026-12-21', name: 'Mon' },
    { date: '2026-12-27', name: 'Sun' },
    { date: '2026-12-28', name: 'Mon next week' },
  ];
  const week = weekMeals(meals, '2026-12-26');
  assert.equal(week.length, 2);
});

test('isToday compares date strings', () => {
  assert.equal(isToday(dateStr()), true);
  assert.equal(isToday('2000-01-01'), false);
});

test('mealStreak counts consecutive done days ending today', () => {
  const today = dateStr();
  const meals = [
    { date: today, done: true, name: 'a' },
    { date: dateStr(addDays(new Date(today), -1)), done: true, name: 'b' },
    { date: dateStr(addDays(new Date(today), -2)), done: false, name: 'c' },
  ];
  assert.equal(mealStreak(meals, today), 2);
});

test('mealStreak returns 0 when today is not done', () => {
  const today = dateStr();
  assert.equal(mealStreak([{ date: today, done: false }], today), 0);
});

test('normalizeMeal coerces and validates', () => {
  const m = normalizeMeal({ name: '  Cơm gà  ', slot: 'bogus', calories: 400.4, protein: 20, carbs: 50, done: true });
  assert.equal(m.slot, 'lunch'); // fallback to default
  assert.equal(m.name, 'Cơm gà');
  assert.equal(m.calories, 400);
  assert.equal(m.done, true);
  assert.match(m.date, /^\d{4}-\d{2}-\d{2}$/);
});

test('normalizeState strips invalid entries', () => {
  const s = normalizeState({ meals: [null, { name: 'valid', date: '2026-12-26', slot: 'breakfast' }] });
  assert.equal(s.meals.length, 1);
  assert.equal(s.meals[0].name, 'valid');
});

test('completionRate rounds correctly', () => {
  const meals = [{ done: true }, { done: false }, { done: true }, { done: true }];
  assert.equal(completionRate(meals), 75);
});

test('formatDayLabel produces short Vietnamese-style label', () => {
  const label = formatDayLabel('2026-12-26');
  assert.match(label, /Sat|12-26|\/26/);
});

test('SEED_MEALS structure matches slots', () => {
  SEED_MEALS.forEach(m => {
    assert.ok(SLOT_ORDER.includes(m.slot));
    assert.ok(MEAL_SLOT_LABELS[m.slot]);
  });
});

test('MEAL_SLOTS has 4 slots', () => {
  assert.equal(MEAL_SLOTS.length, 4);
});
