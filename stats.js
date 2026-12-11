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
    value: avgBid, ok: s => s.bidCount >= 2, tie: s => s.callWins },
  { id: 'joker', emoji: '🃏', name: 'Den Uforudsigelige', desc: 'Melder vildt forskelligt og skifter spil hele tiden',
    value: wildness, ok: s => s.bidCount >= 3, tie: s => s.typeCount },
  { id: 'sly', emoji: '🧐', name: 'Den Snu', desc: 'Melder lavt, men ender med mange stik',
    value: s => s.over, ok: s => s.over >= 2, tie: s => s.over / s.bidCount },
  { id: 'comeback', emoji: '👑', name: 'Comeback-kongen', desc: 'Ligger sidst undervejs, men ender i plus',
    value: s => s.comebacks, ok: s => s.comebacks >= 1, tie: s => s.pts },
  { id: 'gambler', emoji: '🎲', name: 'Gambleren', desc: 'Går oftest alene 1 mod 3',
    value: s => s.solo, ok: s => s.solo >= 2, tie: s => s.soloWins },
  { id: 'clown', emoji: '🤡', name: 'Klovnen', desc: 'Taber flest af sine egne meldinger',
    value: s => s.lostCalls, ok: s => s.lostCalls >= 2, tie: s => s.lostCalls / s.calls },
  { id: 'lucky', emoji: '🍀', name: 'Den Heldige', desc: 'Får præcis de stik der er meldt',
    value: s => s.exact, ok: s => s.exact >= 2, tie: s => s.exact / s.bidCount },
  { id: 'ghost', emoji: '👻', name: 'Spøgelset', desc: 'Kommer aldrig med den højeste melding',
    value: s => s.calls / s.rounds, ok: s => s.rounds >= 5, low: true, tie: s => s.rounds },
  { id: 'fox', emoji: '🦊', name: 'Ræven', desc: 'Vinder mest som makker',
    value: s => s.partnerWins, ok: s => s.partnerWins >= 2, tie: s => s.partnerWins / s.partner },
  { id: 'magnet', emoji: '🧲', name: 'Magneten', desc: 'Bliver oftest valgt som makker',
    value: s => s.partner, ok: s => s.partner >= 2, tie: s => s.partnerWins },
  { id: 'wall', emoji: '🛡️', name: 'Muren', desc: 'Vinder oftest som modspiller',
    value: s => s.defWins, ok: s => s.defWins >= 3, tie: s => s.defWins / s.defRounds },
  { id: 'snake', emoji: '🐍', name: 'Slangen', desc: 'Knækker flest store meldinger',
    value: s => s.bigBreaks, ok: s => s.bigBreaks >= 2, tie: s => s.defWins },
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
    bidSq: 0, typeCount: 0, types: {}, comebacks: 0,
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
      s.pts += p; s.rounds++;
      if (p > 0) { s.roundWins++; run[i] = run[i] > 0 ? run[i] + 1 : 1; }
      else if (p < 0) { run[i] = run[i] < 0 ? run[i] - 1 : -1; }
      s.hot = Math.max(s.hot, run[i]);
      s.cold = Math.max(s.cold, -run[i]);
      s.best = Math.max(s.best, p);
      s.worst = Math.min(s.worst, p);
      total[i] += p;
    });
    // from the 3rd round on: who is alone at the bottom (and below zero)?
    if (k >= 2) {
      const low = Math.min(...total);
      if (low < 0 && total.filter(x => x === low).length === 1) wasLast[total.indexOf(low)] = true;
    }
    bidders.forEach(i => {
      const s = statOf(i);
      const won = r.multi ? r.winners.includes(i) : callerWon(r);
      s.calls++;
      if (won) s.callWins++; else s.lostCalls++;
      if (gt.table) {
        s.bidSum += r.bid; s.bidCount++; s.bidSq += r.bid * r.bid;
        if (r.stik === r.bid) s.exact++;
        if (r.stik > r.bid) s.over += r.stik - r.bid; // extra stik over the bid
      }
      if (r.callers.length === 1 || r.multi) { s.solo++; if (won) s.soloWins++; }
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
function assignArchetypes(statsList) {
  const out = new Map(statsList.map(s => [s, []]));
  let free = statsList.slice();
  let open = ARCHETYPES.slice();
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
function styleArchetypes(players, max = 3) {
  const pop = players.filter(p => p.rounds >= 3);
  const out = new Map(players.map(p => [p, []]));
  if (pop.length < 2) return out;
  const fits = new Map(players.map(p => [p, []]));
  ARCHETYPES.forEach(a => {
    const st = STYLE[a.id];
    const vals = pop.map(st.rate);
    const mean = vals.reduce((x, y) => x + y, 0) / vals.length;
    const sd = Math.sqrt(vals.reduce((x, y) => x + (y - mean) ** 2, 0) / vals.length);
    if (sd < 1e-9) return;
    players.forEach(p => {
      if (p.rounds < 3 || !st.min(p)) return;
      const z = (st.rate(p) - mean) / sd;
      if (z > 0.25) fits.get(p).push({ a, z });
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
  const map = assignArchetypes(stats);
  return {
    stats,
    run,
    archetypes: stats.map(s => map.get(s)),
    streakLevel: run.map(streakInfo),
  };
}

// ---------- Group stats (Leaderboard) ----------
// Player stats, points and archetypes: ALL the group's games (all time).
// Money ("Stilling"): only finished games since the last reset (group.seasonStart).
// For every finished game each player pays 75 kr + their negative score; a group member who
// wasn't in it is charged the average of what the players paid.
function allStats(group) {
  const since = group.seasonStart || 0;
  const games = loadGames().filter(g => g.groupId === group.id).sort((a, b) => a.createdAt - b.createdAt);
  const P = new Map();
  const get = name => {
    const k = playerKey(name);
    if (!P.has(k)) P.set(k, Object.assign(emptyStats(name.trim()), {
      paid: 0, paidGames: 0, absent: 0, seasonPts: 0, // current period (money)
      finished: 0, allAbsent: 0,                       // all time
    }));
    return P.get(k);
  };
  group.members.forEach(m => get(m));
  games.forEach(g => {
    g.players.forEach(p => get(p).games++);
    addGame(g, i => get(g.players[i]));
    if (g.finalScores) g.players.forEach((p, i) => { get(p).pts += g.finalScores[i]; }); // entered result: points only
    if (!g.endedAt || (!g.rounds.length && !g.finalScores)) return;
    ranking(g).filter(x => x.place === 1).forEach(x => get(x.name).gameWins++);
    // members who weren't in this game – but only if they were in the group when it was played
    const since = m => (group.memberSince || {})[m] || 0;
    const absentees = group.members.filter(m => !g.players.some(p => sameName(p, m)) && since(m) <= g.createdAt);
    g.players.forEach(p => get(p).finished++);
    absentees.forEach(m => get(m).allAbsent++);
    if (g.createdAt < since) return; // before the last reset: counts in stats, not in the money
    const t = totals(g);
    const pay = t.map(payment);
    g.players.forEach((p, i) => { const s = get(p); s.paid += pay[i]; s.paidGames++; s.seasonPts += t[i]; });
    const avg = pay.reduce((a, b) => a + b, 0) / pay.length;
    absentees.forEach(m => { const s = get(m); s.paid += avg; s.absent++; });
  });
  return { players: [...P.values()], games, since };
}

const shortDate = ts => new Date(ts).toLocaleDateString('da-DK', { day: 'numeric', month: 'short', year: 'numeric' });

// The money table for a list of players (current period or a saved one).
function standingsTable(rows) {
  const sorted = rows.slice().sort((a, b) => b.paid - a.paid || a.pts - b.pts);
  const better = (x, p) => Math.round(x.paid) > Math.round(p.paid) || (Math.round(x.paid) === Math.round(p.paid) && x.pts < p.pts);
  const place = p => 1 + sorted.filter(x => better(x, p)).length;
  return `<div class="table-wrap"><table class="score board">
    <tr><th class="rank">#</th><th class="pname-col">Spiller</th><th>Kr</th><th>Point</th><th>Spil</th></tr>
    ${sorted.map(p => `<tr>
      <td class="rank">${place(p)}</td>
      <td class="pname-col">${esc(p.name)}</td>
      <td><b>${kr(p.paid)}</b></td>
      <td class="${cls(p.pts)}">${fmt(p.pts)}</td>
      <td>${p.games}${p.absent ? `<small class="absent" title="${p.absent} spil uden ${esc(p.name)} – betaler gennemsnittet">+${p.absent}</small>` : ''}</td>
    </tr>`).join('')}
    <tr class="total"><td></td><td class="pname-col">I alt</td><td><b>${sorted.reduce((s, p) => s + Math.round(p.paid), 0)} kr</b></td><td>${fmt(sorted.reduce((s, p) => s + p.pts, 0))}</td><td></td></tr>
  </table></div>`;
}

function viewStats(id) {
  const group = loadGroups().find(g => g.id === id) || activeGroup();
  if (!group) return go('#');
  setActiveGroup(group.id);
  const { players, games, since } = allStats(group);
  const periodGames = games.filter(g => g.endedAt && g.createdAt >= since).length;
  // Money table: members + anyone with a finished game in this period
  const period = players.filter(p => p.paidGames > 0 || p.absent > 0)
    .map(p => ({ name: p.name, paid: p.paid, pts: p.seasonPts, games: p.paidGames, absent: p.absent }));
  // Player cards: everyone with any game ever (all time)
  const everyone = players.filter(p => p.rounds > 0 || p.finished > 0 || p.allAbsent > 0)
    .sort((a, b) => b.pts - a.pts);
  const arch = styleArchetypes(everyone.filter(p => p.rounds > 0));
  const seasons = (group.seasons || []).slice().reverse();

  app.innerHTML = `
    <h1>Leaderboard</h1>
    <p class="sub">${esc(group.name)}</p>
    <div class="split">
      <div class="col">
        <h2>Stilling</h2>
        <p class="hint">${since ? `Pengeopgørelse siden ${shortDate(since)}.` : 'Pengeopgørelse for alle gruppens spil.'} ${periodGames} afsluttede spil.</p>
        ${period.length ? standingsTable(period) : '<p class="hint">Ingen afsluttede spil siden sidste nulstilling.</p>'}
        <p class="hint">Kr = ${BUY_IN} kr indskud pr. spil + minuspoint. Den der har betalt mest står øverst. Det lille +tal er spil, man ikke var med i – for dem betaler man gennemsnittet af de andres betaling.</p>
        ${period.length ? '<button class="danger" id="resetstanding">Nulstil stilling</button>' : ''}
        ${seasons.length ? `<h2>Tidligere opgørelser</h2>
          ${seasons.map(s => `<details class="season card">
            <summary><b>${s.from ? shortDate(s.from) : 'Start'} – ${shortDate(s.to)}</b><span>${s.games} spil · ${s.standings.reduce((a, p) => a + Math.round(p.paid), 0)} kr</span></summary>
            ${standingsTable(s.standings)}
          </details>`).join('')}` : ''}
      </div>
      <div class="col">
        <h2>Spillere</h2>
        <p class="hint">Statistik og arketyper for alle gruppens spil – også fra før nulstillingen.</p>
        ${everyone.map((p, idx) => {
          const a = arch.get(p) || [];
          const hot = streakInfo(p.hot);
          return `<div class="pcard">
            <div class="pcard-head">
              <span class="pcard-rank">${idx + 1}.</span>
              <span class="pcard-name">${esc(p.name)}</span>
              <span class="pcard-pts ${cls(p.pts)}">${fmt(p.pts)}</span>
            </div>
            <div class="pcard-arch">${a.length
              ? a.map(x => `<span class="arch-chip">${x.emoji} ${x.name}</span>`).join('')
              : '<span class="arch-chip none">Ingen arketype endnu</span>'}</div>
            <div class="pcard-stats">
              <div><b>${p.finished}</b><span>spil</span></div>
              <div><b>${p.gameWins}</b><span>vundne spil</span></div>
              <div><b>${p.allAbsent}</b><span>ikke med</span></div>
              <div><b>${p.rounds}</b><span>runder</span></div>
              <div><b>${p.rounds ? pct(p.roundWins, p.rounds) + '%' : '–'}</b><span>runder vundet</span></div>
              <div><b>${p.calls}</b><span>meldinger</span></div>
              <div><b>${p.calls ? pct(p.callWins, p.calls) + '%' : '–'}</b><span>meldinger vundet</span></div>
              <div><b>${p.bidCount ? dec(avgBid(p)) : '–'}</b><span>stik i snit</span></div>
              <div><b>${p.hot}${hot ? ' ' + hot.icon.slice(0, 2) : ''}</b><span>bedste stime</span></div>
              <div><b>${fmt(p.best)}</b><span>største gevinst</span></div>
            </div>
          </div>`;
        }).join('') || '<p class="hint">Spil nogle runder, så dukker statistikken op her.</p>'}
        <p class="hint">Point til højre er point i alt for alle spil. Arketyperne er de 3, der passer bedst til spillerens stil (kræver mindst 3 runder).</p>
        <button class="ghost" data-go="#group/${group.id}">Tilbage</button>
      </div>
    </div>
  `;
  const reset = document.getElementById('resetstanding');
  if (reset) reset.onclick = () => askConfirm(
    'Nulstil stillingen? Pengeopgørelsen starter forfra fra 0. Den nuværende stilling gemmes under "Tidligere opgørelser", og spillerstatistikken bevares.',
    () => {
      const now = Date.now();
      const g = loadGroups().find(x => x.id === group.id);
      g.seasons = (g.seasons || []).concat([{
        from: since || null, to: now, games: periodGames,
        standings: period.map(p => ({ name: p.name, paid: Math.round(p.paid), pts: p.pts, games: p.games, absent: p.absent })),
      }]);
      g.seasonStart = now;
      updateGroup(g);
      viewStats(group.id);
    }, 'Nulstil');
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
      const pay = payment(t[i]);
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
