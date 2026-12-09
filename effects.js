// Visual effects: burning / frozen seats, event splashes after a round,
// flippable archetype cards and the player card you get by tapping a seat.
// Uses helpers from app.js / stats.js (esc, fmt, cls, dec, pct, streakInfo, gameLive, totals).

// ---------- Fire and ice on a seat ----------
// Deterministic pseudo-random so the flames don't jump around on every re-render.
const fxRand = (i, k) => {
  const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453;
  return x - Math.floor(x);
};

function seatFx(s) {
  if (!s) return '';
  if (s.kind === 'hot') {
    const n = [0, 6, 10, 15][s.level];
    const flames = Array.from({ length: n }, (_, i) =>
      `<i style="--x:${(8 + fxRand(i, 1) * 84).toFixed(1)}%;--d:${(0.9 + fxRand(i, 2) * 0.8).toFixed(2)}s;--dl:-${(fxRand(i, 3) * 1.6).toFixed(2)}s;--s:${(0.7 + fxRand(i, 4) * 0.7).toFixed(2)}"></i>`).join('');
    return `<div class="fx fire lv${s.level}">${flames}</div>`;
  }
  const n = [0, 4, 7, 11][s.level];
  const snow = Array.from({ length: n }, (_, i) =>
    `<b style="--x:${(fxRand(i, 5) * 100).toFixed(1)}%;--d:${(2.2 + fxRand(i, 6) * 2).toFixed(2)}s;--dl:-${(fxRand(i, 7) * 3).toFixed(2)}s;--s:${(0.6 + fxRand(i, 8) * 0.7).toFixed(2)}">❄</b>`).join('');
  return `<div class="fx ice lv${s.level}"><div class="frost"></div><div class="icicles"></div>${snow}</div>`;
}

// ---------- Archetype playing cards (tap to flip) ----------
function archCard(a, holder, extraCls = '') {
  return `<div class="acard ${extraCls}" data-flip>
    <div class="acard-inner">
      <div class="acard-face acard-front">
        <span class="acard-corner">${a.emoji}</span>
        <span class="acard-emoji">${a.emoji}</span>
        <span class="acard-name">${a.name}</span>
        ${holder ? `<span class="acard-holder">${esc(holder)}</span>` : ''}
        <span class="acard-corner br">${a.emoji}</span>
      </div>
      <div class="acard-face acard-back">
        <span class="acard-emoji sm">${a.emoji}</span>
        <span class="acard-name">${a.name}</span>
        <span class="acard-desc">${a.desc}</span>
      </div>
    </div>
  </div>`;
}

function archCardsRow(g, live) {
  const cards = live.archetypes.flatMap((list, i) => list.map(a => archCard(a, g.players[i])));
  if (!cards.length) return '';
  return `<h2>Arketyper ved bordet</h2>
    <div class="arch-cards">${cards.join('')}</div>
    <p class="hint center">Tryk på et kort for at se hvad det betyder · tryk på en spiller for detaljer</p>`;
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
    ? `${st.icon} ${st.kind === 'hot' ? 'Vundet' : 'Tabt'} ${st.n} i træk`
    : run > 0 ? `Vundet ${run} i træk` : run < 0 ? `Tabt ${-run} i træk` : 'Ingen stime';
  const overlay = document.createElement('div');
  overlay.className = 'overlay sheet-overlay';
  overlay.innerHTML = `<div class="card sheet ${st ? st.kind + st.level : ''}">
    ${seatFx(st)}
    <div class="sheet-head">
      <span class="sheet-avatar">${avatarSvg(i, a.length ? a[0].id : null)}</span>
      <span class="sheet-name">${esc(g.players[i])}</span>
      <span class="sheet-pts ${cls(t)}">${fmt(t)}</span>
    </div>
    <div class="sheet-streak">${streakTxt}</div>
    ${a.length ? archCard(a[0], null, 'big') : '<p class="sheet-none">Ingen arketype endnu – spil et par runder mere.</p>'}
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
    <button class="primary" data-close>Luk</button>
  </div>`;
  overlay.addEventListener('click', e => {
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
    if (a && a.kind === 'hot' && (!b || b.kind !== 'hot' || a.level > b.level)) {
      const title = [, `${n} er ON FIRE!`, `${n} brænder!`, `${n} er UNSTOPPABLE!`][a.level];
      ev.push({ kind: 'fire', level: a.level, icon: a.icon, title, sub: `${a.n} vundne runder i træk` });
    } else if (a && a.kind === 'cold' && (!b || b.kind !== 'cold' || a.level > b.level)) {
      const title = [, `${n} er ved at fryse`, `${n} er iskold`, `${n} er FROSSET FAST`][a.level];
      ev.push({ kind: 'ice', level: a.level, icon: a.icon, title, sub: `${a.n} tabte runder i træk` });
    } else if (b && b.kind === 'hot' && !(a && a.kind === 'hot')) {
      ev.push({ kind: 'out', icon: '💨', title: `${n}s ild er slukket`, sub: `Stimen stoppede ved ${b.n} i træk` });
    } else if (b && b.kind === 'cold' && !(a && a.kind === 'cold')) {
      ev.push({ kind: 'thaw', icon: '☀️', title: `${n} er tøet op!`, sub: `Endelig en vundet runde` });
    }
    const na = after.archetypes[i][0], ba = before.archetypes[i][0];
    if (na && na !== ba) ev.push({ kind: 'arch', arch: na, holder: name });
  });
  return ev;
}

function showEvents(list) {
  if (!list.length) return;
  const [e, ...rest] = list;
  const overlay = document.createElement('div');
  overlay.className = `event-overlay ev-${e.kind}`;
  let bg = '';
  if (e.kind === 'fire') bg = seatFx({ kind: 'hot', level: 3 });
  if (e.kind === 'ice') bg = seatFx({ kind: 'cold', level: 3 });
  overlay.innerHTML = e.kind === 'arch'
    ? `<div class="event-box">
        <div class="event-kicker">Ny arketype!</div>
        ${archCard(e.arch, e.holder, 'big reveal')}
        <div class="event-sub">${e.arch.desc}</div>
      </div>`
    : `<div class="event-bg">${bg}</div>
       <div class="event-box">
        <div class="event-icon">${e.icon}</div>
        <div class="event-title">${e.title}</div>
        <div class="event-sub">${e.sub}</div>
      </div>`;
  const close = () => {
    if (!overlay.isConnected) return;
    overlay.classList.add('leaving');
    setTimeout(() => { overlay.remove(); showEvents(rest); }, 250);
  };
  overlay.addEventListener('click', close);
  document.body.appendChild(overlay);
  setTimeout(close, e.kind === 'arch' ? 3200 : 2400);
}
