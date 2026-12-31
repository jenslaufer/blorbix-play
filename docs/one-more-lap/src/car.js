// The car as three stacked layers: wheels, body, cabin. Body and cabin shift outward in a drift, which reads as body roll.
import { sheet } from './world.js';
const R = 4; // sprite pixels per unit
const layer = draw => sheet(80 * R, 48 * R, g => { g.scale(R, R); g.translate(40, 24); draw(g); });
const box = (g, x, y, w, h, r, c) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
const ramp = (g, y0, y1, ...cs) => { const f = g.createLinearGradient(0, y0, 0, y1); cs.forEach((c, i) => f.addColorStop(i / (cs.length - 1), c)); return f; };

const dots = (g, c, list) => { g.fillStyle = c; for (const [x, y, r] of list) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } };
const both = f => { f(1); f(-1); };
// paint: light to dark, stripe: stripe and wing, hull / roof: extra drawing on body and cabin
const LOOKS = {
  yellow: { paint: ['#fff07a', '#ffd91f', '#f7b000'], stripe: '#dc3f2a' },
  red: { paint: ['#ff8a72', '#e8402f', '#b3211f'], stripe: '#fff3dc' },
  police: { paint: ['#ffffff', '#f1f3fa', '#c4cbe0'], stripe: '#23418f',
    hull: g => { box(g, 11, -14, 9, 28, 2, '#23418f'); box(g, -26, -15, 7, 30, 2, '#23418f'); },
    roof: g => { box(g, -7, -9, 5, 18, 2, '#1d1728'); box(g, -6.3, -8.3, 3.6, 7.6, 1.4, '#ff4048'); box(g, -6.3, 0.7, 3.6, 7.6, 1.4, '#3d8bff'); } },
  ladybug: { paint: ['#ff7a66', '#ea3a2e', '#b71f26'], stripe: '#1d1728',
    hull: g => { dots(g, '#1d1728', [[-22, -10, 3.4], [-22, 10, 3.4], [15, -9, 3], [15, 9, 3]]); box(g, 23, -9, 7, 18, 4, '#1d1728'); dots(g, '#fff', [[26, -5, 2.4], [26, 5, 2.4]]); },
    roof: g => dots(g, '#1d1728', [[-7, -5.6, 2], [-1, 5.8, 2], [-7, 5.6, 2], [-1, -5.8, 2]]) },
  shark: { paint: ['#9fc4d8', '#5f8ea8', '#3c6580'], stripe: '#5f8ea8',
    hull: g => {
      box(g, 20, -10, 10, 20, 5, '#eef6fa'); g.fillStyle = '#c8324a'; g.beginPath(); g.moveTo(24, -8); g.quadraticCurveTo(33, 0, 24, 8); g.quadraticCurveTo(27, 0, 24, -8); g.fill();
      g.fillStyle = '#fff'; for (let y = -6; y < 7; y += 3) { g.beginPath(); g.moveTo(25.4, y - 1.3); g.lineTo(28, y); g.lineTo(25.4, y + 1.3); g.fill(); }
      dots(g, '#fff', [[17, -10, 2.8], [17, 10, 2.8]]); dots(g, '#1d1728', [[17.8, -10, 1.4], [17.8, 10, 1.4]]);
      g.strokeStyle = '#2f5268'; g.lineWidth = 1.4; both(k => { for (const x of [5, 8, 11]) { g.beginPath(); g.moveTo(x, k * 10); g.lineTo(x - 2, k * 13); g.stroke(); } });
    },
    roof: g => { g.fillStyle = '#2f5268'; g.beginPath(); g.moveTo(2, 0); g.quadraticCurveTo(-8, -5, -15, 0); g.quadraticCurveTo(-8, 5, 2, 0); g.fill(); g.fillStyle = '#86b3ca'; g.fillRect(-12, -0.7, 12, 1.4); } },
  melon: { paint: ['#8fdc6a', '#46a84a', '#23783a'], stripe: '#1f6b35', cabin: ['#ff9aa6', '#ff5a72', '#e23a58'],
    hull: g => { g.strokeStyle = '#1f6b35'; g.lineWidth = 2.6; both(k => { for (const x of [-23, 13, 21]) { g.beginPath(); g.moveTo(x, k * 4); g.quadraticCurveTo(x + 3, k * 8, x, k * 14); g.stroke(); } }); },
    roof: g => { box(g, -11, -3.2, 14, 6.4, 0, '#ff5a72'); dots(g, '#3a1622', [[-8, -5, 1.1], [-3, -2, 1.1], [-8, 2, 1.1], [-2, 5, 1.1], [1, 0, 1.1]]); } },
  unicorn: { paint: ['#ffffff', '#ffd9ef', '#f2a3d3'], stripe: '#ff7fc4',
    hull: g => {
      ['#ff5a72', '#ffb01f', '#fff07a', '#5fd08a', '#4fb4ff', '#a77bff'].forEach((c, i) => box(g, -27, -6 + i * 2, 40, 2, 0, c));
      g.fillStyle = '#ffc93c'; g.beginPath(); g.moveTo(18, -3.4); g.lineTo(37, 0); g.lineTo(18, 3.4); g.fill(); g.strokeStyle = '#d98f12'; g.lineWidth = 1; for (const x of [22, 26, 30]) { g.beginPath(); g.moveTo(x, -2.4); g.lineTo(x + 1.6, 2.2); g.stroke(); }
    },
    roof: g => ['#ff5a72', '#ffb01f', '#fff07a', '#5fd08a', '#4fb4ff', '#a77bff'].forEach((c, i) => box(g, -11, -6 + i * 2, 14, 2, 0, c)) },
  gold: { paint: ['#fffbd6', '#f2c14a', '#a8690f'], stripe: '#fff3b8',
    hull: g => { g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = 1.6; g.lineCap = 'round'; for (const [x, y, r] of [[18, -7, 4], [-22, 8, 4.6]]) { g.beginPath(); g.moveTo(x - r, y); g.lineTo(x + r, y); g.moveTo(x, y - r); g.lineTo(x, y + r); g.stroke(); } } },
  ghost: { paint: ['#ffffff', '#d5f1ff', '#9fd3f2'], stripe: '#b9e2f8' },
};

