// audio.js — one job: tiny WebAudio synth bleeps, made in code, no files.
// plant plip, water shimmer, harvest chime, dawn chord, moth flutter, click.
// The context is created lazily on the first user gesture (browser autoplay
// policy); M toggles mute. Silent when muted or before any gesture.
let ctx = null;
let muted = false;

export function setMuted(value) {
  muted = value;
  if (ctx && ctx.state === 'suspended') void ctx.resume();
}

export function ensureAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  }
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  } catch {
    ctx = null;
  }
  return ctx;
}

function tone(freq, dur, type, gain, when = 0, slideTo = null) {
  if (muted) return;
  const ac = ensureAudio();
  if (!ac) return;
  const t0 = ac.currentTime + when;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

export const sfx = {
  click() { tone(520, 0.07, 'triangle', 0.08); },
  plant() { tone(300, 0.12, 'sine', 0.12, 0, 520); tone(640, 0.1, 'sine', 0.08, 0.05); },
  water() {
    tone(880, 0.18, 'sine', 0.07, 0, 1320);
    tone(1174, 0.18, 'sine', 0.06, 0.08, 1568);
    tone(1568, 0.22, 'sine', 0.05, 0.16, 2093);
  },
  harvest() {
    tone(523, 0.14, 'triangle', 0.12);
    tone(659, 0.14, 'triangle', 0.12, 0.07);
    tone(784, 0.22, 'triangle', 0.12, 0.14);
    tone(1046, 0.3, 'triangle', 0.1, 0.21);
  },
  shoo() { tone(700, 0.1, 'square', 0.05, 0, 300); },
  moth() { tone(180, 0.16, 'sawtooth', 0.03, 0, 90); },
  dawn() {
    tone(392, 0.5, 'sine', 0.1);
    tone(523, 0.5, 'sine', 0.1, 0.12);
    tone(659, 0.6, 'sine', 0.1, 0.24);
    tone(784, 0.8, 'sine', 0.09, 0.36);
  },
  win() {
    tone(523, 0.2, 'triangle', 0.12);
    tone(659, 0.2, 'triangle', 0.12, 0.15);
    tone(784, 0.2, 'triangle', 0.12, 0.3);
    tone(1046, 0.5, 'triangle', 0.12, 0.45);
  },
  error() { tone(160, 0.14, 'square', 0.06, 0, 110); },
};
