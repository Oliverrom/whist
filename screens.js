// Start page, "Nyt spil" (choose group -> who's here -> seating) and the group page.
// Uses helpers from app.js (loadGroups, groupGames, roundTable, esc, ...), available when these run.

// ---------- Start page ----------
// Group bar (tap = Mine grupper) · Nyt spil · Igangværende spil · Tidligere spil — for the chosen group.
function viewHome() {
  const grp = activeGroup();
  const games = grp ? groupGames(grp.id).sort((a, b) => b.createdAt - a.createdAt) : [];
  const active = games.filter(g => !g.endedAt);
  const done = games.filter(g => g.endedAt);
  app.innerHTML = `
    ${logoSvg()}
    <div class="brand">Whist</div>
    <div class="brand-suits"><span>♠</span><span>♥</span><span>♦</span><span>♣</span></div>
    <div class="group-bar card" data-go="#groups">
      <span class="gb-label">Gruppe</span>
      <span class="gb-name">${grp ? esc(grp.name) : 'Ingen gruppe'}</span>
      <span class="gb-meta">${grp ? `${grp.members.length} spillere · skift ›` : 'opret ›'}</span>
    </div>
    <button class="primary" data-go="#new">Nyt spil</button>
    ${active.length ? `<h2>Igangværende spil</h2>${active.map(g => gameItem(g)).join('')}` : ''}
    <h2>Tidligere spil</h2>
    ${done.length ? done.map(g => gameItem(g)).join('') : '<p class="hint">Ingen afsluttede spil endnu.</p>'}
    <div class="bottom-bar"><div class="row">
      <button data-go="#stats">🏆 Leaderboard</button>
      <button data-go="#table">Takstoversigt</button>
    </div></div>
  `;
}

// ---------- Mine grupper ----------
function viewGroups() {
  const groups = loadGroups();
  const cur = activeGroup();
  app.innerHTML = `
    <h1>Mine grupper</h1>
    <p class="sub">Tryk på en gruppe for at vælge den.</p>
    ${groups.map(g => `<div class="card list-item group-item ${cur && g.id === cur.id ? 'current' : ''}" data-pick="${g.id}">
        <div class="item-main"><b>${esc(g.name)}</b><small>${g.members.length} spillere · ${groupGames(g.id).length} spil</small></div>
        <button class="edit-group" data-edit="${g.id}">Rediger</button>
      </div>`).join('') || '<p class="hint">Ingen grupper endnu.</p>'}
    <div class="inline-form"><input type="text" id="newgroup" maxlength="30" placeholder="Navn på ny gruppe"><button id="addgroup">+ Opret</button></div>
    <button class="ghost" data-go="#">Tilbage</button>
  `;
  app.querySelectorAll('[data-pick]').forEach(el => el.onclick = e => {
    if (e.target.closest('[data-edit]')) return;
    setActiveGroup(el.dataset.pick); go('#');
  });
  app.querySelectorAll('[data-edit]').forEach(b => b.onclick = () => go('#group/' + b.dataset.edit));
  document.getElementById('addgroup').onclick = () => {
    const name = document.getElementById('newgroup').value.trim();
    if (!name) return showMessage('Skriv et navn til gruppen.');
    go('#group/' + newGroup(name).id);
  };
}

function gameItem(g, groupName = '') {
  const r = ranking(g);
  const lead = g.endedAt ? `🥇 ${esc(r[0].name)} (${fmt(r[0].pts)})` : `${g.rounds.length} runder spillet`;
  return `<div class="card list-item" data-go="#${g.endedAt ? 'podium' : 'game'}/${g.id}">
    <div class="item-main"><b>${g.players.map(esc).join(', ')}</b>
      <small>${groupName ? `<span class="gi-group">${esc(groupName)}</span> · ` : ''}${gameDate(g)} · ${lead}</small></div>
    <button class="del" data-del="${g.id}" aria-label="Slet spil"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14M10 11v6M14 11v6"/></svg></button>
  </div>`;
}

// ---------- Nyt spil ----------
// newState = { groupId, seats: [names in seat order, clockwise], pick: index of seat tapped for swapping }
let newState = null;

