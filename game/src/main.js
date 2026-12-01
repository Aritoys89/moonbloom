// main.js — one job: run the game.
// The frame loop, the day / night / dawn / end state machine, every player
// action (plant, water, harvest, compost, shoo, buy), particles, and the
// screenshot hook (?shot=N) plus the test hook (window.__mb).
import {
  W, H, PALETTE, CROPS, CROP_KEYS, GRID, TUNING, TOOLS, UI,
  bedRect, bedCenter, gardenRight, gardenBottom,
} from './config.js';
import { createWorld, bedAtIndex, seasonOf, PHASE_TITLE, PHASE_DAY, PHASE_NIGHT, PHASE_DAWN, PHASE_END, isReady, isWilted } from './world.js';
import { plantSeed, waterBed, harvestCrop, compostCrop, buySeed, growNight, ageReadyCrops } from './plants.js';
import { spawnMoth, spawnSlug, updatePests, shooAt } from './pests.js';
import { attachInput, uiHit } from './input.js';
import { draw } from './render.js';
import { sfx, setMuted, ensureAudio } from './audio.js';
import { stageShot } from './shots.js';

const SHOT_SEED = 20261202;

export function createGame(canvas) {
  const ctx = canvas.getContext('2d');
  const params = new URLSearchParams(window.location.search);
  const shotName = params.get('shot');
  const seedParam = Number(params.get('seed'));
  const seed = Number.isFinite(seedParam) && seedParam > 0 ? seedParam : SHOT_SEED;

  const game = {
    world: createWorld(seed),
    canvas,
    mouse: null,
    hover: null,
    frozen: false, // screenshot mode: state staged, frame frozen
    shotLabel: null,
    lastTs: 0,
  };

  game.mouse = attachInput(canvas, game);

  // ---- particles -------------------------------------------------------
  function burst(x, y, kind, color, n, speed, size) {
    for (let i = 0; i < n; i += 1) {
      const a = (i / n) * Math.PI * 2 + game.world.rng() * 0.6;
      const v = speed * (0.4 + game.world.rng() * 0.8);
      game.world.particles.push({
        x, y,
        vx: Math.cos(a) * v, vy: Math.sin(a) * v - speed * 0.3,
        life: 0.7 + game.world.rng() * 0.5, maxLife: 1.2,
        size, color, kind,
      });
    }
  }
  function popup(x, y, text, color) {
    game.world.popups.push({ x, y, text, life: 1.2, color });
  }
  function updateParticles(dt) {
    const w = game.world;
    for (const p of w.particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 60 * dt;
      p.life -= dt;
    }
    w.particles = w.particles.filter((p) => p.life > 0);
    for (const pop of w.popups) pop.life -= dt;
    w.popups = w.popups.filter((p) => p.life > 0);
    if (w.gardenerPoseT > 0) w.gardenerPoseT -= dt;
    if (w.lanternGlow) {
      w.lanternGlow.t -= dt;
      if (w.lanternGlow.t <= 0) w.lanternGlow = null;
    }
  }

  // ---- phase transitions ------------------------------------------------
  function beginDay() {
    const w = game.world;
    w.phase = PHASE_DAY;
    w.phaseT = 0;
    w.nightT = 0;
  }
  function beginNight() {
    const w = game.world;
    w.phase = PHASE_NIGHT;
    w.phaseT = 0;
    w.nightT = 0;
    w.beamX = GRID.x - 40;
    w.mothTimer = TUNING.mothEverySeconds;
    w.slugTimer = TUNING.slugEverySeconds;
    sfx.moth();
  }
  function beginDawn() {
    const w = game.world;
    ageReadyCrops(w);
    w.pests = []; // dawn scatters the moths and slugs
    const harvested = w.stats.harvested;
    const season = seasonOf(w.day);
    w.dawnTally = {
      harvested: w._nightHarvests || 0,
      coins: w._nightCoins || 0,
      text: `Night ${w.day} done — the garden rests till dusk`,
      season: season.name,
      bonus: season.bonusName,
    };
    w._nightHarvests = 0;
    w._nightCoins = 0;
    w.phase = PHASE_DAWN;
    w.phaseT = 0;
    sfx.dawn();
    // Win check: 500 coins before Winter ends.
    if (w.coins >= 500) {
      endGame(true);
      return;
    }
    if (w.day >= 28) {
      endGame(false);
    }
  }
  function endGame(won) {
    const w = game.world;
    w.phase = PHASE_END;
    w.won = won;
    w.score += w.coins + w.basket * 5;
    if (won) sfx.win(); else sfx.dawn();
  }
  function advanceDay() {
    const w = game.world;
    w.day += 1;
    beginDay();
  }

  // ---- player actions ---------------------------------------------------
  function useToolOnBed(bed) {
    const w = game.world;
    const c = bedCenter(bed.col, bed.row);
    if (w.phase !== PHASE_DAY && w.phase !== PHASE_NIGHT) return;
    if (w.tool === 'seeds') {
      if (bed.crop) { sfx.error(); return; }
      if (plantSeed(w, bed, w.selectedCrop)) {
        burst(c.x, c.y + 20, 'puff', PALETTE.cream, 8, 40, 5);
        sfx.plant();
      } else {
        popup(c.x, c.y - 10, 'No seeds — press B to buy', PALETTE.gold);
        sfx.error();
      }
    } else if (w.tool === 'water') {
      waterBed(w, bed);
      w.gardenerPose = 'water';
      w.gardenerPoseT = 0.6;
      // Droplet arc from the gardener's can to the bed.
      const gx = UI.gardener.x + 55;
      const gy = UI.gardener.y - 10;
      for (let i = 0; i < 10; i += 1) {
        const t = i / 10;
        w.particles.push({
          x: gx + (c.x - gx) * t,
          y: gy + (c.y - gy) * t - Math.sin(t * Math.PI) * 70,
          vx: 20, vy: 30, life: 0.5 + t * 0.3, maxLife: 0.8,
          size: 3, color: PALETTE.cream, kind: 'droplet',
        });
      }
      burst(c.x, c.y, 'sparkle', PALETTE.gold, 10, 60, 4);
      sfx.water();
    } else if (w.tool === 'basket') {
      if (isWilted(bed)) {
        const coins = compostCrop(w, bed);
        burst(c.x, c.y, 'puff', PALETTE.lime, 8, 40, 5);
        popup(c.x, c.y - 20, `+${coins} compost`, PALETTE.lime);
        sfx.plant();
      } else if (isReady(bed)) {
        const crop = CROPS[bed.crop.type];
        const coins = harvestCrop(w, bed);
        w._nightHarvests = (w._nightHarvests || 0) + 1;
        w._nightCoins = (w._nightCoins || 0) + coins;
        burst(c.x, c.y - 10, 'petal', crop.petal, 14, 90, 5);
        burst(c.x, c.y - 10, 'sparkle', PALETTE.gold, 8, 70, 4);
        popup(c.x, c.y - 30, `+${coins}`, PALETTE.gold);
        sfx.harvest();
      } else if (bed.crop) {
        popup(c.x, c.y - 10, 'Not ready yet', PALETTE.cream);
        sfx.error();
      }
    } else if (w.tool === 'lantern') {
      shooPestAt(c.x, c.y);
      w.lanternGlow = { x: c.x, y: c.y, t: 4 };
      burst(c.x, c.y, 'sparkle', PALETTE.gold, 8, 50, 4);
      sfx.shoo();
    }
  }
  function shooPestAt(x, y) {
    const w = game.world;
    const pest = shooAt(w, x, y);
    if (pest) {
      burst(pest.x, pest.y, 'sparkle', PALETTE.gold, 10, 70, 4);
      popup(pest.x, pest.y - 16, 'Shooed!', PALETTE.gold);
      sfx.shoo();
      return true;
    }
    return false;
  }

  // ---- input handlers (called by input.js) ------------------------------
  game.hoverBed = (x, y) => {
    const hit = uiHit(game.world, x, y);
    return hit && hit.type === 'bed' ? { col: hit.col, row: hit.row } : null;
  };
  game.clickAt = (x, y) => {
    const w = game.world;
    ensureAudio();
    if (w.phase === PHASE_TITLE || w.phase === PHASE_END) return;
    const hit = uiHit(w, x, y);
    if (!hit) return;
    if (hit.type === 'tool') { game.selectTool(TOOLS[hit.index].key); return; }
    if (hit.type === 'pouch') {
      w.selectedCrop = CROP_KEYS[hit.index];
      w.tool = 'seeds';
      sfx.click();
      return;
    }
    if (hit.type === 'buy') { game.buySelectedSeed(); return; }
    if (hit.type === 'basket') { w.tool = 'basket'; sfx.click(); return; }
    if (hit.type === 'bed') {
      // Pests are shooed by clicking them directly with lantern or can.
      if ((w.tool === 'lantern' || w.tool === 'water') && shooPestAt(x, y)) return;
      useToolOnBed(bedAtIndex(w, hit.col, hit.row));
    }
  };
  game.selectTool = (key) => {
    game.world.tool = key;
    sfx.click();
  };
  game.cycleCrop = () => {
    const w = game.world;
    const i = CROP_KEYS.indexOf(w.selectedCrop);
    w.selectedCrop = CROP_KEYS[(i + 1) % CROP_KEYS.length];
    sfx.click();
  };
  game.buySelectedSeed = () => {
    const w = game.world;
    if (w.phase !== PHASE_DAY && w.phase !== PHASE_NIGHT) return;
    if (buySeed(w, w.selectedCrop)) {
      popup(920, 590, `+1 ${CROPS[w.selectedCrop].name} seed`, PALETTE.gold);
      sfx.harvest();
    } else {
      popup(920, 590, 'Not enough coins', PALETTE.gold);
      sfx.error();
    }
  };
  game.toggleMute = () => {
    const w = game.world;
    w.muted = !w.muted;
    setMuted(w.muted);
  };
  game.restart = () => {
    game.world = createWorld(game.world.seed);
    game.frozen = false;
    game.shotLabel = null;
  };
  game.pressEnter = () => {
    const w = game.world;
    ensureAudio();
    if (w.phase === PHASE_TITLE) { beginDay(); sfx.click(); }
    else if (w.phase === PHASE_END) { game.restart(); beginDay(); }
  };
  game.pressSpace = () => {
    const w = game.world;
    if (w.phase === PHASE_DAY) beginNight();
    else if (w.phase === PHASE_NIGHT) beginDawn();
    else if (w.phase === PHASE_DAWN) {
      if (w.day >= 28) endGame(w.coins >= 500);
      else advanceDay();
    }
  };

  // ---- simulation -------------------------------------------------------
  function step(dt) {
    const w = game.world;
    w.time += dt;
    w.phaseT += dt;
    updateParticles(dt);
    if (w.phase === PHASE_DAY) {
      if (w.phaseT >= TUNING.daySeconds) beginNight();
    } else if (w.phase === PHASE_NIGHT) {
      w.nightT += dt;
      // Moonbeam sweeps left to right across the garden, one pass per night.
      const frac = Math.min(1, w.nightT / TUNING.nightSeconds);
      w.beamX = GRID.x - 40 + frac * (gardenRight() - GRID.x + 80);
      growNight(w, dt);
      // Pests.
      w.mothTimer -= dt;
      if (w.mothTimer <= 0) { spawnMoth(w); w.mothTimer = TUNING.mothEverySeconds; }
      w.slugTimer -= dt;
      if (w.slugTimer <= 0) { spawnSlug(w); w.slugTimer = TUNING.slugEverySeconds; }
      updatePests(w, dt);
      if (w.nightT >= TUNING.nightSeconds) beginDawn();
    }
  }

  function frame(ts) {
    const dt = Math.min(0.05, (ts - game.lastTs) / 1000 || 0.016);
    game.lastTs = ts;
    if (!game.frozen) step(dt);
    draw(ctx, game.world, game.mouse);
    requestAnimationFrame(frame);
  }

  // ---- screenshot staging ----------------------------------------------
  if (shotName) {
    const label = stageShot(shotName, game.world, { burst, popup });
    game.frozen = true;
    game.shotLabel = label;
    // One deterministic draw so the frame is exact even before rAF fires.
    draw(ctx, game.world, { mouseIn: false, mouseX: -100, mouseY: -100 });
  }
  requestAnimationFrame(frame);

  // ---- test / debug hook -------------------------------------------------
  // Lets a headless test drive the real rules: plant, water, run a night,
  // harvest — without changing anything a human player sees.
  window.__mb = {
    game,
    world: () => game.world,
    state: () => ({
      phase: game.world.phase, day: game.world.day, coins: game.world.coins,
      seeds: { ...game.world.seeds }, basket: game.world.basket,
      planted: game.world.beds.filter((b) => b.crop).length,
      ready: game.world.beds.filter((b) => isReady(b)).length,
      pests: game.world.pests.length,
    }),
    click: (x, y) => game.clickAt(x, y),
    key: (k) => {
      if (k === ' ') game.pressSpace();
      else if (k === 'Enter') game.pressEnter();
      else if (k === 'q') game.cycleCrop();
      else if (k === 'b') game.buySelectedSeed();
      else if (k === 'm') game.toggleMute();
      else if (k === 'r') game.restart();
      else if (['1', '2', '3', '4'].includes(k)) game.selectTool(TOOLS[Number(k) - 1].key);
    },
    runNight: () => {
      // Simulate a whole night in fixed steps (the real update path).
      const w = game.world;
      if (w.phase === PHASE_DAY) beginNight();
      if (w.phase !== PHASE_NIGHT) return false;
      for (let t = 0; t < TUNING.nightSeconds; t += 1 / 30) step(1 / 30);
      return w.phase === PHASE_DAWN;
    },
    runSeconds: (seconds) => {
      // Simulate N seconds of the current phase in fixed steps.
      for (let t = 0; t < seconds; t += 1 / 30) step(1 / 30);
      return game.world.phase;
    },
    runDay: () => {
      const w = game.world;
      if (w.phase !== PHASE_DAY) return false;
      for (let t = 0; t < TUNING.daySeconds; t += 1 / 30) step(1 / 30);
      return w.phase === PHASE_NIGHT;
    },
  };

  return game;
}

const canvas = document.getElementById('game');
createGame(canvas);
