// Archetypes, streaks and the leaderboard.
// Uses helpers from app.js / scoring.js (loadGames, ranking, seatedOf, totals, esc, fmt, cls, gameType, callerWon),
// which exist by the time any of these functions are called.

const playerKey = name => name.trim().toLowerCase();
const pct = (a, b) => (b ? Math.round((100 * a) / b) : 0);
const dec = x => x.toFixed(1).replace('.', ',');

// ---------- Archetypes ----------
// Each archetype goes to the one player who leads its metric (ties are broken by `tie`; a remaining tie gives nobody).
// value: the number compared, ok: who qualifies, low: lowest value wins.
const avgBid = s => s.bidSum / s.bidCount;
// How unpredictable someone's bidding is: spread of their bids (standard deviation, in stik)
// plus a bit for every different kind of game they've called.
const bidSpread = s => (s.bidCount ? Math.sqrt(Math.max(0, s.bidSq / s.bidCount - (s.bidSum / s.bidCount) ** 2)) : 0);
const wildness = s => bidSpread(s) + 0.35 * (s.typeCount || 0);
const ARCHETYPES = [
  { id: 'high', emoji: '🎩', name: 'Storspilleren', desc: 'Melder flest stik i snit',
    value: avgBid, ok: s => s.bidCount >= 4, tie: s => s.callWins },
  { id: 'joker', emoji: '🃏', name: 'Uforudsigelige', desc: 'Melder vildt forskelligt og skifter spil hele tiden',
    value: wildness, ok: s => s.bidCount >= 5, tie: s => s.typeCount },
  { id: 'sly', emoji: '🧐', name: 'Den Snu', desc: 'Melder lavt, men ender med mange stik',
    value: s => s.over, ok: s => s.over >= 4, tie: s => s.over / s.bidCount },
  { id: 'comeback', emoji: '👑', name: 'Comeback-kongen', desc: 'Ligger sidst undervejs, men ender i plus',
    value: s => s.comebacks, ok: s => s.comebacks >= 1, tie: s => s.pts },
  { id: 'gambler', emoji: '🎲', name: 'Gambleren', desc: 'Går oftest alene 1 mod 3',
    value: s => s.solo, ok: s => s.solo >= 3, tie: s => s.soloWins },
  { id: 'clown', emoji: '🤡', name: 'Klovnen', desc: 'Taber flest af sine egne meldinger',
    value: s => s.lostCalls, ok: s => s.lostCalls >= 3, tie: s => s.lostCalls / s.calls },
  { id: 'lucky', emoji: '🍀', name: 'Den Heldige', desc: 'Får præcis de stik der er meldt',
    value: s => s.exact, ok: s => s.exact >= 3, tie: s => s.exact / s.bidCount },
  { id: 'ghost', emoji: '👻', name: 'Spøgelset', desc: 'Kommer aldrig med den højeste melding',
    value: s => s.calls / s.rounds, ok: s => s.rounds >= 10, low: true, tie: s => s.rounds },
  { id: 'fox', emoji: '🦊', name: 'Ræven', desc: 'Vinder mest som makker',
    value: s => s.partnerWins, ok: s => s.partnerWins >= 3, tie: s => s.partnerWins / s.partner },
  { id: 'magnet', emoji: '🧲', name: 'Magneten', desc: 'Bliver oftest valgt som makker',
    value: s => s.partner, ok: s => s.partner >= 4, tie: s => s.partnerWins },
  { id: 'wall', emoji: '🛡️', name: 'Muren', desc: 'Vinder oftest som modspiller',
    value: s => s.defWins, ok: s => s.defWins >= 5, tie: s => s.defWins / s.defRounds },
  { id: 'snake', emoji: '🐍', name: 'Slangen', desc: 'Knækker flest store meldinger',
    value: s => s.bigBreaks, ok: s => s.bigBreaks >= 3, tie: s => s.defWins },
];

// Who bid, who was partner, who defended. Rounds saved before the bidder was recorded
// have no partner info: then every caller counts as bidder.
function roundRoles(r) {
  const seated = seatedOf(r);
  let bidders = r.callers.slice(), partners = [];
  if (r.multi) return { bidders, partners, defenders: seated.filter(i => !r.callers.includes(i)) }; // all on sol, each alone
  if (r.bidder != null && r.callers.includes(r.bidder)) {
    bidders = [r.bidder];
    partners = r.callers.filter(i => i !== r.bidder);
  }
  return { bidders, partners, defenders: seated.filter(i => !r.callers.includes(i)) };
}

function emptyStats(name) {
  return {
    name, pts: 0, games: 0, gameWins: 0, rounds: 0, roundWins: 0,
    calls: 0, callWins: 0, lostCalls: 0, bidSum: 0, bidCount: 0, exact: 0, over: 0, solo: 0, soloWins: 0,
    partner: 0, partnerWins: 0, defRounds: 0, defWins: 0, bigBreaks: 0,
    best: 0, worst: 0, hot: 0, cold: 0,
    bidSq: 0, typeCount: 0, types: {}, comebacks: 0, solCalls: 0, solWins: 0, maxBidWon: 0, clubsWins: 0, aloneWins: 0,
    roundLosses: 0, roundPts: 0, callPts: 0, placeSum: 0, placeGames: 0,
  };
}