function viewNew() {
  const groups = loadGroups();
  if (!newState) {
    const cur = activeGroup();
    newState = cur ? { groupId: cur.id, seats: cur.members.slice(0, MAX_PLAYERS), pick: null } : { groupId: null, seats: [], pick: null };
  }
  const st = newState;
  const grp = groups.find(g => g.id === st.groupId);

  // Step 1: choose the group
  if (!grp) {
    app.innerHTML = `
      <h1>Nyt spil</h1>
      <p class="sub">Hvilken gruppe spiller?</p>
      ${groups.map(g => `<div class="card list-item group-item" data-pickgroup="${g.id}">
          <div class="item-main"><b>${esc(g.name)}</b><small>${g.members.length ? g.members.map(esc).join(', ') : 'Ingen medlemmer endnu'}</small></div>
          <span class="gi-arrow">›</span>
        </div>`).join('')}
      <div class="inline-form"><input type="text" id="newgroup" maxlength="30" placeholder="Ny gruppe…"><button id="addgroup">+ Opret</button></div>
      <button class="ghost" data-go="#">Tilbage</button>
    `;
    app.querySelectorAll('[data-pickgroup]').forEach(el => el.onclick = () => {
      const g = groups.find(x => x.id === el.dataset.pickgroup);
      st.groupId = g.id;
      st.seats = g.members.slice(0, MAX_PLAYERS); // everyone attends by default
      viewNew();
    });
    document.getElementById('addgroup').onclick = () => {
      const name = document.getElementById('newgroup').value.trim();
      if (!name) return showMessage('Skriv et navn til gruppen.');
      st.groupId = newGroup(name).id; st.seats = [];
      viewNew();
    };
    return;
  }

  // Step 2: who's here + seating
  const n = st.seats.length;
  const here = m => st.seats.some(x => sameName(x, m));
  app.innerHTML = `
    <h1>Nyt spil</h1>
    <div class="group-bar card" id="changegroup">
      <span class="gb-label">Gruppe</span><span class="gb-name">${esc(grp.name)}</span><span class="gb-meta">skift ›</span>
    </div>
    <h2>Hvem er med?</h2>
    <p class="hint">Tryk for at fjerne dem, der ikke kan i dag.</p>
    <div class="member-chips attend">${grp.members.map(m => `<button data-attend="${esc(m)}" class="${here(m) ? 'on' : ''}">${here(m) ? '✓ ' : ''}${esc(m)}</button>`).join('')}</div>

    <h2>Bordet</h2>
    <p class="hint">${n >= 4
      ? (st.pick !== null ? `Tryk på den plads, ${esc(st.seats[st.pick])} skal bytte med.` : 'Tryk på to spillere for at bytte plads, så det passer med hvordan I sidder (med uret).')
      : 'Der skal være mindst 4 spillere.'}</p>
    ${n ? roundTable(n, i => `<div class="seat-name">${esc(st.seats[i])}</div>`, {
        cls: i => 'tap seat-pick ' + (st.pick === i ? 'on' : ''), attr: i => `data-seat="${i}"`,
        center: `<div class="suits">${suitsHtml}</div><div>${n} spillere</div><div class="clockwise">↻ med uret</div>`,
      }) : ''}
    ${n > 4 ? `<p class="hint center">${n - 4} sidder over hver runde. Efter hver runde rykker alle én plads med uret.</p>` : ''}
    <button class="primary" id="start" ${n >= 4 && n <= MAX_PLAYERS ? '' : 'disabled'}>Start spil</button>
    <button id="toresult" ${n >= 4 && n <= MAX_PLAYERS ? '' : 'disabled'}>Indtast slutresultat i stedet</button>
    <button class="ghost" data-go="#">Tilbage</button>
  `;
  document.getElementById('changegroup').onclick = () => { st.groupId = null; st.seats = []; st.pick = null; viewNew(); };
  app.querySelectorAll('[data-attend]').forEach(b => b.onclick = () => {
    const m = b.dataset.attend;
    if (here(m)) st.seats = st.seats.filter(x => !sameName(x, m));
    else if (st.seats.length < MAX_PLAYERS) st.seats.push(m);
    st.pick = null;
    viewNew();
  });
  app.querySelectorAll('[data-seat]').forEach(el => el.onclick = () => {
    const i = +el.dataset.seat;
    if (st.pick === null) st.pick = i;
    else {
      if (st.pick !== i) [st.seats[st.pick], st.seats[i]] = [st.seats[i], st.seats[st.pick]];
      st.pick = null;
    }
    viewNew();
  });
  document.getElementById('toresult').onclick = () => { if (st.seats.length >= 4) go('#result'); };
  document.getElementById('start').onclick = () => {
    const names = st.seats.map(x => x.trim());
    if (names.length < 4) return;
    const id = Date.now().toString(36);
    updateGame({ id, groupId: grp.id, createdAt: Date.now(), endedAt: null, players: names, rounds: [] });
    setActiveGroup(grp.id);
    newState = null;
    go('#game/' + id);
  };
}

