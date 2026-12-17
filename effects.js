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
    const embers = particles([0, 3, 5, 7][L], 'ember', 10, (i, r) =>
      `--x:${(15 + r(1) * 70).toFixed(0)}%;--d:${(1.6 + r(2) * 1.4).toFixed(2)}s;--dl:-${(r(3) * 2.5).toFixed(2)}s;--dx:${((r(4) - 0.5) * 30).toFixed(0)}px`);
    // flames sit BEHIND the person and lick outwards from the silhouette, so the person stays visible.
    // level 2: a few on the shoulders; level 3: a full ring.
    const flames = L >= 2 ? particles(L === 2 ? 6 : 16, 'flame', 30, (i, r) => {
      const n = L === 2 ? 6 : 16;
      const deg = L === 2 ? (i % 2 ? 60 + (i >> 1) * 22 : -60 - (i >> 1) * 22) + (r(1) - 0.5) * 10 : (i / n) * 360 + (r(1) - 0.5) * 12;
      return `--a:${deg.toFixed(0)}deg;--s:${(L === 2 ? 0.6 + r(4) * 0.4 : (i % 2 ? 0.55 : 0.95) + r(4) * 0.55).toFixed(2)};--d:${(0.45 + r(2) * 0.4).toFixed(2)}s;--dl:-${(r(3) * 0.8).toFixed(2)}s`;
    }) : '';

    const sparks = L === 3 ? particles(8, 'spark', 60, (i, r) =>
      `--x:${(20 + r(1) * 60).toFixed(0)}%;--d:${(0.9 + r(2) * 0.7).toFixed(2)}s;--dl:-${(r(3) * 1.5).toFixed(2)}s;--dx:${((r(4) - 0.5) * 70).toFixed(0)}px`) : '';
    return `<div class="fx hot lv${L}"><div class="heat-glow"></div><div class="heat-haze"></div>${flames}${embers}${sparks}</div>`;
  }
  const breath = particles(2, 'breath', 80, (i, r) => `--dl:-${(i * 1.6 + r(1)).toFixed(2)}s`);
  const snow = L >= 2 ? particles(L === 2 ? 7 : 10, 'flake', 90, (i, r) =>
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

// Cards per row, spread evenly over the rows: at most 3 per row on a phone (so the text stays readable),
// at most 4 on bigger screens. 4 cards on a phone = 2 + 2, 5 = 3 + 2, 6 = 3 + 3.
function fitCols(n) {
  const per = max => Math.ceil(n / Math.ceil(n / max));
  return `--c:${per(3)};--c-wide:${per(4)}`;
}
function archCardsRow(g, live) {
  const cards = live.archetypes.flatMap((list, i) => list.map(a => archCard(a, g.players[i])));
  if (!cards.length) return '';
  return `<h2>Arketyper ved bordet</h2>
    <div class="arch-cards fit" style="${fitCols(cards.length)}">${cards.join('')}</div>`;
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
  const next = !g.endedAt && typeof nextSeated === 'function' ? nextSeated(g) : [];
  const canDeal = g.players.length === 4 && next.length === 4 && next.includes(i) && dealerOf(g, g.rounds.length) !== i;
  const overlay = document.createElement('div');
  overlay.className = 'overlay sheet-overlay';
  // No fire/ice effects in here: the card stays clean, the streak is shown as a small label.
  overlay.innerHTML = `<div class="card sheet">
    <div class="sheet-head">
      <span class="sheet-avatar">${avatarSvg(i, a.length ? a[0].id : null)}</span>
      <span class="sheet-name">${esc(g.players[i])}</span>
      <span class="sheet-pts ${cls(t)}">${fmt(t)}</span>
    </div>
    <div class="sheet-streak ${st ? st.kind : ''}">${streakTxt}</div>
    ${a.length ? archCard(a[0], null, 'big') : '<p class="sheet-none">Ingen arketype endnu – de gives tidligst efter 8 spillede runder.</p>'}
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
    ${canDeal ? `<button data-dealer>${esc(g.players[i])} giver næste runde</button>` : ''}
    <button class="primary" data-close>Luk</button>
  </div>`;
  overlay.addEventListener('click', e => {
    if (e.target.closest('[data-dealer]')) { setDealer(g, i); updateGame(g); overlay.remove(); viewGame(g.id); return; }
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
    // Only a pop-up at exactly 3 and 5 in a row (the seat effects show the rest).
    if (a && (a.n === 3 || a.n === 5) && (!b || b.kind !== a.kind || b.n < a.n)) {
      const hot = a.kind === 'hot';
      const title = hot ? (a.n === 5 ? `${n} brænder` : `${n} er varm`) : (a.n === 5 ? `${n} er frosset fast` : `${n} er ved at fryse`);
      ev.push({ kind: hot ? 'fire' : 'ice', level: a.level, icon: hot ? '🔥' : '❄️', title,
        n: a.n, sub: `${a.n} ${hot ? 'vundne' : 'tabte'} runder i træk` });
    }
    const na = after.archetypes[i][0], ba = before.archetypes[i][0];
    if (na && na !== ba) ev.push({ kind: 'arch', arch: na, holder: name });
  });
  return ev;
}

// ---------- Settings: sound, vibration and pop-ups (each can be turned off under Indstillinger) ----------
// Stored on this device only. Default: everything on.
const SETTINGS = {
  sound: { key: 'whist4.sound', label: 'Lyd', desc: 'Kortlyd ved ny runde, fanfare når et spil eller en sæson slutter, klokke ved nye trofæer' },
  vibrate: { key: 'whist4.vibrate', label: 'Vibration', desc: 'Ved ny runde, 3 og 5 i træk, nye trofæer og når et spil eller en sæson slutter' },
  popups: { key: 'whist4.popups', label: 'Pop-ups', desc: 'Varm/kold stime, nye arketyper og nye trofæer' },
  notify: { key: 'whist4.notify', label: 'Notifikationer', desc: 'Ny runde, spil afsluttet, nyt trofæ og sæson afsluttet – når appen ligger i baggrunden', off: true },
};
// "off: true" = starts turned off (notifications need the phone's permission first)
const settingOn = id => { const v = localStorage.getItem(SETTINGS[id].key); return SETTINGS[id].off ? v === 'on' : v !== 'off'; };
function setSetting(id, on) { localStorage.setItem(SETTINGS[id].key, on ? 'on' : 'off'); }
const soundOn = () => settingOn('sound');
let audioCtx = null;
// A short "card snap": two filtered noise bursts, made in the browser (no sound files).
function cardSound() {
  if (!soundOn()) return;
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const t = audioCtx.currentTime, len = 0.08;
    const buf = audioCtx.createBuffer(1, Math.floor(audioCtx.sampleRate * len), audioCtx.sampleRate);
    const d = buf.getChannelData(0);
    for (let k = 0; k < d.length; k++) d[k] = (Math.random() * 2 - 1) * Math.pow(1 - k / d.length, 4);
    const burst = (type, freq, gain, at) => {
      const src = audioCtx.createBufferSource(); src.buffer = buf;
      const f = audioCtx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = 0.8;
      const g = audioCtx.createGain(); g.gain.value = gain;
      src.connect(f).connect(g).connect(audioCtx.destination); src.start(t + at);
    };
    burst('bandpass', 2400, 0.55, 0);   // the snap
    burst('lowpass', 1100, 0.35, 0.06); // the card landing
  } catch (e) { /* no sound on this device */ }
}
function buzz(pattern) { if (settingOn('vibrate') && navigator.vibrate) navigator.vibrate(pattern); }

