// Tracks as straights with rounded corners [x, y, radius]; the start lies on the straight before the first corner.
// All but the desert began as outlines of existing circuits (see CREDITS.txt), then simplified and exaggerated by hand:
// at this scale a true chicane is too short to charge a turbo. Names are invented on purpose, circuit names may be trademarks.
export const TRACKS = [
  { key: 'desert', name: 'Wüste', laps: 3, theme: 'desert', start: [350, 3], corners: [
    [1900, -60, 275], [1930, 530, 275], [1180, 470, 180], [1040, 1010, 170], [1500, 1500, 190], [150, 1560, 200], [520, 780, 210], [-420, 960, 220], [-560, 40, 260]] },
  { key: 'park', name: 'Königspark', laps: 2, theme: 'park', start: [-640, 1250], corners: [
    [-640, 560, 165], [-150, 700, 165], [-260, -480, 190],
    [460, -420, 165], [360, -960, 170], [1270, -1080, 180], [1290, -620, 170],
    [660, -260, 160], [900, 330, 165], [260, 520, 180], [80, 1800, 190], [-640, 1840, 190]] },
  { key: 'ardennes', name: 'Ardennen', laps: 2, theme: 'forest', start: [-400, -1130], corners: [
    [-540, -1700, 175], [-170, -1760, 175],
    [60, -1180, 165], [470, -1010, 165],
    [960, 1330, 185], [500, 1330, 185], [500, 330, 200], [60, 330, 200],
    [-60, 1050, 185], [-1000, 1180, 185], [-1020, 640, 185], [-160, -150, 190]] },
  { key: 'airfield', name: 'Flugplatz', laps: 2, theme: 'park', start: [60, -1383], corners: [
    [700, -1430, 190], [670, -740, 165], [1110, -770, 165],
    [1000, 250, 190], [-20, 1500, 190], [-900, 1000, 190], [-600, 260, 190],
    [330, 100, 185], [360, -420, 185], [-640, -800, 185], [-660, -1330, 185]] },
  { key: 'harbour', name: 'Hafen', laps: 3, theme: 'coast', start: [-150, -230], corners: [
    [520, -440, 180], [560, -1150, 190], [1080, -1130, 190], [1060, -250, 175],
    [700, -60, 170], [560, 330, 170],
    [-380, 330, 180], [-420, 1080, 185], [-880, 1130, 185], [-900, 60, 220]] },
  { key: 'alp', name: 'Alm', laps: 3, theme: 'forest', start: [400, 650], corners: [
    [-173, 790, 190], [-897, -583, 190], [300, -580, 165], [290, -240, 165],
    [-300, -60, 165], [-150, 310, 185], [439, 60, 260], [1115, 40, 185], [1122, 470, 185]] },
  { key: 'lakes', name: 'Zwei Seen', laps: 2, theme: 'park', start: [-480, 500], corners: [
    [-480, 1330, 190], [640, 1360, 190], [880, -200, 190],
    [440, -240, 185], [400, 400, 185], [-60, 420, 185], [-60, -620, 185], [480, -640, 185], [470, -1060, 185], [-480, -1080, 200]] },
];
