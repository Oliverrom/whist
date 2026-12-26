// ---------- Engraved line icons (one set for the whole app) ----------
// 24×24, drawn with the current text colour, one line weight. Use icon('name').
const ICONS = {
  group: 'M8.5 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM3 19.5c0-3 2.5-5.2 5.5-5.2s5.5 2.2 5.5 5.2M16 10.8a2.6 2.6 0 1 0 0-5.2M16.2 14.3c2.8.2 4.8 2.3 4.8 5.2',
  phone: 'M8 3h8a1.5 1.5 0 0 1 1.5 1.5v15A1.5 1.5 0 0 1 16 21H8a1.5 1.5 0 0 1-1.5-1.5v-15A1.5 1.5 0 0 1 8 3zM11 18h2',
  cloud: 'M7 18h10a4 4 0 0 0 .5-8 5.5 5.5 0 0 0-10.6 1.5A3.3 3.3 0 0 0 7 18z',
  gear: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z',
  warning: 'M12 3.8 2.6 20h18.8L12 3.8zM12 10v4.6M12 17.3v.1',
  trophy: 'M8 4h8v5a4 4 0 0 1-8 0V4zM8 6H5.2a3 3 0 0 0 3 4M16 6h2.8a3 3 0 0 1-3 4M12 13v4M8.5 20.2h7M9.6 17h4.8',
  close: 'M6.5 6.5l11 11M17.5 6.5l-11 11',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  share: 'M12 15V3.5M7.5 8 12 3.5 16.5 8M5 12v7.5h14V12',
  home: 'M3.5 11 12 4l8.5 7M6 9.5V20h4.5v-5.5h3V20H18V9.5',
  reopen: 'M4.5 12a7.5 7.5 0 1 0 2.2-5.3M4.5 4.5v4h4',
  trash: 'M4 7h16M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13M10 11v5.5M14 11v5.5',
  install: 'M12 3.5v10.5M7.5 9.5 12 14l4.5-4.5M5 17v3h14v-3',
};
// Emblems: archetypes, records, trophies and streaks, engraved on a gold coin. The data keeps its
// emoji (also used in phone notifications); emblem() draws the matching engraving instead.
const EMBLEMS = {
  hat: 'M7 17h10M8.5 17V7.5h7V17M5 17.5c2 1.6 12 1.6 14 0M8.5 13.5h7',
  card: 'M7 3.5h10a1 1 0 0 1 1 1v15a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1v-15a1 1 0 0 1 1-1zM12 8.5l2.2 3.5-2.2 3.5-2.2-3.5z',
  monocle: 'M10 14a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9zM13.2 12.8 19 20.5M7.5 8.3a3 3 0 0 1 2.5-1.3',
  crown: 'M4 16.5 3 7l5 4 4-6 4 6 5-4-1 9.5zM4 19.5h16',
  die: 'M6 4.5h12A1.5 1.5 0 0 1 19.5 6v12a1.5 1.5 0 0 1-1.5 1.5H6A1.5 1.5 0 0 1 4.5 18V6A1.5 1.5 0 0 1 6 4.5zM9 9h.01M15 15h.01M12 12h.01M15 9h.01M9 15h.01',
  jester: 'M4.5 18.5h15M6 18.5 7.5 9l4.5 4 4.5-4 1.5 9.5M7.5 9 4.5 6M16.5 9l3-3M12 13V6.5M4.5 6h.01M19.5 6h.01M12 5h.01',
  club: 'M12 3.5a3.2 3.2 0 0 1 2.8 4.8 3.2 3.2 0 1 1 .2 6 3.2 3.2 0 0 1-2.2-.9l.9 4.6H10.3l.9-4.6a3.2 3.2 0 0 1-2.2.9 3.2 3.2 0 1 1 .2-6A3.2 3.2 0 0 1 12 3.5z',
  ghost: 'M6 20V11a6 6 0 0 1 12 0v9l-2-1.5-2 1.5-2-1.5-2 1.5-2-1.5zM9.5 11h.01M14.5 11h.01',
  fox: 'M4 4.5 8 10h8l4-5.5-1 8.5-7 7-7-7zM9.5 13h.01M14.5 13h.01M11 16.5h2',
  magnet: 'M6 4v8a6 6 0 0 0 12 0V4h-3.5v8a2.5 2.5 0 0 1-5 0V4zM6 7.5h3.5M14.5 7.5H18',
  shield: 'M12 3l7 3v5c0 5-3 8.5-7 10-4-1.5-7-5-7-10V6zM9 12l2 2 4-4.5',
  snake: 'M15.5 5.5c-1.8-1.3-5.5-1-5.5 1.8s6 2.6 6 5.7-4.5 3.5-6.2 2.6c-1.6-.8-3.8.2-3.8 2.1s3 2.1 5 .8M15.5 5.5l2-1M15.5 5.5l2 1',
  trophy: 'M8 4h8v5a4 4 0 0 1-8 0V4zM8 6H5.2a3 3 0 0 0 3 4M16 6h2.8a3 3 0 0 1-3 4M12 13v4M8.5 20.2h7M9.6 17h4.8',
  pit: 'M12 4v10M8 10l4 4 4-4M5 19.5h14',
  burst: 'M12 3l2 5.5 5.5-1.5-3.5 4.5 3.5 4.5-5.5-1.5L12 21l-2-5.5-5.5 1.5L8 12.5 4.5 8 10 9.5z',
  flame: 'M12 21c-3.5 0-6-2.5-6-6 0-4 4-6 4-10 2.5 1.5 3.5 4 3.5 6 1-1 1.5-2 1.5-3 2 2 3 4.5 3 7 0 3.5-2.5 6-6 6zM12 21c-1.5 0-2.5-1-2.5-2.5S11 16 12 14c1 2 2.5 3 2.5 4.5S13.5 21 12 21z',
  snow: 'M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9M9.5 4.5 12 6l2.5-1.5M9.5 19.5 12 18l2.5 1.5',
  medal: 'M8.5 3l2.5 6M15.5 3 13 9M12 21a5.5 5.5 0 1 0 0-11 5.5 5.5 0 0 0 0 11zM12 13.3v4.4',
  stone: 'M7 20V9a5 5 0 0 1 10 0v11zM5 20h14M12 10v5M10 12h4',
  won: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM8 12.5l3 3 5-6',
  lost: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9 9l6 6M15 9l-6 6',
  target: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 16.5a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9zM12 12h.01',
  columns: 'M3 9l9-5 9 5zM5.5 9v9M9.8 9v9M14.2 9v9M18.5 9v9M3 20h18',
  comet: 'M15 13a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 12l-8 8M11.5 9 5 12.5M15 12.5 11.5 19',
  sun: 'M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4',
  sunking: 'M12 17.5a5.5 5.5 0 1 0 0-11 5.5 5.5 0 0 0 0 11zM12 1.5v2M12 20.5v2M1.5 12h2M20.5 12h2M9.3 13.8l-.4-3.3 1.8 1.3L12 9.5l1.3 2.3 1.8-1.3-.4 3.3z',
  rise: 'M6 14l6-6 6 6M6 19.5l6-6 6 6M5 4.5h14',
  climb: 'M3 17l6-6 4 4 8-8M15 7h6v6',
  coins: 'M9 10.5c3.3 0 6-1.1 6-2.5S12.3 5.5 9 5.5 3 6.6 3 8s2.7 2.5 6 2.5zM3 8v4c0 1.4 2.7 2.5 6 2.5s6-1.1 6-2.5V8M9 14.5v4c3.3 0 6-1.1 6-2.5M15 12c3.3 0 6 1.1 6 2.5v3c0 1.4-2.7 2.5-6 2.5-1.6 0-3-.3-4.1-.7',
  wolf: 'M5 3.5l3.5 5h7L19 3.5v9.5l-4 5-3 2.5L9 18l-4-5zM9.5 12h.01M14.5 12h.01M10.8 15.5h2.4',
  laurel: 'M7.5 19.5C4 17.5 3 13 4 8.5M16.5 19.5c3.5-2 4.5-6.5 3.5-11M4.5 13.5c1.6 0 2.8-1 3.2-2.4M4.2 9.6c1.5 0 2.6-1 2.8-2.4M19.5 13.5c-1.6 0-2.8-1-3.2-2.4M19.8 9.6c-1.5 0-2.6-1-2.8-2.4M9.5 20.5h5M12 8v7',
};
// Fine engraving drawn over each emblem in a thinner line: fur, jewels, hatching, inner rims.
// Only shown where the emblem is large enough to carry it (cards, trophies, records).
const EMBLEM_DETAIL = {
  hat: 'M9.6 13.8v3M11.2 13.8v3M12.8 13.8v3M14.4 13.8v3M10.2 9v3.2M6.5 18.4c2.5.8 8.5.8 11 0',
  card: 'M8.2 5.6h7.6v12.8H8.2zM12 10.4l.9 1.6-.9 1.6-.9-1.6zM9.3 7h.01M14.7 17h.01',
  monocle: 'M10 12.6a3.1 3.1 0 1 0 0-6.2 3.1 3.1 0 0 0 0 6.2zM5.5 9.5c-1.6 2.2-1.4 5.2.6 7.2M6.4 18.2h.01',
  crown: 'M8 14.6h.01M12 14.6h.01M16 14.6h.01M3 5.6h.01M12 3.4h.01M21 5.6h.01M4.4 17.6h15.2M6.2 12.8l1.8-.6M17.8 12.8l-1.8-.6',
  die: 'M6.8 6.4h10.4M6.4 6.8v10.4',
  jester: 'M9.2 16.2l.8-1 .8 1-.8 1zM13.2 16.2l.8-1 .8 1-.8 1zM5.6 20.2h12.8',
  club: 'M10.7 5.7a1.6 1.6 0 0 1 2.5-.3M6.3 10.4a1.6 1.6 0 0 1 2.2-.9M15.5 9.5a1.6 1.6 0 0 1 2.3.6M11.4 16.6h1.2M11 18.6h2',
  ghost: 'M8.2 8.2a4.4 4.4 0 0 1 2.4-2.3M10.8 14.4a1.3 1.1 0 0 0 2.4 0M8 17v-3M16 17v-3',
  fox: 'M5.7 6.7 8 10M18.3 6.7 16 10M10 10l2 1.7 2-1.7M7 12.6l2 1.4M17 12.6l-2 1.4M12 17.5v1.6',
  magnet: 'M7.8 4v3.5M16.2 4v3.5M3.4 14.5l-1.4.6M20.6 14.5l1.4.6M12 20v1.8',
  shield: 'M12 5.2l5.2 2.2v3.6c0 3.9-2.3 6.6-5.2 7.8-2.9-1.2-5.2-3.9-5.2-7.8V7.4z',
  snake: 'M11.4 7.2l.6-.7M13.9 10.6l.6-.7M12.7 14.2l.7-.5M8.9 16.6l.5-.6M14.3 4.9h.01',
  trophy: 'M12 6.2l.6 1.3 1.4.2-1 1 .2 1.4-1.2-.7-1.2.7.2-1.4-1-1 1.4-.2zM9.5 18.6h5',
  pit: 'M7 21.5l1-1.6M11 21.5l1-1.6M15 21.5l1-1.6M10.5 4v6',
  burst: 'M12 8.6l.9 2.4 2.5-.6-1.6 1.9 1.6 2-2.5-.6-.9 2.5-.9-2.5-2.5.6 1.6-2-1.6-1.9 2.5.6z',
  flame: 'M8.6 11.6c-.7 1.1-1 2.3-.8 3.6M15.4 12.4c.6.9.8 1.9.7 2.9',
  snow: 'M6.6 6.4l.5 1.9 1.9-.5M17.4 17.6l-.5-1.9-1.9.5M6.6 17.6l1.9.5-.5-1.9M17.4 6.4l-1.9-.5.5 1.9M12 10.4l1.4 1.6-1.4 1.6-1.4-1.6z',
  medal: 'M12 19.3a3.8 3.8 0 1 0 0-7.6 3.8 3.8 0 0 0 0 7.6zM9.9 3l1.5 3.6M14.1 3l-1.5 3.6',
  stone: 'M8.8 20v-10.8a3.2 3.2 0 0 1 6.4 0V20M4 20l1-1.6M19.8 20l-.8-1.6',
  won: 'M12 19a7 7 0 1 0 0-14 7 7 0 0 0 0 14z',
  lost: 'M12 19a7 7 0 1 0 0-14 7 7 0 0 0 0 14z',
  target: 'M12 1.5v3M12 19.5v3M1.5 12h3M19.5 12h3',
  columns: 'M6.2 8.2h11.6M4 18.6h16M7.6 10.5v6M12 10.5v6M16.4 10.5v6',
  comet: 'M13.3 7.6a2 2 0 0 1 2.1-.6M13.5 15.2l-4 4M8.6 7.8 3.5 9.6',
  sun: 'M12 14.3a2.3 2.3 0 1 0 0-4.6 2.3 2.3 0 0 0 0 4.6zM8.4 3.3l.4 1M15.6 20.7l-.4-1M3.3 15.6l1-.4M20.7 8.4l-1 .4M15.6 3.3l-.4 1M8.4 20.7l.4-1M3.3 8.4l1 .4M20.7 15.6l-1-.4',
  sunking: 'M5.2 5.2l1.4 1.4M17.4 17.4l1.4 1.4M5.2 18.8l1.4-1.4M17.4 6.6l1.4-1.4M9.6 15.2h4.8',
  rise: 'M9.5 4.5v-1M14.5 4.5v-1',
  climb: 'M3 20.5h18M15 7l2.5 2.5',
  coins: 'M5 9.7v1M7 10.3v1M11 10.3v1M13 9.7v1M17 17.3v1M19 16.7v1',
  wolf: 'M6.9 6.2 8.5 8.5M17.1 6.2 15.5 8.5M12 8.5v2.4M6.5 13.4l1.8.8M17.5 13.4l-1.8.8M11 17.6l1 .8 1-.8',
  laurel: 'M5.6 16.8c1.4-.2 2.4-1.2 2.6-2.6M18.4 16.8c-1.4-.2-2.4-1.2-2.6-2.6M5.2 6c1.2.2 1.9-.6 2.2-1.8M18.8 6c-1.2.2-1.9-.6-2.2-1.8',
};
const EMOJI_EMBLEM = { '📈': 'rise',
  '🎩': 'hat', '🃏': 'card', '🧐': 'monocle', '👑': 'crown', '🎲': 'die', '🤡': 'jester', '🍀': 'club', '👻': 'ghost',
  '🦊': 'fox', '🧲': 'magnet', '🛡️': 'shield', '🐍': 'snake', '🏆': 'trophy', '🕳️': 'pit', '💥': 'burst',
  '🔥': 'flame', '🔥🔥': 'flame', '♨️': 'flame', '🧊': 'snow', '❄️': 'snow', '🥶': 'snow', '🌨️': 'snow',
  '🥇': 'medal', '🥈': 'medal', '🥉': 'medal', '🪦': 'stone', '✅': 'won', '❌': 'lost', '🎯': 'target',
  '🏛️': 'columns', '☄️': 'comet', '☀️': 'sun', '🌞': 'sunking', '💪': 'rise', '🧗': 'climb', '💯': 'laurel', '💸': 'coins', '♣': 'club', '🐺': 'wolf', '🐺🐺': 'wolf',
};
// emblem('🦊') -> the engraved fox. Falls back to the emoji itself if there is no engraving for it.
const emblem = (e, cls = '') => {
  const k = EMBLEMS[e] ? e : EMOJI_EMBLEM[e];
  return k ? `<svg class="ic emb emb-${k} ${cls}" viewBox="0 0 24 24" aria-hidden="true"><path d="${EMBLEMS[k]}"/>${EMBLEM_DETAIL[k] ? `<path class="emb-d" d="${EMBLEM_DETAIL[k]}"/>` : ''}</svg>` : e;
};
// A podium medal: a struck coin in gold, silver or bronze with the place engraved.
const medalCoin = place => (place >= 1 && place <= 3 ? `<span class="coin m${place}"><b>${place}</b></span>` : '');