// Small synthesized tones (no sound files). notes: [frequency Hz, start s, length s]
function tones(notes, { type = 'triangle', vol = 0.18 } = {}) {
  if (!soundOn()) return;
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const t0 = audioCtx.currentTime + 0.02;
    notes.forEach(([f, at, len]) => {
      const o = audioCtx.createOscillator(), g = audioCtx.createGain();
      o.type = type; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t0 + at);
      g.gain.exponentialRampToValueAtTime(vol, t0 + at + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + at + len);
      o.connect(g).connect(audioCtx.destination); o.start(t0 + at); o.stop(t0 + at + len + 0.05);
    });
  } catch (e) { /* no sound */ }
}
// What each moment sounds and feels like
const FEEDBACK = {
  round:  () => { cardSound(); buzz(18); },
  hot3:   () => { tones([[523, 0, .18], [659, .09, .18], [784, .18, .3]]); buzz([70, 50, 70]); },
  hot5:   () => { tones([[523, 0, .15], [659, .08, .15], [784, .16, .15], [1047, .24, .45]]); buzz([70, 50, 70, 50, 160]); },
  cold3:  () => { tones([[392, 0, .22], [330, .12, .22], [262, .24, .4]], { type: 'sine' }); buzz([70, 50, 70]); },
  cold5:  () => { tones([[392, 0, .2], [330, .1, .2], [262, .2, .2], [196, .3, .55]], { type: 'sine' }); buzz([70, 50, 70, 50, 160]); },
  trophy: () => { tones([[1319, 0, .5], [1568, .12, .7], [2093, .24, .9]], { type: 'sine', vol: .14 }); buzz([40, 40, 120]); },
  arch:   () => { tones([[784, 0, .25], [988, .1, .35]], { type: 'sine', vol: .12 }); buzz(30); },
  game:   () => { tones([[523, 0, .16], [659, .14, .16], [784, .28, .16], [1047, .42, .6], [784, .42, .6]]); buzz([80, 60, 80, 60, 220]); },
  season: () => { tones([[392, 0, .2], [523, .18, .2], [659, .36, .2], [784, .54, .25], [1047, .8, .9], [659, .8, .9], [784, .8, .9]]); buzz([100, 60, 100, 60, 100, 60, 320]); },
};
function feedback(kind) { if (FEEDBACK[kind]) FEEDBACK[kind](); }

