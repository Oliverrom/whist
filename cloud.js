// Cloud sync: Firebase login + Firestore, so a group shares its games live across phones.
// The rest of the app keeps reading/writing localStorage; this module mirrors it to the cloud
// (via window.cloudSync, called from saveGames/saveGroups) and writes other people's changes back in.
//
// Firestore layout:
//   groups/{groupId}               { name, members:[names], memberUids:[uid], code, createdBy, createdAt }
//   groups/{groupId}/games/{id}    the game object exactly as the app stores it
//   codes/{CODE}                   { groupId }   – lets someone with the code find and join the group

import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js';
import {
  getAuth, onAuthStateChanged, GoogleAuthProvider, signInWithPopup, signInWithRedirect, getRedirectResult,
  signInWithEmailAndPassword, createUserWithEmailAndPassword, sendPasswordResetEmail, updateProfile, signOut,
} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';
import {
  initializeFirestore, persistentLocalCache, persistentMultipleTabManager,
  doc, getDoc, setDoc, updateDoc, deleteDoc, collection, query, where, onSnapshot, getDocs, writeBatch,
  getDocFromServer, getDocsFromServer, waitForPendingWrites,
  arrayUnion, arrayRemove, runTransaction, deleteField,
} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';

const cfg = window.FIREBASE_CONFIG;
const cloud = (window.cloud = { enabled: !!cfg, ready: false, user: null });

if (cfg) start();

