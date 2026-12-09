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
const ARCHETYPES = [
  { id: 'high', emoji: '🎩', name: 'Storspilleren', desc: 'Melder flest stik i snit',
    value: avgBid, ok: s => s.bidCount >= 2, tie: s => s.callWins },
  { id: 'joker', emoji: '🃏', name: 'Jokeren', desc: 'Melder lavt, men ender med mange stik',
    value: s => s.over, ok: s => s.over >= 2, tie: s => s.over / s.bidCount },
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
  };
}

// Adds one game's rounds into stats. keyOf(i) -> the stats object for player i.
function addGame(g, statOf) {
  const run = g.players.map(() => 0); // streaks reset per game
  g.rounds.forEach(r => {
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
    });
    bidders.forEach(i => {
      const s = statOf(i);
      s.calls++;
      if (won) s.callWins++; else s.lostCalls++;
      if (gt.table) {
        s.bidSum += r.bid; s.bidCount++;
        if (r.stik === r.bid) s.exact++;
        if (r.stik > r.bid) s.over += r.stik - r.bid; // extra stik over the bid
      }
      if (r.callers.length === 1) { s.solo++; if (won) s.soloWins++; }
    });
    partners.forEach(i => { const s = statOf(i); s.partner++; if (won) s.partnerWins++; });
    defenders.forEach(i => {
      const s = statOf(i);
      s.defRounds++;
      if (!won) { s.defWins++; if (big) s.bigBreaks++; }
    });
  });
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
  joker:   { rate: s => div(s.over, s.bidCount),       min: s => s.bidCount >= 2 && s.over >= 1 },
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

