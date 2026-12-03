// Galleria — render: draws the whole mall plot on one canvas.
// Warm cream / terracotta / teal palette, tiled plaza, distinct shop silhouettes,
// big walkers, big coin pops with readable +$ values.
import { shopDef } from './shops.js';
import { computeRatings } from './state.js';

export const SLOT_W = 165, SLOT_H = 125;
export const SLOT_X0 = 150, SLOT_Y0 = 90, SLOT_DX = 185, SLOT_DY = 145;

// Per-type look: body colour comes from the catalogue (state.js); roof shape,
// trim and signage are distinct per type so no two shops share a silhouette.
const STYLE = {
  food:    { roof: 'flat',     roofColor: '#a83c22', sign: 'FOOD COURT', awning: true },
  fashion: { roof: 'steep',    roofColor: '#7d3c4c', sign: 'FASHION',    awning: false },
  cinema:  { roof: 'dome',     roofColor: '#0b4f4a', sign: 'CINEMA',     awning: false, marquee: '★ NOW SHOWING ★' },
  arcade:  { roof: 'sawtooth', roofColor: '#b45309', sign: 'ARCADE',     awning: false },
  toys:    { roof: 'gable',    roofColor: '#a34a63', sign: 'TOY STORE',  awning: false, bunting: true },
  books:   { roof: 'pitched',  roofColor: '#556b4f', sign: 'BOOK CAFÉ',  awning: false },
};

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

function rr(ctx, x, y, w, h, r) {
  // Rounded rect (plain rect fallback for very old canvases).
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(x, y, w, h, r);
  else ctx.rect(x, y, w, h);
}