const icon = (name, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONS[name]}"/></svg>`;

// Visual effects: burning / frozen seats, event splashes after a round,
// flippable archetype cards and the player card you get by tapping a seat.
// Uses helpers from app.js / stats.js (esc, fmt, cls, dec, pct, streakInfo, gameLive, totals).

// ---------- Fire and ice on a seat ----------
// Deterministic pseudo-random so the flames don't jump around on every re-render.
const fxRand = (i, k) => {
  const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453;
  return x - Math.floor(x);
};

// Small randomised particles (embers, flames, snowflakes, breath) – same positions on every redraw.
const particles = (n, cls, seed, make) => Array.from({ length: n }, (_, i) => `<i class="${cls}" style="${make(i, k => fxRand(i + seed, k))}"></i>`).join('');

// HOT  1: warm glow, heat shimmer, a few embers
//      2: + small flames on the shoulders, more embers
//      3: + big flames all around, sparks
// COLD 1: pale and chilled, frosty breath
//      2: + snow falling
//      3: + frozen in an ice block
function seatFx(s) {
  if (!s) return '';
  const L = s.level;
  if (s.kind === 'hot') {
    const embers = particles([0, 3, 5, 7][L], 'ember', 10, (i, r) =>
      `--x:${(15 + r(1) * 70).toFixed(0)}%;--d:${(1.6 + r(2) * 1.4).toFixed(2)}s;--dl:-${(r(3) * 2.5).toFixed(2)}s;--dx:${((r(4) - 0.5) * 30).toFixed(0)}px`);
    // flames sit BEHIND the person and lick outwards from the silhouette, so the person stays visible.
    // level 2: a few on the shoulders; level 3: a full ring.
    const flames = L >= 2 ? particles(L === 2 ? 6 : 16, 'flame', 30, (i, r) => {
      const n = L === 2 ? 6 : 16;
      const deg = L === 2 ? (i % 2 ? 60 + (i >> 1) * 22 : -60 - (i >> 1) * 22) + (r(1) - 0.5) * 10 : (i / n) * 360 + (r(1) - 0.5) * 12;
      return `--a:${deg.toFixed(0)}deg;--s:${(L === 2 ? 0.6 + r(4) * 0.4 : (i % 2 ? 0.55 : 0.95) + r(4) * 0.55).toFixed(2)};--d:${(0.45 + r(2) * 0.4).toFixed(2)}s;--dl:-${(r(3) * 0.8).toFixed(2)}s`;
    }) : '';

    const sparks = L === 3 ? particles(8, 'spark', 60, (i, r) =>
      `--x:${(20 + r(1) * 60).toFixed(0)}%;--d:${(0.9 + r(2) * 0.7).toFixed(2)}s;--dl:-${(r(3) * 1.5).toFixed(2)}s;--dx:${((r(4) - 0.5) * 70).toFixed(0)}px`) : '';
    return `<div class="fx hot lv${L}"><div class="heat-glow"></div><div class="heat-haze"></div>${flames}${embers}${sparks}</div>`;
  }
  const breath = particles(2, 'breath', 80, (i, r) => `--dl:-${(i * 1.6 + r(1)).toFixed(2)}s`);
  const snow = L >= 2 ? particles(L === 2 ? 7 : 10, 'flake', 90, (i, r) =>
    `--x:${(r(1) * 100).toFixed(0)}%;--d:${(2.4 + r(2) * 2).toFixed(2)}s;--dl:-${(r(3) * 4).toFixed(2)}s;--s:${(0.55 + r(4) * 0.6).toFixed(2)};--dx:${((r(5) - 0.5) * 16).toFixed(0)}px`) : '';
  const block = L === 3 ? `<div class="ice-block"><span class="shine"></span><span class="shine s2"></span><svg viewBox="0 0 100 100" class="cracks"><path d="M2 14 L12 18 L10 26 M98 80 L88 84 L90 92 M84 2 L80 12 L88 14" /></svg></div>` : '';
  return `<div class="fx cold lv${L}"><div class="chill"></div>${block}${breath}${snow}</div>`;
}

