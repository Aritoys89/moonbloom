// pests.js — one job: moths and slugs — spawn, move, eat, get shooed.
// Both are silhouette-first and clearly distinct from plants: moths drift down
// from the dark sky onto blooming crops; slugs crawl in from the garden edges
// along the bottom rows and eat sprouts.
import { TUNING, GRID, bedCenter, bedRect } from './config.js';
import { stageOf } from './config.js';

export function spawnMoth(world) {
  if (world.pests.length >= TUNING.maxPests) return;
  // Only worth spawning when something is blooming or ready to eat.
  const targets = world.beds.filter((b) => b.crop && !b.crop.wilted && b.crop.growth >= 40);
  if (targets.length === 0) return;
  const target = targets[Math.floor(world.rng() * targets.length)];
  const c = bedCenter(target.col, target.row);
  world.pests.push({
    kind: 'moth', x: 80 + world.rng() * 1100, y: -20,
    tx: c.x, ty: c.y - 26,
    state: 'fly', t: 0, target,
  });
}

export function spawnSlug(world) {
  if (world.pests.length >= TUNING.maxPests) return;
  const targets = world.beds.filter((b) => b.crop && !b.crop.wilted && b.crop.growth < 40);
  if (targets.length === 0) return;
  const target = targets[Math.floor(world.rng() * targets.length)];
  const c = bedCenter(target.col, target.row);
  const fromLeft = world.rng() < 0.5;
  world.pests.push({
    kind: 'slug',
    x: fromLeft ? GRID.x - 30 : GRID.x + GRID.cols * (GRID.w + GRID.gx) + 30,
    y: c.y + 30,
    tx: c.x, ty: c.y + 30,
    state: 'crawl', t: 0, target,
  });
}

function moveToward(pest, dt, speed) {
  const dx = pest.tx - pest.x;
  const dy = pest.ty - pest.y;
  const d = Math.hypot(dx, dy);
  if (d < 4) return true;
  const step = Math.min(d, speed * dt);
  pest.x += (dx / d) * step;
  pest.y += (dy / d) * step;
  return false;
}

/** One night step for every pest. Eating lowers the target crop's growth. */
export function updatePests(world, dt) {
  for (const pest of world.pests) {
    pest.t += dt;
    if (pest.kind === 'moth') {
      if (pest.state === 'fly') {
        // Drift with a little flutter.
        pest.x += Math.sin(pest.t * 9) * 22 * dt;
        if (moveToward(pest, dt, 95)) pest.state = 'eat';
      } else if (pest.state === 'eat') {
        const bed = pest.target;
        if (!bed.crop || bed.crop.wilted || bed.crop.growth < 40) {
          pest.state = 'leave';
        } else {
          bed.crop.growth = Math.max(0, bed.crop.growth - TUNING.mothEatPerSecond * dt);
          if (pest.t > 9) pest.state = 'leave';
        }
      } else if (pest.state === 'leave') {
        pest.y -= 70 * dt;
        pest.x += Math.sin(pest.t * 9) * 30 * dt;
      }
    } else {
      // Slug: slow crawl, then chew.
      if (pest.state === 'crawl') {
        if (moveToward(pest, dt, 26)) pest.state = 'eat';
      } else if (pest.state === 'eat') {
        const bed = pest.target;
        if (!bed.crop || bed.crop.wilted || bed.crop.growth >= 40) {
          pest.state = 'leave';
        } else {
          bed.crop.growth = Math.max(0, bed.crop.growth - TUNING.slugEatPerSecond * dt);
          if (pest.t > 8) pest.state = 'leave';
        }
      } else if (pest.state === 'leave') {
        pest.y += 40 * dt;
      }
    }
  }
  // Drop pests that flew off or finished leaving.
  world.pests = world.pests.filter((p) => p.y > -60 && p.y < 780 && p.x > -80 && p.x < 1360);
}

/** Click a pest with the lantern (or the dew can) to shoo it away. */
export function shooAt(world, x, y) {
  for (let i = 0; i < world.pests.length; i += 1) {
    const p = world.pests[i];
    const dx = p.x - x;
    const dy = p.y - y;
    const radius = p.kind === 'moth' ? 30 : 26;
    if (dx * dx + dy * dy <= radius * radius) {
      world.pests.splice(i, 1);
      world.score += TUNING.shooScore;
      world.stats.shooed += 1;
      return p;
    }
  }
  return null;
}

/** Which bed, if any, a point belongs to — pests sit on beds, so reuse beds. */
export function pestBedRect(pest) {
  if (!pest.target) return null;
  return bedRect(pest.target.col, pest.target.row);
}

export { stageOf };
