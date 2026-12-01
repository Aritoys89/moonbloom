// world.js — one job: the garden's state and the facts about it.
// A bed holds soil moisture (0-100) and at most one crop. The world also owns
// coins, the seed pouch, the harvest basket, the day/season calendar, the
// moonbeam position, pests, particles and popups. No drawing, no input here.
import {
  CROPS, CROP_KEYS, GRID, SEASONS, NIGHTS_PER_SEASON, TUNING, W,
} from './config.js';
import { mulberry32 } from './random.js';

export const PHASE_TITLE = 'title';
export const PHASE_DAY = 'day';
export const PHASE_NIGHT = 'night';
export const PHASE_DAWN = 'dawn';
export const PHASE_END = 'end';

export function createWorld(seed) {
  const rng = mulberry32(seed);
  const beds = [];
  for (let row = 0; row < GRID.rows; row += 1) {
    for (let col = 0; col < GRID.cols; col += 1) {
      beds.push({
        col, row,
        moisture: 30 + Math.floor(rng() * 25), // some beds start damp
        crop: null, // { type, growth, readyNights, wilted }
      });
    }
  }
  // Ambient fireflies, seeded so the night sky is the same every run.
  const fireflies = [];
  for (let i = 0; i < 26; i += 1) {
    fireflies.push({
      x: rng() * W, y: 60 + rng() * 480,
      phase: rng() * Math.PI * 2, speed: 0.3 + rng() * 0.7,
    });
  }
  return {
    seed,
    rng,
    beds,
    fireflies,
    coins: TUNING.startCoins,
    seeds: { ...TUNING.startSeeds },
    basket: 0, // crops harvested this game
    harvestCoins: 0, // coins earned from harvests
    day: 1, // 1..28
    phase: PHASE_TITLE,
    phaseT: 0, // seconds inside the current phase
    nightT: 0, // seconds inside the current night
    beamX: GRID.x, // centre of the moonbeam band on the garden
    tool: 'seeds',
    selectedCrop: 'moonpetal',
    pests: [], // { kind, x, y, state, target, t }
    particles: [], // { x, y, vx, vy, life, maxLife, size, color, kind }
    popups: [], // { x, y, text, life, color }
    mothTimer: TUNING.mothEverySeconds,
    slugTimer: TUNING.slugEverySeconds,
    lanternGlow: null, // { x, y, t } — brief local glow from the lantern
    score: 0,
    won: false,
    dawnTally: null, // { harvested, coins, text } shown at dawn
    muted: false,
    time: 0, // total seconds since the world was created
    stats: { planted: 0, watered: 0, harvested: 0, shooed: 0, composted: 0 },
  };
}

export function bedAtIndex(world, col, row) {
  return world.beds[row * GRID.cols + col];
}

export function seasonOf(day) {
  return SEASONS[Math.floor((day - 1) / NIGHTS_PER_SEASON) % SEASONS.length];
}

export function nightInSeason(day) {
  return ((day - 1) % NIGHTS_PER_SEASON) + 1;
}

export function seasonIndexOf(day) {
  return Math.floor((day - 1) / NIGHTS_PER_SEASON) % SEASONS.length;
}

export function cropOf(bed) {
  return bed.crop ? CROPS[bed.crop.type] : null;
}

export function isReady(bed) {
  return bed.crop && bed.crop.growth >= 100 && !bed.crop.wilted;
}

export function isWilted(bed) {
  return bed.crop && bed.crop.wilted;
}

export function totalSeeds(world) {
  return CROP_KEYS.reduce((sum, k) => sum + world.seeds[k], 0);
}

export function readyCount(world) {
  return world.beds.filter((b) => isReady(b)).length;
}

export function plantedCount(world) {
  return world.beds.filter((b) => b.crop).length;
}