// One-shot effect on the seat when a streak ends: the ice shatters / the fire goes out in a puff of smoke.
function breakFx(kind) {
  if (kind === 'shatter') {
    return `<div class="fx-break shatter">${particles(10, 'shard', 120, (i, r) => {
      const a = (i / 10) * Math.PI * 2 + r(1) * 0.5;
      return `--tx:${(Math.cos(a) * (40 + r(2) * 30)).toFixed(0)}px;--ty:${(Math.sin(a) * (40 + r(2) * 30)).toFixed(0)}px;--rot:${(r(3) * 360).toFixed(0)}deg`;
    })}</div>`;
  }
  return `<div class="fx-break smoke">${particles(4, 'puff', 140, (i, r) => `--dx:${((r(1) - 0.5) * 30).toFixed(0)}px;--dl:${(i * 0.12).toFixed(2)}s`)}</div>`;
}

// ---------- Archetype playing cards (tap to flip) ----------
function archCard(a, holder, extraCls = '') {
  return `<div class="acard ${extraCls}" data-flip>
    <div class="acard-inner">
      <div class="acard-face acard-front">
        <span class="acard-corner">${emblem(a.emoji)}</span>
        <span class="acard-emoji">${emblem(a.emoji)}</span>
        <span class="acard-name">${a.name}</span>
        ${holder ? `<span class="acard-holder">${esc(holder)}</span>` : ''}
        <span class="acard-corner br">${emblem(a.emoji)}</span>
      </div>
      <div class="acard-face acard-back">
        <span class="acard-emoji sm">${emblem(a.emoji)}</span>
        <span class="acard-name">${a.name}</span>
        <span class="acard-desc">${a.desc}</span>
      </div>
    </div>
  </div>`;
}

