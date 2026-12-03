// Galleria — customers: walkers who enter, visit a shop, pay, and leave coins.
// Pure canvas entities: position, target shop, wallet, mood. No DOM needed per walker.
import { shopDef } from './shops.js';

const NAMES = ['Mia', 'Leo', 'Zoe', 'Max', 'Lily', 'Noah', 'Ava', 'Eli', 'Ruby', 'Sam', 'Ivy', 'Omar', 'Nina', 'Kai', 'Ella', 'Ben'];
const COLORS = ['#e64980', '#1971c2', '#2f9e44', '#f08c00', '#862e9c', '#0b7285', '#c2255c', '#5f3dc4'];

export function spawnCustomer(state, slotIndex) {
  const slot = state.slots[slotIndex];
  const name = NAMES[Math.floor(Math.random() * NAMES.length)];
  const c = {
    name,
    color: COLORS[Math.floor(Math.random() * COLORS.length)],
    x: 20 + Math.random() * 60,
    y: 470 + Math.random() * 40,
    tx: 0, ty: 0, // target (set by assignTarget)
    speed: 0.6 + Math.random() * 0.9,
    state: 'walking', // walking | shopping | leaving | done
    timer: 0,
    spent: 0,
    mood: '😐',
  };
  assignTarget(state, c, slotIndex);
  state.customers.push(c);
  return c;
}

export function assignTarget(state, c, slotIndex) {
  // Walk to the shop's door, on the canvas plot coordinates (see render.js layout).
  const col = slotIndex % 4;
  const row = Math.floor(slotIndex / 4);
  c.tx = 150 + col * 185 + 70;
  c.ty = 90 + row * 145 + 118;
}

// One simulation step: move walkers, finish shopping trips, spawn coins on payment.
export function stepCustomers(state, dt) {
  const arrivals = [];
  for (const c of state.customers) {
    if (c.state === 'walking') {
      const dx = c.tx - c.x, dy = c.ty - c.y;
      const d = Math.hypot(dx, dy);
      if (d < 4) {
        c.state = 'shopping';
        c.timer = 40 + Math.random() * 80;
        c.mood = '😊';
      } else {
        c.x += (dx / d) * c.speed * dt;
        c.y += (dy / d) * c.speed * dt;
      }
    } else if (c.state === 'shopping') {
      c.timer -= dt;
      if (c.timer <= 0) {
        // Pay up: a small sale lands in the till, coins fly.
        const sale = Math.round(8 + Math.random() * 42);
        c.spent = sale;
        state.money += sale;
        state.coinsCollected += 1;
        state.visitorsToday += 1;
        state.visitorsTotal += 1;
        spawnCoinBurst(state, c.x, c.y, sale);
        const shopName = currentShopName(state, c);
        state.log.unshift(`${c.name} spent $${sale} at ${shopName} ${c.mood}`);
        if (state.log.length > 6) state.log.pop();
        c.state = 'leaving';
        c.tx = 40; c.ty = 520;
        c.mood = sale > 30 ? '🤩' : '🙂';
        arrivals.push(c);
      }
    } else if (c.state === 'leaving') {
      const dx = c.tx - c.x, dy = c.ty - c.y;
      const d = Math.hypot(dx, dy);
      if (d < 6) c.state = 'done';
      else { c.x += (dx / d) * c.speed * dt; c.y += (dy / d) * c.speed * dt; }
    }
  }
  state.customers = state.customers.filter((c) => c.state !== 'done');
  // Cap the crowd so the canvas stays readable.
  if (state.customers.length > 46) state.customers.splice(0, state.customers.length - 46);
  return arrivals;
}

export function currentShopName(state, c) {
  // Nearest built shop to the customer.
  let best = null, bestD = 1e9;
  state.slots.forEach((s, i) => {
    if (!s) return;
    const col = i % 4, row = Math.floor(i / 4);
    const x = 150 + col * 185 + 70, y = 90 + row * 145 + 118;
    const d = Math.hypot(x - c.x, y - c.y);
    if (d < bestD) { bestD = d; best = shopDef(s.type).name; }
  });
  return best || 'the mall';
}

export function spawnCoinBurst(state, x, y, amt = 0) {
  for (let i = 0; i < 4; i++) {
    state.coins.push({
      x, y,
      vx: (Math.random() - 0.5) * 2.4,
      vy: -1.5 - Math.random() * 1.6,
      life: 46,
      amt: i === 0 ? amt : 0, // one labelled coin per sale; the rest are sparkle
    });
  }
}

// Coins fly up toward the till (top-right of the canvas) then fade.
// Floating demo coins (float: true) stay put so the cover shot keeps its coin pops.
export function stepCoins(state) {
  for (const coin of state.coins) {
    if (coin.float) continue;
    coin.x += coin.vx;
    coin.y += coin.vy;
    coin.vy += 0.06;
    coin.life -= 1;
  }
  state.coins = state.coins.filter((c) => c.life > 0 || c.float);
}