const eventQueue = [];
let eventShowing = false;
function showEvents(list) {
  if (!list.length) return;
  eventQueue.push(...list);
  if (!eventShowing) nextEvent();
}
function nextEvent() {
  const e = eventQueue.shift();
  if (!e) { eventShowing = false; return; }
  eventShowing = true;
  // sound + vibration even when pop-ups are off
  feedback(e.kind === 'fire' ? (e.n === 5 ? 'hot5' : 'hot3') : e.kind === 'ice' ? (e.n === 5 ? 'cold5' : 'cold3') : e.kind);
  if (!settingOn('popups')) return setTimeout(nextEvent, 900);
  const overlay = document.createElement('div');
  overlay.className = `event-overlay ev-${e.kind}`;
  overlay.innerHTML = e.kind === 'trophy'
    ? `<div class="event-box streak-card trophy-card">
        <div class="sc-medal"><span>${e.icon}</span></div>
        <div class="sc-kicker">Nyt trofæ</div>
        <div class="event-title">${e.title}</div>
        <div class="event-sub">${e.sub}</div>
      </div>`
    : e.kind === 'arch'
    ? `<div class="event-box">
        <div class="event-kicker">Ny arketype!</div>
        ${archCard(e.arch, e.holder, 'big reveal')}
        <div class="event-sub">${e.arch.desc}</div>
      </div>`
    : `<div class="event-box streak-card">
        <div class="sc-medal"><span>${e.icon}</span></div>
        <div class="sc-kicker">${e.kind === 'fire' ? 'Varm stime' : 'Kold stime'}</div>
        <div class="event-title">${e.title}</div>
        <div class="sc-pips">${[1, 2, 3, 4, 5].map(k => `<i class="${k <= (e.n || 0) ? 'on' : ''}"></i>`).join('')}</div>
        <div class="event-sub">${e.sub}</div>
      </div>`;
  const close = () => {
    if (!overlay.isConnected) return;
    overlay.classList.add('leaving');
    setTimeout(() => { overlay.remove(); nextEvent(); }, 250);
  };
  overlay.addEventListener('click', close);
  document.body.appendChild(overlay);
  setTimeout(close, e.kind === 'arch' || e.kind === 'trophy' ? 3200 : 1800);
}
