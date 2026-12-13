// Scoring rules for 4-mands whist.
// Works both in the browser (globals) and in Node (module.exports) for testing.

// row   = which row of the table the game is scored from.
// trump = the clubs (klør) trump option is offered (doubles the points).
const GAME_TYPES = [
  { id: 'alm',     name: 'Alm.',             table: true, row: 'alm', trump: true },
  { id: 'halve',   name: 'Halve',            table: true, row: 'vip1', trump: true },
  { id: 'vip1',    name: '1 VIP',            table: true, row: 'vip1', trump: true },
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
// The value per opponent is capped at 50 (after ×2 klør), so every round adds up to 0:
// 2 vs 2 → each player wins/loses at most 50; 1 vs 3 → the lone player at most 150, the others at most 50 each.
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
  if (round.multi) return round.winners.length > 0;
  return gameType(round.type).table ? round.stik >= round.bid : !!round.won;
}

// Value per opponent for the round (before ×3 for playing alone), max 50.
// Clubs (klør) as trump doubles the value of Alm., Halve and all VIP games.
function roundValue(round) {
  const g = gameType(round.type);
  const v = g.table ? tableValue(round.type, round.bid, round.stik) * (g.trump && round.clubs ? 2 : 1) : g.fixed;
  return Math.min(v, MAX_LOSS);
}

// Points for every player in the game (nPlayers >= 4).
// round.seated  = indexes of the 4 players at the table this round (others sit out and get 0).
// round.callers = indexes of the calling side (1 or 2 of the seated players).
// 2 vs 2: each caller ±X, each opponent ∓X.
// 1 vs 3: caller ±3X, each opponent ∓X.
// X is at most 50, so the round always sums to 0.
// Several on sol (round.multi): each plays alone. round.winners = the sol players who won.
// Every sol player settles on their own, as if alone: X with each of the 3 others.
// A winner and a loser settle only once (the winner's X from the loser).
//   Sol = 4, A and B on sol, A wins, B loses:  A +12, B -12, C 0, D 0.
//   Both win: A +8, B +8, C -8, D -8.   Both lose: A -8, B -8, C +8, D +8.
function roundPoints(round, nPlayers = 4) {
  const x = roundValue(round);
  if (round.multi) {
    const seated = round.seated || [0, 1, 2, 3];
    const pts = new Array(nPlayers).fill(0);
    round.callers.forEach(c => {
      const sign = round.winners.includes(c) ? 1 : -1;
      seated.forEach(j => {
        if (j === c || (sign < 0 && round.winners.includes(j))) return; // already paid to that winner
        pts[c] += sign * x; pts[j] -= sign * x;
      });
    });
    return pts.map(p => p + 0);
  }
  const sign = callerWon(round) ? 1 : -1;
  const solo = round.callers.length === 1;
  const seated = round.seated || [0, 1, 2, 3];
  const pts = new Array(nPlayers).fill(0);
  seated.forEach(i => {
    pts[i] = round.callers.includes(i) ? sign * x * (solo ? 3 : 1) : -sign * x;
  });
  return pts.map(p => p + 0); // avoid -0
}

if (typeof module !== 'undefined') {
  module.exports = { GAME_TYPES, BIDS, gameType, tableValue, callerWon, roundValue, roundPoints };
}
