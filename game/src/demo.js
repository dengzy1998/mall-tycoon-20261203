// Mall Tycoon — demo: builds a rich, busy mall instantly for screenshots and the
// "Watch Demo Mall" button, and honours ?shot= presets so every screenshot is reproducible.
// ?demo=1  -> full mall, mid-day, customers everywhere (the cover shot).
// ?shot=build -> build menu open over a half-built mall.
// ?shot=staff -> staff + finance ledger panel open over a busy mall.
// ?shot=mobile -> same rich mall at mobile width (third tool page, never the cover).
// ?shot=title -> title screen over an empty plot.
// ?shot=end -> profit / win screen.
import { newGameState } from './state.js';

export function applyDemoPreset(state, params) {
  const shot = params.get('shot');
  const demo = params.get('demo') === '1';
  if (!shot && !demo) return null;

  if (shot === 'title') return 'title';

  // Rich mall: 8 shops across the plot, staff hired, a week of ledger history.
  const rich = (state) => {
    const layout = [
      ['food', 1], ['fashion', 2], ['cinema', 2], ['arcade', 1],
      ['toys', 1], ['books', 1], ['food', 2], ['cinema', 1],
    ];
    layout.forEach(([type, level], i) => { state.slots[i] = { type, level }; });
    state.staff = { cleaners: 3, security: 2, marketers: 3 };
    state.money = 184250;
    state.day = 12;
    state.minutes = 15 * 60 + 30;
    state.visitorsToday = 342;
    state.visitorsTotal = 3120;
    state.coinsCollected = 1284;
    state.weather = 'Festival';
    state.event = 'City Festival — everyone is out!';
    state.demand = { food: 1.5, fashion: 1.5, fun: 1.5 };
    state.ledger = [
      { day: 6, income: 9840, costs: 1410, profit: 8430 },
      { day: 7, income: 11230, costs: 1410, profit: 9820 },
      { day: 8, income: 8930, costs: 1410, profit: 7520 },
      { day: 9, income: 12780, costs: 1660, profit: 11120 },
      { day: 10, income: 10540, costs: 1660, profit: 8880 },
      { day: 11, income: 13120, costs: 1660, profit: 11460 },
    ];
    state.monthIncome = 66440; state.monthCosts = 9210;
    state.log = [
      'Mia spent $44 at 🎬 Cinema 🤩',
      'Leo spent $31 at 🕹️ Arcade 🙂',
      'Zoe spent $52 at 👗 Fashion Boutique 🤩',
      'Max spent $18 at 🍔 Food Court 🙂',
      'Ruby spent $39 at 🧸 Toy Store 🤩',
      'Sam spent $12 at 📚 Book Café 🙂',
    ];
    // Pre-place a crowd of shoppers mid-visit so the cover is alive at once.
    for (let i = 0; i < 26; i++) {
      const slotIndex = i % 8;
      const col = slotIndex % 4, row = Math.floor(slotIndex / 4);
      state.customers.push({
        name: 'Guest', color: ['#e64980', '#1971c2', '#2f9e44', '#f08c00'][i % 4],
        x: 150 + col * 185 + 20 + ((i * 37) % 120),
        y: 90 + row * 145 + 40 + ((i * 23) % 70),
        tx: 0, ty: 0, speed: 0.8, state: 'shopping',
        timer: 60 + (i % 5) * 30, spent: 0, mood: '😊',
      });
    }
    for (let i = 0; i < 14; i++) {
      state.coins.push({ x: 300 + (i * 53) % 500, y: 120 + (i * 31) % 300, vx: 0.4, vy: -1.2, life: 40 });
    }
  };

  if (shot === 'titlecover') { rich(state); return 'titlecover'; }
  if (shot === 'build') {
    // Half-built mall so the build menu + empty slots both read.
    const layout = [['food', 1], ['fashion', 1], ['cinema', 1], ['arcade', 2]];
    layout.forEach(([type, level], i) => { state.slots[i] = { type, level }; });
    state.staff = { cleaners: 1, security: 1, marketers: 1 };
    state.money = 42300; state.day = 4; state.minutes = 11 * 60;
    state.visitorsToday = 96; state.visitorsTotal = 410; state.coinsCollected = 210;
    state.selectedShop = 'cinema';
    state.ledger = [
      { day: 1, income: 2140, costs: 470, profit: 1670 },
      { day: 2, income: 3890, costs: 470, profit: 3420 },
      { day: 3, income: 5120, costs: 720, profit: 4400 },
    ];
    return 'build';
  }
  if (shot === 'staff') { rich(state); return 'staff'; }
  if (shot === 'end') {
    rich(state);
    state.money = 912000;
    state.over = true; state.won = true;
    return 'end';
  }
  // Default: demo=1 or shot=mobile/cover -> the full rich mall.
  rich(state);
  state.demo = true;
  return shot === 'mobile' ? 'mobile' : 'cover';
}

export function freshStateForShot(params) {
  const state = newGameState();
  const panel = applyDemoPreset(state, params);
  return { state, panel };
}
