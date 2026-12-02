// render.js — everything Sunny Acres shows: sky, beds, plants at every stage,
// the tool shelf, seed shop, basket, season calendar and the cursor's watering can.
// Geometry lives here so input.js can hit-test the same rectangles it draws.

import { CROPS, CROP_BY_ID, SEASONS, DAYS_PER_SEASON, TOTAL_DAYS, GOAL_COINS, seasonOfDay, dayInSeason, growthStage, sellValue } from './crops.js';
import { COLS, ROWS } from './state.js';

export const W = 1280;
export const H = 720;
export const TOP_H = 58;
export const SIDE_W = 248;

const BED_W = 190;
const BED_H = 196;
const BED_GAP = 12;
const GARDEN_X = SIDE_W + 16;
const GARDEN_Y = TOP_H + 16;

export function bedRect(i) {
  const col = i % COLS;
  const row = Math.floor(i / COLS);
  return {
    x: GARDEN_X + col * (BED_W + BED_GAP),
    y: GARDEN_Y + row * (BED_H + BED_GAP),
    w: BED_W,
    h: BED_H,
  };
}

export function bedAt(x, y) {
  for (let i = 0; i < COLS * ROWS; i++) {
    const r = bedRect(i);
    if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) return i;
  }
  return -1;
}

const TOOLS = [
  { id: 'can', name: 'Watering Can', key: 'Q', hint: 'water a bed' },
  { id: 'harvest', name: 'Harvest Hands', key: 'E', hint: 'pick ripe crops' },
  { id: 'shovel', name: 'Shovel', key: 'R', hint: 'clear a bed' },
];

export function toolRect(i) {
  return { x: 12, y: TOP_H + 34 + i * 46, w: SIDE_W - 24, h: 40 };
}

export function toolAt(x, y) {
  for (let i = 0; i < TOOLS.length; i++) {
    const r = toolRect(i);
    if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) return TOOLS[i].id;
  }
  return null;
}

export function seedRowRect(i) {
  return { x: 12, y: TOP_H + 214 + i * 32, w: SIDE_W - 24, h: 30 };
}

export function seedRowAt(x, y) {
  for (let i = 0; i < CROPS.length; i++) {
    const r = seedRowRect(i);
    if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) return CROPS[i].id;
  }
  return null;
}

export function endDayRect() {
  return { x: 12, y: H - 56, w: SIDE_W - 24, h: 44 };
}

function inRect(x, y, r) {
  return x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function leaf(ctx, x, y, len, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(len / 2, 0, len / 2, len / 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function weatherIcon(ctx, kind, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  if (kind === 'sunny' || kind === 'heat') {
    ctx.fillStyle = '#f7b500';
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.42, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#f7b500';
    ctx.lineWidth = 2;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * s * 0.55, Math.sin(a) * s * 0.55);
      ctx.lineTo(Math.cos(a) * s * 0.75, Math.sin(a) * s * 0.75);
      ctx.stroke();
    }
    if (kind === 'heat') {
      ctx.strokeStyle = '#e07b39';
      ctx.beginPath();
      ctx.moveTo(-s * 0.6, s * 0.7);
      ctx.quadraticCurveTo(-s * 0.3, s * 0.45, 0, s * 0.7);
      ctx.quadraticCurveTo(s * 0.3, s * 0.95, s * 0.6, s * 0.7);
      ctx.stroke();
    }
  } else {
    ctx.fillStyle = kind === 'rain' ? '#8fa8bf' : '#b8c4cc';
    ellipse(ctx, -s * 0.2, 0, s * 0.42, s * 0.3);
    ellipse(ctx, s * 0.2, -s * 0.08, s * 0.38, s * 0.3);
    ellipse(ctx, 0, s * 0.12, s * 0.4, s * 0.26);
    if (kind === 'rain') {
      ctx.strokeStyle = '#4d8fd1';
      ctx.lineWidth = 2;
      for (const dx of [-0.35, 0, 0.35]) {
        ctx.beginPath();
        ctx.moveTo(dx * s, s * 0.42);
        ctx.lineTo((dx - 0.12) * s, s * 0.68);
        ctx.stroke();
      }
    }
  }
  ctx.restore();
}

function drawCan(ctx, x, y, s, tilt = -0.25) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.fillStyle = '#4d8fd1';
  rr(ctx, -s * 0.5, -s * 0.28, s, s * 0.62, s * 0.12);
  ctx.fill();
  ctx.fillStyle = '#3a76b5';
  ctx.fillRect(-s * 0.5, -s * 0.28, s, s * 0.12);
  // spout
  ctx.strokeStyle = '#4d8fd1';
  ctx.lineWidth = s * 0.14;
  ctx.beginPath();
  ctx.moveTo(s * 0.42, -s * 0.1);
  ctx.lineTo(s * 0.78, -s * 0.34);
  ctx.stroke();
  // rose
  ctx.fillStyle = '#7fb2d9';
  ellipse(ctx, s * 0.82, -s * 0.36, s * 0.14, s * 0.1);
  // handle
  ctx.strokeStyle = '#3a76b5';
  ctx.lineWidth = s * 0.09;
  ctx.beginPath();
  ctx.arc(-s * 0.52, s * 0.02, s * 0.26, Math.PI / 2, Math.PI * 1.5);
  ctx.stroke();
  ctx.restore();
}

