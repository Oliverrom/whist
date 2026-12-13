// 4 Mands Whist - pointtæller. Plain JS, data stored in localStorage on the phone.
// A game can have 4 or more players; each round exactly 4 sit at the table, the rest sit out.

const STORE_KEY = 'whist4.games';
const MAX_PLAYERS = 12;
const app = document.getElementById('app');

// ---------- storage ----------
function loadGames() {
  try { return JSON.parse(localStorage.getItem(STORE_KEY)) || []; } catch { return []; }
}
function saveGames(games) {
  const before = loadGames();
  localStorage.setItem(STORE_KEY, JSON.stringify(games));
  if (window.cloudSync) window.cloudSync.gamesChanged(before, games); // push changes to the cloud when logged in
}
function getGame(id) { return loadGames().find(g => g.id === id); }
function updateGame(game) {
  const games = loadGames();
  const i = games.findIndex(g => g.id === game.id);
  if (i >= 0) games[i] = game; else games.push(game);
  saveGames(games);
}
function deleteGame(id) { saveGames(loadGames().filter(g => g.id !== id)); }

// ---------- loading screen (four suits bouncing as a wave) ----------
const SPLASH_HTML = '<div class="splash-suits"><span>♠</span><span>♥</span><span>♦</span><span>♣</span></div>';
let loadingEl = null;
function showLoading() {
  if (loadingEl) return;
  loadingEl = document.createElement('div');
  loadingEl.className = 'splash';
  loadingEl.innerHTML = SPLASH_HTML;
  document.body.appendChild(loadingEl);
}
function hideLoading() { if (loadingEl) { loadingEl.remove(); loadingEl = null; } }
// Show the loading screen while a promise (e.g. a call to the cloud) is running.
async function withLoading(promise) {
  showLoading();
  try { return await promise; } finally { hideLoading(); }
}

// ---------- groups (a fixed circle of people who play many games over different days) ----------
const GROUP_KEY = 'whist4.groups';
const ACTIVE_KEY = 'whist4.activeGroup';
const sameName = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase();
function loadGroups() {
  try { return JSON.parse(localStorage.getItem(GROUP_KEY)) || []; } catch { return []; }
}
function saveGroups(groups) {
  const before = loadGroups();
  localStorage.setItem(GROUP_KEY, JSON.stringify(groups));
  if (window.cloudSync) window.cloudSync.groupsChanged(before, groups);
}
function activeGroup() {
  const groups = loadGroups();
  return groups.find(g => g.id === localStorage.getItem(ACTIVE_KEY)) || groups[0];
}
function setActiveGroup(id) { localStorage.setItem(ACTIVE_KEY, id); }
// Join code for a group, e.g. K7Q2MX (no easily confused letters/digits)
function randomCode() {
  const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return Array.from(crypto.getRandomValues(new Uint8Array(6)), b => abc[b % abc.length]).join('');
}
function newGroup(name) {
  const groups = loadGroups();
  const g = { id: 'g' + Date.now().toString(36), name: name.trim() || 'Ny gruppe', members: [], code: randomCode() };
  groups.push(g); saveGroups(groups);
  return g;
}
function updateGroup(group) {
  saveGroups(loadGroups().map(g => (g.id === group.id ? group : g)));
}
function setClaim(groupId, name) {
  if (!window.cloud || !cloud.user) return;
  const groups = loadGroups();
  const grp = groups.find(g => g.id === groupId);
  if (!grp) return;
  grp.claims = Object.assign({}, grp.claims, { [cloud.user.uid]: name });
  saveGroups(groups);
}
function addMembers(groupId, names) {
  const groups = loadGroups();
  const grp = groups.find(g => g.id === groupId);
  if (!grp) return;
  // memberSince: when a player was added – they're only charged for missed games after that
  // (players without a date have always been there)
  grp.memberSince = grp.memberSince || {};
  names.forEach(n => {
    if (n.trim() && !grp.members.some(m => sameName(m, n))) { grp.members.push(n.trim()); grp.memberSince[n.trim()] = Date.now(); }
  });
  saveGroups(groups);
}
// First run with groups: put every existing game in "Min gruppe" and add their players as members.
function migrateGroups() {
  let groups = loadGroups();
  const games = loadGames();
  if (!groups.length && games.length) groups = [{ id: 'g' + Date.now().toString(36), name: 'Min gruppe', members: [] }];
  if (!groups.length) return;
  let changed = false;
  games.forEach(game => {
    if (game.private) return; // own games stay without a group
    if (!game.groupId || (!window.FIREBASE_CONFIG && !groups.some(x => x.id === game.groupId))) { game.groupId = groups[0].id; changed = true; }
    const grp = groups.find(x => x.id === game.groupId);
    if (!grp) return;
    game.players.forEach(p => { if (!grp.members.some(m => sameName(m, p))) grp.members.push(p.trim()); });
  });
  groups.forEach(g => { if (!g.code) { g.code = randomCode(); } });
  saveGroups(groups);
  if (changed) saveGames(games);
  if (!groups.some(x => x.id === localStorage.getItem(ACTIVE_KEY))) setActiveGroup(groups[0].id);
}
const groupGames = groupId => loadGames().filter(g => g.groupId === groupId);