function build(name) {
  const ghost = name === 'ghost', { paint, stripe: red, hull, roof, cabin: top = paint } = LOOKS[name];
  const dark = ghost ? '#7fb6da' : '#1d1728';
  const wheel = layer(g => {
    box(g, -8, -4.8, 16, 9.6, 2.5, dark);
    g.fillStyle = ghost ? '#a9d4ef' : '#3d3550'; for (let i = -6; i < 7; i += 3) g.fillRect(i, -4.8, 1.2, 9.6);
  });
  const body = layer(g => {
    box(g, -33, -17, 7, 34, 2, dark); box(g, -31, -15, 3, 30, 1, red); // wing
    box(g, 26, -14, 6, 28, 3, dark);                                    // splitter
    g.fillStyle = ramp(g, -16, 16, ...paint);
    g.beginPath(); g.moveTo(-28, -12); g.quadraticCurveTo(-27, -16, -20, -16); g.lineTo(-8, -15); g.quadraticCurveTo(2, -12, 12, -14.5); g.quadraticCurveTo(28, -14, 30, -7);
    g.lineTo(30, 7); g.quadraticCurveTo(28, 14, 12, 14.5); g.quadraticCurveTo(2, 12, -8, 15); g.lineTo(-20, 16); g.quadraticCurveTo(-27, 16, -28, 12); g.closePath(); g.fill();
    g.strokeStyle = ghost ? 'rgba(80,150,190,.7)' : 'rgba(60,30,20,.6)'; g.lineWidth = 1.2; g.stroke();
    box(g, -27, -3, 56, 6, 0, red); // stripe
    hull?.(g);
    g.strokeStyle = 'rgba(60,25,0,.35)'; g.lineWidth = 0.9; g.beginPath(); g.moveTo(13, -11); g.quadraticCurveTo(16, 0, 13, 11); g.stroke();
    for (const y of [-7, 7]) box(g, 19, y - 1, 5, 2, 1, 'rgba(30,20,40,.55)');
    for (const y of [-11.5, 6.5]) { box(g, 25, y, 5, 5, 2, '#fffbe6'); box(g, -28.5, y, 3, 5, 1, '#a3161a'); }
    g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 1.5; g.lineCap = 'round'; g.beginPath(); g.moveTo(-20, -13.6); g.lineTo(-8, -13); g.moveTo(12, -12.4); g.lineTo(22, -11.4); g.stroke();
  });
  const cabin = layer(g => {
    box(g, -17, -11, 28, 22, 7, dark);
    g.fillStyle = ramp(g, -10, 10, '#a8e6ff', '#3d7fa8', '#25455f'); g.beginPath(); g.moveTo(3, -8.5); g.quadraticCurveTo(10, -6, 9.6, 0); g.quadraticCurveTo(10, 6, 3, 8.5); g.quadraticCurveTo(5, 0, 3, -8.5); g.fill();
    box(g, -15.5, -7, 3.5, 14, 1.5, '#3a6884');
    box(g, -11, -9, 14, 18, 4, ramp(g, -9, 9, ...top)); box(g, -11, -3, 14, 6, 0, red);
    roof?.(g);
    g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 1.3; g.lineCap = 'round'; g.beginPath(); g.moveTo(-8, -7.4); g.lineTo(0, -7.4); g.stroke();
  });
  return { wheel, body, cabin };
}
const built = {}; // drawn on first use

export function drawCar(g, x, y, h, { look = 'yellow', steer = 0, roll = 0, stretch = 0, brake = false, flat = false } = {}) {
  const { wheel, body, cabin } = (built[look] ??= build(look));
  const put = (s, ox, oy) => g.drawImage(s, ox - 40, oy - 24, 80, 48);
  g.save(); g.translate(x, y);
  if (look !== 'ghost' && !flat) { g.save(); g.translate(8, 10); g.rotate(h); box(g, -32, -17, 64, 34, 10, 'rgba(45,18,45,.38)'); g.restore(); }
  g.rotate(h); g.scale(1 + stretch, 1 - stretch * 0.6);
  for (const wy of [-15, 15]) { put(wheel, -19, wy); g.save(); g.translate(18, wy); g.rotate(steer); put(wheel, 0, 0); g.restore(); }
  put(body, 0, roll); put(cabin, 0, roll * 2.1);
  if (brake) { box(g, -30, -12 + roll, 4, 6, 1, '#ff3b30'); box(g, -30, 6 + roll, 4, 6, 1, '#ff3b30'); }
  g.restore();
}
