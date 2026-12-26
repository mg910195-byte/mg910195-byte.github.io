/* KEMET HORUS: the same Store the screens use, kept live by Firestore. The real permissions are in firebase/firestore.rules. */
const makeCloud = (firebase, fbApp, box) => {
  const fs = fbApp.firestore(), auth = fbApp.auth(), F = firebase.firestore, stamp = () => F.FieldValue.serverTimestamp();
  const fail = t => { throw new Error(t); };
  const clean = (t, max, what) => { t = String(t || '').trim().replace(/[^\S\n]+/g, ' '); if (!t) fail('اكتب ' + what); if (t.length > max) fail(what + ' أطول من ' + max + ' حرف'); return t; };
  const norm = t => t.replace(/[\u064B-\u0652\u0640\s]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').toLowerCase();
  const TEXT = {
    'auth/invalid-email': 'الإيميل مكتوب غلط', 'auth/email-already-in-use': 'الإيميل ده ليه حساب. ادخل بيه.', 'auth/weak-password': 'كلمة السر ضعيفة. خليها 8 حروف أو أكتر.',
    'auth/password-does-not-meet-requirements': 'كلمة السر ضعيفة. زوّد حروف وأرقام.', 'auth/missing-password': 'اكتب كلمة السر',
    'auth/invalid-credential': 'الإيميل أو كلمة السر غلط', 'auth/wrong-password': 'الإيميل أو كلمة السر غلط', 'auth/user-not-found': 'الإيميل أو كلمة السر غلط', 'auth/invalid-login-credentials': 'الإيميل أو كلمة السر غلط',
    'auth/too-many-requests': 'محاولات كتير. استنى شوية وجرّب تاني.', 'auth/network-request-failed': 'مفيش إنترنت. جرّب تاني.', 'auth/user-disabled': 'الحساب ده موقوف',
    'auth/operation-not-allowed': 'الدخول بالإيميل لسه مش متفعّل على السيرفر', 'auth/configuration-not-found': 'الدخول لسه مش متفعّل على السيرفر',
    'permission-denied': 'مش مسموح', unavailable: 'مفيش إنترنت. جرّب تاني.', 'resource-exhausted': 'السيرفر وصل لحد الاستخدام النهارده. جرّب بكرة.',
  };
  const say = (x, denied) => new Error(x.code ? (x.code === 'permission-denied' && denied) || TEXT[x.code] || 'حصلت مشكلة في السيرفر. جرّب تاني.' : x.message);
  /* من غير نت، الكتابة بتستنى جوه الموبايل. مانعلّقش الشاشة معاها. */
  const done = (p, denied) => { let t; return Promise.race([p, new Promise((_, no) => { t = setTimeout(() => no(new Error('النت ضعيف. هيتبعت أول ما يرجع.')), 12000); })]).catch(x => { throw say(x, denied); }).finally(() => clearTimeout(t)); };

  let me = null, owner = false, phase = 'loading', emit = () => {}, incoming = () => {}, trouble = () => {}, opened = '', joining = false, timer, retry = {};
  let people = {}, asking = {}, priv = { blocked: [], asked: [] }, src = {}, rooms = {}, reqs = {}, mineReq = {}, msgs = {}, reps = [], subs = {}, seen = {}, gone = {};
  const wipe = () => { Object.values(subs).forEach(f => f()); subs = {}; retry = {}; people = {}; asking = {}; priv = { blocked: [], asked: [] }; src = {}; rooms = {}; reqs = {}; mineReq = {}; msgs = {}; reps = []; seen = {}; gone = {}; owner = false; opened = ''; };
  const change = () => { clearTimeout(timer); timer = setTimeout(() => emit(), 40); };
  const ms = t => t?.toMillis ? t.toMillis() : Date.now();
  const gref = g => fs.collection('groups').doc(g), rref = r => gref(r.split('_')[0]).collection('rooms').doc(r);
  const raw = g => src.mine?.[g] || src.wait?.[g] || src.active?.[g];
  const G = g => raw(g) || fail('الجروب مش موجود');
  const all = () => ({ ...src.active, ...src.wait, ...src.mine });
  const full = g => { const x = raw(g); return x && { ...x, requests: { ...reqs[g], ...(mineReq[g] ? { [me]: mineReq[g] } : {}) } }; };
  const role = (u, g) => raw(g)?.members[u] || null;
  const isAdmin = (u, g) => ['founder', 'admin'].includes(role(u, g));
  const canRead = (u, r) => { const R = rooms[r]; return !!R && !!role(u, R.group) && (R.kind !== 'admins' || isAdmin(u, R.group)); };
  const canWrite = (u, r) => canRead(u, r) && raw(rooms[r].group).status === 'active' && (rooms[r].kind !== 'news' || isAdmin(u, rooms[r].group));
  const needAdmin = (u, g) => isAdmin(u, g) || fail('ده للأدمن بس');
  const lists = (u, r) => canRead(u, r) ? (msgs[r] || []).filter(m => !priv.blocked.includes(m.by)) : [];
  const message = m => { for (const l of Object.values(msgs)) { const x = l.find(y => y.id === m); if (x) return x; } };
  const fetchUser = u => { if (asking[u]) return; asking[u] = 1; fs.collection('users').doc(u).get().then(d => { people[u] = d.exists ? { id: u, ...d.data() } : { id: u, name: 'عضو محذوف', bike: '', area: '' }; change(); }, () => setTimeout(() => { delete asking[u]; }, 5000)); };

  /* جروب اترفض أو اتمسح: السيرفر بيرفض غرفه، فنتأكد من الجروب نفسه ونشيله من الشاشة. */
  const check = g => { const u = me, off = () => { if (me !== u) return; gone[g] = 1; for (const k in src) delete src[k][g]; sync(); change(); }; gref(g).get({ source: 'server' }).then(d => { if (!d.exists) off(); }, x => { if (x.code === 'permission-denied') off(); }); };
  /* المستمعين المطلوبين دلوقتي: اللي ناقص يتفتح، واللي مابقاش مسموح يتقفل. */
  const sync = () => {
    if (!me || phase !== 'in') return;
    const want = {}, gs = fs.collection('groups'), live = { includeMetadataChanges: true };
    const put = (k, open, close) => { want[k] = { open, close }; };
    const keep = k => s => { const o = {}; s.forEach(d => { if (gone[d.id]) return; const x = d.data({ serverTimestamps: 'estimate' }); o[d.id] = { ...x, id: d.id, fresh: d.metadata.hasPendingWrites }; }); src[k] = o; sync(); change(); };
    put('private', no => fs.doc(`users/${me}/private/state`).onSnapshot(d => { priv = { blocked: [], asked: [], ...d.data() }; sync(); change(); }, no));
    put('active', no => gs.where('status', '==', 'active').limit(200).onSnapshot(live, keep('active'), no));
    put('mine', no => gs.where(new F.FieldPath('members', me), 'in', ['founder', 'admin', 'member']).onSnapshot(live, keep('mine'), no));
    if (owner) {
      put('wait', no => gs.where('status', '==', 'pending').onSnapshot(live, keep('wait'), no));
      put('reports', no => fs.collection('reports').where('done', '==', false).onSnapshot(s => { reps = s.docs.map(d => ({ id: d.id, ...d.data(), at: ms(d.data().at) })); change(); }, no));
    }
    for (const g of priv.asked) if (!role(me, g)) put('ask/' + g, no => gref(g).collection('requests').doc(me).onSnapshot(d => { if (d.exists) mineReq[g] = { ...d.data(), at: ms(d.data({ serverTimestamps: 'estimate' }).at) }; else delete mineReq[g]; change(); }, no), () => { delete mineReq[g]; });
    for (const x of Object.values(src.mine || {})) {
      if (x.fresh) { for (const k in subs) if (k.includes('/' + x.id)) want[k] = { hold: 1 }; continue; }
      const g = x.id, ad = isAdmin(me, g), q = gref(g).collection('rooms');
      put(`rooms/${g}/${ad}`, no => (ad ? q : q.where('kind', 'in', ['all', 'news'])).onSnapshot(live, s => { for (const r in rooms) if (rooms[r].group === g) delete rooms[r]; s.forEach(d => { rooms[d.id] = { id: d.id, group: g, fresh: d.metadata.hasPendingWrites, ...d.data(), at: ms(d.data({ serverTimestamps: 'estimate' }).at) }; }); sync(); change(); }, no), () => { for (const r in rooms) if (rooms[r].group === g) delete rooms[r]; });
      if (ad && x.status === 'active') put('reqs/' + g, no => gref(g).collection('requests').onSnapshot(s => { reqs[g] = {}; s.forEach(d => { reqs[g][d.id] = { ...d.data(), at: ms(d.data().at) }; }); change(); }, no), () => { delete reqs[g]; });
      if (x.status === 'active') for (const r of Object.values(rooms)) if (r.group === g && !r.fresh && canRead(me, r.id)) {
        const n = opened === r.id ? 60 : 10;
        put(`msgs/${r.id}/${n}`, no => { let top = 0, first = true; return rref(r.id).collection('messages').orderBy('at', 'desc').limit(n).onSnapshot(s => {
          const l = s.docs.map(d => { const v = d.data({ serverTimestamps: 'estimate' }); return { id: d.id, room: r.id, ...v, at: ms(v.at) }; }).reverse();
          msgs[r.id] = l; change();
          if (first) { if (s.metadata.fromCache) return; first = false; } else for (const m of l) if (m.at > top && m.by !== me && !m.sys) incoming(m);
          top = Math.max(top, l.at(-1)?.at || 0);
        }, no); }, () => { if (!Object.keys(subs).some(k => k.startsWith(`msgs/${r.id}/`))) delete msgs[r.id]; });
      }
    }
    for (const k in want) if (!subs[k] && want[k].open && !((retry[k] || 0) > 6)) {
      let off = () => {}; const { open, close } = want[k];
      subs[k] = () => { off(); close?.(); };
      off = open(x => { const u = me; if (k.startsWith('rooms/') && x.code === 'permission-denied') check(k.split('/')[1]); close?.(); delete subs[k]; retry[k] = (retry[k] || 0) + 1; change(); setTimeout(() => { if (u === me) sync(); }, 800 * retry[k]); });
    }
    for (const k in subs) if (!want[k]) { const f = subs[k]; delete subs[k]; f(); }
  };
  const enter = async u => {
    const d = await fs.collection('users').doc(u.uid).get(); if (me !== u.uid) return;
    if (!d.exists) { phase = 'finish'; change(); return; }
    people[me] = { id: me, ...d.data() }; phase = 'in'; try { seen = JSON.parse(box.getItem('kemet-seen-' + me)) || {}; } catch (e) { seen = {}; }
    sync(); change();
    if (u.emailVerified) fs.doc('config/owner').get().then(() => { if (me === u.uid) { owner = true; sync(); change(); } }, () => {});
  };
  const tryEnter = u => enter(u).catch(() => { if (me !== u.uid) return; phase = 'offline'; change(); setTimeout(() => { if (me === u.uid && phase === 'offline') tryEnter(u); }, 4000); });
  auth.onAuthStateChanged(u => { wipe(); me = u ? u.uid : null; phase = u ? 'loading' : 'out'; change(); if (u && !joining) tryEnter(u); });

  const profile = p => ({ name: clean(p.name, 40, 'الاسم'), bike: clean(p.bike, 40, 'نوع البايك'), area: clean(p.area, 40, 'المنطقة') });
  const state = v => fs.doc(`users/${me}/private/state`).set(v, { merge: true });
  const members = (g, who, map) => ({ members: map, changed: who });
  const without = (g, who) => { const m = { ...G(g).members }; delete m[who]; return m; };
  const wipeAll = async q => { for (;;) { const s = await q.limit(300).get(); if (s.empty) return; const b = fs.batch(); s.forEach(d => b.delete(d.ref)); await b.commit(); } };
  const drop = async g => {
    const x = G(g), rs = await gref(g).collection('rooms').get(), mineToo = role(me, g) === 'founder', b = fs.batch();
    if (mineToo) { for (const r of rs.docs) await wipeAll(r.ref.collection('messages')); await wipeAll(gref(g).collection('requests')); await wipeAll(gref(g).collection('bans')); }
    rs.forEach(r => b.delete(r.ref)); b.delete(fs.collection('groupNames').doc(x.key)); b.delete(gref(g)); await b.commit();
  };
  const S = {
    cloud: true, phase: () => phase, me: () => me, email: () => auth.currentUser?.email || '', verified: () => !!auth.currentUser?.emailVerified,
    listen: (f, m, t) => { emit = f; incoming = m; trouble = t; }, watch: r => { r = r || ''; if (opened !== r) { opened = r; sync(); } },
    signIn: (m, p) => auth.signInWithEmailAndPassword(String(m).trim(), p).catch(x => { throw say(x); }),
    signUp: async d => {
      const p = profile(d); if (String(d.password).length < 8) fail('كلمة السر لازم 8 حروف أو أكتر'); joining = true;
      try { const { user } = await auth.createUserWithEmailAndPassword(String(d.email).trim(), d.password); await fs.collection('users').doc(user.uid).set(p); user.sendEmailVerification().catch(() => {}); }
      catch (x) { throw say(x); } finally { joining = false; if (auth.currentUser) { me = auth.currentUser.uid; await tryEnter(auth.currentUser); } }
    },
    finish: async d => { await done(fs.collection('users').doc(me).set(profile(d))); await tryEnter(auth.currentUser); },
    signOut: () => auth.signOut(), resetMail: m => auth.sendPasswordResetEmail(clean(m, 200, 'الإيميل')).catch(x => { throw say(x); }),
    verifyMail: () => auth.currentUser.sendEmailVerification().catch(x => { throw say(x); }),
    recheck: async () => { try { await auth.currentUser.reload(); await auth.currentUser.getIdToken(true); } catch (x) { throw say(x); } if (auth.currentUser.emailVerified) await tryEnter(auth.currentUser); return auth.currentUser.emailVerified; },
    role, isAdmin, isOwner: u => owner && u === me, canRead, canWrite,
    users: () => Object.values(people), user: u => { if (!people[u]) fetchUser(u); return { id: u, name: '…', bike: '', area: '', ...people[u], blocked: u === me ? priv.blocked : [] }; },
    group: full, room: r => rooms[r],
    myGroups: () => Object.keys(src.mine || {}).map(full), discover: (u, q = '') => Object.values(all()).filter(g => g.status === 'active' && !g.members[u] && norm(g.name + g.area).includes(norm(q))).map(g => full(g.id)),
    pendingGroups: () => owner ? Object.values(all()).filter(g => g.status === 'pending').map(g => full(g.id)) : [], reports: () => owner ? reps : [],
    adminWork: u => Object.keys(src.mine || {}).filter(g => isAdmin(u, g)).reduce((n, g) => n + Object.keys(reqs[g] || {}).length, 0),
    rooms: (u, g) => Object.values(rooms).filter(r => r.group === g && canRead(u, r.id)).sort((a, b) => a.at - b.at || a.id.localeCompare(b.id)),
    messages: lists, message, unread: (u, r) => lists(u, r).filter(m => m.by !== u && !m.sys && m.at > (seen[r] || 0)).length,
    see: (u, r) => { const t = lists(u, r).at(-1)?.at || 0; if (t > (seen[r] || 0)) { seen[r] = t; try { box.setItem('kemet-seen-' + me, JSON.stringify(seen)); } catch (e) {} } },
    editUser: async (u, p) => { p = profile(p); await done(fs.collection('users').doc(me).set(p)); people[me] = { id: me, ...p }; change(); },
    deleteUser: async (u, password) => {
      if (owner) fail('حساب صاحب التطبيق مايتمسحش');
      const mine = Object.values(src.mine || {}); if (mine.some(g => g.members[me] === 'founder' && Object.keys(g.members).length > 1)) fail('انقل ملكية جروبك لعضو تاني الأول');
      const user = auth.currentUser, id = me;
      try {
        await user.reauthenticateWithCredential(firebase.auth.EmailAuthProvider.credential(user.email, password || ''));
        for (const g of mine) {
          if (g.members[id] === 'founder') { await drop(g.id); continue; }
          for (const r of Object.values(rooms).filter(r => r.group === g.id)) await wipeAll(rref(r.id).collection('messages').where('by', '==', id));
          await gref(g.id).update(members(g.id, id, without(g.id, id)));
        }
        for (const g of priv.asked) await gref(g).collection('requests').doc(id).delete().catch(() => {});
        await fs.doc(`users/${id}/private/state`).delete(); await fs.collection('users').doc(id).delete(); try { box.removeItem('kemet-seen-' + id); } catch (e) {} await user.delete();
      } catch (x) { throw say(x); }
    },
    addGroup: async (u, p) => {
      const name = clean(p.name, 40, 'اسم الجروب'), key = encodeURIComponent(norm(name)).replace(/\./g, '%2E') || 'x', v = { about: clean(p.about, 200, 'وصف الجروب'), area: clean(p.area, 40, 'المنطقة'), question: clean(p.question, 100, 'سؤال الانضمام') };
      const n = fs.collection('groupNames').doc(key); if ((await done(n.get())).exists) fail('فيه جروب بالاسم ده فعلًا');
      const ref = fs.collection('groups').doc(), b = fs.batch(); b.set(ref, { name, key, ...v, status: 'pending', verified: false, members: { [me]: 'founder' }, at: stamp() }); b.set(n, { group: ref.id });
      [['العامة', 'all'], ['الإعلانات', 'news'], ['الإدارة', 'admins']].forEach(([t, k], i) => b.set(rref(`${ref.id}_${i}`), { name: t, kind: k, at: stamp() }));
      await done(b.commit(), 'فيه جروب بالاسم ده فعلًا'); return ref.id;
    },
    decideGroup: (u, g, ok, verified) => { if (!owner) fail('ده لصاحب التطبيق بس'); return done(ok ? gref(g).update({ status: 'active', verified: !!verified }) : drop(g)); },
    askJoin: (u, g, a) => { const x = G(g); if (x.status !== 'active') fail('الجروب لسه مستني الموافقة'); if (x.members[me]) fail('إنت عضو فعلًا'); a = clean(a, 200, 'إجابتك'); const b = fs.batch(); b.set(gref(g).collection('requests').doc(me), { answer: a, at: stamp() }); b.set(fs.doc(`users/${me}/private/state`), { asked: F.FieldValue.arrayUnion(g) }, { merge: true }); return done(b.commit(), 'مش متاح تنضم للجروب ده').then(() => { retry['ask/' + g] = 0; sync(); }); },
    cancelJoin: (u, g) => done(gref(g).collection('requests').doc(me).delete().then(() => state({ asked: F.FieldValue.arrayRemove(g) }))),
    decideJoin: (u, g, who, ok) => {
      needAdmin(me, g); const b = fs.batch(); b.delete(gref(g).collection('requests').doc(who));
      if (ok) { b.update(gref(g), new F.FieldPath('members', who), 'member', 'changed', who); b.set(rref(`${g}_0`).collection('messages').doc(), { by: who, sys: 'join', text: '', at: stamp() }); }
      return done(b.commit(), 'الطلب اتلغى');
    },
    setRole: (u, g, who, r) => { const x = G(g); if (x.members[me] !== 'founder') fail('ده للمؤسس بس'); if (!x.members[who] || who === me) fail('اختار عضو تاني'); const m = { ...x.members, [who]: r }; if (r === 'founder') m[me] = 'admin'; return done(gref(g).update(members(g, who, m))); },
    kick: (u, g, who, ban) => { needAdmin(me, g); const x = G(g); if (!x.members[who] || x.members[who] === 'founder' || (x.members[who] === 'admin' && x.members[me] !== 'founder')) fail('مش هتقدر تشيل العضو ده'); const b = fs.batch(); b.update(gref(g), new F.FieldPath('members', who), F.FieldValue.delete(), 'changed', who); if (ban) b.set(gref(g).collection('bans').doc(who), { at: stamp() }); return done(b.commit()); },
    leave: (u, g) => { if (role(me, g) === 'founder') fail('انقل الملكية لعضو تاني الأول'); return done(gref(g).update(new F.FieldPath('members', me), F.FieldValue.delete(), 'changed', me)); },
    addRoom: (u, g, name, kind) => { needAdmin(me, g); name = clean(name, 30, 'اسم الغرفة'); if (!['all', 'news', 'admins'].includes(kind)) fail('نوع الغرفة غلط'); if (Object.values(rooms).some(r => r.group === g && norm(r.name) === norm(name))) fail('فيه غرفة بالاسم ده'); const r = `${g}_${fs.collection('x').doc().id}`; return done(rref(r).set({ name, kind, at: stamp() })).then(() => r); },
    /* الرسالة بتظهر فورًا، ولو السيرفر رفضها بنقول */
    send: (u, r, t) => { if (!canWrite(me, r)) fail('مش مسموح تكتب هنا'); rref(r).collection('messages').add({ by: me, text: clean(t, 1000, 'الرسالة'), at: stamp() }).catch(x => trouble('الرسالة ماوصلتش: ' + say(x).message)); },
    canDelete: (u, m) => { const x = message(m); return !!x && canRead(me, x.room) && (x.by === me || isAdmin(me, rooms[x.room].group)); },
    deleteMessage: (u, m) => { const x = message(m) || reps.find(r => r.msg === m); if (!x || !(owner || S.canDelete(me, m))) fail('مش مسموح'); const b = fs.batch(); b.delete(rref(x.room).collection('messages').doc(m)); reps.filter(r => r.msg === m).forEach(r => b.update(fs.collection('reports').doc(r.id), { done: true })); return done(b.commit()); },
    report: (u, m, why) => { const x = message(m); if (!x) fail('الرسالة مش موجودة'); const g = rooms[x.room].group; return done(fs.collection('reports').doc(`${m}_${me}`).set({ msg: m, room: x.room, group: g, groupName: raw(g).name, by: me, who: x.by, why, text: x.text, at: stamp(), done: false }), 'إنت بلّغت عنها قبل كده'); },
    closeReport: (u, p) => done(fs.collection('reports').doc(p).update({ done: true })),
    block: (u, who, on) => { if (who === me) return; return done(state({ blocked: on ? F.FieldValue.arrayUnion(who) : F.FieldValue.arrayRemove(who) })); },
  };
  return S;
};
if (typeof module !== 'undefined') module.exports = makeCloud;
