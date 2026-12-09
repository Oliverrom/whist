// Scoring rules for 4-mands whist.
// Works both in the browser (globals) and in Node (module.exports) for testing.

// row   = which row of the table the game is scored from.
// trump = the clubs (kløver) trump option is offered (doubles the points).
const GAME_TYPES = [
  { id: 'alm',     name: 'Alm.',             table: true, row: 'alm' },
  { id: 'halve',   name: 'Halve',            table: true, row: 'vip1' },
  { id: 'vip1',    name: '1 VIP',            table: true, row: 'vip1' },
  { id: 'vip2',    name: '2 VIP',            table: true, row: 'vip2', trump: true },
  { id: 'vip3',    name: '3 VIP',            table: true, row: 'vip3', trump: true },
  { id: 'sol',     name: 'Sol',              fixed: 4 },
  { id: 'rensol',  name: 'Ren sol',          fixed: 8 },
  { id: 'bord',    name: 'Bordoplægger',     fixed: 16 },
  { id: 'renbord', name: 'Ren bordoplægger', fixed: 32 },
];

// "Takstoversigt - 4 mands": value when the caller makes exactly the bid
// (= value when going down by exactly one), index = bid - 7 (bids 7..13).
const TABLE_BASE = {
  alm:  [1, 3, 5, 7, 9, 11, 13],
  vip1: [2, 6, 10, 14, 18, 22, 26],
  vip2: [3, 8, 13, 18, 23, 28, 33],
  vip3: [4, 10, 16, 22, 30, 38, 46],
};
// Points added per extra stik over the bid / per stik further down.
const TABLE_STEP = { alm: 1, vip1: 2, vip2: 3, vip3: 4 };
// Red cells in the table: a loss never exceeds 50.
const TABLE_MAX = 50;
// Nobody can lose more than 50 points in one round (after ×2 kløver and ×3 alone).
// Winnings have no limit.
const MAX_LOSS = 50;

const BIDS = [7, 8, 9, 10, 11, 12, 13];

function gameType(id) {
  return GAME_TYPES.find(g => g.id === id);
}

// Value from the table for a given game type (or row), bid (7-13) and stik taken (0-13).
function tableValue(type, bid, stik) {
  const row = (gameType(type) || {}).row || type;
  const base = TABLE_BASE[row][bid - 7];
  const step = TABLE_STEP[row];
  if (stik >= bid) return base + step * (stik - bid); // won: no limit
  return Math.min(base + step * (bid - 1 - stik), TABLE_MAX); // lost: max 50
}

// Did the calling side win?
function callerWon(round) {
  return gameType(round.type).table ? round.stik >= round.bid : !!round.won;
}

// Base value for the round (before 1v3 multiplication).
// Clubs (kløver) as trump doubles the value of 2 VIP and 3 VIP games.
function roundValue(round) {
  const g = gameType(round.type);
  if (!g.table) return g.fixed;
  return tableValue(round.type, round.bid, round.stik) * (g.trump && round.clubs ? 2 : 1);
}

// Points for every player in the game (nPlayers >= 4).
// round.seated  = indexes of the 4 players at the table this round (others sit out and get 0).
// round.callers = indexes of the calling side (1 or 2 of the seated players).
// 2 vs 2: each caller ±X, each opponent ∓X.
// 1 vs 3: caller ±3X, each opponent ∓X.
// A loss is capped at MAX_LOSS per player; winnings are not capped.
function roundPoints(round, nPlayers = 4) {
  const x = roundValue(round);
  const sign = callerWon(round) ? 1 : -1;
  const solo = round.callers.length === 1;
  const seated = round.seated || [0, 1, 2, 3];
  const pts = new Array(nPlayers).fill(0);
  seated.forEach(i => {
    pts[i] = round.callers.includes(i) ? sign * x * (solo ? 3 : 1) : -sign * x;
  });
  return pts.map(p => Math.max(p, -MAX_LOSS) + 0); // cap losses, avoid -0
}

if (typeof module !== 'undefined') {
  module.exports = { GAME_TYPES, BIDS, gameType, tableValue, callerWon, roundValue, roundPoints };
}
