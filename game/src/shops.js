// Mall Tycoon — shops: building, upgrading, daily income and demand.
// Every shop earns rent + sales; sales scale with footfall, demand, ratings and level.
import { SHOP_TYPES, computeRatings, clamp } from './state.js';

export function shopDef(id) {
  return SHOP_TYPES.find((t) => t.id === id);
}

export function upgradeCost(slot) {
  const def = shopDef(slot.type);
  return Math.round(def.cost * 0.6 * slot.level);
}

export function canAfford(state, amount) {
  return state.money >= amount;
}

// Build a shop into an empty slot. Returns a message for the toast.
export function buildShop(state, slotIndex, typeId) {
  const def = shopDef(typeId);
  if (!def) return 'Unknown shop type.';
  if (state.slots[slotIndex]) return 'That slot already has a shop — click it to upgrade instead.';
  if (!canAfford(state, def.cost)) return `Not enough cash! ${def.name} costs $${def.cost.toLocaleString()}. Try a loan or a cheaper shop.`;
  state.money -= def.cost;
  state.slots[slotIndex] = { type: typeId, level: 1 };
  state.coinsCollected += 5;
  return `${def.name} opened! Rent $${def.rent.toLocaleString()}/day plus sales.`;
}

// Upgrade a built shop (max level 3). Returns a message.
export function upgradeShop(state, slotIndex) {
  const slot = state.slots[slotIndex];
  if (!slot) return 'Nothing to upgrade here yet.';
  if (slot.level >= 3) return 'Already at max level ★★★ — this shop is fully upgraded.';
  const cost = upgradeCost(slot);
  if (!canAfford(state, cost)) return `Upgrade costs $${cost.toLocaleString()} — not enough cash.`;
  state.money -= cost;
  slot.level += 1;
  return `${shopDef(slot.type).name} upgraded to level ${slot.level}! Sales +40%.`;
}

// One shop's expected daily income (rent + sales) before randomness.
export function dailyIncomeFor(state, slot) {
  const def = shopDef(slot.type);
  const r = computeRatings(state);
  const demand = state.demand[def.cat] ?? 1;
  const levelMult = 1 + 0.4 * (slot.level - 1);
  const satMult = 0.6 + r.sat / 150;
  const buzzMult = 0.8 + r.buzz / 250;
  const sales = def.base * def.footfall * demand * levelMult * satMult * buzzMult;
  return Math.round(def.rent + sales);
}

// Footfall: how many visitors the mall draws today (drives the walker crowd).
export function dailyFootfall(state) {
  const shops = state.slots.filter(Boolean);
  if (shops.length === 0) return 6;
  const r = computeRatings(state);
  let total = 0;
  for (const s of shops) total += shopDef(s.type).footfall * 22 * (1 + 0.3 * (s.level - 1));
  const demandAvg = (state.demand.food + state.demand.fashion + state.demand.fun) / 3;
  return Math.round(total * demandAvg * (0.7 + r.buzz / 200) * (0.7 + r.sat / 200));
}

export function staffWages(state) {
  return state.staff.cleaners * 120 + state.staff.security * 150 + state.staff.marketers * 200;
}

export function shopCount(state) {
  return state.slots.filter(Boolean).length;
}

export function clampMoney(state) {
  state.money = Math.round(state.money);
}
