// render.js — one job: draw everything on the canvas.
// Value structure: dark desaturated sky, mid beds, plants + gold glow brightest.
// Gold is reserved for the moon, the beam, glow, CTA text and ready sparkles.
import {
  W, H, PALETTE, CROPS, CROP_KEYS, SEASONS, GRID, MOON, BEAM_HALF, TUNING,
  TOOLS, UI, bedRect, bedCenter, gardenRight, gardenBottom,
  toolButtonRect, pouchCardRect, pointIn,
} from './config.js';
import { stageOf } from './config.js';
import { PHASE_TITLE, PHASE_DAY, PHASE_NIGHT, PHASE_DAWN, PHASE_END, isReady, isWilted, seasonOf, nightInSeason, seasonIndexOf } from './world.js';

const SERIF = "Georgia, 'Times New Roman', serif";
const SANS = "Verdana, Geneva, sans-serif";

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function star(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2;
    const rad = i % 2 === 0 ? r : r * 0.35;
    const px = x + Math.cos(a) * rad;
    const py = y + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}

function hash01(i) {
  const v = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return v - Math.floor(v);
}

export function drawSky(ctx, world) {
  const dawn = world.phase === PHASE_DAWN ? 1 : 0;
  const g = ctx.createLinearGradient(0, 0, 0, H);
  if (dawn) {
    g.addColorStop(0, '#3a4668');
    g.addColorStop(0.55, '#7a5a5c');
    g.addColorStop(1, '#ffd76a');
  } else if (world.phase === PHASE_DAY) {
    g.addColorStop(0, '#232f52');
    g.addColorStop(1, '#2e3a5c');
  } else {
    g.addColorStop(0, '#141d33');
    g.addColorStop(0.6, PALETTE.night);
    g.addColorStop(1, PALETTE.violet);
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // Stars (not at dawn).
  if (!dawn) {
    for (let i = 0; i < 90; i += 1) {
      const x = hash01(i) * W;
      const y = hash01(i + 500) * 300;
      const tw = 0.35 + 0.65 * Math.abs(Math.sin(world.time * 0.8 + i));
      ctx.globalAlpha = 0.25 + 0.55 * tw;
      ctx.fillStyle = PALETTE.cream;
      ctx.fillRect(x, y, 2, 2);
    }
    ctx.globalAlpha = 1;
  }
  // Vignette.
  const vg = ctx.createRadialGradient(W / 2, H / 2, H * 0.45, W / 2, H / 2, H * 0.95);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, 'rgba(10,14,28,0.55)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, W, H);
}

export function drawMoon(ctx, world) {
  const dawn = world.phase === PHASE_DAWN;
  const alpha = dawn ? 0.35 : world.phase === PHASE_DAY ? 0.55 : 1;
  ctx.save();
  ctx.globalAlpha = alpha;
  // Glow.
  const glow = ctx.createRadialGradient(MOON.x, MOON.y, MOON.r * 0.5, MOON.x, MOON.y, MOON.r * 3.2);
  glow.addColorStop(0, 'rgba(255,215,106,0.35)');
  glow.addColorStop(1, 'rgba(255,215,106,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(MOON.x - MOON.r * 3.2, MOON.y - MOON.r * 3.2, MOON.r * 6.4, MOON.r * 6.4);
  // Disc + craters.
  ctx.fillStyle = PALETTE.gold;
  ctx.beginPath();
  ctx.arc(MOON.x, MOON.y, MOON.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(180,140,50,0.5)';
  ctx.beginPath(); ctx.arc(MOON.x - 12, MOON.y - 8, 7, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(MOON.x + 10, MOON.y + 12, 5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(MOON.x + 14, MOON.y - 14, 4, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

export function drawBeam(ctx, world) {
  if (world.phase !== PHASE_NIGHT) return;
  const topX = MOON.x;
  const topY = MOON.y + MOON.r * 0.6;
  const botY = gardenBottom() + 8;
  const cx = world.beamX;
  const spread = BEAM_HALF;
  // Outer soft band, then a brighter core.
  for (const [half, alpha] of [[spread * 1.5, 0.16], [spread, 0.28]]) {
    ctx.fillStyle = `rgba(255,215,106,${alpha})`;
    ctx.beginPath();
    ctx.moveTo(topX - 14, topY);
    ctx.lineTo(topX + 14, topY);
    ctx.lineTo(cx + half, botY);
    ctx.lineTo(cx - half, botY);
    ctx.closePath();
    ctx.fill();
  }
  // Lit ground strip.
  ctx.fillStyle = 'rgba(255,215,106,0.18)';
  ctx.fillRect(cx - spread, GRID.y - 6, spread * 2, gardenBottom() - GRID.y + 14);
}

function drawBed(ctx, world, bed) {
  const r = bedRect(bed.col, bed.row);
  const cx = r.x + r.w / 2;
  const cy = r.y + r.h / 2;
  // Contact shadow + soil.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  rr(ctx, r.x + 3, r.y + 5, r.w, r.h, 12);
  ctx.fill();
  const wet = bed.moisture / 100;
  ctx.fillStyle = wet > 0.5 ? '#5d3f27' : PALETTE.soil;
  rr(ctx, r.x, r.y, r.w, r.h, 12);
  ctx.fill();
  // Furrows.
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  ctx.lineWidth = 3;
  for (let i = 1; i <= 3; i += 1) {
    const y = r.y + (r.h / 4) * i;
    ctx.beginPath(); ctx.moveTo(r.x + 10, y); ctx.lineTo(r.x + r.w - 10, y); ctx.stroke();
  }
  // Moisture bar along the bed's bottom edge.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fillRect(r.x + 10, r.y + r.h - 10, r.w - 20, 4);
  ctx.fillStyle = PALETTE.lime;
  ctx.fillRect(r.x + 10, r.y + r.h - 10, (r.w - 20) * wet, 4);
  // Glisten when freshly watered.
  if (bed.moisture > 75) {
    ctx.fillStyle = 'rgba(242,234,216,0.25)';
    ctx.beginPath(); ctx.ellipse(cx - 30, r.y + 18, 16, 4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx + 34, r.y + 30, 12, 3, 0, 0, Math.PI * 2); ctx.fill();
  }
  if (bed.crop) drawPlant(ctx, world, bed, cx, cy);
  // READY tag: a small gold pill at the bed's top-left corner.
  if (isReady(bed)) {
    ctx.fillStyle = PALETTE.gold;
    rr(ctx, r.x + 8, r.y + 6, 52, 16, 8);
    ctx.fill();
    ctx.fillStyle = PALETTE.night;
    ctx.font = `700 10px ${SANS}`;
    ctx.textAlign = 'center';
    ctx.fillText('READY', r.x + 34, r.y + 18);
  }
  // Hover outline.
  if (world.hover && world.hover.col === bed.col && world.hover.row === bed.row) {
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 3;
    rr(ctx, r.x - 2, r.y - 2, r.w + 4, r.h + 4, 14);
    ctx.stroke();
  }
}

function drawPlant(ctx, world, bed, cx, cy) {
  const crop = CROPS[bed.crop.type];
  const stage = stageOf(bed.crop.growth);
  const inBeam = world.phase === PHASE_NIGHT
    && Math.abs(cx - world.beamX) <= BEAM_HALF;
  const pop = bed.crop.pop > 0 ? 1 + bed.crop.pop * 0.25 : 1;
  const baseY = bedRect(bed.col, bed.row).y + bedRect(bed.col, bed.row).h - 16;
  ctx.save();
  ctx.translate(cx, baseY);
  ctx.scale(pop, pop);
  if (bed.crop.wilted) {
    // Drooping, brown-violet stem.
    ctx.strokeStyle = '#4a3a55';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(14, -18, 22, -8); ctx.stroke();
    ctx.fillStyle = '#4a3a55';
    ctx.beginPath(); ctx.ellipse(24, -6, 9, 4, 0.6, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    return;
  }
  if (stage === 0) {
    // Seed mound.
    ctx.fillStyle = '#3d2c1c';
    ctx.beginPath(); ctx.ellipse(0, -2, 14, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = PALETTE.cream;
    ctx.beginPath(); ctx.arc(0, -6, 3, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    return;
  }
  // Stem for stages 1-4.
  const stemH = stage === 1 ? 14 : stage === 2 ? 24 : stage === 3 ? 34 : 40;
  ctx.strokeStyle = PALETTE.leaf;
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(3, -stemH / 2, 0, -stemH); ctx.stroke();
  if (stage === 1) {
    // Two sprout leaves.
    ctx.fillStyle = PALETTE.lime;
    ctx.beginPath(); ctx.ellipse(-9, -stemH + 2, 10, 5, -0.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(9, -stemH + 2, 10, 5, 0.5, 0, Math.PI * 2); ctx.fill();
  } else if (stage === 2) {
    // Bud.
    ctx.fillStyle = PALETTE.leaf;
    ctx.beginPath(); ctx.ellipse(-10, -14, 9, 4, -0.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(10, -16, 9, 4, 0.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = crop.petal;
    ctx.beginPath(); ctx.arc(0, -stemH - 2, 7, 0, Math.PI * 2); ctx.fill();
  } else {
    // Bloom / ready flower head.
    const headR = stage === 3 ? 13 : 18;
    const hy = -stemH - 6;
    // Leaves.
    ctx.fillStyle = PALETTE.leaf;
    ctx.beginPath(); ctx.ellipse(-12, -16, 11, 5, -0.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(12, -18, 11, 5, 0.5, 0, Math.PI * 2); ctx.fill();
    if (bed.crop.type === 'lunarpumpkin' && stage === 4) {
      // Big round pumpkin on the soil.
      ctx.fillStyle = PALETTE.leaf;
      ctx.beginPath(); ctx.ellipse(0, -10, 26, 20, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#3f7a4a';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(-10, -28); ctx.quadraticCurveTo(0, -8, -10, 8); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(10, -28); ctx.quadraticCurveTo(0, -8, 10, 8); ctx.stroke();
      ctx.strokeStyle = PALETTE.leaf;
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(0, -28); ctx.lineTo(4, -38); ctx.stroke();
    } else if (bed.crop.type === 'starberry' && stage >= 3) {
      // Cluster of gold berries.
      for (const [bx, by, br] of [[-8, -8, 6], [8, -10, 6], [0, -18, 7], [-3, -2, 5], [6, -2, 5]]) {
        ctx.fillStyle = PALETTE.gold;
        ctx.beginPath(); ctx.arc(bx, hy + by + 12, br, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.5)';
        ctx.beginPath(); ctx.arc(bx - 2, hy + by + 10, 2, 0, Math.PI * 2); ctx.fill();
      }
    } else if (bed.crop.type === 'emberroot' && stage >= 3) {
      // Glowing root bulb at the soil line, lime fronds above.
      ctx.fillStyle = PALETTE.lime;
      ctx.beginPath(); ctx.ellipse(0, -6, 16, 9, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = PALETTE.lime;
      ctx.lineWidth = 3;
      for (const a of [-0.9, -0.45, 0, 0.45, 0.9]) {
        ctx.beginPath(); ctx.moveTo(0, -12);
        ctx.quadraticCurveTo(Math.sin(a) * 14, -26, Math.sin(a) * 20, -34); ctx.stroke();
      }
    } else {
      // Petalled flower (moonpetal / generic bloom).
      const glowOn = (stage === 4 && crop.glow) || inBeam;
      if (glowOn) {
        const glow = ctx.createRadialGradient(0, hy, 2, 0, hy, headR * 2.6);
        glow.addColorStop(0, 'rgba(255,215,106,0.55)');
        glow.addColorStop(1, 'rgba(255,215,106,0)');
        ctx.fillStyle = glow;
        ctx.beginPath(); ctx.arc(0, hy, headR * 2.6, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = crop.petal;
      for (let i = 0; i < 6; i += 1) {
        const a = (i / 6) * Math.PI * 2;
        ctx.beginPath();
        ctx.ellipse(Math.cos(a) * headR * 0.62, hy + Math.sin(a) * headR * 0.62, headR * 0.55, headR * 0.32, a, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = PALETTE.gold;
      ctx.beginPath(); ctx.arc(0, hy, headR * 0.34, 0, Math.PI * 2); ctx.fill();
    }
    if (stage === 4) {
      // Ready sparkles — gold, always on a ready crop.
      const t = world.time * 2;
      for (let i = 0; i < 3; i += 1) {
        const a = t + (i / 3) * Math.PI * 2;
        star(ctx, Math.cos(a) * 26, -stemH - 6 + Math.sin(a) * 16, 4, PALETTE.gold);
      }
    }
  }
  ctx.restore();
}

function drawGardener(ctx, world) {
  const g = UI.gardener;
  const watering = world.gardenerPose === 'water' && world.gardenerPoseT > 0;
  const tilt = watering ? -0.5 : -0.15;
  // Contact shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath(); ctx.ellipse(g.x, g.y + 34, 34, 8, 0, 0, Math.PI * 2); ctx.fill();
  ctx.save();
  ctx.translate(g.x, g.y);
  // Robe (cream) with violet hood.
  ctx.fillStyle = PALETTE.cream;
  ctx.beginPath();
  ctx.moveTo(-14, 34); ctx.quadraticCurveTo(-18, -6, -8, -14);
  ctx.lineTo(8, -14); ctx.quadraticCurveTo(18, -6, 14, 34);
  ctx.closePath(); ctx.fill();
  // Hood + wide-brim hat.
  ctx.fillStyle = PALETTE.violet;
  ctx.beginPath(); ctx.arc(0, -18, 12, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#3a4a72';
  ctx.beginPath(); ctx.ellipse(0, -26, 24, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = PALETTE.gold;
  ctx.beginPath(); ctx.arc(0, -26, 4, 0, Math.PI * 2); ctx.fill();
  // Face: two glowing cyan-oval eyes? No — palette-locked: cream face, dark eyes.
  ctx.fillStyle = PALETTE.cream;
  ctx.beginPath(); ctx.arc(4, -18, 8, -0.4, Math.PI * 0.9); ctx.fill();
  ctx.fillStyle = PALETTE.night;
  ctx.beginPath(); ctx.arc(6, -19, 1.6, 0, Math.PI * 2); ctx.fill();
  // Arm + watering can (cream can, held out toward the beds).
  ctx.strokeStyle = PALETTE.cream;
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(8, -4); ctx.lineTo(26, 4); ctx.stroke();
  ctx.save();
  ctx.translate(30, 8);
  ctx.rotate(tilt);
  // Can body.
  ctx.fillStyle = PALETTE.cream;
  rr(ctx, -12, -10, 24, 20, 5); ctx.fill();
  // Spout.
  ctx.strokeStyle = PALETTE.cream;
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(10, -6); ctx.lineTo(24, -16); ctx.stroke();
  // Handle.
  ctx.strokeStyle = PALETTE.violet;
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(-13, 0, 7, Math.PI * 0.5, Math.PI * 1.5); ctx.stroke();
  // Rose (sprinkler head).
  ctx.fillStyle = PALETTE.gold;
  ctx.beginPath(); ctx.arc(25, -17, 4, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ctx.restore();
  // Name tag.
  ctx.fillStyle = PALETTE.cream;
  ctx.font = `600 12px ${SANS}`;
  ctx.textAlign = 'center';
  ctx.fillText('Nara', g.x, g.y + 52);
}

function drawPests(ctx, world) {
  for (const p of world.pests) {
    if (p.kind === 'moth') {
      const flap = Math.sin(p.t * 18) * 0.7;
      ctx.save();
      ctx.translate(p.x, p.y);
      // Wings — cream, flapping.
      ctx.fillStyle = 'rgba(242,234,216,0.9)';
      ctx.beginPath(); ctx.ellipse(-8, -4, 10, 5, -0.5 + flap * 0.3, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(8, -4, 10, 5, 0.5 - flap * 0.3, 0, Math.PI * 2); ctx.fill();
      // Body — dark violet silhouette.
      ctx.fillStyle = '#241a3a';
      ctx.beginPath(); ctx.ellipse(0, 0, 4, 9, 0, 0, Math.PI * 2); ctx.fill();
      // Antennae.
      ctx.strokeStyle = '#241a3a';
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(-2, -8); ctx.lineTo(-6, -14); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(2, -8); ctx.lineTo(6, -14); ctx.stroke();
      ctx.restore();
    } else {
      // Slug: low violet blob with antennae, lime slime trail.
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.strokeStyle = 'rgba(168,216,110,0.5)';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(-16, 10); ctx.lineTo(16, 10); ctx.stroke();
      ctx.fillStyle = '#4a3a6e';
      ctx.beginPath(); ctx.ellipse(0, 0, 16, 9, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#5d4a8e';
      ctx.beginPath(); ctx.arc(12, -6, 7, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#4a3a6e';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(10, -12); ctx.lineTo(8, -18); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(14, -12); ctx.lineTo(16, -18); ctx.stroke();
      ctx.fillStyle = PALETTE.cream;
      ctx.beginPath(); ctx.arc(11, -7, 1.5, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
  }
}

function drawFireflies(ctx, world) {
  for (const f of world.fireflies) {
    const x = f.x + Math.sin(world.time * f.speed + f.phase) * 14;
    const y = f.y + Math.cos(world.time * f.speed * 0.8 + f.phase) * 10;
    const a = 0.25 + 0.55 * Math.abs(Math.sin(world.time * 1.4 + f.phase));
    ctx.globalAlpha = a;
    ctx.fillStyle = PALETTE.gold;
    ctx.beginPath(); ctx.arc(x, y, 2, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawParticles(ctx, world) {
  for (const p of world.particles) {
    const a = Math.max(0, p.life / p.maxLife);
    ctx.globalAlpha = a;
    if (p.kind === 'sparkle') {
      star(ctx, p.x, p.y, p.size * (0.5 + a), p.color);
    } else if (p.kind === 'droplet') {
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.ellipse(p.x, p.y, 2.5, 4, 0, 0, Math.PI * 2); ctx.fill();
    } else if (p.kind === 'petal') {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.life * 3);
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.ellipse(0, 0, p.size, p.size * 0.55, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    } else {
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size * a + 1, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
  for (const pop of world.popups) {
    const a = Math.max(0, pop.life / 1.2);
    ctx.globalAlpha = a;
    ctx.fillStyle = pop.color;
    ctx.font = `700 20px ${SERIF}`;
    ctx.textAlign = 'center';
    ctx.fillText(pop.text, pop.x, pop.y - (1.2 - pop.life) * 30);
  }
  ctx.globalAlpha = 1;
}

function drawTopBar(ctx, world) {
  ctx.fillStyle = 'rgba(46,58,92,0.92)';
  ctx.fillRect(0, 0, W, UI.topBar.h);
  ctx.fillStyle = 'rgba(255,215,106,0.9)';
  ctx.fillRect(0, UI.topBar.h, W, 2);
  // Title + phase.
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.cream;
  ctx.font = `700 24px ${SERIF}`;
  ctx.fillText('MOONBLOOM', 24, 30);
  ctx.font = `600 13px ${SANS}`;
  const phaseLabel = world.phase === PHASE_DAY ? 'DAY — plant & plan'
    : world.phase === PHASE_NIGHT ? 'NIGHT — the moonbeam feeds the garden'
    : world.phase === PHASE_DAWN ? 'DAWN — harvest tally'
    : world.phase === PHASE_END ? 'THE GARDEN SLEEPS'
    : 'THE NIGHT GARDEN';
  ctx.fillStyle = PALETTE.gold;
  ctx.fillText(phaseLabel, 24, 52);
  // Coins.
  ctx.fillStyle = PALETTE.gold;
  ctx.beginPath(); ctx.arc(300, 32, 13, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = PALETTE.night;
  ctx.font = `700 15px ${SERIF}`;
  ctx.textAlign = 'center';
  ctx.fillText('C', 300, 37);
  ctx.fillStyle = PALETTE.cream;
  ctx.font = `700 22px ${SERIF}`;
  ctx.textAlign = 'left';
  ctx.fillText(`${world.coins}`, 320, 39);
  ctx.font = `600 11px ${SANS}`;
  ctx.fillStyle = 'rgba(242,234,216,0.7)';
  ctx.fillText(`goal ${500}`, 320, 55);
  // Season calendar strip.
  const cal = UI.calendar;
  const curSeason = seasonIndexOf(world.day);
  for (let s = 0; s < SEASONS.length; s += 1) {
    const x = cal.x + s * cal.seasonW;
    const isCurrent = s === curSeason;
    ctx.fillStyle = isCurrent ? 'rgba(255,215,106,0.16)' : 'rgba(0,0,0,0.18)';
    rr(ctx, x, cal.y, cal.seasonW - 8, cal.h, 8);
    ctx.fill();
    if (isCurrent) {
      ctx.strokeStyle = PALETTE.gold;
      ctx.lineWidth = 2;
      rr(ctx, x, cal.y, cal.seasonW - 8, cal.h, 8);
      ctx.stroke();
    }
    ctx.fillStyle = isCurrent ? PALETTE.gold : PALETTE.cream;
    ctx.font = `700 12px ${SANS}`;
    ctx.textAlign = 'left';
    ctx.fillText(SEASONS[s].name.toUpperCase(), x + 8, cal.y + 16);
    // Day dots.
    for (let d = 0; d < 7; d += 1) {
      const dayNum = s * 7 + d + 1;
      const dx = x + 12 + d * 18;
      const dy = cal.y + 31;
      const past = dayNum < world.day;
      const current = dayNum === world.day;
      ctx.beginPath(); ctx.arc(dx, dy, current ? 6 : 4.5, 0, Math.PI * 2);
      if (current) { ctx.fillStyle = PALETTE.gold; ctx.fill(); }
      else if (past) { ctx.fillStyle = PALETTE.lime; ctx.fill(); }
      else { ctx.strokeStyle = 'rgba(242,234,216,0.6)'; ctx.lineWidth = 1.5; ctx.stroke(); }
    }
    if (isCurrent) {
      ctx.fillStyle = PALETTE.lime;
      ctx.font = `600 10px ${SANS}`;
      ctx.fillText(`Boost: ${SEASONS[s].bonusName}`, x + 8, cal.y + 50);
    }
  }
  // Night / day progress bar under the top bar.
  if (world.phase === PHASE_NIGHT) {
    const frac = world.nightT / TUNING.nightSeconds;
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.fillRect(0, UI.topBar.h + 2, W, 5);
    ctx.fillStyle = PALETTE.gold;
    ctx.fillRect(0, UI.topBar.h + 2, W * frac, 5);
    ctx.fillStyle = PALETTE.gold;
    ctx.font = `600 12px ${SANS}`;
    ctx.textAlign = 'right';
    // End before the moon (top right) so the moon never covers the text.
    ctx.fillText(`Night ${nightInSeason(world.day)} of ${7} — ${Math.ceil(TUNING.nightSeconds - world.nightT)}s to dawn`, 1030, 96);
  } else if (world.phase === PHASE_DAY) {
    const frac = world.phaseT / TUNING.daySeconds;
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.fillRect(0, UI.topBar.h + 2, W, 5);
    ctx.fillStyle = PALETTE.lime;
    ctx.fillRect(0, UI.topBar.h + 2, W * frac, 5);
    ctx.fillStyle = PALETTE.lime;
    ctx.font = `600 12px ${SANS}`;
    ctx.textAlign = 'right';
    ctx.fillText(`Day ${world.day} — press SPACE to begin the night (${Math.ceil(TUNING.daySeconds - world.phaseT)}s)`, 1030, 96);
  }
}

function drawBottomBar(ctx, world) {
  // Tools.
  for (let i = 0; i < TOOLS.length; i += 1) {
    const r = toolButtonRect(i);
    const selected = world.tool === TOOLS[i].key;
    ctx.fillStyle = selected ? 'rgba(255,215,106,0.22)' : 'rgba(46,58,92,0.92)';
    rr(ctx, r.x, r.y, r.w, r.h, 10);
    ctx.fill();
    if (selected) {
      ctx.strokeStyle = PALETTE.gold;
      ctx.lineWidth = 2.5;
      rr(ctx, r.x, r.y, r.w, r.h, 10);
      ctx.stroke();
    }
    // Tool icon, drawn small.
    drawToolIcon(ctx, TOOLS[i].key, r.x + r.w / 2, r.y + 22, selected);
    ctx.fillStyle = selected ? PALETTE.gold : PALETTE.cream;
    ctx.font = `700 12px ${SANS}`;
    ctx.textAlign = 'center';
    ctx.fillText(TOOLS[i].name, r.x + r.w / 2, r.y + 44);
    ctx.fillStyle = 'rgba(242,234,216,0.6)';
    ctx.font = `600 10px ${SANS}`;
    ctx.fillText(`[${i + 1}] ${TOOLS[i].hint}`, r.x + r.w / 2, r.y + 56);
  }
  // Seed pouch: one card per crop.
  for (let i = 0; i < CROP_KEYS.length; i += 1) {
    const key = CROP_KEYS[i];
    const crop = CROPS[key];
    const r = pouchCardRect(i);
    const selected = world.selectedCrop === key;
    ctx.fillStyle = selected ? 'rgba(255,215,106,0.22)' : 'rgba(46,58,92,0.92)';
    rr(ctx, r.x, r.y, r.w, r.h, 10);
    ctx.fill();
    if (selected) {
      ctx.strokeStyle = PALETTE.gold;
      ctx.lineWidth = 2.5;
      rr(ctx, r.x, r.y, r.w, r.h, 10);
      ctx.stroke();
    }
    drawCropIcon(ctx, key, r.x + 18, r.y + 24);
    ctx.fillStyle = PALETTE.cream;
    ctx.font = `700 12px ${SANS}`;
    ctx.textAlign = 'left';
    ctx.fillText(crop.name, r.x + 34, r.y + 20);
    ctx.fillStyle = PALETTE.lime;
    ctx.font = `700 14px ${SANS}`;
    ctx.fillText(`x${world.seeds[key]}`, r.x + 34, r.y + 40);
    ctx.fillStyle = 'rgba(242,234,216,0.7)';
    ctx.font = `600 11px ${SANS}`;
    ctx.fillText(`${crop.cost}c seed · ${crop.sell}c sell`, r.x + 34, r.y + 54);
  }
  // Buy chip.
  const buy = UI.buy;
  const selCrop = CROPS[world.selectedCrop];
  const afford = world.coins >= selCrop.cost;
  ctx.fillStyle = afford ? 'rgba(255,215,106,0.25)' : 'rgba(46,58,92,0.92)';
  rr(ctx, buy.x, buy.y, buy.w, buy.h, 10);
  ctx.fill();
  ctx.strokeStyle = afford ? PALETTE.gold : 'rgba(242,234,216,0.4)';
  ctx.lineWidth = 2;
  rr(ctx, buy.x, buy.y, buy.w, buy.h, 10);
  ctx.stroke();
  ctx.fillStyle = afford ? PALETTE.gold : PALETTE.cream;
  ctx.font = `700 13px ${SANS}`;
  ctx.textAlign = 'center';
  ctx.fillText('BUY +1', buy.x + buy.w / 2, buy.y + 26);
  ctx.font = `600 11px ${SANS}`;
  ctx.fillText(`${selCrop.cost}c [B]`, buy.x + buy.w / 2, buy.y + 44);
  // Harvest basket.
  const bk = UI.basket;
  ctx.fillStyle = 'rgba(46,58,92,0.92)';
  rr(ctx, bk.x, bk.y, bk.w, bk.h, 10);
  ctx.fill();
  ctx.strokeStyle = PALETTE.lime;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(bk.x + 16, bk.y + 22);
  ctx.lineTo(bk.x + 44, bk.y + 22);
  ctx.lineTo(bk.x + 40, bk.y + 44);
  ctx.lineTo(bk.x + 20, bk.y + 44);
  ctx.closePath();
  ctx.stroke();
  ctx.strokeStyle = PALETTE.lime;
  ctx.beginPath(); ctx.arc(bk.x + 30, bk.y + 22, 12, Math.PI, 0); ctx.stroke();
  ctx.fillStyle = PALETTE.cream;
  ctx.font = `700 13px ${SANS}`;
  ctx.textAlign = 'left';
  ctx.fillText(`Basket: ${world.basket} harvested`, bk.x + 56, bk.y + 26);
  ctx.fillStyle = PALETTE.gold;
  ctx.font = `600 12px ${SANS}`;
  ctx.fillText(`+${world.harvestCoins}c from harvests`, bk.x + 56, bk.y + 46);
  // Hint line.
  ctx.fillStyle = 'rgba(242,234,216,0.65)';
  ctx.font = `600 12px ${SANS}`;
  ctx.textAlign = 'center';
  ctx.fillText('Click a bed to use the tool  ·  Q cycle seeds  ·  SPACE end day / begin night  ·  M mute  ·  R restart', W / 2, 700);
}

function drawCropIcon(ctx, key, x, y) {
  if (key === 'moonpetal') {
    ctx.fillStyle = PALETTE.cream;
    for (let i = 0; i < 5; i += 1) {
      const a = (i / 5) * Math.PI * 2;
      ctx.beginPath();
      ctx.ellipse(x + Math.cos(a) * 5, y + Math.sin(a) * 5, 4, 2.5, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = PALETTE.gold;
    ctx.beginPath(); ctx.arc(x, y, 3, 0, Math.PI * 2); ctx.fill();
  } else if (key === 'starberry') {
    ctx.fillStyle = PALETTE.gold;
    ctx.beginPath(); ctx.arc(x - 4, y + 2, 4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x + 4, y + 2, 4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x, y - 4, 4, 0, Math.PI * 2); ctx.fill();
  } else if (key === 'lunarpumpkin') {
    ctx.fillStyle = PALETTE.leaf;
    ctx.beginPath(); ctx.ellipse(x, y + 2, 9, 7, 0, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.fillStyle = PALETTE.lime;
    ctx.beginPath(); ctx.ellipse(x, y + 3, 9, 5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = PALETTE.lime;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 5, y - 7); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 5, y - 7); ctx.stroke();
  }
}

function drawToolIcon(ctx, key, x, y, selected) {
  const c = selected ? PALETTE.gold : PALETTE.cream;
  if (key === 'seeds') {
    ctx.fillStyle = c;
    ctx.beginPath(); ctx.arc(x, y, 6, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = PALETTE.lime;
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(x, y - 4); ctx.lineTo(x - 4, y - 12); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x, y - 4); ctx.lineTo(x + 4, y - 12); ctx.stroke();
  } else if (key === 'water') {
    ctx.fillStyle = c;
    rr(ctx, x - 9, y - 8, 18, 14, 3); ctx.fill();
    ctx.strokeStyle = c;
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x + 8, y - 4); ctx.lineTo(x + 16, y - 12); ctx.stroke();
    ctx.fillStyle = PALETTE.gold;
    ctx.beginPath(); ctx.arc(x + 17, y - 13, 2.5, 0, Math.PI * 2); ctx.fill();
  } else if (key === 'basket') {
    ctx.strokeStyle = c;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(x - 10, y - 2); ctx.lineTo(x + 10, y - 2);
    ctx.lineTo(x + 7, y + 9); ctx.lineTo(x - 7, y + 9);
    ctx.closePath(); ctx.stroke();
    ctx.beginPath(); ctx.arc(x, y - 2, 8, Math.PI, 0); ctx.stroke();
  } else {
    // Lantern.
    ctx.strokeStyle = c;
    ctx.lineWidth = 2.5;
    rr(ctx, x - 7, y - 8, 14, 16, 3); ctx.stroke();
    ctx.fillStyle = PALETTE.gold;
    ctx.beginPath(); ctx.arc(x, y, 4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x - 4, y - 8); ctx.lineTo(x + 4, y - 8); ctx.lineTo(x, y - 13); ctx.closePath(); ctx.fill();
  }
}

function drawCursor(ctx, world, mouse) {
  if (!mouse || !mouse.mouseIn || world.phase === PHASE_TITLE || world.phase === PHASE_END) return;
  const x = mouse.mouseX;
  const y = mouse.mouseY;
  // Soft gold ring at the cursor, then the tool in hand.
  ctx.strokeStyle = 'rgba(255,215,106,0.8)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(x, y, 14, 0, Math.PI * 2); ctx.stroke();
  drawToolIcon(ctx, world.tool, x, y - 2, true);
  if (world.tool === 'seeds') {
    ctx.fillStyle = PALETTE.cream;
    ctx.font = `700 11px ${SANS}`;
    ctx.textAlign = 'left';
    ctx.fillText(CROPS[world.selectedCrop].name, x + 18, y + 4);
  }
}

function drawTitleOverlay(ctx, world) {
  ctx.fillStyle = 'rgba(20,29,51,0.62)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.gold;
  ctx.font = `700 64px ${SERIF}`;
  ctx.fillText('MOONBLOOM', W / 2, 220);
  ctx.fillStyle = PALETTE.cream;
  ctx.font = `600 26px ${SERIF}`;
  ctx.fillText('— The Night Garden —', W / 2, 262);
  ctx.font = `400 18px ${SANS}`;
  ctx.fillStyle = 'rgba(242,234,216,0.9)';
  ctx.fillText('By day you plant and plan. By night the crops grow —', W / 2, 310);
  ctx.fillText('only where the moonbeam falls. Water with dew, shoo the moths,', W / 2, 336);
  ctx.fillText('and harvest glowing moonblooms before dawn.', W / 2, 362);
  ctx.fillStyle = PALETTE.gold;
  ctx.font = `700 20px ${SERIF}`;
  const pulse = 0.65 + 0.35 * Math.sin(world.time * 3);
  ctx.globalAlpha = pulse;
  ctx.fillText('Press ENTER to begin  ·  reach 500 coins before Winter ends', W / 2, 430);
  ctx.globalAlpha = 1;
  ctx.fillStyle = 'rgba(242,234,216,0.8)';
  ctx.font = `600 14px ${SANS}`;
  ctx.fillText('Mouse: use the tool   ·   1-4 tools   ·   Q cycle seeds   ·   B buy seed', W / 2, 480);
  ctx.fillText('SPACE end day / begin night   ·   M mute   ·   R restart', W / 2, 504);
}

function drawDawnOverlay(ctx, world) {
  const t = world.dawnTally;
  ctx.fillStyle = 'rgba(20,29,51,0.32)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.gold;
  ctx.font = `700 44px ${SERIF}`;
  ctx.fillText('DAWN BREAKS', W / 2, 240);
  ctx.fillStyle = PALETTE.cream;
  ctx.font = `600 22px ${SERIF}`;
  ctx.fillText(t ? t.text : '', W / 2, 292);
  ctx.font = `400 17px ${SANS}`;
  ctx.fillStyle = 'rgba(242,234,216,0.9)';
  if (t) {
    ctx.fillText(`Harvested ${t.harvested} crops  ·  earned ${t.coins} coins this night`, W / 2, 330);
    ctx.fillText(`Season: ${t.season} — ${t.bonus} grows fastest now`, W / 2, 358);
  }
  ctx.fillStyle = PALETTE.gold;
  ctx.font = `700 19px ${SERIF}`;
  const pulse = 0.65 + 0.35 * Math.sin(world.time * 3);
  ctx.globalAlpha = pulse;
  ctx.fillText('Press SPACE for the next day', W / 2, 420);
  ctx.globalAlpha = 1;
}

function drawEndOverlay(ctx, world) {
  ctx.fillStyle = 'rgba(20,29,51,0.72)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.gold;
  ctx.font = `700 48px ${SERIF}`;
  ctx.fillText(world.won ? 'MASTER NIGHT GARDENER' : 'THE GARDEN SLEEPS', W / 2, 250);
  ctx.fillStyle = PALETTE.cream;
  ctx.font = `400 20px ${SERIF}`;
  ctx.fillText(world.won
    ? '500 coins before Winter ended — the moonblooms sing your name.'
    : 'Winter has passed. The beds rest under the snow, dreaming of spring.', W / 2, 300);
  ctx.font = `600 18px ${SANS}`;
  ctx.fillStyle = 'rgba(242,234,216,0.9)';
  ctx.fillText(`Final coins: ${world.coins}   ·   Harvested: ${world.basket}   ·   Pests shooed: ${world.stats.shooed}   ·   Score: ${world.score}`, W / 2, 350);
  ctx.fillStyle = PALETTE.gold;
  ctx.font = `700 19px ${SERIF}`;
  const pulse = 0.65 + 0.35 * Math.sin(world.time * 3);
  ctx.globalAlpha = pulse;
  ctx.fillText('Press ENTER to play again', W / 2, 420);
  ctx.globalAlpha = 1;
}

export function draw(ctx, world, mouse) {
  drawSky(ctx, world);
  drawMoon(ctx, world);
  drawBeam(ctx, world);
  drawFireflies(ctx, world);
  // Garden label.
  ctx.fillStyle = 'rgba(242,234,216,0.55)';
  ctx.font = `600 12px ${SANS}`;
  ctx.textAlign = 'left';
  ctx.fillText('THE NIGHT GARDEN', GRID.x, GRID.y - 10);
  for (const bed of world.beds) drawBed(ctx, world, bed);
  // Lantern glow pool on the ground.
  if (world.lanternGlow) {
    const a = Math.max(0, world.lanternGlow.t / 4);
    const glow = ctx.createRadialGradient(
      world.lanternGlow.x, world.lanternGlow.y, 4,
      world.lanternGlow.x, world.lanternGlow.y, 110,
    );
    glow.addColorStop(0, `rgba(255,215,106,${0.3 * a})`);
    glow.addColorStop(1, 'rgba(255,215,106,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(world.lanternGlow.x - 110, world.lanternGlow.y - 110, 220, 220);
  }
  drawPests(ctx, world);
  drawGardener(ctx, world);
  drawParticles(ctx, world);
  drawTopBar(ctx, world);
  drawBottomBar(ctx, world);
  // Screenshot cover ribbon: the title over the live scene.
  if (world.ribbon) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(20,29,51,0.72)';
    const tw = 560;
    rr(ctx, W / 2 - tw / 2, 84, tw, 52, 12);
    ctx.fill();
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 2;
    rr(ctx, W / 2 - tw / 2, 84, tw, 52, 12);
    ctx.stroke();
    ctx.fillStyle = PALETTE.gold;
    ctx.font = `700 30px ${SERIF}`;
    ctx.fillText('MOONBLOOM', W / 2, 110);
    ctx.fillStyle = PALETTE.cream;
    ctx.font = `600 14px ${SANS}`;
    ctx.fillText('— The Night Garden —', W / 2, 130);
    ctx.restore();
  }
  if (world.phase === PHASE_TITLE) drawTitleOverlay(ctx, world);
  else if (world.phase === PHASE_DAWN) drawDawnOverlay(ctx, world);
  else if (world.phase === PHASE_END) drawEndOverlay(ctx, world);
  drawCursor(ctx, world, mouse);
  // Mute tag.
  if (world.muted) {
    ctx.fillStyle = 'rgba(242,234,216,0.8)';
    ctx.font = `600 12px ${SANS}`;
    ctx.textAlign = 'right';
    ctx.fillText('MUTED (M)', W - 24, H - 26);
  }
}

export { drawCropIcon, drawToolIcon };
