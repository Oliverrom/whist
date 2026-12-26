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
const roundId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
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
function newGroup(name, rules) {
  const groups = loadGroups();
  const g = { id: 'g' + Date.now().toString(36), name: name.trim() || 'Ny gruppe', members: [], code: randomCode(), ...(rules ? { rules } : {}) };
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
// If you haven't said who you are in a group, but exactly one player there matches your
// account name ("Oliver Rom" ↔ "Oliver Rom" or "Oliver"), pick that player for you.
// No match (or several) → nothing happens; you choose yourself in the group/profile.
function nameMatches(account, member) {
  const a = account.trim().toLowerCase().split(/\s+/), m = member.trim().toLowerCase().split(/\s+/);
  if (!a[0] || !m[0]) return false;
  if (a.join(' ') === m.join(' ')) return true;          // full name
  return m.length === 1 && m[0] === a[0];                // member is just the first name
}
function autoClaim() {
  if (!window.cloud || !cloud.user || !cloud.user.displayName) return;
  const uid = cloud.user.uid, me = cloud.user.displayName;
  const groups = loadGroups();
  let changed = false;
  groups.forEach(g => {
    const mine = (g.claims || {})[uid];
    if (!g.cloud || (mine && g.members.some(m => sameName(m, mine)))) return;
    const taken = Object.entries(g.claims || {}).filter(([u]) => u !== uid).map(([, n]) => n);
    const free = g.members.filter(m => !taken.some(t => sameName(t, m)));
    const exact = free.filter(m => sameName(m, me));
    const hits = exact.length ? exact : free.filter(m => nameMatches(me, m));
    if (hits.length !== 1) return;
    g.claims = Object.assign({}, g.claims, { [uid]: hits[0] }); // also replaces an old claim on a renamed player
    changed = true;
  });
  if (changed) saveGroups(groups);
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

// Money. Each game's rules say how it is played for:
//  pot     – everyone pays the stake; minus points are paid on top (−40 points = 75 + 40 = 115 kr) into a shared pot
//  between – the players settle with each other: minus points pay, plus points receive (it always adds up to 0)
//  none    – points only
const BUY_IN = DEFAULT_RULES.buyIn;
// What a player pays for a game (negative = receives).
const payment = (score, rules) => {
  const R = normRules(rules);
  if (R.money === 'none') return 0;
  if (R.money === 'between') return -score * R.perPoint;
  return R.buyIn + Math.max(0, -score) * R.perPoint;
};
const gameRules = g => normRules(g && g.rules);
// The rules for your own games (not shared), kept on this phone.
const OWN_RULES_KEY = 'whist4.ownRules';
const loadOwnRules = () => { try { return JSON.parse(localStorage.getItem(OWN_RULES_KEY)) || null; } catch { return null; } };
const saveOwnRules = r => localStorage.setItem(OWN_RULES_KEY, JSON.stringify(r));
const groupRules = grp => normRules(grp ? grp.rules : loadOwnRules());
// A plain copy of a group's rules (or your own rules), stored on every new game
const rulesSnapshot = (grp, games) => { const R = JSON.parse(JSON.stringify(groupRules(grp))); if (games) R.games = games.slice(); return R; };
// An amount with the rules' currency: 12 kr, 2,5 €
const kr = (n, rules) => {
  const v = Math.round(n * 100) / 100;
  return `${Number.isInteger(v) ? v : v.toFixed(2).replace('.', ',')} ${normRules(rules).currency}`;
};
const hasMoney = rules => normRules(rules).money !== 'none';
// "betaler 75 kr" / "får 12 kr" / "" (no money)
const payLabel = (score, rules) => {
  if (!hasMoney(rules)) return '';
  const p = payment(score, rules);
  return p < 0 ? `får ${kr(-p, rules)}` : p > 0 ? `betaler ${kr(p, rules)}` : 'går lige op';
};
const payText = R => R.money === 'none' ? 'ingen penge, kun point'
  : R.money === 'between' ? `I afregner med hinanden: ${kr(R.perPoint, R)} pr. point`
  : `${kr(R.buyIn, R)} indskud + ${kr(R.perPoint, R)} pr. minuspoint`;
// Who pays whom, with as few transfers as possible. balances: [{ name, pay }] where pay > 0 owes and pay < 0 receives.
function settleUp(balances) {
  const owe = balances.filter(b => b.pay > 0.004).map(b => ({ ...b })).sort((a, b) => b.pay - a.pay);
  const get = balances.filter(b => b.pay < -0.004).map(b => ({ ...b, pay: -b.pay })).sort((a, b) => b.pay - a.pay);
  const out = [];
  for (let i = 0, j = 0; i < owe.length && j < get.length;) {
    const x = Math.min(owe[i].pay, get[j].pay);
    out.push({ from: owe[i].name, to: get[j].name, amount: Math.round(x * 100) / 100 });
    owe[i].pay -= x; get[j].pay -= x;
    if (owe[i].pay < 0.005) i++;
    if (get[j].pay < 0.005) j++;
  }
  return out;
}
const transfersHtml = (list, rules) => list.length ? `<div class="card transfers">${list.map(t =>
  `<div class="tr-row"><span><b>${esc(t.from)}</b> betaler <b>${esc(t.to)}</b></span><b class="tr-amt">${kr(t.amount, rules)}</b></div>`).join('')}</div>` : '';

function totals(game) {
  if (game.finalScores) return game.finalScores.slice(); // result entered directly, no rounds
  const t = game.players.map(() => 0);
  game.rounds.forEach(r => r.points.forEach((p, i) => (t[i] += p)));
  return t;
}
const payments = game => totals(game).map(x => payment(x, game.rules));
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
  const off = 0; // on a chair behind the rail, not nudged in over the table
  const pos = `--ix:${(v.x * off).toFixed(1)}px;--iy:${(v.y * off).toFixed(1)}px`;
  const brk = pendingBreaks[i];
  return `<div class="person" style="--rot:${seatRotation(i, n)}deg;${pos}">${avatarSvg(i, archId)}</div>
    ${streak ? `<div class="person-fx" style="${pos}">${seatFx(streak)}</div>` : ''}
    ${brk ? `<div class="person-fx" style="${pos}">${breakFx(brk)}</div>` : ''}`;
}
// Dealer button: on the felt in front of the dealer, a little to the side of the person.
// Dealer button: right next to the dealer, at their shoulder, on the side away from their name plate.
function dealerOffset(g, i) {
  const n = g.players.length;
  const v = seatInward(i, n);
  const [side, inward] = n > 8 ? [28, 10] : n >= 7 ? [34, 18] : [44, 26]; // at the shoulder, angled in towards the table
  let t = { x: -v.y, y: v.x };
  const up = plateAbove(g, i) ? -1 : 1; // the side away from the plate: up if the plate is below, down if above
  if (t.y * up > 0.001 || (Math.abs(t.y) <= 0.001 && t.x < 0)) t = { x: -t.x, y: -t.y };
  return { dx: t.x * side + v.x * inward, dy: t.y * side + v.y * inward };
}
function dealerBtn(g, i) {
  const { dx, dy } = dealerOffset(g, i);
  return `<div class="dealer-btn" style="--dx:${dx.toFixed(1)}px;--dy:${dy.toFixed(1)}px" aria-label="Giver">G</div>`;
}

// ---------- Motion after a round is saved (played once, on the game screen) ----------
// pendingMotion = { prev: totals before the round, from: who dealt it (or null), winners: [seat indexes] }
let pendingMotion = null;
const reducedMotion = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
// Count a number on a plate up (or down) from its old value. Returns when it lands (ms).
function countUp(el, from, to, delay, dur = 650) {
  if (from === to) return 0;
  const set = v => { el.textContent = v; el.className = 'seat-pts ' + cls(v); };
  set(from);
  let t0 = null; // the clock starts on the first frame, like the card animations do
  const step = now => {
    if (!el.isConnected) return;
    if (t0 === null) t0 = now + delay;
    const p = Math.min(1, Math.max(0, (now - t0) / dur));
    set(Math.round(from + (to - from) * (1 - Math.pow(1 - p, 3))));
    if (p < 1) requestAnimationFrame(step);
    else { el.classList.add('landed'); el.addEventListener('animationend', () => el.classList.remove('landed'), { once: true }); }
  };
  requestAnimationFrame(step);
  return delay + dur;
}
// Plays the card flight, the count-up and the dealer button moving on. Returns the total time in ms.
function playRoundMotion(g, m) {
  const table = app.querySelector('.g-table .round-table');
  if (!table || reducedMotion()) return 0;
  const seat = i => table.querySelector(`[data-player="${i}"]`);
  const tb = table.getBoundingClientRect();
  const mid = el => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2 - tb.left, r.top + r.height / 2 - tb.top]; };
  const personMid = i => { const s = seat(i); return s ? mid(s.querySelector('.person') || s) : null; };
  // 1) a card glides from the dealer to each winner
  let land = 0;
  const start = m.from != null ? personMid(m.from) : null;
  if (start) {
    const FLY = 620;
    m.winners.filter(w => w !== m.from).forEach((w, k) => {
      const end = personMid(w);
      if (!end) return;
      const [x0, y0] = start, dx = end[0] - x0, dy = end[1] - y0;
      const red = k % 2 === 1;
      const c = document.createElement('div');
      c.className = 'fly-card' + (red ? ' r' : '');
      c.textContent = red ? '♥' : '♠';
      c.style.left = x0 + 'px'; c.style.top = y0 + 'px';
      table.appendChild(c);
      const delay = 140 + k * 70;
      const spin = (dx >= 0 ? 1 : -1) * 14;
      c.animate([
        { transform: 'translate(-50%, -50%) rotate(0) scale(.5)', opacity: 0 },
        { transform: 'translate(-50%, -50%) rotate(0) scale(1)', opacity: 1, offset: .12 },
        { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) rotate(${spin}deg) scale(1)`, opacity: 1, offset: .82 },
        { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) rotate(${spin}deg) scale(.6)`, opacity: 0 },
      ], { duration: FLY, delay, easing: 'cubic-bezier(.65, 0, .35, 1)', fill: 'both' }).onfinish = () => c.remove();
      land = Math.max(land, delay + FLY * .82);
    });
  }
  // 2) the points count to their new totals as the cards land
  const t = totals(g);
  let done = land;
  g.players.forEach((_, i) => {
    const el = seat(i) && seat(i).querySelector('.seat-pts');
    if (el && m.prev[i] !== undefined) done = Math.max(done, countUp(el, m.prev[i], t[i], land ? land - 120 : 80));
  });
  // 3) the dealer button slides on to the next dealer
  const btn = table.querySelector('.dealer-btn');
  const oldSeat = m.from != null ? seat(m.from) : null;
  const newSeat = btn && btn.closest('[data-player]');
  if (btn && oldSeat && newSeat && newSeat !== oldSeat) {
    const nw = mid(newSeat), o = mid(oldSeat);
    const offNew = dealerOffset(g, +newSeat.dataset.player), offOld = dealerOffset(g, m.from);
    const ddx = o[0] + offOld.dx - (nw[0] + offNew.dx), ddy = o[1] + offOld.dy - (nw[1] + offNew.dy);
    const base = `translate(-50%, -50%) translate(${offNew.dx}px, ${offNew.dy}px)`;
    const GLIDE = 560, delay = Math.max(250, land);
    btn.animate([
      { transform: `${base} translate(${ddx}px, ${ddy}px)` },
      { transform: `${base} translate(${ddx * .5}px, ${ddy * .5}px) scale(1.12)`, offset: .5 },
      { transform: base },
    ], { duration: GLIDE, delay, easing: 'cubic-bezier(.22, 1, .36, 1)', fill: 'backwards' });
    done = Math.max(done, delay + GLIDE);
  }
  // 4) the newest stretch of each line on the chart draws itself in
  app.querySelectorAll('.felt-chart .seg-new').forEach(l => {
    const len = l.getTotalLength ? l.getTotalLength() : 0;
    if (!len) return;
    l.animate([{ strokeDasharray: `${len}`, strokeDashoffset: len }, { strokeDasharray: `${len}`, strokeDashoffset: 0 }],
      { duration: 520, delay: Math.max(200, land - 100), easing: 'cubic-bezier(.22, 1, .36, 1)', fill: 'backwards' });
  });
  app.querySelectorAll('.felt-chart .end').forEach(c => c.animate([{ opacity: 0, transform: 'scale(.4)' }, { opacity: 1, transform: 'scale(1)' }],
    { duration: 300, delay: Math.max(200, land - 100) + 420, easing: 'cubic-bezier(.22, 1, .36, 1)', fill: 'backwards' }));
  return done;
}
// The name pill sits directly below the person, so it never covers them.
function plateStyle(g, i) {
  const n = g.players.length;
  const v = seatInward(i, n);
  if (n > 8) { // very full table: pill on the outside of the ring instead
    const out = -(16 + Math.abs(v.x) * 28); // pills are wide, so push side ones further out
    return `--ox:${(v.x * out).toFixed(1)}px;--oy:${(v.y * out).toFixed(1)}px`;
  }
  const gap = n >= 7 ? 30 : 44; // half the person's height + a small gap
  // top half of the table: the plate goes behind the person (above), so it never covers the table
  return `--ox:0px;--oy:${plateAbove(g, i) ? -gap : gap}px`;
}
// Seats in the top half of the table have their plate above the person, the rest below.
function plateAbove(g, i) { const n = g.players.length; return n <= 8 && seatInward(i, n).y > 0.3; }
function celebrate(kind = 'game') {
  feedback(kind); // fanfare + vibration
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
  const cards0 = app.querySelector('.game-grid .g-cards'); if (cards0) cards0.style.marginTop = '';
  right.querySelectorAll('h2').forEach(h => (h.style.marginTop = ''));
  if (getComputedStyle(app.querySelector('.game-grid')).display !== 'grid') return;
  const f = felt.getBoundingClientRect(), r = right.getBoundingClientRect();
  const shift = (f.top + f.height / 2) - (r.top + r.height / 2);
  right.style.marginTop = Math.max(0, Math.round(shift)) + 'px';
  // the archetypes' heading lines up with the chart's heading on the right
  const cards = app.querySelector('.game-grid .g-cards'), ch = [...right.querySelectorAll('h2')].find(h => h.nextElementSibling && h.nextElementSibling.classList.contains('chart'));
  if (cards && ch) {
    cards.style.marginTop = ''; ch.style.marginTop = '';
    const d = Math.round(ch.getBoundingClientRect().top - cards.getBoundingClientRect().top);
    // move whichever heading sits higher down to the other one
    if (d > 0) cards.style.marginTop = d + 'px';
    else if (d < 0) {
      ch.style.marginTop = (parseFloat(getComputedStyle(ch).marginTop) - d) + 'px';
      // pushing the chart down can move things around it, so measure once more and correct the rest
      const d2 = Math.round(ch.getBoundingClientRect().top - cards.getBoundingClientRect().top);
      if (d2) ch.style.marginTop = (parseFloat(ch.style.marginTop) - d2) + 'px';
    }
  }
}
window.addEventListener('resize', () => alignScoreToTable());

