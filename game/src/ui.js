// Mall Tycoon — ui: DOM panels, HUD, ledger table, toasts and modals.
// The canvas draws the mall; everything the player clicks in the panels lives here.
import { SHOP_TYPES, STAFF_TYPES, computeRatings, netWorth, starRating, propertyValue } from './state.js';
import { upgradeCost, shopDef, shopCount } from './shops.js';
import { monthlyReport } from './economy.js';

const $ = (id) => document.getElementById(id);
let toastTimer = null;

export function toast(msg) {
  const el = $('toast');
  el.textContent = msg;
  el.style.display = 'block';
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.style.display = 'none'; }, 3200);
}

// --- shop cards in the Build panel ---
export function buildShopCards(state, onPick) {
  const list = $('shop-list');
  list.innerHTML = '';
  for (const def of SHOP_TYPES) {
    const btn = document.createElement('button');
    btn.className = 'shop-card' + (state.selectedShop === def.id ? ' selected' : '');
    btn.innerHTML = `<span class="icon">${def.icon}</span>
      <span><span class="nm">${def.name}</span><br><span class="ds">${def.desc}<br>Rent $${def.rent.toLocaleString()}/day · ~$${Math.round(def.base * def.footfall).toLocaleString()} sales/day</span></span>
      <span class="cost">$${def.cost.toLocaleString()}</span>`;
    btn.addEventListener('click', () => onPick(def.id));
    list.appendChild(btn);
  }
  $('build-note').textContent = state.selectedShop
    ? `Selected: ${shopDef(state.selectedShop).name} ($${shopDef(state.selectedShop).cost.toLocaleString()}) — now click an empty slot on the plot.`
    : 'Selected: none — click a shop card first.';
}

// --- upgrade box: shows the clicked shop with its upgrade button ---
export function renderUpgradeBox(state, onUpgrade) {
  const box = $('upgrade-box');
  const slot = state.selectedSlot != null ? state.slots[state.selectedSlot] : null;
  if (!slot) {
    box.innerHTML = '<p class="sub">Click one of your shops on the plot to upgrade it here.</p>';
    return;
  }
  const def = shopDef(slot.type);
  const cost = upgradeCost(slot);
  box.innerHTML = `<div class="staff-row"><span class="icon">${def.icon}</span>
    <span><span class="nm">${def.name} — Level ${slot.level}</span><br>
    <span class="ds">Slot ${state.selectedSlot + 1} · value $${(def.cost * 0.8 * (1 + 0.5 * (slot.level - 1))).toLocaleString().replace(/\.0+$/, '')}</span></span></div>
    ${slot.level >= 3
      ? '<p class="sub">★★★ Fully upgraded — this shop is at its best.</p>'
      : `<button class="big-btn" id="btn-upgrade">⬆️ Upgrade to Level ${slot.level + 1} — $${cost.toLocaleString()}</button>`}`;
  const btn = $('btn-upgrade');
  if (btn) btn.addEventListener('click', onUpgrade);
}

// --- staff panel ---
export function renderStaff(state, onHire, onFire) {
  const list = $('staff-list');
  list.innerHTML = '';
  for (const t of STAFF_TYPES) {
    const n = state.staff[t.id];
    const row = document.createElement('div');
    row.className = 'staff-row';
    row.innerHTML = `<span class="icon">${t.name.split(' ')[0]}</span>
      <span><span class="nm">${t.name} × ${n}</span><br><span class="ds">${t.desc} Wage $${t.wage}/day each.</span></span>
      <button data-act="hire">+ Hire $${t.wage}</button>
      <button data-act="fire" ${n === 0 ? 'disabled' : ''}>− Fire</button>`;
    row.querySelector('[data-act="hire"]').addEventListener('click', () => onHire(t.id));
    row.querySelector('[data-act="fire"]').addEventListener('click', () => onFire(t.id));
    list.appendChild(row);
  }
  const r = computeRatings(state);
  setMeter('sat', r.sat); setMeter('clean', r.clean); setMeter('safe', r.safe); setMeter('buzz', r.buzz);
  $('customer-feed').innerHTML = state.log.length
    ? state.log.map((l) => `• ${l}`).join('<br>')
    : 'No customers yet — build a shop and they will come…';
}

function setMeter(key, v) {
  $(`meter-${key}`).style.width = `${v}%`;
  $(`${key}-val`).textContent = `${v}%`;
}

