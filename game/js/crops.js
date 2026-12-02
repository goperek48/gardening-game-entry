// crops.js — the crop catalogue and the season rules of Sunny Acres.
// One crop is one row: what it costs, how long it takes, what it sells for,
// which season loves it, and how it looks at every growth stage.

export const SEASONS = [
  { id: 'spring', name: 'Spring', color: '#7ec850', bonus: 'fast growth' },
  { id: 'summer', name: 'Summer', color: '#f2b705', bonus: 'fast growth' },
  { id: 'autumn', name: 'Autumn', color: '#e07b39', bonus: 'fast growth' },
  { id: 'winter', name: 'Winter', color: '#7fb2d9', bonus: 'slow growth' },
];

export const CROPS = [
  { id: 'radish',     name: 'Radish',     cost: 3,  growDays: 2, sell: 8,  season: 'spring', leaf: '#3f9e4d', fruit: '#e14b5a' },
  { id: 'lettuce',    name: 'Lettuce',    cost: 5,  growDays: 3, sell: 14, season: 'spring', leaf: '#69b455', fruit: '#8fce6e' },
  { id: 'carrot',     name: 'Carrot',     cost: 6,  growDays: 3, sell: 16, season: 'autumn', leaf: '#4d9e57', fruit: '#ef7d2e' },
  { id: 'sunflower',  name: 'Sunflower',  cost: 8,  growDays: 4, sell: 22, season: 'summer', leaf: '#4d9e57', fruit: '#f7c948' },
  { id: 'tomato',     name: 'Tomato',     cost: 10, growDays: 4, sell: 28, season: 'summer', leaf: '#3f8f46', fruit: '#d9382b' },
  { id: 'strawberry', name: 'Strawberry', cost: 12, growDays: 5, sell: 34, season: 'spring', leaf: '#4d9e57', fruit: '#e5304f' },
  { id: 'pumpkin',    name: 'Pumpkin',    cost: 15, growDays: 6, sell: 48, season: 'autumn', leaf: '#4d8f3f', fruit: '#ef8f1f' },
];

export const CROP_BY_ID = Object.fromEntries(CROPS.map((c) => [c.id, c]));

/** Days in one season, and the season of a day number (day 1 is Spring day 1). */
export const DAYS_PER_SEASON = 7;
export const TOTAL_DAYS = 28;
export const GOAL_COINS = 500;

export function seasonOfDay(day) {
  return SEASONS[Math.floor((day - 1) / DAYS_PER_SEASON) % SEASONS.length];
}

export function dayInSeason(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}

/** A crop grows one day faster in its own season (never below one day). */
export function effectiveGrowDays(crop, seasonId) {
  return crop.season === seasonId ? Math.max(1, crop.growDays - 1) : crop.growDays;
}

/** Selling price: +50% when the crop is in season. */
export function sellValue(crop, seasonId) {
  return crop.season === seasonId ? Math.ceil(crop.sell * 1.5) : crop.sell;
}

/**
 * Growth stage of a bed: 0 just sown, 1 sprouting, 2 growing, 3 ripe.
 * `growth` counts watered days (winter counts half); ripe at effectiveGrowDays.
 */
export function growthStage(crop, growth, seasonId) {
  const need = effectiveGrowDays(crop, seasonId);
  if (growth <= 0) return 0;
  if (growth >= need) return 3;
  if (growth >= need * 0.6) return 2;
  return 1;
}

export function isRipe(crop, growth, seasonId) {
  return growthStage(crop, growth, seasonId) === 3;
}
