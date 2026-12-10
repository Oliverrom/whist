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
    const embers = particles([0, 4, 8, 12][L], 'ember', 10, (i, r) =>
      `--x:${(15 + r(1) * 70).toFixed(0)}%;--d:${(1.6 + r(2) * 1.4).toFixed(2)}s;--dl:-${(r(3) * 2.5).toFixed(2)}s;--dx:${((r(4) - 0.5) * 30).toFixed(0)}px`);
    // flames sit BEHIND the person and lick outwards from the silhouette, so the person stays visible.
    // level 2: a few on the shoulders; level 3: a full ring.
    const flames = L >= 2 ? particles(L === 2 ? 6 : 22, 'flame', 30, (i, r) => {
      const n = L === 2 ? 6 : 22;
      const deg = L === 2 ? (i % 2 ? 60 + (i >> 1) * 22 : -60 - (i >> 1) * 22) + (r(1) - 0.5) * 10 : (i / n) * 360 + (r(1) - 0.5) * 12;
      return `--a:${deg.toFixed(0)}deg;--s:${(L === 2 ? 0.6 + r(4) * 0.4 : (i % 2 ? 0.55 : 0.95) + r(4) * 0.55).toFixed(2)};--d:${(0.45 + r(2) * 0.4).toFixed(2)}s;--dl:-${(r(3) * 0.8).toFixed(2)}s`;
    }) : '';

    const sparks = L === 3 ? particles(8, 'spark', 60, (i, r) =>
      `--x:${(20 + r(1) * 60).toFixed(0)}%;--d:${(0.9 + r(2) * 0.7).toFixed(2)}s;--dl:-${(r(3) * 1.5).toFixed(2)}s;--dx:${((r(4) - 0.5) * 70).toFixed(0)}px`) : '';
    return `<div class="fx hot lv${L}"><div class="heat-glow"></div><div class="heat-haze"></div>${flames}${embers}${sparks}</div>`;
  }
  const breath = particles(2, 'breath', 80, (i, r) => `--dl:-${(i * 1.6 + r(1)).toFixed(2)}s`);
  const snow = L >= 2 ? particles(L === 2 ? 9 : 14, 'flake', 90, (i, r) =>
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
      const title = [, `${n} er varm`, `${n} har fået ild!`, `${n} brænder!`][a.level];
      ev.push({ kind: 'fire', level: a.level, icon: a.icon, title, sub: `${a.n} vundne runder i træk` });
    } else if (a && a.kind === 'cold' && (!b || b.kind !== 'cold' || a.level > b.level)) {
      const title = [, `${n} er blevet kold`, `Nu sner det på ${n}`, `${n} er frosset fast!`][a.level];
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
