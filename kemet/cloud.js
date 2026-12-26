/* KEMET HORUS: the same Store the screens use, kept live by Firestore. The real permissions are in firebase/firestore.rules. */
const makeCloud = (firebase, fbApp, box) => {
  const fs = fbApp.firestore(), auth = fbApp.auth(), F = firebase.firestore, stamp = () => F.FieldValue.serverTimestamp();
  const fail = t => { throw new Error(t); };
  const clean = (t, max, what) => { t = String(t || '').trim().replace(/[^\S\n]+/g, ' '); if (!t) fail('أدخل ' + what); if (t.length > max) fail(what + ' يجب ألا يتجاوز ' + max + ' حرفًا'); return t; };
  const norm = t => t.replace(/[\u064B-\u0652\u0640\s]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').toLowerCase();
  const TEXT = {
    'auth/invalid-email': 'البريد الإلكتروني غير صحيح', 'auth/email-already-in-use': 'هذا البريد مسجل بالفعل. يمكنك تسجيل الدخول.', 'auth/weak-password': 'كلمة المرور ضعيفة. استخدم 8 أحرف على الأقل.',
    'auth/password-does-not-meet-requirements': 'كلمة المرور ضعيفة. أضف حروفًا وأرقامًا.', 'auth/missing-password': 'أدخل كلمة المرور',
    'auth/invalid-credential': 'البريد الإلكتروني أو كلمة المرور غير صحيحة', 'auth/wrong-password': 'البريد الإلكتروني أو كلمة المرور غير صحيحة', 'auth/user-not-found': 'البريد الإلكتروني أو كلمة المرور غير صحيحة', 'auth/invalid-login-credentials': 'البريد الإلكتروني أو كلمة المرور غير صحيحة',
    'auth/too-many-requests': 'محاولات كثيرة. انتظر قليلًا ثم حاول مرة أخرى.', 'auth/network-request-failed': 'لا يوجد اتصال بالإنترنت. حاول مرة أخرى.', 'auth/user-disabled': 'هذا الحساب موقوف',
    'auth/operation-not-allowed': 'تسجيل الدخول بالبريد غير مفعّل حاليًا', 'auth/configuration-not-found': 'تسجيل الدخول غير مفعّل حاليًا',
    'permission-denied': 'غير مسموح بهذا الإجراء', unavailable: 'لا يوجد اتصال بالإنترنت. حاول مرة أخرى.', 'resource-exhausted': 'بلغت الخدمة حد الاستخدام اليومي. حاول غدًا.',
  };
  const say = (x, denied) => new Error(x.code ? (x.code === 'permission-denied' && denied) || TEXT[x.code] || 'حدث خطأ غير متوقع. حاول مرة أخرى.' : x.message);
  /* من غير نت، الكتابة بتستنى جوه الموبايل. مانعلّقش الشاشة معاها. */
  const done = (p, denied) => { let t; return Promise.race([p, new Promise((_, no) => { t = setTimeout(() => no(new Error('الاتصال ضعيف. سيتم الإرسال فور عودة الإنترنت.')), 12000); })]).catch(x => { throw say(x, denied); }).finally(() => clearTimeout(t)); };

  let me = null, owner = false, phase = 'loading', emit = () => {}, incoming = () => {}, trouble = () => {}, opened = '', joining = false, timer, retry = {};
  let people = {}, asking = {}, priv = { blocked: [], asked: [] }, src = {}, rooms = {}, reqs = {}, mineReq = {}, msgs = {}, reps = [], subs = {}, seen = {}, gone = {}, looking = '', posts = {}, meds = {}, online = 0, beatAt = 0, alarm = () => {};
  const wipe = () => { Object.values(subs).forEach(f => f()); subs = {}; retry = {}; people = {}; asking = {}; priv = { blocked: [], asked: [] }; src = {}; rooms = {}; reqs = {}; mineReq = {}; msgs = {}; reps = []; seen = {}; gone = {}; posts = {}; meds = {}; online = 0; beatAt = 0; owner = false; opened = ''; };
  const change = () => { clearTimeout(timer); timer = setTimeout(() => emit(), 40); };
  const ms = t => t?.toMillis ? t.toMillis() : Date.now();
  const gref = g => fs.collection('groups').doc(g), rref = r => gref(r.split('_')[0]).collection('rooms').doc(r);
  const raw = g => src.mine?.[g] || src.wait?.[g] || src.active?.[g];
  const G = g => raw(g) || fail('هذه المجموعة غير متاحة');
  const all = () => ({ ...src.active, ...src.wait, ...src.mine });
  const full = g => { const x = raw(g); return x && { ...x, requests: { ...reqs[g], ...(mineReq[g] ? { [me]: mineReq[g] } : {}) } }; };
  const role = (u, g) => raw(g)?.members[u] || null;
  const isAdmin = (u, g) => ['founder', 'admin'].includes(role(u, g));
  const canRead = (u, r) => { const R = rooms[r]; return !!R && !!role(u, R.group) && (R.kind !== 'admins' || isAdmin(u, R.group)); };
  const canWrite = (u, r) => canRead(u, r) && raw(rooms[r].group).status === 'active' && (rooms[r].kind !== 'news' || isAdmin(u, rooms[r].group));
  const needAdmin = (u, g) => isAdmin(u, g) || fail('هذا الإجراء للمشرفين فقط');
  const lists = (u, r) => canRead(u, r) ? (msgs[r] || []).filter(m => !priv.blocked.includes(m.by)) : [];
  const message = m => { for (const l of Object.values(msgs)) { const x = l.find(y => y.id === m); if (x) return x; } };
  const fetchUser = u => { if (!me || asking[u]) return; asking[u] = 1; fs.collection('users').doc(u).get().then(d => { people[u] = d.exists ? { id: u, ...d.data() } : { id: u, name: 'عضو محذوف', bike: '', area: '' }; change(); }, () => setTimeout(() => { delete asking[u]; }, 5000)); };

  /* جروب اترفض أو اتمسح: السيرفر بيرفض غرفه، فنتأكد من الجروب نفسه ونشيله من الشاشة. */
  const check = g => { const u = me, off = () => { if (me !== u) return; gone[g] = 1; for (const k in src) delete src[k][g]; sync(); change(); }; gref(g).get({ source: 'server' }).then(d => { if (!d.exists) off(); }, x => { if (x.code === 'permission-denied') off(); }); };
  /* المستمعين المطلوبين دلوقتي: اللي ناقص يتفتح، واللي مابقاش مسموح يتقفل. */
  const sync = () => {
    const guest = phase === 'guest'; if (!guest && (!me || phase !== 'in')) return;
    const want = {}, gs = fs.collection('groups'), live = { includeMetadataChanges: true };
    const put = (k, open, close) => { want[k] = { open, close }; };
    const keep = k => s => { const o = {}; s.forEach(d => { if (gone[d.id]) return; const x = d.data({ serverTimestamps: 'estimate' }); o[d.id] = { ...x, id: d.id, fresh: d.metadata.hasPendingWrites }; }); src[k] = o; sync(); change(); };
    if (!guest) put('private', no => fs.doc(`users/${me}/private/state`).onSnapshot(d => { priv = { blocked: [], asked: [], ...d.data() }; sync(); change(); }, no));
    put('active', no => gs.where('status', '==', 'active').limit(guest ? 60 : 200).onSnapshot(live, keep('active'), no));
    if (!guest) put('mine', no => gs.where(new F.FieldPath('members', me), 'in', ['founder', 'admin', 'member']).onSnapshot(live, keep('mine'), no));
    if (owner) {
      put('wait', no => gs.where('status', '==', 'pending').onSnapshot(live, keep('wait'), no));
      put('reports', no => fs.collection('reports').where('done', '==', false).onSnapshot(s => { reps = s.docs.map(d => ({ id: d.id, ...d.data(), at: ms(d.data().at) })); change(); }, no));
    }
    const feed = (k, q, on) => put('post/' + k, no => q.onSnapshot(s => { const o = {}; s.forEach(d => { const x = d.data({ serverTimestamps: 'estimate' }); o[d.id] = { ...x, id: d.id, at: ms(x.at), when: x.when ? ms(x.when) : 0 }; }); on?.(s); posts[k] = o; if (k === 'sos') sync(); change(); }, no), () => { delete posts[k]; });
    const C = n => fs.collection(n), ago = h => new Date(Math.floor(Date.now() / 36e5) * 36e5 - h * 36e5);
    feed('events', C('events').where('when', '>', ago(6)).orderBy('when').limit(40));
    let first = true; if (!guest) feed('sos', C('sos').where('at', '>', ago(12)).orderBy('at', 'desc').limit(30), s => { if (!first) s.docChanges().forEach(c => { if (c.type === 'added' && c.doc.id !== me && !priv.blocked.includes(c.doc.id)) alarm({ by: c.doc.id, ...c.doc.data() }); }); else if (!s.metadata.fromCache) first = false; });
    if (!guest && looking === 'market') feed('market', C('market').orderBy('at', 'desc').limit(30));
    if (!guest && looking === 'services') feed('places', C('places').where('status', '==', 'active').limit(100));
    if (!guest && looking.startsWith('event/')) feed('live', C('events').doc(looking.slice(6)).collection('live').limit(60));
    feed('news', C('news').orderBy('at', 'desc').limit(5));
    for (const x of Object.values(posts.sos || {})) if (x.helpers?.[me] && x.by !== me) put('med/' + x.by, no => C('sos').doc(x.by).collection('med').doc('card').onSnapshot(d => { meds[x.by] = d.exists ? d.data() : null; change(); }, no), () => { delete meds[x.by]; });
    if (owner) { feed('newplaces', C('places').where('status', '==', 'pending').limit(50)); feed('flags', C('flags').where('done', '==', false).limit(50)); }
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
  const askOwner = (u, n) => fs.doc('config/owner').get({ source: 'server' }).then(() => { if (me === u) { owner = true; sync(); change(); } }, x => { if (x.code !== 'permission-denied' && n < 8) setTimeout(() => { if (me === u && !owner) askOwner(u, n + 1); }, 1500 * (n + 1)); });
  const enter = async u => {
    const d = await fs.collection('users').doc(u.uid).get(); if (me !== u.uid) return;
    if (!d.exists) { phase = 'finish'; change(); return; }
    people[me] = { id: me, ...d.data() }; phase = 'in'; try { seen = JSON.parse(box.getItem('kemet-seen-' + me)) || {}; } catch (e) { seen = {}; }
    sync(); change();
    if (u.emailVerified) askOwner(u.uid, 0);
  };
  const tryEnter = u => enter(u).catch(() => { if (me !== u.uid) return; phase = 'offline'; change(); setTimeout(() => { if (me === u.uid && phase === 'offline') tryEnter(u); }, 4000); });
  const asGuest = () => { try { return box.getItem('kemet-guest') === '1'; } catch (e) { return false; } }, setGuest = on => { try { on ? box.setItem('kemet-guest', '1') : box.removeItem('kemet-guest'); } catch (e) {} };
  auth.onAuthStateChanged(u => { wipe(); me = u ? u.uid : null; if (u) setGuest(false); phase = u ? 'loading' : asGuest() ? 'guest' : 'out'; if (phase === 'guest') sync(); change(); if (u && !joining) tryEnter(u); });

  const profile = p => ({ name: clean(p.name, 40, 'الاسم'), bike: clean(p.bike, 40, 'نوع الدراجة'), area: clean(p.area, 40, 'المنطقة') });
  const state = v => fs.doc(`users/${me}/private/state`).set(v, { merge: true });
  const phone = (t, must) => { t = String(t || '').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[\s-]/g, ''); if (!t && !must) return ''; if (!/^\+?\d{5,15}$/.test(t)) fail('رقم الهاتف غير صحيح'); return t; };
  const opt = (t, max, what) => String(t || '').trim() ? clean(t, max, what) : '';
  const list = k => Object.values(posts[k] || {});
  const card = r => r.collection('contact').doc('card');
  const put1 = (c, v, tel) => { const r = fs.collection(c).doc(), b = fs.batch(); b.set(r, { by: me, ...v, at: stamp() }); if (tel) b.set(card(r), { phone: tel }); return done(b.commit()).then(() => r.id); };
  const members = (g, who, map) => ({ members: map, changed: who });
  const without = (g, who) => { const m = { ...G(g).members }; delete m[who]; return m; };
  const wipeAll = async q => { for (;;) { const s = await q.limit(300).get(); if (s.empty) return; const b = fs.batch(); s.forEach(d => b.delete(d.ref)); await b.commit(); } };
  const drop = async g => {
    const x = G(g), rs = await gref(g).collection('rooms').get(), mineToo = role(me, g) === 'founder', b = fs.batch();
    if (mineToo) { for (const r of rs.docs) await wipeAll(r.ref.collection('messages')); await wipeAll(gref(g).collection('requests')); await wipeAll(gref(g).collection('bans')); }
    rs.forEach(r => b.delete(r.ref)); b.delete(fs.collection('groupNames').doc(x.key)); b.delete(gref(g)); await b.commit();
  };
  const S = {
    look: (v, a) => { v = ['market', 'services'].includes(v) ? v : v === 'event' ? 'event/' + a : looking; if (looking !== v) { looking = v; sync(); } }, onAlarm: f => { alarm = f; }, blocks: u => priv.blocked.includes(u),
    events: () => list('events').sort((a, b) => a.when - b.when), sos: () => list('sos').filter(x => !priv.blocked.includes(x.by)).sort((a, b) => b.at - a.at), market: () => posts.market && list('market').filter(x => !priv.blocked.includes(x.by)).sort((a, b) => b.at - a.at), places: () => posts.places && list('places'), newPlaces: () => list('newplaces'), flags: () => list('flags'),
    med: u => meds[u], safety: () => ({ cname: priv.cname || '', cphone: priv.cphone || '', blood: priv.blood || '', med: priv.med || '' }),
    saveSafety: d => done(state({ cname: opt(d.cname, 40, 'الاسم'), cphone: phone(d.cphone), blood: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].includes(d.blood) ? d.blood : '', med: opt(d.med, 200, 'الملاحظة الطبية') })),
    live: id => looking === 'event/' + id ? list('live').filter(x => Date.now() - x.at < 15 * 60000) : [],
    share: (id, p) => fs.collection('events').doc(id).collection('live').doc(me).set({ lat: p.lat, lng: p.lng, at: stamp() }).catch(x => { throw say(x); }), unshare: id => fs.collection('events').doc(id).collection('live').doc(me).delete().catch(() => {}),
    news: () => list('news').sort((a, b) => b.at - a.at), addNews: async d => put1('news', { title: clean(d.title, 80, 'العنوان'), text: opt(d.text, 400, 'نص الخبر') }),
    online: () => online,
    /* عدد اللي فاتحين التطبيق: كل واحد بيسجّل "أنا هنا" كل 5 دقايق وهو فاتحه */
    beat: async () => { if (phase !== 'in' || Date.now() - beatAt < 290000) return; beatAt = Date.now(); const u = me; try { await fs.collection('presence').doc(u).set({ at: stamp() }); const s = await fs.collection('presence').where('at', '>', new Date(Date.now() - 10 * 60000)).limit(100).get({ source: 'server' }); if (u === me) { online = s.size; change(); } } catch (e) {} },
    addEvent: async d => { const g = G(d.group); needAdmin(me, d.group); const when = new Date(d.when); if (!(when > Date.now())) fail('اختر موعدًا قادمًا'); const tel = phone(d.phone); return put1('events', { group: d.group, groupName: g.name, title: clean(d.title, 60, 'اسم الرحلة'), place: clean(d.place, 80, 'مكان التجمع'), note: opt(d.note, 200, 'التفاصيل'), dest: opt(d.dest, 80, 'الوجهة'), call: !!tel, from: d.from || null, to: d.to || null, when, going: { [me]: true } }, tel); },
    go: (id, on) => done(fs.collection('events').doc(id).update(new F.FieldPath('going', me), on ? true : F.FieldValue.delete())),
    addSos: d => { const b = fs.batch(), r = fs.collection('sos').doc(me), card = r.collection('med').doc('card'); if (d.share && (priv.blood || priv.med)) b.set(card, { blood: priv.blood || '', note: priv.med || '' }); else b.delete(card); b.set(r, { by: me, kind: d.kind, note: opt(d.note, 200, 'الوصف'), phone: phone(d.phone), lat: d.lat ?? null, lng: d.lng ?? null, helpers: {}, at: stamp() }); return done(b.commit()); },
    help: (id, on) => done(fs.collection('sos').doc(id).update(new F.FieldPath('helpers', me), on ? true : F.FieldValue.delete())), closeSos: () => { const b = fs.batch(), r = fs.collection('sos').doc(me); b.delete(r.collection('med').doc('card')); b.delete(r); return done(b.commit()); },
    addPlace: async d => put1('places', { name: clean(d.name, 60, 'اسم المكان'), kind: d.kind, area: clean(d.area, 40, 'المنطقة'), phone: phone(d.phone, 1), note: opt(d.note, 200, 'التفاصيل'), status: owner ? 'active' : 'pending' }),
    okPlace: id => done(fs.collection('places').doc(id).update({ status: 'active' })),
    addSale: async d => { const price = Number(String(d.price).replace(/[٠-٩]/g, x => '٠١٢٣٤٥٦٧٨٩'.indexOf(x)).replace(/[,٬\s]/g, '')); if (!Number.isInteger(price) || price < 1 || price > 1e8) fail('أدخل السعر بالأرقام فقط'); return put1('market', { title: clean(d.title, 60, 'عنوان الإعلان'), kind: d.kind, price, area: clean(d.area, 40, 'المنطقة'), note: opt(d.note, 300, 'التفاصيل'), img: d.img || '' }, phone(d.phone, 1)); },
    dropPost: async (c, id) => { const b = fs.batch(), r = fs.collection(c).doc(id); if (c === 'events' || c === 'market') b.delete(card(r)); b.delete(r); if (owner) list('flags').filter(f => f.type === c && f.doc === id).forEach(f => b.update(fs.collection('flags').doc(f.id), { done: true })); await done(b.commit()); },
    flag: (c, id, title, why) => done(fs.collection('flags').doc(`${c}_${id}_${me}`).set({ type: c, doc: id, title: title.slice(0, 60), by: me, why, at: stamp(), done: false }), 'سبق أن أبلغت عن هذا المحتوى'), closeFlag: id => done(fs.collection('flags').doc(id).update({ done: true })),
    guest: () => { if (me) return; wipe(); setGuest(true); phase = 'guest'; sync(); change(); },
    phoneOf: async (c, id) => (await done(fs.collection(c).doc(id).collection('contact').doc('card').get())).data()?.phone || '',
    cloud: true, phase: () => phase, me: () => me, email: () => auth.currentUser?.email || '', verified: () => !!auth.currentUser?.emailVerified,
    listen: (f, m, t) => { emit = f; incoming = m; trouble = t; }, watch: r => { r = r || ''; if (opened !== r) { opened = r; sync(); } },
    signIn: (m, p) => auth.signInWithEmailAndPassword(String(m).trim(), p).catch(x => { throw say(x); }),
    signUp: async d => {
      const p = profile(d); if (String(d.password).length < 8) fail('كلمة المرور يجب ألا تقل عن 8 أحرف'); joining = true;
      try { const { user } = await auth.createUserWithEmailAndPassword(String(d.email).trim(), d.password); await fs.collection('users').doc(user.uid).set(p); user.sendEmailVerification().catch(() => {}); }
      catch (x) { throw say(x); } finally { joining = false; if (auth.currentUser) { me = auth.currentUser.uid; await tryEnter(auth.currentUser); } }
    },
    finish: async d => { await done(fs.collection('users').doc(me).set(profile(d))); await tryEnter(auth.currentUser); },
    signOut: () => auth.signOut(), resetMail: m => auth.sendPasswordResetEmail(clean(m, 200, 'البريد الإلكتروني')).catch(x => { throw say(x); }),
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
      if (owner) fail('لا يمكن حذف حساب مالك التطبيق');
      const mine = Object.values(src.mine || {}); if (mine.some(g => g.members[me] === 'founder' && Object.keys(g.members).length > 1)) fail('انقل ملكية مجموعتك إلى عضو آخر أولًا');
      const user = auth.currentUser, id = me;
      try {
        await user.reauthenticateWithCredential(firebase.auth.EmailAuthProvider.credential(user.email, password || ''));
        for (const g of mine) {
          if (g.members[id] === 'founder') { await drop(g.id); continue; }
          for (const r of Object.values(rooms).filter(r => r.group === g.id)) await wipeAll(rref(r.id).collection('messages').where('by', '==', id));
          await gref(g.id).update(members(g.id, id, without(g.id, id)));
        }
        for (const c of ['market', 'events']) for (const x of (await fs.collection(c).where('by', '==', id).get()).docs) { const b = fs.batch(); b.delete(card(x.ref)); b.delete(x.ref); await b.commit(); }
        await wipeAll(fs.collection('places').where('by', '==', id)); await fs.doc(`sos/${id}/med/card`).delete(); await fs.collection('sos').doc(id).delete(); await fs.collection('presence').doc(id).delete();
        for (const g of priv.asked) await gref(g).collection('requests').doc(id).delete().catch(() => {});
        await fs.doc(`users/${id}/private/state`).delete(); await fs.collection('users').doc(id).delete(); try { box.removeItem('kemet-seen-' + id); } catch (e) {} await user.delete();
      } catch (x) { throw say(x); }
    },
    addGroup: async (u, p) => {
      const name = clean(p.name, 40, 'اسم المجموعة'), key = encodeURIComponent(norm(name)).replace(/\./g, '%2E') || 'x', v = { about: clean(p.about, 200, 'وصف المجموعة'), area: clean(p.area, 40, 'المنطقة'), question: clean(p.question, 100, 'سؤال الانضمام') };
      const n = fs.collection('groupNames').doc(key); if ((await done(n.get())).exists) fail('توجد مجموعة بهذا الاسم بالفعل');
      const ref = fs.collection('groups').doc(), b = fs.batch(); b.set(ref, { name, key, ...v, status: 'pending', verified: false, members: { [me]: 'founder' }, at: stamp() }); b.set(n, { group: ref.id });
      [['العامة', 'all'], ['الإعلانات', 'news'], ['الإدارة', 'admins']].forEach(([t, k], i) => b.set(rref(`${ref.id}_${i}`), { name: t, kind: k, at: stamp() }));
      await done(b.commit(), 'توجد مجموعة بهذا الاسم بالفعل'); return ref.id;
    },
    decideGroup: (u, g, ok, verified) => { if (!owner) fail('هذا الإجراء لمالك التطبيق فقط'); return done(ok ? gref(g).update({ status: 'active', verified: !!verified }) : drop(g)); },
    askJoin: (u, g, a) => { const x = G(g); if (x.status !== 'active') fail('المجموعة ما زالت قيد المراجعة'); if (x.members[me]) fail('أنت عضو بالفعل'); a = clean(a, 200, 'إجابتك'); const b = fs.batch(); b.set(gref(g).collection('requests').doc(me), { answer: a, at: stamp() }); b.set(fs.doc(`users/${me}/private/state`), { asked: F.FieldValue.arrayUnion(g) }, { merge: true }); return done(b.commit(), 'لا يمكنك الانضمام إلى هذه المجموعة').then(() => { retry['ask/' + g] = 0; sync(); }); },
    cancelJoin: (u, g) => done(gref(g).collection('requests').doc(me).delete().then(() => state({ asked: F.FieldValue.arrayRemove(g) }))),
    decideJoin: (u, g, who, ok) => {
      needAdmin(me, g); const b = fs.batch(); b.delete(gref(g).collection('requests').doc(who));
      if (ok) { b.update(gref(g), new F.FieldPath('members', who), 'member', 'changed', who); b.set(rref(`${g}_0`).collection('messages').doc(), { by: who, sys: 'join', text: '', at: stamp() }); }
      return done(b.commit(), 'تم إلغاء الطلب');
    },
    setRole: (u, g, who, r) => { const x = G(g); if (x.members[me] !== 'founder') fail('هذا الإجراء للمؤسس فقط'); if (!x.members[who] || who === me) fail('اختر عضوًا آخر'); const m = { ...x.members, [who]: r }; if (r === 'founder') m[me] = 'admin'; return done(gref(g).update(members(g, who, m))); },
    kick: (u, g, who, ban) => { needAdmin(me, g); const x = G(g); if (!x.members[who] || x.members[who] === 'founder' || (x.members[who] === 'admin' && x.members[me] !== 'founder')) fail('لا يمكنك إزالة هذا العضو'); const b = fs.batch(); b.update(gref(g), new F.FieldPath('members', who), F.FieldValue.delete(), 'changed', who); if (ban) b.set(gref(g).collection('bans').doc(who), { at: stamp() }); return done(b.commit()); },
    leave: (u, g) => { if (role(me, g) === 'founder') fail('انقل الملكية إلى عضو آخر أولًا'); return done(gref(g).update(new F.FieldPath('members', me), F.FieldValue.delete(), 'changed', me)); },
    addRoom: (u, g, name, kind) => { needAdmin(me, g); name = clean(name, 30, 'اسم الغرفة'); if (!['all', 'news', 'admins'].includes(kind)) fail('نوع الغرفة غير صحيح'); if (Object.values(rooms).some(r => r.group === g && norm(r.name) === norm(name))) fail('توجد غرفة بهذا الاسم'); const r = `${g}_${fs.collection('x').doc().id}`; return done(rref(r).set({ name, kind, at: stamp() })).then(() => r); },
    /* الرسالة بتظهر فورًا، ولو السيرفر رفضها بنقول */
    send: (u, r, t) => { if (!canWrite(me, r)) fail('لا يمكنك الكتابة هنا'); rref(r).collection('messages').add({ by: me, text: clean(t, 1000, 'الرسالة'), at: stamp() }).catch(x => trouble('لم يتم إرسال الرسالة: ' + say(x).message)); },
    canDelete: (u, m) => { const x = message(m); return !!x && canRead(me, x.room) && (x.by === me || isAdmin(me, rooms[x.room].group)); },
    deleteMessage: (u, m) => { const x = message(m) || reps.find(r => r.msg === m); if (!x || !(owner || S.canDelete(me, m))) fail('غير مسموح بهذا الإجراء'); const b = fs.batch(); b.delete(rref(x.room).collection('messages').doc(m)); reps.filter(r => r.msg === m).forEach(r => b.update(fs.collection('reports').doc(r.id), { done: true })); return done(b.commit()); },
    report: (u, m, why) => { const x = message(m); if (!x) fail('الرسالة غير متاحة'); const g = rooms[x.room].group; return done(fs.collection('reports').doc(`${m}_${me}`).set({ msg: m, room: x.room, group: g, groupName: raw(g).name, by: me, who: x.by, why, text: x.text, at: stamp(), done: false }), 'سبق أن أبلغت عن هذه الرسالة'); },
    closeReport: (u, p) => done(fs.collection('reports').doc(p).update({ done: true })),
    block: (u, who, on) => { if (who === me) return; return done(state({ blocked: on ? F.FieldValue.arrayUnion(who) : F.FieldValue.arrayRemove(who) })); },
  };
  return S;
};
if (typeof module !== 'undefined') module.exports = makeCloud;
