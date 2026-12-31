import { DT, laps, T, track, at, wrap, newRace, step, setTrack, outline } from './sim.js';
import { TRACKS } from './tracks.js';
import { L, lang, trackName } from './text.js';
import { advice, makeBot } from './bot.js';
import { C, buildWorld, buildSome, drawWorld, drawTall, mark, fadeMarks, disc } from './world.js';
import { drawCar } from './car.js';
import { CARS, PLANS, SHOP, WITHDRAW_URL, access, createShop, lasting, openPlans } from './garage.js';
import { playIntro } from './intro.js';
import { unlock, setMuted, drive, play } from './audio.js';

const $ = id => document.getElementById(id);
const canvas = $('c'), g = canvas.getContext('2d', { alpha: false });
const LEVEL = ['#fff3dc', '#35d6ff', '#ffb01f', '#ff4fa3']; // charge colours, step by step
const REC = 4; // ghost keeps every 4th step

/* ---------- storage ---------- */
const KEY = 'one-more-lap:1:';
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(KEY + k)) ?? d; } catch { return d; } };
const save = (k, v) => { try { localStorage.setItem(KEY + k, JSON.stringify(v)); } catch { /* private mode: lives until reload */ } };
const slot = t => (t.key === 'desert' ? 'best2' : `best2:${t.key}`); // one ghost per track
let current = TRACKS.find(t => t.key === load('track', '')) ?? TRACKS[0];
setTrack(current);
let best = load(slot(current), null); // { time, laps, start, f: [x, y, heading*100, pos, ...] }
const opt = load('opt', { sound: true, shake: !matchMedia('(prefers-reduced-motion: reduce)').matches });

/* ---------- garage: looks only, never faster ---------- */
const shop = createShop(undefined, { load, save }), tried = new Set();
let chosen = false; // a look picked in this visit beats the saved one
const may = key => access(key, { owned: shop.owned, tried, shop: SHOP });
const usable = key => !['locked', 'hidden'].includes(may(key));
const wear = { car: 'yellow', night: false, ...load('wear', {}) }; // stored only when free or owned, so a trial ends with the visit
const mine = key => ['free', 'owned'].includes(may(key));
function keepWear() { if (shop.state === 'ready') save('wear', lasting(wear, load('wear', {}), mine)); }
function undress() { if (!usable(wear.car)) wear.car = 'yellow'; if (!usable('night')) wear.night = false; }
const trialKeys = () => [wear.car, ...(wear.night ? ['night'] : [])].filter(k => may(k) === 'trial');

/* ---------- state ---------- */
let mode = 'title', s = newRace(), prev = { ...s }, rec = [], demo = makeBot('good');
let acc = 0, last = 0, freeze = 0, trauma = 0, punch = 0, kick = 0, overAt = 0, clock = 0, turbos = 0, sector = 0;
const cam = { x: s.x, y: s.y, a: s.dir, zoom: 1 };
let bits = [], wheels = null, runs = 0;

/* ---------- input: one thumb, anywhere ---------- */
const down = new Set();
function press(id) {
  unlock();
  if (mode === 'title') return start();
  if (mode === 'garage') return; // only its buttons count
  if (mode === 'over') { if (performance.now() - overAt > 350) start(); return; }
  down.add(id);
}
addEventListener('pointerdown', e => { if (!e.target.closest('button, a') && e.button === 0) press(e.pointerId); });
for (const t of ['pointerup', 'pointercancel']) addEventListener(t, e => { unlock(); down.delete(e.pointerId); });
addEventListener('blur', () => down.clear());
addEventListener('contextmenu', e => e.preventDefault());
document.addEventListener('touchstart', e => { if (!e.target.closest('button, a, #shop')) e.preventDefault(); }, { passive: false });
addEventListener('keydown', e => {
  if (e.code === 'KeyR') return start();
  if (e.code !== 'Space' || e.target.closest?.('button, a')) return;
  e.preventDefault();
  if (!e.repeat) press('key');
});
addEventListener('keyup', e => { if (e.code === 'Space') down.delete('key'); });
$('again').onclick = e => { e.currentTarget.blur(); unlock(); start(); };
for (const k of ['sound', 'shake']) $(k).onclick = e => { opt[k] = !opt[k]; e.currentTarget.blur(); save('opt', opt); unlock(); options(); };
function options() {
  setMuted(!opt.sound);
  for (const k of ['sound', 'shake']) $(k).setAttribute('aria-pressed', opt[k]);
}