// Adds one game's rounds into stats. keyOf(i) -> the stats object for player i.
function addGame(g, statOf) {
  const run = g.players.map(() => 0); // streaks reset per game
  const total = g.players.map(() => 0); // running score, to spot comebacks
  const wasLast = g.players.map(() => false);
  g.rounds.forEach((r, k) => {
    const gt = gameType(r.type);
    const won = callerWon(r);
    const big = !gt.table || r.type !== 'alm' || r.bid >= 10;
    const { bidders, partners, defenders } = roundRoles(r);
    seatedOf(r).forEach(i => {
      const s = statOf(i);
      const p = r.points[i];
      s.pts += p; s.roundPts += p; s.rounds++;
      if (p > 0) { s.roundWins++; run[i] = run[i] > 0 ? run[i] + 1 : 1; }
      else if (p < 0) { s.roundLosses++; run[i] = run[i] < 0 ? run[i] - 1 : -1; }
      s.hot = Math.max(s.hot, run[i]);
      s.cold = Math.max(s.cold, -run[i]);
      s.best = Math.max(s.best, p);
      s.worst = Math.min(s.worst, p);
      total[i] += p;
    });
    // from the 5th round on: who is alone at the bottom (and below zero)?
    if (k >= 4) {
      const low = Math.min(...total);
      if (low < 0 && total.filter(x => x === low).length === 1) wasLast[total.indexOf(low)] = true;
    }
    bidders.forEach(i => {
      const s = statOf(i);
      const won = r.multi ? r.winners.includes(i) : callerWon(r);
      s.calls++; s.callPts += r.points[i];
      if (won) s.callWins++; else s.lostCalls++;
      if (gt.table) {
        s.bidSum += r.bid; s.bidCount++; s.bidSq += r.bid * r.bid;
        if (r.stik === r.bid) s.exact++;
        if (r.stik > r.bid) s.over += r.stik - r.bid; // extra stik over the bid
        if (won) s.maxBidWon = Math.max(s.maxBidWon, r.bid);
        if (won && r.clubs) s.clubsWins++;                   // won with clubs as trumps
        if (won && r.callers.length === 1) s.aloneWins++;   // won alone, 1 against 3
      }
      if (r.callers.length === 1 || r.multi) { s.solo++; if (won) s.soloWins++; }
      if (!gt.table) { s.solCalls++; if (won) s.solWins++; }
      if (!s.types[r.type]) { s.types[r.type] = true; s.typeCount++; }
    });
    partners.forEach(i => { const s = statOf(i); s.partner++; if (won) s.partnerWins++; });
    defenders.forEach(i => {
      const s = statOf(i);
      s.defRounds++;
      if (!won) { s.defWins++; if (big) s.bigBreaks++; }
    });
  });
  // comeback: was last at some point, but ends the game (or stands now) in plus
  g.players.forEach((_, i) => { if (wasLast[i] && total[i] > 0) statOf(i).comebacks++; });
  return run; // current streak per player at the end of the game
}

// Assigns archetypes one-to-one: each archetype goes to at most one person, and each person
// gets at most one archetype. Repeatedly picks the archetype whose leader is furthest ahead of
// the runner-up, gives it to that leader, and takes both out of the running.
// Returns Map(stats -> [archetype]) (a list with 0 or 1 entries).
// locked: Map(stats -> archetypes) that are kept as they are (players sitting over this round).
const MIN_ARCH_ROUNDS = 8;
function assignArchetypes(statsList, locked = new Map()) {
  const out = new Map(statsList.map(s => [s, locked.get(s) || []]));
  // nobody gets an archetype before they have played MIN_ARCH_ROUNDS rounds in the game
  let free = statsList.filter(s => !locked.has(s) && s.rounds >= MIN_ARCH_ROUNDS);
  const taken = [...locked.values()].flat();
  let open = ARCHETYPES.filter(a => !taken.includes(a));
  while (open.length && free.length) {
    let pick = null;
    open.forEach(a => {
      const v = s => (a.low ? -a.value(s) : a.value(s));
      const c = free.filter(s => a.ok(s));
      if (!c.length) return;
      c.sort((x, y) => v(y) - v(x) || (a.tie ? a.tie(y) - a.tie(x) : 0));
      const top = c[0], second = c[1];
      if (a.id === 'high' && !second) return; // needs someone to compare with
      if (second && v(second) === v(top) && (!a.tie || a.tie(second) === a.tie(top))) return; // exact tie
      const margin = second ? (v(top) - v(second)) / (Math.abs(v(top)) + Math.abs(v(second)) || 1) : 1;
      if (!pick || margin > pick.margin) pick = { a, s: top, margin };
    });
    if (!pick) break;
    out.get(pick.s).push(pick.a);
    free = free.filter(s => s !== pick.s);
    open = open.filter(a => a !== pick.a);
  }
  return out;
}

// ---------- Leaderboard: the archetypes that fit each player's style best ----------
// Style measures as rates, so players with many and few games can be compared.
// min = enough data to say anything about that player.
const div = (a, b) => (b ? a / b : 0);
const STYLE = {
  high:    { rate: s => div(s.bidSum, s.bidCount),     min: s => s.bidCount >= 2 },
  joker:   { rate: wildness,                            min: s => s.bidCount >= 3 },
  sly:     { rate: s => div(s.over, s.bidCount),       min: s => s.bidCount >= 2 && s.over >= 1 },
  comeback:{ rate: s => div(s.comebacks, s.games),     min: s => s.games >= 2 && s.comebacks >= 1 },
  gambler: { rate: s => div(s.solo, s.calls),          min: s => s.calls >= 2 && s.solo >= 1 },
  clown:   { rate: s => div(s.lostCalls, s.calls),     min: s => s.calls >= 2 && s.lostCalls >= 1 },
  lucky:   { rate: s => div(s.exact, s.bidCount),      min: s => s.bidCount >= 2 && s.exact >= 1 },
  ghost:   { rate: s => 1 - div(s.calls, s.rounds),    min: s => s.rounds >= 5 },
  fox:     { rate: s => div(s.partnerWins, s.rounds),  min: s => s.rounds >= 3 && s.partnerWins >= 1 },
  magnet:  { rate: s => div(s.partner, s.rounds),      min: s => s.rounds >= 3 && s.partner >= 1 },
  wall:    { rate: s => div(s.defWins, s.defRounds),   min: s => s.defRounds >= 3 && s.defWins >= 1 },
  snake:   { rate: s => div(s.bigBreaks, s.defRounds), min: s => s.defRounds >= 3 && s.bigBreaks >= 1 },
};
// For each player: up to 3 archetypes where they stand out most above the group average
// (measured in standard deviations). Returns Map(stats -> [archetype, ...]).
const MIN_STYLE_ROUNDS = 20;
function styleArchetypes(players, max = 3) {
  // Only players with enough rounds, compared with at least 3 such players, and only when they clearly stand out.
  const pop = players.filter(p => p.rounds >= MIN_STYLE_ROUNDS);
  const out = new Map(players.map(p => [p, []]));
  if (pop.length < 3) return out;
  const fits = new Map(players.map(p => [p, []]));
  ARCHETYPES.forEach(a => {
    const st = STYLE[a.id];
    const vals = pop.map(st.rate);
    const mean = vals.reduce((x, y) => x + y, 0) / vals.length;
    const sd = Math.sqrt(vals.reduce((x, y) => x + (y - mean) ** 2, 0) / vals.length);
    if (sd < 1e-9) return;
    players.forEach(p => {
      if (p.rounds < MIN_STYLE_ROUNDS || !st.min(p)) return;
      const z = (st.rate(p) - mean) / sd;
      if (z > 0.5) fits.get(p).push({ a, z });
    });
  });
  fits.forEach((list, p) => out.set(p, list.sort((x, y) => y.z - x.z).slice(0, max).map(x => x.a)));
  return out;
}

