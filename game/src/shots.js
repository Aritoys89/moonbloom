// shots.js — one job: stage the 4 deterministic screenshots.
// ?shot=1|2|3|4&seed=20261202 sets the exact world state and freezes the
// frame (the loop keeps drawing, but time never advances). Every staged bed,
// pest and particle is placed by hand or by a fixed local seed, so the same
// URL always renders the same frame.
import { GRID, TUNING, CROPS, bedCenter, bedRect } from './config.js';
import { mulberry32 } from './random.js';
import { PHASE_NIGHT, PHASE_DAWN, bedAtIndex } from './world.js';

function setBed(world, col, row, type, growth, moisture = 80) {
  const bed = bedAtIndex(world, col, row);
  bed.crop = type ? { type, growth, readyNights: 0, wilted: false, pop: 0 } : null;
  bed.moisture = moisture;
  return bed;
}

function clearBeds(world) {
  for (const bed of world.beds) {
    bed.crop = null;
    bed.moisture = 45;
  }
}

function common(world, { day, coins, basket, harvestCoins, seeds }) {
  world.phase = PHASE_NIGHT;
  world.phaseT = 0;
  world.nightT = 30;
  world.day = day;
  world.coins = coins;
  world.basket = basket;
  world.harvestCoins = harvestCoins;
  world.seeds = { ...seeds };
  world.pests = [];
  world.particles = [];
  world.popups = [];
  world.lanternGlow = null;
  world.gardenerPose = null;
  world.gardenerPoseT = 0;
  world.ribbon = null;
  world.tool = 'water';
  world.selectedCrop = 'moonpetal';
  clearBeds(world);
}

/** Shot 1 — COVER: night garden in full bloom, moon high, beam across the
 *  middle beds, crops at four stages, gardener with her can, title ribbon. */
function stageCover(world) {
  common(world, {
    day: 3, coins: 87, basket: 6, harvestCoins: 42,
    seeds: { moonpetal: 5, starberry: 3, lunarpumpkin: 1, emberroot: 2 },
  });
  world.beamX = 640;
  world.ribbon = 'MOONBLOOM — The Night Garden';
  // Four stages across the beds, plus a ready pumpkin and berries.
  setBed(world, 0, 0, 'moonpetal', 100); // ready
  setBed(world, 1, 0, 'moonpetal', 78); // bloom
  setBed(world, 2, 0, 'starberry', 45); // bud
  setBed(world, 3, 0, 'starberry', 22); // sprout
  setBed(world, 4, 0, 'lunarpumpkin', 0); // seed
  setBed(world, 5, 0, 'emberroot', 88); // bloom
  setBed(world, 0, 1, 'starberry', 100);
  setBed(world, 1, 1, 'moonpetal', 55);
  setBed(world, 2, 1, 'lunarpumpkin', 72);
  setBed(world, 3, 1, 'emberroot', 30);
  setBed(world, 4, 1, 'moonpetal', 100);
  setBed(world, 5, 1, 'starberry', 60);
  setBed(world, 0, 2, 'emberroot', 100);
  setBed(world, 1, 2, 'lunarpumpkin', 100); // big ready pumpkin
  setBed(world, 2, 2, 'moonpetal', 85);
  setBed(world, 3, 2, 'starberry', 12);
  setBed(world, 4, 2, 'emberroot', 48);
  setBed(world, 5, 2, 'moonpetal', 34);
  setBed(world, 0, 3, 'moonpetal', 62);
  setBed(world, 1, 3, 'starberry', 88);
  setBed(world, 2, 3, 'lunarpumpkin', 25);
  setBed(world, 3, 3, 'emberroot', 100);
  setBed(world, 4, 3, 'moonpetal', 8);
  setBed(world, 5, 3, 'starberry', 100);
  return 'cover';
}

/** Shot 2 — CORE ACTION: watering at peak — droplet arc frozen mid-air over
 *  a sprouting bed, can tilted, sparkle burst, moonbeam on the bed. */
