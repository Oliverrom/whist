// Start page, "Nyt spil" (shared or own game -> who's here -> seating) and the group page.
// Uses helpers from app.js (loadGroups, groupGames, roundTable, esc, ...), available when these run.

const isShared = () => !!(window.cloud && cloud.enabled);
const groupStatus = g => (isShared() ? (g.cloud ? '☁ delt' : 'ikke delt endnu') : '');

// ---------- Start page ----------
// Nyt spil · Igangværende spil · Dine grupper (shared) · Mine egne spil (only on this phone)
function viewHome() {
  const groups = loadGroups();
  const all = loadGames().slice().sort((a, b) => b.createdAt - a.createdAt);
  const ongoing = all.filter(g => !g.endedAt);
  const own = all.filter(g => g.private && g.endedAt);
  const label = g => (g.private ? 'Eget spil' : (groups.find(x => x.id === g.groupId) || {}).name || '');
  app.innerHTML = `
    ${accountBar()}
    ${logoSvg()}
    <div class="brand">Whist</div>
    <div class="brand-suits"><span>♠</span><span>♥</span><span>♦</span><span>♣</span></div>
    <div class="row home-actions">
      <button class="primary" data-go="#new">Nyt spil</button>
      ${isShared() ? '<button data-go="#join">Tilslut spil</button>' : ''}
    </div>
    ${installCard()}
    ${ongoing.length ? `<h2>Igangværende spil</h2>${ongoing.map(g => gameItem(g, label(g))).join('')}` : ''}

    <h2>Dine grupper</h2>
    ${groups.map(g => `<div class="card list-item group-item" data-go="#group/${g.id}">
        <div class="item-main"><b>${esc(g.name)}</b><small>${g.members.length} spillere · ${groupGames(g.id).length} spil${groupStatus(g) ? ' · ' + groupStatus(g) : ''}</small></div>
        <span class="gi-arrow">›</span>
      </div>`).join('') || '<p class="hint">Ingen grupper endnu.</p>'}
    ${own.length ? `<h2>Mine egne spil</h2>${own.map(g => gameItem(g)).join('')}` : ''}
    <div class="page-end"><button data-go="#table">Takstoversigt</button></div>
  `;
  bindInstallCard();
}

// ---------- Tilslut spil (join a shared game/group with its code) ----------
function viewJoin() {
  if (!isShared()) return go('#');
  app.innerHTML = `
    <h1>Tilslut spil</h1>
    <p class="sub">Skriv koden, du har fået af gruppen.</p>
    <input type="text" id="joincode" class="code-input" maxlength="12" placeholder="Fx K7Q2MX" autocapitalize="characters" autocomplete="off">
    <button class="primary" id="joinbtn">Tilslut</button>
    <button class="ghost" data-go="#">Tilbage</button>
  `;
  const input = document.getElementById('joincode');
  input.focus();
  input.onkeydown = e => { if (e.key === 'Enter') document.getElementById('joinbtn').click(); };
  bindJoinForm();
}

// "Join with a code" – only in the cloud version
function joinForm() {
  if (!isShared()) return '';
  if (!cloud.user) return '<p class="hint">Har du fået en kode? <a href="#login">Log ind</a> for at tilslutte dig.</p>';
  return `<div class="inline-form"><input type="text" id="joincode" maxlength="12" placeholder="Har du en kode? Fx K7Q2MX" autocapitalize="characters"><button id="joinbtn">Tilslut</button></div>`;
}
function bindJoinForm() {
  const joinBtn = document.getElementById('joinbtn');
  if (!joinBtn) return;
  joinBtn.onclick = async () => {
    const code = document.getElementById('joincode').value.trim();
    if (!code) return;
    joinBtn.disabled = true;
    try { const gid = await withLoading(cloud.join(code)); go('#claim/' + gid); }
    catch (e) { joinBtn.disabled = false; showMessage(e.message === 'Ukendt gruppekode' ? 'Den kode findes ikke. Tjek at den er skrevet rigtigt.' : 'Kunne ikke tilslutte: ' + (e.code || e.message)); }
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

// The group code shown at the top of a shared game, so people at the table can join right away.
function gameCodeBar(g) {
  if (g.private) return '';
  const grp = loadGroups().find(x => x.id === g.groupId);
  if (!grp || !grp.code) return '';
  return `<div class="code-strip"><span>${esc(grp.name)} · kode <b>${esc(grp.code)}</b></span><button data-sharecode="${grp.id}">Del</button></div>`;
}
async function shareGroupCode(grp) {
  const text = `Tilslut dig "${grp.name}" i 4 Mands Whist: åbn ${location.origin}${location.pathname}, log ind og brug koden ${grp.code}`;
  try {
    if (navigator.share) await navigator.share({ title: '4 Mands Whist', text });
    else { await navigator.clipboard.writeText(text); showMessage('Koden og linket er kopieret.'); }
  } catch { /* share sheet closed */ }
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-sharecode]');
  if (!b) return;
  const grp = loadGroups().find(x => x.id === b.dataset.sharecode);
  if (grp) shareGroupCode(grp);
});

