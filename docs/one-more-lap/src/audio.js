// All sound is synthesised: engine, tyres, sparks, turbo.
import { claimJingle, playJingle } from './jingle.js';
let ctx, master, engine, engine2, engineGain, filter, tyres, tyreFilter, noise, muted = false;

export function unlock() {
  try {
    if (!ctx) { build(); if (!muted && claimJingle()) playJingle(ctx, master, ctx.currentTime + 0.05); }
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
  } catch { ctx = null; } // no audio: the game stays playable
}
export function setMuted(m) { muted = m; if (ctx) master.gain.setTargetAtTime(m ? 0 : 0.5, ctx.currentTime, 0.02); }

function build() {
  ctx = new (window.AudioContext || window.webkitAudioContext)();
  master = ctx.createGain(); master.gain.value = muted ? 0 : 0.5; master.connect(ctx.destination);
  noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const d = noise.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;

  filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 500;
  engineGain = ctx.createGain(); engineGain.gain.value = 0;
  engine = osc('sawtooth', 70); engine2 = osc('square', 35);
  engine.connect(filter); engine2.connect(filter); filter.connect(engineGain).connect(master);

  const src = ctx.createBufferSource(); src.buffer = noise; src.loop = true;
  tyreFilter = ctx.createBiquadFilter(); tyreFilter.type = 'bandpass'; tyreFilter.Q.value = 5; tyreFilter.frequency.value = 900;
  tyres = ctx.createGain(); tyres.gain.value = 0;
  src.connect(tyreFilter).connect(tyres).connect(master); src.start();
}
function osc(type, f) { const o = ctx.createOscillator(); o.type = type; o.frequency.value = f; o.start(); return o; }

export function drive(speed, slip, turbo, onGrass, active) {
  if (!ctx) return;
  const t = ctx.currentTime, f = 45 + speed * 0.11 + slip * 28 + (turbo ? 26 : 0);
  engine.frequency.setTargetAtTime(f, t, 0.04);
  engine2.frequency.setTargetAtTime(f / 2, t, 0.04);
  filter.frequency.setTargetAtTime(turbo ? 1500 : 420 + slip * 500, t, 0.05);
  engineGain.gain.setTargetAtTime(active ? 0.085 : 0.02, t, 0.08);
  tyreFilter.frequency.setTargetAtTime(onGrass ? 320 : 750 + slip * 650, t, 0.03);
  tyres.gain.setTargetAtTime(active ? (onGrass ? 0.35 : Math.max(0, slip - 0.2) * 0.75) : 0, t, 0.03);
}

function tone(f0, f1, len, vol, type = 'triangle', delay = 0) {
  if (!ctx) return;
  const t = ctx.currentTime + delay, o = osc(type, f0), g = ctx.createGain();
  o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + len);
  g.gain.setValueAtTime(0, ctx.currentTime); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + len);
  o.connect(g).connect(master); o.stop(t + len);
}
function whoosh(len, vol) {
  const t = ctx.currentTime, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = noise; f.type = 'bandpass'; f.Q.value = 0.8;
  f.frequency.setValueAtTime(500, t); f.frequency.exponentialRampToValueAtTime(3200, t + len * 0.3); f.frequency.exponentialRampToValueAtTime(400, t + len);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + len);
  s.connect(f).connect(g).connect(master); s.start(t); s.stop(t + len);
}
export const play = {
  level: n => { tone(440 * 1.33 ** n, 660 * 1.33 ** n, 0.13, 0.22); },
  turbo: n => { if (!ctx) return; whoosh(0.4 + n * 0.25, 0.3 + n * 0.12); tone(130, 260 + n * 130, 0.25 + n * 0.08, 0.16, 'sawtooth'); },
  wall: () => tone(120, 40, 0.16, 0.5, 'square'),
  lost: () => tone(300, 110, 0.18, 0.15),
  lap: () => { tone(660, 660, 0.12, 0.2); tone(990, 990, 0.2, 0.2, 'triangle', 0.1); },
  finish: best => (best ? [523, 659, 784, 1047] : [523, 659, 784]).forEach((f, i) => tone(f, f, 0.24, 0.22, 'triangle', i * 0.1)),
};