// Cards per row, spread evenly over the rows: at most 3 per row on a phone (so the text stays readable),
// at most 4 on bigger screens. 4 cards on a phone = 2 + 2, 5 = 3 + 2, 6 = 3 + 3.
function fitCols(n) {
  const per = max => Math.ceil(n / Math.ceil(n / max));
  return `--c:${per(3)};--c-wide:${per(4)}`;
}
function archCardsRow(g, live) {
  const cards = live.archetypes.flatMap((list, i) => list.map(a => archCard(a, g.players[i])));
  if (!cards.length) return '';
  return `<h2>Arketyper ved bordet</h2>
    <div class="arch-cards fit" style="${fitCols(cards.length)}">${cards.join('')}</div>`;
}

// Click handling for flip cards (works for every screen, set up once).
document.addEventListener('click', e => {
  const c = e.target.closest('[data-flip]');
  if (c) c.classList.toggle('flipped');
});

// ---------- Player card (tap a seat) ----------
function showPlayerSheet(g, i) {
  const live = gameLive(g);
  const s = live.stats[i];
  const t = totals(g)[i];
  const a = live.archetypes[i];
  const st = live.streakLevel[i];
  const run = live.run[i];
  const streakTxt = st
    ? `${emblem(st.icon)} ${st.kind === 'hot' ? 'Vundet' : 'Tabt'} ${st.n} i træk`
    : run > 0 ? `Vundet ${run} i træk` : run < 0 ? `Tabt ${-run} i træk` : 'Ingen stime';
  const next = !g.endedAt && typeof nextSeated === 'function' ? nextSeated(g) : [];
  const canDeal = g.players.length === 4 && next.length === 4 && next.includes(i) && dealerOf(g, g.rounds.length) !== i;
  const overlay = document.createElement('div');
  overlay.className = 'overlay sheet-overlay';
  // No fire/ice effects in here: the card stays clean, the streak is shown as a small label.
  overlay.innerHTML = `<div class="card sheet">
    <div class="sheet-head">
      <span class="sheet-avatar">${avatarSvg(i, a.length ? a[0].id : null)}</span>
      <span class="sheet-name">${esc(g.players[i])}</span>
      <span class="sheet-pts ${cls(t)}">${fmt(t)}</span>
    </div>
    <div class="sheet-streak ${st ? st.kind : ''}">${streakTxt}</div>
    ${a.length ? archCard(a[0], null, 'big') : '<p class="sheet-none">Ingen arketype endnu – de gives tidligst efter 8 spillede runder.</p>'}
    <div class="pcard-stats">
      <div><b>${s.rounds}</b><span>runder</span></div>
      <div><b>${pct(s.roundWins, s.rounds)}%</b><span>vundet</span></div>
      <div><b>${s.calls}</b><span>meldinger</span></div>
      <div><b>${s.calls ? pct(s.callWins, s.calls) + '%' : '–'}</b><span>meldinger vundet</span></div>
      <div><b>${s.bidCount ? dec(s.bidSum / s.bidCount) : '–'}</b><span>stik i snit</span></div>
      <div><b>${s.partner}</b><span>som makker</span></div>
      <div><b>${s.solo}</b><span>alene</span></div>
      <div><b>${s.hot}</b><span>bedste stime</span></div>
      <div><b>${fmt(s.best)}</b><span>største gevinst</span></div>
      <div><b>${s.worst}</b><span>største tab</span></div>
    </div>
    ${canDeal ? `<button data-dealer>${esc(g.players[i])} giver næste runde</button>` : ''}
    <button class="primary" data-close>Luk</button>
  </div>`;
  overlay.addEventListener('click', e => {
    if (e.target.closest('[data-dealer]')) { setDealer(g, i); updateGame(g); overlay.remove(); viewGame(g.id); return; }
    if (e.target === overlay || e.target.closest('[data-close]')) overlay.remove();
  });
  document.body.appendChild(overlay);
}