// ---------- helpers ----------
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = n => (n > 0 ? '+' + n : String(n));
const cls = n => (n > 0 ? 'pos' : n < 0 ? 'neg' : '');
const dateStr = ts => new Date(ts).toLocaleString('da-DK', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
// Date of a game: entered results only have a date, played games also show the time they started.
const gameDate = g => (g.finalScores ? new Date(g.createdAt).toLocaleDateString('da-DK', { day: 'numeric', month: 'short', year: 'numeric' }) : dateStr(g.createdAt));
const allIdx = g => g.players.map((_, i) => i);
const seatedOf = r => r.seated || [0, 1, 2, 3];

// Money: everyone pays the 75 kr buy-in; a negative score is paid on top (−40 points = 75 + 40 = 115 kr).
const BUY_IN = 75;
const payment = score => BUY_IN + Math.max(0, -score);
const kr = n => `${Math.round(n)} kr`;

function totals(game) {
  if (game.finalScores) return game.finalScores.slice(); // result entered directly, no rounds
  const t = game.players.map(() => 0);
  game.rounds.forEach(r => r.points.forEach((p, i) => (t[i] += p)));
  return t;
}
const payments = game => totals(game).map(payment);
function playedCounts(game) {
  const c = game.players.map(() => 0);
  game.rounds.forEach(r => seatedOf(r).forEach(i => c[i]++));
  return c;
}
// A game can always be ended once a round is played (uneven rounds only give a notice).
function canEnd(game) {
  return game.rounds.length > 0;
}
// Players who have played fewer rounds than the most-played player: [{name, missing}]
function behindPlayers(game) {
  const c = playedCounts(game);
  const max = Math.max(...c);
  return allIdx(game).filter(i => c[i] < max).map(i => ({ name: game.players[i], missing: max - c[i] }));
}
// Standard competition ranking: ties share a place.
function ranking(game) {
  const t = totals(game);
  return allIdx(game).sort((a, b) => t[b] - t[a])
    .map(i => ({ i, name: game.players[i], pts: t[i], place: 1 + t.filter(x => x > t[i]).length }));
}
function roundLabel(r) {
  const g = gameType(r.type);
  let s = g.table ? `${r.bid} ${g.name}${r.clubs ? ' ♣×2' : ''}` : g.name;
  s += r.multi ? ` (${r.callers.length} på sol)` : r.callers.length === 1 ? ' (1v3)' : ' (2v2)';
  return s;
}
// "– 9 stik" / "– vundet" / "– Anders vandt" after the label
function roundOutcome(r, players) {
  if (r.multi) return r.winners.length ? ` – ${r.winners.map(i => players[i]).join(' & ')} vandt` : ' – alle tabte';
  return gameType(r.type).table ? ` – ${r.stik} stik` : r.won ? ' – vundet' : ' – tabt';
}
function go(hash) { location.hash = hash; }

// Who plays the next round. 4 players: everyone. More than 4: round 1 = the 4 chosen
// on the game screen (g.startSeats), after that everyone moves one seat clockwise
// (B,C,D,E -> C,D,E,A). Returns [] while the starting 4 have not been chosen yet.
function nextSeated(g) {
  const n = g.players.length;
  if (n === 4) return [0, 1, 2, 3];
  if (!g.rounds.length) return (g.startSeats || []).slice().sort((a, b) => a - b);
  return seatedOf(g.rounds[g.rounds.length - 1]).map(i => (i + 1) % n).sort((a, b) => a - b);
}

// A round card table with the seats placed clockwise, seat 1 at the bottom.
// seatHtml(i) = content of seat i; opts.cls(i) / opts.attr(i) add classes/attributes; opts.center = text on the felt.
function roundTable(n, seatHtml, opts = {}) {
  const R = 39; // seat distance from centre, % of the table box
  const w = Math.min(27, 2 * R * Math.sin(Math.PI / n) - 1.5);
  const seats = Array.from({ length: n }, (_, i) => {
    const a = Math.PI / 2 + (i * 2 * Math.PI) / n; // screen y points down, so increasing angle = clockwise
    const left = 50 + R * Math.cos(a), top = 50 + R * Math.sin(a);
    return `<div class="seat ${opts.cls ? opts.cls(i) : ''}" ${opts.attr ? opts.attr(i) : ''}
      style="left:${left.toFixed(2)}%;top:${top.toFixed(2)}%;width:${w.toFixed(2)}%">${seatHtml(i)}</div>`;
  }).join('');
  return `<div class="round-table ${n > 8 ? 'crowded' : ''} ${n >= 7 ? 'many' : ''}">
    <div class="felt"><div class="felt-center">${opts.center || ''}</div></div>${seats}</div>`;
}
const suitsHtml = '♠ <span class="r">♥</span> ♣ <span class="r">♦</span>';
// App logo: gold-rimmed green coin with a gold spade.
const SPADE_PATH = 'M50 20C44 31 29 39 29 52c0 9 8 14 15.5 10.5 1-.5 2-1.1 2.8-1.8L42.5 79h15l-4.8-18.3c.8.7 1.8 1.3 2.8 1.8C63 66 71 61 71 52c0-13-15-21-21-32z';
const logoSvg = (cls = 'logo') => `<svg class="${cls}" viewBox="0 0 100 100" aria-hidden="true">
  <defs>
    <linearGradient id="lgGold" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#f6df92"/><stop offset=".5" stop-color="#d9ac4a"/><stop offset="1" stop-color="#a87a26"/></linearGradient>
    <linearGradient id="lgGreen" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#28704a"/><stop offset="1" stop-color="#0f3322"/></linearGradient>
  </defs>
  <circle cx="50" cy="50" r="49" fill="url(#lgGold)"/>
  <circle cx="50" cy="50" r="43.5" fill="url(#lgGreen)"/>
  <path d="${SPADE_PATH}" fill="url(#lgGold)"/>
</svg>`;
// Playing-card look for each game type: [corner text, centre symbol, colour class]
const TYPE_ICON = {
  alm: ['A', '♠', ''], halve: ['½', '♥', 'red'],
  vip1: ['1', '★', 'gold'], vip2: ['2', '★', 'gold'], vip3: ['3', '★', 'gold'], sol: ['S', '☀', 'red'], rensol: ['RS', '☀', 'red'], bord: ['B', '♛', ''], renbord: ['RB', '♛', ''],
};

let celebrateNext = false; // confetti only right after a game is ended
let pendingEvents = []; // streak / archetype splashes to show after saving a round
let pendingBreaks = {};  // player index -> 'shatter' | 'smoke', shown once on the seat after saving

// The person sitting at seat i (top-down drawing), nudged in over the table edge and facing the middle.
// streak (optional) adds flames or frost around the person.
function personHtml(g, i, archId, streak) {
  const n = g.players.length;
  const v = seatInward(i, n);
  const off = n > 8 ? 12 : n >= 7 ? 22 : 32;
  const pos = `--ix:${(v.x * off).toFixed(1)}px;--iy:${(v.y * off).toFixed(1)}px`;
  const brk = pendingBreaks[i];
  return `<div class="person" style="--rot:${seatRotation(i, n)}deg;${pos}">${avatarSvg(i, archId)}</div>
    ${streak ? `<div class="person-fx" style="${pos}">${seatFx(streak)}</div>` : ''}
    ${brk ? `<div class="person-fx" style="${pos}">${breakFx(brk)}</div>` : ''}`;
}
// The name pill sits directly below the person, so it never covers them.
function plateStyle(g, i) {
  const n = g.players.length;
  const v = seatInward(i, n);
  if (n > 8) { // very full table: pill on the outside of the ring instead
    const out = -(16 + Math.abs(v.x) * 28); // pills are wide, so push side ones further out
    return `--ox:${(v.x * out).toFixed(1)}px;--oy:${(v.y * out).toFixed(1)}px`;
  }
  const off = n >= 7 ? 22 : 32;   // same nudge as the person
  const below = n >= 7 ? 30 : 44; // half the person's height + a small gap
  return `--ox:${(v.x * off).toFixed(1)}px;--oy:${(v.y * off + below).toFixed(1)}px`;
}
function celebrate() {
  if (typeof confetti !== 'function') return; // library not loaded (e.g. offline) - skip quietly
  const gold = ['#f6dd8f', '#d4a441', '#ffffff', '#c9302c', '#1f7a4d'];
  confetti({ particleCount: 120, spread: 80, origin: { y: 0.35 }, colors: gold });
  setTimeout(() => confetti({ particleCount: 60, angle: 60, spread: 60, origin: { x: 0, y: 0.6 }, colors: gold }), 250);
  setTimeout(() => confetti({ particleCount: 60, angle: 120, spread: 60, origin: { x: 1, y: 0.6 }, colors: gold }), 400);
}

// In-app dialogs (native confirm/alert can be blocked in some browsers / installed web apps).
function dialog(message, buttons) {
  const overlay = document.createElement('div');
  overlay.className = 'overlay';
  overlay.innerHTML = `<div class="card dialog"><p>${esc(message)}</p><div class="row"></div></div>`;
  const row = overlay.querySelector('.row');
  buttons.forEach(b => {
    const btn = document.createElement('button');
    btn.textContent = b.label;
    if (b.primary) btn.className = 'primary';
    btn.onclick = () => { overlay.remove(); if (b.action) b.action(); };
    row.appendChild(btn);
  });
  document.body.appendChild(overlay);
}
function askConfirm(message, onYes, yesLabel = 'Ja') {
  dialog(message, [{ label: 'Annuller' }, { label: yesLabel, primary: true, action: onYes }]);
}
function showMessage(message) { dialog(message, [{ label: 'OK', primary: true }]); }

// ---------- screens ----------
// Large screens: centre the right column (archetypes + scores) on the middle of the green table.
function alignScoreToTable() {
  const right = app.querySelector('.game-grid .g-right');
  const felt = app.querySelector('.game-grid .g-table .felt');
  if (!right || !felt) return;
  right.style.marginTop = '';
  if (getComputedStyle(app.querySelector('.game-grid')).display !== 'grid') return;
  const f = felt.getBoundingClientRect(), r = right.getBoundingClientRect();
  const shift = (f.top + f.height / 2) - (r.top + r.height / 2);
  right.style.marginTop = Math.max(0, Math.round(shift)) + 'px';
}
window.addEventListener('resize', () => alignScoreToTable());

function viewGame(id) {
  const g = getGame(id);
  if (!g) return go('#');
  const t = totals(g);
  const played = playedCounts(g);
  const extra = g.players.length > 4;
  const ok = canEnd(g);
  let endHint = '';
  const behind = g.rounds.length ? behindPlayers(g) : [];
  if (behind.length) {
    endHint = `<div class="notice">⚠ Mangler runder: ${behind.map(b => `<b>${esc(b.name)}</b> ${b.missing}`).join(' · ')}</div>`;
  }
  const next = nextSeated(g);
  const choosing = extra && !g.rounds.length; // pick the 4 who start, before round 1
  const ready = next.length === 4;
  let table;
  let cardsRow = '';
  if (choosing) {
    table = `<p class="hint center">Tryk på de 4 spillere der starter. Derefter rykker det automatisk én plads med uret hver runde.</p>
      ${roundTable(g.players.length, i => `${personHtml(g, i, null)}
          <div class="plate" style="${plateStyle(g, i)}"><span class="seat-name">${esc(g.players[i])}</span>
          ${next.includes(i) ? '<span class="pl-tag">starter</span>' : ''}</div>`,
        { cls: i => 'avatar-seat tap ' + (next.includes(i) ? 'on' : ''), attr: i => `data-start="${i}"`,
          center: `<div class="suits">${suitsHtml}</div><div class="felt-title">${next.length}/4 valgt</div>` })}`;
  } else {
    const live = gameLive(g); // archetypes + streaks for this game
    table = roundTable(g.players.length, i => {
      const a = live.archetypes[i];
      const s = live.streakLevel[i];
      return `${personHtml(g, i, a[0] ? a[0].id : null, s)}
        <div class="plate" style="${plateStyle(g, i)}" title="${a.length ? esc(a[0].name) : ''}">
          ${a.length ? `<span class="pl-arch">${a[0].emoji}</span>` : ''}
          <span class="seat-name">${esc(g.players[i])}</span>
          <span class="seat-pts ${cls(t[i])}">${t[i]}</span>
          ${extra && !next.includes(i) ? '<span class="pl-tag">over</span>' : ''}
        </div>`;
    }, {
      cls: i => ['avatar-seat tap', extra && !next.includes(i) ? 'out' : '', live.streakLevel[i] ? live.streakLevel[i].kind + live.streakLevel[i].level : ''].join(' '),
      attr: i => `data-player="${i}"`,
      center: `<div class="suits">${suitsHtml}</div><div class="felt-title">Runde ${g.rounds.length + 1}</div>`,
    });
    cardsRow = archCardsRow(g, live);
  }
  // Phone: one column in this order. Large screens: a grid where "+ Ny runde" lines up with
  // the Fortryd/Afslut buttons, and the archetypes sit in the right column below them.
  app.innerHTML = `${gameCodeBar(g)}<div class="game-grid">
    <div class="g-table">${table}</div>
    <div class="g-new"><button class="primary" data-go="#round/${id}" ${ready ? '' : 'disabled'}>+ Ny runde</button></div>
    <div class="g-right">
      ${cardsRow ? `<div class="g-cards">${cardsRow}</div>` : ''}
      <div class="g-score">${scoreTable(g)}${endHint}</div>
    </div>
    <div class="g-btns"><div class="row">
      ${g.rounds.length ? `<button id="undo">Fortryd runde</button>` : ''}
      <button id="end" ${ok ? '' : 'disabled'}>Afslut spil</button>
      <button class="home-inline" data-go="#">Hjem</button>
    </div></div>
    <div class="g-home"><button data-go="#">Hjem</button></div>
  </div>`;
  alignScoreToTable();
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => requestAnimationFrame(alignScoreToTable));
  app.querySelectorAll('[data-player]').forEach(s => s.onclick = () => showPlayerSheet(g, +s.dataset.player));
  if (pendingEvents.length) { showEvents(pendingEvents); pendingEvents = []; }
  pendingBreaks = {};
  app.querySelectorAll('[data-start]').forEach(s => s.onclick = () => {
    const i = +s.dataset.start;
    let sel = g.startSeats || [];
    if (sel.includes(i)) sel = sel.filter(x => x !== i);
    else if (sel.length < 4) sel = [...sel, i];
    else return; // already 4 chosen: tap one of them first to deselect
    g.startSeats = sel; updateGame(g); viewGame(id);
  });
  const undo = document.getElementById('undo');
  if (undo) undo.onclick = () => askConfirm('Slet sidste runde?', () => {
    g.rounds.pop(); updateGame(g); viewGame(id);
  }, 'Slet');
  document.getElementById('end').onclick = () => {
    if (!canEnd(g)) return;
    const b = behindPlayers(g);
    const msg = b.length
      ? `${b.map(x => x.name).join(', ')} har spillet færre runder. Afslut alligevel?`
      : 'Afslut spillet og vis resultat?';
    askConfirm(msg, () => {
      g.endedAt = Date.now();
      updateGame(g); celebrateNext = true; go('#podium/' + id);
    }, 'Afslut');
  };
}