// Streak shown on a seat. In a row: 2 = level 1, 3-4 = level 2, 5+ = level 3.
// Hot: warm → a little fire → burning.  Cold: cold → snow → ice block.
function streakInfo(n) {
  const a = Math.abs(n);
  if (a < 2) return null;
  const level = a >= 5 ? 3 : a >= 3 ? 2 : 1;
  if (n > 0) return { kind: 'hot', level, n: a, icon: ['♨️', '🔥', '🔥🔥'][level - 1] };
  return { kind: 'cold', level, n: a, icon: ['🥶', '🌨️', '🧊'][level - 1] };
}

// ---------- Live info for one game (seats on the game screen) ----------
function gameLive(g) {
  const stats = g.players.map(p => emptyStats(p));
  const run = addGame(g, i => stats[i]);
  let arch;
  if (g.players.length > 4 && g.rounds.length) {
    // Replay round by round: a player who sits over a round can't gain (or lose) an archetype in it.
    let prev = null;
    for (let k = 1; k <= g.rounds.length; k++) {
      const st = g.players.map(p => emptyStats(p));
      addGame({ ...g, rounds: g.rounds.slice(0, k) }, i => st[i]);
      const seated = seatedOf(g.rounds[k - 1]);
      const locked = new Map();
      if (prev) st.forEach((s, i) => { if (!seated.includes(i)) locked.set(s, prev[i]); });
      const map = assignArchetypes(st, locked);
      prev = st.map(s => map.get(s));
    }
    arch = prev;
  } else {
    const map = assignArchetypes(stats);
    arch = stats.map(s => map.get(s));
  }
  return {
    stats,
    run,
    archetypes: arch,
    streakLevel: run.map(streakInfo),
  };
}

// ---------- Group stats (Leaderboard) ----------
// A season is a series of games. The money is only settled when the season is ended ("Afslut sæson"):
// then the standings, podium and awards are saved in group.seasons and a new season starts
// (group.seasonStart). Stats can be seen per season and for all seasons together.
// For every finished game each player pays 75 kr + their negative score; a group member who
// wasn't in it is charged the average of what the players paid.
function seasonList(group) {
  const list = (group.seasons || []).map((x, k) => ({ key: 's' + k, no: k + 1, from: x.from || 0, to: x.to, saved: x }));
  list.push({ key: 'now', no: list.length + 1, from: group.seasonStart || 0, to: Infinity, current: true });
  return list;
}

function allStats(group, from = 0, to = Infinity) {
  const games = loadGames().filter(g => g.groupId === group.id && g.createdAt >= from && g.createdAt < to)
    .sort((a, b) => a.createdAt - b.createdAt);
  const P = new Map();
  const get = name => {
    const k = playerKey(name);
    if (!P.has(k)) P.set(k, Object.assign(emptyStats(name.trim()), {
      paid: 0, paidGames: 0, absent: 0, moneyPts: 0, finished: 0, gameLosses: 0,
    }));
    return P.get(k);
  };
  group.members.forEach(m => get(m));
  games.forEach(g => {
    g.players.forEach(p => get(p).games++);
    addGame(g, i => get(g.players[i]));
    if (g.finalScores) g.players.forEach((p, i) => { get(p).pts += g.finalScores[i]; }); // entered result: points only
    if (!g.endedAt || (!g.rounds.length && !g.finalScores)) return;
    const rk = ranking(g);
    rk.filter(x => x.place === 1).forEach(x => get(x.name).gameWins++);
    rk.forEach(x => { const s = get(x.name); s.placeSum += x.place; s.placeGames++; });
    const lastPlace = Math.max(...rk.map(x => x.place));
    if (lastPlace > 1) rk.filter(x => x.place === lastPlace).forEach(x => get(x.name).gameLosses++); // ended last
    // members who weren't in this game – but only if they were in the group when it was played
    const since = m => (group.memberSince || {})[m] || 0;
    const absentees = group.members.filter(m => !g.players.some(p => sameName(p, m)) && since(m) <= g.createdAt);
    const t = totals(g);
    const pay = t.map(x => payment(x, g.rules));
    g.players.forEach((p, i) => { const x = get(p); x.finished++; x.paid += pay[i]; x.paidGames++; x.moneyPts += t[i]; });
    const avg = pay.reduce((a, b) => a + b, 0) / pay.length;
    absentees.forEach(m => { const x = get(m); x.paid += avg; x.absent++; });
  });
  return { players: [...P.values()], games };
}

const shortDate = ts => new Date(ts).toLocaleDateString('da-DK', { day: 'numeric', month: 'short', year: 'numeric' });

