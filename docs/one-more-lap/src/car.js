// The car as three stacked layers: wheels, body, cabin. Body and cabin shift outward in a drift, which reads as body roll.
import { sheet } from './world.js';
const R = 4; // sprite pixels per unit
const layer = draw => sheet(80 * R, 48 * R, g => { g.scale(R, R); g.translate(40, 24); draw(g); });
const box = (g, x, y, w, h, r, c) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
const ramp = (g, y0, y1, ...cs) => { const f = g.createLinearGradient(0, y0, 0, y1); cs.forEach((c, i) => f.addColorStop(i / (cs.length - 1), c)); return f; };

function build(ghost) {
  const paint = ghost ? ['#ffffff', '#d5f1ff', '#9fd3f2'] : ['#fff07a', '#ffd91f', '#f7b000'];
  const dark = ghost ? '#7fb6da' : '#1d1728', red = ghost ? '#b9e2f8' : '#dc3f2a';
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
    g.strokeStyle = ghost ? 'rgba(80,150,190,.7)' : 'rgba(110,55,0,.6)'; g.lineWidth = 1.2; g.stroke();
    box(g, -27, -3, 56, 6, 0, red); // stripe
    g.strokeStyle = 'rgba(60,25,0,.35)'; g.lineWidth = 0.9; g.beginPath(); g.moveTo(13, -11); g.quadraticCurveTo(16, 0, 13, 11); g.stroke();
    for (const y of [-7, 7]) box(g, 19, y - 1, 5, 2, 1, 'rgba(30,20,40,.55)');
    for (const y of [-11.5, 6.5]) { box(g, 25, y, 5, 5, 2, '#fffbe6'); box(g, -28.5, y, 3, 5, 1, '#a3161a'); }
    g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 1.5; g.lineCap = 'round'; g.beginPath(); g.moveTo(-20, -13.6); g.lineTo(-8, -13); g.moveTo(12, -12.4); g.lineTo(22, -11.4); g.stroke();
  });
  const cabin = layer(g => {
    box(g, -17, -11, 28, 22, 7, dark);
    g.fillStyle = ramp(g, -10, 10, '#a8e6ff', '#3d7fa8', '#25455f'); g.beginPath(); g.moveTo(3, -8.5); g.quadraticCurveTo(10, -6, 9.6, 0); g.quadraticCurveTo(10, 6, 3, 8.5); g.quadraticCurveTo(5, 0, 3, -8.5); g.fill();
    box(g, -15.5, -7, 3.5, 14, 1.5, '#3a6884');
    box(g, -11, -9, 14, 18, 4, ramp(g, -9, 9, ...paint)); box(g, -11, -3, 14, 6, 0, red);
    g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 1.3; g.lineCap = 'round'; g.beginPath(); g.moveTo(-8, -7.4); g.lineTo(0, -7.4); g.stroke();
  });
  return { wheel, body, cabin };
}
const looks = { car: build(false), ghost: build(true) };

export function drawCar(g, x, y, h, { ghost = false, steer = 0, roll = 0, stretch = 0, brake = false } = {}) {
  const { wheel, body, cabin } = looks[ghost ? 'ghost' : 'car'];
  const put = (s, ox, oy) => g.drawImage(s, ox - 40, oy - 24, 80, 48);
  g.save(); g.translate(x, y);
  if (!ghost) { g.save(); g.translate(8, 10); g.rotate(h); box(g, -32, -17, 64, 34, 10, 'rgba(45,18,45,.38)'); g.restore(); }
  g.rotate(h); g.scale(1 + stretch, 1 - stretch * 0.6);
  for (const wy of [-15, 15]) { put(wheel, -19, wy); g.save(); g.translate(18, wy); g.rotate(steer); put(wheel, 0, 0); g.restore(); }
  put(body, 0, roll); put(cabin, 0, roll * 2.1);
  if (brake) { box(g, -30, -12 + roll, 4, 6, 1, '#ff3b30'); box(g, -30, 6 + roll, 4, 6, 1, '#ff3b30'); }
  g.restore();
}