function scoreTable(g) {
  if (g.finalScores) {
    return `<h2>Indtastet resultat</h2><div class="table-wrap"><table class="score">
      <tr><th class="game-col">Spiller</th><th>Point</th><th>Betaler</th></tr>
      ${g.players.map((p, i) => `<tr><td class="game" style="color:var(--text);font-size:14px">${esc(p)}</td>
        <td class="${cls(g.finalScores[i])}">${fmt(g.finalScores[i])}</td><td>${kr(payment(g.finalScores[i]))}</td></tr>`).join('')}
    </table></div>`;
  }
  if (!g.rounds.length) return '<p class="hint" style="text-align:center">Ingen runder endnu.</p>';
  const t = totals(g);
  const n = g.players.length;
  return `<h2>Runder</h2><div class="table-wrap"><table class="score ${n > 5 ? 'many' : ''}">
    <tr><th class="game-col">Spil</th>${g.players.map(p => `<th>${esc(p)}</th>`).join('')}</tr>
    ${g.rounds.map((r, k) => {
      const seated = seatedOf(r);
      return `<tr>
      <td class="game">${k + 1}. ${esc(roundLabel(r) + roundOutcome(r, g.players))}</td>
      ${r.points.map((p, i) => seated.includes(i) ? `<td class="${cls(p)}">${fmt(p)}</td>` : `<td class="out">–</td>`).join('')}
    </tr>`;
    }).join('')}
    <tr class="total"><td class="game">Total</td>${t.map(x => `<td class="${cls(x)}">${x}</td>`).join('')}</tr>
    ${g.endedAt ? `<tr class="pay"><td class="game">Betaler</td>${t.map(x => `<td>${payment(x)}</td>`).join('')}</tr>` : ''}
  </table></div>
  ${g.endedAt ? `<p class="hint">Betaler = ${BUY_IN} kr indskud + evt. minuspoint (kr).</p>` : ''}`;
}