// The money table for a list of players (current season or a saved one). rules: the group's rules,
// which say whether the group plays into a pot, settles between players, or plays for points only.
function standingsTable(rows, rules) {
  const R = normRules(rules), mode = R.money;
  const absentNote = p => p.absent ? `<small class="absent" title="${p.absent} spil uden ${esc(p.name)}${mode === 'pot' ? ' – betaler gennemsnittet' : ''}">+${p.absent}</small>` : '';
  if (mode === 'none') {
    const sorted = rows.slice().sort((a, b) => b.pts - a.pts);
    const place = p => 1 + sorted.filter(x => x.pts > p.pts).length;
    return `<div class="table-wrap"><table class="score board">
      <tr><th class="rank">#</th><th class="pname-col">Spiller</th><th>Point</th><th>Spil</th></tr>
      ${sorted.map(p => `<tr><td class="rank">${place(p)}</td><td class="pname-col">${esc(p.name)}</td>
        <td class="${cls(p.pts)}"><b>${fmt(p.pts)}</b></td><td>${p.games}${absentNote(p)}</td></tr>`).join('')}
    </table></div>`;
  }
  if (mode === 'between') {
    const sorted = rows.slice().sort((a, b) => a.paid - b.paid || b.pts - a.pts);
    const net = p => -p.paid; // plus = receives
    const place = p => 1 + sorted.filter(x => net(x) > net(p) + 0.004).length;
    return `<div class="table-wrap"><table class="score board">
      <tr><th class="rank">#</th><th class="pname-col">Spiller</th><th>${esc(R.currency)}</th><th>Point</th><th>Spil</th></tr>
      ${sorted.map(p => `<tr><td class="rank">${place(p)}</td><td class="pname-col">${esc(p.name)}</td>
        <td class="${cls(net(p))}"><b>${net(p) > 0 ? '+' : net(p) < 0 ? '−' : ''}${kr(Math.abs(net(p)), R)}</b></td>
        <td class="${cls(p.pts)}">${fmt(p.pts)}</td><td>${p.games}${absentNote(p)}</td></tr>`).join('')}
    </table></div>
    <h3 class="tr-title">Hvem betaler hvem</h3>
    ${transfersHtml(settleUp(rows.map(p => ({ name: p.name, pay: p.paid }))), R) || '<p class="hint">Alle går lige op.</p>'}`;
  }
  const sorted = rows.slice().sort((a, b) => b.paid - a.paid || a.pts - b.pts);
  const better = (x, p) => Math.round(x.paid) > Math.round(p.paid) || (Math.round(x.paid) === Math.round(p.paid) && x.pts < p.pts);
  const place = p => 1 + sorted.filter(x => better(x, p)).length;
  return `<div class="table-wrap"><table class="score board">
    <tr><th class="rank">#</th><th class="pname-col">Spiller</th><th>${esc(R.currency)}</th><th>Point</th><th>Spil</th></tr>
    ${sorted.map(p => `<tr>
      <td class="rank">${place(p)}</td>
      <td class="pname-col">${esc(p.name)}</td>
      <td><b>${kr(p.paid, R)}</b></td>
      <td class="${cls(p.pts)}">${fmt(p.pts)}</td>
      <td>${p.games}${absentNote(p)}</td>
    </tr>`).join('')}
    <tr class="total"><td></td><td class="pname-col">I alt</td><td><b>${kr(sorted.reduce((s, p) => s + Math.round(p.paid), 0), R)}</b></td><td>${fmt(sorted.reduce((s, p) => s + p.pts, 0))}</td><td></td></tr>
  </table></div>`;
}
// How a season was settled: saved on the season itself, so changing the rules later never rewrites it.
const seasonRules = (season, group) => season && season.money ? { money: season.money, currency: season.currency } : group && group.rules;
const settleTitle = (rules, word = 'afregning') => normRules(rules).money === 'none' ? word.replace('afregning', 'stilling').replace('Afregning', 'Stilling') : word;
const moneyRows = players => players.filter(p => p.paidGames > 0 || p.absent > 0)
  .map(p => ({ name: p.name, paid: Math.round(p.paid), pts: p.moneyPts, games: p.paidGames, absent: p.absent }));

// ---------- Records ----------
function recordsHtml(games, players) {
  const done = games.filter(g => g.endedAt && (g.rounds.length || g.finalScores));
  let hi = null, lo = null, big = null;
  done.forEach(g => totals(g).forEach((v, i) => {
    if (!hi || v > hi.v) hi = { v, name: g.players[i], at: g.createdAt };
    if (!lo || v < lo.v) lo = { v, name: g.players[i], at: g.createdAt };
  }));
  games.forEach(g => g.rounds.forEach(r => r.points.forEach((v, i) => {
    if (seatedOf(r).includes(i) && (!big || v > big.v)) big = { v, name: g.players[i], at: g.createdAt, label: roundLabel(r) };
  })));
  const top = (key, min = 1) => {
    const p = players.filter(x => x[key] >= min).sort((a, b) => b[key] - a[key])[0];
    return p ? { v: p[key], name: p.name } : null;
  };
  const hot = top('hot', 2), cold = top('cold', 2);
  // Share of games / rounds won or lost. Everyone who shares the best share is shown.
  // Only players with a fair amount played count (3 games / 20 rounds, or less while the group is new).
  const share = (part, whole, unit, minWanted) => {
    const most = Math.max(0, ...players.map(p => p[whole]));
    const min = Math.max(1, Math.min(minWanted, Math.ceil(most / 2)));
    const c = players.filter(p => p[whole] >= min && p[part] > 0);
    if (!c.length) return null;
    const rate = p => p[part] / p[whole];
    const best = Math.max(...c.map(rate));
    const tied = c.filter(p => Math.abs(rate(p) - best) < 1e-9);
    const same = tied.every(p => p[whole] === tied[0][whole]);
    return { v: `${pct(tied[0][part], tied[0][whole])}%`, name: tied.map(p => p.name).join(' & '),
      sub: same ? `${tied[0][part]} af ${tied[0][whole]} ${unit}` : `min. ${min} ${unit}` };
  };
  const wins = share('gameWins', 'finished', 'spil', 3), losses = share('gameLosses', 'finished', 'spil', 3);
  const rWins = share('roundWins', 'rounds', 'runder', 20), rLosses = share('roundLosses', 'rounds', 'runder', 20);
  const items = [
    hi && { icon: '🏆', title: 'Højeste score i ét spil', v: fmt(hi.v), name: hi.name, sub: shortDate(hi.at) },
    lo && lo.v < 0 && { icon: '🕳️', title: 'Laveste score i ét spil', v: fmt(lo.v), name: lo.name, sub: shortDate(lo.at) },
    big && big.v > 0 && { icon: '💥', title: 'Største enkeltrunde', v: fmt(big.v), name: big.name, sub: big.label },
    hot && { icon: '🔥', title: 'Længste vinderstime', v: `${hot.v} i træk`, name: hot.name },
    cold && { icon: '🧊', title: 'Længste taberstime', v: `${cold.v} i træk`, name: cold.name },
    wins && { icon: '🥇', title: 'Flest vundne spil', v: wins.v, name: wins.name, sub: wins.sub },
    losses && { icon: '🪦', title: 'Flest tabte spil', v: losses.v, name: losses.name, sub: losses.sub },
    rWins && { icon: '✅', title: 'Flest vundne runder', v: rWins.v, name: rWins.name, sub: rWins.sub },
    rLosses && { icon: '❌', title: 'Flest tabte runder', v: rLosses.v, name: rLosses.name, sub: rLosses.sub },
  ].filter(Boolean);
  if (!items.length) return '<p class="hint">Rekorder vises, når der er spillet nogle runder.</p>';
  return honorList(items.map(x => ({ icon: x.icon, title: x.title, value: x.v, who: x.name, sub: x.sub })));
}