// ---------- Events after a round ----------
// Compares the game before and after the new round and returns the big moments.
function roundEvents(g, before, after) {
  const ev = [];
  g.players.forEach((name, i) => {
    const b = before.streakLevel[i], a = after.streakLevel[i];
    const n = esc(name);
    // Only a pop-up at exactly 3 and 5 in a row (the seat effects show the rest).
    if (a && (a.n === 3 || a.n === 5) && (!b || b.kind !== a.kind || b.n < a.n)) {
      const hot = a.kind === 'hot';
      const title = hot ? (a.n === 5 ? `${n} brænder` : `${n} er varm`) : (a.n === 5 ? `${n} er frosset fast` : `${n} er ved at fryse`);
      ev.push({ kind: hot ? 'fire' : 'ice', level: a.level, icon: hot ? '🔥' : '❄️', title,
        n: a.n, sub: `${a.n} ${hot ? 'vundne' : 'tabte'} runder i træk` });
    }
    const na = after.archetypes[i][0], ba = before.archetypes[i][0];
    if (na && na !== ba) ev.push({ kind: 'arch', arch: na, holder: name });
  });
  return ev;
}

// ---------- Settings: sound, vibration and pop-ups (each can be turned off under Indstillinger) ----------
// Stored on this device only. Default: everything on.
const SETTINGS = {
  sound: { key: 'whist4.sound', label: 'Lyd', desc: 'Kortlyd ved ny runde, fanfare når et spil eller en sæson slutter, klokke ved nye trofæer' },
  vibrate: { key: 'whist4.vibrate', label: 'Vibration', desc: 'Ved ny runde, 3 og 5 i træk, nye trofæer og når et spil eller en sæson slutter' },
  popups: { key: 'whist4.popups', label: 'Pop-ups', desc: 'Varm/kold stime, nye arketyper og nye trofæer' },
  notify: { key: 'whist4.notify', label: 'Notifikationer', desc: 'Ny runde, spil afsluttet, nyt trofæ og sæson afsluttet – når appen ligger i baggrunden', off: true },
};
// "off: true" = starts turned off (notifications need the phone's permission first)
const settingOn = id => { const v = localStorage.getItem(SETTINGS[id].key); return SETTINGS[id].off ? v === 'on' : v !== 'off'; };
function setSetting(id, on) { localStorage.setItem(SETTINGS[id].key, on ? 'on' : 'off'); }
const soundOn = () => settingOn('sound');
let audioCtx = null;
// A short "card snap": two filtered noise bursts, made in the browser (no sound files).
function cardSound() {
  if (!soundOn()) return;
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const t = audioCtx.currentTime, len = 0.08;
    const buf = audioCtx.createBuffer(1, Math.floor(audioCtx.sampleRate * len), audioCtx.sampleRate);
    const d = buf.getChannelData(0);
    for (let k = 0; k < d.length; k++) d[k] = (Math.random() * 2 - 1) * Math.pow(1 - k / d.length, 4);
    const burst = (type, freq, gain, at) => {
      const src = audioCtx.createBufferSource(); src.buffer = buf;
      const f = audioCtx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = 0.8;
      const g = audioCtx.createGain(); g.gain.value = gain;
      src.connect(f).connect(g).connect(audioCtx.destination); src.start(t + at);
    };
    burst('bandpass', 2400, 0.55, 0);   // the snap
    burst('lowpass', 1100, 0.35, 0.06); // the card landing
  } catch (e) { /* no sound on this device */ }
}
function buzz(pattern) { if (settingOn('vibrate') && navigator.vibrate) navigator.vibrate(pattern); }