// Round entry. The draft lives in memory while the user fills it in.
let draft = null;
function viewRound(id) {
  const g = getGame(id);
  if (!g) return go('#');
  const n = g.players.length;
  if (nextSeated(g).length !== 4) return go('#game/' + id); // starting 4 not chosen yet
  if (!draft || draft.gameId !== id) {
    // bidder = who melds (highest bid). partner: null = not chosen yet, -1 = plays alone (1 mod 3)
    draft = { gameId: id, seated: nextSeated(g), type: null, bid: null, clubs: false, bidder: null, partner: null, stik: null, won: null, joined: [], joinDone: false, results: {} };
  }
  const d = draft;
  const gt = d.type && gameType(d.type);
  // Sol games: one person melds, others may join (each plays their own sol), then win/lose per person.
  const isSol = !!gt && !gt.table;
  const multi = isSol && d.joined.length > 0;
  d.callers = d.bidder === null ? []
    : isSol ? [d.bidder, ...d.joined]
    : d.partner === null || d.partner < 0 ? [d.bidder] : [d.bidder, d.partner];
  const extra = n > 4;
  let num = 0;
  const step = () => ++num;

  const chip = (attr, val, on, label) => `<button data-${attr}="${val}" class="${on ? 'on' : ''}">${label}</button>`;

  let html = `<h1>Runde ${g.rounds.length + 1}</h1>`;
  if (extra) {
    const out = allIdx(g).filter(i => !d.seated.includes(i)).map(i => esc(g.players[i]));
    html += `<p class="hint center">Ved bordet: <b>${d.seated.map(i => esc(g.players[i])).join(', ')}</b><br>Sidder over: ${out.join(', ')}</p>`;
  }
  const seatedDone = d.seated.length === 4;
  if (seatedDone) {
    html += `<h2>${step()}. Hvilket spil?</h2>
      <div class="chips cards">${GAME_TYPES.map(t => {
        const [corner, sym, red] = TYPE_ICON[t.id];
        return chip('type', t.id, d.type === t.id,
          `<span class="corner ${red}">${corner}</span><span class="sym ${red}">${sym}</span><span>${t.name}</span>`);
      }).join('')}</div>`;
  }
  const leftEnd = html.length; // on wide screens: game choice left, the rest right
  if (seatedDone && gt && gt.table) {
    html += `<h2>${step()}. Hvor mange stik er meldt?</h2>
      <div class="chips cols7">${BIDS.map(b => chip('bid', b, d.bid === b, b)).join('')}</div>`;
    if (gt.trump) html += `<h2>Trumf</h2>
      <div class="chips">${chip('clubs', 0, !d.clubs, 'Almindelig')}${chip('clubs', 1, d.clubs, '♣ Klør (×2)')}</div>`;
  }
  const bidDone = seatedDone && gt && (!gt.table || d.bid);
  if (bidDone) {
    html += `<h2>${step()}. Hvem melder?</h2>      <div class="chips">${d.seated.map(i => chip('bidder', i, d.bidder === i, esc(g.players[i]))).join('')}</div>`;
  }
  if (bidDone && d.bidder !== null && isSol) {
    const sol = gt.name.toLowerCase();
    html += `<h2>${step()}. Hvem går med?</h2>
      <p class="hint">Tryk på dem der også spiller ${sol} – hver spiller sin egen.</p>
      <div class="chips">${d.seated.filter(i => i !== d.bidder).map(i => chip('join', i, d.joined.includes(i), esc(g.players[i]))).join('')}
        ${chip('join', -1, d.joinDone && !d.joined.length, `Ingen – kun ${esc(g.players[d.bidder])}`)}</div>`;
  } else if (bidDone && d.bidder !== null) {
    html += `<h2>${step()}. Makker?</h2>
      <div class="chips">${d.seated.filter(i => i !== d.bidder).map(i => chip('partner', i, d.partner === i, esc(g.players[i]))).join('')}
        ${chip('partner', -1, d.partner === -1, 'Ingen – alene (1 mod 3)')}</div>`;
  }
  const callersDone = bidDone && d.bidder !== null && (isSol ? d.joinDone : d.partner !== null);
  if (callersDone && isSol) {
    html += `<h2>${step()}. ${d.callers.length > 1 ? 'Hvem vandt og tabte?' : `Vandt ${esc(g.players[d.bidder])}?`}</h2>
      ${d.callers.map(i => `<div class="sol-result">${d.callers.length > 1 ? `<span class="sol-name">${esc(g.players[i])}</span>` : ''}
        <div class="chips">${chip('res', i + ':1', d.results[i] === true, 'Vundet')}${chip('res', i + ':0', d.results[i] === false, 'Tabt')}</div></div>`).join('')}`;
  } else if (callersDone) {
    const who = d.callers.map(i => esc(g.players[i])).join(' & ');
    if (gt.table) {
      html += `<h2>${step()}. Hvor mange stik fik ${who}?</h2>
        <div class="chips cols7 red">${Array.from({ length: 14 }, (_, k) => chip('stik', k, d.stik === k, k)).join('')}</div>`;
    } else {
      html += `<h2>${step()}. Vandt ${who}?</h2>
        <div class="chips">${chip('won', 1, d.won === true, 'Vundet')}${chip('won', 0, d.won === false, 'Tabt')}</div>`;
    }
  }
  const complete = callersDone && (isSol ? d.callers.every(i => d.results[i] !== undefined) : gt.table ? d.stik !== null : d.won !== null);
  const winners = isSol ? d.callers.filter(i => d.results[i] === true) : [];
  const buildRound = () => ({
    type: d.type, bid: gt.table ? d.bid : null, clubs: gt.trump ? d.clubs : false, seated: d.seated.slice(),
    bidder: d.bidder, // who melded (the other caller, if any, is the partner)
    callers: d.callers.slice().sort((a, b) => a - b), stik: gt.table ? d.stik : null,
    won: gt.table ? null : isSol ? winners.length > 0 : d.won,
    ...(multi ? { multi: true, winners: winners.slice().sort((a, b) => a - b) } : {}),
  });
  if (complete) {
    const r = buildRound();
    const pts = roundPoints(r, n);
    html += `<div class="card preview">
      <div class="result-msg">${multi
        ? (r.winners.length ? `${r.winners.map(i => esc(g.players[i])).join(' & ')} vandt` : 'Alle sol-spillere tabte')
        : `${d.callers.map(i => esc(g.players[i])).join(' & ')} ${callerWon(r) ? 'vandt' : 'tabte'}`} – takst ${roundValue(r)}</div>
      <table class="score"><tr>${d.seated.map(i => `<th style="color:#5d5648">${esc(g.players[i])}</th>`).join('')}</tr>
      <tr>${d.seated.map(i => pts[i]).map(p => `<td style="color:${p > 0 ? '#2d7a3a' : p < 0 ? 'var(--red)' : 'inherit'};font-weight:700;font-size:18px">${fmt(p)}</td>`).join('')}</tr></table>
    </div>`;
  }
  html += `<button class="primary" id="save" ${complete ? '' : 'disabled'}>Gem runde</button>
    <button id="cancel">Annuller</button>`;
  app.innerHTML = `<div class="split"><div class="col">${html.slice(0, leftEnd)}</div>
    <div class="col">${html.slice(leftEnd)}</div></div>`;

  app.querySelectorAll('[data-type]').forEach(b => b.onclick = () => {
    d.type = b.dataset.type; d.stik = null; d.won = null; d.results = {};
    if (!gameType(d.type).table) { d.partner = null; }
    if (!gameType(d.type).table) d.bid = null;
    viewRound(id);
  });
  app.querySelectorAll('[data-bid]').forEach(b => b.onclick = () => { d.bid = +b.dataset.bid; viewRound(id); });
  app.querySelectorAll('[data-clubs]').forEach(b => b.onclick = () => { d.clubs = b.dataset.clubs === '1'; viewRound(id); });
  app.querySelectorAll('[data-bidder]').forEach(b => b.onclick = () => {
    d.bidder = +b.dataset.bidder;
    if (d.partner === d.bidder) d.partner = null;
    d.joined = d.joined.filter(x => x !== d.bidder); d.results = {};
    viewRound(id);
  });
  app.querySelectorAll('[data-partner]').forEach(b => b.onclick = () => { d.partner = +b.dataset.partner; viewRound(id); });
  app.querySelectorAll('[data-stik]').forEach(b => b.onclick = () => { d.stik = +b.dataset.stik; viewRound(id); });
  app.querySelectorAll('[data-won]').forEach(b => b.onclick = () => { d.won = b.dataset.won === '1'; viewRound(id); });
  app.querySelectorAll('[data-join]').forEach(b => b.onclick = () => {
    const i = +b.dataset.join;
    d.joined = i < 0 ? [] : d.joined.includes(i) ? d.joined.filter(x => x !== i) : [...d.joined, i];
    d.joinDone = true;
    Object.keys(d.results).forEach(k => { if (+k !== d.bidder && !d.joined.includes(+k)) delete d.results[k]; });
    viewRound(id);
  });
  app.querySelectorAll('[data-res]').forEach(b => b.onclick = () => {
    const [i, v] = b.dataset.res.split(':').map(Number);
    d.results[i] = v === 1;
    viewRound(id);
  });
  document.getElementById('cancel').onclick = () => { draft = null; go('#game/' + id); };
  document.getElementById('save').onclick = () => {
    if (!complete) return;
    const r = buildRound();
    r.points = roundPoints(r, n);
    const before = gameLive(g);
    g.rounds.push(r);
    const after = gameLive(g);
    pendingEvents = roundEvents(g, before, after); // shown on the game screen
    pendingBreaks = {};
    g.players.forEach((_, i) => {
      const b = before.streakLevel[i], a = after.streakLevel[i];
      if (b && b.kind === 'cold' && !(a && a.kind === 'cold')) pendingBreaks[i] = 'shatter';
      if (b && b.kind === 'hot' && !(a && a.kind === 'hot')) pendingBreaks[i] = 'smoke';
    });
    updateGame(g);
    draft = null;
    go('#game/' + id);
  };
}

