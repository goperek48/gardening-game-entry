// input.js — mouse and keyboard for Sunny Acres: pick a tool, plant, water,
// harvest, shovel, squash aphids, end the day. All clicks go through one
// handler so a staged screenshot and a real player use the same code path.

import { CROPS, CROP_BY_ID } from './crops.js';
import {
  plantSeed, waterBed, harvestBed, shovelBed, squashPest, buySeed, endDay, startPlaying, newGame,
} from './state.js';
import { bedAt, toolAt, seedRowAt, endDayRect } from './render.js';

export function attachInput(canvas, game, sounds) {
  const state = { game, sounds };

  function inRect(x, y, r) {
    return x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;
  }

  function pos(ev) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((ev.clientX - rect.left) / rect.width) * canvas.width,
      y: ((ev.clientY - rect.top) / rect.height) * canvas.height,
    };
  }

  function clickBed(i) {
    const g = state.game;
    const bed = g.beds[i];
    if (!bed) return;
    if (bed.pest && squashPest(g, i)) { sounds.pest(); return; }
    if (g.tool === 'can') {
      const r = waterBed(g, i);
      if (r === 'ok') sounds.water();
      else if (r === 'already') sounds.error();
      else sounds.error();
    } else if (g.tool === 'harvest') {
      const r = harvestBed(g, i);
      if (r === 'ok') { sounds.harvest(); sounds.coin(); }
      else sounds.error();
    } else if (g.tool === 'shovel') {
      const r = shovelBed(g, i);
      if (r === 'ok') sounds.shovel();
      else sounds.error();
    } else if (g.tool.startsWith('seed:')) {
      const cropId = g.tool.slice(5);
      const r = plantSeed(g, i, cropId);
      if (r === 'ok') sounds.plant();
      else if (r === 'noseed') {
        if (buySeed(g, cropId)) { plantSeed(g, i, cropId); sounds.plant(); }
        else { g.messages.push(`Not enough coins for a ${CROP_BY_ID[cropId].name} seed.`); sounds.error(); }
      } else sounds.error();
    }
  }

  canvas.addEventListener('pointermove', (ev) => {
    const p = pos(ev);
    state.game.mouse = { x: p.x, y: p.y, inside: true };
  });
  canvas.addEventListener('pointerleave', () => { state.game.mouse.inside = false; });

  canvas.addEventListener('pointerdown', (ev) => {
    sounds.unlock();
    const p = pos(ev);
    const g = state.game;
    if (g.phase === 'title') { startPlaying(g); sounds.newDay(); return; }
    if (g.phase === 'won' || g.phase === 'lost') {
      state.game = newGame();
      state.game.phase = 'play';
      return;
    }
    if (inRect(p.x, p.y, endDayRect())) {
      endDay(g);
      sounds.newDay();
      if (g.phase === 'won') sounds.win();
      else if (g.phase === 'lost') sounds.lose();
      else if (g.soldToday > 0) sounds.coin();
      return;
    }
    const tool = toolAt(p.x, p.y);
    if (tool) { g.tool = tool; return; }
    const seedId = seedRowAt(p.x, p.y);
    if (seedId) {
      const owned = g.seeds[seedId] || 0;
      if (owned > 0) g.tool = `seed:${seedId}`;
      else if (buySeed(g, seedId)) sounds.coin();
      else { g.messages.push(`Not enough coins for a ${CROP_BY_ID[seedId].name} seed.`); sounds.error(); }
      return;
    }
    const bed = bedAt(p.x, p.y);
    if (bed >= 0) clickBed(bed);
  });

  window.addEventListener('keydown', (ev) => {
    const g = state.game;
    if (ev.key === ' ') { ev.preventDefault(); if (g.phase === 'play') { endDay(g); sounds.newDay(); } return; }
    if (ev.key === 'Enter' && g.phase === 'title') { startPlaying(g); sounds.newDay(); return; }
    if (g.phase !== 'play') return;
    const k = ev.key.toLowerCase();
    if (k === 'q') g.tool = 'can';
    else if (k === 'e') g.tool = 'harvest';
    else if (k === 'r') g.tool = 'shovel';
    else if (k === 'm') { sounds.muted = !sounds.muted; g.messages.push(sounds.muted ? 'Sound off.' : 'Sound on.'); }
    else if (/^[1-7]$/.test(k)) {
      const crop = CROPS[Number(k) - 1];
      if (crop) {
        if ((g.seeds[crop.id] || 0) > 0) g.tool = `seed:${crop.id}`;
        else if (buySeed(g, crop.id)) sounds.coin();
        else { g.messages.push(`Not enough coins for a ${crop.name} seed.`); sounds.error(); }
      }
    }
  });

  return state;
}