// One clean list row per record/award: icon · title · who (+ detail) · value
function honorList(items) {
  return `<div class="honors">${items.map(x => `<div class="honor">
    <span class="hn-icon">${emblem(x.icon)}</span>
    <span class="hn-text"><span class="hn-title">${x.title}</span>
      <span class="hn-who"><b>${esc(x.who)}</b>${x.sub ? ` · ${esc(String(x.sub))}` : ''}</span></span>
    <span class="hn-val">${esc(String(x.value))}</span>
  </div>`).join('')}</div>`;
}
const awardList = awards => honorList(awards.map(a => ({ icon: a.icon, title: a.title, value: a.value, who: a.name })));

// ---------- Head-to-head ----------
function h2hStats(games, a, b) {
  const r = { games: 0, aAbove: 0, bAbove: 0, together: 0, togetherWon: 0, against: 0, aBeat: 0, bBeat: 0 };
  games.forEach(g => {
    const ia = g.players.findIndex(p => sameName(p, a)), ib = g.players.findIndex(p => sameName(p, b));
    if (ia < 0 || ib < 0) return;
    if (g.endedAt && (g.rounds.length || g.finalScores)) {
      const t = totals(g);
      r.games++;
      if (t[ia] > t[ib]) r.aAbove++; else if (t[ib] > t[ia]) r.bAbove++;
    }
    g.rounds.forEach(x => {
      const seated = seatedOf(x);
      if (!seated.includes(ia) || !seated.includes(ib)) return;
      const ca = x.callers.includes(ia), cb = x.callers.includes(ib);
      if (ca && cb) { if (!x.multi) { r.together++; if (callerWon(x)) r.togetherWon++; } return; }
      if (ca === cb) return; // both defended
      const caller = ca ? ia : ib;
      const won = x.multi ? x.winners.includes(caller) : callerWon(x);
      r.against++;
      if (ca ? won : !won) r.aBeat++; else r.bBeat++;
    });
  });
  return r;
}
function h2hHtml(games, a, b) {
  if (!a || !b || sameName(a, b)) return '<p class="hint">Vælg to forskellige spillere.</p>';
  const r = h2hStats(games, a, b);
  if (!r.games && !r.against && !r.together) return `<p class="hint">${esc(a)} og ${esc(b)} har ikke spillet sammen endnu.</p>`;
  return `${r.games ? `<div class="h2h-score"><span>${esc(a)}</span><b>${r.aAbove} – ${r.bAbove}</b><span>${esc(b)}</span></div>
    <p class="h2h-cap">bedst placeret i ${r.games} fælles spil</p>` : ''}
    <div class="h2h-rows">
      <div><span>Mod hinanden</span><b>${r.against ? `${esc(a)} ${r.aBeat} · ${esc(b)} ${r.bBeat}` : '–'}</b></div>
      <div><span>Som makkere</span><b>${r.together ? `${r.togetherWon} af ${r.together} vundet (${pct(r.togetherWon, r.together)}%)` : '–'}</b></div>
    </div>`;
}