function viewPodium(id) {
  const g = getGame(id);
  if (!g) return go('#');
  const r = ranking(g);
  const medal = { 1: '🥇', 2: '🥈', 3: '🥉' };
  // Podium order on screen: 2nd, 1st, 3rd (uses rank positions so ties still fill the podium)
  const step = (pos, x) => `<div class="step p${pos}">
      <div class="medal">${medal[x.place] || ''}</div>
      <div class="pname">${esc(x.name)}</div>
      <div class="ppts">${fmt(x.pts)}</div>
      <div class="ppay">betaler ${kr(payment(x.pts))}</div>
      <div class="chipstack"><div class="chip-top"><span>${x.place}</span></div></div>
    </div>`;
  const winners = r.filter(x => x.place === 1).map(x => esc(x.name)).join(' & ');
  const played = playedCounts(g);
  app.innerHTML = `
    <h1>Resultat</h1>
    <p class="sub">${gameDate(g)} · ${g.finalScores ? 'indtastet resultat' : `${g.rounds.length} runder${g.players.length > 4 ? ` · ${played[0]} spil pr. spiller` : ''}`}</p>
    <div class="trophy">🏆</div>
    <div class="winner">${winners} vinder!</div>
    <div class="podium-stage">
      <div class="spotlight"></div>
      <div class="podium">${step(2, r[1])}${step(1, r[0])}${step(3, r[2])}</div>
      <div class="podium-rail"></div>
    </div>
    ${r.slice(3).map(x => `<div class="card list-item"><div>${x.place}. ${esc(x.name)}</div><div class="li-right"><b>${fmt(x.pts)}</b><small>betaler ${kr(payment(x.pts))}</small></div></div>`).join('')}
    <div class="pot card"><span>Samlet pulje</span><b>${kr(payments(g).reduce((a, b) => a + b, 0))}</b></div>
    ${scoreTable(g)}
    <button class="primary" data-go="#">Hjem</button>
    ${g.groupId ? `<button data-go="#stats/${g.groupId}">🏆 Gruppens leaderboard</button>` : ''}
    ${g.finalScores ? `<button data-go="#result/${g.id}">Ret resultat</button>` : '<button id="reopen">Genåbn spil</button>'}
    <button class="danger" id="del">Slet spil</button>
  `;
  if (celebrateNext) { celebrateNext = false; setTimeout(celebrate, 700); }
  const reopen = document.getElementById('reopen');
  if (reopen) reopen.onclick = () => { g.endedAt = null; updateGame(g); go('#game/' + id); };
  document.getElementById('del').onclick = () => {
    askConfirm('Slet dette spil permanent?', () => { deleteGame(id); go('#'); }, 'Slet');
  };
}