// Small synthesized tones (no sound files). notes: [frequency Hz, start s, length s]
function tones(notes, { type = 'triangle', vol = 0.18 } = {}) {
  if (!soundOn()) return;
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const t0 = audioCtx.currentTime + 0.02;
    notes.forEach(([f, at, len]) => {
      const o = audioCtx.createOscillator(), g = audioCtx.createGain();
      o.type = type; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t0 + at);
      g.gain.exponentialRampToValueAtTime(vol, t0 + at + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + at + len);
      o.connect(g).connect(audioCtx.destination); o.start(t0 + at); o.stop(t0 + at + len + 0.05);
    });
  } catch (e) { /* no sound */ }
}
// What each moment sounds and feels like
const FEEDBACK = {
  round:  () => { cardSound(); buzz(18); },
  hot3:   () => { tones([[523, 0, .18], [659, .09, .18], [784, .18, .3]]); buzz([70, 50, 70]); },
  hot5:   () => { tones([[523, 0, .15], [659, .08, .15], [784, .16, .15], [1047, .24, .45]]); buzz([70, 50, 70, 50, 160]); },
  cold3:  () => { tones([[392, 0, .22], [330, .12, .22], [262, .24, .4]], { type: 'sine' }); buzz([70, 50, 70]); },
  cold5:  () => { tones([[392, 0, .2], [330, .1, .2], [262, .2, .2], [196, .3, .55]], { type: 'sine' }); buzz([70, 50, 70, 50, 160]); },
  trophy: () => { tones([[1319, 0, .5], [1568, .12, .7], [2093, .24, .9]], { type: 'sine', vol: .14 }); buzz([40, 40, 120]); },
  arch:   () => { tones([[784, 0, .25], [988, .1, .35]], { type: 'sine', vol: .12 }); buzz(30); },
  game:   () => { tones([[523, 0, .16], [659, .14, .16], [784, .28, .16], [1047, .42, .6], [784, .42, .6]]); buzz([80, 60, 80, 60, 220]); },
  season: () => { tones([[392, 0, .2], [523, .18, .2], [659, .36, .2], [784, .54, .25], [1047, .8, .9], [659, .8, .9], [784, .8, .9]]); buzz([100, 60, 100, 60, 100, 60, 320]); },
};
function feedback(kind) { if (FEEDBACK[kind]) FEEDBACK[kind](); }