// ---------- Season end: podium + awards ----------
function seasonAwards(players, rules) {
  const R = normRules(rules);
  const pick = (key, min, value, title, icon, desc) => {
    const p = players.filter(x => x[key] >= min).sort((a, b) => b[key] - a[key])[0];
    return p ? { icon, title, name: p.name, value: value(p), desc } : null;
  };
  const callers = players.filter(p => p.calls >= 5).map(p => Object.assign(p, { callPct: pct(p.callWins, p.calls) }));
  return [
    pick('comebacks', 1, p => `${p.comebacks} comeback${p.comebacks > 1 ? 's' : ''}`, 'Største comeback', '👑', 'Lå sidst, men endte i plus'),
    pick('solWins', 1, p => `${p.solWins} sol vundet`, 'Sol-mester', '☀️', 'Flest vundne sol-spil'),
    pick('hot', 3, p => `${p.hot} i træk`, 'Længste stime', '🔥', 'Flest vundne runder i træk'),
    (() => {
      const c = players.filter(p => p.finished >= 3 && p.gameWins > 0).sort((a, b) => b.gameWins / b.finished - a.gameWins / a.finished);
      return c.length ? { icon: '🥇', title: 'Flest sejre', name: c[0].name, value: `${pct(c[0].gameWins, c[0].finished)}% af spillene`, desc: 'Vandt den største andel af sine spil' } : null;
    })(),
    callers.length ? (x => ({ icon: '🎯', title: 'Skarpeste melder', name: x.name, value: `${x.callPct}% vundet`, desc: 'Bedst til at vinde sine meldinger' }))(callers.sort((a, b) => b.callPct - a.callPct)[0]) : null,
    R.money === 'pot' ? pick('paid', 1, p => kr(p.paid, R), 'Sæsonens sponsor', '💸', 'Har betalt mest i puljen') : null,
  ].filter(Boolean);
}
function seasonPodium(players) {
  return players.filter(p => p.finished > 0).sort((a, b) => b.moneyPts - a.moneyPts).slice(0, 3)
    .map(p => ({ name: p.name, pts: p.moneyPts }));
}
function showSeasonCeremony(season, no, group) {
  const SR = seasonRules(season, group);
  const pod = season.podium || [];
  const overlay = document.createElement('div');
  overlay.className = 'overlay season-overlay';
  overlay.innerHTML = `<div class="season-sheet">
    <div class="sc-kicker">Sæson ${no} er slut</div>
    <h1>Sæsonens vinder</h1>
    <p class="sub">${season.from ? shortDate(season.from) : 'Start'} – ${shortDate(season.to)} · ${season.games} spil</p>
    ${pod.length ? podiumHtml(pod.map((x, k) => ({ name: x.name, pts: x.pts, place: k + 1 }))) : ''}
    ${(season.awards || []).length ? `<h2>Kåringer</h2>${awardList(season.awards)}` : ''}
    <h2>${settleTitle(SR, 'Afregning')}</h2>
    ${standingsTable(season.standings || [], SR)}
    ${normRules(SR).money === 'pot' ? '<p class="hint">Beløb = indskud pr. spil plus minuspoint efter gruppens takster.</p>' : ''}
    <button class="primary" data-close>Luk</button>
  </div>`;
  overlay.addEventListener('click', e => { if (e.target === overlay || e.target.closest('[data-close]')) overlay.remove(); });
  document.body.appendChild(overlay);
  setTimeout(() => celebrate('season'), 500);
}

// What an archetype means, and how it is given on the leaderboard.
function archInfo(a, who) {
  const overlay = document.createElement('div');
  overlay.className = 'overlay';
  overlay.innerHTML = `<div class="card dialog arch-info">
    <div class="ai-emoji">${emblem(a.emoji)}</div>
    <h2>${esc(a.name)}</h2>
    <p class="ai-desc">${esc(a.desc)}</p>
    <p class="hint">${esc(who)} skiller sig mest ud fra gruppens gennemsnit her. På ranglisten kan man have op til 3 arketyper og dele dem med andre – inde i et spil har hver arketype kun én ejer.</p>
    <button class="primary" data-close>OK</button>
  </div>`;
  overlay.addEventListener('click', e => { if (e.target === overlay || e.target.closest('[data-close]')) overlay.remove(); });
  document.body.appendChild(overlay);
}