// Who deals round k (0-based)?
// 4 players: starts with g.firstDealer (default the first player) and moves one seat every round.
// More than 4: the player who has just gone over deals (the one sitting right before the 4 who play),
// then sits over until the rotation brings him back in.
function dealerOf(g, k) {
  const n = g.players.length;
  const seated = k < g.rounds.length ? seatedOf(g.rounds[k]) : nextSeated(g);
  if (n > 4 && seated.length) {
    const out = allIdx(g).filter(j => !seated.includes(j) && seated.includes((j + 1) % n));
    if (out.length) return out[0];
  }
  const start = ((g.firstDealer || 0) + k) % n;
  for (let s = 0; s < n; s++) { const i = (start + s) % n; if (seated.includes(i)) return i; }
  return seated[0];
}
// Make player i the dealer of the next round (the following rounds continue from there).
function setDealer(g, i) {
  const n = g.players.length;
  g.firstDealer = (((i - g.rounds.length) % n) + n) % n;
}

// Hover bubble over a person at the table (computers): their streak and archetype.
// On a phone, tapping the person opens the player card, which shows the same.
function seatTip(arch, s, below) {
  const lines = [];
  if (s) lines.push(`<span class="st-row">${emblem(s.kind === 'hot' ? 'flame' : 'snow')}${s.kind === 'hot' ? 'Vundet' : 'Tabt'} ${s.n} i træk</span>`);
  if (arch.length) lines.push(`<span class="st-row">${emblem(arch[0].emoji)}${esc(arch[0].name)}</span>`);
  return lines.length ? `<div class="seat-tip ${below ? 'below' : ''}" role="tooltip">${lines.join('')}</div>` : '';
}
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
    endHint = `<div class="notice">${icon('warning')} Mangler runder: ${behind.map(b => `<b>${esc(b.name)}</b> ${b.missing}`).join(' · ')}</div>`;
  }
  const next = nextSeated(g);
  const choosing = extra && !g.rounds.length; // pick the 4 who start, before round 1
  const ready = next.length === 4;
  let table;
  let cardsRow = '';
  if (choosing) {
    table = `<p class="hint center">Vælg de fire spillere, der starter. Derefter rykker bordet én plads med uret for hver runde.</p>
      ${roundTable(g.players.length, i => `${personHtml(g, i, null)}
          <div class="plate ${plateAbove(g, i) ? 'above' : ''}" style="${plateStyle(g, i)}"><span class="seat-name">${esc(g.players[i])}</span>
          ${next.includes(i) ? '<span class="pl-tag">starter</span>' : ''}</div>`,
        { cls: i => 'avatar-seat tap ' + (next.includes(i) ? 'on' : ''), attr: i => `data-start="${i}"`,
          center: `<div class="felt-kicker">Startere</div><div class="felt-num">${next.length}/4</div><div class="felt-rule">♠</div><div class="felt-who">valgt</div>` })}`;
  } else {
    const live = gameLive(g); // archetypes + streaks for this game
    const dealer = ready ? dealerOf(g, g.rounds.length) : -1;
    // who bids first: the first player at the table clockwise after the dealer
    let first = -1;
    if (dealer >= 0) for (let k = 1; k <= g.players.length; k++) { const j = (dealer + k) % g.players.length; if (next.includes(j)) { first = j; break; } }
    table = roundTable(g.players.length, i => {
      const a = live.archetypes[i];
      const s = live.streakLevel[i];
      return `${personHtml(g, i, a[0] ? a[0].id : null, s)}${i === dealer ? dealerBtn(g, i) : ''}
        ${seatTip(a, s, plateAbove(g, i))}
        <div class="plate ${plateAbove(g, i) ? 'above' : ''}" style="${plateStyle(g, i)}">
          ${a.length ? `<span class="pl-arch">${emblem(a[0].emoji)}</span>` : ''}
          <span class="seat-name">${esc(g.players[i])}</span>
          <span class="seat-pts ${cls(t[i])}">${t[i]}</span>
          ${(() => { // one caption line under the plate: sitting over / bids first, and a streak count
            const word = extra && !next.includes(i) ? (i === dealer ? 'giver' : 'over') : i === first ? 'melder først' : '';
            return word ? `<span class="pl-tag ${i === first ? 'first' : ''}">${word}</span>` : '';
          })()}
        </div>`;
    }, {
      cls: i => ['avatar-seat tap', extra && !next.includes(i) ? 'out' : '', live.streakLevel[i] ? live.streakLevel[i].kind + live.streakLevel[i].level : ''].join(' '),
      attr: i => `data-player="${i}"`,
      center: `<div class="felt-kicker">Runde</div><div class="felt-num">${g.rounds.length + 1}</div><div class="felt-rule">♠</div>
        ${dealer >= 0 ? `<div class="felt-who"><span>Giver</span>${esc(g.players[dealer])}</div>` : ''}`,
    });
    cardsRow = archCardsRow(g, live);
  }
  // Phone: one column in this order. Large screens: a grid where "+ Ny runde" lines up with
  // the Fortryd/Afslut buttons, and the archetypes sit in the right column below them.
  app.innerHTML = `${gameCodeBar(g)}<div class="game-grid">
    <div class="g-table">${table}</div>
    <div class="g-new"><button class="primary" data-go="#round/${id}" ${ready ? '' : 'disabled'}>+ Ny runde</button></div>
    ${cardsRow ? `<div class="g-cards">${cardsRow}</div>` : ''}
    <div class="g-right">
      <div class="g-score">${scoreTable(g, { editable: true })}${endHint}${scoreChart(g)}</div>
    </div>
    <div class="g-btns"><div class="row">
      ${g.rounds.length ? `<button id="undo">Fortryd runde</button>` : ''}
      <button id="end" ${ok ? '' : 'disabled'}>Afslut spil</button>
      <button class="home-inline" data-go="#">Hjem</button>
    </div></div>
    <div class="g-home"><button data-go="#">Hjem</button></div>
  </div>`;
  alignScoreToTable();
  // Long round list: it scrolls inside its box with the names fixed on top; start at the newest rounds.
  app.querySelectorAll('.table-wrap.tall').forEach(w => (w.scrollTop = w.scrollHeight));
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => requestAnimationFrame(alignScoreToTable));
  app.querySelectorAll('[data-player]').forEach(s => s.onclick = () => showPlayerSheet(g, +s.dataset.player));
  app.querySelectorAll('[data-edit]').forEach(tr => tr.onclick = () => go(`#round/${id}/${tr.dataset.edit}`));
  // After saving a round: play the motion first, then any streak / archetype pop-ups.
  const motion = pendingMotion; pendingMotion = null;
  const wait = motion && !choosing ? playRoundMotion(g, motion) : 0;
  if (pendingEvents.length) {
    const ev = pendingEvents, here = location.hash; pendingEvents = [];
    if (wait) setTimeout(() => { if (location.hash === here) showEvents(ev); }, wait + 150); else showEvents(ev);
  }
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
  if (undo) undo.onclick = () => {
    const k = g.rounds.length, gone = g.rounds.pop();
    updateGame(g); viewGame(id);
    showUndo(`Runde ${k} er fjernet`, () => {
      const g2 = getGame(id); if (!g2) return;
      if (!g2.rounds.some(x => x.id && x.id === gone.id)) { g2.rounds.push(gone); updateGame(g2); }
      if (location.hash === '#game/' + id) viewGame(id);
    });
  };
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

