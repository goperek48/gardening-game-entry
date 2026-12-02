// state.js — the garden itself: beds, coins, seeds, basket, days, seasons,
// weather and pests. Pure rules; render.js draws it, input.js drives it.

import {
  CROPS, CROP_BY_ID, SEASONS, DAYS_PER_SEASON, TOTAL_DAYS, GOAL_COINS,
  seasonOfDay, effectiveGrowDays, sellValue, isRipe,
} from './crops.js';

export const COLS = 5;
export const ROWS = 3;
export const BED_COUNT = COLS * ROWS;

/** Small seeded RNG so a staged screenshot replays the same garden. */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const WEATHERS = ['sunny', 'sunny', 'sunny', 'sunny', 'rain', 'rain', 'cloudy', 'heat'];

export function newBed() {
  return { crop: null, growth: 0, watered: false, dryStreak: 0, pest: null, withered: false };
}

export function newGame(seed = (Date.now() % 2147483647)) {
  const rng = mulberry32(seed);
  const game = {
    seed,
    rng,
    phase: 'title', // title | play | won | lost
    day: 1,
    coins: 40,
    beds: Array.from({ length: BED_COUNT }, () => newBed()),
    seeds: { radish: 2, lettuce: 1, carrot: 0, sunflower: 0, tomato: 0, strawberry: 0, pumpkin: 0 },
    basket: {},
    tool: 'can', // can | harvest | shovel | seed:<cropId>
    weather: 'sunny',
    forecast: ['sunny', 'cloudy'],
    messages: ['Welcome to Sunny Acres! Plant seeds, water them, harvest by Day 28.'],
    soldToday: 0,
    harvestedTotal: 0,
    mouse: { x: 640, y: 360, inside: false },
    anim: 0,
  };
  game.weather = rollWeather(game);
  game.forecast = [rollWeather(game), rollWeather(game)];
  return game;
}

function rollWeather(game) {
  return WEATHERS[Math.floor(game.rng() * WEATHERS.length)];
}

export function seasonId(game) {
  return seasonOfDay(game.day).id;
}

export function startPlaying(game) {
  game.phase = 'play';
  game.messages.push('Day 1 — Spring. Pick a seed, click a bed to plant it.');
}

/** Buy one seed; returns true when the coins covered it. */
export function buySeed(game, cropId) {
  const crop = CROP_BY_ID[cropId];
  if (!crop || game.coins < crop.cost) return false;
  game.coins -= crop.cost;
  game.seeds[cropId] = (game.seeds[cropId] || 0) + 1;
  game.tool = `seed:${cropId}`;
  game.messages.push(`Bought 1 ${crop.name} seed for ${crop.cost} coins.`);
  return true;
}

/** Plant the selected seed in a bed. Returns a short result string. */
export function plantSeed(game, bedIdx, cropId) {
  const bed = game.beds[bedIdx];
  const crop = CROP_BY_ID[cropId];
  if (!bed || !crop) return 'error';
  if (bed.crop) return 'occupied';
  if (bed.withered) return 'withered';
  if ((game.seeds[cropId] || 0) < 1) return 'noseed';
  game.seeds[cropId] -= 1;
  bed.crop = cropId;
  bed.growth = 0;
  bed.watered = false;
  bed.dryStreak = 0;
  bed.pest = null;
  bed.withered = false;
  game.messages.push(`Planted ${crop.name}. Water it so it grows!`);
  return 'ok';
}

export function waterBed(game, bedIdx) {
  const bed = game.beds[bedIdx];
  if (!bed || !bed.crop || bed.withered) return 'error';
  if (bed.watered) return 'already';
  bed.watered = true;
  bed.dryStreak = 0;
  return 'ok';
}

export function harvestBed(game, bedIdx) {
  const bed = game.beds[bedIdx];
  if (!bed || !bed.crop || bed.withered) return 'error';
  const crop = CROP_BY_ID[bed.crop];
  if (!isRipe(crop, bed.growth, seasonId(game))) return 'unripe';
  game.basket[bed.crop] = (game.basket[bed.crop] || 0) + 1;
  game.harvestedTotal += 1;
  game.messages.push(`Harvested a ${crop.name}! It waits in your basket.`);
  game.beds[bedIdx] = newBed();
  return 'ok';
}

export function shovelBed(game, bedIdx) {
  const bed = game.beds[bedIdx];
  if (!bed) return 'error';
  if (!bed.crop && !bed.withered && !bed.pest) return 'empty';
  const had = bed.withered ? 'withered crop' : (bed.crop ? CROP_BY_ID[bed.crop].name : 'pest');
  game.beds[bedIdx] = newBed();
  game.messages.push(`Cleared the ${had}. The bed is ready again.`);
  return 'ok';
}