// ---------- Leaderboard screen ----------
const MIN_RANK_ROUNDS = 20;
const strength = p => (p.rounds ? p.roundPts / p.rounds : -Infinity); // Styrketal: points per round played
const avgPlace = p => (p.placeGames ? p.placeSum / p.placeGames : Infinity);
const fmtDec = x => { const r = Math.round(x * 10) / 10 || 0; return (r > 0 ? '+' : '') + dec(r); };
let statsScope = {}; // group id -> 'now' | 's0', 's1', … | 'all'
let h2hPick = {};
function viewStats(id) {
  const group = loadGroups().find(g => g.id === id) || activeGroup();
  if (!group) return go('#');
  setActiveGroup(group.id);
  const seasons = seasonList(group);
  const current = seasons[seasons.length - 1];
  const scopeKey = statsScope[group.id] && (statsScope[group.id] === 'all' || seasons.some(x => x.key === statsScope[group.id])) ? statsScope[group.id] : 'now';
  const scope = scopeKey === 'all' ? { key: 'all', from: 0, to: Infinity } : seasons.find(x => x.key === scopeKey);
  const { players, games } = allStats(group, scope.from, scope.to);
  const finishedGames = games.filter(g => g.endedAt && (g.rounds.length || g.finalScores)).length;
  const rows = moneyRows(players);
  // Player cards: everyone with a game in this scope
  // Ranked by Styrketal = points per round played (fair with sit-outs and different attendance).
  // Players with too few rounds come last, unranked.
  const ranked = p => p.rounds >= minRank;
  const listed = players.filter(p => p.rounds > 0 || p.finished > 0 || p.absent > 0);
  const minRank = Math.max(1, Math.min(MIN_RANK_ROUNDS, Math.ceil(Math.max(0, ...listed.map(p => p.rounds)) / 2)));
  const everyone = listed.sort((a, b) => (ranked(b) - ranked(a)) || (strength(b) - strength(a)) || (avgPlace(a) - avgPlace(b)));
  const arch = styleArchetypes(everyone.filter(p => p.rounds > 0));
  const scopeName = scope.key === 'all' ? 'alle sæsoner' : `sæson ${scope.no}`;
  const range = x => `${x.from ? shortDate(x.from) : 'start'} – ${x.current ? 'nu' : shortDate(x.to)}`;
  const names = everyone.filter(p => p.rounds > 0 || p.finished > 0).map(p => p.name);
  const pick = h2hPick[group.id] || {};
  const ha = names.find(n => pick.a && sameName(n, pick.a)) || names[0];
  const hb = names.find(n => pick.b && sameName(n, pick.b) && !sameName(n, ha)) || names.find(n => !sameName(n, ha));

  let money;
  if (scope.current) {
    money = `<h2>${settleTitle(group.rules, 'Foreløbig afregning')}</h2>
      ${rows.length ? standingsTable(rows, group.rules) : '<p class="hint">Ingen afsluttede spil i denne sæson endnu.</p>'}
      ${rows.length ? `<button class="primary" id="endseason">Afslut sæson ${scope.no} og afregn</button>` : ''}`;
  } else if (scope.saved) {
    const sv = scope.saved;
    money = `<h2>${settleTitle(seasonRules(sv, group), 'Afregning')}</h2>
      ${standingsTable(sv.standings || [], seasonRules(sv, group))}
      ${(sv.awards || []).length ? `<h2>Kåringer</h2>${awardList(sv.awards)}` : ''}
      ${sv.podium ? '<button id="replay">Se kåringen igen</button>' : ''}`;
  } else {
    money = `<h2>${settleTitle(group.rules, 'Samlet afregning')}</h2>
      ${rows.length ? standingsTable(rows, group.rules) : '<p class="hint">Ingen afsluttede spil endnu.</p>'}`;
  }

  app.innerHTML = `
    <h1>Rangliste</h1>
    <p class="sub">${esc(group.name)}</p>
    <div class="season-tabs">
      ${seasons.slice().reverse().map(x => `<button data-scope="${x.key}" class="${x.key === scope.key ? 'on' : ''}">Sæson ${x.no}</button>`).join('')}
      <button data-scope="all" class="${scope.key === 'all' ? 'on' : ''}">Alle sæsoner</button>
    </div>
    <div class="split">
      <div class="col">
        ${money}
        <h2>Rekorder</h2>
        ${recordsHtml(games, players)}
        ${names.length >= 2 ? `<h2>Indbyrdes opgør</h2>
          <div class="h2h">
            <div class="h2h-pick">
              <select id="h2ha">${names.map(n => `<option ${sameName(n, ha) ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select>
              <span>mod</span>
              <select id="h2hb">${names.map(n => `<option ${hb && sameName(n, hb) ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select>
            </div>
            ${h2hHtml(games, ha, hb)}
          </div>` : ''}
      </div>
      <div class="col">
        <h2>Spillere</h2>
        ${everyone.length ? `<p class="hint">Rangeret efter <b>styrketal</b> = point pr. runde man har spillet (min. ${minRank} runder). Så tæller det ikke, hvor mange runder man har siddet over eller været væk.</p>` : ''}
        ${everyone.map((p, idx) => {
          const a = arch.get(p) || [];
          const hot = streakInfo(p.hot);
          const st = p.rounds ? strength(p) : null;
          return `<div class="pcard">
            <div class="pcard-head">
              <span class="pcard-rank">${ranked(p) ? idx + 1 + '.' : '–'}</span>
              <span class="pcard-name">${esc(p.name)}</span>
              <span class="pcard-pts ${st === null ? '' : cls(Math.round(st * 10))}">${st === null ? '–' : fmtDec(st)}<small>${st === null ? 'kun indtastede spil' : ranked(p) ? 'pr. runde' : 'for få runder'}</small></span>
            </div>
            <div class="pcard-arch">${a.length
              ? a.map(x => `<button class="arch-chip tap" data-arch="${x.id}" data-who="${esc(p.name)}">${emblem(x.emoji)} ${x.name} <i>ⓘ</i></button>`).join('')
              : `<span class="arch-chip none">${p.rounds < MIN_STYLE_ROUNDS ? `Arketyper fra ${MIN_STYLE_ROUNDS} runder` : 'Skiller sig ikke ud endnu'}</span>`}</div>
            <div class="pcard-stats">
              <div><b>${p.finished}</b><span>spil</span></div>
              <div><b>${p.rounds}</b><span>runder</span></div>
              <div><b class="${cls(p.pts)}">${fmt(p.pts)}</b><span>point i alt</span></div>
              <div><b>${p.placeGames ? dec(avgPlace(p)) : '–'}</b><span>gns. placering</span></div>
              <div><b>${p.finished ? pct(p.gameWins, p.finished) + '%' : '–'}</b><span>spil vundet</span></div>
              <div><b>${p.calls ? pct(p.callWins, p.calls) + '%' : '–'}</b><span>meldinger vundet</span></div>
              <div><b>${p.defRounds ? pct(p.defWins, p.defRounds) + '%' : '–'}</b><span>vundet som modspiller</span></div>
              <div><b>${p.calls ? fmtDec(p.callPts / p.calls) : '–'}</b><span>point pr. melding</span></div>
              <div><b>${p.bidCount ? dec(avgBid(p)) : '–'}</b><span>melder i snit</span></div>
              <div><b>${p.hot}${hot ? ' ' + emblem(hot.icon) : ''}</b><span>bedste stime</span></div>
            </div>
          </div>`;
        }).join('') || '<p class="hint">Statistikken vises, når der er spillet nogle runder.</p>'}
        <button class="ghost" data-go="#group/${group.id}">Tilbage</button>
      </div>
    </div>
  `;
  app.querySelectorAll('[data-scope]').forEach(b => b.onclick = () => { statsScope[group.id] = b.dataset.scope; viewStats(group.id); });
  // Tap an archetype tag to read what it means
  app.querySelectorAll('[data-arch]').forEach(b => b.onclick = () => {
    const a = ARCHETYPES.find(x => x.id === b.dataset.arch);
    if (a) archInfo(a, b.dataset.who);
  });
  ['h2ha', 'h2hb'].forEach(sel => {
    const el = document.getElementById(sel);
    if (el) el.onchange = () => {
      h2hPick[group.id] = { a: document.getElementById('h2ha').value, b: document.getElementById('h2hb').value };
      viewStats(group.id);
    };
  });
  const replay = document.getElementById('replay');
  if (replay) replay.onclick = () => showSeasonCeremony(scope.saved, scope.no, group);
  const end = document.getElementById('endseason');
  if (end) end.onclick = () => askConfirm(
    `Afslut sæson ${scope.no} og afregn? Stillingen bliver endelig, sæsonen gemmes med alle sine spil og statistik, og sæson ${scope.no + 1} starter.`,
    () => {
      const now = Date.now();
      const g = loadGroups().find(x => x.id === group.id);
      const season = {
        from: scope.from || null, to: now, games: finishedGames,
        standings: rows,
        podium: seasonPodium(players),
        awards: seasonAwards(players, group.rules),
        money: normRules(group.rules).money, currency: normRules(group.rules).currency,
      };
      g.seasons = (g.seasons || []).concat([season]);
      g.seasonStart = now;
      updateGroup(g);
      statsScope[group.id] = 's' + (g.seasons.length - 1);
      viewStats(group.id);
      showSeasonCeremony(season, scope.no, group);
    }, 'Afslut og afregn');
}

// ---------- Personal trophies (profile) ----------
// value(me) is compared with goal; locked trophies show how far you are.
const TROPHIES = [
  { icon: '🃏', name: 'Første spil', desc: 'Spil et spil færdigt', value: s => s.finished, goal: 1 },
  { icon: '🎲', name: 'Stamgæst', desc: 'Spil 10 spil', value: s => s.finished, goal: 10 },
  { icon: '🏛️', name: 'Veteran', desc: 'Spil 50 spil', value: s => s.finished, goal: 50 },
  { icon: '🥇', name: 'Første sejr', desc: 'Vind et spil', value: s => s.gameWins, goal: 1 },
  { icon: '👑', name: 'Mester', desc: 'Vind 10 spil', value: s => s.gameWins, goal: 10 },
  { icon: '🔥', name: 'Varm hånd', desc: 'Vind 3 runder i træk', value: s => s.hot, goal: 3 },
  { icon: '☄️', name: 'Ustoppelig', desc: 'Vind 5 runder i træk', value: s => s.hot, goal: 5 },
  { icon: '☀️', name: 'Solskin', desc: 'Vind en sol', value: s => s.solWins, goal: 1 },
  { icon: '🌞', name: 'Solkonge', desc: 'Vind 10 sol', value: s => s.solWins, goal: 10 },
  { icon: '💪', name: 'Storspiller', desc: 'Vind en melding på 10 stik eller mere', value: s => s.maxBidWon >= 10 ? 1 : 0, goal: 1 },
  { icon: '🎯', name: 'Skarpskytte', desc: 'Få præcis det meldte 10 gange', value: s => s.exact, goal: 10 },
  { icon: '♣', name: 'Klør-konge', desc: 'Vind 3 meldinger med klør som trumf', value: s => s.clubsWins, goal: 3 },
  { icon: '🐺', name: 'Ensom ulv', desc: 'Gå alene 1 mod 3 og vind', value: s => s.aloneWins, goal: 1 },
  { icon: '🐺🐺', name: 'Enegænger', desc: 'Vind 5 gange alene 1 mod 3', value: s => s.aloneWins, goal: 5 },
  { icon: '🧗', name: 'Comeback', desc: 'Lig sidst og slut i plus', value: s => s.comebacks, goal: 1 },
  { icon: '🛡️', name: 'Bolværk', desc: 'Stop 25 meldinger som modspiller', value: s => s.defWins, goal: 25 },
  { icon: '💯', name: '100 runder', desc: 'Spil 100 runder', value: s => s.rounds, goal: 100 },
];
function trophiesHtml(me) {
  const list = TROPHIES.map(t => ({ ...t, v: Math.min(t.value(me) || 0, t.goal) }));
  const won = list.filter(t => t.v >= t.goal).length;
  // unlocked first, then the ones you are closest to
  list.sort((a, b) => (b.v >= b.goal) - (a.v >= a.goal) || b.v / b.goal - a.v / a.goal);
  return `<h2>Trofæer <span class="h2-count">${won} af ${list.length}</span></h2>
    <div class="trophies">${list.map(t => {
      const done = t.v >= t.goal;
      return `<div class="trophy-tile ${done ? 'won' : ''}">
        <span class="tt-icon">${emblem(t.icon)}</span>
        <b>${t.name}</b>
        <small>${t.desc}</small>
        ${done ? '' : `<span class="tt-bar"><i style="width:${Math.round((100 * t.v) / t.goal)}%"></i></span>${t.goal > 1 ? `<span class="tt-num">${t.v}/${t.goal}</span>` : ''}`}
      </div>`;
    }).join('')}</div>`;
}

// ---------- Personal stats (profile) ----------
// Which player am I in a game?
//  - group game: the name I picked for that group ("Hvem er du?" / profile), stored in group.claims[uid]
//  - own game: a player whose name matches my profile name or one of my group names
function myIndexIn(g, groups, uid, aliases) {
  if (g.private) return g.players.findIndex(p => aliases.some(a => sameName(a, p)));
  const grp = groups.find(x => x.id === g.groupId);
  const me = grp && grp.claims && grp.claims[uid];
  return me ? g.players.findIndex(p => sameName(p, me)) : -1;
}

function myStats(uid, profileName) {
  const groups = loadGroups();
  const aliases = [profileName].concat(groups.map(g => (g.claims || {})[uid])).filter(Boolean);
  const games = loadGames().slice().sort((a, b) => a.createdAt - b.createdAt);
  const me = Object.assign(emptyStats(profileName || 'Mig'), { finished: 0, paid: 0, own: 0, shared: 0 });
  const others = new Map(); // everyone I've played with, for comparing playing styles
  const perGroup = new Map();
  const dummy = () => emptyStats('');
  games.forEach(g => {
    const i = myIndexIn(g, groups, uid, aliases);
    if (i < 0) return;
    const statOf = j => {
      if (j === i) return me;
      const k = playerKey(g.players[j]);
      if (!others.has(k)) others.set(k, emptyStats(g.players[j]));
      return others.get(k);
    };
    addGame(g, statOf);
    me.games++;
    if (g.private) me.own++; else me.shared++;
    const t = totals(g);
    if (g.finalScores) me.pts += t[i]; // entered result: points only (rounds already counted by addGame)
    if (!g.endedAt || (!g.rounds.length && !g.finalScores)) return;
    me.finished++;
    if (ranking(g).some(x => x.i === i && x.place === 1)) me.gameWins++;
    if (!g.private) {
      const pay = payment(t[i], g.rules);
      me.paid += pay;
      const pg = perGroup.get(g.groupId) || { games: 0, pts: 0, paid: 0, wins: 0 };
      pg.games++; pg.pts += t[i]; pg.paid += pay;
      if (ranking(g).some(x => x.i === i && x.place === 1)) pg.wins++;
      perGroup.set(g.groupId, pg);
    }
  });
  const arch = styleArchetypes([me, ...others.values()]).get(me) || [];
  return { me, arch, perGroup, groups };
}
