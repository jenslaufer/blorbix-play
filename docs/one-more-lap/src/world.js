// Scenery and tyre marks. Flat things are pre-rendered into tiles, tall things are drawn per frame with a fake perspective.
import { track, at, HALF, WALL } from './sim.js';

export const C = { sand: '', dust: '', line: '#fff3dc', kerb: '#dc3f2a', smoke: '#fff3dc' }; // sand and dust follow the theme
const THEMES = {
  desert: { ground: '#eab06a', patches: ['255,214,140', '205,120,62', '222,142,78'], runoff: '#d9954f', edge: '190,112,56', ripple: ['rgba(160,85,45,.26)', 'rgba(255,236,190,.4)'], dust: '#c98a45', tree: 'palm', trees: 0.24, rock: ['#a35c43', '#c97c56', '#eaa877'] },
  park: { ground: '#86ad4f', patches: ['170,205,95', '92,140,62', '190,205,110'], runoff: '#d8bd86', edge: '176,140,84', ripple: ['rgba(50,95,45,.22)', 'rgba(215,235,140,.3)'], dust: '#cfae72', tree: 'round', trees: 0.42, rock: ['#6d7a4a', '#8d9b5c', '#b9c47c'] },
  forest: { ground: '#5f8f4b', patches: ['95,140,70', '58,100,58', '125,160,80'], runoff: '#c3b393', edge: '140,122,92', ripple: ['rgba(30,65,40,.25)', 'rgba(170,205,120,.25)'], dust: '#b5a27c', tree: 'fir', trees: 0.62, rock: ['#6f6f78', '#93939c', '#bfc0c6'] },
  coast: { ground: '#2fa3b8', patches: ['70,190,200', '25,120,160', '40,150,180'], runoff: '#d9c7a8', edge: '170,140,110', ripple: ['rgba(15,90,130,.3)', 'rgba(225,255,255,.45)'], dust: '#cdb58d', tree: 'palm', trees: 0.5, rock: ['#a35c43', '#c97c56', '#eaa877'], land: '#e6d3b1' },
};
const SIZE = 600, LAND = 345, EYE = 520; // LAND: half width of the quay on the coast // EYE: camera height, lower = stronger perspective
const SUN = [0.62, 0.72]; // shadow offset per unit of height
const tiles = [], palms = [], boards = [], stacks = [], stands = [], rocks = [], agaves = [], boats = [];
let crowns, crownShades, tyreTop, cloud, theme, X0, Y0, NX, NY, title, paintTile;

let seed = 7;
const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const pick = a => a[Math.floor(rnd() * a.length)];
export function disc(g, x, y, r) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
export function sheet(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')); return c;
}
const far = (x, y) => Math.sqrt(track.reduce((m, p) => Math.min(m, (p.x - x) ** 2 + (p.y - y) ** 2), 1e12));
const beside = (i, lat, along = 0) => { const p = at(i); return { x: p.x - Math.sin(p.a) * lat + Math.cos(p.a) * along, y: p.y + Math.cos(p.a) * lat + Math.sin(p.a) * along }; };
function path(points, close) {
  const p = new Path2D();
  points.forEach((q, i) => (i ? p.lineTo(q.x, q.y) : p.moveTo(q.x, q.y)));
  if (close) p.closePath();
  return p;
}
function runsWhere(test, get) {
  const runs = []; let run = null;
  for (let i = 0; i <= track.length; i++) {
    if (i < track.length && test(i)) (run ??= []).push(get(i));
    else if (run) { runs.push(run); run = null; }
  }
  return runs;
}