function viewTable() {
  const rowLabel = { vip1: '1 VIP /<br>Halve' }; // one table row is used for both games
  const types = GAME_TYPES.filter(t => t.table && t.id === t.row);
  let rows = '';
  BIDS.forEach(b => types.forEach((t, ti) => {
    rows += `<tr>${ti === 0 ? `<th rowspan="4">${b}</th>` : ''}<td style="text-align:left">${rowLabel[t.id] || t.name}</td>`;
    for (let k = 0; k <= 13; k++) rows += `<td class="${k >= b ? 'w' : 'l'}">${tableValue(t.id, b, k)}</td>`;
    rows += '</tr>';
  }));
  app.innerHTML = `
    <h1>Takstoversigt</h1>
    <div style="overflow-x:auto"><table class="ref">
      <tr><th></th><th></th>${Array.from({ length: 14 }, (_, k) => `<th>${k}</th>`).join('')}</tr>${rows}
    </table></div>
    <p class="hint center">Rækker: meldte stik. Kolonner: fåede stik. Hvid = vundet, rød = tabt (højst 50).</p>
    <h2>Sol-spil</h2>
    ${GAME_TYPES.filter(t => !t.table).map(t => `<div class="card list-item"><div>${t.name}</div><b>${t.fixed}</b></div>`).join('')}
    <p class="hint">1 mod 3: melderen får/betaler 3× taksten, de andre 1× hver. 2 mod 2: alle får/betaler 1×. Spillere der sidder over får 0. Klør som trumf (Alm., Halve og alle VIP): taksten fordobles. 1 VIP og Halve tælles efter samme række. Taksten pr. modspiller er højst 50: i 2 mod 2 vinder/taber man højst 50, alene højst 150 (de tre andre højst 50 hver). Point i en runde giver altid 0 i alt. Betaling: alle betaler ${BUY_IN} kr i indskud, og har man minuspoint, betaler man dem oveni (fx −40 point = ${BUY_IN + 40} kr).</p>
    <button data-go="#">Tilbage</button>
  `;
}

