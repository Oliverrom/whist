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
// A group can allow bids under 7 (rules.minBid, 1-7). Bids 1-6 have their own points (rules.low),
// which start out the same as a bid of 7.
const LOW_BIDS = [1, 2, 3, 4, 5, 6];
const bidsOf = rules => { const m = normRules(rules).minBid; return Array.from({ length: 14 - m }, (_, k) => m + k); };

// ---------- A group's own rules ----------
// Each group can choose which games it plays and set its own points. A game keeps a copy of the
// rules it was started with (game.rules), so changing the group's table never changes old games.
// Games without rules were played with the standard table below.
const TABLE_GAMES = ['alm', 'halve', 'vip1', 'vip2', 'vip3'];
const DEFAULT_RULES = {
  games: GAME_TYPES.map(t => t.id),
  base: { alm: TABLE_BASE.alm, halve: TABLE_BASE.vip1, vip1: TABLE_BASE.vip1, vip2: TABLE_BASE.vip2, vip3: TABLE_BASE.vip3 },
  step: { alm: TABLE_STEP.alm, halve: TABLE_STEP.vip1, vip1: TABLE_STEP.vip1, vip2: TABLE_STEP.vip2, vip3: TABLE_STEP.vip3 },
  fixed: Object.fromEntries(GAME_TYPES.filter(t => !t.table).map(t => [t.id, t.fixed])),
  minBid: 7,        // lowest bid allowed (1-7); bids under 7 use low[]
  clubs: true,      // klør as trump doubles stik games
  max: MAX_LOSS,    // most a player wins/loses per opponent in one round (0 = no limit)
  buyIn: 75,        // kr per game
  perPoint: 1,      // kr per minus point (pot) or per point (between)
  money: 'pot',     // 'pot' = stake + minus points into a shared pot, 'between' = players settle with each other, 'none' = points only
  currency: 'kr',   // shown after every amount
};
const MONEY_MODES = ['pot', 'between', 'none'];
// Starting points for a group's rules. Each is the standard rules with a few things changed.
const RULE_PRESETS = [
  { id: 'classic', name: 'Fælleskasse', desc: 'Alle spil, indskud til fælleskassen + 1 pr. minuspoint', set: {} },
  { id: 'between', name: 'Mellem spillerne', desc: 'Alle spil, I afregner direkte med hinanden: 1 pr. point', set: { money: 'between', perPoint: 1, buyIn: 0 } },
  { id: 'points', name: 'Kun point', desc: 'Alle spil, ingen penge – kun stillingen tæller', set: { money: 'none', buyIn: 0 } },
];
const presetRules = id => Object.assign(JSON.parse(JSON.stringify(DEFAULT_RULES)), JSON.parse(JSON.stringify((RULE_PRESETS.find(p => p.id === id) || RULE_PRESETS[0]).set)));
// Fills in anything missing from the standard rules (older or partial rule sets).
const ruleCache = new WeakMap();
function normRules(r) {
  if (!r) return DEFAULT_RULES;
  if (ruleCache.has(r)) return ruleCache.get(r);
  const num = (v, d) => (v === '' || v === null || v === undefined || !Number.isFinite(+v) ? d : +v);
  const out = {
    games: Array.isArray(r.games) ? DEFAULT_RULES.games.filter(id => r.games.includes(id)) : DEFAULT_RULES.games.slice(),
    base: {}, step: {}, fixed: {}, low: {},
    minBid: Math.min(7, Math.max(1, Math.round(num(r.minBid, 7)))),
    clubs: r.clubs === undefined ? true : !!r.clubs,
    max: num(r.max, DEFAULT_RULES.max), buyIn: num(r.buyIn, DEFAULT_RULES.buyIn), perPoint: num(r.perPoint, DEFAULT_RULES.perPoint),
    money: MONEY_MODES.includes(r.money) ? r.money : 'pot',
    currency: typeof r.currency === 'string' && r.currency.trim() ? r.currency.trim().slice(0, 4) : 'kr',
  };
  TABLE_GAMES.forEach(id => {
    const b = (r.base || {})[id] || [];
    out.base[id] = DEFAULT_RULES.base[id].map((d, k) => num(b[k], d));
    out.step[id] = num((r.step || {})[id], DEFAULT_RULES.step[id]);
    const lo = (r.low || {})[id] || [];
    out.low[id] = LOW_BIDS.map((_, k) => num(lo[k], out.base[id][0]));
  });
  Object.keys(DEFAULT_RULES.fixed).forEach(id => { out.fixed[id] = num((r.fixed || {})[id], DEFAULT_RULES.fixed[id]); });
  if (!out.games.length) out.games = DEFAULT_RULES.games.slice();
  ruleCache.set(r, out);
  return out;
}
const ruleCap = R => (R.max > 0 ? R.max : Infinity);

function gameType(id) {
  return GAME_TYPES.find(g => g.id === id);
}

// Value from the table for a given stik game, bid (7-13) and stik taken (0-13).
function tableValue(type, bid, stik, rules) {
  const R = normRules(rules);
  const id = TABLE_GAMES.includes(type) ? type : (gameType(type) || {}).row;
  const base = bid >= 7 ? R.base[id][bid - 7] : R.low[id][bid - 1];
  const step = R.step[id];
  if (stik >= bid) return base + step * (stik - bid); // won: no limit
  return Math.min(base + step * (bid - 1 - stik), ruleCap(R)); // lost: max 50 (standard)
}

// Did the calling side win?
function callerWon(round) {
  if (round.multi) return round.winners.length > 0;
  return gameType(round.type).table ? round.stik >= round.bid : !!round.won;
}

// Value per opponent for the round (before ×3 for playing alone), max 50.
// Clubs (klør) as trump doubles the value of Alm., Halve and all VIP games.
function roundValue(round, rules) {
  const R = normRules(rules);
  const g = gameType(round.type);
  const v = g.table ? tableValue(round.type, round.bid, round.stik, R) * (g.trump && round.clubs && R.clubs ? 2 : 1) : R.fixed[round.type];
  return Math.min(v, ruleCap(R));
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
function roundPoints(round, nPlayers = 4, rules) {
  const x = roundValue(round, rules);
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
  module.exports = { GAME_TYPES, BIDS, LOW_BIDS, bidsOf, DEFAULT_RULES, normRules, gameType, tableValue, callerWon, roundValue, roundPoints };
}
