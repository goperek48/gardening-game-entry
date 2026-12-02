// main.js — boot for Sunny Acres: build the garden, wire input and sound,
// run the frame loop, and expose a small handle the playtest reads.

import { newGame, applyDemo } from './state.js';
import { render, W, H } from './render.js';
import { attachInput } from './input.js';
import { SoundBank } from './audio.js';

const canvas = document.getElementById('game');
canvas.width = W;
canvas.height = H;
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || '7');
let game = newGame(seed);
const sounds = new SoundBank();
const input = attachInput(canvas, game, sounds);

if (params.has('shot')) {
  applyDemo(game, params.get('shot'));
} else {
  game.phase = 'title';
}

let last = performance.now();
function frame(now) {
  const t = now;
  game.anim = t;
  render(ctx, game, t);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Playtest handle: state, coins and beds at a glance, no internals leaked.
window.__garden = {
  get phase() { return game.phase; },
  get day() { return game.day; },
  get coins() { return game.coins; },
  get tool() { return game.tool; },
  get basket() { return { ...game.basket }; },
  get beds() {
    return game.beds.map((b) => ({ crop: b.crop, growth: b.growth, watered: b.watered, pest: !!b.pest, withered: b.withered }));
  },
  get messages() { return game.messages.slice(-3); },
};
