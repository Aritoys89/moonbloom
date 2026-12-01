// input.js — one job: mouse + keyboard into game actions.
// Click applies the selected tool; 1-4 pick tools, Q cycles the seed pouch,
// Space ends the day / begins the night / advances the dawn tally, M mutes,
// R restarts, Enter starts or restarts, B buys one seed of the selected crop.
// The canvas hides the native cursor: render draws the tool in hand instead.
import { CROP_KEYS, TOOLS, UI, bedAt, pointIn, pouchCardRect, toolButtonRect } from './config.js';

export function attachInput(canvas, game) {
  const state = { mouseX: -100, mouseY: -100, mouseIn: false };

  function canvasPos(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
    };
  }

  canvas.addEventListener('mousemove', (event) => {
    const p = canvasPos(event);
    state.mouseX = p.x;
    state.mouseY = p.y;
    state.mouseIn = true;
    game.hover = game.hoverBed(p.x, p.y);
  });
  canvas.addEventListener('mouseleave', () => {
    state.mouseIn = false;
    game.hover = null;
  });
  canvas.addEventListener('mousedown', (event) => {
    const p = canvasPos(event);
    state.mouseX = p.x;
    state.mouseY = p.y;
    game.clickAt(p.x, p.y);
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const key = event.key.toLowerCase();
    if (key === ' ') { event.preventDefault(); game.pressSpace(); return; }
    if (key === 'enter') { game.pressEnter(); return; }
    if (key === 'm') { game.toggleMute(); return; }
    if (key === 'r') { game.restart(); return; }
    if (key === 'q') { game.cycleCrop(); return; }
    if (key === 'b') { game.buySelectedSeed(); return; }
    const toolIndex = ['1', '2', '3', '4'].indexOf(key);
    if (toolIndex >= 0) game.selectTool(TOOLS[toolIndex].key);
  });

  return state;
}

/** Which UI element, if any, sits under a click — checked before beds. */
export function uiHit(world, x, y) {
  for (let i = 0; i < 4; i += 1) {
    if (pointIn(toolButtonRect(i), x, y)) return { type: 'tool', index: i };
  }
  for (let i = 0; i < 4; i += 1) {
    if (pointIn(pouchCardRect(i), x, y)) return { type: 'pouch', index: i };
  }
  if (pointIn(UI.buy, x, y)) return { type: 'buy' };
  if (pointIn(UI.basket, x, y)) return { type: 'basket' };
  const bed = bedAt(x, y);
  if (bed) return { type: 'bed', ...bed };
  return null;
}

export { CROP_KEYS };