function choose(t) {
  current = t; save('track', t.key); setTrack(t); best = load(slot(t), null);
  buildWorld(t.theme, trackName(t)); toTitle();
}
function toTitle() {
  mode = 'title'; undress(); s = newRace(); prev = { ...s }; bits = []; wheels = null; runs = 0; down.clear(); demo = makeBot('good');
  acc = freeze = trauma = punch = kick = 0; Object.assign(cam, { x: s.x, y: s.y, a: s.dir });
  document.body.dataset.mode = mode; cards(); toast('');
}
function cards() {
  $('tracks').replaceChildren(...TRACKS.map(t => {
    const p = outline(t), xs = p.map(q => q[0]), ys = p.map(q => q[1]), x = Math.min(...xs) - 130, y = Math.min(...ys) - 130;
    const b = document.createElement('button'), time = (t === current ? best : load(slot(t), null))?.time;
    b.setAttribute('aria-pressed', t === current);
    b.innerHTML = `<svg viewBox="${x} ${y} ${Math.max(...xs) + 130 - x} ${Math.max(...ys) + 130 - y}"><path d="M${p.map(q => q.map(Math.round).join(' ')).join('L')}Z"/></svg><b>${trackName(t)}</b><i>${time ? fmt(time) : '–'}</i>`;
    b.onclick = () => { unlock(); choose(t); };
    return b;
  }));
}
$('pick').onclick = $('menu').onclick = e => {
  e.currentTarget.blur(); unlock();
  if (mode === 'over' && performance.now() - overAt < 700) return; // the drifting thumb must not leave the track by accident
  toTitle();
};

const LOCK = '<svg viewBox="0 0 24 24"><path d="M6 11h12v9H6zM8 11V8a4 4 0 0 1 8 0v3"/></svg>';
let offered = '', noPrices = false;
async function garage() {
  toTitle(); mode = 'garage'; document.body.dataset.mode = mode; offered = ''; showGarage();
  await shop.loadPrices();
  noPrices = !Object.keys(PLANS).some(p => shop.price(p, lang));
  if (mode === 'garage') showGarage();
}
function showGarage() {
  const wearing = trialKeys();
  $('note').textContent = offered || L[shop.state] || (noPrices ? L.payFailed : wearing.length ? L.trialHint : L.looks);
  $('cars').replaceChildren(...CARS.map(car => {
    const b = document.createElement('button'), c = document.createElement('canvas'), p = c.getContext('2d');
    c.width = 240; c.height = 144; p.scale(3, 3); drawCar(p, 40, 24, 0, { look: car, flat: true });
    b.append(c, L.cars[car]); b.setAttribute('aria-pressed', wear.car === car);
    if (!mine(car)) b.insertAdjacentHTML('beforeend', LOCK);
    b.onclick = () => choice(car, () => { wear.car = car; });
    return b;
  }));
  $('night').textContent = `${L.night}: ${wear.night ? L.on : L.off}`; $('night').setAttribute('aria-pressed', wear.night);
  if (!mine('night')) $('night').insertAdjacentText('beforeend', ' 🔒');
  $('plans').replaceChildren(...openPlans(shop.owned).filter(p => shop.state === 'ready' && shop.price(p, lang)).map(p => {
    const b = document.createElement('button'); b.append(L.plans[p], Object.assign(document.createElement('b'), { textContent: shop.price(p, lang) }));
    b.onclick = () => pay(() => shop.buy(p));
    return b;
  }));
}
function choice(key, set) {
  unlock(); offered = '';
  if (usable(key)) { set(); chosen = true; keepWear(); } else offered = L.lockedHint;
  showGarage();
}
async function pay(open) {
  try { offered = (await open()) ? '' : L.preview; } catch { offered = L.payFailed; }
  showGarage();
}
$('night').onclick = () => choice('night', () => { wear.night = !wear.night; });
$('garage').onclick = $('keep').onclick = e => { e.currentTarget.blur(); if (mode !== 'over' || performance.now() - overAt >= 700) garage(); };
$('drive').onclick = e => { e.currentTarget.blur(); unlock(); start(); };
$('restore').onclick = () => { if (confirm(L.restoreHint)) pay(() => shop.restore()); };
$('withdraw').href = WITHDRAW_URL;
$('garage').hidden = !SHOP;