function drawPlant(ctx, crop, stage, cx, baseY, s, t) {
  const sway = Math.sin(t / 500 + cx) * 1.5;
  if (stage === 0) {
    ctx.fillStyle = '#5d4037';
    for (const dx of [-14, 0, 14]) ellipse(ctx, cx + dx, baseY - 4, 3, 2.5);
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx, baseY - 4);
    ctx.lineTo(cx + 2, baseY - 14);
    ctx.stroke();
    leaf(ctx, cx + 2, baseY - 14, 10, -0.7, crop.leaf);
    return;
  }
  const h = stage === 1 ? 26 * s : stage === 2 ? 44 * s : 58 * s;
  ctx.strokeStyle = crop.leaf;
  ctx.lineWidth = 4 * s;
  ctx.beginPath();
  ctx.moveTo(cx, baseY);
  ctx.quadraticCurveTo(cx + sway, baseY - h * 0.6, cx + sway * 1.4, baseY - h);
  ctx.stroke();
  const topX = cx + sway * 1.4;
  const topY = baseY - h;
  leaf(ctx, cx, baseY - h * 0.4, 26 * s, -0.9, crop.leaf);
  leaf(ctx, cx, baseY - h * 0.55, 26 * s, -2.2, crop.leaf);
  if (stage >= 2) {
    leaf(ctx, topX, topY + 6, 24 * s, -0.4, crop.leaf);
    leaf(ctx, topX, topY + 6, 24 * s, -2.7, crop.leaf);
  }
  if (stage === 3) drawFruit(ctx, crop, topX, topY, s, t);
  else if (stage === 2) drawFruitSmall(ctx, crop, topX, topY, s);
}

function drawFruitSmall(ctx, crop, x, y, s) {
  ctx.fillStyle = crop.fruit;
  if (crop.id === 'sunflower') {
    ellipse(ctx, x, y - 6, 9 * s, 9 * s);
  } else if (crop.id === 'pumpkin') {
    ellipse(ctx, x, y + 2, 10 * s, 8 * s);
  } else {
    ellipse(ctx, x - 6, y, 5 * s, 5 * s);
    ellipse(ctx, x + 6, y - 2, 5 * s, 5 * s);
  }
}