async function start() {
  const fb = initializeApp(cfg);
  // App Check: Firebase only accepts requests from this app (not from scripts that copied the key).
  // Turned on by setting window.APPCHECK_SITE_KEY (a reCAPTCHA Enterprise / Fraud Defense site key) in firebase-config.js.
  // Not on localhost (local testing): there reCAPTCHA can't verify the domain.
  if (window.APPCHECK_SITE_KEY && !['localhost', '127.0.0.1'].includes(location.hostname)) {
    try {
      const { initializeAppCheck, ReCaptchaEnterpriseProvider } = await import('https://www.gstatic.com/firebasejs/10.12.2/firebase-app-check.js');
      initializeAppCheck(fb, { provider: new ReCaptchaEnterpriseProvider(window.APPCHECK_SITE_KEY), isTokenAutoRefreshEnabled: true });
    } catch (e) { console.error('App Check kunne ikke starte', e); }
  }
  const auth = getAuth(fb);
  const db = initializeFirestore(fb, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) });

  const GAMES = 'whist4.games', GROUPS = 'whist4.groups';
  const readLocal = k => { try { return JSON.parse(localStorage.getItem(k)) || []; } catch { return []; } };
  // Write straight to localStorage (bypassing saveGames/saveGroups so we don't echo it back to the cloud).
  const writeLocal = (k, v) => localStorage.setItem(k, JSON.stringify(v));
  const clean = o => JSON.parse(JSON.stringify(o)); // Firestore rejects undefined values
  const refresh = () => window.refreshView && window.refreshView();
  const fail = (what, e) => { console.error(what, e); if (window.showMessage) showMessage(`${what}: ${e && e.code ? e.code : e}`); };

  let groupsUnsub = null;
  const gameUnsubs = new Map();
  let cloudGroups = new Map(); // id -> group as stored in the cloud

  // ---------- login ----------
  cloud.loginGoogle = async () => {
    const provider = new GoogleAuthProvider();
    try { await signInWithPopup(auth, provider); }
    catch (e) {
      if (['auth/popup-blocked', 'auth/operation-not-supported-in-this-environment', 'auth/cancelled-popup-request'].includes(e.code)) {
        await signInWithRedirect(auth, provider);
      } else if (e.code !== 'auth/popup-closed-by-user') throw e;
    }
  };
  cloud.loginEmail = (email, pw) => signInWithEmailAndPassword(auth, email, pw);
  cloud.signupEmail = async (name, email, pw) => {
    const r = await createUserWithEmailAndPassword(auth, email, pw);
    if (name) await updateProfile(r.user, { displayName: name });
  };
  cloud.resetPassword = email => sendPasswordResetEmail(auth, email);
  cloud.logout = async () => {
    const shared = new Set(readLocal(GROUPS).filter(g => g.cloud).map(g => g.id));
    await signOut(auth);
    writeLocal(GROUPS, readLocal(GROUPS).filter(g => !shared.has(g.id)));
    writeLocal(GAMES, readLocal(GAMES).filter(g => !shared.has(g.groupId)));
    localStorage.removeItem('whist4.activeGroup');
  };
  cloud.setName = async name => { await updateProfile(auth.currentUser, { displayName: name }); cloud.user = auth.currentUser; };
  getRedirectResult(auth).catch(() => {});

  // ---------- groups ----------
  const randomCode = () => {
    const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    return Array.from(crypto.getRandomValues(new Uint8Array(6)), b => abc[b % abc.length]).join('');
  };
  const creating = new Map(); // group id -> promise while it is being created
  function createGroupInCloud(g) {
    if (!creating.has(g.id)) {
      cloudGroups.set(g.id, { ...g, createdBy: cloud.user.uid });
      creating.set(g.id, createGroupDocs(g).finally(() => creating.delete(g.id)));
    }
    return creating.get(g.id);
  }
  async function createGroupDocs(g) {
    const uid = cloud.user.uid;
    const code = g.code || randomCode();
    await setDoc(doc(db, 'groups', g.id), clean({
      name: g.name, members: g.members || [], memberUids: [uid], code, createdBy: uid, createdAt: Date.now(),
      seasonStart: g.seasonStart || 0, seasons: g.seasons || [], memberSince: g.memberSince || {}, claims: g.claims || {},
      ...(g.rules ? { rules: g.rules } : {}),
    }));
    await setDoc(doc(db, 'codes', code), { groupId: g.id });
    return code;
  }
  cloud.join = async rawCode => {
    const code = rawCode.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (code.length !== 6) throw new Error('Ukendt gruppekode');
    const snap = await getDoc(doc(db, 'codes', code));
    if (!snap.exists()) throw new Error('Ukendt gruppekode');
    const gid = snap.data().groupId;
    await updateDoc(doc(db, 'groups', gid), { memberUids: arrayUnion(cloud.user.uid), joinCode: code });
    localStorage.setItem('whist4.activeGroup', gid);
    return gid;
  };
  // Pass the group on to another member (they become the one who can delete it / pass it on).
  cloud.transferOwnership = (gid, newUid) => updateDoc(doc(db, 'groups', gid), { createdBy: newUid });
  // Resolves when everything written while offline has reached the server.
  cloud.pendingDone = () => waitForPendingWrites(db);
  cloud.isCreator = gid => (cloudGroups.get(gid) || {}).createdBy === (cloud.user && cloud.user.uid);
  // For checking: what the server (not this phone's cache) has for a group.
  cloud.serverGroups = async () => (await getDocsFromServer(query(collection(db, 'groups'), where('memberUids', 'array-contains', cloud.user.uid)))).docs.map(d => ({ id: d.id, name: d.data().name }));
  cloud.serverCheck = async gid => {
    const g = await getDocFromServer(doc(db, 'groups', gid));
    const games = await getDocsFromServer(collection(db, 'groups', gid, 'games'));
    return { exists: g.exists(), group: g.exists() ? g.data() : null, games: games.docs.map(d => d.data()) };
  };
  cloud.leave = async gid => {
    await updateDoc(doc(db, 'groups', gid), { memberUids: arrayRemove(cloud.user.uid) });
  };
  async function deleteGroupInCloud(g) {
    const games = await getDocs(collection(db, 'groups', g.id, 'games'));
    const batch = writeBatch(db);
    games.forEach(d => batch.delete(d.ref));
    await batch.commit();
    if (g.code) await deleteDoc(doc(db, 'codes', g.code)).catch(() => {});
    await deleteDoc(doc(db, 'groups', g.id));
  }

  // ---------- local -> cloud ----------
  const isCloudGroup = gid => cloudGroups.has(gid);
  // ---------- Saving a game without overwriting other people's rounds ----------
  // Several phones can enter rounds in the same game at once. Instead of sending the whole game
  // (last one wins), we send only what this phone changed:
  //  - new rounds at the end  -> arrayUnion (merged by the server, also works offline)
  //  - other fields only      -> update just those fields
  //  - a round corrected/deleted -> a transaction that applies the change to the newest server copy
  const canon = v => Array.isArray(v) ? '[' + v.map(canon).join(',') + ']'
    : v && typeof v === 'object' ? '{' + Object.keys(v).filter(k => v[k] !== undefined).sort().map(k => JSON.stringify(k) + ':' + canon(v[k])).join(',') + '}'
    : JSON.stringify(v);
  const rkey = r => r.id || canon(r);
  function gameDiff(base, mine) {
    const fields = {};
    new Set([...Object.keys(base), ...Object.keys(mine)]).forEach(k => {
      if (k === 'rounds' || canon(base[k]) === canon(mine[k])) return;
      fields[k] = mine[k] === undefined ? deleteField() : clean(mine[k]);
    });
    const br = base.rounds || [], mr = mine.rounds || [];
    const baseKeys = new Map(br.map(r => [rkey(r), r])), mineKeys = new Set(mr.map(rkey));
    const removed = br.filter(r => !mineKeys.has(rkey(r)));
    const changed = mr.filter(r => baseKeys.has(rkey(r)) && canon(baseKeys.get(rkey(r))) !== canon(r));
    const added = mr.filter(r => !baseKeys.has(rkey(r)));
    // order of the kept rounds changed? (not done by the app, but then fall back to the transaction)
    const kept = mr.filter(r => baseKeys.has(rkey(r))).map(rkey);
    const reordered = kept.join('|') !== br.filter(r => mineKeys.has(rkey(r))).map(rkey).join('|');
    const tailOnly = added.every(r => mr.indexOf(r) >= mr.length - added.length);
    return { fields, removed, changed, added, simple: !removed.length && !changed.length && !reordered && tailOnly };
  }
  async function saveGameMerged(base, mine) {
    const ref = doc(db, 'groups', mine.groupId, 'games', mine.id);
    const d = gameDiff(base, mine);
    const withIds = d.added.map(r => clean(r.id ? r : { ...r, id: Math.random().toString(36).slice(2, 10) }));
    if (d.simple) {
      const upd = { ...d.fields };
      if (withIds.length) upd.rounds = arrayUnion(...withIds);
      if (!Object.keys(upd).length) return;
      return updateDoc(ref, upd);
    }
    try {
      await runTransaction(db, async tx => {
        const snap = await tx.get(ref);
        if (!snap.exists()) { tx.set(ref, clean(mine)); return; }
        const server = snap.data();
        const rounds = (server.rounds || []).slice();
        const find = r => rounds.findIndex(x => (r.id && x.id === r.id) || canon(x) === canon(r));
        const mr = mine.rounds || [];
        // a corrected round of an old game may have got a new id: pair removed[i] with the added round at its place
        const replaced = new Set();
        d.removed.forEach(r => {
          const at = find(r);
          if (at < 0) return; // someone else already removed/changed it
          const pos = (base.rounds || []).findIndex(x => x === r);
          const repl = d.added.find(a => mr.indexOf(a) === pos && !replaced.has(a));
          if (repl) { rounds[at] = clean(withIds[d.added.indexOf(repl)]); replaced.add(repl); }
          else rounds.splice(at, 1);
        });
        d.changed.forEach(r => { const at = find(r); if (at >= 0) rounds[at] = clean(r); });
        d.added.forEach((r, i) => { if (!replaced.has(r) && find(withIds[i]) < 0) rounds.push(withIds[i]); });
        tx.update(ref, { ...d.fields, rounds });
      });
    } catch (e) {
      // transactions need a connection - offline we fall back to saving the whole game
      if (e && (e.code === 'unavailable' || e.code === 'failed-precondition' || !navigator.onLine)) return setDoc(ref, clean(mine));
      throw e;
    }
  }

  const sync = {
    gamesChanged(before, after) {
      const old = new Map(before.map(g => [g.id, g]));
      const now = new Set(after.map(g => g.id));
      after.forEach(g => {
        const o = old.get(g.id);
        if (!isCloudGroup(g.groupId) || (o && JSON.stringify(o) === JSON.stringify(g))) return;
        const ref = doc(db, 'groups', g.groupId, 'games', g.id);
        (o ? saveGameMerged(o, g).catch(e => (e && e.code === 'not-found') ? setDoc(ref, clean(g)) : Promise.reject(e))
           : setDoc(ref, clean(g)))
          .catch(e => fail('Kunne ikke gemme spillet i skyen', e));
      });
      before.forEach(g => {
        if (!now.has(g.id) && isCloudGroup(g.groupId)) deleteDoc(doc(db, 'groups', g.groupId, 'games', g.id)).catch(e => fail('Kunne ikke slette spillet i skyen', e));
      });
    },
    groupsChanged(before, after) {
      const old = new Map(before.map(g => [g.id, g]));
      const now = new Set(after.map(g => g.id));
      after.forEach(g => {
        if (!isCloudGroup(g.id)) {
          createGroupInCloud(g).catch(e => fail('Kunne ikke oprette gruppen i skyen', e));
        } else if (creating.has(g.id)) {
          creating.get(g.id).then(() => updateDoc(doc(db, 'groups', g.id), clean({ name: g.name, members: g.members, memberSince: g.memberSince || {}, claims: g.claims || {}, ...(g.rules ? { rules: g.rules } : {}) })))
            .catch(e => fail('Kunne ikke opdatere gruppen', e));
        } else {
          const o = old.get(g.id);
          const fields = x => JSON.stringify([x.name, x.members, x.memberSince || {}, x.claims || {}, x.seasonStart || 0, x.seasons || [], x.rules || null]);
          if (!o || fields(o) !== fields(g)) {
            // rules are only sent once a group has its own (needs the updated Firestore rules)
            updateDoc(doc(db, 'groups', g.id), clean({ name: g.name, members: g.members, memberSince: g.memberSince || {}, claims: g.claims || {}, seasonStart: g.seasonStart || 0, seasons: g.seasons || [], ...(g.rules ? { rules: g.rules } : {}) }))
              .catch(e => fail('Kunne ikke opdatere gruppen', e));
          }
        }
      });
      before.forEach(g => {
        if (!now.has(g.id) && isCloudGroup(g.id)) deleteGroupInCloud(cloudGroups.get(g.id) || g).catch(e => fail('Kunne ikke slette gruppen i skyen', e));
      });
    },
  };

  // ---------- cloud -> local ----------
  function subscribeGames(gid) {
    if (gameUnsubs.has(gid)) return;
    let first = true; // the first snapshot is just loading – no notifications for that
    gameUnsubs.set(gid, onSnapshot(collection(db, 'groups', gid, 'games'), snap => {
      const remote = snap.docs.map(d => d.data());
      const local = readLocal(GAMES);
      const others = local.filter(g => g.groupId !== gid);
      // our own changes are already in localStorage, so a difference here was made by someone else
      if (!first && window.notifyGameChanges) window.notifyGameChanges(local.filter(g => g.groupId === gid), remote);
      first = false;
      writeLocal(GAMES, others.concat(remote));
      if (window.fixSolPoints) window.fixSolPoints(); // older sol rounds get the current points rule
      refresh();
    }, e => console.warn('games listener', gid, e)));
  }
  function subscribeGroups(uid) {
    let firstGroups = true; // first snapshot = loading, no notifications
    groupsUnsub = onSnapshot(query(collection(db, 'groups'), where('memberUids', 'array-contains', uid)), snap => {
      const fromServer = new Map(snap.docs.map(d => [d.id, { id: d.id, ...d.data() }]));
      // our own changes are already local, so new seasons here were ended by someone else
      if (!firstGroups && window.notifyGroupChanges) window.notifyGroupChanges(readLocal(GROUPS), [...fromServer.values()]);
      firstGroups = false;
      cloudGroups = new Map(fromServer);
      // groups that only exist locally (still being created) are kept until the cloud copy arrives
      creating.forEach((_, id) => { if (!cloudGroups.has(id)) cloudGroups.set(id, { id, createdBy: uid }); });
      const pending = readLocal(GROUPS).filter(g => !snap.docs.some(d => d.id === g.id) && !g.cloud);
      writeLocal(GROUPS, [...fromServer.values()].map(g => ({
        id: g.id, name: g.name, members: g.members || [], code: g.code, cloud: true, createdBy: g.createdBy, memberUids: g.memberUids || [],
        seasonStart: g.seasonStart || 0, seasons: g.seasons || [], memberSince: g.memberSince || {}, claims: g.claims || {},
        ...(g.rules ? { rules: g.rules } : {}),
      })).concat(pending));
      // listen to games of every group; drop groups we're no longer in
      cloudGroups.forEach((_, gid) => subscribeGames(gid));
      [...gameUnsubs.keys()].forEach(gid => {
        if (!cloudGroups.has(gid)) {
          gameUnsubs.get(gid)(); gameUnsubs.delete(gid);
          writeLocal(GAMES, readLocal(GAMES).filter(g => g.groupId !== gid));
        }
      });
      const active = localStorage.getItem('whist4.activeGroup');
      if (cloudGroups.size && !cloudGroups.has(active) && !pending.some(g => g.id === active)) {
        localStorage.setItem('whist4.activeGroup', cloudGroups.keys().next().value);
      }
      refresh();
    }, e => console.warn('groups listener', e));
  }
  function stopListening() {
    if (groupsUnsub) groupsUnsub(); groupsUnsub = null;
    gameUnsubs.forEach(u => u()); gameUnsubs.clear();
    cloudGroups = new Map();
  }

  // First login on a device: groups made before logging in are uploaded with their games.
  async function uploadLocalGroups() {
    const local = readLocal(GROUPS).filter(g => !g.cloud);
    for (const g of local) {
      try {
        await createGroupInCloud(g);
        cloudGroups.set(g.id, g);
        for (const game of readLocal(GAMES).filter(x => x.groupId === g.id)) {
          await setDoc(doc(db, 'groups', g.id, 'games', game.id), clean(game));
        }
      } catch (e) { console.warn('upload group', g.name, e); }
    }
  }

  onAuthStateChanged(auth, async user => {
    cloud.user = user;
    cloud.ready = true;
    stopListening();
    window.cloudSync = null;
    if (user) {
      await uploadLocalGroups();
      window.cloudSync = sync;
      subscribeGroups(user.uid);
    }
    refresh();
    if (window.onCloudAuth) window.onCloudAuth(user);
  });
}