function stageWatering(world, fx) {
  common(world, {
    day: 5, coins: 54, basket: 3, harvestCoins: 21,
    seeds: { moonpetal: 6, starberry: 2, lunarpumpkin: 0, emberroot: 1 },
  });
  const target = { col: 2, row: 1 };
  const c = bedCenter(target.col, target.row);
  world.beamX = c.x;
  world.tool = 'water';
  // A lively garden around the watered bed: sprouts, buds and a bloom.
  setBed(world, 0, 0, 'moonpetal', 30);
  setBed(world, 1, 0, 'moonpetal', 30);
  setBed(world, 2, 0, 'moonpetal', 55);
  setBed(world, 3, 0, 'starberry', 40);
  setBed(world, 4, 0, 'emberroot', 48);
  setBed(world, 5, 0, 'moonpetal', 18);
  setBed(world, 0, 1, 'emberroot', 62);
  setBed(world, 1, 1, 'moonpetal', 25);
  setBed(world, 2, 1, 'moonpetal', 28, 95); // the watered bed, glistening
  setBed(world, 3, 1, 'starberry', 48);
  setBed(world, 4, 1, 'moonpetal', 15);
  setBed(world, 5, 1, 'starberry', 70);
  setBed(world, 0, 2, 'moonpetal', 44);
  setBed(world, 1, 2, 'starberry', 33);
  setBed(world, 2, 2, 'emberroot', 60);
  setBed(world, 3, 2, 'moonpetal', 80);
  setBed(world, 4, 2, 'lunarpumpkin', 52);
  setBed(world, 5, 2, 'moonpetal', 26);
  setBed(world, 0, 3, 'starberry', 58);
  setBed(world, 1, 3, 'moonpetal', 22);
  setBed(world, 2, 3, 'moonpetal', 36);
  setBed(world, 3, 3, 'emberroot', 74);
  setBed(world, 4, 3, 'starberry', 12);
  setBed(world, 5, 3, 'moonpetal', 47);
  // Gardener mid-water: can tilted.
  world.gardenerPose = 'water';
  world.gardenerPoseT = 0.5;
  // Droplet arc frozen mid-air, gardener's can to the bed.
  const rng = mulberry32(20261202 + 2);
  const gx = 147;
  const gy = 460;
  for (let i = 0; i < 12; i += 1) {
    const t = (i + 0.5) / 12;
    world.particles.push({
      x: gx + (c.x - gx) * t + (rng() - 0.5) * 8,
      y: gy + (c.y - gy) * t - Math.sin(t * Math.PI) * 70 + (rng() - 0.5) * 8,
      vx: 0, vy: 0, life: 0.6, maxLife: 0.8, size: 3,
      color: '#f2ead8', kind: 'droplet',
    });
  }
  // Sparkle burst at peak spread on the watered bed.
  for (let i = 0; i < 10; i += 1) {
    const a = (i / 10) * Math.PI * 2;
    world.particles.push({
      x: c.x + Math.cos(a) * 42, y: c.y - 8 + Math.sin(a) * 26,
      vx: 0, vy: 0, life: 0.7, maxLife: 1.0, size: 4,
      color: '#ffd76a', kind: 'sparkle',
    });
  }
  world.popups.push({ x: c.x, y: c.y - 44, text: '+40 dew', life: 1.0, color: '#ffd76a' });
  return 'watering';
}

/** Shot 3 — THE TWIST: the moonbeam sweeping a dark row — crops glow gold
 *  where lit and stay dim where dark, a moth on a bloom at the beam's edge,
 *  a slug at the garden border, lantern glow. */
function stageMoonbeam(world) {
  common(world, {
    day: 10, coins: 120, basket: 9, harvestCoins: 68,
    seeds: { moonpetal: 3, starberry: 4, lunarpumpkin: 2, emberroot: 2 },
  });
  world.beamX = 470; // beam over the left-centre beds
  world.tool = 'lantern';
  // One row, graded: lit blooms left of the beam edge, dim sprouts right.
  setBed(world, 0, 1, 'moonpetal', 100);
  setBed(world, 1, 1, 'moonpetal', 85);
  setBed(world, 2, 1, 'starberry', 92);
  setBed(world, 3, 1, 'starberry', 38);
  setBed(world, 4, 1, 'moonpetal', 30);
  setBed(world, 5, 1, 'emberroot', 45);
  setBed(world, 1, 0, 'moonpetal', 70);
  setBed(world, 2, 0, 'lunarpumpkin', 55);
  setBed(world, 3, 0, 'moonpetal', 42);
  setBed(world, 4, 0, 'moonpetal', 20);
  setBed(world, 5, 0, 'starberry', 33);
  setBed(world, 1, 2, 'emberroot', 90);
  setBed(world, 2, 2, 'moonpetal', 65);
  setBed(world, 3, 2, 'moonpetal', 28);
  setBed(world, 4, 2, 'starberry', 15);
  setBed(world, 5, 2, 'emberroot', 52);
  setBed(world, 1, 3, 'starberry', 36);
  setBed(world, 2, 3, 'moonpetal', 24);
  setBed(world, 3, 3, 'moonpetal', 44);
  setBed(world, 4, 3, 'emberroot', 18);
  setBed(world, 5, 3, 'moonpetal', 58);
  // Moth landing on the bloom at the beam's edge.
  const mothBed = bedCenter(2, 1);
  world.pests.push({
    kind: 'moth', x: mothBed.x + 6, y: mothBed.y - 34,
    tx: mothBed.x, ty: mothBed.y - 26, state: 'eat', t: 2.5,
    target: bedAtIndex(world, 2, 1),
  });
  // Slug crawling in at the garden's bottom-left border.
  const slugBed = bedCenter(0, 3);
  world.pests.push({
    kind: 'slug', x: GRID.x - 18, y: slugBed.y + 30,
    tx: slugBed.x, ty: slugBed.y + 30, state: 'crawl', t: 1.2,
    target: bedAtIndex(world, 0, 3),
  });
  setBed(world, 0, 3, 'moonpetal', 25);
  // Lantern glow pool beside the gardener.
  world.lanternGlow = { x: 300, y: 480, t: 3.5 };
  return 'moonbeam';
}