function start() {
  undress();
  if (runs++) fadeMarks();
  mode = 'race'; s = newRace(); prev = { ...s }; rec = []; bits = []; wheels = null; down.clear();
  acc = freeze = trauma = punch = kick = turbos = sector = 0;
  Object.assign(cam, { x: s.x, y: s.y, a: s.dir });
  document.body.dataset.mode = mode;
  $('best').textContent = best ? L.best(fmt(best.time)) : '';
  $('lap').textContent = L.lap(1, laps);
  toast('');
}

/* ---------- simulation + reactions ---------- */
function tick() {
  prev = { x: s.x, y: s.y, dir: s.dir, slip: s.slip };
  const pressed = mode === 'race' ? down.size > 0 : demo(s);
  step(s, pressed);
  if (mode !== 'race' && mode !== 'over' && s.finished) { s.finished = false; s.lapSteps = []; s.pos -= track.length * laps; s.startStep = s.steps; }
  if (mode === 'race' && s.steps % REC === 0) rec.push(Math.round(s.x), Math.round(s.y), Math.round((s.dir + s.slip) * 100), s.pos);
  for (const e of s.events) react(e);
  tyres();
  if (mode === 'race') gap();
}
const loud = () => mode === 'race';
function react(e) {
  const lv = s.lastLevel ?? 0;
  if (e === 'level') {
    if (loud()) { play.level(s.level); buzz(8 * s.level); }
    kick = 1; burst(6 + s.level * 5, LEVEL[s.level]);
  } else if (e === 'turbo') {
    turbos++; punch = 0.35 + lv * 0.25; trauma = Math.max(trauma, 0.25 + lv * 0.17);
    if (lv === 3) freeze = 0.045;
    if (loud()) { play.turbo(lv); buzz(15 + lv * 15); }
    burst(10 + lv * 8, LEVEL[lv]);
  } else if (e === 'wall') { trauma = 0.6; if (loud()) { play.wall(); buzz(40); } }
  else if (e === 'lost') { if (loud()) { play.lost(); toast(L.lost, 'bad'); } }
  else if (e === 'grass') trauma = Math.max(trauma, 0.22);
  else if (e === 'lap' && loud()) {
    play.lap();
    const n = s.lapSteps.length;
    $('lap').textContent = L.lap(n + 1, laps);
  } else if (e === 'finish' && loud()) finish();
}
const buzz = ms => { if (opt.shake) navigator.vibrate?.(ms); };