/* ---------- placement ---------- */
function place() {
  const bent = (i, k) => Math.abs(at(i).k) > k, outer = i => -Math.sign(at(i).k);
  for (const run of runsWhere(i => bent(i, 0.002), i => i)) {
    for (let j = 0; j + 8 < run.length; j += 8) {
      const a = beside(run[j], outer(run[j]) * (WALL + 26)), b = beside(run[j + 8], outer(run[j + 8]) * (WALL + 26));
      if (far(a.x, a.y) > WALL + 15 && far(b.x, b.y) > WALL + 15) boards.push({ a, b, n: boards.length });
    }
    for (let j = 2; j < run.length - 2; j += 2) { const t = beside(run[j], outer(run[j]) * (WALL + 11)); if (far(t.x, t.y) > WALL + 4) stacks.push({ ...t, n: stacks.length }); }
  }
  const turn = run => Math.abs(run.reduce((a, i) => a + at(i).k, 0)), long = runsWhere(i => bent(i, 0.002), i => i).reduce((a, b) => (turn(b) > turn(a) ? b : a));
  const apex = long[long.length >> 1], free = s => [0, 95].every(d => [-1, 0, 1].every(e => { const p = beside(s.i, s.side * (s.gap + d), e * s.len / 2); return far(p.x, p.y) > WALL + 8; }));
  for (const s of [{ i: 14, side: -1, gap: WALL + 18, len: 460 }, { i: 14, side: 1, gap: WALL + 18, len: 460 }]) if (!stands.length && free(s)) stands.push(s);
  const end = { i: apex, side: outer(apex), gap: WALL + 62, len: 430 }; if (free(end)) stands.push(end);
  for (const s of stands) {
    s.rows = Array.from({ length: 6 }, () => sheet(s.len, 18, g => {
      g.fillStyle = '#8d8aa3'; g.fillRect(0, 0, s.len, 18); g.fillStyle = '#6c6884'; g.fillRect(0, 13, s.len, 5);
      for (let x = 7; x < s.len - 5; x += 11) if (rnd() > 0.14) {
        g.fillStyle = pick(['#ffd21f', '#e2492f', '#35d6ff', '#fff', '#2f9583', '#ff7fb5', '#f08a3c']); g.beginPath(); g.roundRect(x - 4, 5, 8, 8, 3); g.fill();
        g.fillStyle = pick(['#f3c9a0', '#8a5a3c', '#d9a074', '#5d3a28']); disc(g, x, 5, 3.1);
      }
    }));
  }
  const nearStand = (x, y) => stands.some(s => { const p = beside(s.i, s.side * (s.gap + 60)); return Math.hypot(p.x - x, p.y - y) < s.len / 2 + 70; });
  for (let n = 0; n < NX * NY * (theme.tree === 'fir' ? 55 : 34); n++) {
    const x = X0 + rnd() * NX * SIZE, y = Y0 + rnd() * NY * SIZE, d = far(x, y);
    if (d < WALL + 48 || nearStand(x, y)) continue;
    const r = rnd();
    if (theme.land && d > LAND - 40) { if (d > LAND + 50 && r < 0.3 && boats.every(b => Math.hypot(b.x - x, b.y - y) > 110)) boats.push({ x, y, l: 26 + rnd() * 32, a: rnd() * 6 }); continue; }
    if (r < theme.trees && d > WALL + (theme.tree === 'fir' ? 72 : 95) && palms.every(p => Math.hypot(p.x - x, p.y - y) > (theme.tree === 'palm' ? 85 : 66))) palms.push({ x, y, h: 75 + rnd() * 50, a: rnd() * 6, v: Math.floor(rnd() * 3), s: 0.85 + rnd() * 0.4 });
    else if (r < theme.trees + 0.14) rocks.push({ x, y, r: 9 + rnd() * 24, a: rnd() * 6 });
    else if (r < theme.trees + 0.34) agaves.push({ x, y, r: 12 + rnd() * 14, a: rnd() * 6 });
  }
}

