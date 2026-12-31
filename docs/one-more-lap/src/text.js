// Player-facing text. ?lang=en or ?lang=de wins over the browser language.
const TEXT = {
  de: {
    how: 'Halten zum Driften. Loslassen für den Turbo.', go: 'Tippen und fahren', again: 'Nochmal', pick: 'Andere Strecke',
    garage: 'Garage', drive: 'Fahren', back: 'Zurück', night: 'Nachtrennen', on: 'an', off: 'aus',
    looks: 'Nur Optik, nicht schneller. Erste Fahrt gratis.', trialHint: 'Probefahrt: ein Rennen gratis', lockedHint: 'Probefahrt vorbei', keep: 'Behalten?',
    cars: { yellow: 'Klassik', red: 'Rot', police: 'Polizei', ladybug: 'Käfer', shark: 'Hai', melon: 'Melone', unicorn: 'Einhorn', gold: 'Gold' },
    plans: { 'pack-cars': '5 Autos', 'pack-night': 'Nachtrennen', 'supporter-2026a': 'Alles + goldenes Auto' },
    once: 'Einmal zahlen, kein Abo. Preise inkl. MwSt.', restore: 'Kauf wiederherstellen', restoreHint: 'Du bekommst einen Link per Mail. Öffne ihn in diesem Browser. Weiter?',
    terms: 'AGB', withdrawal: 'Widerrufsbelehrung', withdraw: 'Vertrag widerrufen',
    thanks: 'Danke! Dein Paket ist freigeschaltet.', confirming: 'Zahlung wird bestätigt …', unconfirmed: 'Zahlung noch nicht bestätigt. Lade die Seite in ein paar Minuten neu.',
    restored: 'Kauf wiederhergestellt', nothingFound: 'Kein Kauf zu dieser E-Mail gefunden', loginFailed: 'Anmeldung fehlgeschlagen', payFailed: 'Bezahlseite nicht erreichbar', preview: 'Vorschau: Kaufen ist noch aus',
    agePaid: 'Ab 0 Jahren · In-Game-Käufe · Einstufung durch Anbieter',
    age: 'Ab 0 Jahren · Keine In-Game-Käufe · Einstufung durch Anbieter', imprint: 'Impressum', privacy: 'Datenschutz',
    restart: 'Neu starten', menu: 'Strecke wählen', sound: 'Ton', shake: 'Kamerawackeln',
    best: t => `Bestzeit ${t}`, lap: (n, of) => (n === of ? 'Letzte Runde' : `Runde ${n}/${of}`),
    lost: 'Turbo weg', hold: 'Halten!', release: 'Loslassen!',
    first: 'Dein Geist fährt ab jetzt mit', record: t => `Neue Bestzeit, ${t} schneller`, behind: t => `${t} hinter deinem Geist`,
  },
  en: {
    how: 'Hold to drift. Let go for the turbo.', go: 'Tap to drive', again: 'One more', pick: 'Other track',
    garage: 'Garage', drive: 'Drive', back: 'Back', night: 'Night race', on: 'on', off: 'off',
    looks: 'Looks only, never faster. First drive is free.', trialHint: 'Test drive: one race free', lockedHint: 'Test drive used', keep: 'Keep it?',
    cars: { yellow: 'Classic', red: 'Red', police: 'Police', ladybug: 'Ladybug', shark: 'Shark', melon: 'Melon', unicorn: 'Unicorn', gold: 'Gold' },
    plans: { 'pack-cars': '5 cars', 'pack-night': 'Night race', 'supporter-2026a': 'Everything + golden car' },
    once: 'Pay once, no subscription. Prices include VAT.', restore: 'Restore purchase', restoreHint: 'We mail you a link. Open it in this browser. Continue?',
    terms: 'Terms (German)', withdrawal: 'Withdrawal policy (German)', withdraw: 'Withdraw from contract',
    thanks: 'Thank you! Your pack is unlocked.', confirming: 'Confirming your payment …', unconfirmed: 'Payment not confirmed yet. Reload the page in a few minutes.',
    restored: 'Purchase restored', nothingFound: 'No purchase found for this email', loginFailed: 'Login failed', payFailed: 'Payment page unavailable', preview: 'Preview: buying is still off',
    agePaid: 'Ab 0 Jahren · In-game purchases · Rated by the provider',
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