const PENCIL = '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path fill="currentColor" d="M16.9 3.6a2 2 0 0 1 2.8 0l.7.7a2 2 0 0 1 0 2.8L9.6 17.9l-4.3 1.2a.6.6 0 0 1-.7-.7l1.2-4.3L16.9 3.6zM15.5 7 7.5 15l-.6 2.1 2.1-.6 8-8L15.5 7z"/></svg>';
function scoreTable(g, opts = {}) {
  if (g.finalScores) {
    return `<h2>Indtastet resultat</h2><div class="table-wrap"><table class="score">
      <tr><th class="game-col">Spiller</th><th>Point</th>${hasMoney(g.rules) ? '<th>Penge</th>' : ''}</tr>
      ${g.players.map((p, i) => `<tr><td class="game" style="color:var(--text);font-size:14px">${esc(p)}</td>
        <td class="${cls(g.finalScores[i])}">${fmt(g.finalScores[i])}</td>${hasMoney(g.rules) ? `<td>${payLabel(g.finalScores[i], g.rules)}</td>` : ''}</tr>`).join('')}
    </table></div>`;
  }
  if (!g.rounds.length) return '<p class="hint" style="text-align:center">Ingen runder endnu.</p>';
  const t = totals(g);
  const n = g.players.length;
  return `<h2>Runder</h2>
    <div class="table-wrap ${g.rounds.length > 8 ? 'tall' : ''}"><table class="score ${n > 5 ? 'many' : ''} ${opts.editable ? 'editable' : ''}">
    <tr><th class="game-col" aria-label="Runde"></th>${g.players.map(p => `<th>${esc(p)}</th>`).join('')}${opts.editable ? '<th class="edit-col"></th>' : ''}</tr>
    ${g.rounds.map((r, k) => {
      const seated = seatedOf(r);
      return `<tr ${opts.editable ? `data-edit="${k}" title="Ret runde ${k + 1}"` : ''}>
      <td class="game">${k + 1}. ${esc(roundLabel(r) + roundOutcome(r, g.players))}</td>
      ${r.points.map((p, i) => seated.includes(i) ? `<td class="${cls(p)}">${fmt(p)}</td>` : `<td class="out">–</td>`).join('')}
      ${opts.editable ? `<td class="edit-col"><span class="edit-ic" aria-label="Ret runde ${k + 1}">${PENCIL}</span></td>` : ''}
    </tr>`;
    }).join('')}
    <tr class="total"><td class="game">Total</td>${t.map(x => `<td class="${cls(x)}">${x}</td>`).join('')}${opts.editable ? '<td class="edit-col"></td>' : ''}</tr>
  </table></div>
  `;
}

