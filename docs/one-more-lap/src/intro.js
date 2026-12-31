// Blorbix intro, same as in One More Bag (src/frame/intro.ts): wordmark drops in, Sprout peeks up, about 4 s.
// A tap or Space/Enter/Escape skips it. The element sits in index.html, so the title never flashes first.
// The jingle plays only where the browser allows sound untapped; otherwise the first tap plays it (audio.js).
import { claimJingle, playJingle } from './jingle.js';

const INTRO_MS = 4000, LAND_S = 1.95, FONT_WAIT_MS = 300;

const INK = '#22123A', AQUA = '#17CDBE', EYE = '#FFFAF2'
const BODY = 'M80 60 C103 60 117 84 117 110 C117 135 101 148 80 148 C59 148 43 135 43 110 C43 84 57 60 80 60Z'

/** Sprout split into body, two stalks and eyes, so each part can move on its own. */
const stalk = (side, d, ex, ey, r, px, py) => `
  <g class="sp-stalk ${side}">
    <path d="${d}" fill="none" stroke="${INK}" stroke-width="19" stroke-linecap="round"/>
    <path d="${d}" fill="none" stroke="${AQUA}" stroke-width="10" stroke-linecap="round"/>
    <g class="sp-eye" style="transform-origin:${ex}px ${ey}px">
      <circle cx="${ex}" cy="${ey}" r="${r}" fill="${EYE}" stroke="${INK}" stroke-width="4.5"/>
      <circle cx="${px}" cy="${py}" r="${r / 2}" fill="${INK}"/>
      <circle cx="${px - 2.5}" cy="${py - 2.5}" r="${r / 6.2}" fill="${EYE}"/>
    </g>
  </g>`

const SPROUT = `<svg class="sp" viewBox="-6 -4 172 164" aria-hidden="true">
  <defs><clipPath id="intro-sp"><path d="${BODY}"/></clipPath></defs>
  ${stalk('l', 'M74 76 Q68 46 64 20', 64, 20, 15, 66.7, 21.5)}
  ${stalk('r', 'M87 76 Q92 54 100 36', 100, 36, 13, 102.3, 37.3)}
  <g class="sp-body">
    <ellipse cx="65" cy="149" rx="12" ry="7" fill="${AQUA}" stroke="${INK}" stroke-width="5"/>
    <ellipse cx="95" cy="149" rx="12" ry="7" fill="${AQUA}" stroke="${INK}" stroke-width="5"/>
    <path d="${BODY}" fill="${AQUA}"/>
    <ellipse clip-path="url(#intro-sp)" cx="90" cy="150" rx="46" ry="22" fill="#0C9F95"/>
    <ellipse cx="61" cy="86" rx="8" ry="4.5" transform="rotate(-50 61 86)" fill="#fff" opacity="0.42"/>
    <path d="${BODY}" fill="none" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>
    <path d="M71 110 Q80 118 89 110" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>
  </g>
</svg>`

function tryJingle() {
  try {
    const c = new AudioContext();
    if (c.state !== 'running' || !claimJingle()) { void c.close(); return () => {}; }
    playJingle(c, c.destination, c.currentTime + LAND_S);
    let open = true;
    const stop = () => { if (open) { open = false; void c.close(); } };
    setTimeout(stop, INTRO_MS + 500);
    return stop;
  } catch { return () => {}; } // no audio: the intro still plays
}

export function playIntro(el, age, sound) {
  el.innerHTML = `<p class="intro-mark"><span class="wm">BLORBIX</span><span class="st">Games</span></p>
    <div class="intro-shelf"><div class="intro-peek">${SPROUT}</div></div><p class="intro-age">${age}</p>`;
  let timer, started = false, stop = () => {};
  const end = () => { started = true; clearTimeout(timer); stop(); removeEventListener('keydown', key, true); el.remove(); };
  const start = () => {
    if (started) return;
    started = true; el.classList.add('on');
    if (sound) stop = tryJingle();
    timer = setTimeout(end, INTRO_MS);
  };
  // The press stays on the intro; the skip waits for the click, so it never lands on the button underneath.
  const hold = e => e.stopPropagation();
  const key = e => { if (['Space', 'Enter', 'Escape'].includes(e.code)) { e.preventDefault(); e.stopImmediatePropagation(); end(); } };
  el.addEventListener('pointerdown', hold); el.addEventListener('touchstart', hold); el.addEventListener('click', end);
  addEventListener('keydown', key, true);
  document.fonts.load('700 40px Fredoka').then(start, start);
  setTimeout(start, FONT_WAIT_MS);
}