// ---------- One group ----------
function viewGroup(id) {
  const grp = loadGroups().find(g => g.id === id);
  if (!grp) return go('#');
  setActiveGroup(grp.id);
  const games = groupGames(grp.id);
  app.innerHTML = `
    <h1>${esc(grp.name)}</h1>
    <p class="sub">${grp.members.length} spillere · ${games.length} spil</p>
    <button class="primary" id="playgroup">Nyt spil med gruppen</button>
    <button data-go="#stats">🏆 Gruppens leaderboard</button>

    <h2>Medlemmer</h2>
    <div class="member-list">${grp.members.map(m => `<span class="member">${esc(m)}<button data-remove-member="${esc(m)}" aria-label="Fjern">✕</button></span>`).join('') || '<span class="hint">Ingen medlemmer endnu.</span>'}</div>
    <div class="inline-form"><input type="text" id="newmember" maxlength="20" placeholder="Tilføj spiller"><button id="addmember">+ Tilføj</button></div>
    <p class="hint">Er et medlem ikke med i et spil, betaler de gennemsnittet af de andres betaling på leaderboardet.</p>

    <h2>Navn</h2>
    <div class="inline-form"><input type="text" id="rename" maxlength="30" value="${esc(grp.name)}"><button id="saverename">Omdøb</button></div>

    <button class="danger" id="delgroup">Slet gruppe</button>
    <button class="ghost" data-go="#groups">Tilbage</button>
  `;
  document.getElementById('playgroup').onclick = () => {
    newState = { groupId: grp.id, seats: grp.members.slice(0, MAX_PLAYERS), pick: null };
    location.hash = '#new'; // route() keeps newState on the new-game screen
  };
  document.getElementById('addmember').onclick = () => {
    const name = document.getElementById('newmember').value.trim();
    if (!name) return;
    addMembers(grp.id, [name]); viewGroup(id);
  };
  app.querySelectorAll('[data-remove-member]').forEach(b => b.onclick = () => {
    const m = b.dataset.removeMember;
    askConfirm(`Fjern ${m} fra gruppen? (Spil, ${m} har spillet, bevares.)`, () => {
      updateGroup({ ...grp, members: grp.members.filter(x => x !== m) }); viewGroup(id);
    }, 'Fjern');
  });
  document.getElementById('saverename').onclick = () => {
    const name = document.getElementById('rename').value.trim();
    if (name) { updateGroup({ ...grp, name }); viewGroup(id); }
  };
  document.getElementById('delgroup').onclick = () => {
    const msg = games.length
      ? `Slet gruppen ${grp.name}? Dens ${games.length} spil slettes også og kan ikke gendannes.`
      : `Slet gruppen ${grp.name}?`;
    askConfirm(msg, () => {
      saveGroups(loadGroups().filter(g => g.id !== grp.id));
      saveGames(loadGames().filter(g => g.groupId !== grp.id));
      const rest = loadGroups();
      if (rest.length) setActiveGroup(rest[0].id); else localStorage.removeItem(ACTIVE_KEY);
      go('#groups');
    }, 'Slet');
  };
}