function drawFruit(ctx, crop, x, y, s, t) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = crop.fruit;
  if (crop.id === 'radish') {
    ellipse(ctx, 0, 6, 13 * s, 12 * s);
    ctx.fillStyle = '#f6d7db';
    ellipse(ctx, 0, 12, 8 * s, 5 * s);
  } else if (crop.id === 'lettuce') {
    ctx.fillStyle = crop.leaf;
    ellipse(ctx, -8, 2, 11 * s, 9 * s);
    ellipse(ctx, 8, 2, 11 * s, 9 * s);
    ellipse(ctx, 0, -4, 12 * s, 10 * s);
    ctx.fillStyle = '#a8d98a';
    ellipse(ctx, 0, -2, 7 * s, 6 * s);
  } else if (crop.id === 'carrot') {
    ctx.beginPath();
    ctx.moveTo(-9 * s, -2);
    ctx.lineTo(9 * s, -2);
    ctx.lineTo(0, 22 * s);
    ctx.closePath();
    ctx.fill();
  } else if (crop.id === 'sunflower') {
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + t / 900;
      ctx.fillStyle = '#f7c948';
      ctx.save();
      ctx.rotate(a);
      ellipse(ctx, 0, -20 * s, 6 * s, 12 * s);
      ctx.restore();
    }
    ctx.fillStyle = '#6b4a2b';
    ellipse(ctx, 0, 0, 12 * s, 12 * s);
  } else if (crop.id === 'tomato') {
    ellipse(ctx, -10, 2, 9 * s, 9 * s);
    ellipse(ctx, 10, 4, 9 * s, 9 * s);
    ellipse(ctx, 0, -6, 9 * s, 9 * s);
  } else if (crop.id === 'strawberry') {
    for (const [dx, dy] of [[-10, 4], [9, 6], [0, -4]]) {
      ctx.beginPath();
      ctx.moveTo(dx - 6 * s, dy - 4 * s);
      ctx.lineTo(dx + 6 * s, dy - 4 * s);
      ctx.lineTo(dx, dy + 8 * s);
      ctx.closePath();
      ctx.fill();
    }
  } else if (crop.id === 'pumpkin') {
    ellipse(ctx, 0, 8, 24 * s, 19 * s);
    ctx.strokeStyle = '#d97a12';
    ctx.lineWidth = 2;
    for (const dx of [-10, 0, 10]) {
      ctx.beginPath();
      ctx.ellipse(dx, 8, 7 * s, 17 * s, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawBed(ctx, game, i, t) {
  const r = bedRect(i);
  const bed = game.beds[i];
  const hover = game.mouse.inside && inRect(game.mouse.x, game.mouse.y, r);
  ctx.fillStyle = bed.watered ? '#6b4a2b' : '#8a5f3c';
  rr(ctx, r.x, r.y, r.w, r.h, 12);
  ctx.fill();
  ctx.fillStyle = bed.watered ? '#5d3f24' : '#7a5233';
  rr(ctx, r.x + 8, r.y + 8, r.w - 16, r.h - 16, 9);
  ctx.fill();
  // furrows
  ctx.strokeStyle = bed.watered ? '#4e3421' : '#6b4426';
  ctx.lineWidth = 3;
  for (let k = 1; k < 4; k++) {
    const y = r.y + (r.h / 4) * k;
    ctx.beginPath();
    ctx.moveTo(r.x + 14, y);
    ctx.lineTo(r.x + r.w - 14, y);
    ctx.stroke();
  }
  const cx = r.x + r.w / 2;
  const baseY = r.y + r.h - 42;
  if (bed.crop) {
    const crop = CROP_BY_ID[bed.crop];
    if (bed.withered) {
      ctx.strokeStyle = '#8a6d3b';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(cx, baseY);
      ctx.lineTo(cx - 6, baseY - 34);
      ctx.moveTo(cx, baseY);
      ctx.lineTo(cx + 8, baseY - 26);
      ctx.stroke();
      ctx.fillStyle = '#a08050';
      ctx.font = 'bold 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('WITHERED', cx, r.y + 24);
    } else {
      const stage = growthStage(crop, bed.growth, seasonOfDay(game.day).id);
      drawPlant(ctx, crop, stage, cx, baseY, 1, t);
      if (stage === 3) {
        const pulse = 0.6 + Math.sin(t / 300) * 0.4;
        ctx.fillStyle = `rgba(247, 201, 72, ${0.5 + pulse * 0.5})`;
        ctx.font = 'bold 13px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('★ READY ★', cx, r.y + 24);
      }
    }
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(CROP_BY_ID[bed.crop].name, r.x + 12, r.y + r.h - 12);
    if (bed.watered) {
      ctx.fillStyle = '#7fc4e8';
      ctx.font = '12px sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText('💧 watered', r.x + r.w - 10, r.y + r.h - 12);
    }
  } else {
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.font = '13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('empty bed', cx, baseY - 6);
  }
  if (bed.pest) {
    const px = r.x + r.w - 30;
    const py = r.y + 34;
    ctx.fillStyle = '#2b2b2b';
    ellipse(ctx, px, py, 9, 7);
    ctx.strokeStyle = '#2b2b2b';
    ctx.lineWidth = 2;
    for (const a of [-0.6, 0, 0.6]) {
      ctx.beginPath();
      ctx.moveTo(px - 6, py + 4);
      ctx.lineTo(px - 12, py + 10 + a * 6);
      ctx.moveTo(px + 6, py + 4);
      ctx.lineTo(px + 12, py + 10 + a * 6);
      ctx.stroke();
    }
    ctx.fillStyle = '#fff';
    ellipse(ctx, px - 3, py - 3, 1.8, 1.8);
    ellipse(ctx, px + 3, py - 3, 1.8, 1.8);
    ctx.fillStyle = '#d9382b';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('APHID! click it', cx, r.y + 40);
  }
  if (hover && game.phase === 'play') {
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 3;
    rr(ctx, r.x + 2, r.y + 2, r.w - 4, r.h - 4, 11);
    ctx.stroke();
  }
}

function drawTopBar(ctx, game) {
  ctx.fillStyle = '#2f6b2f';
  ctx.fillRect(0, 0, W, TOP_H);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 24px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('🌻 SUNNY ACRES', 14, 37);
  // coins + goal
  ctx.font = 'bold 19px sans-serif';
  ctx.fillText(`🪙 ${game.coins}`, 250, 37);
  ctx.font = '13px sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.fillText(`goal ${GOAL_COINS} by Day ${TOTAL_DAYS}`, 330, 37);
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  rr(ctx, 500, 22, 150, 12, 6);
  ctx.fill();
  ctx.fillStyle = '#f7c948';
  rr(ctx, 500, 22, Math.min(150, (150 * game.coins) / GOAL_COINS), 12, 6);
  ctx.fill();
  // calendar: season + day cells
  const season = seasonOfDay(game.day);
  const calX = 690;
  ctx.fillStyle = season.color;
  rr(ctx, calX, 10, 108, 38, 8);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 14px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(season.name.toUpperCase(), calX + 54, 27);
  ctx.font = '11px sans-serif';
  ctx.fillText(`Day ${game.day}/${TOTAL_DAYS}`, calX + 54, 42);
  for (let d = 0; d < DAYS_PER_SEASON; d++) {
    const x = 812 + d * 30;
    const isToday = d + 1 === dayInSeason(game.day);
    ctx.fillStyle = isToday ? '#fff' : 'rgba(255,255,255,0.25)';
    rr(ctx, x, 12, 26, 34, 6);
    ctx.fill();
    ctx.fillStyle = isToday ? '#2f6b2f' : '#fff';
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText(String((Math.floor((game.day - 1) / DAYS_PER_SEASON)) * DAYS_PER_SEASON + d + 1), x + 13, 34);
  }
  // weather today + forecast
  weatherIcon(ctx, game.weather, 1040, 29, 30);
  ctx.fillStyle = '#fff';
  ctx.font = '12px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('today', 1062, 26);
  ctx.fillText(game.weather, 1062, 41);
  weatherIcon(ctx, game.forecast[0], 1150, 29, 24);
  ctx.fillText('tmrw', 1168, 26);
  ctx.fillText(game.forecast[0], 1168, 41);
}

function drawSidebar(ctx, game) {
  ctx.fillStyle = '#f3e5c8';
  ctx.fillRect(0, TOP_H, SIDE_W, H - TOP_H);
  ctx.fillStyle = '#5d4037';
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('TOOLS', 14, TOP_H + 22);
  for (let i = 0; i < TOOLS.length; i++) {
    const r = toolRect(i);
    const active = game.tool === TOOLS[i].id;
    ctx.fillStyle = active ? '#2f6b2f' : '#fff';
    rr(ctx, r.x, r.y, r.w, r.h, 8);
    ctx.fill();
    if (active) {
      ctx.strokeStyle = '#f7c948';
      ctx.lineWidth = 3;
      rr(ctx, r.x, r.y, r.w, r.h, 8);
      ctx.stroke();
    }
    ctx.fillStyle = active ? '#fff' : '#5d4037';
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText(`${TOOLS[i].name}`, r.x + 10, r.y + 18);
    ctx.font = '11px sans-serif';
    ctx.fillStyle = active ? 'rgba(255,255,255,0.8)' : '#8a7a5f';
    ctx.fillText(`[${TOOLS[i].key}] ${TOOLS[i].hint}`, r.x + 10, r.y + 33);
    if (TOOLS[i].id === 'can') drawCan(ctx, r.x + r.w - 26, r.y + 20, 26);
  }
  // seed shop
  const shopY = TOP_H + 186;
  ctx.fillStyle = '#5d4037';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText('SEEDS — click to buy & plant', 14, shopY);
  ctx.font = '11px sans-serif';
  ctx.fillStyle = '#8a7a5f';
  ctx.fillText('in-season crops grow 1 day faster, sell +50%', 14, shopY + 15);
  const season = seasonOfDay(game.day).id;
  for (let i = 0; i < CROPS.length; i++) {
    const c = CROPS[i];
    const r = seedRowRect(i);
    const selected = game.tool === `seed:${c.id}`;
    const inSeason = c.season === season;
    ctx.fillStyle = selected ? '#fff3c4' : '#fff';
    rr(ctx, r.x, r.y, r.w, r.h, 6);
    ctx.fill();
    if (selected) {
      ctx.strokeStyle = '#2f6b2f';
      ctx.lineWidth = 2;
      rr(ctx, r.x, r.y, r.w, r.h, 6);
      ctx.stroke();
    }
    ctx.fillStyle = c.fruit;
    ellipse(ctx, r.x + 12, r.y + 15, 7, 7);
    ctx.fillStyle = '#5d4037';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(c.name, r.x + 26, r.y + 17);
    if (inSeason) {
      ctx.fillStyle = '#2f6b2f';
      ctx.font = 'bold 11px sans-serif';
      ctx.fillText('★ season', r.x + 96, r.y + 17);
    }
    ctx.fillStyle = '#8a7a5f';
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(`${c.cost}c · own ${game.seeds[c.id] || 0}`, r.x + r.w - 8, r.y + 17);
  }
  // basket
  const basketY = TOP_H + 214 + CROPS.length * 32 + 12;
  ctx.fillStyle = '#5d4037';
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('🧺 HARVEST BASKET', 14, basketY);
  ctx.font = '12px sans-serif';
  ctx.fillStyle = '#8a7a5f';
  ctx.fillText('sells itself at dusk', 14, basketY + 15);
  const entries = Object.entries(game.basket);
  if (entries.length === 0) {
    ctx.fillStyle = '#b09a7a';
    ctx.font = '12px sans-serif';
    ctx.fillText('empty — harvest ripe crops', 14, basketY + 36);
  } else {
    entries.slice(0, 4).forEach(([id, n], k) => {
      const c = CROP_BY_ID[id];
      ctx.fillStyle = '#5d4037';
      ctx.font = '13px sans-serif';
      ctx.fillText(`${c.name} × ${n}  →  ${sellValue(c, season) * n}c`, 14, basketY + 36 + k * 18);
    });
  }
  // messages: only the latest news, wrapped to two lines, above the button
  const msgY = basketY + 36 + Math.min(entries.length, 4) * 18 + 12;
  ctx.fillStyle = '#5d4037';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText('GARDEN NEWS', 14, msgY);
  ctx.font = '12px sans-serif';
  const last = game.messages[game.messages.length - 1] || '';
  const words = last.split(' ');
  let line = '';
  let ly = msgY + 18;
  let lines = 0;
  for (const w of words) {
    if (ctx.measureText(`${line} ${w}`.trim()).width > SIDE_W - 28 && line !== '') {
      ctx.fillStyle = '#5d4037';
      ctx.fillText(line, 14, ly);
      ly += 14;
      lines += 1;
      line = w;
      if (lines >= 1) break;
    } else line = `${line} ${w}`.trim();
  }
  if (line !== '') { ctx.fillStyle = '#5d4037'; ctx.fillText(line, 14, ly); }
  // end day button
  const b = endDayRect();
  ctx.fillStyle = game.phase === 'play' ? '#e07b39' : '#b09a7a';
  rr(ctx, b.x, b.y, b.w, b.h, 9);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 17px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(game.day >= TOTAL_DAYS ? 'FINISH  🏁' : 'END DAY  →  [Space]', b.x + b.w / 2, b.y + 28);
  ctx.font = '11px sans-serif';
  ctx.fillText('sell basket · grow crops · new weather', b.x + b.w / 2, b.y + 42 - 12 + 12);
}

function drawTitle(ctx, game, t) {
  ctx.fillStyle = 'rgba(30, 60, 30, 0.82)';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 64px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('🌻 SUNNY ACRES', W / 2, 190);
  ctx.font = '24px sans-serif';
  ctx.fillText('A pocket gardening game', W / 2, 232);
  ctx.font = '17px sans-serif';
  const lines = [
    'Plant seeds in the beds, water them with the can, and harvest when ripe.',
    'Crops grow only on days they were watered. Rain waters for free — heatwaves dry everything.',
    'Squash aphids before they eat your crop. In-season crops grow faster and sell for +50%.',
    `Earn ${GOAL_COINS} coins by the end of Day ${TOTAL_DAYS} to win the harvest festival.`,
    '',
    'Mouse: click beds and tools   ·   1–7 seeds · Q can · E harvest · R shovel · Space end day',
  ];
  lines.forEach((l, i) => ctx.fillText(l, W / 2, 292 + i * 30));
  const pulse = 0.6 + Math.sin(t / 350) * 0.4;
  ctx.fillStyle = `rgba(247, 201, 72, ${pulse})`;
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText('— CLICK TO START —', W / 2, 520);
}

function drawEnd(ctx, game) {
  ctx.fillStyle = game.phase === 'won' ? 'rgba(30, 90, 30, 0.88)' : 'rgba(60, 40, 20, 0.88)';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 52px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(game.phase === 'won' ? '🎉 HARVEST FESTIVAL!' : '🌧 THE SEASON ENDS', W / 2, 260);
  ctx.font = '22px sans-serif';
  ctx.fillText(
    game.phase === 'won'
      ? `You earned ${game.coins} coins — the goal was ${GOAL_COINS}. The village feasts on your harvest!`
      : `You earned ${game.coins} coins — the goal was ${GOAL_COINS}. The soil keeps your lessons for next spring.`,
    W / 2, 310,
  );
  ctx.font = '18px sans-serif';
  ctx.fillText(`Crops harvested: ${game.harvestedTotal}   ·   Click to play again`, W / 2, 350);
}

export function render(ctx, game, t) {
  const season = seasonOfDay(game.day);
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  if (game.weather === 'rain') { sky.addColorStop(0, '#7d94a8'); sky.addColorStop(1, '#aebfc9'); }
  else if (game.weather === 'heat') { sky.addColorStop(0, '#f2c14e'); sky.addColorStop(1, '#e8a04c'); }
  else { sky.addColorStop(0, '#a8d8ea'); sky.addColorStop(1, '#d8ecd2'); }
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);
  // garden lawn
  ctx.fillStyle = season.id === 'winter' ? '#cfe0d8' : '#8fce6e';
  ctx.fillRect(SIDE_W, TOP_H, W - SIDE_W, H - TOP_H);
  ctx.fillStyle = season.id === 'winter' ? '#bfd4c8' : '#7ec850';
  for (let i = 0; i < 40; i++) {
    const x = SIDE_W + ((i * 173) % (W - SIDE_W - 40)) + 20;
    const y = TOP_H + ((i * 97) % (H - TOP_H - 40)) + 20;
    ellipse(ctx, x, y, 14, 5);
  }
  if (game.weather === 'rain') {
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 24; i++) {
      const x = ((i * 211 + t / 6) % (W - SIDE_W)) + SIDE_W;
      const y = ((i * 137 + t / 3) % (H - TOP_H)) + TOP_H;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - 4, y + 12);
      ctx.stroke();
    }
  }
  drawTopBar(ctx, game);
  drawSidebar(ctx, game);
  for (let i = 0; i < COLS * ROWS; i++) drawBed(ctx, game, i, t);
  if (game.phase === 'title') drawTitle(ctx, game, t);
  if (game.phase === 'won' || game.phase === 'lost') drawEnd(ctx, game);
  // custom cursor: the watering can rides in your hand
  if (game.mouse.inside && game.phase === 'play') {
    if (game.tool === 'can') drawCan(ctx, game.mouse.x + 14, game.mouse.y - 6, 34);
    else if (game.tool === 'harvest') {
      ctx.font = '26px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('✋', game.mouse.x + 8, game.mouse.y + 8);
    } else if (game.tool === 'shovel') {
      ctx.font = '26px sans-serif';
      ctx.fillText('⛏️', game.mouse.x + 8, game.mouse.y + 8);
    } else if (game.tool.startsWith('seed:')) {
      const c = CROP_BY_ID[game.tool.slice(5)];
      ctx.fillStyle = c ? c.fruit : '#fff';
      ellipse(ctx, game.mouse.x + 12, game.mouse.y - 4, 11, 11);
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(game.mouse.x + 12, game.mouse.y - 4, 11, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
}

export { SEASONS };