// Line chart of each player's running score, round by round (from 2 rounds on).
// Player colours on the felt: validated for colour-blind separation and contrast on the dark felt
// (dataviz validator, dark mode, surface #123a28). Fixed order: player 1 is always brass gold.
const CHART_COLORS = ['#d4a03a', '#d24f5c', '#5b8ad6', '#55b985', '#cf7433', '#a27bcc', '#9aab3c', '#cc7399']; // gold, red, blue, green, copper, plum, olive, rose (CVD-checked on the felt)
const signed = v => (v > 0 ? '+' + v : v < 0 ? '−' + Math.abs(v) : '0');
// Smooth line through the points that never bulges past them (monotone cubic). Returns one
// "C …" segment per step, so the newest step can be drawn on its own.
function smoothSegs(P) {
  const n = P.length, d = [], m = [];
  for (let i = 0; i < n - 1; i++) d[i] = (P[i + 1][1] - P[i][1]) / (P[i + 1][0] - P[i][0]);
  m[0] = d[0]; m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2;
  for (let i = 0; i < n - 1; i++) {
    if (d[i] === 0) { m[i] = 0; m[i + 1] = 0; continue; }
    const a = m[i] / d[i], b = m[i + 1] / d[i], q = a * a + b * b;
    if (q > 9) { const t = 3 / Math.sqrt(q); m[i] = t * a * d[i]; m[i + 1] = t * b * d[i]; }
  }
  const f = v => v.toFixed(1);
  return P.slice(0, -1).map((p, i) => {
    const [x0, y0] = p, [x1, y1] = P[i + 1], h = (x1 - x0) / 3;
    return `C${f(x0 + h)},${f(y0 + m[i] * h)} ${f(x1 - h)},${f(y1 - m[i + 1] * h)} ${f(x1)},${f(y1)}`;
  });
}
function scoreChart(g) {
  if (g.finalScores || g.rounds.length < 2) return '';
  const series = g.players.map(() => [0]);
  g.rounds.forEach(r => series.forEach((s, i) => s.push(s[s.length - 1] + (r.points[i] || 0))));
  const all = series.flat();
  let lo = Math.min(0, ...all), hi = Math.max(0, ...all);
  if (hi - lo < 10) { hi += 5; lo -= 5; }
  const pad = (hi - lo) * .08; hi += pad; lo -= pad;
  const phone = window.innerWidth < 600; // draw at about the real size, so the labels stay readable
  const W = phone ? 340 : 560, H = phone ? 230 : 270, L = 30, R = phone ? 74 : 92, T = 26, B = 26;
  const rounds = g.rounds.length;
  const x = k => L + (k * (W - L - R)) / rounds;
  const y = v => T + ((hi - v) * (H - T - B)) / (hi - lo);
  const stepRaw = (hi - lo) / 4, mag = 10 ** Math.floor(Math.log10(stepRaw));
  const step = [1, 2, 5, 10].map(m => m * mag).find(s => s >= stepRaw);
  const ticks = [];
  for (let v = Math.ceil(lo / step) * step; v <= hi; v += step) ticks.push(v);
  const xEvery = Math.ceil(rounds / (phone ? 6 : 10));
  const xTicks = Array.from({ length: rounds + 1 }, (_, k) => k).filter(k => k % xEvery === 0 || k === rounds);
  const color = i => CHART_COLORS[i % CHART_COLORS.length];
  const final = series.map(s => s[s.length - 1]);
  const best = Math.max(...final);
  const P = s => s.map((v, k) => [x(k), y(v)]);
  const M = p => `M${p[0].toFixed(1)},${p[1].toFixed(1)}`;
  // names at the line ends, pushed apart so they never sit on top of each other
  const gapY = phone ? 13 : 15;
  const labels = final.map((v, i) => ({ i, y: y(v) })).sort((a, b) => a.y - b.y);
  labels.forEach((l, k) => { if (k && l.y < labels[k - 1].y + gapY) l.y = labels[k - 1].y + gapY; });
  const over = labels.length ? labels[labels.length - 1].y - (H - B) : 0;
  if (over > 0) labels.forEach(l => (l.y -= over));
  labels.forEach((l, k) => { if (k && l.y < labels[k - 1].y + gapY) l.y = labels[k - 1].y + gapY; });
  const short = p => (p.length > 8 ? p.slice(0, 7) + '…' : p);
  const z = y(0);
  // standings under the chart, best first
  const order = final.map((v, i) => i).sort((a, b) => final[b] - final[a]);
  return `<h2>Udvikling</h2>
  <div class="chart felt-chart ornate">
    <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Stillingen runde for runde"
      data-series='${JSON.stringify(series)}' data-names='${esc(JSON.stringify(g.players))}' data-l="${L}" data-r="${R}" data-w="${W}">
      <rect x="${L}" y="${T}" width="${W - L - R}" height="${Math.max(0, z - T)}" class="band-up"/>
      <rect x="${L}" y="${z}" width="${W - L - R}" height="${Math.max(0, H - B - z)}" class="band-down"/>
      ${ticks.map(v => `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" class="${v === 0 ? 'zero' : 'grid'}"/>
        <text x="${L - 7}" y="${y(v) + 4}" class="ylab ${v === 0 ? 'z' : ''}">${signed(v)}</text>`).join('')}
      ${xTicks.map(k => `<text x="${x(k)}" y="${H - 8}" class="xlab">${k}</text>`).join('')}
      <text x="${W - R}" y="${H - 8}" dx="14" class="xcap">runde</text>
      ${series.map((s, i) => {
        const p = P(s), seg = smoothSegs(p), lead = final[i] === best && best > 0;
        const full = M(p[0]) + seg.join(''), older = M(p[0]) + seg.slice(0, -1).join(''), newest = M(p[p.length - 2]) + seg[seg.length - 1];
        return `<g class="series ${lead ? 'lead' : ''}" style="--c:${color(i)}">
          <path d="${full}" class="under"/>${seg.length > 1 ? `<path d="${older}" class="line"/>` : ''}<path d="${newest}" class="line seg-new"/>
          ${rounds <= 24 ? p.slice(1, -1).map(q => `<circle cx="${q[0].toFixed(1)}" cy="${q[1].toFixed(1)}" r="2.4" class="pt"/>`).join('') : ''}
          <circle cx="${x(rounds)}" cy="${y(final[i])}" r="${lead ? 5 : 4}" class="end"/>
          ${lead ? `<g class="crown" transform="translate(${(x(rounds) - 8).toFixed(1)} ${(y(final[i]) - 20).toFixed(1)}) scale(.68)"><path d="M3 15L2 5l5.5 4L12 2l4.5 7L22 5l-1 10z"/><path d="M3 15h18" class="crown-band"/></g>` : ''}
        </g>`;
      }).join('')}
      ${labels.map(l => `<g class="end-label ${final[l.i] === best && best > 0 ? 'lead' : ''}" transform="translate(${x(rounds) + 10} ${l.y.toFixed(1)})">
        ${Math.abs(l.y - y(final[l.i])) > 2 ? `<line x1="-8" y1="${(y(final[l.i]) - l.y).toFixed(1)}" x2="-2" y2="0" class="leader"/>` : ''}
        <text y="4"><tspan class="nm">${esc(short(g.players[l.i]))}</tspan> <tspan class="v ${cls(final[l.i])}">${signed(final[l.i])}</tspan></text>
      </g>`).join('')}
      <line class="cross" x1="0" x2="0" y1="${T}" y2="${H - B}" style="display:none"/>
      <rect class="hit" x="${L}" y="${T}" width="${W - L - R}" height="${H - T - B}"/>
    </svg>
    <div class="chart-tip" hidden></div>
    <div class="chart-legend">${order.map((i, k) => `<span class="${final[i] === best && best > 0 ? 'lead' : ''}"><em>${k + 1}</em><i style="background:${color(i)}"></i>${esc(g.players[i])} <b class="${cls(final[i])}">${signed(final[i])}</b></span>`).join('')}</div>
  </div>`;
}
// Hover / touch on the chart: a brass crosshair and the standings after that round.
document.addEventListener('pointermove', e => chartHover(e));
document.addEventListener('pointerdown', e => chartHover(e));
document.addEventListener('pointerleave', e => { if (e.target.closest && e.target.closest('.felt-chart')) chartHover(null, e.target.closest('.felt-chart')); }, true);
function chartHover(e, leaving) {
  const box = leaving || (e && e.target.closest && e.target.closest('.felt-chart'));
  if (!box) return;
  const svg = box.querySelector('svg'), tip = box.querySelector('.chart-tip'), cross = svg.querySelector('.cross');
  if (leaving || !e.target.closest('svg')) { tip.hidden = true; cross.style.display = 'none'; return; }
  const series = JSON.parse(svg.dataset.series), names = JSON.parse(svg.dataset.names);
  const L = +svg.dataset.l, R = +svg.dataset.r, W = +svg.dataset.w;
  const rect = svg.getBoundingClientRect(), sx = (e.clientX - rect.left) * (W / rect.width);
  const rounds = series[0].length - 1;
  const k = Math.max(0, Math.min(rounds, Math.round(((sx - L) / (W - L - R)) * rounds)));
  const cx = L + (k * (W - L - R)) / rounds;
  cross.setAttribute('x1', cx); cross.setAttribute('x2', cx); cross.style.display = '';
  const rows = series.map((s, i) => ({ i, v: s[k] })).sort((a, b) => b.v - a.v);
  tip.innerHTML = `<div class="tt-h">${k ? 'Efter runde ' + k : 'Start'}</div>${rows.map(r => `<div><i style="background:${CHART_COLORS[r.i % CHART_COLORS.length]}"></i>${esc(names[r.i])}<b class="${cls(r.v)}">${signed(r.v)}</b></div>`).join('')}`;
  tip.hidden = false;
  const px = (cx / W) * rect.width, bw = box.getBoundingClientRect();
  const left = rect.left - bw.left + px, tw = tip.offsetWidth;
  tip.style.left = Math.max(6, Math.min(bw.width - tw - 6, left + (left > bw.width / 2 ? -tw - 12 : 12))) + 'px';
}