const eventQueue = [];
let eventShowing = false;
function showEvents(list) {
  if (!list.length) return;
  eventQueue.push(...list);
  if (!eventShowing) nextEvent();
}
function nextEvent() {
  const e = eventQueue.shift();
  if (!e) { eventShowing = false; return; }
  eventShowing = true;
  // sound + vibration even when pop-ups are off
  feedback(e.kind === 'fire' ? (e.n === 5 ? 'hot5' : 'hot3') : e.kind === 'ice' ? (e.n === 5 ? 'cold5' : 'cold3') : e.kind);
  if (!settingOn('popups')) return setTimeout(nextEvent, 900);
  const overlay = document.createElement('div');
  overlay.className = `event-overlay ev-${e.kind}`;
  overlay.innerHTML = e.kind === 'trophy'
    ? `<div class="event-box streak-card trophy-card">
        <div class="sc-medal"><span>${emblem(e.icon)}</span></div>
        <div class="sc-kicker">Nyt trofæ</div>
        <div class="event-title">${e.title}</div>
        <div class="event-sub">${e.sub}</div>
      </div>`
    : e.kind === 'arch'
    ? `<div class="event-box">
        <div class="event-kicker">Ny arketype!</div>
        ${archCard(e.arch, e.holder, 'big reveal')}
        <div class="event-sub">${e.arch.desc}</div>
      </div>`
    : `<div class="event-box streak-card">
        <div class="sc-medal"><span>${emblem(e.icon)}</span></div>
        <div class="sc-kicker">${e.kind === 'fire' ? 'Varm stime' : 'Kold stime'}</div>
        <div class="event-title">${e.title}</div>
        <div class="sc-pips">${[1, 2, 3, 4, 5].map(k => `<i class="${k <= (e.n || 0) ? 'on' : ''}"></i>`).join('')}</div>
        <div class="event-sub">${e.sub}</div>
      </div>`;
  const close = () => {
    if (!overlay.isConnected) return;
    overlay.classList.add('leaving');
    setTimeout(() => { overlay.remove(); nextEvent(); }, 250);
  };
  overlay.addEventListener('click', close);
  document.body.appendChild(overlay);
  setTimeout(close, e.kind === 'arch' || e.kind === 'trophy' ? 3200 : 1800);
}