let trained = TRACKS.some(t => load(slot(t), null)); // hints only until the first finished race
function finish() {
  trained = true;
  const old = best?.time, record = !best || s.time < best.time;
  const lapTimes = s.lapSteps.map((n, i) => (n - (s.lapSteps[i - 1] ?? 0)) * DT);
  if (record) { best = { time: s.time, laps: lapTimes, start: s.startStep, f: rec }; save(slot(current), best); }
  mode = 'over'; overAt = performance.now(); document.body.dataset.mode = mode; down.clear();
  $('final').textContent = fmt(s.time);
  $('verdict').textContent = old === undefined ? L.first : record ? L.record(fmt(old - s.time)) : L.behind(fmt(s.time - old));
  $('verdict').className = record ? 'good' : 'bad';
  const fast = Math.min(...lapTimes);
  $('laps').replaceChildren(...lapTimes.map(t => Object.assign(document.createElement('li'), { textContent: fmt(t), className: t === fast ? 'good' : '' })));
  const trial = trialKeys(); trial.forEach(k => tried.add(k)); // one race each
  $('keep').hidden = !trial.length; $('keep').textContent = trial.map(k => L.cars[k] ?? L.night).join(' + ') + ': ' + L.keep;
  play.finish(record);
}

// Gap to the ghost, three times a lap
function gap() {
  const every = track.length / 3;
  if (!best || s.finished || s.startStep === null || s.pos < every * (sector + 1)) return;
  sector++;
  for (let i = 3; i < best.f.length; i += 4) if (best.f[i] >= s.pos) {
    const d = s.time - (((i - 3) / 4 + 1) * REC - best.start) * DT;
    toast(`${d <= 0 ? '−' : '+'}${fmt(Math.abs(d))}`, d <= 0 ? 'good' : 'bad');
    break;
  }
}
let toastTimer;
function toast(text, cls = '') {
  const t = $('toast'); t.textContent = text; t.className = '';
  clearTimeout(toastTimer);
  if (!text) return;
  void t.offsetWidth; t.className = `show ${cls}`;
  toastTimer = setTimeout(() => { t.className = cls; }, 900);
}
const fmt = t => (lang === 'de' ? t.toFixed(2).replace('.', ',') : t.toFixed(2));

/* ---------- tyre marks, smoke, sparks ---------- */
function rear() {
  const h = s.dir + s.slip, c = Math.cos(h), n = Math.sin(h), x = s.x - c * 21, y = s.y - n * 21;
  return [x - n * 16, y + c * 16, x + n * 16, y - c * 16];
}
function tyres() {
  const w = rear(), slip = Math.abs(s.slip);
  if (wheels && slip > 0.2) {
    const a = Math.min(0.5, (slip - 0.15) * 0.8);
    mark(wheels[0], wheels[1], w[0], w[1], a); mark(wheels[2], wheels[3], w[2], w[3], a);
  }
  wheels = w;
  if (slip > 0.28 && s.steps % 4 === 0) {
    const i = s.steps % 8 ? 0 : 2;
    bits.push({ x: w[i], y: w[i + 1], vx: Math.cos(s.dir) * s.speed * 0.22 + rand(26), vy: Math.sin(s.dir) * s.speed * 0.22 + rand(26), soft: true, r: 16, grow: 52, t: 0, life: 0.9, c: s.grass ? C.dust : C.smoke, a: 0.5 });
  } else if (s.grass && s.steps % 5 === 0) bits.push({ x: w[0], y: w[1], vx: rand(40), vy: rand(40), soft: true, r: 14, grow: 45, t: 0, life: 0.6, c: C.dust, a: 0.8 });
  if (s.drift && s.level && s.steps % 3 === 0) spark(w, LEVEL[s.level], 1);
  if (s.turbo && s.steps % 2 === 0) {
    const h = s.dir + s.slip;
    bits.push({ x: s.x - Math.cos(h) * 34, y: s.y - Math.sin(h) * 34, vx: Math.cos(s.dir) * s.speed * 0.35 + rand(30), vy: Math.sin(s.dir) * s.speed * 0.35 + rand(30), r: 10, grow: -26, t: 0, life: 0.34, c: LEVEL[s.lastLevel || 1], a: 0.95 });
  }
  if (bits.length > 220) bits.splice(0, bits.length - 220);
}
const rand = n => (Math.random() - 0.5) * 2 * n;
function spark(w, c, n) {
  for (let i = 0; i < n; i++) {
    const k = Math.random() < 0.5 ? 0 : 2, back = s.dir + Math.PI + rand(0.8), v = 60 + Math.random() * 260;
    bits.push({ x: w[k], y: w[k + 1], vx: Math.cos(s.dir) * s.speed * 0.5 + Math.cos(back) * v, vy: Math.sin(s.dir) * s.speed * 0.5 + Math.sin(back) * v, r: 0, t: 0, life: 0.16 + Math.random() * 0.2, c, a: 1 });
  }
}
const burst = (n, c) => spark(rear(), c, n);

