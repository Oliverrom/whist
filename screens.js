// Start page, "Nyt spil" (shared or own game -> who's here -> seating) and the group page.
// Uses helpers from app.js (loadGroups, groupGames, roundTable, esc, ...), available when these run.

const isShared = () => !!(window.cloud && cloud.enabled);
const groupStatus = g => (isShared() ? (g.cloud ? icon('cloud') + ' delt' : 'ikke delt endnu') : '');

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
    <button class="add-group-link" id="homenewgroup">+ Ny gruppe</button>
    ${own.length ? `<h2>Mine egne spil</h2>${own.map(g => gameItem(g)).join('')}` : ''}
  `;
  bindInstallCard();
  document.getElementById('homenewgroup').onclick = () => startNewGroup('home');
}

// ---------- Tilslut spil (join a shared game/group with its code) ----------
function viewJoin() {
  if (!isShared()) return go('#');
  app.innerHTML = `
    <h1>Tilslut spil</h1>
    <p class="sub">Indtast gruppens kode.</p>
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
  const lead = g.endedAt ? `${emblem('crown')} ${esc(r[0].name)} (${fmt(r[0].pts)})` : `${g.rounds.length} runder spillet`;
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
  return `<div class="code-strip">
    <b class="cs-name">${esc(grp.name)}</b>
    <span class="cs-code"><small>Kode:</small><b>${esc(grp.code)}</b></span>
    <button class="cs-share" data-sharecode="${grp.id}" aria-label="Del koden" title="Del koden">${icon('share')}</button>
  </div>`;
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
        <span class="kind-icon">${icon('group')}</span>
        <div class="item-main"><b>Delt spil</b><small>For en fast spillegruppe. Alle med gruppens kode kan følge stillingen og indtaste runder, og resultaterne samles på en fælles rangliste.</small></div>
        <span class="gi-arrow">›</span>
      </div>
      <div class="card list-item kind-item" data-kind="own">
        <span class="kind-icon">${icon('phone')}</span>
        <div class="item-main"><b>Mit eget spil</b><small>Gemmes kun på denne telefon. Du indtaster selv spillerne, og spillet deles ikke.</small></div>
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
      ${groups.length ? '' : '<p class="hint">Du har ingen grupper endnu. Opret en, og del koden med de andre.</p>'}
      <button class="${groups.length ? 'add-group-link' : 'primary'}" id="newgroupbtn">+ Opret ny gruppe</button>
      <button class="ghost" id="backkind">Tilbage</button>
    `;
    app.querySelectorAll('[data-pickgroup]').forEach(el => el.onclick = () => {
      const g = groups.find(x => x.id === el.dataset.pickgroup);
      st.groupId = g.id;
      st.seats = g.members.slice(0, MAX_PLAYERS); // everyone attends by default
      viewNew();
    });
    document.getElementById('newgroupbtn').onclick = () => startNewGroup('new');
    document.getElementById('backkind').onclick = () => { st.kind = null; viewNew(); };
    return;
  }

  // Step 3: who's here + seating
  const own = st.kind === 'own';
  const n = st.seats.length;
  const filled = st.seats.filter(x => x.trim()).length;
  const here = m => st.seats.some(x => sameName(x, m));
  // tonight's games: the group's games, minus any deselected on this screen
  const groupGames_ = groupRules(own ? null : grp).games;
  if (!st.games || st.gamesFor !== (own ? 'own' : grp.id)) { st.games = groupGames_.slice(); st.gamesFor = own ? 'own' : grp.id; }
  const tonight = st.games.filter(id => groupGames_.includes(id));
  app.innerHTML = `
    <h1>Nyt spil</h1>
    <div class="group-bar card" id="changegroup">
      <span class="gb-label">${own ? 'Eget spil:' : 'Gruppe:'}</span>
      <span class="gb-name">${own ? 'Kun på denne telefon' : esc(grp.name)}</span>
      <span class="gb-meta">skift ›</span>
    </div>
    ${own ? '' : `
      ${grp.code ? `<div class="code-strip"><span>Gruppens kode: <b>${esc(grp.code)}</b></span><button data-sharecode="${grp.id}">Del</button></div>` : ''}
      <h2>Hvem er med?</h2>
      <p class="hint">${grp.members.length ? 'Fravælg dem, der ikke er med i aften.' : 'Tilføj spillerne i gruppen.'}</p>
      <div class="member-chips attend">${grp.members.map(m => `<button data-attend="${esc(m)}" class="${here(m) ? 'on' : ''}">${here(m) ? icon('check') + ' ' : ''}${esc(m)}</button>`).join('')}</div>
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
    <h2>Spil i aften</h2>
    <p class="hint">Fravælg de spil, I ikke spiller i aften.${own ? ' Pointene følger dine egne takster.' : ' Pointene følger gruppens takster.'}</p>
    <div class="game-pick">${GAME_TYPES.filter(t => groupRules(grp).games.includes(t.id)).map(t => `<button data-tgame="${t.id}" class="${tonight.includes(t.id) ? 'on' : ''}" aria-pressed="${tonight.includes(t.id)}">${t.name}</button>`).join('')}</div>
    <button class="link" data-go="#rules/${own ? 'own' : grp.id}">${own ? 'Ret dine spil og takster ›' : 'Ret gruppens spil og takster ›'}</button>
    <button class="primary" id="start" ${n >= 4 && n <= MAX_PLAYERS ? '' : 'disabled'}>Start spil</button>
    <button id="toresult" ${n >= 4 && n <= MAX_PLAYERS ? '' : 'disabled'}>Indtast slutresultat i stedet</button>
    <button class="ghost" data-go="#">Tilbage</button>
  `;
  app.querySelectorAll('[data-tgame]').forEach(b => b.onclick = () => {
    const id = b.dataset.tgame;
    if (tonight.includes(id)) { if (tonight.length === 1) return showMessage('Der skal være mindst ét spil.'); st.games = tonight.filter(x => x !== id); }
    else st.games = tonight.concat(id);
    viewNew();
  });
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
    if (ns.some(x => !x)) { showMessage('Udfyld alle pladser, eller fjern de tomme.'); return false; }
    if (new Set(ns.map(x => x.toLowerCase())).size !== ns.length) { showMessage('To spillere har samme navn.'); return false; }
    return true;
  };
  document.getElementById('toresult').onclick = () => { if (valid()) { st.seats = names(); go('#result'); } };
  document.getElementById('start').onclick = () => {
    if (!valid()) return;
    const id = Date.now().toString(36);
    updateGame(own
      ? { id, groupId: null, private: true, createdAt: Date.now(), endedAt: null, players: names(), rounds: [], rules: rulesSnapshot(null, tonight) }
      : { id, groupId: grp.id, createdAt: Date.now(), endedAt: null, players: names(), rounds: [], rules: rulesSnapshot(grp, tonight) });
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
    <div class="grp-title"><h1>${esc(grp.name)}</h1><button class="grp-rename" id="renamebtn" aria-label="Omdøb gruppen">${PENCIL}</button></div>
    <div class="set-panel grp-rename-form" id="renameform" hidden><div class="set-row sr-form"><input type="text" id="rename" maxlength="30" value="${esc(grp.name)}" class="sr-input" aria-label="Gruppens navn"><button id="saverename" class="sr-btn">Gem</button></div></div>
    <p class="sub">${grp.members.length} spillere · ${games.length} spil${groupStatus(grp) ? ' · ' + groupStatus(grp) : ''}</p>
    <div class="row">
      <button class="primary" id="playgroup">Nyt spil</button>
      <button data-go="#stats/${grp.id}">${icon('trophy')} Rangliste</button>
    </div>
    ${ongoing.length ? `<h2>Igangværende spil</h2>${ongoing.map(g => gameItem(g)).join('')}` : ''}
    <h2>Tidligere spil</h2>
    ${done.length ? done.map(g => gameItem(g)).join('') : '<p class="hint">Ingen afsluttede spil endnu.</p>'}

    <h2>Medlemmer</h2>
    <div class="set-panel">
      ${grp.members.length ? `<div class="member-list sp-members">${grp.members.map(m => `<span class="member"><span class="m-name" data-edit-member="${esc(m)}" role="button" tabindex="0">${esc(m)}</span><button data-remove-member="${esc(m)}" aria-label="Fjern">✕</button></span>`).join('')}</div>` : ''}
      <div class="set-row sr-form"><input type="text" id="newmember" maxlength="20" placeholder="Tilføj spiller" class="sr-input"><button id="addmember" class="sr-btn">+ Tilføj</button></div>
      ${grp.code ? `<div class="set-row"><span class="sr-label">Gruppens kode</span><b class="sr-code">${esc(grp.code)}</b><button class="cs-share sr-share" data-sharecode="${grp.id}" aria-label="Del koden">${icon('share')}</button></div>` : ''}
    </div>
    <p class="ng-note">${grp.members.length ? '<span>Tryk på et navn for at omdøbe det.</span> ' : ''}${grp.code ? `<span>${isShared() ? 'Del koden, så de andre kan tilslutte sig og selv taste runder.' : 'Koden bruges, når appen deles i skyen.'}</span>` : ''}</p>

    <h2>Regler</h2>
    <div class="set-panel">
      <div class="set-row sr-link" data-go="#rules/${grp.id}" role="button" tabindex="0"><span class="sr-label">Spil og takster</span><span class="sr-val">${rulesSummary(grp)}</span><span class="sr-arrow">›</span></div>
    </div>

    <div class="grp-end">
    ${isShared() && grp.cloud && cloud.isCreator(grp.id) ? '<button id="transfer">Overdrag gruppen</button>' : ''}
    ${!isShared() || !grp.cloud || cloud.isCreator(grp.id)
      ? '<button class="danger" id="delgroup">Slet gruppe</button>'
      : '<button class="danger" id="leavegroup">Forlad gruppe</button>'}
    <button class="ghost" data-go="#">Tilbage</button>
    </div>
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
    askConfirm(`Fjern ${m} fra gruppen? Tidligere spil bevares.`, () => {
      updateGroup({ ...grp, members: grp.members.filter(x => x !== m) }); viewGroup(id);
    }, 'Fjern');
  });
  app.querySelectorAll('[data-edit-member]').forEach(b => b.onclick = () => editMember(grp.id, b.dataset.editMember));
  document.getElementById('renamebtn').onclick = () => {
    const f = document.getElementById('renameform'); f.hidden = !f.hidden;
    if (!f.hidden) { const inp = document.getElementById('rename'); inp.focus(); inp.select(); }
  };
  document.getElementById('rename').onkeydown = e => { if (e.key === 'Enter') document.getElementById('saverename').click(); };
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

