// Player-facing text. ?lang=en or ?lang=de wins over the browser language.
const TEXT = {
  de: {
    how: 'Halten zum Driften. Loslassen für den Turbo.', go: 'Tippen und fahren', again: 'Nochmal', pick: 'Andere Strecke',
    age: 'Ab 0 Jahren · Keine In-Game-Käufe · Einstufung durch Anbieter', imprint: 'Impressum', privacy: 'Datenschutz',
    restart: 'Neu starten', menu: 'Strecke wählen', sound: 'Ton', shake: 'Kamerawackeln',
    best: t => `Bestzeit ${t}`, lap: (n, of) => (n === of ? 'Letzte Runde' : `Runde ${n}/${of}`),
    lost: 'Turbo weg', hold: 'Halten!', release: 'Loslassen!',
    first: 'Dein Geist fährt ab jetzt mit', record: t => `Neue Bestzeit, ${t} schneller`, behind: t => `${t} hinter deinem Geist`,
  },
  en: {
    how: 'Hold to drift. Let go for the turbo.', go: 'Tap to drive', again: 'One more', pick: 'Other track',
    age: 'Ab 0 Jahren · No in-game purchases · Rated by the provider', imprint: 'Legal notice', privacy: 'Privacy (German)',
    restart: 'Restart', menu: 'Choose track', sound: 'Sound', shake: 'Camera shake',
    best: t => `Best ${t}`, lap: (n, of) => (n === of ? 'Final lap' : `Lap ${n}/${of}`),
    lost: 'Turbo lost', hold: 'Hold!', release: 'Let go!',
    first: 'Your ghost now races with you', record: t => `New best, ${t} faster`, behind: t => `${t} behind your ghost`,
    tracks: { desert: 'Desert', park: 'King’s Park', ardennes: 'Ardennes', airfield: 'Airfield', harbour: 'Harbour', alp: 'Alp', lakes: 'Two Lakes' },
  },
};
const asked = new URLSearchParams(location.search).get('lang') ?? navigator.language ?? 'en';
export const lang = asked.startsWith('de') ? 'de' : 'en';
export const L = TEXT[lang];
export const trackName = t => L.tracks?.[t.key] ?? t.name;
document.documentElement.lang = lang;
for (const el of document.querySelectorAll('[data-t]')) el.textContent = L[el.dataset.t];
for (const el of document.querySelectorAll('[data-label]')) el.setAttribute('aria-label', L[el.dataset.label]);
