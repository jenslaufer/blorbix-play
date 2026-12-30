import { newRace, step, at, wrap, HALF } from './sim.js';

// Should the button be down right now? Drives the demo, the first-run hints and the tests.
export function advice(s, lead = 9) {
  if (!s.drift) return Math.abs(at(s.pos + lead).k) > 0.0025;
  const nose = wrap(s.dir + s.slip * 0.6 - at(s.pos + 22).a) * s.drift;
  return nose <= 0 && s.lat * s.drift <= HALF * 0.85;
}

const LEAD = { good: 9, human: 7, late: -4 };
export function makeBot(kind, rnd = () => 0.5) {
  let down = false, wait = 0;
  return s => {
    if (kind === 'never' || kind === 'always') return kind === 'always';
    if (wait-- > 0) return down;
    const jitter = kind === 'human' ? Math.round((rnd() - 0.5) * 8) : 0;
    const want = advice(s, LEAD[kind] + jitter);
    if (want !== down) { down = want; wait = 10 + (kind === 'human' ? Math.floor(rnd() * 14) : 0); }
    return down;
  };
}

export function race(kind, rnd) {
  const s = newRace(), bot = makeBot(kind, rnd), stat = { levels: [0, 0, 0, 0], grass: 0, wall: 0 };
  while (!s.finished && s.steps < 120 * 180) {
    step(s, bot(s));
    if (s.events.includes('turbo')) stat.levels[s.lastLevel]++;
    if (s.events.includes('wall')) stat.wall++;
    if (s.grass) stat.grass++;
  }
  return { time: s.time, finished: s.finished, ...stat, laps: s.lapSteps.map(x => (x / 120).toFixed(2)) };
}