// Round entry. The draft lives in memory while the user fills it in.
let draft = null;
// Fill the form from a saved round, so it can be corrected.
function draftFromRound(g, k) {
  const r = g.rounds[k];
  const gt = gameType(r.type);
  const isSol = !gt.table;
  const bidder = r.bidder != null ? r.bidder : r.callers[0];
  const others = r.callers.filter(i => i !== bidder);
  const results = {};
  if (isSol) r.callers.forEach(c => { results[c] = r.multi ? r.winners.includes(c) : !!r.won; });
  return {
    gameId: g.id, edit: k, seated: seatedOf(r).slice(), type: r.type, bid: gt.table ? r.bid : null, clubs: !!r.clubs,
    bidder, partner: isSol ? null : (others.length ? others[0] : -1), stik: gt.table ? r.stik : null, won: null,
    joined: isSol ? others : [], joinDone: isSol, results,
  };
}
function viewRound(id, editK) {
  const g = getGame(id);
  if (!g) return go('#');
  const n = g.players.length;
  const editing = editK !== undefined && editK !== '' && g.rounds[+editK] ? +editK : null;
  if (editK !== undefined && editK !== '' && editing === null) return go('#game/' + id);
  if (editing === null && nextSeated(g).length !== 4) return go('#game/' + id); // starting 4 not chosen yet
  if (!draft || draft.gameId !== id || (draft.edit ?? null) !== editing) {
    // bidder = who melds (highest bid). partner: null = not chosen yet, -1 = plays alone (1 mod 3)
    draft = editing !== null ? draftFromRound(g, editing)
      : { gameId: id, edit: null, seated: nextSeated(g), type: null, bid: null, clubs: false, bidder: null, partner: null, stik: null, won: null, joined: [], joinDone: false, results: {} };
    // A new round starts with the last round's game and bid already chosen: a repeat is two taps.
    const last = editing === null && g.rounds[g.rounds.length - 1];
    if (last && gameRules(g).games.includes(last.type)) {
      const lt = gameType(last.type);
      draft.type = last.type; draft.bid = lt.table ? last.bid : null; draft.clubs = lt.table ? !!last.clubs : false;
      draft.remembered = true;
    }
  }
  const d = draft;
  const R = gameRules(g); // this game's own games and points
  const gt = d.type && gameType(d.type);
  // Sol games: one person melds, others may join (each plays their own sol), then win/lose per person.
  const isSol = !!gt && !gt.table;
  const multi = isSol && d.joined.length > 0;
  d.callers = d.bidder === null ? []
    : isSol ? [d.bidder, ...d.joined]
    : d.partner === null || d.partner < 0 ? [d.bidder] : [d.bidder, d.partner];
  const extra = n > 4;

  const chip = (attr, val, on, label) => `<button data-${attr}="${val}" class="${on ? 'on' : ''}">${label}</button>`;

  let html = editing !== null ? `<h1>Ret runde ${editing + 1}</h1>` : `<h1>Runde ${g.rounds.length + 1}</h1>`;
  if (editing === null) html += `<p class="hint center dealer-line">${esc(g.players[dealerOf(g, g.rounds.length)])} giver kort</p>`;
  if (extra) {
    const out = allIdx(g).filter(i => !d.seated.includes(i)).map(i => esc(g.players[i]));
    html += `<p class="hint center">Ved bordet: <b>${d.seated.map(i => esc(g.players[i])).join(', ')}</b><br>Sidder over: ${out.join(', ')}</p>`;
  }
  const seatedDone = d.seated.length === 4;
  if (seatedDone) {
    html += `<h2>Hvilket spil?</h2>
      <div class="chips cards">${GAME_TYPES.filter(t => R.games.includes(t.id) || d.type === t.id).map(t => {
        const [corner, sym, red] = TYPE_ICON[t.id];
        return chip('type', t.id, d.type === t.id,
          `<span class="corner ${red}">${corner}</span><span class="sym ${red}">${sym}</span><span>${t.name}</span><span class="corner br ${red}" aria-hidden="true">${corner}</span>`);
      }).join('')}</div>`;
  }
  const leftEnd = html.length; // on wide screens: game choice left, the rest right
  if (seatedDone && gt && gt.table) {
    html += `<h2>Hvor mange stik er meldt?</h2>
      <div class="chips cols7">${bidsOf(R).map(b => chip('bid', b, d.bid === b, b)).join('')}</div>`;
    if (gt.trump && R.clubs) html += `<h2>Trumf</h2>
      <div class="chips">${chip('clubs', 0, !d.clubs, 'Almindelig')}${chip('clubs', 1, d.clubs, '♣ Klør · dobbelt')}</div>`;
  }
  const bidDone = seatedDone && gt && (!gt.table || d.bid);
  if (bidDone) {
    html += `<h2>Hvem melder?</h2>      <div class="chips">${d.seated.map(i => chip('bidder', i, d.bidder === i, esc(g.players[i]))).join('')}</div>`;
  }
  if (bidDone && d.bidder !== null && isSol) {
    const sol = gt.name.toLowerCase();
    html += `<h2>Hvem går med?</h2>
      <p class="hint">Vælg dem, der også spiller ${sol} – hver spiller sin egen.</p>
      <div class="chips">${d.seated.filter(i => i !== d.bidder).map(i => chip('join', i, d.joined.includes(i), esc(g.players[i]))).join('')}
        ${chip('join', -1, d.joinDone && !d.joined.length, `Ingen – kun ${esc(g.players[d.bidder])}`)}</div>`;
  } else if (bidDone && d.bidder !== null) {
    html += `<h2>Makker?</h2>
      <div class="chips">${d.seated.filter(i => i !== d.bidder).map(i => chip('partner', i, d.partner === i, esc(g.players[i]))).join('')}
        ${chip('partner', -1, d.partner === -1, 'Ingen – alene (1 mod 3)')}</div>`;
  }
  const callersDone = bidDone && d.bidder !== null && (isSol ? d.joinDone : d.partner !== null);
  if (callersDone && isSol) {
    html += `<h2>${d.callers.length > 1 ? 'Hvem vandt og tabte?' : `Vandt ${esc(g.players[d.bidder])}?`}</h2>
      ${d.callers.map(i => `<div class="sol-result">${d.callers.length > 1 ? `<span class="sol-name">${esc(g.players[i])}</span>` : ''}
        <div class="chips">${chip('res', i + ':1', d.results[i] === true, 'Vundet')}${chip('res', i + ':0', d.results[i] === false, 'Tabt')}</div></div>`).join('')}`;
  } else if (callersDone) {
    const who = d.callers.map(i => esc(g.players[i])).join(' & ');
    if (gt.table) {
      html += `<h2>Hvor mange stik fik ${who}?</h2>
        <div class="chips cols7 red">${Array.from({ length: 14 }, (_, k) => chip('stik', k, d.stik === k, k)).join('')}</div>`;
    } else {
      html += `<h2>Vandt ${who}?</h2>
        <div class="chips">${chip('won', 1, d.won === true, 'Vundet')}${chip('won', 0, d.won === false, 'Tabt')}</div>`;
    }
  }
  const complete = callersDone && (isSol ? d.callers.every(i => d.results[i] !== undefined) : gt.table ? d.stik !== null : d.won !== null);
  const winners = isSol ? d.callers.filter(i => d.results[i] === true) : [];
  const buildRound = () => ({
    type: d.type, bid: gt.table ? d.bid : null, clubs: gt.trump && R.clubs ? d.clubs : false, seated: d.seated.slice(),
    bidder: d.bidder, // who melded (the other caller, if any, is the partner)
    callers: d.callers.slice().sort((a, b) => a - b), stik: gt.table ? d.stik : null,
    won: gt.table ? null : isSol ? winners.length > 0 : d.won,
    ...(multi ? { multi: true, winners: winners.slice().sort((a, b) => a - b) } : {}),
  });
  if (complete) {
    const r = buildRound();
    const pts = roundPoints(r, n, g.rules);
    html += `<div class="card preview">
      <div class="result-msg">${multi
        ? (r.winners.length ? `${r.winners.map(i => esc(g.players[i])).join(' & ')} vandt` : 'Alle sol-spillere tabte')
        : `${d.callers.map(i => esc(g.players[i])).join(' & ')} ${callerWon(r) ? 'vandt' : 'tabte'}`} – takst ${roundValue(r, g.rules)}</div>
      <table class="score"><tr>${d.seated.map(i => `<th style="color:var(--ink-soft)">${esc(g.players[i])}</th>`).join('')}</tr>
      <tr>${d.seated.map(i => pts[i]).map(p => `<td style="color:${p > 0 ? 'var(--green-ink)' : p < 0 ? 'var(--red)' : 'inherit'};font-weight:700;font-size:18px">${fmt(p)}</td>`).join('')}</tr></table>
    </div>`;
  }
  html += `<button class="primary" id="save" ${complete ? '' : 'disabled'}>${editing !== null ? 'Gem ændringer' : 'Gem runde'}</button>
    <button id="cancel">Annuller</button>
    ${editing !== null ? '<button class="danger" id="delround">Slet runde</button>' : ''}`;
  app.innerHTML = `<div class="split"><div class="col">${html.slice(0, leftEnd)}</div>
    <div class="col">${html.slice(leftEnd)}</div></div>`;

  app.querySelectorAll('[data-type]').forEach(b => b.onclick = () => {
    d.type = b.dataset.type; d.stik = null; d.won = null; d.results = {};
    if (!gameType(d.type).table) { d.partner = null; }
    if (!gameType(d.type).table) d.bid = null;
    viewRound(id, editK);
  });
  app.querySelectorAll('[data-bid]').forEach(b => b.onclick = () => { d.bid = +b.dataset.bid; viewRound(id, editK); });
  app.querySelectorAll('[data-clubs]').forEach(b => b.onclick = () => { d.clubs = b.dataset.clubs === '1'; viewRound(id, editK); });
  app.querySelectorAll('[data-bidder]').forEach(b => b.onclick = () => {
    d.bidder = +b.dataset.bidder;
    if (d.partner === d.bidder) d.partner = null;
    d.joined = d.joined.filter(x => x !== d.bidder); d.results = {};
    viewRound(id, editK);
  });
  app.querySelectorAll('[data-partner]').forEach(b => b.onclick = () => { d.partner = +b.dataset.partner; viewRound(id, editK); });
  app.querySelectorAll('[data-stik]').forEach(b => b.onclick = () => { d.stik = +b.dataset.stik; viewRound(id, editK); });
  app.querySelectorAll('[data-won]').forEach(b => b.onclick = () => { d.won = b.dataset.won === '1'; viewRound(id, editK); });
  app.querySelectorAll('[data-join]').forEach(b => b.onclick = () => {
    const i = +b.dataset.join;
    d.joined = i < 0 ? [] : d.joined.includes(i) ? d.joined.filter(x => x !== i) : [...d.joined, i];
    d.joinDone = true;
    Object.keys(d.results).forEach(k => { if (+k !== d.bidder && !d.joined.includes(+k)) delete d.results[k]; });
    viewRound(id, editK);
  });
  app.querySelectorAll('[data-res]').forEach(b => b.onclick = () => {
    const [i, v] = b.dataset.res.split(':').map(Number);
    d.results[i] = v === 1;
    viewRound(id, editK);
  });
  document.getElementById('cancel').onclick = () => { draft = null; go('#game/' + id); };
  const delRound = document.getElementById('delround');
  if (delRound) delRound.onclick = () => askConfirm(`Slet runde ${editing + 1}? Pointene bliver regnet om.`, () => {
    g.rounds.splice(editing, 1); updateGame(g); draft = null; go('#game/' + id);
  }, 'Slet');
  document.getElementById('save').onclick = e => {
    if (!complete || e.currentTarget.disabled) return;
    e.currentTarget.disabled = true; // a quick double tap must not save the round twice
    const r = buildRound();
    r.points = roundPoints(r, n, g.rules);
    feedback('round');
    if (editing !== null) { // correcting an old round: replace it, no streak pop-ups
      r.id = g.rounds[editing].id || roundId();
      pendingMotion = { prev: totals(g), from: null, winners: [] }; // only the totals count to their new values
      g.rounds[editing] = r; updateGame(g); draft = null; go('#game/' + id); return;
    }
    r.id = roundId();
    pendingMotion = { prev: totals(g), from: dealerOf(g, g.rounds.length), winners: allIdx(g).filter(i => r.points[i] > 0) };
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
    const no = g.rounds.length;
    showUndo(`Runde ${no} er gemt`, () => {
      const g2 = getGame(id); if (!g2) return;
      g2.rounds = g2.rounds.filter(x => x.id !== r.id); updateGame(g2);
      pendingEvents = []; pendingMotion = null;
      document.querySelectorAll('.event-overlay, .overlay.events').forEach(o => o.remove());
      if (location.hash === '#game/' + id) viewGame(id);
    });
  };
}