/* ---------- sprites ---------- */
function makeSprites() {
  crowns = [0, 1, 2].map(() => sheet(256, 256, g => {
    g.translate(128, 128);
    if (theme.tree !== 'palm') return theme.tree === 'fir' ? fir(g) : roundTree(g);
    for (const [n, len, col, rib] of [[9, 122, '#17604f', '#0f4a3f'], [8, 104, '#23806a', '#17604f'], [6, 74, '#45a87c', '#2b8a69']]) for (let i = 0; i < n; i++) {
      g.save(); g.rotate((i + rnd() * 0.5) / n * Math.PI * 2);
      const l = len * (0.85 + rnd() * 0.15), bend = (rnd() - 0.5) * 34;
      g.fillStyle = col; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(l * 0.45, -24 + bend * 0.4, l, bend); g.quadraticCurveTo(l * 0.45, 22 + bend * 0.4, 0, 0); g.fill();
      g.strokeStyle = rib; g.lineWidth = 2; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(l * 0.5, bend * 0.4, l, bend); g.stroke();
      g.restore();
    }
    g.fillStyle = '#8a5a30'; for (let i = 0; i < 4; i++) disc(g, Math.cos(i * 1.6) * 9, Math.sin(i * 1.6) * 9, 7);
  }));
  crownShades = crowns.map(c => sheet(256, 256, g => { g.drawImage(c, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = 'rgb(70,28,50)'; g.fillRect(0, 0, 256, 256); }));
  tyreTop = [C.kerb, '#fff3dc'].map(col => sheet(64, 64, g => {
    g.fillStyle = '#201a2b'; disc(g, 32, 32, 31); g.fillStyle = col; disc(g, 32, 32, 26); g.fillStyle = '#201a2b'; disc(g, 32, 32, 15); g.fillStyle = '#0f0b17'; disc(g, 34, 34, 10);
    g.strokeStyle = 'rgba(255,255,255,.4)'; g.lineWidth = 3; g.beginPath(); g.arc(32, 32, 27, 3.3, 4.7); g.stroke();
  }));
  cloud = sheet(256, 256, g => {
    for (const [x, y, r] of [[100, 120, 90], [160, 110, 80], [130, 160, 85]]) {
      const f = g.createRadialGradient(x, y, 0, x, y, r); f.addColorStop(0, 'rgba(60,25,60,.5)'); f.addColorStop(1, 'rgba(60,25,60,0)');
      g.fillStyle = f; g.fillRect(0, 0, 256, 256);
    }
  });
}
function roundTree(g) {
  const [a, b, c, d] = pick([['#2f6b3a', '#438a45', '#6bab50', '#9acb62'], ['#3a6f33', '#5a9440', '#86b54c', '#b9d666'], ['#8a5a24', '#bb7d2c', '#dda03a', '#f3c860']]);
  for (const [col, n, spread, r, off] of [[a, 11, 66, 46, 0], [b, 10, 52, 38, -8], [c, 8, 36, 28, -18], [d, 6, 22, 15, -28]]) { g.fillStyle = col; for (let i = 0; i < n; i++) disc(g, off + Math.cos(i / n * 6.283) * spread * (0.8 + rnd() * 0.3), off + Math.sin(i / n * 6.283) * spread * (0.8 + rnd() * 0.3), r); }
}
function fir(g) {
  for (const [r, col, off] of [[108, '#1d4a3a', 0], [84, '#28604a', -3], [60, '#37785a', -7], [36, '#55996b', -11], [15, '#8cc28a', -14]]) {
    const n = 13, turn = rnd(); g.fillStyle = col; g.beginPath();
    for (let i = 0; i < n * 2; i++) { const t = turn + i * Math.PI / n, q = r * (i % 2 ? 0.66 : 0.92 + rnd() * 0.12); g.lineTo(off + Math.cos(t) * q, off + Math.sin(t) * q); }
    g.closePath(); g.fill();
  }
}
function grain(base, tones, n, size) {
  return sheet(256, 256, g => {
    if (base) { g.fillStyle = base; g.fillRect(0, 0, 256, 256); }
    for (let i = 0; i < n; i++) { g.fillStyle = pick(tones); const s = size * (0.5 + rnd()); g.fillRect(rnd() * 256, rnd() * 256, s, s); }
  });
}

/* ---------- ground ---------- */
export function buildWorld(themeName, name) {
  for (const t of tiles) for (const c of [t.ground, t.marks?.canvas]) if (c) c.width = 0; // phones free canvas memory late otherwise
  for (const a of [tiles, palms, boards, stacks, stands, rocks, agaves, boats]) a.length = 0;
  seed = 7; theme = THEMES[themeName]; title = name.toUpperCase(); C.sand = theme.ground; C.dust = theme.dust;
  const xs = track.map(p => p.x), ys = track.map(p => p.y), pad = 780;
  X0 = Math.min(...xs) - pad; Y0 = Math.min(...ys) - pad;
  NX = Math.ceil((Math.max(...xs) + pad - X0) / SIZE); NY = Math.ceil((Math.max(...ys) + pad - Y0) / SIZE);
  place(); makeSprites();
  const loop = path(track, true), corners = runsWhere(i => [-7, 0, 7].some(o => Math.abs(at(i + o).k) > 0.002), i => track[i]).map(r => path(r));
  const asphalt = grain('#524c66', ['#5d5773', '#494259', '#676180', '#443e55'], 6500, 1.8);
  const grit = grain(null, ['rgba(120,62,30,.22)', 'rgba(255,232,180,.28)'], 1500, 2.2);
  const patches = Array.from({ length: 150 }, () => ({ x: X0 + rnd() * NX * SIZE, y: Y0 + rnd() * NY * SIZE, r: 90 + rnd() * 230, c: pick(theme.patches) }));
  const ripples = Array.from({ length: 700 }, () => ({ x: X0 + rnd() * NX * SIZE, y: Y0 + rnd() * NY * SIZE, l: 26 + rnd() * 60 }));
  for (let ty = 0; ty < NY; ty++) for (let tx = 0; tx < NX; tx++) {
    const x = X0 + tx * SIZE, y = Y0 + ty * SIZE, res = far(x + SIZE / 2, y + SIZE / 2) < HALF + SIZE * 0.75 ? 1.4 : 0.7; // plain desert needs less memory
    tiles.push({ x, y, res, ground: null, marks: null });
  }
  paintTile = t => {
    t.ground = sheet(Math.ceil((SIZE + 2) * t.res), Math.ceil((SIZE + 2) * t.res), g => {
      g.setTransform(t.res, 0, 0, t.res, -t.x * t.res, -t.y * t.res);
      paint(g, t.x, t.y, loop, corners, g.createPattern(asphalt, 'repeat'), g.createPattern(grit, 'repeat'), patches, ripples);
    });
  };
}
// Paints one missing tile, nearest to the start first, so choosing a track does not freeze the page.
export function buildSome() {
  const s = track[0], d = t => Math.hypot(t.x + SIZE / 2 - s.x, t.y + SIZE / 2 - s.y);
  const open = tiles.filter(t => !t.ground);
  if (open.length) paintTile(open.reduce((a, b) => (d(b) < d(a) ? b : a)));
}
function paint(g, x, y, loop, corners, asphalt, grit, patches, ripples) {
  const near = (o, m) => o.x > x - m && o.x < x + SIZE + m && o.y > y - m && o.y < y + SIZE + m;
  const all = () => g.fillRect(x, y, SIZE + 2, SIZE + 2);
  g.fillStyle = C.sand; all();
  for (const p of patches) if (near(p, p.r)) {
    const f = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r); f.addColorStop(0, `rgba(${p.c},.42)`); f.addColorStop(1, `rgba(${p.c},0)`);
    g.fillStyle = f; all();
  }
  g.lineCap = 'round';
  for (const p of ripples) if (near(p, 90)) {
    for (const [o, c] of [[0, theme.ripple[0]], [3, theme.ripple[1]]]) {
      g.strokeStyle = c; g.lineWidth = 2.5; g.beginPath(); g.moveTo(p.x - p.l, p.y + o); g.quadraticCurveTo(p.x, p.y - 15 + o, p.x + p.l, p.y + o); g.stroke();
    }
  }
  g.lineCap = 'butt'; g.lineJoin = 'round';
  const band = (w, c) => { g.lineWidth = w; g.strokeStyle = c; g.stroke(loop); };
  for (const b of boats) if (near(b, 90)) boat(g, b);
  if (theme.land) { band(LAND * 2 + 34, 'rgba(235,255,255,.45)'); band(LAND * 2 + 16, '#a08c70'); band(LAND * 2, theme.land); band(LAND * 2 - 26, 'rgba(255,250,235,.35)'); }
  band(WALL * 2 + 14, 'rgba(80,50,30,.18)'); band(WALL * 2, theme.runoff); band(WALL * 2 - 60, `rgba(${theme.edge},.28)`); band(HALF * 2 + 60, `rgba(${theme.edge},.34)`);
  g.fillStyle = grit; all();

  band(HALF * 2 + 20, 'rgba(60,28,40,.28)'); band(HALF * 2 + 8, C.line);
  for (const c of corners) {
    g.lineWidth = HALF * 2 + 36; g.strokeStyle = 'rgba(60,28,40,.35)'; g.stroke(c);
    g.lineWidth = HALF * 2 + 28; g.strokeStyle = C.line; g.stroke(c);
    g.setLineDash([26, 26]); g.strokeStyle = C.kerb; g.stroke(c); g.setLineDash([]);
    g.lineWidth = HALF * 2 + 9; g.strokeStyle = 'rgba(50,20,35,.3)'; g.stroke(c); // kerb slopes down to the road
  }
  band(HALF * 2, asphalt);
  for (const w of [96, 74, 52, 30]) band(w, 'rgba(26,18,38,.075)'); // rubbered-in racing line

  const s = track[0];
  g.save(); g.translate(s.x, s.y); g.rotate(s.a);
  const q = HALF * 2 / 12;
  for (let i = 0; i < 12; i++) for (let j = 0; j < 3; j++) { g.fillStyle = (i + j) % 2 ? '#f6f1e6' : '#241d30'; g.fillRect(j * q - 20, i * q - HALF, q, q); }
  g.strokeStyle = 'rgba(255,243,220,.8)'; g.lineWidth = 4;
  for (let i = 0; i < 6; i++) { const gx = -75 - i * 52, gy = i % 2 ? 36 : -36; g.beginPath(); g.moveTo(gx - 12, gy - 22); g.lineTo(gx, gy - 22); g.lineTo(gx, gy + 22); g.lineTo(gx - 12, gy + 22); g.stroke(); }
  g.restore();

  // Shadows of tall things, then low plants and rocks
  g.fillStyle = g.strokeStyle = 'rgba(70,28,50,.3)';
  for (const b of boards) if (near(b.a, 120)) quad(g, b.a, b.b, shade(b.b, 30), shade(b.a, 30));
  for (const t of stacks) if (near(t, 40)) disc(g, t.x + 10, t.y + 12, 11);
  for (const t of stands) if (near(at(t.i), 700)) { const f = t.side * t.gap, r = f + t.side * 108, h = t.len / 2; quad(g, beside(t.i, f, -h), beside(t.i, f, h), shade(beside(t.i, r, h), 85), shade(beside(t.i, r, -h), 85)); }
  g.lineWidth = 15; const g1 = shade(beside(0, -HALF - 24), 105), g2 = shade(beside(0, HALF + 24), 105);
  g.beginPath(); g.moveTo(g1.x, g1.y); g.lineTo(g2.x, g2.y); g.stroke();
  for (const p of palms) if (near(p, 200)) {
    const t = shade(p, p.h); g.lineWidth = 8; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(t.x, t.y); g.stroke();
    const r = 64 * p.s; g.save(); g.globalAlpha = 0.32; g.translate(t.x, t.y); g.rotate(p.a); g.drawImage(crownShades[p.v], -r, -r, r * 2, r * 2); g.restore();
  }
  for (const r of rocks) if (near(r, 60)) rock(g, r);
  for (const a of agaves) if (near(a, 60)) agave(g, a);
}
const shade = (p, h) => ({ x: p.x + SUN[0] * h, y: p.y + SUN[1] * h });
function quad(g, a, b, c, d) { g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.lineTo(c.x, c.y); g.lineTo(d.x, d.y); g.closePath(); g.fill(); }
function rock(g, { x, y, r, a }) {
  const ring = (k, ox, oy, c) => { g.fillStyle = c; g.beginPath(); for (let i = 0; i < 7; i++) { const t = a + i * 0.9, q = r * k * (0.82 + 0.18 * Math.sin(a * 7 + i * 2.4)); g.lineTo(x + ox + Math.cos(t) * q, y + oy + Math.sin(t) * q); } g.closePath(); g.fill(); };
  ring(1.05, r * 0.4, r * 0.45, 'rgba(70,28,50,.3)'); ring(1, 0, 0, theme.rock[0]); ring(0.76, -r * 0.13, -r * 0.15, theme.rock[1]); ring(0.42, -r * 0.24, -r * 0.27, theme.rock[2]);
}
function boat(g, { x, y, l, a }) {
  const hull = (k, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(l * k, 0); g.quadraticCurveTo(l * 0.5 * k, -l * 0.42 * k, -l * 0.9 * k, -l * 0.3 * k); g.lineTo(-l * 0.9 * k, l * 0.3 * k); g.quadraticCurveTo(l * 0.5 * k, l * 0.42 * k, l * k, 0); g.fill(); };
  g.save(); g.translate(x + 7, y + 9); g.rotate(a); hull(1.02, 'rgba(10,50,90,.35)'); g.restore();
  g.save(); g.translate(x, y); g.rotate(a); hull(1.1, 'rgba(235,255,255,.4)'); hull(1, '#ffffff'); hull(0.8, '#c98f56');
  g.fillStyle = '#fff'; g.beginPath(); g.roundRect(-l * 0.45, -l * 0.19, l * 0.75, l * 0.38, 4); g.fill(); g.fillStyle = '#29506e'; g.fillRect(l * 0.12, -l * 0.15, l * 0.1, l * 0.3); g.restore();
}
function agave(g, { x, y, r, a }) {
  for (const [k, ox, c] of [[1.1, r * 0.35, 'rgba(70,28,50,.28)'], [1, 0, '#2a7a66'], [0.68, -1, '#58ab80']]) {
    g.fillStyle = c; g.beginPath();
    for (let i = 0; i < 18; i++) { const t = a + i * Math.PI / 9, q = r * k * (i % 2 ? 0.34 : 1); g.lineTo(x + ox + Math.cos(t) * q, y + ox + Math.sin(t) * q); }
    g.closePath(); g.fill();
  }
}

