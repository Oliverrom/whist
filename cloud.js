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
  arrayUnion, arrayRemove,
} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';

const cfg = window.FIREBASE_CONFIG;
const cloud = (window.cloud = { enabled: !!cfg, ready: false, user: null });

if (cfg) start();

function start() {
  const fb = initializeApp(cfg);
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
  cloud.logout = () => signOut(auth);
  cloud.setName = async name => { await updateProfile(auth.currentUser, { displayName: name }); cloud.user = auth.currentUser; };
  getRedirectResult(auth).catch(() => {});

  // ---------- groups ----------
  const randomCode = () => {
    const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    return Array.from(crypto.getRandomValues(new Uint8Array(6)), b => abc[b % abc.length]).join('');
  };
  async function createGroupInCloud(g) {
    const uid = cloud.user.uid;
    const code = g.code || randomCode();
    await setDoc(doc(db, 'groups', g.id), clean({
      name: g.name, members: g.members || [], memberUids: [uid], code, createdBy: uid, createdAt: Date.now(),
      seasonStart: g.seasonStart || 0, seasons: g.seasons || [],
    }));
    await setDoc(doc(db, 'codes', code), { groupId: g.id });
    return code;
  }
  cloud.join = async rawCode => {
    const code = rawCode.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
    const snap = await getDoc(doc(db, 'codes', code));
    if (!snap.exists()) throw new Error('Ukendt gruppekode');
    const gid = snap.data().groupId;
    await updateDoc(doc(db, 'groups', gid), { memberUids: arrayUnion(cloud.user.uid), joinCode: code });
    localStorage.setItem('whist4.activeGroup', gid);
    return gid;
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
  const sync = {
    gamesChanged(before, after) {
      const old = new Map(before.map(g => [g.id, JSON.stringify(g)]));
      const now = new Set(after.map(g => g.id));
      after.forEach(g => {
        if (!isCloudGroup(g.groupId) || old.get(g.id) === JSON.stringify(g)) return;
        setDoc(doc(db, 'groups', g.groupId, 'games', g.id), clean(g)).catch(e => fail('Kunne ikke gemme spillet i skyen', e));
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
        } else {
          const o = old.get(g.id);
          const fields = x => JSON.stringify([x.name, x.members, x.seasonStart || 0, x.seasons || []]);
          if (!o || fields(o) !== fields(g)) {
            updateDoc(doc(db, 'groups', g.id), clean({ name: g.name, members: g.members, seasonStart: g.seasonStart || 0, seasons: g.seasons || [] }))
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
    gameUnsubs.set(gid, onSnapshot(collection(db, 'groups', gid, 'games'), snap => {
      const remote = snap.docs.map(d => d.data());
      const others = readLocal(GAMES).filter(g => g.groupId !== gid);
      writeLocal(GAMES, others.concat(remote));
      refresh();
    }, e => console.warn('games listener', gid, e)));
  }
  function subscribeGroups(uid) {
    groupsUnsub = onSnapshot(query(collection(db, 'groups'), where('memberUids', 'array-contains', uid)), snap => {
      cloudGroups = new Map(snap.docs.map(d => [d.id, { id: d.id, ...d.data() }]));
      // groups that only exist locally (still being created) are kept until the cloud copy arrives
      const pending = readLocal(GROUPS).filter(g => !cloudGroups.has(g.id) && !g.cloud);
      writeLocal(GROUPS, [...cloudGroups.values()].map(g => ({
        id: g.id, name: g.name, members: g.members || [], code: g.code, cloud: true,
        seasonStart: g.seasonStart || 0, seasons: g.seasons || [],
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
