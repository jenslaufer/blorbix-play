// The Blorbix sound mark, synthesised; same as in One More Bag (src/frame/jingle.ts).

const hz = midi => 440 * 2 ** ((midi - 69) / 12)

let claimed = false

/** True once per page: whoever gets true plays the jingle (the intro if audio may start, else the game's first tap). */
export function claimJingle() {
  if (claimed) return false
  claimed = true
  return true
}

/** Schedules the jingle into `dest` starting at context time `t`. */
export function playJingle(c, dest, t) {
  const voice = (f0, f1, type, at, seconds, gain) => {
    const o = c.createOscillator()
    const g = c.createGain()
    o.type = type
    o.frequency.setValueAtTime(f0, at)
    o.frequency.exponentialRampToValueAtTime(f1, at + seconds * 0.6)
    g.gain.setValueAtTime(0.0001, at)
    g.gain.exponentialRampToValueAtTime(gain, at + 0.008)
    g.gain.exponentialRampToValueAtTime(0.0001, at + seconds)
    o.connect(g).connect(dest)
    o.start(at)
    o.stop(at + seconds + 0.02)
  }
  // land: a soft rising boing
  voice(180, 360, 'sine', t, 0.18, 0.09)
  // eyes pop: two quick plops, left then right
  voice(880, 1500, 'sine', t + 0.2, 0.07, 0.05)
  voice(1040, 1760, 'sine', t + 0.27, 0.07, 0.05)
  // "Blor-bix!": G5, then C6 with an octave shimmer, marimba-like triangle + sine
  voice(hz(79), hz(79), 'triangle', t + 0.42, 0.16, 0.07)
  voice(hz(84), hz(84), 'triangle', t + 0.6, 0.5, 0.08)
  voice(hz(96), hz(96), 'sine', t + 0.6, 0.5, 0.025)
}