// ---------- router ----------
function route(keepScroll) {
  const [name, id] = location.hash.replace(/^#/, '').split('/');
  // Cloud version: you log in first. Until the login state is known, show a short "connecting" screen.
  if (window.FIREBASE_CONFIG) {
    if (!window.cloud || !cloud.ready) {
      app.innerHTML = '<div class="splash" aria-label="Indlæser"><div class="splash-suits"><span>♠</span><span>♥</span><span>♦</span><span>♣</span></div></div>';
      return;
    }
    if (!cloud.user) return viewLogin();
  }
  if (name !== 'round') draft = null;
  if (name !== 'new' && name !== 'result') newState = null;
  if (name !== 'result') resultState = null;
  if (keepScroll !== true) window.scrollTo(0, 0);
  switch (name) {
    case 'new': return viewNew();
    case 'game': return viewGame(id);
    case 'round': return viewRound(id);
    case 'podium': return viewPodium(id);
    case 'result': return viewResult(id);
    case 'table': return viewTable();
    case 'stats': return viewStats(id);
    case 'group': return viewGroup(id);
    case 'groups': return viewHome();
    case 'login': return viewLogin();
    case 'join': return viewJoin();
    case 'profile': return viewProfile();
    case 'claim': return viewClaim(id);
    default: return viewHome();
  }
}
app.addEventListener('click', e => {
  const del = e.target.closest('[data-del]');
  if (del) { // delete button on a game in the start-page lists
    const g = getGame(del.dataset.del);
    if (g) askConfirm(`Slet spillet med ${g.players.join(', ')} permanent?`, () => { deleteGame(g.id); route(true); }, 'Slet');
    return;
  }
  const el = e.target.closest('[data-go]');
  if (el) go(el.dataset.go);
});
window.addEventListener('hashchange', () => route());
// Called by the cloud sync when other people change data: redraw, but never while someone is typing/entering a round.
window.refreshView = () => {
  const name = location.hash.replace(/^#/, '').split('/')[0];
  if (['', 'game', 'podium', 'stats', 'groups', 'group', 'claim', 'profile'].includes(name) && !document.querySelector('.overlay, .event-overlay')) route(true);
};
// When the scoring rules change, recalculate the points of every saved round from its inputs.
const SCORING_VERSION = 2; // 2 = klør for all stik games, max 50 per opponent (rounds always sum to 0)
// Rounds with several players on sol: recompute their points with the current rule. Runs at start
// and whenever games arrive from the cloud; only saves when something actually changed.
function fixSolPoints() {
  const games = loadGames();
  let changed = false;
  games.forEach(g => (g.rounds || []).forEach(r => {
    if (!r.multi) return;
    const p = roundPoints(r, g.players.length);
    if (p.join() !== (r.points || []).join()) { r.points = p; changed = true; }
  }));
  if (changed) saveGames(games);
  return changed;
}
window.fixSolPoints = fixSolPoints;
function recalcIfRulesChanged() {
  if (+localStorage.getItem('whist4.scoringVersion') >= SCORING_VERSION) return;
  const games = loadGames();
  let changed = false;
  games.forEach(g => g.rounds.forEach(r => {
    const p = roundPoints(r, g.players.length);
    if (p.join() !== r.points.join()) { r.points = p; changed = true; }
  }));
  if (changed) saveGames(games);
  localStorage.setItem('whist4.scoringVersion', SCORING_VERSION);
}
migrateGroups(); recalcIfRulesChanged(); fixSolPoints(); route();
