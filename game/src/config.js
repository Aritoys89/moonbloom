// MOONBLOOM — The Night Garden
// config.js — one job: every number, colour and table the game tunes from.
// Palette is locked to 7 colours; moonlight gold is the single reserved accent.
export const W = 1280;
export const H = 720;

export const PALETTE = {
  night: '#1b2a4a', // sky / background, darkest band
  violet: '#2e3a5c', // beds, panels, mid band
  gold: '#ffd76a', // ACCENT: moon, moonbeam, glow, CTA, ready sparkle ONLY
  leaf: '#5fae6e', // foliage, stems
  lime: '#a8d86e', // young growth, sprouts
  soil: '#6b4a2f', // soil beds
  cream: '#f2ead8', // text, gardener, UI ink
};

// Growth stages: 0 seed, 1 sprout, 2 bud, 3 bloom, 4 ready.
export const STAGES = ['seed', 'sprout', 'bud', 'bloom', 'ready'];
export function stageOf(growth) {
  if (growth >= 100) return 4;
  if (growth >= 70) return 3;
  if (growth >= 40) return 2;
  if (growth >= 20) return 1;
  return 0;
}

// Crop table — different payoff schedules, one per season bonus.
// `slow` scales the growth rate: a pumpkin takes three nights, a moonpetal one.
export const CROPS = {
  moonpetal: {
    name: 'Moonpetal', key: 'moonpetal', cost: 3, sell: 6, nights: 1, slow: 1.0,
    petal: '#f2ead8', glow: true, blurb: 'Fast, one night',
  },
  starberry: {
    name: 'Starberry', key: 'starberry', cost: 8, sell: 18, nights: 2, slow: 0.55,
    petal: '#ffd76a', glow: true, blurb: 'Berries of starlight',
  },
  lunarpumpkin: {
    name: 'Lunarpumpkin', key: 'lunarpumpkin', cost: 15, sell: 45, nights: 3, slow: 0.4,
    petal: '#5fae6e', glow: true, blurb: 'Slow, huge, worth it',
  },
  emberroot: {
    name: 'Emberroot', key: 'emberroot', cost: 6, sell: 15, nights: 2, slow: 0.6,
    petal: '#a8d86e', glow: false, blurb: 'Grows in the shade',
  },
};
export const CROP_KEYS = ['moonpetal', 'starberry', 'lunarpumpkin', 'emberroot'];

export const SEASONS = [
  { name: 'Spring', bonus: 'moonpetal', bonusName: 'Moonpetal' },
  { name: 'Summer', bonus: 'starberry', bonusName: 'Starberry' },
  { name: 'Autumn', bonus: 'lunarpumpkin', bonusName: 'Lunarpumpkin' },
  { name: 'Winter', bonus: 'emberroot', bonusName: 'Emberroot' },
];
export const NIGHTS_PER_SEASON = 7;
export const TOTAL_NIGHTS = SEASONS.length * NIGHTS_PER_SEASON; // 28
export const WIN_COINS = 500;

export const GRID = {
  cols: 6, rows: 4,
  x: 160, y: 116, // top-left of the first bed
  w: 150, h: 100, // bed size
  gx: 12, gy: 12, // gaps
};
export function bedRect(col, row) {
  return {
    x: GRID.x + col * (GRID.w + GRID.gx),
    y: GRID.y + row * (GRID.h + GRID.gy),
    w: GRID.w, h: GRID.h,
  };
}
export function bedCenter(col, row) {
  const r = bedRect(col, row);
  return { x: r.x + r.w / 2, y: r.y + r.h / 2 };
}
export function bedAt(px, py) {
  for (let row = 0; row < GRID.rows; row += 1) {
    for (let col = 0; col < GRID.cols; col += 1) {
      const r = bedRect(col, row);
      if (px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h) return { col, row };
    }
  }
  return null;
}
export function gardenRight() { return GRID.x + GRID.cols * GRID.w + (GRID.cols - 1) * GRID.gx; }
export function gardenBottom() { return GRID.y + GRID.rows * GRID.h + (GRID.rows - 1) * GRID.gy; }

// Moon position (top right) and the beam it casts across the garden.
export const MOON = { x: 1090, y: 82, r: 42 };
export const BEAM_HALF = 160; // half-width of the moonbeam band on the garden

export const TUNING = {
  daySeconds: 25,
  nightSeconds: 60,
  startCoins: 20,
  startSeeds: { moonpetal: 4, starberry: 2, lunarpumpkin: 0, emberroot: 1 },
  waterBoost: 40, // moisture added by one dew
  moistureNightDecay: 16, // moisture lost per night
  dryThreshold: 20, // below this, growth nearly stalls
  growthInBeam: 5.0, // growth points per second under the beam
  growthInDark: 0.6, // growth points per second in the dark
  growthShade: 1.25, // Emberroot: growth per second anywhere
  seasonBonus: 1.5, // in-season crop multiplier
  seasonPenalty: 0.75, // out-of-season crop multiplier
  wetBonus: 1.25, // moisture above 50 multiplier
  dryPenalty: 0.25, // moisture below threshold multiplier
  mothEverySeconds: 12,
  slugEverySeconds: 16,
  maxPests: 3,
  mothEatPerSecond: 1.2,
  slugEatPerSecond: 0.8,
  wiltNights: 2, // ready nights without harvest before wilting
  compostCoins: 2,
  shooScore: 5,
  harvestScore: 10,
};

export const TOOLS = [
  { key: 'seeds', name: 'Seeds', hint: 'Plant' },
  { key: 'water', name: 'Dew Can', hint: 'Water' },
  { key: 'basket', name: 'Basket', hint: 'Harvest' },
  { key: 'lantern', name: 'Lantern', hint: 'Shoo pests' },
];

// Bottom-bar UI geometry — one source of truth for input hit zones and render.
export const UI = {
  topBar: { x: 0, y: 0, w: 1280, h: 64 },
  // Season calendar strip in the top bar: 4 season blocks, 7 day dots each.
  calendar: { x: 560, y: 6, w: 600, h: 54, seasonW: 150 },
  // Tool buttons, bottom-left.
  tools: { x: 24, y: 596, w: 100, h: 60, gap: 8 },
  // Seed pouch cards, bottom-centre: one card per crop.
  pouch: { x: 470, y: 596, w: 118, h: 60, gap: 8 },
  // Buy-one-seed chip, right of the pouch.
  buy: { x: 978, y: 596, w: 84, h: 60 },
  // Harvest basket panel, bottom-right.
  basket: { x: 1074, y: 596, w: 182, h: 60 },
  // Gardener stands at the garden's left edge.
  gardener: { x: 92, y: 470 },
};
export function toolButtonRect(i) {
  return {
    x: UI.tools.x + i * (UI.tools.w + UI.tools.gap),
    y: UI.tools.y, w: UI.tools.w, h: UI.tools.h,
  };
}
export function pouchCardRect(i) {
  return {
    x: UI.pouch.x + i * (UI.pouch.w + UI.pouch.gap),
    y: UI.pouch.y, w: UI.pouch.w, h: UI.pouch.h,
  };
}
export function pointIn(r, x, y) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}