// ---------- Enter a final result without playing the rounds ----------
// #result        -> new result for the group/players chosen on "Nyt spil"
// #result/<id>   -> edit a result that was entered earlier
// The screen keeps its own state so typed points survive when someone is ticked on/off.
let resultState = null;
function viewResult(id) {
  const editing = id ? getGame(id) : null;
  if (id && (!editing || !editing.finalScores)) return go('#');
  if (!editing && (!newState || !newState.groupId)) return go('#new');
  const grp = loadGroups().find(g => g.id === (editing ? editing.groupId : newState.groupId));
  const key = editing ? editing.id : 'new:' + grp.id;
  if (!resultState || resultState.key !== key) {
    const values = {};
    if (editing) editing.players.forEach((p, i) => { values[p] = { v: Math.abs(editing.finalScores[i]), neg: editing.finalScores[i] < 0 }; });
    const day = new Date(editing ? editing.createdAt : Date.now());
    resultState = {
      key, values,
      present: editing ? editing.players.slice() : newState.seats.slice(),
      date: `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, '0')}-${String(day.getDate()).padStart(2, '0')}`,
    };
  }
  const rs = resultState;
  // everyone who could have been there: the group's members (+ anyone in an old result who has since left the group)
  const everyone = (grp ? grp.members.slice() : []);
  rs.present.forEach(p => { if (!everyone.some(m => sameName(m, p))) everyone.push(p); });
  const players = everyone.filter(m => rs.present.some(p => sameName(p, m)));
  const absent = everyone.filter(m => !players.includes(m));

  app.innerHTML = `
    <h1>${editing ? 'Ret resultat' : 'Indtast resultat'}</h1>
    <p class="sub">${grp ? esc(grp.name) : ''} · skriv hver spillers slutpoint</p>
    <div class="inline-form date-row"><label for="rdate">Dato</label><input type="date" id="rdate" value="${rs.date}"></div>

    <h2>Hvem var med?</h2>
    <p class="hint">Tryk for at fjerne dem, der ikke var der.</p>
    <div class="member-chips attend">${everyone.map(m => `<button data-rattend="${esc(m)}" class="${players.includes(m) ? 'on' : ''}">${players.includes(m) ? '✓ ' : ''}${esc(m)}</button>`).join('')}</div>

    <h2>Slutpoint</h2>
    <div class="result-list">${players.map((p, i) => {
      const val = rs.values[p];
      return `<div class="card result-row">
        <span class="rr-name">${esc(p)}</span>
        <button class="rr-sign ${val && val.neg ? 'neg' : ''}" data-sign="${i}">${val && val.neg ? '−' : '+'}</button>
        <input type="number" inputmode="numeric" min="0" step="1" data-score="${i}" value="${val && val.v !== null ? val.v : ''}" placeholder="0">
        <span class="rr-pay" data-pay="${i}"></span>
      </div>`;
    }).join('') || '<p class="hint">Vælg hvem der var med.</p>'}</div>
    <p class="hint center" id="rsum"></p>
    ${absent.length ? `<p class="hint">Ikke med: ${absent.map(esc).join(', ')} – de betaler gennemsnittet på leaderboardet.</p>` : ''}
    <button class="primary" id="saveresult" ${players.length >= 4 ? '' : 'disabled'}>${editing ? 'Gem ændringer' : 'Gem resultat'}</button>
    ${players.length < 4 ? '<p class="hint center">Der skal være mindst 4 spillere.</p>' : ''}
    <button class="ghost" id="rback">Tilbage</button>
  `;
  const score = i => {
    const raw = app.querySelector(`[data-score="${i}"]`).value.trim();
    if (raw === '') return null;
    const v = Math.abs(parseInt(raw, 10)) || 0;
    return app.querySelector(`[data-sign="${i}"]`).classList.contains('neg') ? -v : v;
  };
  const remember = () => players.forEach((p, i) => {
    const raw = app.querySelector(`[data-score="${i}"]`).value.trim();
    rs.values[p] = { v: raw === '' ? null : Math.abs(parseInt(raw, 10)) || 0, neg: app.querySelector(`[data-sign="${i}"]`).classList.contains('neg') };
  });
  const refresh = () => {
    let sum = 0, pot = 0;
    players.forEach((_, i) => {
      const v = score(i);
      app.querySelector(`[data-pay="${i}"]`).textContent = v === null ? '' : `betaler ${kr(payment(v))}`;
      if (v !== null) { sum += v; pot += payment(v); }
    });
    document.getElementById('rsum').textContent = players.length ? `Sum af point: ${fmt(sum)} · samlet pulje: ${kr(pot)}` : '';
    remember();
  };
  app.querySelectorAll('[data-score]').forEach(inp => inp.oninput = refresh);
  app.querySelectorAll('[data-sign]').forEach(b => b.onclick = () => {
    b.classList.toggle('neg'); b.textContent = b.classList.contains('neg') ? '−' : '+'; refresh();
  });
  app.querySelectorAll('[data-rattend]').forEach(b => b.onclick = () => {
    remember();
    rs.date = document.getElementById('rdate').value;
    const m = b.dataset.rattend;
    if (rs.present.some(p => sameName(p, m))) rs.present = rs.present.filter(p => !sameName(p, m));
    else rs.present.push(m);
    viewResult(id);
  });
  document.getElementById('rdate').onchange = e => { rs.date = e.target.value; };
  refresh();
  document.getElementById('rback').onclick = () => { resultState = null; go(editing ? '#podium/' + editing.id : '#new'); };
  document.getElementById('saveresult').onclick = () => {
    if (players.length < 4) return;
    const scores = players.map((_, i) => score(i));
    if (scores.some(v => v === null)) return showMessage('Skriv point for alle spillere (0 hvis de gik lige op).');
    const [y, m, d] = document.getElementById('rdate').value.split('-').map(Number);
    const when = y ? new Date(y, m - 1, d, 20, 0).getTime() : Date.now();
    resultState = null;
    if (editing) {
      Object.assign(editing, { players, finalScores: scores, createdAt: when, endedAt: when + 3 * 3600000 });
      updateGame(editing);
      return go('#podium/' + editing.id);
    }
    const gid = Date.now().toString(36);
    updateGame({ id: gid, groupId: grp.id, createdAt: when, endedAt: when + 3 * 3600000, players, rounds: [], finalScores: scores, manual: true });
    setActiveGroup(grp.id);
    newState = null;
    celebrateNext = true;
    go('#podium/' + gid);
  };
}