/** Squash the aphid on a bed. Any tool click on a pest removes it. */
export function squashPest(game, bedIdx) {
  const bed = game.beds[bedIdx];
  if (!bed || !bed.pest) return false;
  bed.pest = null;
  game.messages.push('Squashed the aphid before it ate the crop!');
  return true;
}

/** Sell everything in the basket at the day's prices. */
export function sellBasket(game) {
  const season = seasonId(game);
  let earned = 0;
  let count = 0;
  for (const [cropId, n] of Object.entries(game.basket)) {
    earned += sellValue(CROP_BY_ID[cropId], season) * n;
    count += n;
  }
  game.basket = {};
  game.soldToday = earned;
  if (count > 0) {
    game.coins += earned;
    game.messages.push(`Market day: sold ${count} crop${count > 1 ? 's' : ''} for ${earned} coins.`);
  }
  return earned;
}

/** Advance one day: grow watered crops, age pests, roll weather, sell the basket. */
export function endDay(game) {
  if (game.phase !== 'play') return;
  const season = seasonId(game);
  const winter = season === 'winter';
  let witheredNow = 0;
  let eatenNow = 0;

  for (const bed of game.beds) {
    if (!bed.crop) continue;
    if (bed.pest) {
      bed.pest.age += 1;
      if (bed.pest.age >= 2) {
        const name = CROP_BY_ID[bed.crop].name;
        Object.assign(bed, newBed());
        eatenNow += 1;
        game.messages.push(`An aphid ate the ${name}! Click pests to squash them.`);
        continue;
      }
    }
    if (bed.withered) continue;
    if (bed.watered) {
      bed.growth += winter ? 0.5 : 1;
      bed.watered = false;
      bed.dryStreak = 0;
    } else {
      bed.dryStreak += 1;
      if (bed.dryStreak >= 2) {
        bed.withered = true;
        witheredNow += 1;
      }
    }
  }
  if (witheredNow > 0) game.messages.push(`${witheredNow} crop${witheredNow > 1 ? 's' : ''} withered from thirst — shovel the bed clear.`);
  if (eatenNow > 0) game.messages.push(`${eatenNow} crop${eatenNow > 1 ? 's' : ''} lost to aphids.`);

  sellBasket(game);

  // Aphids arrive: one fresh pest on a random planted bed, some days.
  const planted = game.beds.map((b, i) => (b.crop && !b.withered && !b.pest ? i : -1)).filter((i) => i >= 0);
  if (planted.length > 0 && game.rng() < 0.3) {
    const idx = planted[Math.floor(game.rng() * planted.length)];
    game.beds[idx].pest = { age: 0 };
    game.messages.push(`An aphid landed on the ${CROP_BY_ID[game.beds[idx].crop].name}! Click it to squash it.`);
  }

  game.day += 1;
  if (game.day > TOTAL_DAYS) {
    game.phase = game.coins >= GOAL_COINS ? 'won' : 'lost';
    game.messages.push(game.phase === 'won'
      ? `Harvest festival! ${game.coins} coins — the goal was ${GOAL_COINS}.`
      : `Day 28 is over with ${game.coins} coins — the goal was ${GOAL_COINS}.`);
    return;
  }

  // Tomorrow's weather becomes today's; rain waters every bed at dawn.
  game.weather = game.forecast[0];
  game.forecast = [game.forecast[1], rollWeather(game)];
  if (game.weather === 'rain') {
    for (const bed of game.beds) if (bed.crop && !bed.withered) bed.watered = true;
    game.messages.push(`Day ${game.day} — rain! Every bed is watered for free.`);
  } else if (game.weather === 'heat') {
    for (const bed of game.beds) bed.watered = false;
    game.messages.push(`Day ${game.day} — heatwave! Soil dries fast, water everything.`);
  } else {
    game.messages.push(`Day ${game.day} — ${seasonOfDay(game.day).name}. ${game.weather === 'cloudy' ? 'Cloudy skies.' : 'A sunny day for growing.'}`);
  }
  if (game.messages.length > 40) game.messages.splice(0, game.messages.length - 40);
}

// ---------------------------------------------------------------- demo states

function demoBed(cropId, growth, watered = false, pest = null, withered = false) {
  return { crop: cropId, growth, watered, dryStreak: 0, pest, withered };
}

/**
 * Staged gardens for the screenshots, each a real game state rendered by the
 * same code the player sees: ?shot=garden|planting|harvest|autumn&seed=N.
 */