// ---------- A group's games and points ----------
const RULE_NAMES = Object.fromEntries(GAME_TYPES.map(t => [t.id, t.name]));
function rulesSummary(grp) {
  const R = groupRules(grp);
  const custom = grp.rules && JSON.stringify(R) !== JSON.stringify(DEFAULT_RULES);
  const n = R.games.length, all = GAME_TYPES.length;
  return `${custom ? 'Egne takster' : 'Standardtakster'} · ${n === all ? 'alle spil' : `${n} af ${all} spil`}`;
}
let rulesDraft = null;
// ---------- Ny gruppe (one page: name, games, points table, settlement; then the code) ----------
// from = 'home' (Dine grupper) or 'new' (Nyt spil › Delt spil): where the flow returns to.
let groupDraft = null;
function startNewGroup(from) {
  groupDraft = { step: 1, from, name: '', games: GAME_TYPES.map(t => t.id), table: 'std', money: 'pot', gid: null };
  go('#newgroup');
}
const MONEY_TEXT = {
  pot: 'Alle betaler et indskud pr. spil, og minuspoint betales oveni. Pengene samles i en fælles pulje.',
  between: 'I afregner direkte med hinanden: minuspoint betaler, pluspoint får.',
  none: 'Ingen penge. Ranglisten viser kun stillingen.',
};
function draftRules(d) {
  const r = JSON.parse(JSON.stringify(DEFAULT_RULES));
  r.money = d.money; r.games = d.games.slice();
  if (d.money !== 'pot') r.buyIn = 0;
  return r;
}
function viewNewGroup() {
  const d = groupDraft;
  if (!d) return go('#');
  const seg = (attr, cur, opts) => `<div class="seg-pick" role="radiogroup">${opts.map(([v, label]) =>
    `<button ${attr}="${v}" role="radio" class="${cur === v ? 'on' : ''}" aria-checked="${cur === v}">${label}</button>`).join('')}</div>`;
  const back = d.from === 'new' ? '#new' : '#';
  let body = '';
  body += `
    <h2>Navn</h2>
    <input type="text" id="ngname" maxlength="30" placeholder="Fx Torsdagsklubben" value="${esc(d.name)}" autocomplete="off">
    <p class="ng-note">Det navn, alle i gruppen ser.</p>`;
  body += `
    <h2>Spil I spiller</h2>
    <div class="game-pick">${GAME_TYPES.map(t => { const on = d.games.includes(t.id); return `<button data-nggame="${t.id}" class="${on ? 'on' : ''}" aria-pressed="${on}">${t.name}</button>`; }).join('')}</div>
    <p class="ng-note">Fravalgte spil vises ikke, når man taster en runde.</p>`;
  body += `
    <h2>Pointoversigt</h2>
    ${seg('data-ngtable', d.table, [['std', 'Standard'], ['own', 'Egne takster']])}
    <p class="ng-note">${d.table === 'own' ? 'Du sætter jeres egne point for hvert spil, når gruppen er oprettet.' : 'Den almindelige takstoversigt for 4 mands whist.'}</p>`;
  body += `
    <h2>Afregning</h2>
    ${seg('data-ngmoney', d.money, [['pot', 'Fælleskasse'], ['between', 'Mellem spillere'], ['none', 'Kun point']])}
    <p class="ng-note">${MONEY_TEXT[d.money]}${d.money === 'none' ? '' : ' Det gøres op, når sæsonen slutter.'}</p>`;
  if (d.step === 5) {
    const g = loadGroups().find(x => x.id === d.gid);
    if (!g) { groupDraft = null; return go('#'); }
    app.innerHTML = `<div class="ng-wrap">
      <h1>${esc(g.name)}</h1>
      <p class="sub">Gruppen er oprettet</p>
      <div class="ng-code card"><small>Gruppens kode</small><b>${esc(g.code)}</b></div>
      <p class="ng-note ng-center">Del koden med de andre. De logger ind og indtaster den for at tilslutte sig.</p>
      <button class="primary" data-sharecode="${g.id}">${icon('share')} Del koden</button>
      ${d.table === 'own' ? `<button id="ngrules">Sæt jeres takster</button>` : ''}
      <button id="ngplay">Start et spil</button>
      <button class="ghost" data-go="#group/${g.id}">Til gruppen</button></div>`;
    const play = () => { newState = { kind: 'shared', groupId: g.id, seats: g.members.slice(0, MAX_PLAYERS), pick: null }; groupDraft = null; go('#new'); };
    document.getElementById('ngplay').onclick = play;
    const rb = document.getElementById('ngrules');
    if (rb) rb.onclick = () => { groupDraft = null; go('#rules/' + g.id + '/takster'); };
    return;
  }
  app.innerHTML = `<div class="ng-wrap">
    <h1>Ny gruppe</h1>
    <div class="ng-body ng-one">${body}</div>
    <button class="primary" id="ngnext">Opret gruppe</button>
    <button class="ghost" id="ngback">Annuller</button></div>`;
  const nameIn = document.getElementById('ngname');
  if (nameIn) {
    nameIn.oninput = () => { d.name = nameIn.value; };
    nameIn.onkeydown = e => { if (e.key === 'Enter') document.getElementById('ngnext').click(); };
    if (!d.shown && !matchMedia('(pointer: coarse)').matches) nameIn.focus();
    d.shown = true;
  }
  // a choice redraws the page; keep it where it is
  const redraw = () => { const y = scrollY; viewNewGroup(); scrollTo(0, y); };
  app.querySelectorAll('[data-nggame]').forEach(b => b.onclick = () => {
    const id = b.dataset.nggame;
    if (d.games.includes(id)) { if (d.games.length === 1) return showMessage('Der skal være mindst ét spil.'); d.games = d.games.filter(x => x !== id); }
    else d.games = GAME_TYPES.map(t => t.id).filter(x => x === id || d.games.includes(x));
    redraw();
  });
  app.querySelectorAll('[data-ngtable]').forEach(b => b.onclick = () => { d.table = b.dataset.ngtable; redraw(); });
  app.querySelectorAll('[data-ngmoney]').forEach(b => b.onclick = () => { d.money = b.dataset.ngmoney; redraw(); });
  document.getElementById('ngback').onclick = () => { groupDraft = null; go(back); };
  document.getElementById('ngnext').onclick = () => {
    if (!d.name.trim()) { showMessage('Skriv et navn til gruppen.'); return nameIn && nameIn.focus(); }
    const g = newGroup(d.name, draftRules(d));
    d.gid = g.id; d.step = 5;
    viewNewGroup();
  };
}