/* ---------- drawing ---------- */
let W = 0, H = 0, dpr = 1;
function resize() {
  dpr = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight;
  canvas.width = W * dpr; canvas.height = H * dpr;
}
addEventListener('resize', resize);

function draw(al, dt) {
  const x = prev.x + (s.x - prev.x) * al, y = prev.y + (s.y - prev.y) * al;
  const dir = prev.dir + (s.dir - prev.dir) * al, slip = prev.slip + (s.slip - prev.slip) * al;
  // The camera looks into the corner and follows the turn late, so the car visibly swings against it.
  const want = dir + 0.6 * wrap(at(s.pos + 26).a - dir);
  cam.a += wrap(want - cam.a) * (1 - Math.exp(-4.2 * dt));
  punch *= Math.exp(-3.2 * dt); kick *= Math.exp(-9 * dt); trauma = Math.max(0, trauma - dt * 1.7);
  const base = Math.min(W / 500, H / 800) * (W > H ? 1.25 : 1);
  const zoom = base * (1 - 0.13 * Math.max(0, s.speed / T.speed - 1) / 0.36) * (1 + punch * 0.05);
  const sh = opt.shake ? (trauma ** 2 * 13 + (s.turbo ? 1.3 : 0)) : 0;
  const sx = Math.sin(clock * 71) * sh, sy = Math.cos(clock * 83) * sh;
  const ax = W / 2 + sx, ay = H * (W > H ? 0.68 : 0.66) + sy + punch * 16;

  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.fillStyle = C.sand; g.fillRect(0, 0, W, H);
  g.translate(ax, ay); g.scale(zoom, zoom); g.rotate(-cam.a - Math.PI / 2 + (opt.shake ? sx * 0.0012 : 0)); g.translate(-x, -y);
  drawWorld(g, x, y, Math.hypot(W, H) * 0.75 / zoom);

  if (best && mode === 'race') ghost(al);
  for (const b of bits) if (b.r) {
    const r = Math.max(0.5, b.r + b.grow * b.t);
    g.globalAlpha = b.a * (1 - b.t / b.life);
    if (b.soft) g.drawImage(puff(b.c), b.x - r, b.y - r, r * 2, r * 2);
    else { g.fillStyle = b.c; disc(g, b.x, b.y, r); }
  }
  g.globalAlpha = 1;
  charge(x, y, dir + slip);
  if (s.level) glow(LEVEL[s.level], x - Math.cos(dir + slip) * 22, y - Math.sin(dir + slip) * 22, 50 + kick * 40, 0.4 + kick * 0.35);
  drawCar(g, x, y, dir + slip, { look: wear.car, steer: -slip * 0.8, roll: -slip * 3.4, stretch: punch * 0.22 - kick * 0.06, brake: !!s.drift });
  if (s.turbo) flame(x, y, dir + slip);
  g.lineCap = 'round'; g.lineWidth = 3.5;
  for (const b of bits) if (!b.r) { g.strokeStyle = b.c; g.beginPath(); g.moveTo(b.x, b.y); g.lineTo(b.x - b.vx * 0.035, b.y - b.vy * 0.035); g.stroke(); }
  drawTall(g, x + Math.cos(cam.a) * 90, y + Math.sin(cam.a) * 90, Math.hypot(W, H) * 0.75 / zoom, clock);

  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (wear.night) darkness(ax, ay, zoom, dir + slip - cam.a - Math.PI / 2);
  if (s.turbo) speedLines();
}

