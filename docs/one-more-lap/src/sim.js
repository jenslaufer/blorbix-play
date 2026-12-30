// Pure driving model: no DOM, fixed time step, deterministic. Angles in radians, y points down.
import { TRACKS } from './tracks.js';

export const DT = 1 / 120;
export const HALF = 82; // half road width
export const WALL = HALF + 95;

// Tuned with simulated players (tools/tune.mjs). Raising gripYaw above ~1.4 makes blind tapping a winning strategy.
export const T = {
  speed: 450, driftSpeed: 0.97, grassSpeed: 0.65, turboSpeed: 1.34,
  gripYaw: 1.34,          // max turn rate without drifting: too little for real corners, on purpose
  slip: 0.78,             // how far the nose points into the corner
  slipK: 95, slipC: 12.5, // spring of the nose; slightly underdamped, so the tail swings
  driftRadius: 205,       // turn radius of a drift on a straight
  cornerAssist: 0.58,     // share of the corner's own radius in the drift radius
  snap: 4.2,                // on release the car shoots where the nose points
  levels: [0.59, 0.78, 1.54], turbo: [0.54, 1.1, 1.83],
  grassGrace: 0.125,       // brushing the grass this long keeps the charge
  innerBonus: 0.5,        // extra charge speed right at the inner kerb
};

const STEP = 10;
// The current track, live-bound: setTrack() swaps it for every module.
export let track, laps;
// A track is a start point plus corners [x, y, radius]; the start lies on the straight before the first corner.
export function setTrack({ start, corners, laps: lapCount }) {
  track = sample(outline({ start, corners }));
  laps = lapCount;
}

export const outline = ({ start, corners }) => [start, ...roundCorners(corners)];

function roundCorners(c) {
  const raw = [];
  const n = c.length;
  for (let i = 0; i < n; i++) {
    const [px, py] = c[(i + n - 1) % n], [x, y, r] = c[i], [nx, ny] = c[(i + 1) % n];
    const a = Math.atan2(y - py, x - px), b = Math.atan2(ny - y, nx - x);
    const turn = wrap(b - a), side = Math.sign(turn), cut = r * Math.tan(Math.abs(turn) / 2);
    const sx = x - Math.cos(a) * cut, sy = y - Math.sin(a) * cut;
    const ox = sx - Math.sin(a) * r * side, oy = sy + Math.cos(a) * r * side;
    const m = Math.ceil(Math.abs(turn) * r / 3);
    for (let k = 0; k <= m; k++) {
      const t = a + turn * k / m;
      raw.push([ox + Math.sin(t) * r * side, oy - Math.cos(t) * r * side]);
    }
  }
  return raw;
}

// Closed point list -> samples every STEP units with heading and curvature. The first point is the start line.
function sample(points) {
  const raw = [...points, points[0]], pts = [];
  let carry = 0;
  for (let i = 1; i < raw.length; i++) {
    const [x0, y0] = raw[i - 1], [x1, y1] = raw[i], d = Math.hypot(x1 - x0, y1 - y0);
    let s = carry;
    for (; s < d; s += STEP) pts.push({ x: x0 + (x1 - x0) * s / d, y: y0 + (y1 - y0) * s / d });
    carry = s - d;
  }
  const N = pts.length, at = i => pts[(i + N) % N];
  pts.forEach((p, i) => { p.a = Math.atan2(at(i + 2).y - at(i - 2).y, at(i + 2).x - at(i - 2).x); });
  pts.forEach((p, i) => { p.k = wrap(at(i + 4).a - at(i - 4).a) / (8 * STEP); });
  return pts;
}

export function wrap(a) { return Math.atan2(Math.sin(a), Math.cos(a)); }
setTrack(TRACKS[0]);
export const at = i => track[((i % track.length) + track.length) % track.length];

export function newRace() {
  const p = at(-35);
  return {
    x: p.x, y: p.y, dir: p.a, slip: 0, slipV: 0, speed: T.speed, pos: -35, lat: 0,
    drift: 0, charge: 0, level: 0, turbo: 0, grass: 0, held: false,
    steps: 0, startStep: null, lapSteps: [], finished: false, time: 0, events: [],
  };
}

// Direction of the corner the driver means: the one just ahead, else the next one.
export function cornerAhead(pos) {
  for (let i = 6; i < 120; i++) if (Math.abs(at(pos + i).k) > 0.0025) return Math.sign(at(pos + i).k);
  return 1;
}