export function applyDemo(game, shot) {
  game.phase = 'play';
  if (shot === 'garden') {
    game.day = 6;
    game.coins = 86;
    game.seeds = { radish: 3, lettuce: 2, carrot: 2, sunflower: 1, tomato: 1, strawberry: 0, pumpkin: 0 };
    game.basket = { radish: 2, lettuce: 1 };
    game.tool = 'can';
    game.mouse = { x: 700, y: 300, inside: true };
    game.beds = [
      demoBed('radish', 2, true), demoBed('lettuce', 1, true), demoBed('carrot', 2, false),
      demoBed('sunflower', 3, true), demoBed('tomato', 2, true),
      demoBed('radish', 1, false), demoBed('strawberry', 2, true), demoBed('carrot', 3, true),
      demoBed('tomato', 4, true), demoBed('lettuce', 3, true),
      demoBed('pumpkin', 1, false), demoBed('sunflower', 2, true), demoBed('radish', 2, true),
      demoBed('tomato', 1, false), demoBed('carrot', 1, true),
    ];
    game.messages = ['Day 6 — Spring. The radishes are ripe — harvest them!', 'Rain is coming tomorrow, save your water.'];
  } else if (shot === 'planting') {
    game.day = 2;
    game.coins = 34;
    game.seeds = { radish: 4, lettuce: 2, carrot: 1, sunflower: 0, tomato: 0, strawberry: 0, pumpkin: 0 };
    game.basket = {};
    game.tool = 'seed:carrot';
    game.mouse = { x: 560, y: 480, inside: true };
    game.beds = [
      demoBed('radish', 1, true), demoBed('lettuce', 0, false), newBed(),
      newBed(), newBed(),
      demoBed('radish', 0, true), newBed(), newBed(), newBed(), newBed(),
      newBed(), newBed(), newBed(), newBed(), newBed(),
    ];
    game.messages = ['Day 2 — Spring. Plant a carrot in an empty bed.', 'Carrots love Autumn, but they grow all year.'];
  } else if (shot === 'harvest') {
    game.day = 12;
    game.coins = 214;
    game.seeds = { radish: 1, lettuce: 1, carrot: 3, sunflower: 2, tomato: 2, strawberry: 1, pumpkin: 1 };
    game.basket = { tomato: 3, sunflower: 2, carrot: 2, radish: 1 };
    game.tool = 'harvest';
    game.mouse = { x: 900, y: 300, inside: true };
    game.beds = [
      demoBed('tomato', 4, false), demoBed('sunflower', 4, false), demoBed('carrot', 3, false),
      demoBed('radish', 2, false), demoBed('pumpkin', 3, true),
      demoBed('tomato', 4, false), demoBed('strawberry', 4, false), demoBed('lettuce', 3, false),
      demoBed('sunflower', 4, false), demoBed('carrot', 3, false),
      demoBed('pumpkin', 2, true), demoBed('tomato', 3, false), demoBed('radish', 2, false),
      demoBed('strawberry', 3, false), demoBed('lettuce', 2, false),
    ];
    game.messages = ['Day 12 — Summer. Tomatoes and sunflowers are ripe!', 'Harvest them now — the basket sells at dusk.'];
  } else if (shot === 'autumn') {
    game.day = 16;
    game.coins = 167;
    game.seeds = { radish: 0, lettuce: 0, carrot: 2, sunflower: 0, tomato: 1, strawberry: 0, pumpkin: 2 };
    game.basket = { pumpkin: 1, carrot: 2 };
    game.tool = 'can';
    game.mouse = { x: 1080, y: 480, inside: true };
    game.weather = 'rain';
    game.forecast = ['cloudy', 'sunny'];
    game.beds = [
      demoBed('pumpkin', 5, true), demoBed('carrot', 3, true), demoBed('pumpkin', 2, true),
      demoBed('tomato', 3, true), demoBed('carrot', 2, true),
      demoBed('pumpkin', 4, true, { age: 0 }), demoBed('carrot', 1, false), demoBed('pumpkin', 3, true),
      demoBed('tomato', 2, true), demoBed('lettuce', 1, true),
      demoBed('pumpkin', 1, false), demoBed('carrot', 3, true, null, true), demoBed('radish', 1, true),
      demoBed('pumpkin', 6, true), demoBed('carrot', 2, false),
    ];
    game.messages = ['Day 16 — Autumn. Pumpkins and carrots pay extra now!', 'An aphid is on the pumpkin — squash it before dusk.', 'Rain watered every bed for free.'];
  }
  return game;
}

export { CROPS, SEASONS, TOTAL_DAYS, GOAL_COINS };