/* ---------- per frame ---------- */
const visible = (o, cx, cy, reach) => Math.abs(o.x - cx) < reach && Math.abs(o.y - cy) < reach;
export function drawWorld(g, cx, cy, reach) {
  for (const t of tiles) {
    if (t.x > cx + reach || t.x + SIZE < cx - reach || t.y > cy + reach || t.y + SIZE < cy - reach) continue;
    if (!t.ground) paintTile(t);
    g.drawImage(t.ground, t.x, t.y, SIZE + 2, SIZE + 2);
    if (t.marks) g.drawImage(t.marks.canvas, t.x, t.y, SIZE, SIZE);
  }
}
// Everything that stands up: the top leans away from the point below the camera.
export function drawTall(g, cx, cy, reach, clock) {
  const up = (p, h) => { const k = h / (EYE - h); return { x: p.x + (p.x - cx) * k, y: p.y + (p.y - cy) * k }; };
  for (const b of boards) if (visible(b.a, cx, cy, reach)) {
    const c = up(b.b, 30), d = up(b.a, 30);
    g.fillStyle = ['#1f7569', '#fff3dc', '#dc3f2a'][b.n % 3]; quad(g, b.a, b.b, c, d);
    g.strokeStyle = 'rgba(43,36,56,.55)'; g.lineWidth = 3; g.beginPath(); g.moveTo(d.x, d.y); g.lineTo(c.x, c.y); g.stroke();
  }
  for (const t of stacks) if (visible(t, cx, cy, reach)) for (let i = 0; i < 3; i++) { const p = up(t, i * 9); g.drawImage(tyreTop[(t.n + i) % 2], p.x - 11, p.y - 11, 22, 22); }
  for (const s of stands) {
    const p = at(s.i);
    if (!visible(p, cx, cy, reach + 400)) continue;
    s.rows.forEach((row, i) => {
      const h = 14 + i * 13, k = 1 + h / (EYE - h), jump = Math.max(0, Math.sin(clock * 7 + i * 1.9)) * 1.6, q = up(beside(s.i, s.side * (s.gap + i * 18)), h);
      g.save(); g.translate(q.x, q.y); g.rotate(p.a); g.scale(k, k * s.side);
      g.fillStyle = '#4a4560'; g.fillRect(-s.len / 2, -9, s.len, 12); g.drawImage(row, -s.len / 2, -jump); g.restore();
    });
  }
  for (const p of palms) if (visible(p, cx, cy, reach + 60)) {
    const t = up(p, p.h), m = up(p, p.h * 0.5), size = 128 * p.s * (1 + p.h / EYE);
    g.lineCap = 'round'; g.strokeStyle = '#7a4a2c'; g.lineWidth = 11; g.beginPath(); g.moveTo(p.x, p.y); g.quadraticCurveTo(m.x + 5, m.y - 3, t.x, t.y); g.stroke();
    g.strokeStyle = '#b07a48'; g.lineWidth = 4; g.beginPath(); g.moveTo(p.x - 2, p.y - 2); g.quadraticCurveTo(m.x + 3, m.y - 5, t.x - 2, t.y - 2); g.stroke();
    g.save(); g.translate(t.x, t.y); g.rotate(p.a + Math.sin(clock * 1.3 + p.x) * 0.05); g.drawImage(crowns[p.v], -size / 2, -size / 2, size, size); g.restore();
  }
  gantry(g, up, cx, cy, reach);
  g.globalAlpha = 0.34;
  for (let i = 0; i < 5; i++) { const span = NX * SIZE + 900, x = X0 - 900 + ((i * 1270 + clock * 26) % span), y = Y0 + 200 + i * 700; g.drawImage(cloud, x, y, 900, 640); }
  g.globalAlpha = 1;
}
function gantry(g, up, cx, cy, reach) {
  if (!visible(track[0], cx, cy, reach + 100)) return;
  const l = beside(0, -HALF - 24), r = beside(0, HALF + 24), a = up(l, 95), b = up(r, 95);
  g.lineCap = 'round';
  for (const [p, q] of [[l, a], [r, b]]) { g.strokeStyle = '#241d30'; g.lineWidth = 13; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(q.x, q.y); g.stroke(); g.strokeStyle = '#7d789a'; g.lineWidth = 4; g.stroke(); }
  const w = Math.hypot(b.x - a.x, b.y - a.y) + 16;
  g.save(); g.translate((a.x + b.x) / 2, (a.y + b.y) / 2); g.rotate(track[0].a + Math.PI / 2);
  g.fillStyle = '#241d30'; g.beginPath(); g.roundRect(-w / 2, -17, w, 34, 5); g.fill();
  g.fillStyle = '#ffd21f'; g.fillRect(-w / 2 + 4, -14, w - 8, 3); g.fillRect(-w / 2 + 4, 11, w - 8, 3);
  g.font = 'italic 900 20px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(title, 0, 1);
  g.restore();
}

/* ---------- tyre marks ---------- */
export function mark(x0, y0, x1, y1, alpha) {
  for (const t of tiles) {
    if (x1 < t.x - 10 || x1 > t.x + SIZE + 10 || y1 < t.y - 10 || y1 > t.y + SIZE + 10) continue;
    t.marks ??= sheet(SIZE, SIZE, () => {}).getContext('2d');
    const g = t.marks;
    g.strokeStyle = `rgba(24,15,32,${alpha})`; g.lineWidth = 7.5; g.lineCap = 'butt';
    g.beginPath(); g.moveTo(x0 - t.x, y0 - t.y); g.lineTo(x1 - t.x, y1 - t.y); g.stroke();
  }
}
// Old marks stay as a hint of your line, but fade from run to run.
export function fadeMarks() {
  for (const { marks: g } of tiles) if (g) {
    g.globalCompositeOperation = 'destination-out'; g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(0, 0, SIZE, SIZE);
    g.globalCompositeOperation = 'source-over';
  }
}