// The podium: three felt plinths with a metal band (gold, silver, bronze) under a spotlight.
// The height follows the place, so a shared place stands equally tall; the winner gets the crown.
// list: [{ name, pts, place }] in rank order (1st, 2nd, 3rd).
function podiumHtml(list, rest = []) {
  const slot = (pos, x) => {
    if (!x) return '<div class="p3-slot empty"></div>';
    const at = Math.min(x.place, 3);
    return `<div class="p3-slot p${pos} at${at}">
      ${at === 1 ? `<div class="p3-crown">${emblem('crown')}</div>` : ''}
      <div class="p3-who"><b class="p3-name">${esc(x.name)}</b><span class="p3-pts ${cls(x.pts)}">${fmt(x.pts)}</span></div>
      <div class="p3-block"><i class="p3-band"></i><span class="p3-num">${x.place}</span></div>
    </div>`;
  };
  return `<div class="podium3">
    <div class="p3-light" aria-hidden="true"></div>
    ${slot(2, list[1])}${slot(1, list[0])}${slot(3, list[2])}
    <div class="p3-floor" aria-hidden="true"></div>
  </div>
  ${rest.length ? `<div class="p3-rest">${rest.map(x => `<span><em>${x.place}.</em> ${esc(x.name)} <b class="${cls(x.pts)}">${fmt(x.pts)}</b></span>`).join('')}</div>` : ''}`;
}
function viewPodium(id) {
  const g = getGame(id);
  if (!g) return go('#');
  const r = ranking(g);
  // Podium order on screen: 2nd, 1st, 3rd (uses rank positions so ties still fill the podium)
  const top = r.filter(x => x.place === 1);
  const winners = top.map(x => esc(x.name)).join(' & ');
  const played = playedCounts(g);
  const live = g.rounds.length ? gameLive(g) : null;
  const t = totals(g);
  const place = i => 1 + t.filter(v => v > t[i]).length;
  // the table from the game, everyone in their seat; the winner gets the crown and sits in the middle of the felt
  const table = live ? roundTable(g.players.length, i => {
    const a = live.archetypes[i];
    const win = place(i) === 1;
    return `${personHtml(g, i, a[0] ? a[0].id : null)}
      <div class="plate ${plateAbove(g, i) ? 'above' : ''} ${win ? 'win' : ''}" style="${plateStyle(g, i)}">
        ${win ? `<span class="pl-arch">${emblem('crown')}</span>` : ''}
        <span class="seat-name">${esc(g.players[i])}</span>
        <span class="seat-pts ${cls(t[i])}">${fmt(t[i])}</span>
      </div>`;
  }, {
    cls: i => 'avatar-seat' + (place(i) === 1 ? ' winner' : ''),
    center: `<div class="rc-crown">${emblem('crown')}</div>
      <div class="felt-kicker">${top.length > 1 ? 'Aftenens vindere' : 'Aftenens vinder'}</div>
      <div class="rc-name">${winners}</div><div class="felt-rule">♠</div>
      <div class="rc-pts">${fmt(top[0].pts)} point</div>`,
  }) : '';
  const hl = live ? nightTiles(g, live) : [];
  app.innerHTML = `
    <div class="result-head">
      <div class="rh-kick">${g.groupId && loadGroups().find(x => x.id === g.groupId) ? esc(loadGroups().find(x => x.id === g.groupId).name) : 'Eget spil'}</div>
      <h1>Aftenens whist</h1>
      <p class="sub">${gameDate(g)} · ${g.finalScores ? 'indtastet resultat' : `${g.rounds.length} runder${g.players.length > 4 ? ` · ${played[0]} spil pr. spiller` : ''}`}</p>
    </div>
    <div class="result-grid">
      <div class="rg-main">
        ${table ? `<div class="result-table">${table}</div>` : podiumHtml(r.slice(0, 3), r.slice(3))}
        ${hl.length ? `<div class="hl-row">${hl.map(x => `<div class="hl"><b>${x.big}</b><span>${x.label}</span><em>${esc(x.who)}</em></div>`).join('')}</div>` : ''}
        <div class="result-actions">
          <button class="primary" id="sharenight">${icon('share')} Del aftenen</button>
          <div class="act-grid">
            ${g.groupId ? `<button data-go="#stats/${g.groupId}">${icon('trophy')} Rangliste</button>` : ''}
            <button data-go="#">${icon('home')} Hjem</button>
            ${g.finalScores ? `<button data-go="#result/${g.id}">${icon('reopen')} Ret resultat</button>` : `<button id="reopen">${icon('reopen')} Genåbn</button>`}
            <button class="danger" id="del">${icon('trash')} Slet spil</button>
          </div>
        </div>
      </div>
      <div class="rg-side">
        ${live ? archCardsRow(g, live).replace('Arketyper ved bordet', 'Aftenens arketyper') : ''}
        ${scoreTable(g)}
        ${scoreChart(g)}
      </div>
    </div>
  `;
  if (celebrateNext) { celebrateNext = false; setTimeout(celebrate, 700); }
  document.getElementById('sharenight').onclick = () => shareNight(g);
  const reopen = document.getElementById('reopen');
  if (reopen) reopen.onclick = () => { g.endedAt = null; updateGame(g); go('#game/' + id); };
  document.getElementById('del').onclick = () => {
    askConfirm('Slet dette spil permanent?', () => { deleteGame(id); go('#'); }, 'Slet');
  };
}