// Night: a dark sheet with the headlights cut out, at a quarter of the size because it is all soft edges.
const dusk = document.createElement('canvas'), dk = dusk.getContext('2d');
function darkness(x, y, zoom, a) {
  const w = Math.ceil(W / 4), h = Math.ceil(H / 4);
  if (dusk.width !== w || dusk.height !== h) { dusk.width = w; dusk.height = h; }
  dk.setTransform(1, 0, 0, 1, 0, 0); dk.globalCompositeOperation = 'source-over'; dk.clearRect(0, 0, w, h);
  dk.fillStyle = 'rgba(14,12,52,.74)'; dk.fillRect(0, 0, w, h); dk.globalCompositeOperation = 'destination-out';
  dk.setTransform(zoom / 4, 0, 0, zoom / 4, x / 4, y / 4); dk.rotate(a);
  const hole = (cx, r, alpha) => { const f = dk.createRadialGradient(cx, 0, 0, cx, 0, r); f.addColorStop(0, `rgba(0,0,0,${alpha})`); f.addColorStop(1, 'rgba(0,0,0,0)'); dk.fillStyle = f; return f; };
  hole(0, 150, 0.95); dk.fillRect(-150, -150, 300, 300);
  hole(-20, 680, 0.34); for (let spread = 0.16; spread < 0.62; spread += 0.055) { dk.beginPath(); dk.moveTo(-20, 0); dk.arc(-20, 0, 680, -spread, spread); dk.fill(); } // nested cones, soft at the sides
  g.drawImage(dusk, 0, 0, W, H);
}
// Additive light
function glow(color, x, y, r, a) {
  g.globalCompositeOperation = 'lighter'; g.globalAlpha = a; g.drawImage(puff(color), x - r, y - r, r * 2, r * 2);
  g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
}

function flame(x, y, h) {
  const color = LEVEL[s.lastLevel || 1], fade = Math.min(1, s.turbo * 4), len = (46 + (s.lastLevel || 1) * 12 + Math.sin(clock * 90) * 9) * fade;
  g.save(); g.translate(x, y); g.rotate(h); g.lineJoin = 'round';
  for (const wy of [-8, 8]) for (const [c, w, l] of [[color, 9, 1], ['#fff8e0', 4.5, 0.55]]) {
    g.fillStyle = c; g.beginPath(); g.moveTo(-31, wy - w); g.quadraticCurveTo(-31 - len * l * 0.5, wy - w * 0.9, -31 - len * l, wy); g.quadraticCurveTo(-31 - len * l * 0.5, wy + w * 0.9, -31, wy + w); g.fill();
  }
  g.restore();
  glow(color, x - Math.cos(h) * 50, y - Math.sin(h) * 50, 46, 0.45 * fade);
}

const puffs = {};
function puff(color) { // soft smoke sprite, one per colour
  if (puffs[color]) return puffs[color];
  const c = document.createElement('canvas'), p = c.getContext('2d'); c.width = c.height = 64;
  const f = p.createRadialGradient(32, 32, 4, 32, 32, 32); f.addColorStop(0, color); f.addColorStop(0.5, color + 'b0'); f.addColorStop(1, color + '00');
  p.fillStyle = f; p.fillRect(0, 0, 64, 64);
  return (puffs[color] = c);
}
function moveBits(dt) {
  for (const b of bits) { b.t += dt; b.x += b.vx * dt; b.y += b.vy * dt; b.vx *= 1 - 3 * dt; b.vy *= 1 - 3 * dt; }
  bits = bits.filter(b => b.t < b.life);
}

