// Mall Tycoon — economy: day rollover, weather/events, loans, ledger, win/lose.
// A "day" ticks in real time; Next Day fast-forwards. Interest, wages and rent settle daily.
import { WEATHERS, EVENTS, netWorth, WIN_WORTH, BANKRUPT_AT, clamp } from './state.js';
import { dailyIncomeFor, staffWages, dailyFootfall } from './shops.js';

export function rollWeather(state, rng) {
  const w = WEATHERS[Math.floor(rng() * WEATHERS.length)];
  state.weather = w.name;
  state.demand = { food: w.food, fashion: w.fashion, fun: w.fun };
  state.event = EVENTS[Math.floor(rng() * EVENTS.length)];
  // Festival weather overrides the event for a big day.
  if (w.name === 'Festival') state.event = 'City Festival — everyone is out!';
}

// Settle one full day: income from every shop, wages, loan interest, ledger row.
export function settleDay(state) {
  let income = 0;
  for (const slot of state.slots) {
    if (!slot) continue;
    // Small daily randomness so no two days are identical.
    income += Math.round(dailyIncomeFor(state, slot) * (0.9 + Math.random() * 0.2));
  }
  const wages = staffWages(state);
  const interest = Math.round((state.loan || 0) * 0.05);
  const costs = wages + interest;
  const profit = income - costs;
  state.money += profit;
  state.ledger.push({ day: state.day, income, costs, profit });
  state.monthIncome += income;
  state.monthCosts += costs;
  // Monthly reset every 7 days (a "month" here is a week of play).
  if (state.day % 7 === 0) { state.monthIncome = 0; state.monthCosts = 0; }
  state.day += 1;
  state.minutes = 9 * 60;
  state.visitorsToday = 0;
  rollWeather(state, Math.random);
  state.customers = [];
  checkEnd(state);
  return { income, costs, profit };
}

export function borrowLoan(state, amount = 20000) {
  state.loan = (state.loan || 0) + amount;
  state.money += amount;
  return `Borrowed $${amount.toLocaleString()} at 5% daily interest. Spend it on something that earns!`;
}

export function repayLoan(state, amount = 10000) {
  if (!state.loan || state.loan <= 0) return 'You owe nothing — no loan to repay.';
  const pay = Math.min(amount, state.loan, state.money);
  if (pay <= 0) return 'Not enough cash to repay right now.';
  state.loan -= pay;
  state.money -= pay;
  return `Repaid $${pay.toLocaleString()} of your loan. Remaining: $${state.loan.toLocaleString()}.`;
}

export function checkEnd(state) {
  if (state.over) return;
  const worth = netWorth(state);
  const stars = starRatingOf(state);
  if (worth >= WIN_WORTH || stars >= 5) {
    state.over = true; state.won = true;
  } else if (state.money <= BANKRUPT_AT) {
    state.over = true; state.won = false;
  }
}

// Star rating without importing render helpers (kept here to avoid a cycle).
export function starRatingOf(state) {
  const shops = state.slots.filter(Boolean).length;
  const sat = clamp(55 + state.staff.cleaners * 6 + state.staff.security * 4 + state.staff.marketers * 5 + shops * 2, 5, 100);
  const clean = clamp(50 + state.staff.cleaners * 14 - shops * 2, 5, 100);
  const safe = clamp(55 + state.staff.security * 14, 5, 100);
  const buzz = clamp(35 + state.staff.marketers * 15 + shops * 4, 5, 100);
  const avg = (sat + clean + safe + buzz) / 4;
  return Math.max(1, Math.min(5, Math.round((avg * 0.7 + shops * 3) / 20)));
}

// Monthly report text for the report modal.
export function monthlyReport(state) {
  const rows = state.ledger.slice(-7);
  const income = rows.reduce((s, r) => s + r.income, 0);
  const costs = rows.reduce((s, r) => s + r.costs, 0);
  const best = rows.reduce((m, r) => (r.profit > m.profit ? r : m), rows[0] || { day: 0, profit: 0 });
  const worst = rows.reduce((m, r) => (r.profit < m.profit ? r : m), rows[0] || { day: 0, profit: 0 });
  const verdict = income - costs >= 0
    ? '✅ A profitable week — your mall is working. Reinvest the profit in upgrades or a new shop.'
    : '⚠️ A losing week — check staffing (cleanliness/safety), and whether your shops match today\'s weather demand.';
  return { income, costs, profit: income - costs, best, worst, verdict, rows };
}