// --- HUD + finance + ledger ---
export function renderHud(state) {
  $('money').textContent = Math.round(state.money).toLocaleString();
  $('day').textContent = state.day;
  const hh = String(Math.floor(state.minutes / 60)).padStart(2, '0');
  const mm = String(state.minutes % 60).padStart(2, '0');
  $('clock').textContent = `${hh}:${mm}`;
  $('worth').textContent = Math.round(netWorth(state)).toLocaleString();
  const stars = starRating(state);
  $('stars').textContent = '★'.repeat(stars) + '☆'.repeat(5 - stars);
  $('visitors').textContent = state.visitorsToday;
  $('weather').textContent = state.weather;
  $('event').textContent = state.event;
  $('btn-speed').textContent = state.paused ? '▶ Play' : '⏸ Pause';

  const today = state.ledger[state.ledger.length - 1];
  $('strip-income').textContent = `$${(today?.income ?? 0).toLocaleString()}`;
  $('strip-costs').textContent = `$${(today?.costs ?? 0).toLocaleString()}`;
  $('strip-profit').textContent = `$${(today?.profit ?? 0).toLocaleString()}`;
  $('strip-coins').textContent = state.coinsCollected;
  $('strip-progress').textContent = `${Math.min(100, Math.round((netWorth(state) / 1000000) * 100))}%`;
}

export function renderFinance(state) {
  $('fin-cash').textContent = `$${Math.round(state.money).toLocaleString()}`;
  $('fin-prop').textContent = `$${propertyValue(state).toLocaleString()}`;
  $('fin-loan').textContent = `$${(state.loan || 0).toLocaleString()}`;
  $('fin-worth').textContent = `$${Math.round(netWorth(state)).toLocaleString()}`;
  const today = state.ledger[state.ledger.length - 1];
  $('fin-daily').textContent = today ? `${today.profit >= 0 ? '+' : ''}$${today.profit.toLocaleString()}` : '+$0';
}

export function renderLedger(state) {
  const body = $('ledger-body');
  body.innerHTML = '';
  for (const row of state.ledger.slice(-10).reverse()) {
    const tr = document.createElement('tr');
    tr.innerHTML = `<td>Day ${row.day}</td><td>$${row.income.toLocaleString()}</td><td>$${row.costs.toLocaleString()}</td><td style="color:${row.profit >= 0 ? '#2f9e44' : '#e03131'};font-weight:700">${row.profit >= 0 ? '+' : ''}$${row.profit.toLocaleString()}</td>`;
    body.appendChild(tr);
  }
  if (!state.ledger.length) body.innerHTML = '<tr><td colspan="4">No days settled yet — press Next Day or let time run.</td></tr>';
  $('ledger-month').textContent = `${state.monthIncome - state.monthCosts >= 0 ? '+' : ''}$${(state.monthIncome - state.monthCosts).toLocaleString()}`;
}

export function renderGoals(state) {
  const worth = netWorth(state);
  const stars = starRating(state);
  const shops = shopCount(state);
  setGoal('goal-worth', worth >= 1000000, `$${Math.round(worth).toLocaleString()} / $1,000,000`);
  setGoal('goal-stars', stars >= 5, `${stars} / 5 stars`);
  setGoal('goal-shops', shops >= 10, `${shops} / 10 shops`);
  setGoal('goal-visitors', state.visitorsTotal >= 5000, `${state.visitorsTotal.toLocaleString()} / 5,000`);
}

function setGoal(id, done, progress) {
  const el = $(id);
  el.classList.toggle('done', done);
  el.querySelector('.goal-state').textContent = done ? '✅ DONE' : progress;
}

// --- panel switching (side nav) ---
export function showPanel(name) {
  document.querySelectorAll('.nav-btn').forEach((b) => b.classList.toggle('active', b.dataset.panel === name));
  document.querySelectorAll('.panel').forEach((p) => p.classList.toggle('active', p.id === `panel-${name}`));
}

// --- end screen + monthly report ---
export function showEnd(state) {
  const end = $('end-screen');
  $('end-title').textContent = state.won ? '🏆 YOU WIN — MALL MAGNATE!' : '💸 BANKRUPT — GAME OVER';
  $('end-text').textContent = state.won
    ? 'Your mall hit $1,000,000 net worth (or 5 stars)! Shoppers queue around the block and the till never stops.'
    : 'The bank foreclosed — cash fell below −$10,000. A bad month you could have avoided: watch the ledger, staff up, and borrow less.';
  $('end-stats').innerHTML = `📅 Days played: <b>${state.day}</b><br>🏪 Shops open: <b>${shopCount(state)}</b><br>🚶 Total visitors: <b>${state.visitorsTotal.toLocaleString()}</b><br>💰 Final net worth: <b>$${Math.round(netWorth(state)).toLocaleString()}</b><br>⭐ Mall rating: <b>${starRating(state)} / 5</b>`;
  end.classList.remove('hidden');
}

export function showReport(state) {
  const r = monthlyReport(state);
  $('report-body').innerHTML = `Last ${r.rows.length} day(s): income <b>$${r.income.toLocaleString()}</b> · costs <b>$${r.costs.toLocaleString()}</b> · profit <b style="color:${r.profit >= 0 ? '#2f9e44' : '#e03131'}">${r.profit >= 0 ? '+' : ''}$${r.profit.toLocaleString()}</b><br>
    Best day: Day ${r.best?.day ?? '—'} (+$${(r.best?.profit ?? 0).toLocaleString()}) · Worst day: Day ${r.worst?.day ?? '—'} (${(r.worst?.profit ?? 0).toLocaleString()})<br><br>${r.verdict}`;
  $('report-modal').classList.remove('hidden');
}