function ghost(al) {
  const f = best.f, n = f.length / 4, p = Math.max(0, Math.min(n - 1.001, (s.steps - 1 + al) / REC - 1)), i = Math.floor(p) * 4, k = p % 1;
  if (p >= n - 1.01) return;
  const mix = j => f[i + j] + (f[i + 4 + j] - f[i + j]) * k;
  const apart = Math.min(1, Math.hypot(mix(0) - s.x, mix(1) - s.y) / 90); // step back while it overlaps your car
  glow('#6fc8ff', mix(0), mix(1), 50, 0.28 * apart); g.globalAlpha = 0.3 + 0.4 * apart; drawCar(g, mix(0), mix(1), mix(2) / 100, { look: 'ghost' }); g.globalAlpha = 1;
}

// Ring segment behind the car: fills with the next charge level
function charge(x, y, h) {
  if (!s.drift || !s.charge) return;
  const lo = T.levels[s.level - 1] ?? 0, hi = T.levels[s.level], part = hi ? Math.min(1, (s.charge - lo) / (hi - lo)) : 1;
  const r = 52 + kick * 9, a = h + Math.PI;
  g.lineCap = 'round'; g.lineWidth = 7 + kick * 4;
  g.strokeStyle = s.level ? LEVEL[s.level] : 'rgba(255,243,220,.35)';
  g.beginPath(); g.arc(x, y, r, a - 0.95, a + 0.95); g.stroke();
  if (hi) { g.strokeStyle = LEVEL[s.level + 1]; g.beginPath(); g.arc(x, y, r, a - 0.95, a - 0.95 + 1.9 * part); g.stroke(); }
}

function speedLines() {
  g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 2.5; g.lineCap = 'round';
  for (let i = 0; i < 12; i++) {
    const side = i % 2, edge = ((i * 37) % 11) / 11 * W * 0.15, len = 50 + (i * 53) % 90;
    const y = ((clock * (1500 + i * 90) + i * 397) % (H + 300)) - 150, x = side ? W - 6 - edge : 6 + edge;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + len); g.stroke();
  }
}

/* ---------- first run: say when to hold and when to let go ---------- */
let hintText = '';
function hint() {
  let text = '';
  if (mode === 'race' && !trained && turbos < 5) {
    const want = advice(s, 20); // early enough for a human reaction
    if (want && !s.drift && !s.turbo) text = L.hold;
    else if (!want && s.drift && s.level) text = L.release;
  }
  if (text !== hintText) { hintText = text; if (text) $('hint').textContent = text; $('hint').className = text ? 'show' : ''; }
}

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000 || 0); last = now; clock += dt;
  if (freeze > 0) freeze -= dt; else acc += dt;
  while (acc >= DT) { tick(); acc -= DT; }
  if (freeze <= 0) moveBits(dt);
  if (mode !== 'race') buildSome();
  draw(acc / DT, dt); hint();
  if (mode === 'race') $('time').textContent = fmt(s.time);
  drive(s.speed, Math.abs(s.slip), s.turbo > 0, s.grass > 0, mode === 'race');
  requestAnimationFrame(frame);
}

// Read-only window for the browser test
window.__lap = { get s() { return s; }, get mode() { return mode; }, get best() { return best; }, wear, advice: () => advice(s) };
resize(); options(); choose(current);
if ($('intro')) playIntro($('intro'), SHOP ? L.agePaid : L.age, opt.sound); // absent only with a stale cached page
requestAnimationFrame(frame);
if (SHOP) {
  document.querySelector('[data-t=age]').textContent = L.agePaid;
  const back = new URLSearchParams(location.search).has('extcharge'); // from the payment or login page
  shop.load().then(news => {
    if (!chosen && shop.state === 'ready') Object.assign(wear, load('wear', {})); // bought looks count only now
    undress(); if (chosen) keepWear();
    if (mode === 'garage') { offered = L[news] ?? ''; showGarage(); } else if (news) toast(L[news]);
  });
  if (back || shop.state === 'confirming') garage(); // there the news waits behind the intro
  addEventListener('pageshow', e => { if (e.persisted) location.reload(); }); // Back revives the old page, which still sells what was just paid
}
