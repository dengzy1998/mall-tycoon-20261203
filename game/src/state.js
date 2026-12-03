// Mall Tycoon — game state: one plain object, created fresh by newGameState().
// Money, day/time, the 12 buildable plot slots, staff, ledger and win/lose flags.
export const PLOT_SLOTS = 12;
export const START_MONEY = 50000;
export const WIN_WORTH = 1000000;
export const BANKRUPT_AT = -10000;

export function newGameState() {
  return {
    money: START_MONEY,
    day: 1,
    minutes: 9 * 60, // mall opens 09:00, closes 22:00
    paused: false,
    started: false,
    over: false,
    won: false,
    sound: true,
    selectedShop: null,      // shop type id chosen in Build panel
    selectedSlot: null,      // slot index clicked on the plot
    slots: Array.from({ length: PLOT_SLOTS }, () => null), // null or {type, level}
    staff: { cleaners: 0, security: 0, marketers: 0 },
    visitorsToday: 0,
    visitorsTotal: 0,
    loan: 0,
    coinsCollected: 0,
    weather: 'Sunny',
    event: 'Grand Opening Week',
    demand: { food: 1.0, fashion: 1.0, fun: 1.0 },
    ledger: [],              // {day, income, costs, profit}
    monthIncome: 0,
    monthCosts: 0,
    customers: [],           // live walkers on the canvas
    coins: [],               // flying coin particles
    log: [],                 // customer feed lines
    demo: false,
  };
}

// Derived ratings from staff + shops: satisfaction, cleanliness, safety, buzz (0..100).
export function computeRatings(state) {
  const shops = state.slots.filter(Boolean).length;
  const sat = clamp(55 + state.staff.cleaners * 6 + state.staff.security * 4 + state.staff.marketers * 5 + shops * 2, 5, 100);
  const clean = clamp(50 + state.staff.cleaners * 14 - shops * 2, 5, 100);
  const safe = clamp(55 + state.staff.security * 14, 5, 100);
  const buzz = clamp(35 + state.staff.marketers * 15 + shops * 4, 5, 100);
  return { sat, clean, safe, buzz };
}

export function propertyValue(state) {
  return state.slots.reduce((sum, s) => sum + (s ? shopValue(s) : 0), 0);
}

export function shopValue(slot) {
  // A built shop keeps ~80% of its build cost, plus 50% per upgrade level.
  const def = SHOP_TYPES.find((t) => t.id === slot.type);
  return Math.round(def.cost * 0.8 * (1 + 0.5 * (slot.level - 1)));
}

export function netWorth(state) {
  return state.money + propertyValue(state) - state.loan;
}

export function starRating(state) {
  const r = computeRatings(state);
  const avg = (r.sat + r.clean + r.safe + r.buzz) / 4;
  const shops = state.slots.filter(Boolean).length;
  const score = avg * 0.7 + shops * 3;
  return Math.max(1, Math.min(5, Math.round(score / 20)));
}

export function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

// Shop catalogue lives here so state.js, economy.js and render.js share one source of truth.
export const SHOP_TYPES = [
  { id: 'food',    name: '🍔 Food Court',    icon: '🍔', color: '#e8590c', cost: 8000,  rent: 900,  base: 420, footfall: 1.5, cat: 'food',    desc: 'Burgers & noodles. Cheap to build, hungry crowds, steady rent.' },
  { id: 'fashion', name: '👗 Fashion Boutique', icon: '👗', color: '#be4bdb', cost: 12000, rent: 1400, base: 560, footfall: 1.1, cat: 'fashion', desc: 'Trendy clothes, high margins. Loves sunny days & festivals.' },
  { id: 'cinema',  name: '🎬 Cinema',        icon: '🎬', color: '#1971c2', cost: 25000, rent: 2600, base: 980, footfall: 1.2, cat: 'fun',     desc: 'Big screen, big tickets. Rainy days pack it out (demand ×1.6).' },
  { id: 'arcade',  name: '🕹️ Arcade',        icon: '🕹️', color: '#2f9e44', cost: 15000, rent: 1700, base: 700, footfall: 1.4, cat: 'fun',     desc: 'Games & prizes. Kids drag parents in — great footfall driver.' },
  { id: 'toys',    name: '🧸 Toy Store',      icon: '🧸', color: '#f08c00', cost: 10000, rent: 1100, base: 480, footfall: 1.2, cat: 'fashion', desc: 'Toys & gifts. Festival weekends are its gold rush.' },
  { id: 'books',   name: '📚 Book Café',      icon: '📚', color: '#862e9c', cost: 6000,  rent: 700,  base: 300, footfall: 0.9, cat: 'food',    desc: 'Coffee & quiet corners. Cheapest shop — a fine first build.' },
];

export const STAFF_TYPES = [
  { id: 'cleaners',  name: '🧹 Cleaner',   wage: 120, desc: '+cleanliness, +satisfaction. Dirty malls bleed visitors.' },
  { id: 'security',  name: '🛡️ Security',  wage: 150, desc: '+safety, +satisfaction. Stops shoplifting losses.' },
  { id: 'marketers', name: '📣 Marketer',  wage: 200, desc: '+buzz, +footfall. Brings the crowds in.' },
];

export const WEATHERS = [
  { name: 'Sunny',  icon: '☀️', food: 1.2, fashion: 1.25, fun: 0.9 },
  { name: 'Cloudy', icon: '☁️', food: 1.0, fashion: 1.0,  fun: 1.0 },
  { name: 'Rainy',  icon: '🌧️', food: 0.9, fashion: 0.85, fun: 1.6 },
  { name: 'Festival', icon: '🎉', food: 1.5, fashion: 1.5,  fun: 1.5 },
];

export const EVENTS = ['Grand Opening Week', 'School Holidays', 'Payday Weekend', 'Food Festival', 'Quiet Tuesday', 'Movie Premiere Night', 'Back-to-School Rush'];