function viewRules(gid, sub) {
  const only = sub === 'takster'; // straight after creating a group: just the points, the rest is already chosen
  const own = gid === 'own'; // the rules for your own games, kept on this phone
  const grp = own ? { id: 'own', name: 'Mine egne spil', rules: loadOwnRules() } : loadGroups().find(g => g.id === gid);
  if (!grp) return go('#');
  if (!rulesDraft || rulesDraft.gid !== gid) rulesDraft = { gid, r: JSON.parse(JSON.stringify(groupRules(grp))) };
  const r = rulesDraft.r;
  const on = id => r.games.includes(id);
  const numIn = (attr, val, extra = '') => `<input type="number" inputmode="decimal" min="0" step="1" ${attr} value="${val}" ${extra}>`;
  const tableGames = GAME_TYPES.filter(t => t.table && on(t.id));
  const fixedGames = GAME_TYPES.filter(t => !t.table && on(t.id));
  const others = own ? [] : loadGroups().filter(g => g.id !== gid && g.rules);
  const backTo = own ? '#new' : '#group/' + gid;
  const cur = esc(r.currency || 'kr');
  const modeChip = (m, label) => `<button data-rmoney="${m}" class="${r.money === m ? 'on' : ''}" aria-pressed="${r.money === m}">${label}</button>`;
  const moneyHtml = `
    <h2>Penge</h2>
    <div class="member-chips money-modes gold-pick">${modeChip('pot', 'Fælleskasse')}${modeChip('between', 'Mellem spillerne')}${modeChip('none', 'Ingen penge')}</div>
    <p class="hint">${r.money === 'pot' ? 'Alle betaler et indskud pr. spil, og minuspoint betales oveni. Pengene samles i en fælles pulje.'
      : r.money === 'between' ? 'I afregner direkte med hinanden: minuspoint betaler, pluspoint får. Appen viser, hvem der skal betale hvem.'
      : 'Der spilles kun om point. Ranglisten viser stillingen uden beløb.'}</p>
    ${r.money === 'none' ? '' : `<div class="card rules-card">
      ${r.money === 'pot' ? `<label class="rc-row"><span>Indskud pr. spil (${cur})</span>${numIn('data-rbuyin', r.buyIn)}</label>
      <label class="rc-row"><span>${cur} pr. minuspoint</span>${numIn('data-rper', r.perPoint, 'step="0.5"')}</label>`
      : `<label class="rc-row"><span>${cur} pr. point</span>${numIn('data-rper', r.perPoint, 'step="0.5"')}</label>`}
    </div>`}
`;
  app.innerHTML = `
    <h1>${only ? 'Jeres takster' : 'Spil og takster'}</h1>
    <p class="sub">${esc(grp.name)}${own ? ' · kun på denne telefon' : ''}</p>
    ${only ? '<p class="hint">Sæt pointene for de spil, I har valgt. Intet gemmes, før du trykker Gem.</p>' : ''}

    ${!only && others.length ? `<div class="rc-copy"><span>Kopiér fra en anden gruppe</span>
      <div class="member-chips">${others.map(g => `<button data-copyrules="${g.id}">${esc(g.name)}</button>`).join('')}</div></div>` : ''}

    ${only ? '' : `<h2>Spil I spiller</h2>
    <p class="hint">Fravalgte spil vises ikke, når man taster en runde.</p>`}
    <div class="member-chips attend gold-pick${only ? ' hidden-pick' : ''}">${GAME_TYPES.map(t => `<button data-rgame="${t.id}" class="${on(t.id) ? 'on' : ''}" aria-pressed="${on(t.id)}">${t.name}</button>`).join('')}</div>

    ${tableGames.length ? `<h2>Laveste melding</h2>
    <div class="card rules-card"><div class="rc-row rc-minbid"><span>Hvor lavt man kan melde<small>Standard er 7. Vælger I lavere, kommer der felter til de meldinger i tabellen nedenfor.</small></span>
      <div class="chips minbid">${[1, 2, 3, 4, 5, 6, 7].map(b => `<button data-rminbid="${b}" class="${(r.minBid || 7) === b ? 'on' : ''}" aria-pressed="${(r.minBid || 7) === b}">${b}</button>`).join('')}</div></div></div>` : ''}

    ${tableGames.length ? `<h2>Stik-spil</h2>
    <p class="hint">Point når melderen får præcis det meldte antal stik (${r.minBid || 7}–13). Hvert stik over giver trinnet ekstra, og hvert stik for lidt koster trinnet mere. Retter du "Pr. stik over/under", følger de højere meldinger med.</p>
    ${tableGames.map(t => `<div class="card rules-card">
      <div class="rc-head"><b>${t.name}</b><label>Pr. stik over/under ${numIn(`data-step="${t.id}"`, r.step[t.id])}</label></div>
      <div class="rc-bids" style="grid-template-columns: repeat(${(() => { const n = 14 - (r.minBid || 7); return n <= 7 ? n : Math.ceil(n / 2); })()}, minmax(0, 1fr))">${LOW_BIDS.filter(b => b >= (r.minBid || 7)).map(b => `<label><span>${b}</span>${numIn(`data-low="${t.id}:${b - 1}"`, ((r.low || {})[t.id] || [])[b - 1] ?? r.base[t.id][0])}</label>`).join('')}${BIDS.map((b, k) => `<label><span>${b}</span>${numIn(`data-base="${t.id}:${k}"`, r.base[t.id][k])}</label>`).join('')}</div>
    </div>`).join('')}` : ''}

    ${fixedGames.length ? `<h2>Faste spil</h2>
    <div class="card rules-card">${fixedGames.map(t => `<label class="rc-row"><span>${t.name}</span>${numIn(`data-fixed="${t.id}"`, r.fixed[t.id])}</label>`).join('')}</div>` : ''}

    <h2>Regler</h2>
    <div class="card rules-card">
      ${tableGames.some(t => t.trump) ? `<div class="rc-row"><span>Klør som trumf giver dobbelt</span>
        <div class="chips"><button data-rclubs="1" class="${r.clubs ? 'on' : ''}">Ja</button><button data-rclubs="0" class="${r.clubs ? '' : 'on'}">Nej</button></div></div>` : ''}
      <label class="rc-row"><span>Pointloft pr. runde<small>Det meste man kan vinde eller tabe til hver modspiller i én runde. 0 = intet loft</small></span>${numIn('data-rmax', r.max)}</label>
    </div>

    ${only ? '' : moneyHtml}

    <p class="hint">Ændringer gælder nye spil. Spil der allerede er startet, beholder de takster, de blev startet med.</p>

    <button class="primary" id="saverules">Gem</button>
    <button id="resetrules">Nulstil til standard</button>
    <button class="ghost" id="rulesback">Tilbage</button>
  `;
  const val = el => { const v = parseFloat(String(el.value).replace(',', '.')); return Number.isFinite(v) && v >= 0 ? v : null; };
  const bindNum = (sel, set) => app.querySelectorAll(sel).forEach(el => el.oninput = () => { const v = val(el); if (v !== null) set(el, v); });
  // Changing "pr. stik over/under" moves the higher bids with it: each bid above 7 changes by
  // 2 × the change per step up (as in the standard table: Alm. 1, 3, 5 … with 1 per stik). 7 stays put.
  bindNum('[data-step]', (el, v) => {
    const id = el.dataset.step, nv = Math.round(v), d = nv - r.step[id];
    r.step[id] = nv;
    if (!d) return;
    r.base[id] = r.base[id].map((x, k) => Math.max(0, x + 2 * d * k));
    r.base[id].forEach((x, k) => { const inp = app.querySelector(`[data-base="${id}:${k}"]`); if (inp && inp !== document.activeElement) inp.value = x; });
  });
  bindNum('[data-base]', (el, v) => { const [id, k] = el.dataset.base.split(':'); r.base[id][+k] = Math.round(v); });
  bindNum('[data-low]', (el, v) => { const [id, k] = el.dataset.low.split(':'); r.low = r.low || {}; r.low[id] = r.low[id] || LOW_BIDS.map(() => r.base[id][0]); r.low[id][+k] = Math.round(v); });
  app.querySelectorAll('[data-rminbid]').forEach(b => b.onclick = () => {
    r.minBid = +b.dataset.rminbid;
    // bids under 7 start out the same as a bid of 7
    TABLE_GAMES.forEach(id => { r.low = r.low || {}; r.low[id] = r.low[id] || LOW_BIDS.map(() => r.base[id][0]); });
    const y = scrollY; viewRules(gid, sub); scrollTo(0, y);
  });
  bindNum('[data-fixed]', (el, v) => { r.fixed[el.dataset.fixed] = Math.round(v); });
  bindNum('[data-rmax]', (el, v) => { r.max = Math.round(v); });
  bindNum('[data-rbuyin]', (el, v) => { r.buyIn = Math.round(v); });
  bindNum('[data-rper]', (el, v) => { r.perPoint = v; });
  app.querySelectorAll('[data-rgame]').forEach(b => b.onclick = () => {
    const id = b.dataset.rgame;
    if (on(id)) { if (r.games.length === 1) return showMessage('Der skal være mindst ét spil.'); r.games = r.games.filter(x => x !== id); }
    else r.games = GAME_TYPES.map(t => t.id).filter(x => x === id || r.games.includes(x));
    viewRules(gid, sub);
  });
  app.querySelectorAll('[data-rclubs]').forEach(b => b.onclick = () => { r.clubs = b.dataset.rclubs === '1'; viewRules(gid, sub); });
  app.querySelectorAll('[data-rmoney]').forEach(b => b.onclick = () => { r.money = b.dataset.rmoney; viewRules(gid, sub); });
  app.querySelectorAll('[data-preset]').forEach(b => b.onclick = () => {
    const keep = r.currency;
    rulesDraft = { gid, r: presetRules(b.dataset.preset) };
    rulesDraft.r.currency = keep || 'kr';
    viewRules(gid, sub); scrollTo({ top: 0, behavior: 'smooth' });
  });
  app.querySelectorAll('[data-copyrules]').forEach(b => b.onclick = () => {
    const src = loadGroups().find(g => g.id === b.dataset.copyrules);
    if (!src) return;
    rulesDraft = { gid, r: JSON.parse(JSON.stringify(groupRules(src))) };
    viewRules(gid, sub); showMessage(`Reglerne fra ${src.name} er hentet. Tryk Gem for at bruge dem.`);
  });
  document.getElementById('saverules').onclick = () => {
    if (own) {
      saveOwnRules(JSON.parse(JSON.stringify(r)));
      rulesDraft = null; go(backTo);
      return showMessage('Gemt. Dine nye egne spil bruger nu disse spil og takster.');
    }
    const g = loadGroups().find(x => x.id === gid);
    if (!g) return go('#');
    updateGroup({ ...g, rules: JSON.parse(JSON.stringify(r)) });
    rulesDraft = null;
    go(backTo);
    showMessage('Gemt. Nye spil i gruppen bruger nu disse spil og takster.');
  };
  document.getElementById('resetrules').onclick = () => askConfirm('Sæt alle spil og takster tilbage til standard? (Først når du trykker Gem.)', () => {
    rulesDraft = { gid, r: JSON.parse(JSON.stringify(DEFAULT_RULES)) };
    viewRules(gid, sub);
  }, 'Nulstil');
  document.getElementById('rulesback').onclick = () => { rulesDraft = null; go(backTo); };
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
    <p class="hint">Fravælg dem, der ikke var med.</p>
    <div class="member-chips attend">${everyone.map(m => `<button data-rattend="${esc(m)}" class="${players.includes(m) ? 'on' : ''}">${players.includes(m) ? icon('check') + ' ' : ''}${esc(m)}</button>`).join('')}</div>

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
    ${absent.length ? `<p class="hint">Ikke med: ${absent.map(esc).join(', ')} – de betaler gennemsnittet på ranglisten.</p>` : ''}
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
      const rr = editing ? editing.rules : rulesSnapshot(grp);
      app.querySelector(`[data-pay="${i}"]`).textContent = v === null ? '' : payLabel(v, rr);
      if (v !== null) { sum += v; pot += payment(v, rr); }
    });
    const rsum = document.getElementById('rsum');
    const rr = editing ? editing.rules : rulesSnapshot(grp);
    rsum.textContent = players.length ? `Sum af point: ${fmt(sum)}${sum !== 0 ? ' (skal give 0)' : ' ✓'}${normRules(rr).money === 'pot' ? ` · samlet pulje: ${kr(pot, rr)}` : ''}` : '';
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
    if (total !== 0) return showMessage(`Pointene skal give 0 i alt, men giver nu ${fmt(total)}. Kontrollér tal og fortegn.`);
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
      ? { id: gid, groupId: grp.id, createdAt: when, endedAt: when + 3 * 3600000, players, rounds: [], finalScores: scores, manual: true, rules: rulesSnapshot(grp) }
      : { id: gid, groupId: null, private: true, createdAt: when, endedAt: when + 3 * 3600000, players, rounds: [], finalScores: scores, manual: true, rules: rulesSnapshot(null) });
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
  if (!cloud.user) return ''; // logged out: the login screen is shown instead, so no bar is needed
  const name = cloud.user.displayName || cloud.user.email || 'Logget ind';
  return `<div class="account-bar">
    <button class="acc-profile" data-go="#profile"><span class="acc-avatar">${esc(initials(name))}</span><span class="acc-name">${esc(name)}</span></button>
    <span class="acc-right"><button class="acc-btn acc-gear" data-go="#settings" aria-label="Indstillinger" title="Indstillinger">${icon('gear')}</button>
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
    </div>`).join('')}
    <div class="setting-row">
      <span class="st-text"><b>Sprog</b><small>Appens sprog på denne telefon</small></span>
      <span class="lang-pick">${[['da', 'Dansk'], ['en', 'English']].map(([l, label]) => `<button class="${getLang() === l ? 'on' : ''}" data-lang="${l}" aria-pressed="${getLang() === l}" lang="${l}">${label}</button>`).join('')}</span>
    </div></div>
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
  app.querySelectorAll('[data-lang]').forEach(b => b.onclick = () => { if (b.dataset.lang !== getLang()) setLang(b.dataset.lang); });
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
        <div class="pcard-arch">${arch.length ? arch.map(x => `<span class="arch-chip">${emblem(x.emoji)} ${x.name}</span>`).join('') : '<span class="arch-chip none">Ingen arketype endnu</span>'}</div>
        <div class="pcard-stats">
          <div><b>${me.shared}</b><span>delte spil</span></div>
          <div><b>${me.own}</b><span>egne spil</span></div>
          <div><b>${me.rounds}</b><span>runder</span></div>
          <div><b>${me.rounds ? pct(me.roundWins, me.rounds) + '%' : '–'}</b><span>runder vundet</span></div>
          <div><b>${me.calls}</b><span>meldinger</span></div>
          <div><b>${me.calls ? pct(me.callWins, me.calls) + '%' : '–'}</b><span>meldinger vundet</span></div>
          <div><b>${me.bidCount ? dec(avgBid(me)) : '–'}</b><span>stik i snit</span></div>
          <div><b>${me.solo}</b><span>alene</span></div>
          <div><b>${me.hot}${hot ? ' ' + emblem(hot.icon) : ''}</b><span>bedste stime</span></div>
          <div><b>${fmt(me.best)}</b><span>største gevinst</span></div>
        </div>
      </div>
      <p class="hint">Omfatter alle dine spil, både i grupper og egne spil. Betalinger stammer fra afsluttede gruppespil. Arketyperne sammenligner din spillestil med dine medspilleres.</p>`
    : '<p class="hint">Dine tal vises her, når du har spillet. Vælg nedenfor, hvem du er i dine grupper.</p>'}

    ${trophiesHtml(me)}

    <h2>Dine grupper</h2>
    ${shared.map(g => {
      const mine = (g.claims || {})[u.uid] || '';
      const pg = perGroup.get(g.id);
      return `<div class="card my-group">
        <div class="list-item" data-go="#group/${g.id}">
          <div class="item-main"><b>${esc(g.name)}</b><small>${pg ? `${pg.games} spil · ${fmt(pg.pts)} point${hasMoney(g.rules) ? ` · ${kr(pg.paid, g.rules)} betalt` : ''}` : `${groupGames(g.id).length} spil · kode ${esc(g.code || '')}`}</small></div>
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
    <p class="sub">Gem jeres spil, og følg stillingen undervejs.</p>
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
    withLoading(cloud.resetPassword(email)).then(() => showMessage('Vi har sendt dig en e-mail med et link til at vælge en ny adgangskode.')).catch(err);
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