/** Shot 4 — PAYOFF: dawn — warm horizon, baskets full, coin popups, a
 *  Lunarpumpkin ready, calendar flipped to Autumn, harvest tally. */
function stageDawn(world) {
  common(world, {
    day: 15, coins: 214, basket: 18, harvestCoins: 132,
    seeds: { moonpetal: 2, starberry: 2, lunarpumpkin: 3, emberroot: 4 },
  });
  world.phase = PHASE_DAWN;
  world.phaseT = 2;
  world.beamX = 640;
  world.tool = 'basket';
  world.dawnTally = {
    harvested: 9, coins: 63,
    text: 'Night 14 done — the garden rests till dusk',
    season: 'Autumn', bonus: 'Lunarpumpkin',
  };
  setBed(world, 1, 1, 'lunarpumpkin', 100); // big ready pumpkin
  setBed(world, 2, 1, 'moonpetal', 100);
  setBed(world, 3, 1, 'starberry', 100);
  setBed(world, 0, 1, 'emberroot', 85);
  setBed(world, 4, 1, 'moonpetal', 100);
  setBed(world, 5, 1, 'starberry', 100);
  setBed(world, 1, 2, 'starberry', 88);
  setBed(world, 2, 2, 'lunarpumpkin', 80);
  setBed(world, 3, 2, 'emberroot', 100);
  setBed(world, 0, 0, 'moonpetal', 45);
  setBed(world, 4, 0, 'moonpetal', 60);
  // Frozen coin popups over harvested beds, clear of the tally text.
  const p1 = bedCenter(1, 1);
  const p2 = bedCenter(4, 1);
  const p3 = bedCenter(5, 1);
  world.popups.push(
    { x: p1.x, y: p1.y + 38, text: '+45', life: 1.0, color: '#ffd76a' },
    { x: p2.x, y: p2.y + 72, text: '+6', life: 0.9, color: '#ffd76a' },
    { x: p3.x, y: p3.y + 38, text: '+18', life: 1.1, color: '#ffd76a' },
  );
  // Petal burst at peak spread over the pumpkin bed.
  const rng = mulberry32(20261202 + 4);
  for (let i = 0; i < 12; i += 1) {
    const a = (i / 12) * Math.PI * 2 + rng() * 0.4;
    world.particles.push({
      x: p1.x + Math.cos(a) * 46, y: p1.y - 14 + Math.sin(a) * 30,
      vx: 0, vy: 0, life: 0.8, maxLife: 1.2, size: 5,
      color: '#5fae6e', kind: 'petal',
    });
  }
  return 'dawn-harvest';
}

/**
 * Stage shot 1-4 (any other value stages the cover) and return its label.
 * `fx` is the particle helpers from main.js, kept for future staged bursts.
 */
export function stageShot(name, world, fx) {
  world.rng = mulberry32(20261202);
  if (name === '2' || name === 'watering') return stageWatering(world, fx);
  if (name === '3' || name === 'moonbeam') return stageMoonbeam(world);
  if (name === '4' || name === 'dawn-harvest') return stageDawn(world);
  return stageCover(world);
}

export { TUNING, CROPS, bedRect };