// The third highlight of the night: the best share of rounds won (of the rounds each one played).
// A tie on the share goes to the one who won more rounds.
function nightThird(g) {
  const P = g.players, wins = P.map(() => 0), played = playedCounts(g);
  g.rounds.forEach(rd => (rd.points || []).forEach((p, i) => { if (p > 0) wins[i]++; }));
  const best = P.map((_, i) => ({ i, w: wins[i], n: played[i] })).filter(q => q.n > 0)
    .sort((a, b) => b.w / b.n - a.w / a.n || b.w - a.w)[0];
  if (!best || !best.w) return null;
  return { title: 'Vundne runder', value: `${Math.round(100 * best.w / best.n)}%`, who: P[best.i], sub: `${best.w} af ${best.n} runder` };
}
// The three highlights of the night, shared by the result page and the picture.
function nightTiles(g, live) {
  const P = g.players, S = live.stats, out = [];
  let big = null;
  g.rounds.forEach(rd => (rd.points || []).forEach((p, i) => { if (p > 0 && (!big || p > big.pts)) big = { i, pts: p }; }));
  if (big) out.push({ big: '+' + big.pts, label: 'Største runde', who: P[big.i] });
  const hot = S.map((s, i) => ({ i, v: s.hot })).sort((a, b) => b.v - a.v)[0];
  if (hot && hot.v >= 2) out.push({ big: `${hot.v} i træk`, label: 'Vinderstime', who: P[hot.i] });
  const th = nightThird(g); if (th) out.push({ big: th.value, label: th.title, who: th.who });
  return out;
}
// The night's highlights, in the same list style as the group's records.
function nightHighlights(g, live) {
  const P = g.players, S = live.stats, items = [];
  let big = null;
  g.rounds.forEach(rd => rd.points.forEach((p, i) => { if (p > 0 && (!big || p > big.pts)) big = { i, pts: p, rd }; }));
  if (big) items.push({ icon: '💥', title: 'Største runde', value: '+' + big.pts, who: P[big.i], sub: roundLabel(big.rd) });
  const hot = S.map((s, i) => ({ i, v: s.hot })).sort((a, b) => b.v - a.v)[0];
  if (hot && hot.v >= 2) items.push({ icon: '🔥', title: 'Længste vinderstime', value: `${hot.v} i træk`, who: P[hot.i] });
  const third = nightThird(g); if (third) items.push({ icon: '📈', title: third.title, value: third.value, who: third.who, sub: third.sub });
  const sol = S.map((s, i) => ({ i, v: s.solWins })).filter(x => x.v > 0).sort((a, b) => b.v - a.v)[0];
  if (sol) items.push({ icon: '☀️', title: 'Sol vundet', value: String(sol.v), who: P[sol.i] });
  const alone = S.map((s, i) => ({ i, v: s.aloneWins || 0 })).filter(x => x.v > 0).sort((a, b) => b.v - a.v)[0];
  if (alone) items.push({ icon: '🐺', title: 'Vundet alene 1 mod 3', value: String(alone.v), who: P[alone.i] });
  return items.length ? `<h2>Aftenens højdepunkter</h2>${honorList(items)}` : '';
}

function viewTable() {
  const grp = activeGroup();
  const R = groupRules(grp);
  const types = GAME_TYPES.filter(t => t.table && R.games.includes(t.id));
  const cap = R.max > 0 ? R.max : null;
  let rows = '';
  bidsOf(R).forEach(b => types.forEach((t, ti) => {
    rows += `<tr>${ti === 0 ? `<th rowspan="${types.length}">${b}</th>` : ''}<td style="text-align:left">${t.name}</td>`;
    for (let k = 0; k <= 13; k++) rows += `<td class="${k >= b ? 'w' : 'l'}">${tableValue(t.id, b, k, R)}</td>`;
    rows += '</tr>';
  }));
  const fixed = GAME_TYPES.filter(t => !t.table && R.games.includes(t.id));
  const clubsGames = types.filter(t => t.trump).map(t => t.name).join(', ');
  app.innerHTML = `
    <h1>Takstoversigt</h1>
    <p class="sub">${grp ? esc(grp.name) : 'Standardtakster'}</p>
    ${types.length ? `<div style="overflow-x:auto"><table class="ref">
      <tr><th></th><th></th>${Array.from({ length: 14 }, (_, k) => `<th>${k}</th>`).join('')}</tr>${rows}
    </table></div>
    <p class="hint">Rækker viser meldte stik, kolonner opnåede stik. Hvid er vundet, rød er tabt.${cap ? ` (højst ${cap})` : ''}.</p>` : ''}
    ${fixed.length ? `<h2>Ekstra spil</h2>
    ${fixed.map(t => `<div class="card list-item"><div>${t.name}</div><b>${R.fixed[t.id]}</b></div>`).join('')}` : ''}
    <p class="hint">1 mod 3: Melderen får eller betaler tre gange taksten, de øvrige én gang hver. 2 mod 2: Alle får eller betaler én gang. Spillere, der sidder over, får 0.${R.clubs && clubsGames ? ` Klør som trumf (${clubsGames}): taksten fordobles.` : ''}${cap ? ` Taksten pr. modspiller er højst ${cap}: i 2 mod 2 vinder/taber man højst ${cap}, alene højst ${cap * 3}.` : ''} Point i en runde giver altid 0 i alt.${R.money === 'none' ? ' Der spilles kun om point.' : ` Penge: ${payText(R)} (fx −40 point = ${payLabel(-40, R)}).`}</p>
    ${grp ? `<button data-go="#rules/${grp.id}">Ret spil og takster</button>` : ''}
    <button data-go="#">Tilbage</button>
  `;
}

