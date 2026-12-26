// MealPlan — app logic
import {
  STORAGE_KEY, WEEK_DAYS, MEAL_SLOTS, dateStr, addDays, weekStart, weekDays,
  mealTotals, dayMeals, weekMeals, isToday, mealStreak, genId, normalizeMeal,
  normalizeState, completionRate, formatDayLabel,
} from './js/utils.js';
import { SEED_MEALS, MEAL_SLOT_LABELS, SLOT_ORDER } from './js/data.js';

const $ = id => document.getElementById(id);
const GOAL_CALORIES = 2000, GOAL_PROTEIN = 140, GOAL_CARBS = 250;

let state = load();
let currentWeek = weekStart(new Date());

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return seed();
    const parsed = JSON.parse(raw);
    const normalized = normalizeState(parsed);
    if (!normalized.meals.length) return seed();
    return normalized;
  } catch {
    return seed();
  }
}

function seed() {
  const today = dateStr();
  const meals = SEED_MEALS.map(m => ({ ...normalizeMeal({ ...m, date: today }) }));
  const s = normalizeState({ meals });
  save(s);
  return s;
}

function save(s = state) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
}

function toast(msg) {
  const el = $('toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(el._t);
  el._t = setTimeout(() => el.classList.remove('show'), 2200);
}

function escapeHtml(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}

// ---------- views ----------
function setView(name) {
  document.querySelectorAll('.tab').forEach(t => t.classList.toggle('active', t.dataset.view === name));
  document.querySelectorAll('.view').forEach(v => v.classList.toggle('active', v.id === `view-${name}`));
  if (name === 'week') renderWeek();
  if (name === 'stats') renderStats();
  if (name === 'add') renderAddForm();
}

// ---------- week view ----------
function renderWeek() {
  const start = currentWeek;
  const end = addDays(start, 6);
  const rangeLabel = `${start.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' })} → ${end.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' })}`;
  $('weekRange').textContent = rangeLabel;

  const days = weekDays(start);
  const grid = $('weekGrid');
  grid.innerHTML = days.map(date => {
    const label = formatDayLabel(date);
    const meals = dayMeals(state.meals, date).sort((a, b) => SLOT_ORDER.indexOf(a.slot) - SLOT_ORDER.indexOf(b.slot));
    const totals = mealTotals(meals);
    const todayClass = date === dateStr() ? ' today' : '';
    const dayMealsHtml = meals.length
      ? meals.map(m => `
        <div class="meal-row ${m.done ? 'done' : ''}" data-id="${m.id}">
          <button class="meal-check" data-action="toggle" data-id="${m.id}" aria-label="Hoàn thành">${m.done ? '✓' : ''}</button>
          <span class="meal-slot-emoji">${({ breakfast: '🍳', lunch: '🍱', dinner: '🌙', snack: '🍎' })[m.slot]}</span>
          <div class="meal-info">
            <div class="meal-name">${escapeHtml(m.name)}</div>
            <div class="meal-meta">${m.calories} kcal · ${m.protein}g P · ${m.carbs}g C</div>
          </div>
          <button class="meal-del" data-action="delete" data-id="${m.id}" aria-label="Xóa">✕</button>
        </div>`).join('')
      : `<div class="day-empty">Chưa có bữa ăn nào</div>`;
    return `
      <div class="day-card${todayClass}">
        <div class="day-head">
          <div><div class="day-name">${escapeHtml(label)}</div></div>
          <div class="day-total">${totals.calories} kcal</div>
        </div>
        ${dayMealsHtml}
        <button class="add-day-btn" data-action="add" data-date="${date}">+ Thêm bữa</button>
      </div>`;
  }).join('');

  // wire buttons
  grid.querySelectorAll('[data-action="toggle"]').forEach(btn => btn.addEventListener('click', () => toggleMeal(btn.dataset.id)));
  grid.querySelectorAll('[data-action="delete"]').forEach(btn => btn.addEventListener('click', () => deleteMeal(btn.dataset.id)));
  grid.querySelectorAll('[data-action="add"]').forEach(btn => btn.addEventListener('click', () => { setView('add'); $('fDate').value = btn.dataset.date; }));

  // topbar stats
  const weekMealsAll = weekMeals(state.meals, dateStr(currentWeek));
  const t = mealTotals(weekMealsAll);
  $('topbarStats').innerHTML = `
    <span class="stat-pill">Kcal <strong>${t.calories}</strong></span>
    <span class="stat-pill">Protein <strong>${t.protein}g</strong></span>
    <span class="stat-pill">Tối <strong>${mealStreak(state.meals, dateStr())}d</strong></span>`;
}

function toggleMeal(id) {
  state.meals = state.meals.map(m => m.id === id ? { ...m, done: !m.done } : m);
  save();
  renderWeek();
  toast('Đã cập nhật bữa ăn');
}

function deleteMeal(id) {
  const m = state.meals.find(x => x.id === id);
  state.meals = state.meals.filter(x => x.id !== id);
  save();
  renderWeek();
  toast(`Đã xóa "${m ? m.name : 'bữa ăn'}"`);
}

// ---------- stats view ----------
function renderStats() {
  const weekMealsAll = weekMeals(state.meals, dateStr(currentWeek));
  const t = mealTotals(weekMealsAll);
  const done = weekMealsAll.filter(m => m.done).length;
  const streak = mealStreak(state.meals, dateStr());
  const rate = completionRate(weekMealsAll);

  $('statsGrid').innerHTML = `
    <div class="stat-card"><div class="stat-label">Kcal tuần</div><div class="stat-value">${t.calories}</div><div class="stat-sub">mục tiêu ${GOAL_CALORIES}</div></div>
    <div class="stat-card"><div class="stat-label">Protein</div><div class="stat-value">${t.protein}g</div><div class="stat-sub">mục tiêu ${GOAL_PROTEIN}g</div></div>
    <div class="stat-card"><div class="stat-label">Carbs</div><div class="stat-value">${t.carbs}g</div><div class="stat-sub">mục tiêu ${GOAL_CARBS}g</div></div>
    <div class="stat-card"><div class="stat-label">Hoàn thành</div><div class="stat-value">${rate}%</div><div class="stat-sub">${done}/${weekMealsAll.length} bữa</div></div>
    <div class="stat-card"><div class="stat-label">Chuỗi ngày</div><div class="stat-value">🔥 ${streak}</div><div class="stat-sub">ngày liên tiếp có bữa ăn</div></div>
  `;

  const pct = (v, goal) => Math.min(100, Math.round((v / goal) * 100));
  $('goalBars').innerHTML = `
    <div class="goal-row"><div class="goal-label"><span>Calories (tuần)</span><span>${t.calories} / ${GOAL_CALORIES}</span></div><div class="goal-bar-outer"><div class="goal-bar-inner" style="width:${pct(t.calories, GOAL_CALORIES)}%"></div></div></div>
    <div class="goal-row"><div class="goal-label"><span>Protein (tuần)</span><span>${t.protein}g / ${GOAL_PROTEIN}g</span></div><div class="goal-bar-outer"><div class="goal-bar-inner" style="width:${pct(t.protein, GOAL_PROTEIN)}%"></div></div></div>
    <div class="goal-row"><div class="goal-label"><span>Carbs (tuần)</span><span>${t.carbs}g / ${GOAL_CARBS}g</span></div><div class="goal-bar-outer"><div class="goal-bar-inner" style="width:${pct(t.carbs, GOAL_CARBS)}%"></div></div></div>
  `;

  const doneMeals = weekMealsAll.filter(m => m.done);
  $('doneList').innerHTML = doneMeals.length
    ? doneMeals.map(m => `<div class="done-item"><span class="meal-slot-emoji">${({ breakfast: '🍳', lunch: '🍱', dinner: '🌙', snack: '🍎' })[m.slot]}</span><div class="done-name">${escapeHtml(m.name)}</div><div class="done-meta">${m.date} · ${m.calories} kcal · ${MEAL_SLOT_LABELS[m.slot] || m.slot}</div></div>`).join('')
    : '<div class="day-empty">Chưa có bữa ăn nào hoàn thành trong tuần này</div>';
}

// ---------- add view ----------
function renderAddForm() {
  const today = dateStr();
  $('fDate').value = $('fDate').value || today;
}

function addMeal(e) {
  e.preventDefault();
  const name = $('fName').value.trim();
  if (!name) { toast('Vui lòng nhập tên bữa ăn'); return; }
  const meal = normalizeMeal({
    name,
    date: $('fDate').value || dateStr(),
    slot: $('fSlot').value,
    calories: Number($('fCalories').value) || 0,
    protein: Number($('fProtein').value) || 0,
    carbs: Number($('fCarbs').value) || 0,
    done: false,
  });
  state.meals.push(meal);
  save();
  e.target.reset();
  $('fDate').value = dateStr();
  toast(`Đã thêm "${meal.name}"`);
  setView('week');
}

// ---------- init ----------
document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('.tab').forEach(t => t.addEventListener('click', () => setView(t.dataset.view)));
  $('btnPrevWeek').addEventListener('click', () => { currentWeek = addDays(currentWeek, -7); renderWeek(); });
  $('btnNextWeek').addEventListener('click', () => { currentWeek = addDays(currentWeek, 7); renderWeek(); });
  $('mealForm').addEventListener('submit', addMeal);
  renderWeek();
});
