// plants.js — one job: how crops grow, wilt and compost.
// The twist lives here: growth happens ONLY at night, and only fast where the
// moonbeam falls. Emberroot is the one exception — it grows in the shade.
import { CROPS, TUNING, BEAM_HALF, bedCenter } from './config.js';
import { seasonOf, isReady } from './world.js';

/** Growth points per second for one bed during the night. */
export function growthRate(world, bed) {
  if (!bed.crop) return 0;
  const crop = CROPS[bed.crop.type];
  const season = seasonOf(world.day);
  const inBeam = Math.abs(bedCenter(bed.col, bed.row).x - world.beamX) <= BEAM_HALF;
  let rate;
  if (bed.crop.type === 'emberroot') {
    rate = TUNING.growthShade;
  } else {
    rate = inBeam ? TUNING.growthInBeam : TUNING.growthInDark;
  }
  rate *= crop.key === season.bonus ? TUNING.seasonBonus : TUNING.seasonPenalty;
  rate *= crop.slow; // slow crops take more nights to ripen
  if (bed.moisture < TUNING.dryThreshold) rate *= TUNING.dryPenalty;
  else if (bed.moisture > 50) rate *= TUNING.wetBonus;
  // A lantern's brief glow feeds the beds nearest it, slowly.
  if (world.lanternGlow) {
    const c = bedCenter(bed.col, bed.row);
    const dx = c.x - world.lanternGlow.x;
    const dy = c.y - world.lanternGlow.y;
    if (dx * dx + dy * dy < 110 * 110) rate += 0.35;
  }
  return rate;
}

/** Advance one night step: grow every planted bed, dry the soil. */
export function growNight(world, dt) {
  for (const bed of world.beds) {
    if (!bed.crop || bed.crop.wilted) continue;
    const before = bed.crop.growth;
    bed.crop.growth = Math.min(100, bed.crop.growth + growthRate(world, bed) * dt);
    // A stage change pops: the plant visibly pulses (render reads this).
    if (Math.floor(before / 20) !== Math.floor(bed.crop.growth / 20)) {
      bed.crop.pop = 1;
    }
    if (bed.crop.pop > 0) bed.crop.pop = Math.max(0, bed.crop.pop - dt * 2);
  }
  // Soil dries steadily through the night.
  const dry = (TUNING.moistureNightDecay / TUNING.nightSeconds) * dt;
  for (const bed of world.beds) bed.moisture = Math.max(0, bed.moisture - dry);
}

/** At dawn: ready crops left unharvested age; after two such nights they wilt. */
export function ageReadyCrops(world) {
  for (const bed of world.beds) {
    if (!bed.crop || bed.crop.wilted) continue;
    if (bed.crop.growth >= 100) {
      bed.crop.readyNights += 1;
      if (bed.crop.readyNights >= TUNING.wiltNights) {
        bed.crop.wilted = true;
        bed.crop.growth = 100;
      }
    }
  }
}

/** Harvest a ready crop: coins, basket count, score. Returns the coins earned. */
export function harvestCrop(world, bed) {
  if (!isReady(bed)) return 0;
  const crop = CROPS[bed.crop.type];
  world.coins += crop.sell;
  world.harvestCoins += crop.sell;
  world.basket += 1;
  world.score += TUNING.harvestScore;
  world.stats.harvested += 1;
  bed.crop = null;
  bed.moisture = Math.max(0, bed.moisture - 10);
  return crop.sell;
}

/** Compost a wilted crop: a few coins back and the soil drinks again. */
export function compostCrop(world, bed) {
  if (!bed.crop || !bed.crop.wilted) return 0;
  world.coins += TUNING.compostCoins;
  world.score += 2;
  world.stats.composted += 1;
  bed.crop = null;
  bed.moisture = Math.min(100, bed.moisture + 30);
  return TUNING.compostCoins;
}

/** Plant the selected seed in an empty bed. Returns true when planted. */
export function plantSeed(world, bed, type) {
  if (bed.crop) return false;
  if (world.seeds[type] <= 0) return false;
  world.seeds[type] -= 1;
  bed.crop = { type, growth: 0, readyNights: 0, wilted: false, pop: 0 };
  world.stats.planted += 1;
  return true;
}

/** Dew a bed: moisture up, growth boost comes from the wet soil itself. */
export function waterBed(world, bed) {
  bed.moisture = Math.min(100, bed.moisture + TUNING.waterBoost);
  world.stats.watered += 1;
}

/** Buy one seed of a crop with coins. Returns true when bought. */
export function buySeed(world, type) {
  const crop = CROPS[type];
  if (world.coins < crop.cost) return false;
  world.coins -= crop.cost;
  world.seeds[type] += 1;
  return true;
}