// ---------- Nyt spil ----------
// newState = { kind: null | 'shared' | 'own', groupId, seats: [names clockwise], pick: seat tapped for swapping }
let newState = null;

function viewNew() {
  const groups = loadGroups();
  if (!newState) newState = { kind: null, groupId: null, seats: [], pick: null };
  const st = newState;
  const grp = groups.find(g => g.id === st.groupId);

  // Step 1: shared or own game?
  if (!st.kind) {
    app.innerHTML = `
      <h1>Nyt spil</h1>
      <p class="sub">Hvilken slags spil?</p>
      <div class="card list-item kind-item" data-kind="shared">
        <span class="kind-icon">☁</span>
        <div class="item-main"><b>Delt spil</b><small>Spil i en gruppe. Gruppen får en kode, så andre kan joine, følge med og taste runder – og I får et fælles leaderboard.</small></div>
        <span class="gi-arrow">›</span>
      </div>
      <div class="card list-item kind-item" data-kind="own">
        <span class="kind-icon">📱</span>
        <div class="item-main"><b>Mit eget spil</b><small>Kun på denne telefon. Du skriver selv navnene, og spillet deles ikke.</small></div>
        <span class="gi-arrow">›</span>
      </div>
      <button class="ghost" data-go="#">Tilbage</button>
    `;
    app.querySelectorAll('[data-kind]').forEach(el => el.onclick = () => {
      st.kind = el.dataset.kind;
      if (st.kind === 'own') st.seats = ['', '', '', ''];
      viewNew();
    });
    return;
  }

  // Step 2 (shared): choose or create the group
  if (st.kind === 'shared' && !grp) {
    app.innerHTML = `
      <h1>Delt spil</h1>
      <p class="sub">Hvilken gruppe spiller?</p>
      ${groups.map(g => `<div class="card list-item group-item" data-pickgroup="${g.id}">
          <div class="item-main"><b>${esc(g.name)}</b><small>${g.members.length ? g.members.map(esc).join(', ') : 'Ingen medlemmer endnu'}</small></div>
          <span class="gi-arrow">›</span>
        </div>`).join('')}
      <h2>Ny gruppe</h2>
      <div class="inline-form"><input type="text" id="newgroup" maxlength="30" placeholder="Navn, fx Herreklubben"><button id="addgroup">+ Opret</button></div>
      <p class="hint">En ny gruppe får automatisk en kode, som andre kan bruge til at joine.</p>
      <button class="ghost" id="backkind">Tilbage</button>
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
      const g = newGroup(name);
      st.groupId = g.id; st.seats = [];
      viewNew();
      showMessage(`Gruppen "${g.name}" er oprettet med koden ${g.code}. Tilføj spillerne nedenfor – koden kan deles fra spillet.`);
    };
    document.getElementById('backkind').onclick = () => { st.kind = null; viewNew(); };
    return;
  }

  // Step 3: who's here + seating
  const own = st.kind === 'own';
  const n = st.seats.length;
  const filled = st.seats.filter(x => x.trim()).length;
  const here = m => st.seats.some(x => sameName(x, m));
  app.innerHTML = `
    <h1>Nyt spil</h1>
    <div class="group-bar card" id="changegroup">
      <span class="gb-label">${own ? 'Eget spil' : 'Gruppe'}</span>
      <span class="gb-name">${own ? 'Kun på denne telefon' : esc(grp.name)}</span>
      <span class="gb-meta">skift ›</span>
    </div>
    ${own ? '' : `
      ${grp.code ? `<div class="code-strip"><span>Kode til at joine: <b>${esc(grp.code)}</b></span><button data-sharecode="${grp.id}">Del</button></div>` : ''}
      <h2>Hvem er med?</h2>
      <p class="hint">Tryk for at fjerne dem, der ikke kan i dag.</p>
      <div class="member-chips attend">${grp.members.map(m => `<button data-attend="${esc(m)}" class="${here(m) ? 'on' : ''}">${here(m) ? '✓ ' : ''}${esc(m)}</button>`).join('')}</div>
      <div class="inline-form"><input type="text" id="newmember" maxlength="20" placeholder="Ny spiller i gruppen"><button id="addmember">+ Tilføj</button></div>`}

    <h2>Bordet</h2>
    <p class="hint">${own ? 'Skriv navnene som I sidder (med uret).'
      : n >= 4 ? (st.pick !== null ? `Tryk på den plads, ${esc(st.seats[st.pick])} skal bytte med.` : 'Tryk på to spillere for at bytte plads, så det passer med hvordan I sidder (med uret).')
      : 'Der skal være mindst 4 spillere.'}</p>
    ${n ? roundTable(n, i => own
        ? `<input type="text" data-name="${i}" maxlength="20" autocomplete="off" placeholder="Plads ${i + 1}" value="${esc(st.seats[i])}">`
        : `<div class="seat-name">${esc(st.seats[i])}</div>`, {
        cls: i => (own ? '' : 'tap seat-pick ' + (st.pick === i ? 'on' : '')), attr: i => (own ? '' : `data-seat="${i}"`),
        center: `<div class="suits">${suitsHtml}</div><div>${n} spillere</div><div class="clockwise">↻ med uret</div>`,
      }) : ''}
    ${own ? `<div class="row"><button id="minus" ${n <= 4 ? 'disabled' : ''}>− Plads</button><button id="plus" ${n >= MAX_PLAYERS ? 'disabled' : ''}>+ Plads</button></div>` : ''}
    ${n > 4 ? `<p class="hint center">${n - 4} sidder over hver runde. Efter hver runde rykker alle én plads med uret.</p>` : ''}
    <button class="primary" id="start" ${n >= 4 && n <= MAX_PLAYERS ? '' : 'disabled'}>Start spil</button>
    <button id="toresult" ${n >= 4 && n <= MAX_PLAYERS ? '' : 'disabled'}>Indtast slutresultat i stedet</button>
    <button class="ghost" data-go="#">Tilbage</button>
  `;
  document.getElementById('changegroup').onclick = () => { newState = { kind: null, groupId: null, seats: [], pick: null }; viewNew(); };
  // own game: free names and +/- seats
  app.querySelectorAll('[data-name]').forEach(inp => inp.oninput = () => { st.seats[+inp.dataset.name] = inp.value; });
  const minus = document.getElementById('minus'), plus = document.getElementById('plus');
  if (minus) minus.onclick = () => { if (st.seats.length > 4) { st.seats.pop(); viewNew(); } };
  if (plus) plus.onclick = () => { if (st.seats.length < MAX_PLAYERS) { st.seats.push(''); viewNew(); } };
  // shared game: attendance, new members and seat swapping
  app.querySelectorAll('[data-attend]').forEach(b => b.onclick = () => {
    const m = b.dataset.attend;
    if (here(m)) st.seats = st.seats.filter(x => !sameName(x, m));
    else if (st.seats.length < MAX_PLAYERS) st.seats.push(m);
    st.pick = null;
    viewNew();
  });
  const addm = document.getElementById('addmember');
  if (addm) addm.onclick = () => {
    const name = document.getElementById('newmember').value.trim();
    if (!name) return;
    if (grp.members.some(m => sameName(m, name))) return showMessage(`${name} er allerede i gruppen.`);
    addMembers(grp.id, [name]);
    if (st.seats.length < MAX_PLAYERS) st.seats.push(name);
    viewNew();
  };
  app.querySelectorAll('[data-seat]').forEach(el => el.onclick = () => {
    const i = +el.dataset.seat;
    if (st.pick === null) st.pick = i;
    else {
      if (st.pick !== i) [st.seats[st.pick], st.seats[i]] = [st.seats[i], st.seats[st.pick]];
      st.pick = null;
    }
    viewNew();
  });
  const names = () => st.seats.map(x => x.trim());
  const valid = () => {
    const ns = names();
    if (ns.length < 4) return false;
    if (ns.some(x => !x)) { showMessage('Udfyld alle pladser (eller fjern en plads).'); return false; }
    if (new Set(ns.map(x => x.toLowerCase())).size !== ns.length) { showMessage('To spillere har samme navn.'); return false; }
    return true;
  };
  document.getElementById('toresult').onclick = () => { if (valid()) { st.seats = names(); go('#result'); } };
  document.getElementById('start').onclick = () => {
    if (!valid()) return;
    const id = Date.now().toString(36);
    updateGame(own
      ? { id, groupId: null, private: true, createdAt: Date.now(), endedAt: null, players: names(), rounds: [] }
      : { id, groupId: grp.id, createdAt: Date.now(), endedAt: null, players: names(), rounds: [] });
    if (!own) setActiveGroup(grp.id);
    newState = null;
    go('#game/' + id);
  };
}

// ---------- One group ----------
function viewGroup(id) {
  const grp = loadGroups().find(g => g.id === id);
  if (!grp) return go('#');
  setActiveGroup(grp.id);
  const games = groupGames(grp.id).sort((a, b) => b.createdAt - a.createdAt);
  const ongoing = games.filter(g => !g.endedAt), done = games.filter(g => g.endedAt);
  app.innerHTML = `
    <h1>${esc(grp.name)}</h1>
    <p class="sub">${grp.members.length} spillere · ${games.length} spil${groupStatus(grp) ? ' · ' + groupStatus(grp) : ''}</p>
    <div class="row">
      <button class="primary" id="playgroup">Nyt spil</button>
      <button data-go="#stats/${grp.id}">🏆 Leaderboard</button>
    </div>
    ${ongoing.length ? `<h2>Igangværende spil</h2>${ongoing.map(g => gameItem(g)).join('')}` : ''}
    <h2>Tidligere spil</h2>
    ${done.length ? done.map(g => gameItem(g)).join('') : '<p class="hint">Ingen afsluttede spil endnu.</p>'}

    ${grp.code ? `<h2>Kode</h2>
      <div class="code-box card"><span class="code">${esc(grp.code)}</span><button data-sharecode="${grp.id}">Del kode</button></div>
      <p class="hint">${isShared() ? 'Andre logger ind og skriver koden på forsiden for at joine. Så ser de gruppens spil live og kan selv taste runder.' : 'Koden bruges, når appen deles i skyen.'}</p>` : ''}
    <h2>Medlemmer</h2>
    <div class="member-list">${grp.members.map(m => `<span class="member"><span class="m-name" data-edit-member="${esc(m)}" role="button" tabindex="0">${esc(m)}</span><button data-remove-member="${esc(m)}" aria-label="Fjern">✕</button></span>`).join('') || '<span class="hint">Ingen medlemmer endnu.</span>'}</div>
    <div class="inline-form"><input type="text" id="newmember" maxlength="20" placeholder="Tilføj spiller"><button id="addmember">+ Tilføj</button></div>
    <p class="hint">Er et medlem ikke med i et spil, betaler de gennemsnittet af de andres betaling i stillingen. Tryk på et navn for at omdøbe det.</p>

    <h2>Navn</h2>
    <div class="inline-form"><input type="text" id="rename" maxlength="30" value="${esc(grp.name)}"><button id="saverename">Omdøb</button></div>

    ${isShared() && grp.cloud && cloud.isCreator(grp.id) ? '<button id="transfer">Overdrag gruppen</button>' : ''}
    ${!isShared() || !grp.cloud || cloud.isCreator(grp.id)
      ? '<button class="danger" id="delgroup">Slet gruppe</button>'
      : '<button class="danger" id="leavegroup">Forlad gruppe</button>'}
    <button class="ghost" data-go="#">Tilbage</button>
  `;
  const transfer = document.getElementById('transfer');
  if (transfer) transfer.onclick = () => {
    // people with an account in the group who have said which player they are ("Hvem er du?")
    const me = cloud.user && cloud.user.uid;
    const people = Object.entries(grp.claims || {}).filter(([u]) => u !== me && (grp.memberUids || []).includes(u));
    if (!people.length) return showMessage(`Der er ingen at overdrage til endnu. Den nye ejer skal først oprette en konto, tilslutte sig med koden ${grp.code} og vælge sit navn under "Hvem er du?".`);
    dialog('Hvem skal overtage gruppen?', [
      ...people.map(([u, name]) => ({ label: name, action: () => askConfirm(
        `Overdrag ${grp.name} til ${name}? ${name} bliver ejer og kan slette gruppen. Du er stadig medlem og kan spille som før.`,
        async () => {
          try { await withLoading(cloud.transferOwnership(grp.id, u)); showMessage(`${name} ejer nu ${grp.name}.`); }
          catch (e) { showMessage('Kunne ikke overdrage gruppen: ' + (e.code || e.message)); }
        }, 'Overdrag') })),
      { label: 'Annuller' },
    ]);
  };
  const leave = document.getElementById('leavegroup');
  if (leave) leave.onclick = () => askConfirm(`Forlad ${grp.name}? Gruppen og dens spil forsvinder fra din telefon, men bliver hos de andre.`, async () => {
    try { await withLoading(cloud.leave(grp.id)); go('#'); } catch (e) { showMessage('Kunne ikke forlade gruppen: ' + (e.code || e.message)); }
  }, 'Forlad');
  document.getElementById('playgroup').onclick = () => {
    newState = { kind: 'shared', groupId: grp.id, seats: grp.members.slice(0, MAX_PLAYERS), pick: null };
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
  app.querySelectorAll('[data-edit-member]').forEach(b => b.onclick = () => editMember(grp.id, b.dataset.editMember));
  document.getElementById('saverename').onclick = () => {
    const name = document.getElementById('rename').value.trim();
    if (name) { updateGroup({ ...grp, name }); viewGroup(id); }
  };
  const del = document.getElementById('delgroup');
  if (del) del.onclick = () => {
    const msg = games.length
      ? `Slet gruppen ${grp.name}? Dens ${games.length} spil slettes også og kan ikke gendannes.`
      : `Slet gruppen ${grp.name}?`;
    askConfirm(msg, () => {
      saveGroups(loadGroups().filter(g => g.id !== grp.id));
      saveGames(loadGames().filter(g => g.groupId !== grp.id));
      const rest = loadGroups();
      if (rest.length) setActiveGroup(rest[0].id); else localStorage.removeItem(ACTIVE_KEY);
      go('#');
    }, 'Slet');
  };
}

// Rename a member (in the group, its games and saved seasons) and choose from which game
// they are charged the average when they are not playing.
function editMember(groupId, name) {
  const grp = loadGroups().find(g => g.id === groupId);
  if (!grp) return;
  const since = (grp.memberSince || {})[name] || 0;
  const done = groupGames(grp.id).filter(g => g.endedAt).sort((a, b) => a.createdAt - b.createdAt);
  // earlier games the member can be counted from (only relevant if they were added later)
  const earlier = since ? done.filter(g => g.createdAt < since) : [];
  const overlay = document.createElement('div');
  overlay.className = 'overlay';
  overlay.innerHTML = `<div class="card dialog member-edit">
    <h2>Ret spiller</h2>
    <label class="fld">Navn<input type="text" id="mename" maxlength="20" value="${esc(name)}"></label>
    ${earlier.length ? `<label class="fld">Med i stillingen fra
      <select id="mesince">
        <option value="${since}" selected>Da ${esc(name)} blev tilføjet (${dateStr(since)})</option>
        ${earlier.slice().reverse().map(g => `<option value="${g.createdAt}">Spillet ${gameDate(g)}${g.players.some(p => sameName(p, name)) ? '' : ' – betaler gennemsnittet'}</option>`).join('')}
      </select></label>
      <p class="hint">Spil uden ${esc(name)} fra den dato tæller med gennemsnittet af de andres betaling.</p>` : ''}
    <div class="row"><button id="mecancel">Annuller</button><button class="primary" id="mesave">Gem</button></div>
  </div>`;
  document.body.appendChild(overlay);
  overlay.querySelector('#mecancel').onclick = () => overlay.remove();
  overlay.querySelector('#mesave').onclick = () => {
    const to = overlay.querySelector('#mename').value.trim();
    const sel = overlay.querySelector('#mesince');
    if (!to) return;
    if (!sameName(to, name) && grp.members.some(m => sameName(m, to))) return showMessage(`Der er allerede en spiller, der hedder ${to}.`);
    overlay.remove();
    renameMember(grp.id, name, to, sel ? Number(sel.value) : null);
    viewGroup(grp.id);
  };
}
function renameMember(groupId, from, to, since) {
  const groups = loadGroups();
  const grp = groups.find(g => g.id === groupId);
  if (!grp) return;
  const swap = v => (typeof v === 'string' && sameName(v, from) ? to : v);
  const deep = v => (Array.isArray(v) ? v.map(deep) : v && typeof v === 'object'
    ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, deep(x)])) : swap(v));
  grp.members = grp.members.map(swap);
  const ms = Object.assign({}, grp.memberSince || {});
  const old = ms[from];
  delete ms[from];
  if (since !== null && since !== undefined) { if (since) ms[to] = since; } else if (old) ms[to] = old;
  grp.memberSince = ms;
  grp.seasons = deep(grp.seasons || []); // saved standings, podiums and awards
  // only my own "Du er …" can be changed by me; the others pick their new name themselves on next open
  const me = window.cloud && cloud.user && cloud.user.uid;
  if (me && grp.claims && grp.claims[me] && sameName(grp.claims[me], from)) grp.claims = Object.assign({}, grp.claims, { [me]: to });
  saveGroups(groups);
  if (from !== to) {
    const games = loadGames();
    let touched = false;
    games.forEach(g => {
      if (g.groupId !== groupId || !g.players.some(p => sameName(p, from))) return;
      g.players = g.players.map(swap); touched = true;
    });
    if (touched) saveGames(games);
  }
}

// ---------- Enter a final result without playing the rounds ----------
// #result        -> new result for the group/players chosen on "Nyt spil"
// #result/<id>   -> edit a result that was entered earlier
// The screen keeps its own state so typed points survive when someone is ticked on/off.
let resultState = null;
function viewResult(id) {
  const editing = id ? getGame(id) : null;
  if (id && (!editing || !editing.finalScores)) return go('#');
  if (!editing && (!newState || (!newState.groupId && newState.kind !== 'own'))) return go('#new');
  const grp = loadGroups().find(g => g.id === (editing ? editing.groupId : newState.groupId)); // null for an own game
  const key = editing ? editing.id : 'new:' + (grp ? grp.id : 'own');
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
    <p class="sub">${grp ? esc(grp.name) : 'Eget spil'} · skriv hver spillers slutpoint</p>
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
    const rsum = document.getElementById('rsum');
    rsum.textContent = players.length ? `Sum af point: ${fmt(sum)}${sum !== 0 ? ' (skal give 0)' : ' ✓'} · samlet pulje: ${kr(pot)}` : '';
    rsum.classList.toggle('bad', sum !== 0);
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
    const total = scores.reduce((x, y) => x + y, 0);
    if (total !== 0) return showMessage(`Point skal give 0 i alt – lige nu giver de ${fmt(total)}. Tjek tallene og +/−.`);
    const [y, m, d] = document.getElementById('rdate').value.split('-').map(Number);
    const when = y ? new Date(y, m - 1, d, 20, 0).getTime() : Date.now();
    resultState = null;
    if (editing) {
      Object.assign(editing, { players, finalScores: scores, createdAt: when, endedAt: when + 3 * 3600000 });
      updateGame(editing);
      return go('#podium/' + editing.id);
    }
    const gid = Date.now().toString(36);
    updateGame(grp
      ? { id: gid, groupId: grp.id, createdAt: when, endedAt: when + 3 * 3600000, players, rounds: [], finalScores: scores, manual: true }
      : { id: gid, groupId: null, private: true, createdAt: when, endedAt: when + 3 * 3600000, players, rounds: [], finalScores: scores, manual: true });
    if (grp) setActiveGroup(grp.id);
    newState = null;
    celebrateNext = true;
    go('#podium/' + gid);
  };
}

// ---------- Account (cloud login) ----------
function accountBar() {
  if (!window.cloud || !cloud.enabled) return '';
  if (!cloud.ready) return '<div class="account-bar"><span class="acc-status">Forbinder…</span></div>';
  if (!cloud.user) return '<div class="account-bar"><button class="acc-btn" data-go="#login">Log ind · del med gruppen</button></div>';
  const name = cloud.user.displayName || cloud.user.email || 'Logget ind';
  return `<div class="account-bar">
    <button class="acc-profile" data-go="#profile"><span class="acc-avatar">${esc(initials(name))}</span><span class="acc-name">${esc(name)}</span></button>
    <span class="acc-right"><button class="acc-btn acc-gear" data-go="#settings" aria-label="Indstillinger" title="Indstillinger">⚙</button>
    <button class="acc-btn" id="logout">Log ud</button></span>
  </div>`;
}

// ---------- Settings ----------
function viewSettings() {
  app.innerHTML = `
    <h1>Indstillinger</h1>
    <p class="sub">Gælder kun på denne telefon</p>
    <div class="settings">${Object.entries(SETTINGS).map(([id, s]) => `<div class="setting-row">
      <span class="st-text"><b>${s.label}</b><small>${s.desc}</small></span>
      <button class="toggle ${settingOn(id) ? 'on' : ''}" data-setting="${id}" aria-pressed="${settingOn(id)}">${settingOn(id) ? 'Til' : 'Fra'}</button>
    </div>`).join('')}</div>
    <button class="ghost" id="settingsback">Tilbage</button>
  `;
  app.querySelectorAll('[data-setting]').forEach(b => b.onclick = async () => {
    const id = b.dataset.setting;
    if (id === 'notify' && !settingOn('notify')) { // turning on: ask the phone for permission first
      const res = await askNotifyPermission();
      if (res !== 'granted') return showMessage(res === 'unsupported'
        ? (isIOS ? 'På iPhone virker notifikationer kun, når appen er føjet til hjemmeskærmen. Åbn den derfra og prøv igen.' : 'Denne browser understøtter ikke notifikationer.')
        : isIOS
          ? 'Notifikationer er slået fra. Åbn iPhonens Indstillinger → Notifikationer → Whist, slå "Tillad notifikationer" til og prøv igen.'
          : isStandalone()
            ? 'Notifikationer er slået fra. Hold fingeren på Whist-ikonet → ⓘ Appinfo → Notifikationer, slå dem til og prøv igen.'
            : 'Notifikationer er blokeret. Tryk på ikonet til venstre for adressen → Tilladelser → Notifikationer → Tillad, og prøv igen.');
      setSetting('notify', true);
      showNotice('Notifikationer er slået til', 'Sådan ser de ud, når en anden taster en runde.');
      return viewSettings();
    }
    setSetting(id, !settingOn(id));
    if (id === 'sound' && settingOn('sound')) cardSound();      // let you hear it
    if (id === 'vibrate' && settingOn('vibrate')) buzz([70, 50, 70]); // and feel it
    viewSettings();
  });
  document.getElementById('settingsback').onclick = () => history.length > 1 ? history.back() : go('#');
}
const initials = n => n.split(/[\s@.]+/).filter(Boolean).slice(0, 2).map(w => w[0].toUpperCase()).join('') || '?';

// ---------- Profile: your own stats across all games ----------
function viewProfile() {
  if (!window.cloud || !cloud.user) return go('#');
  const u = cloud.user;
  const name = u.displayName || '';
  const google = (u.providerData || []).some(p => p.providerId === 'google.com');
  const { me, arch, perGroup, groups } = myStats(u.uid, name);
  const shared = groups.filter(g => g.cloud);
  const hot = streakInfo(me.hot);
  app.innerHTML = `
    <div class="profile-head">
      <span class="profile-avatar">${esc(initials(name || u.email || '?'))}</span>
      <h1>${esc(name || 'Din profil')}</h1>
      <p class="sub">${esc(u.email || '')}${google ? ' · Google' : ''}</p>
    </div>

    <h2>Dine tal</h2>
    ${me.games ? `
      <div class="kpis">
        <div class="kpi"><b>${me.finished}</b><span>spil</span></div>
        <div class="kpi"><b>${me.gameWins}</b><span>vundet</span></div>
        <div class="kpi"><b class="${cls(me.pts)}">${fmt(me.pts)}</b><span>point</span></div>
        <div class="kpi"><b>${Math.round(me.paid)}</b><span>kr betalt</span></div>
      </div>
      <div class="pcard">
        <div class="pcard-arch">${arch.length ? arch.map(x => `<span class="arch-chip">${x.emoji} ${x.name}</span>`).join('') : '<span class="arch-chip none">Ingen arketype endnu</span>'}</div>
        <div class="pcard-stats">
          <div><b>${me.shared}</b><span>delte spil</span></div>
          <div><b>${me.own}</b><span>egne spil</span></div>
          <div><b>${me.rounds}</b><span>runder</span></div>
          <div><b>${me.rounds ? pct(me.roundWins, me.rounds) + '%' : '–'}</b><span>runder vundet</span></div>
          <div><b>${me.calls}</b><span>meldinger</span></div>
          <div><b>${me.calls ? pct(me.callWins, me.calls) + '%' : '–'}</b><span>meldinger vundet</span></div>
          <div><b>${me.bidCount ? dec(avgBid(me)) : '–'}</b><span>stik i snit</span></div>
          <div><b>${me.solo}</b><span>alene</span></div>
          <div><b>${me.hot}${hot ? ' ' + hot.icon.slice(0, 2) : ''}</b><span>bedste stime</span></div>
          <div><b>${fmt(me.best)}</b><span>største gevinst</span></div>
        </div>
      </div>
      <p class="hint">Alle dine spil – både i grupperne og dine egne. Kr betalt er fra afsluttede spil i grupperne. Arketyperne sammenligner din stil med dem, du har spillet med.</p>`
    : '<p class="hint">Når du har spillet, dukker dine tal op her. Vælg nedenfor, hvem du er i dine grupper.</p>'}

    ${trophiesHtml(me)}

    <h2>Dine grupper</h2>
    ${shared.map(g => {
      const mine = (g.claims || {})[u.uid] || '';
      const pg = perGroup.get(g.id);
      return `<div class="card my-group">
        <div class="list-item" data-go="#group/${g.id}">
          <div class="item-main"><b>${esc(g.name)}</b><small>${pg ? `${pg.games} spil · ${fmt(pg.pts)} point · ${kr(pg.paid)} betalt` : `${groupGames(g.id).length} spil · kode ${esc(g.code || '')}`}</small></div>
          <span class="gi-arrow">›</span>
        </div>
        <label class="claim-row">Du er
          <select data-claimgroup="${g.id}">
            <option value="">– vælg dig selv –</option>
            ${g.members.map(m => `<option ${sameName(m, mine) ? 'selected' : ''}>${esc(m)}</option>`).join('')}
          </select>
        </label>
      </div>`;
    }).join('') || '<p class="hint">Du er ikke med i nogen delte grupper endnu.</p>'}

    <h2>Dit navn</h2>
    <div class="inline-form"><input type="text" id="pname" maxlength="30" value="${esc(name)}" placeholder="Dit navn"><button id="savepname">Gem</button></div>
    <p class="hint">Bruges også til at finde dig i dine egne spil.</p>

    <button class="danger" id="logout">Log ud</button>
    <button class="ghost" data-go="#">Tilbage</button>
  `;

  app.querySelectorAll('[data-claimgroup]').forEach(sel => sel.onchange = () => {
    if (sel.value) setClaim(sel.dataset.claimgroup, sel.value);
    viewProfile();
  });
  document.getElementById('savepname').onclick = async () => {
    const n = document.getElementById('pname').value.trim();
    if (!n) return showMessage('Skriv et navn.');
    try { await withLoading(cloud.setName(n)); viewProfile(); showMessage('Dit navn er gemt.'); }
    catch (e) { showMessage('Kunne ikke gemme navnet: ' + (e.code || e.message)); }
  };
}
document.addEventListener('click', e => {
  if (e.target.id === 'logout') askConfirm('Log ud? Dine grupper bliver i skyen.', () => withLoading(cloud.logout()), 'Log ud');
});
window.onCloudAuth = user => {
  if (!user) { if (location.hash !== '#login') go('#login'); else viewLogin(); return; }
  if (location.hash === '#login') go('#'); else route(true);
};

let loginMode = 'login';
function viewLogin() {
  if (!window.cloud || !cloud.enabled) return go('#');
  if (cloud.user) return go('#');
  localStorage.removeItem(INSTALL_KEY); // the "add to home screen" box comes back after every login
  const signup = loginMode === 'signup';
  app.innerHTML = `
    ${logoSvg()}
    <h1>${signup ? 'Opret konto' : 'Log ind'}</h1>
    <p class="sub">Saml bordet, gem spillene og følg stillingen live.</p>
    <button class="primary" id="google">Fortsæt med Google</button>
    <h2>Eller med e-mail</h2>
    ${signup ? '<input type="text" id="lname" placeholder="Dit navn" autocomplete="name">' : ''}
    <input type="text" id="lemail" placeholder="E-mail" autocomplete="email" inputmode="email">
    <input type="password" id="lpw" placeholder="Adgangskode (mindst 6 tegn)" autocomplete="${signup ? 'new-password' : 'current-password'}" class="pw">
    <button id="lsubmit">${signup ? 'Opret konto' : 'Log ind'}</button>
    <div class="login-links">
      <button class="link" id="lswitch">${signup ? 'Log ind' : 'Opret en konto'}</button>
      ${signup ? '' : '<span class="sep" aria-hidden="true"><i>♠</i><i>♥</i><i>♦</i><i>♣</i></span><button class="link" id="lreset">Glemt adgangskode?</button>'}
    </div>
  `;
  const err = e => showMessage({
    'auth/invalid-credential': 'Forkert e-mail eller adgangskode.',
    'auth/invalid-email': 'Den e-mail ser forkert ud.',
    'auth/email-already-in-use': 'Der findes allerede en konto med den e-mail.',
    'auth/weak-password': 'Adgangskoden skal være mindst 6 tegn.',
    'auth/unauthorized-domain': 'Denne adresse er ikke godkendt i Firebase (Authorized domains).',
  }[e.code] || 'Det gik ikke: ' + (e.code || e.message));
  document.getElementById('google').onclick = () => withLoading(cloud.loginGoogle()).catch(err);
  document.getElementById('lsubmit').onclick = () => {
    const email = document.getElementById('lemail').value.trim(), pw = document.getElementById('lpw').value;
    const p = signup ? cloud.signupEmail((document.getElementById('lname') || {}).value || '', email, pw) : cloud.loginEmail(email, pw);
    withLoading(p).catch(err);
  };
  document.getElementById('lswitch').onclick = () => { loginMode = signup ? 'login' : 'signup'; viewLogin(); };
  const reset = document.getElementById('lreset');
  if (reset) reset.onclick = () => {
    const email = document.getElementById('lemail').value.trim();
    if (!email) return showMessage('Skriv din e-mail først.');
    withLoading(cloud.resetPassword(email)).then(() => showMessage('Vi har sendt en mail, så du kan vælge en ny adgangskode.')).catch(err);
  };
}

// ---------- After joining: who are you? ----------
// Tap your name if the group already has you as a player, or add yourself with your profile name.
function viewClaim(gid) {
  const grp = loadGroups().find(g => g.id === gid);
  if (!grp) { // the group is still on its way from the cloud
    app.innerHTML = '<div class="splash"><div class="splash-suits"><span>♠</span><span>♥</span><span>♦</span><span>♣</span></div></div>';
    return;
  }
  const me = (cloud.user && (cloud.user.displayName || (cloud.user.email || '').split('@')[0])) || '';
  const already = grp.members.some(m => sameName(m, me));
  app.innerHTML = `
    <h1>Velkommen!</h1>
    <p class="sub">Du er nu med i <b>${esc(grp.name)}</b>. Hvem er du ved bordet?</p>
    ${grp.members.length ? `<h2>Tryk på dit navn</h2>
      <div class="member-chips">${grp.members.map(m => `<button data-claim="${esc(m)}" class="${sameName(m, me) ? 'on' : ''}">${esc(m)}</button>`).join('')}</div>` : ''}
    ${me && !already ? `<button class="primary" id="addme">Tilføj mig som ${esc(me)}</button>` : ''}
    <h2>Andet navn</h2>
    <div class="inline-form"><input type="text" id="claimname" maxlength="20" placeholder="Dit navn ved bordet"><button id="claimadd">+ Tilføj</button></div>
    <button class="ghost" data-go="#group/${grp.id}">Spring over</button>
  `;
  const done = () => go('#group/' + grp.id);
  app.querySelectorAll('[data-claim]').forEach(b => b.onclick = () => { setClaim(grp.id, b.dataset.claim); done(); });
  const addme = document.getElementById('addme');
  if (addme) addme.onclick = () => { addMembers(grp.id, [me]); setClaim(grp.id, me); done(); };
  document.getElementById('claimadd').onclick = () => {
    const n = document.getElementById('claimname').value.trim();
    if (!n) return;
    addMembers(grp.id, [n]); setClaim(grp.id, n); done();
  };
}