export function step(s, pressed) {
  s.events.length = 0;
  if (s.finished) pressed = false;
  const here = at(s.pos), onGrass = Math.abs(s.lat) > HALF;

  if (pressed && !s.held) {
    s.drift = cornerAhead(s.pos); s.charge = 0; s.level = 0;
    s.events.push('drift');
  }
  if (!pressed && s.drift) {
    if (s.level) { s.turbo = Math.max(s.turbo, T.turbo[s.level - 1]); s.events.push('turbo'); }
    s.drift = 0; s.lastLevel = s.level; s.charge = 0; s.level = 0;
  }
  s.held = pressed;

  // Nose
  s.slipV += (T.slipK * (s.drift * T.slip - s.slip) - T.slipC * s.slipV) * DT;
  s.slip += s.slipV * DT;

  // Path
  if (s.drift) {
    const k = Math.max(0, here.k * s.drift);
    const curve = (1 - T.cornerAssist) / T.driftRadius + T.cornerAssist * k;
    s.dir += s.speed * curve * Math.min(1.15, Math.abs(s.slip) / T.slip) * s.drift * DT;
  } else {
    const aim = at(s.pos + 15);
    const err = wrap(Math.atan2(aim.y - s.y, aim.x - s.x) - s.dir);
    s.dir += Math.max(-T.gripYaw, Math.min(T.gripYaw, err * 6)) * DT + s.slip * T.snap * DT;
  }

  // Speed
  s.turbo = Math.max(0, s.turbo - DT);
  const target = T.speed * (s.turbo && !onGrass ? T.turboSpeed : 1) * (s.drift ? T.driftSpeed : 1) * (onGrass ? T.grassSpeed : 1);
  const rate = target > s.speed ? (s.turbo ? 9 : 1.8) : (onGrass ? 3.2 : 1.3);
  s.speed += (target - s.speed) * rate * DT;

  s.x += Math.cos(s.dir) * s.speed * DT;
  s.y += Math.sin(s.dir) * s.speed * DT;
  locate(s);

  // Charge: grows on asphalt only, faster along the inner kerb
  s.grass = Math.abs(s.lat) > HALF ? s.grass + DT : 0;
  if (s.grass > 0 && s.grass <= DT) s.events.push('grass');
  if (s.drift) {
    if (s.grass > T.grassGrace) {
      if (s.level) s.events.push('lost');
      s.charge = 0; s.level = 0;
    } else {
      const inner = Math.max(0, s.lat * s.drift / HALF);
      s.charge += DT * (1 + T.innerBonus * inner);
      if (s.level < 3 && s.charge > T.levels[s.level]) { s.level++; s.events.push('level'); }
    }
  }

  // Laps
  s.steps++;
  if (s.startStep === null && s.pos >= 0) s.startStep = s.steps;
  if (!s.finished && s.startStep !== null) {
    s.time = (s.steps - s.startStep) * DT;
    if (s.pos >= track.length * (s.lapSteps.length + 1)) {
      s.lapSteps.push(s.steps - s.startStep);
      s.finished = s.lapSteps.length === laps;
      s.events.push(s.finished ? 'finish' : 'lap');
    }
  }
}

function locate(s) {
  let best = Infinity, pos = s.pos;
  for (let i = s.pos - 6; i <= s.pos + 8; i++) {
    const p = at(i), d = (p.x - s.x) ** 2 + (p.y - s.y) ** 2;
    if (d < best) { best = d; pos = i; }
  }
  s.pos = pos;
  const p = at(pos), sin = Math.sin(p.a), cos = Math.cos(p.a);
  s.lat = -(s.x - p.x) * sin + (s.y - p.y) * cos; // positive = right of the centre line
  if (Math.abs(s.lat) > WALL) {
    const over = s.lat - Math.sign(s.lat) * WALL;
    s.x += sin * over; s.y -= cos * over; s.lat -= over;
    const into = wrap(s.dir - p.a);
    if (into * s.lat > 0) { // glance off, never stick
      if (Math.abs(into) > 0.12) { s.speed *= 1 - 0.35 * Math.min(1, Math.abs(into)); s.events.push('wall'); }
      s.dir = p.a - into * 0.25;
    }
  }
}