export function drawMall(ctx, state) {
  const W = 880, H = 560;
  ctx.textAlign = 'center';
  // --- ground: warm cream plaza tiles ---
  ctx.fillStyle = '#f3e2bb';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#ecd7a4';
  for (let ty = 0; ty < H; ty += 44) {
    for (let tx = (ty / 44 % 2 ? 0 : 22); tx < W; tx += 44) {
      ctx.fillRect(tx, ty, 42, 42);
    }
  }
  // --- terracotta paths ---
  ctx.fillStyle = '#e07856';
  ctx.fillRect(0, 60, W, 18);
  ctx.fillRect(130, 0, 18, H);
  ctx.fillRect(0, 520, W, 40);
  ctx.fillStyle = '#c25e3f';
  ctx.fillRect(0, 60, W, 2);
  ctx.fillRect(0, 76, W, 2);
  ctx.fillRect(130, 0, 2, H);
  ctx.fillRect(146, 0, 2, H);
  // --- planters along the paths (kept clear of shops, sign and till) ---
  for (const [px, py] of [[52, 69], [716, 69], [60, 200], [60, 420], [290, 540], [828, 540]]) {
    ctx.fillStyle = '#b4552d';
    ctx.beginPath(); ctx.arc(px, py, 11, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#7d9b76';
    ctx.beginPath(); ctx.arc(px, py - 4, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#a3b18a';
    ctx.beginPath(); ctx.arc(px - 3, py - 7, 4, 0, Math.PI * 2); ctx.fill();
  }
  // --- entrance ---
  ctx.fillStyle = '#0f766e';
  ctx.fillRect(330, 528, 220, 32);
  ctx.fillStyle = '#fff8e6';
  ctx.font = 'bold 16px sans-serif';
  ctx.fillText('🚪 MAIN ENTRANCE — walk in here', 440, 549);

  // --- mall sign (slim top banner, never a modal) ---
  ctx.fillStyle = '#0f766e';
  rr(ctx, 240, 6, 400, 50, 10); ctx.fill();
  ctx.strokeStyle = '#f7c948';
  ctx.lineWidth = 3;
  rr(ctx, 240, 6, 400, 50, 10); ctx.stroke();
  ctx.fillStyle = '#fff8e6';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText('🛍️ GALLERIA', 440, 32);
  ctx.fillStyle = '#f7c948';
  ctx.font = 'bold 11px sans-serif';
  ctx.fillText('★ BUILD A MALL EMPIRE ★', 440, 48);

  // --- slots ---
  for (let i = 0; i < 12; i++) {
    const r = slotRect(i);
    const slot = state.slots[i];
    if (!slot) {
      // Empty buildable slot: dashed outline + sign.
      ctx.setLineDash([8, 6]);
      ctx.strokeStyle = '#b45309';
      ctx.lineWidth = 3;
      ctx.strokeRect(r.x, r.y, r.w, r.h);
      ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.fillRect(r.x, r.y, r.w, r.h);
      ctx.fillStyle = '#134e4a';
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

  // --- flying coins with readable +$ values ---
  for (const coin of state.coins) {
    const bobY = coin.float ? Math.sin(Date.now() / 300 + coin.x) * 3 : 0;
    const y = coin.y + bobY;
    ctx.fillStyle = 'rgba(255,212,59,0.35)';
    ctx.beginPath();
    ctx.arc(coin.x, y, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd43b';
    ctx.strokeStyle = '#b45309';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(coin.x, y, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#7c2d12';
    ctx.font = 'bold 12px sans-serif';
    ctx.fillText('$', coin.x, y + 4);
    if (coin.amt) {
      ctx.font = 'bold 14px sans-serif';
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#5c3d00';
      ctx.strokeText(`+$${coin.amt}`, coin.x, y - 18);
      ctx.fillStyle = '#fff';
      ctx.fillText(`+$${coin.amt}`, coin.x, y - 18);
    }
  }

  // --- till (top-right): coins fly here ---
  ctx.fillStyle = '#134e4a';
  ctx.fillRect(742, 8, 130, 44);
  ctx.fillStyle = '#f7c948';
  ctx.font = 'bold 14px sans-serif';
  ctx.fillText('💰 TILL', 807, 26);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 18px sans-serif';
  ctx.fillText(`$${Math.round(state.money).toLocaleString()}`, 807, 45);

  // --- weather / crowd banner (bottom-left of plot, on the bottom path so it
  // never covers a shop name or an empty slot's text) ---
  const ratings = computeRatings(state);
  ctx.fillStyle = 'rgba(19,78,74,0.88)';
  ctx.fillRect(8, 512, 272, 44);
  ctx.fillStyle = '#fff8e6';
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`😊 ${ratings.sat}%  🧹 ${ratings.clean}%  🛡️ ${ratings.safe}%  📣 ${ratings.buzz}%`, 16, 530);
  ctx.fillText(`🚶 ${state.visitorsToday} visitors today · ${state.customers.length} in mall now`, 16, 550);
  ctx.textAlign = 'center';
}

function drawRoof(ctx, r, style) {
  const { roof, roofColor } = style;
  ctx.fillStyle = roofColor;
  if (roof === 'flat') {
    // Flat roof + chimney.
    ctx.fillRect(r.x, r.y + 4, r.w, 20);
    ctx.fillRect(r.x + r.w - 32, r.y - 6, 16, 14);
    ctx.fillStyle = '#ffe8cc';
    ctx.fillRect(r.x + r.w - 32, r.y - 6, 16, 4);
  } else if (roof === 'steep') {
    // Tall steep pitched roof + gold spire.
    ctx.beginPath();
    ctx.moveTo(r.x - 4, r.y + 24); ctx.lineTo(r.x + r.w / 2, r.y - 14); ctx.lineTo(r.x + r.w + 4, r.y + 24);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f7c948';
    ctx.fillRect(r.x + r.w / 2 - 2, r.y - 28, 4, 14);
    ctx.beginPath(); ctx.arc(r.x + r.w / 2, r.y - 30, 5, 0, Math.PI * 2); ctx.fill();
  } else if (roof === 'dome') {
    // Low arched dome (ellipse, so the top never pokes into the mall sign)
    // + lit marquee board.
    ctx.beginPath();
    ctx.ellipse(r.x + r.w / 2, r.y + 24, r.w / 2, 26, 0, Math.PI, 0);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#3d2b1f';
    rr(ctx, r.x + 14, r.y - 18, r.w - 28, 20, 6); ctx.fill();
    ctx.strokeStyle = '#f7c948';
    ctx.lineWidth = 2;
    rr(ctx, r.x + 14, r.y - 18, r.w - 28, 20, 6); ctx.stroke();
    ctx.fillStyle = '#f7c948';
    ctx.font = 'bold 11px sans-serif';
    ctx.fillText(style.marquee, r.x + r.w / 2, r.y - 4);
  } else if (roof === 'sawtooth') {
    // Zig-zag sawtooth roof + round neon sign.
    ctx.beginPath();
    ctx.moveTo(r.x, r.y + 24);
    for (let k = 0; k < 3; k++) {
      ctx.lineTo(r.x + (k * 2 + 1) * r.w / 6, r.y + 2);
      ctx.lineTo(r.x + (k * 2 + 2) * r.w / 6, r.y + 24);
    }
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f7c948';
    ctx.beginPath(); ctx.arc(r.x + r.w / 2, r.y - 8, 12, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#7c2d12';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(r.x + r.w / 2, r.y - 8, 12, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#7c2d12';
    ctx.font = 'bold 12px sans-serif';
    ctx.fillText('★', r.x + r.w / 2, r.y - 4);
  } else if (roof === 'gable') {
    // Low gable roof + round window + bunting flags.
    ctx.beginPath();
    ctx.moveTo(r.x, r.y + 24); ctx.lineTo(r.x + r.w / 2, r.y + 0); ctx.lineTo(r.x + r.w, r.y + 24);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff8e6';
    ctx.beginPath(); ctx.arc(r.x + r.w / 2, r.y + 14, 8, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#7c2d12';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(r.x + r.w / 2, r.y + 14, 8, 0, Math.PI * 2); ctx.stroke();
    if (style.bunting) {
      const cols = ['#e8590c', '#f7c948', '#0f766e', '#e64980'];
      for (let k = 0; k < 6; k++) {
        ctx.fillStyle = cols[k % 4];
        const bx = r.x + 8 + k * 26;
        ctx.beginPath();
        ctx.moveTo(bx, r.y + 26); ctx.lineTo(bx + 12, r.y + 26); ctx.lineTo(bx + 6, r.y + 36);
        ctx.closePath(); ctx.fill();
      }
    }
  } else {
    // Low pitched roof + wide chimney (books).
    ctx.beginPath();
    ctx.moveTo(r.x, r.y + 24); ctx.lineTo(r.x + r.w / 2, r.y + 6); ctx.lineTo(r.x + r.w, r.y + 24);
    ctx.closePath(); ctx.fill();
    ctx.fillRect(r.x + r.w - 38, r.y - 8, 18, 18);
    ctx.fillStyle = '#ffe8cc';
    ctx.fillRect(r.x + r.w - 38, r.y - 8, 18, 4);
  }
}

function drawShop(ctx, state, i, r, slot) {
  const def = shopDef(slot.type);
  const style = STYLE[slot.type] || STYLE.food;
  drawRoof(ctx, r, style);
  // Building body.
  ctx.fillStyle = def.color;
  ctx.fillRect(r.x, r.y + 22, r.w, r.h - 22);
  // Cream trim stripe under the roof.
  ctx.fillStyle = '#fff3e0';
  ctx.fillRect(r.x, r.y + 22, r.w, 5);
  // Striped awning for the food court.
  if (style.awning) {
    for (let k = 0; k < 6; k++) {
      ctx.fillStyle = k % 2 ? '#fff3e0' : def.color;
      ctx.fillRect(r.x + k * 28, r.y + 27, 28, 12);
    }
    ctx.fillStyle = '#fff3e0';
    for (let k = 0; k < 6; k++) {
      ctx.beginPath();
      ctx.arc(r.x + k * 28 + 14, r.y + 39, 7, 0, Math.PI);
      ctx.fill();
    }
  }
  // Name pill: dark plaque, cream bold text — legible when shrunk.
  ctx.font = 'bold 13px sans-serif';
  const label = style.sign;
  const tw = ctx.measureText(label).width;
  ctx.fillStyle = '#3d2b1f';
  rr(ctx, r.x + r.w / 2 - tw / 2 - 9, r.y + 44, tw + 18, 20, 9); ctx.fill();
  ctx.fillStyle = '#ffe8cc';
  ctx.fillText(label, r.x + r.w / 2, r.y + 58);
  // Icon + windows + door.
  ctx.font = '28px sans-serif';
  ctx.fillText(def.icon, r.x + r.w / 2, r.y + 88);
  ctx.fillStyle = '#fff';
  ctx.fillRect(r.x + 8, r.y + 66, 36, 24);
  ctx.fillRect(r.x + r.w - 44, r.y + 66, 36, 24);
  ctx.fillStyle = '#bde0fe';
  ctx.fillRect(r.x + 10, r.y + 68, 32, 20);
  ctx.fillRect(r.x + r.w - 42, r.y + 68, 32, 20);
  ctx.fillStyle = '#3d2b1f';
  ctx.fillRect(r.x + r.w / 2 - 15, r.y + r.h - 34, 30, 34);
  ctx.fillStyle = '#f7c948';
  ctx.beginPath(); ctx.arc(r.x + r.w / 2 + 9, r.y + r.h - 17, 3, 0, Math.PI * 2); ctx.fill();
  // Shading at the base.
  ctx.fillStyle = 'rgba(0,0,0,0.15)';
  ctx.fillRect(r.x, r.y + r.h - 8, r.w, 8);
  // Level stars (big, gold).
  ctx.fillStyle = '#ffd76a';
  ctx.font = 'bold 14px sans-serif';
  ctx.fillText('★'.repeat(slot.level) + '☆'.repeat(3 - slot.level), r.x + r.w / 2, r.y + r.h - 12);
  if (state.selectedSlot === i) {
    ctx.strokeStyle = '#f08c00';
    ctx.lineWidth = 5;
    ctx.strokeRect(r.x - 3, r.y - 3, r.w + 6, r.h + 6);
  }
}

function drawCustomer(ctx, c) {
  // Big walker (~48px tall): shadow, legs, body, arms, head + hair, shopping bag.
  const bob = c.state === 'walking' ? Math.sin(Date.now() / 90 + c.x) * 2 : 0;
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath();
  ctx.ellipse(c.x, c.y + 18, 11, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#343a40';
  ctx.fillRect(c.x - 8, c.y + 8 + bob, 6, 10);
  ctx.fillRect(c.x + 2, c.y + 8 + bob, 6, 10);
  ctx.fillStyle = c.color;
  ctx.fillRect(c.x - 13, c.y - 10 + bob, 4, 14); // arms
  ctx.fillRect(c.x + 9, c.y - 10 + bob, 4, 14);
  ctx.fillRect(c.x - 9, c.y - 12 + bob, 18, 22); // body
  ctx.fillStyle = '#ffd8a8';
  ctx.beginPath();
  ctx.arc(c.x, c.y - 20 + bob, 10, 0, Math.PI * 2);
  ctx.fill(); // head
  ctx.fillStyle = c.color;
  ctx.beginPath();
  ctx.arc(c.x, c.y - 22 + bob, 10, Math.PI, 0);
  ctx.fill(); // hair
  if (c.state === 'shopping') {
    // Shopping bag in hand + mood overhead.
    ctx.fillStyle = '#fff';
    ctx.fillRect(c.x + 11, c.y + 2 + bob, 10, 12);
    ctx.fillStyle = '#e8590c';
    ctx.fillRect(c.x + 11, c.y + 2 + bob, 10, 3);
    ctx.font = '16px sans-serif';
    ctx.fillText(c.mood, c.x, c.y - 36 + bob);
  }
}
