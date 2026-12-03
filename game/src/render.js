// Mall Tycoon — render: draws the whole mall plot on one canvas.
// Grass, paths, 12 buildable slots (4×3), distinct shop silhouettes, walkers, coins, till.
import { shopDef } from './shops.js';
import { computeRatings } from './state.js';

export const SLOT_W = 165, SLOT_H = 125;
export const SLOT_X0 = 150, SLOT_Y0 = 90, SLOT_DX = 185, SLOT_DY = 145;

// Slot rectangle on the canvas (canvas is 880×560).
export function slotRect(i) {
  const col = i % 4, row = Math.floor(i / 4);
  return { x: SLOT_X0 + col * SLOT_DX, y: SLOT_Y0 + row * SLOT_DY, w: SLOT_W, h: SLOT_H };
}

// Which slot (if any) sits under canvas point (x, y)?
export function slotAt(x, y) {
  for (let i = 0; i < 12; i++) {
    const r = slotRect(i);
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return i;
  }
  return -1;
}

export function drawMall(ctx, state) {
  const W = 880, H = 560;
  // --- ground ---
  ctx.fillStyle = '#8fd35f';
  ctx.fillRect(0, 0, W, H);
  // plaza paths
  ctx.fillStyle = '#e9d8a6';
  ctx.fillRect(0, 60, W, 18);
  ctx.fillRect(130, 0, 18, H);
  ctx.fillRect(0, 520, W, 40);
  // entrance
  ctx.fillStyle = '#6c757d';
  ctx.fillRect(330, 528, 220, 32);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('🚪 MAIN ENTRANCE — customers walk in here', 440, 549);

  // --- mall sign ---
  ctx.fillStyle = '#2b3a67';
  ctx.fillRect(280, 8, 320, 44);
  ctx.fillStyle = '#ffd76a';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('🛍️ MALL TYCOON', 440, 38);

  // --- slots ---
  for (let i = 0; i < 12; i++) {
    const r = slotRect(i);
    const slot = state.slots[i];
    if (!slot) {
      // Empty buildable slot: dashed outline + sign.
      ctx.setLineDash([8, 6]);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.strokeRect(r.x, r.y, r.w, r.h);
      ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.fillRect(r.x, r.y, r.w, r.h);
      ctx.fillStyle = '#2b3a67';
      ctx.font = 'bold 26px sans-serif';
      ctx.fillText('＋', r.x + r.w / 2, r.y + 52);
      ctx.font = 'bold 13px sans-serif';
      ctx.fillText('EMPTY SLOT', r.x + r.w / 2, r.y + 76);
      ctx.font = '12px sans-serif';
      ctx.fillText('click to build', r.x + r.w / 2, r.y + 96);
      if (state.selectedSlot === i) {
        ctx.strokeStyle = '#f08c00';
        ctx.lineWidth = 5;
        ctx.strokeRect(r.x - 3, r.y - 3, r.w + 6, r.h + 6);
      }
    } else {
      drawShop(ctx, state, i, r, slot);
    }
  }

  // --- walkers ---
  for (const c of state.customers) drawCustomer(ctx, c);

  // --- flying coins ---
  for (const coin of state.coins) {
    ctx.fillStyle = '#ffd43b';
    ctx.strokeStyle = '#f08c00';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(coin.x, coin.y, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#a86e00';
    ctx.font = 'bold 8px sans-serif';
    ctx.fillText('$', coin.x, coin.y + 3);
  }

  // --- till (top-right): coins fly here ---
  ctx.fillStyle = '#343a40';
  ctx.fillRect(742, 8, 130, 44);
  ctx.fillStyle = '#ffd76a';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText('💰 TILL', 807, 26);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 12px sans-serif';
  ctx.fillText(`$${Math.round(state.money).toLocaleString()}`, 807, 43);

  // --- weather banner (bottom-left of plot) ---
  const ratings = computeRatings(state);
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  ctx.fillRect(8, 470, 250, 44);
  ctx.fillStyle = '#fff';
  ctx.font = '13px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`😊 ${ratings.sat}%  🧹 ${ratings.clean}%  🛡️ ${ratings.safe}%  📣 ${ratings.buzz}%`, 16, 489);
  ctx.fillText(`🚶 ${state.visitorsToday} visitors today · ${state.customers.length} in mall now`, 16, 506);
  ctx.textAlign = 'center';
}

function drawShop(ctx, state, i, r, slot) {
  const def = shopDef(slot.type);
  // Building body: distinct silhouette per type (roof shape + colour).
  ctx.fillStyle = def.color;
  ctx.fillRect(r.x, r.y + 22, r.w, r.h - 22);
  ctx.fillStyle = '#fff';
  ctx.fillRect(r.x, r.y + 22, r.w, 6); // awning stripe
  // Roof by category: food = flat + sign, fashion = pitched, fun = dome/arched.
  ctx.fillStyle = def.color;
  if (def.cat === 'fashion') {
    ctx.beginPath();
    ctx.moveTo(r.x, r.y + 24); ctx.lineTo(r.x + r.w / 2, r.y - 2); ctx.lineTo(r.x + r.w, r.y + 24);
    ctx.closePath(); ctx.fill();
  } else if (def.cat === 'fun') {
    ctx.beginPath();
    ctx.arc(r.x + r.w / 2, r.y + 24, r.w / 2, Math.PI, 0);
    ctx.closePath(); ctx.fill();
  } else {
    ctx.fillRect(r.x, r.y + 4, r.w, 20);
  }
  // Door + windows
  ctx.fillStyle = '#495057';
  ctx.fillRect(r.x + r.w / 2 - 14, r.y + r.h - 34, 28, 34);
  ctx.fillStyle = '#bde0fe';
  ctx.fillRect(r.x + 10, r.y + 52, 34, 26);
  ctx.fillRect(r.x + r.w - 44, r.y + 52, 34, 26);
  // Icon + name
  ctx.font = '30px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(def.icon, r.x + r.w / 2, r.y + 50);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 12px sans-serif';
  ctx.fillText(def.name.replace(/^[^\s]+\s/, ''), r.x + r.w / 2, r.y + r.h - 40);
  // Level stars
  ctx.fillStyle = '#ffd76a';
  ctx.font = '13px sans-serif';
  ctx.fillText('★'.repeat(slot.level) + '☆'.repeat(3 - slot.level), r.x + r.w / 2, r.y + r.h - 6);
  if (state.selectedSlot === i) {
    ctx.strokeStyle = '#f08c00';
    ctx.lineWidth = 5;
    ctx.strokeRect(r.x - 3, r.y - 3, r.w + 6, r.h + 6);
  }
}

function drawCustomer(ctx, c) {
  // Simple walker: head, body, legs implied by a bobbing dot pair.
  const bob = c.state === 'walking' ? Math.sin(Date.now() / 90 + c.x) * 2 : 0;
  ctx.fillStyle = c.color;
  ctx.beginPath();
  ctx.arc(c.x, c.y - 10 + bob, 7, 0, Math.PI * 2);
  ctx.fill(); // head
  ctx.fillStyle = '#ffd8a8';
  ctx.beginPath();
  ctx.arc(c.x, c.y - 10 + bob, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = c.color;
  ctx.fillRect(c.x - 6, c.y - 4 + bob, 12, 14); // body
  ctx.fillStyle = '#343a40';
  ctx.fillRect(c.x - 6, c.y + 10 + bob, 4, 8);
  ctx.fillRect(c.x + 2, c.y + 10 + bob, 4, 8);
  if (c.state === 'shopping') {
    ctx.font = '13px sans-serif';
    ctx.fillText(c.mood, c.x, c.y - 22);
  }
}