// ---------- router ----------
function route(keepScroll) {
  const [name, id, sub] = location.hash.replace(/^#/, '').split('/');
  { const gg = (name === 'game' || name === 'round') && id ? getGame(id) : null; keepAwake(!!(gg && !gg.endedAt)); }
  if (name !== 'game') hideUndo();
  // Cloud version: you log in first. Until the login state is known, show a short "connecting" screen.
  if (window.FIREBASE_CONFIG) {
    if (!window.cloud || !cloud.ready) {
      app.innerHTML = '<div class="splash" aria-label="Indlæser"><div class="splash-suits"><span>♠</span><span>♥</span><span>♦</span><span>♣</span></div></div>';
      return;
    }
    if (!cloud.user) return viewLogin();
    autoClaim();
    scheduleTrophyCheck();
  }
  if (name !== 'round') draft = null;
  if (name !== 'new' && name !== 'result' && name !== 'newgroup') newState = null;
  if (name !== 'result') resultState = null;
  if (keepScroll !== true) {
    window.scrollTo(0, 0);
    // a quick rise when you move to another screen (not on background re-renders)
    app.classList.remove('enter'); void app.offsetWidth; app.classList.add('enter');
  }
  switch (name) {
    case 'new': return viewNew();
    case 'newgroup': return viewNewGroup();
    case 'game': return viewGame(id);
    case 'round': return viewRound(id, sub);
    case 'podium': return viewPodium(id);
    case 'result': return viewResult(id);
    case 'table': return viewTable();
    case 'rules': return viewRules(id, sub);
    case 'stats': return viewStats(id);
    case 'group': return viewGroup(id);
    case 'groups': return viewHome();
    case 'login': return viewLogin();
    case 'join': return viewJoin();
    case 'profile': return viewProfile();
    case 'settings': return viewSettings();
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

// ---------- Install on the home screen ----------
// Android/Samsung: the browser offers an install prompt we can trigger from our own button.
// iPhone: no prompt exists, so we show how to do it via the Share menu.
let installEvt = null;
const INSTALL_KEY = 'whist4.installDismissed';
const isStandalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
window.addEventListener('beforeinstallprompt', e => {
  e.preventDefault(); installEvt = e;
  if (!location.hash || location.hash === '#') route(true);
});
window.addEventListener('appinstalled', () => { installEvt = null; localStorage.setItem(INSTALL_KEY, '1'); });
function installCard() {
  if (isStandalone() || localStorage.getItem(INSTALL_KEY)) return '';
  return `<div class="install-card">
    <span class="ic-icon">${icon('install')}</span>
    <div class="ic-text"><b>Føj Whist til hjemmeskærmen</b>
      <small>${installEvt ? 'Så åbner den som en rigtig app – uden browser.'
        : isIOS ? 'Tryk på Del-knappen ⬆︎ nederst og vælg "Føj til hjemmeskærm".'
        : 'Åbn browserens menu (⋮ eller ☰) og vælg "Føj til startskærm" eller "Installér app".'}</small></div>
    ${installEvt ? '<button class="primary" id="installbtn">Installér</button>' : ''}
    <button class="ic-x" id="installx" aria-label="Luk">${icon('close')}</button>
  </div>`;
}
function bindInstallCard() {
  const btn = document.getElementById('installbtn');
  if (btn) btn.onclick = async () => {
    if (!installEvt) return;
    installEvt.prompt();
    const res = await installEvt.userChoice.catch(() => null);
    installEvt = null;
    if (res && res.outcome === 'accepted') localStorage.setItem(INSTALL_KEY, '1');
    route(true);
  };
  const x = document.getElementById('installx');
  if (x) x.onclick = () => { localStorage.setItem(INSTALL_KEY, '1'); route(true); };
}

// ---------- Notifications ----------
// Shown when someone else adds a round or ends a game while this app is in the background
// (the app must be open or recently used – a fully closed app cannot be woken without a server).
async function askNotifyPermission() {
  if (!('Notification' in window) || !navigator.serviceWorker) return 'unsupported';
  if (Notification.permission === 'granted') return 'granted';
  try { return await Notification.requestPermission(); } catch { return 'denied'; }
}
async function showNotice(title, body, hash) {
  try {
    const reg = await navigator.serviceWorker.ready;
    await reg.showNotification(title, { body, icon: 'icon-192.png', badge: 'icon-192.png', tag: hash || 'whist', data: { hash: hash || '#' } });
  } catch (e) { console.warn('notification', e); }
}
const canNotify = () => settingOn('notify') && document.visibilityState !== 'visible'
  && 'Notification' in window && Notification.permission === 'granted';
// Called by the cloud sync with the groups before and after a change: a season was ended by someone.
window.notifyGroupChanges = (before, after) => {
  if (!canNotify()) return;
  const old = new Map(before.map(g => [g.id, g]));
  after.forEach(g => {
    const o = old.get(g.id);
    if (!o || (g.seasons || []).length <= (o.seasons || []).length) return;
    const s = g.seasons[g.seasons.length - 1];
    const win = s.podium && s.podium[0] ? `${s.podium[0].name} vandt sæsonen` : 'Se afregningen';
    showNotice(`Sæson ${g.seasons.length} er afsluttet 🏆`, `${g.name} · ${win}`, '#stats/' + g.id);
  });
};
// Called by the cloud sync with a group's games before and after other people's changes.
window.notifyGameChanges = (before, after) => {
  if (!canNotify()) return;
  const old = new Map(before.map(g => [g.id, g]));
  after.forEach(g => {
    const o = old.get(g.id);
    if (!o) return;
    const who = g.players.join(', ');
    if (g.endedAt && !o.endedAt) {
      const win = ranking(g).filter(x => x.place === 1).map(x => x.name).join(' & ');
      showNotice('Spillet er afsluttet 🏆', `${win} vandt · ${who}`, '#podium/' + g.id);
    } else if (g.rounds.length > o.rounds.length) {
      const r = g.rounds[g.rounds.length - 1];
      const t = totals(g);
      const lead = t.indexOf(Math.max(...t));
      showNotice(`Runde ${g.rounds.length}: ${roundLabel(r)}`, `${g.players[lead]} fører med ${fmt(t[lead])} · ${who}`, '#game/' + g.id);
    }
  });
};

// ---------- New trophies ----------
// Compares your unlocked trophies with the ones you have already been told about (per account, per device).
let trophyTimer = null;
function scheduleTrophyCheck() { clearTimeout(trophyTimer); trophyTimer = setTimeout(checkTrophies, 700); }
function checkTrophies() {
  if (!window.cloud || !cloud.user) return;
  const key = 'whist4.trophies.' + cloud.user.uid;
  const { me } = myStats(cloud.user.uid, cloud.user.displayName || '');
  const unlocked = TROPHIES.filter(t => (t.value(me) || 0) >= t.goal);
  const seen = JSON.parse(localStorage.getItem(key) || 'null');
  localStorage.setItem(key, JSON.stringify(unlocked.map(t => t.name)));
  if (!seen) return; // first time on this device: don't announce everything you already have
  const fresh = unlocked.filter(t => !seen.includes(t.name));
  if (!fresh.length) return;
  if (document.visibilityState === 'visible') {
    showEvents(fresh.map(t => ({ kind: 'trophy', icon: t.icon, title: t.name, sub: t.desc })));
  } else if (canNotify()) {
    fresh.forEach(t => showNotice(`Nyt trofæ: ${t.icon} ${t.name}`, t.desc, '#profile'));
  }
}

// ---------- Offline ----------
// Firebase keeps everything on the phone and sends it when the connection is back.
// Here we only tell the players what is going on.
function offlineBar(text, kind) {
  let bar = document.getElementById('netbar');
  if (!text) { if (bar) bar.remove(); return; }
  if (!bar) { bar = document.createElement('div'); bar.id = 'netbar'; document.body.appendChild(bar); }
  bar.className = 'netbar ' + kind;
  bar.textContent = text;
}
function onNetChange() {
  if (!navigator.onLine) return offlineBar('Offline · runder sendes, når nettet er tilbage', 'off');
  if (!window.cloud || !cloud.user || !cloud.pendingDone) return offlineBar('');
  offlineBar('Online igen · sender runder…', 'sync');
  cloud.pendingDone().then(() => {
    offlineBar('Alt er gemt ✓', 'ok');
    setTimeout(() => { if (navigator.onLine) offlineBar(''); }, 2500);
  }).catch(() => offlineBar(''));
}
window.addEventListener('online', onNetChange);
window.addEventListener('offline', onNetChange);
if (!navigator.onLine) onNetChange();
// Called by the cloud sync when other people change data: redraw, but never while someone is typing/entering a round.
window.refreshView = () => {
  scheduleTrophyCheck();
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
    const p = roundPoints(r, g.players.length, g.rules);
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
    const p = roundPoints(r, g.players.length, g.rules);
    if (p.join() !== r.points.join()) { r.points = p; changed = true; }
  }));
  if (changed) saveGames(games);
  localStorage.setItem('whist4.scoringVersion', SCORING_VERSION);
}
migrateGroups(); recalcIfRulesChanged(); fixSolPoints(); route();