// Streak shown on a seat: 3-4 in a row = level 1, 5-6 = level 2, 7+ = level 3.
function streakInfo(n) {
  const a = Math.abs(n);
  if (a < 3) return null;
  const level = a >= 7 ? 3 : a >= 5 ? 2 : 1;
  if (n > 0) return { kind: 'hot', level, n: a, icon: '🔥'.repeat(level) };
  return { kind: 'cold', level, n: a, icon: ['❄️', '❄️❄️', '🥶'][level - 1] };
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
// Points and archetypes come from all the group's games.
// Money: for every finished game each player pays 75 kr + their negative score.
// A group member who wasn't in a finished game is charged the average of what the players paid.
function allStats(group) {
  const games = loadGames().filter(g => g.groupId === group.id).sort((a, b) => a.createdAt - b.createdAt);
  const P = new Map();
  const get = name => {
    const k = playerKey(name);
    if (!P.has(k)) P.set(k, Object.assign(emptyStats(name.trim()), { paid: 0, paidGames: 0, absent: 0, absentPaid: 0 }));
    return P.get(k);
  };
  group.members.forEach(m => get(m));
  games.forEach(g => {
    g.players.forEach(p => get(p).games++);
    addGame(g, i => get(g.players[i]));
    if (g.finalScores) g.players.forEach((p, i) => { get(p).pts += g.finalScores[i]; }); // entered result: points only
    if (!g.endedAt || (!g.rounds.length && !g.finalScores)) return;
    ranking(g).filter(x => x.place === 1).forEach(x => get(x.name).gameWins++);
    const pay = payments(g);
    g.players.forEach((p, i) => { const s = get(p); s.paid += pay[i]; s.paidGames++; });
    const avg = pay.reduce((a, b) => a + b, 0) / pay.length;
    group.members.filter(m => !g.players.some(p => sameName(p, m))).forEach(m => {
      const s = get(m); s.paid += avg; s.absent++; s.absentPaid += avg;
    });
  });
  return { players: [...P.values()], games };
}

function groupTabs(group) {
  const groups = loadGroups();
  if (groups.length < 2) return '';
  return `<div class="group-tabs">${groups.map(g => `<button data-lbgroup="${g.id}" class="${g.id === group.id ? 'on' : ''}">${esc(g.name)}</button>`).join('')}</div>`;
}
function bindGroupTabs() {
  app.querySelectorAll('[data-lbgroup]').forEach(b => b.onclick = () => { setActiveGroup(b.dataset.lbgroup); viewStats(); });
}

function viewStats() {
  const group = activeGroup();
  if (!group) {
    app.innerHTML = `<h1>Leaderboard</h1><p class="sub">Opret en gruppe og spil nogle spil først.</p><button class="ghost" data-go="#">Tilbage</button>`;
    return;
  }
  const { players, games } = allStats(group);
  const finished = games.filter(g => g.endedAt);
  // everyone who played rounds, took part in a finished game (also entered results) or was charged for missing one
  const board = players.filter(p => p.rounds > 0 || p.paidGames > 0 || p.absent > 0);
  if (!board.length) {
    app.innerHTML = `<h1>Leaderboard</h1>${groupTabs(group)}
      <p class="sub">${esc(group.name)} – spil nogle runder, så dukker statistikken op her.</p>
      <button class="ghost" data-go="#">Tilbage</button>`;
    bindGroupTabs();
    return;
  }
  // Most money paid (lost the most) = number 1
  board.sort((a, b) => b.paid - a.paid || a.pts - b.pts);
  // Same amount paid? Then fewer points ranks higher.
  const better = (x, p) => Math.round(x.paid) > Math.round(p.paid) || (Math.round(x.paid) === Math.round(p.paid) && x.pts < p.pts);
  const place = p => 1 + board.filter(x => better(x, p)).length;
  const arch = styleArchetypes(board.filter(p => p.rounds > 0));
  const pot = board.reduce((s, p) => s + p.paid - p.absentPaid, 0);

  app.innerHTML = `
    <h1>Leaderboard</h1>
    ${groupTabs(group)}
    <p class="sub">${esc(group.name)}</p>
    <div class="kpis">
      <div class="kpi"><b>${finished.length}</b><span>spil</span></div>
      <div class="kpi"><b>${games.reduce((s, g) => s + g.rounds.length, 0)}</b><span>runder</span></div>
      <div class="kpi"><b>${board.length}</b><span>spillere</span></div>
      <div class="kpi"><b>${Math.round(pot)}</b><span>kr i puljer</span></div>
    </div>
    <div class="split">
      <div class="col">
        <h2>Samlet stilling</h2>
        <div class="table-wrap"><table class="score board">
          <tr><th class="rank">#</th><th class="pname-col">Spiller</th><th>Kr</th><th>Point</th><th>Spil</th></tr>
          ${board.map(p => `<tr>
            <td class="rank">${place(p)}</td>
            <td class="pname-col">${esc(p.name)}</td>
            <td><b>${kr(p.paid)}</b></td>
            <td class="${cls(p.pts)}">${fmt(p.pts)}</td>
            <td>${p.paidGames}${p.absent ? `<small class="absent" title="${p.absent} spil uden ${esc(p.name)} – betaler gennemsnittet">+${p.absent}</small>` : ''}</td>
          </tr>`).join('')}
        </table></div>
        <p class="hint">Kr = hvad man har betalt i alt: ${BUY_IN} kr indskud pr. spil + minuspoint. Den der har betalt mest står øverst. Spil = spil man har været med i. Det lille +tal er spil i gruppen, man <b>ikke</b> var med i – for dem betaler man gennemsnittet af de andres betaling. Kun afsluttede spil tæller.</p>
      </div>
      <div class="col">
        <h2>Spillere</h2>
        ${board.map(p => {
          const a = arch.get(p) || [];
          const hot = streakInfo(p.hot), cold = streakInfo(-p.cold);
          return `<div class="pcard">
            <div class="pcard-head">
              <span class="pcard-rank">${place(p)}.</span>
              <span class="pcard-name">${esc(p.name)}</span>
              <span class="pcard-pts">${kr(p.paid)}</span>
            </div>
            <div class="pcard-arch">${a.length
              ? a.map(x => `<span class="arch-chip">${x.emoji} ${x.name}</span>`).join('')
              : '<span class="arch-chip none">Ingen arketype endnu</span>'}</div>
            <div class="pcard-stats">
              <div><b class="${cls(p.pts)}">${fmt(p.pts)}</b><span>point i alt</span></div>
              <div><b>${p.paidGames}</b><span>spil</span></div>
              <div><b>${p.gameWins}</b><span>vundne spil</span></div>
              <div><b>${p.absent}</b><span>ikke med</span></div>
              <div><b>${p.rounds ? pct(p.roundWins, p.rounds) + '%' : '–'}</b><span>runder vundet</span></div>
              <div><b>${p.calls}</b><span>meldinger</span></div>
              <div><b>${p.calls ? pct(p.callWins, p.calls) + '%' : '–'}</b><span>meldinger vundet</span></div>
              <div><b>${p.bidCount ? dec(avgBid(p)) : '–'}</b><span>stik i snit</span></div>
              <div><b>${p.hot}${hot ? ' ' + hot.icon.slice(0, 2) : ''}</b><span>bedste stime</span></div>
              <div><b>${fmt(p.best)}</b><span>største gevinst</span></div>
            </div>
          </div>`;
        }).join('')}
        <p class="hint">Arketyperne er de 3, der passer bedst til spillerens stil sammenlignet med resten af gruppen (kræver mindst 3 runder).</p>
        <button class="ghost" data-go="#">Tilbage</button>
      </div>
    </div>
  `;
  bindGroupTabs();
}