// ---------- Undo banner ----------
// A short banner at the bottom: "Runde 4 er gemt · Fortryd". It goes away by itself after 5 s.
let undoTimer = null;
function showUndo(text, onUndo, ms = 5000) {
  document.querySelectorAll('.undo-bar').forEach(x => x.remove());
  clearTimeout(undoTimer);
  const bar = document.createElement('div');
  bar.className = 'undo-bar';
  bar.setAttribute('role', 'status');
  bar.innerHTML = `<span class="ub-text">${text}</span><button class="ub-btn" type="button">Fortryd</button><i class="ub-time" style="animation-duration:${ms}ms"></i>`;
  document.body.appendChild(bar);
  const close = () => { bar.classList.add('out'); setTimeout(() => bar.remove(), 220); };
  bar.querySelector('.ub-btn').onclick = () => { clearTimeout(undoTimer); close(); onUndo(); };
  undoTimer = setTimeout(close, ms);
}
const hideUndo = () => { clearTimeout(undoTimer); document.querySelectorAll('.undo-bar').forEach(x => x.remove()); };

// ---------- Keep the screen on while a game is open ----------
let wakeLock = null, wantWake = false;
async function keepAwake(on) {
  wantWake = on;
  try {
    if (on && !wakeLock && 'wakeLock' in navigator && document.visibilityState === 'visible') {
      wakeLock = await navigator.wakeLock.request('screen');
      wakeLock.addEventListener('release', () => { wakeLock = null; });
    } else if (!on && wakeLock) { await wakeLock.release(); wakeLock = null; }
  } catch { wakeLock = null; } // not supported, or the phone said no (e.g. battery saver)
}
// The phone drops the lock when the app goes to the background: take it again on return.
document.addEventListener('visibilitychange', () => { if (wantWake && document.visibilityState === 'visible') keepAwake(true); });
