// Galleria — main: boot, game loop, clock, mouse + keyboard input, sound blips.
// One rAF loop: advances the mall clock, spawns shoppers, steps customers/coins, draws.
import { newGameState, SHOP_TYPES } from './state.js';
import { buildShop, upgradeShop, dailyFootfall, shopCount } from './shops.js';
import { settleDay, borrowLoan, repayLoan, checkEnd } from './economy.js';
import { spawnCustomer, stepCustomers, stepCoins } from './customers.js';
import { drawMall, slotAt } from './render.js';
import { toast, buildShopCards, renderUpgradeBox, renderStaff, renderHud, renderFinance, renderLedger, renderGoals, showPanel, showEnd, showReport } from './ui.js';
import { freshStateForShot } from './demo.js';

const canvas = document.getElementById('mall');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);

let { state, panel } = freshStateForShot(params);
let audioCtx = null;
let lastTick = performance.now();
let spawnTimer = 0;
let clockAcc = 0;

function beep(freq = 880, dur = 0.07) {
  if (!state.sound) return;
  try {
    audioCtx ??= new (window.AudioContext || window.webkitAudioContext)();
    const o = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    o.frequency.value = freq;
    o.connect(g); g.connect(audioCtx.destination);
    g.gain.setValueAtTime(0.08, audioCtx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
    o.start(); o.stop(audioCtx.currentTime + dur);
  } catch { /* sound is a garnish; never break the game */ }
}

function refreshAll() {
  buildShopCards(state, pickShop);
  renderUpgradeBox(state, doUpgrade);
  renderStaff(state, hireStaff, fireStaff);
  renderHud(state);
  renderFinance(state);
  renderLedger(state);
  renderGoals(state);
}

function pickShop(id) {
  state.selectedShop = id;
  beep(660);
  refreshAll();
}

function doUpgrade() {
  const msg = upgradeShop(state, state.selectedSlot);
  toast(msg);
  beep(msg.includes('upgraded') ? 990 : 220, 0.12);
  refreshAll();
}

function hireStaff(id) {
  const wage = { cleaners: 120, security: 150, marketers: 200 }[id];
  state.staff[id] += 1;
  toast(`Hired a ${id.slice(0, -1)}! Wages +$${wage}/day — expect happier customers.`);
  beep(780);
  refreshAll();
}

function fireStaff(id) {
  if (state.staff[id] <= 0) return;
  state.staff[id] -= 1;
  toast(`Let a ${id.slice(0, -1)} go. Wages down — but ratings may dip.`);
  refreshAll();
}

// --- plot clicks: build into empty slots, select built shops ---
canvas.addEventListener('click', (ev) => {
  if (!state.started || state.over) return;
  const rect = canvas.getBoundingClientRect();
  const x = ((ev.clientX - rect.left) / rect.width) * 880;
  const y = ((ev.clientY - rect.top) / rect.height) * 560;
  const slot = slotAt(x, y);
  if (slot < 0) return;
  state.selectedSlot = slot;
  if (!state.slots[slot]) {
    if (!state.selectedShop) {
      toast('Pick a shop in the Build panel first, then click this slot.');
      showPanel('build');
    } else {
      toast(buildShop(state, slot, state.selectedShop));
      beep(990, 0.12);
    }
  } else {
    showPanel('build');
    toast(`Slot ${slot + 1}: ${state.slots[slot].type} — upgrade it in the Build panel.`);
  }
  refreshAll();
});

// --- top buttons ---
document.getElementById('btn-speed').addEventListener('click', () => { state.paused = !state.paused; refreshAll(); });
document.getElementById('btn-nextday').addEventListener('click', () => {
  if (!state.started || state.over) return;
  const r = settleDay(state);
  toast(`Day ${r.day ?? state.day - 1} closed: income $${r.income.toLocaleString()} − costs $${r.costs.toLocaleString()} = ${r.profit >= 0 ? '+' : ''}$${r.profit.toLocaleString()}.`);
  beep(r.profit >= 0 ? 880 : 220, 0.15);
  afterDay();
});
document.getElementById('btn-sound').addEventListener('click', (ev) => {
  state.sound = !state.sound;
  ev.target.textContent = state.sound ? '🔊 Sound' : '🔇 Muted';
});
document.getElementById('btn-loan').addEventListener('click', () => { toast(borrowLoan(state)); refreshAll(); });
document.getElementById('btn-repay').addEventListener('click', () => { toast(repayLoan(state)); refreshAll(); });
document.getElementById('btn-report').addEventListener('click', () => showReport(state));
document.getElementById('btn-close-report').addEventListener('click', () => document.getElementById('report-modal').classList.add('hidden'));
document.getElementById('btn-restart').addEventListener('click', () => location.reload());
document.getElementById('btn-again').addEventListener('click', () => location.reload());

// --- side nav ---
document.querySelectorAll('.nav-btn').forEach((b) => b.addEventListener('click', () => showPanel(b.dataset.panel)));

// --- title screen ---
document.getElementById('btn-start').addEventListener('click', () => {
  state.started = true;
  document.getElementById('title-screen').classList.add('hidden');
  toast('Welcome, boss! Build your first shop — the Book Café is cheapest.');
  beep(990, 0.15);
});
document.getElementById('btn-demo').addEventListener('click', () => {
  state.started = true;
  state.demo = true;
  document.getElementById('title-screen').classList.add('hidden');
  toast('🎬 Demo mall running — watch the crowds, coins and ledger. Click anything to take over!');
  beep(990, 0.15);
});

// --- keyboard: B/S/F/L/G panels, Space pause, N next day ---
document.addEventListener('keydown', (ev) => {
  if (!state.started) { if (ev.key === 'Enter') document.getElementById('btn-start').click(); return; }
  const k = ev.key.toLowerCase();
  if (k === 'b') showPanel('build');
  else if (k === 's') showPanel('staff');
  else if (k === 'f') showPanel('finance');
  else if (k === 'l') showPanel('ledger');
  else if (k === 'g') showPanel('goals');
  else if (k === ' ') { ev.preventDefault(); state.paused = !state.paused; refreshAll(); }
  else if (k === 'n') document.getElementById('btn-nextday').click();
});

function afterDay() {
  refreshAll();
  if (state.over) showEnd(state);
}

// --- demo autopilot: keeps a rich mall busy even without clicks ---
function autopilot(dt) {
  if (!state.demo || state.over) return;
  // Auto-build a new shop every ~25s until the mall is full, auto-hire staff.
  if (shopCount(state) < 10 && Math.random() < dt * 0.004) {
    const empty = state.slots.findIndex((s) => !s);
    if (empty >= 0) {
      const affordable = SHOP_TYPES.filter((t) => t.cost <= state.money);
      if (affordable.length) {
        const t = affordable[Math.floor(Math.random() * affordable.length)];
        buildShop(state, empty, t.id);
        refreshAll();
      }
    }
  }
  if (Math.random() < dt * 0.002 && state.staff.cleaners + state.staff.security + state.staff.marketers < 8) {
    const ids = ['cleaners', 'security', 'marketers'];
    state.staff[ids[Math.floor(Math.random() * 3)]] += 1;
    refreshAll();
  }
}

// --- main loop ---
function loop(now) {
  const dt = Math.min(50, now - lastTick);
  lastTick = now;
  if (state.started && !state.paused && !state.over) {
    // Mall clock: 1 real second = 6 game minutes; day ends at 22:00.
    clockAcc += dt;
    if (clockAcc >= 1000) {
      clockAcc -= 1000;
      state.minutes += 6;
      if (state.minutes >= 22 * 60) {
        const r = settleDay(state);
        toast(`Day ${state.day - 1} closed: profit ${r.profit >= 0 ? '+' : ''}$${r.profit.toLocaleString()}.`);
        afterDay();
      }
    }
    // Spawn shoppers toward open shops, paced by footfall.
    spawnTimer += dt;
    const target = Math.min(30, Math.max(2, Math.round(dailyFootfall(state) / 12)));
    if (spawnTimer > 900 && state.customers.length < target) {
      spawnTimer = 0;
      const open = state.slots.map((s, i) => (s ? i : -1)).filter((i) => i >= 0);
      if (open.length) spawnCustomer(state, open[Math.floor(Math.random() * open.length)]);
    }
    autopilot(dt);
    stepCustomers(state, dt / 16);
    stepCoins(state);
    checkEnd(state);
    if (state.over) showEnd(state);
  }
  drawMall(ctx, state);
  // HUD clock + counters update live without a full panel rebuild.
  renderHud(state);
  requestAnimationFrame(loop);
}

// --- boot: apply the shot preset, then start ---
(function boot() {
  // In a screenshot preset the DOM plot hint would cover the entrance bar:
  // hide it so the frame stays clean. Normal play keeps the hint.
  if (panel) document.getElementById('plot-hint').classList.add('hidden');
  if (panel === 'title') {
    // Title screen over an empty plot; game not started.
  } else if (panel === 'titlecover') {
    // Title screen over the busy demo mall (cover shot): sheer backdrop so the
    // mall, HUD, shops, customers and ledger strip all still read through.
    document.getElementById('title-screen').classList.add('sheer');
    showPanel('ledger');
  } else if (panel === 'build') {
    state.started = true;
    document.getElementById('title-screen').classList.add('hidden');
    showPanel('build');
  } else if (panel === 'staff') {
    state.started = true;
    document.getElementById('title-screen').classList.add('hidden');
    showPanel('staff');
    // Ledger strip reads from the ledger; staff panel shows the crowd.
  } else if (panel === 'end') {
    state.started = true;
    document.getElementById('title-screen').classList.add('hidden');
    showPanel('ledger');
    showEnd(state);
  } else if (panel === 'cover' || panel === 'mobile') {
    state.started = true;
    document.getElementById('title-screen').classList.add('hidden');
    showPanel(panel === 'mobile' ? 'finance' : 'ledger');
  }
  refreshAll();
  requestAnimationFrame(loop);
})();
