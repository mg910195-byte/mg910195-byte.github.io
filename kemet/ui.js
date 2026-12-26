{
const $ = s => document.querySelector(s), app = $('#app');
const e = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const svg = (d, s = 22) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const I = { back: '<path d="m9 5 7 7-7 7"/>', home: '<path d="M3 11 12 4l9 7v9h-6v-6H9v6H3Z"/>', chat: '<path d="M4 5h16v11H10l-5 4v-4H4Z"/>', me: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-8 16-8 16 0"/>', crown: '<path d="M4 18h16M4 15 3 7l5 4 4-6 4 6 5-4-1 8Z"/>', lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>', news: '<path d="M4 10v4h4l8 5V5l-8 5Z"/><path d="M20 10v4"/>', send: '<path d="m4 12 16-7-6 15-3-6Z"/>', plus: '<path d="M12 5v14M5 12h14"/>', people: '<circle cx="9" cy="8" r="3.5"/><path d="M3 20c0-8 12-8 12 0M16 5a3.5 3.5 0 0 1 0 7M18 14c2 1 3 3 3 6"/>' };
const wings = s => `<svg width="${s}" height="${s * .62}" viewBox="0 0 116 72" aria-hidden="true"><g fill="#ffb21a"><path d="M50 30 2 6c4 16 16 26 32 30l16 4ZM50 43 14 36c6 11 16 16 28 17h8ZM50 56l-22-1c5 7 12 10 22 10ZM66 30l48-24c-4 16-16 26-32 30l-16 4ZM66 43l36-7c-6 11-16 16-28 17h-8ZM66 56l22-1c-5 7-12 10-22 10Z"/></g><path d="M58 8l10 12v36L58 70 48 56V20Z" fill="#f5f3ee"/></svg>`;
const hue = ['#1f4fa8', '#a82413', '#7a5200', '#2c6e5c', '#6b3fa0'];
const av = (n, k) => `<span class="av" style="background:${hue[[...k].reduce((a, c) => a + c.charCodeAt(0), 0) % 5]}">${e([...n][0])}</span>`;
const time = t => { const d = new Date(t), h = d.toLocaleTimeString('ar-EG-u-nu-latn', { hour: 'numeric', minute: '2-digit' }); return d.toDateString() === new Date().toDateString() ? h : d.toLocaleDateString('ar-EG-u-nu-latn', { day: 'numeric', month: 'short' }) + ' ' + h; };
const HELMET = '<path d="M4 14a8 8 0 0 1 16-1v3H11l-2 3H6a2 2 0 0 1-2-2Z"/><path d="M20 13h-8v3"/>';
const QUICK = ['وقفة بنزين', 'استنوني', 'خفّوا السرعة', 'خلّوا بالكم من الطريق', 'أنا وصلت', 'عندي عطل'];
let ride = { room: '', read: true, dev: null };
const roleName = { founder: 'المؤسس', admin: 'أدمن', member: 'عضو' };
let me = null, stack = [['login']], sheet = null, note = '', nt, q = '', err = '';
const cloud = !!Store.cloud;
if (!cloud) { try { me = localStorage.getItem('kemet-horus-me'); } catch (x) {} if (me && Store.users().some(u => u.id === me)) stack = [['home']]; else me = null; } else stack = [['loading']];
const setMe = u => { me = u; try { u ? localStorage.setItem('kemet-horus-me', u) : localStorage.removeItem('kemet-horus-me'); } catch (x) {} };
const btn = (t, a, id = '', c = '', x = '') => `<button class="btn ${c}" data-a="${a}" data-id="${e(id)}" data-x="${e(x)}">${t}</button>`;
const field = (n, l, v = '', p = '', t = 0) => `<label>${l}${t ? `<textarea id="f-${n}" name="${n}" placeholder="${e(p)}" maxlength="200">${e(v)}</textarea>` : `<input id="f-${n}" name="${n}" value="${e(v)}" placeholder="${e(p)}" maxlength="100" autocomplete="off">`}</label>`;
const secret = (n, l, auto) => `<label>${l}<input id="f-${n}" name="${n}" type="password" maxlength="100" autocomplete="${auto}" dir="ltr"></label>`;
const mail = v => `<label>الإيميل<input id="f-email" name="email" type="email" value="${e(v)}" maxlength="200" autocomplete="email" autocapitalize="off" dir="ltr"></label>`;
const top = (t, r = '') => `<div class="top"><button class="ic" data-a="back" aria-label="رجوع">${svg(I.back)}</button><h1>${e(t)}</h1>${r}</div>`;
const li = (a, id, pic, t, s, r = '') => `<button class="li" data-a="${a}" data-id="${e(id)}">${pic}<span class="g"><b>${t}</b><span class="dim">${s}</span></span>${r}</button>`;
const nav = c => { const w = Store.pendingGroups(me).length + Store.reports(me).length, a = Store.adminWork(me); return `<nav>${[['home', 'الرئيسية', I.home, 0], ['groups', 'الجروبات', I.chat, a], ...(Store.isOwner(me) ? [['owner', 'التحكم', I.crown, w]] : []), ['profile', 'حسابي', I.me, 0]].map(([k, t, i, n]) => `<button data-a="tab" data-id="${k}" ${k === c ? 'aria-current="page"' : ''}>${svg(i, 24)}${t}${n ? `<span class="dot">${n}</span>` : ''}</button>`).join('')}</nav>`; };
const gRow = g => { const un = Store.rooms(me, g.id).reduce((n, r) => n + Store.unread(me, r.id), 0); return li('open', g.id, av(g.name, g.id), e(g.name), g.status === 'pending' ? 'مستني موافقة صاحب التطبيق' : `${Object.keys(g.members).length} عضو، ${e(g.area)}`, un ? `<span class="tag">${un}</span>` : g.verified ? '<span class="tag b">موثّق</span>' : ''); };
const profileForm = u => field('name', 'اسمك', u.name, 'الاسم اللي البايكرز عارفينك بيه') + field('bike', 'نوع البايك', u.bike, 'مثلًا Kawasaki Ninja H2') + field('area', 'منطقتك', u.area, 'مثلًا التجمع الخامس');
const talk = r => { const ms = Store.messages(me, r); return `${ms.length ? ms.map(m => m.sys ? `<div class="sys">عضو جديد في الجروب: ${e(Store.user(m.by).name)}</div>` : `<button class="m ${m.by === me ? 'me' : ''}" data-a="sheet" data-id="${m.id}" data-x="msg">${m.by === me ? '' : `<b>${e(Store.user(m.by).name)}</b>`}${e(m.text)}<small>${time(m.at)}</small></button>`).join('') : '<div class="sys">ابدأ الكلام</div>'}`; };
const V = {
  ride: () => { const rs = Store.myGroups(me).filter(g => g.status === 'active').map(g => Store.rooms(me, g.id).find(r => r.kind === 'all')).filter(Boolean); if (!rs.some(r => r.id === ride.room)) ride.room = rs[0]?.id || ''; const last = ride.room && lastFor(ride.room), d = ride.dev;
    return top('وضع الخوذة') + `<main><div class="card"><div class="row"><span class="ic" style="color:${d?.connected ? 'var(--gold)' : 'var(--dim)'};background:var(--bg)">${svg(HELMET, 24)}</span><div class="g"><b>${d?.connected ? 'متوصل: ' + e(d.name || 'سماعة بلوتوث') : d ? 'مفيش سماعة بلوتوث متوصلة' : 'بشوف السماعة'}</b><br><span class="dim">${d?.connected ? 'الصوت هيطلع في الخوذة.' : 'وصّل الكاردو من بلوتوث الموبايل، وبعدها دوس تحديث.'}</span></div></div><div class="row"><button class="btn sm g" data-a="hstest">جرّب الصوت</button><button class="btn sm alt g" data-a="hscheck">تحديث</button></div></div>
    ${rs.length ? `<label>الجروب<select id="ride-room">${rs.map(r => `<option value="${r.id}" ${r.id === ride.room ? 'selected' : ''}>${e(Store.group(r.group).name)}</option>`).join('')}</select></label>
    <button class="card" data-a="ridread" aria-pressed="${ride.read}"><span class="row"><b class="g">اقرا الرسايل الجديدة بصوت</b><span class="tag ${ride.read ? '' : 'n'}">${ride.read ? 'شغّال' : 'مقفول'}</span></span></button>
    <h2>رسايل سريعة</h2><div class="quick">${QUICK.map((t, i) => `<button data-a="quick" data-id="${i}">${t}</button>`).join('')}</div><p class="dim">ابعتها وإنت واقف بس. ماتمسكش الموبايل وإنت سايق.</p>
    <h2>آخر رسالة</h2>${last ? `<div class="card"><span class="dim">${e(Store.user(last.by).name)}، ${time(last.at)}</span><p style="font-size:19px;font-weight:700">${e(last.text)}</p>${btn('اقراها في الخوذة', 'ridlast', '', 'alt')}</div>` : '<p class="dim">لسه مفيش رسايل من حد تاني.</p>'}` : '<p class="dim">انضم لجروب الأول عشان تستخدم وضع الخوذة.</p>'}</main>`; },
  loading: () => `<main style="place-content:center;justify-items:center;text-align:center">${wings(110)}<h1 dir="ltr">KEMET HORUS</h1><p class="dim" role="status">${cloud && Store.phase() === 'offline' ? 'مفيش إنترنت. بحاول تاني.' : 'لحظة واحدة'}</p></main>`,
  finish: () => `<div class="top"><h1>كمّل بياناتك</h1></div><main><form data-f="finish" class="card">${profileForm({})}<p class="err" role="alert">${e(err)}</p><button class="btn">ابدأ</button></form>${btn('اخرج', 'logout', '', 'alt')}</main>`,
  forgot: () => top('نسيت كلمة السر') + `<main><form data-f="forgot" class="card">${mail('')}<p class="dim">هنبعتلك رسالة فيها لينك تغيّر منه كلمة السر.</p><p class="err" role="alert">${e(err)}</p><button class="btn">ابعت الرسالة</button></form></main>`,
  login: () => cloud ? `<main><div class="hero" style="height:260px"><img src="img/dhero.jpg" alt="بايك Ducati على السرعة"></div>
    <div class="row">${wings(64)}<div><h1 dir="ltr">KEMET HORUS</h1><span class="gold">مجتمع البايكرز</span></div></div>
    <form data-f="signin" class="card">${mail('')}${secret('password', 'كلمة السر', 'current-password')}<p class="err" role="alert">${e(err)}</p><button class="btn">ادخل</button></form>
    ${btn('حساب جديد', 'go', 'signup', 'alt')}${btn('نسيت كلمة السر', 'go', 'forgot', 'alt')}</main>` : `<main><div class="hero" style="height:300px"><img src="img/dhero.jpg" alt="بايك Ducati على السرعة"></div>
    <div class="row">${wings(64)}<div><h1 dir="ltr">KEMET HORUS</h1><span class="gold">مجتمع البايكرز</span></div></div>
    <p>نسخة تجريبية، والأسماء اللي فيها أمثلة. ادخل بأي حساب، وبدّل بينهم عشان تشوف الطلب من الناحيتين.</p>
    ${Store.users().map(u => li('login', u.id, av(u.name, u.id), e(u.name) + (Store.isOwner(u.id) ? ' <span class="tag">صاحب التطبيق</span>' : ''), e(u.bike))).join('')}
    ${btn('حساب جديد', 'go', 'signup', 'alt')}</main>`,
  signup: () => top('حساب جديد') + `<main><form data-f="signup" class="card">${cloud ? mail('') + secret('password', 'كلمة السر، 8 حروف أو أكتر', 'new-password') : ''}${profileForm({})}<p class="err" role="alert">${e(err)}</p><button class="btn">ابدأ</button></form></main>`,
  home: () => { const mine = Store.myGroups(me), d = Store.discover(me), a = Store.adminWork(me); return `<main><div class="hero"><img src="img/dhero.jpg" alt="Ducati Panigale V4"><img class="s2" src="img/hero1.jpg" alt="Kawasaki Ninja H2"><img class="s3" src="img/hero2.jpg" alt="BMW S 1000 RR"><div class="in">${wings(56)}<div><h1 dir="ltr" style="font-size:19px">KEMET HORUS</h1><span class="gold">مجتمع البايكرز</span></div></div></div>
    <h1>أهلًا يا ${e(Store.user(me).name.split(' ')[0])}</h1>
    ${a ? `<button class="card" data-a="tab" data-id="groups"><span class="row"><span class="g"><b>${a} طلب انضمام مستنيك</b><br><span class="dim">راجعهم من صفحة الجروب</span></span><span class="tag">راجع</span></span></button>` : ''}
    <button class="card" data-a="ride"><span class="row"><span style="color:var(--gold);display:grid">${svg(HELMET, 28)}</span><span class="g"><b>وضع الخوذة</b><br><span class="dim">رسايل الجروب بصوت في الكاردو</span></span><span class="tag">افتح</span></span></button>
    <h2>جروباتي</h2>${mine.length ? mine.map(gRow).join('') : '<p class="dim">لسه مانضمتش لجروب. اختار واحد من تحت.</p>'}
    ${d.length ? '<h2>جروبات تعرفها</h2>' + d.slice(0, 5).map(gRow).join('') : ''}</main>` + nav('home'); },
  groups: () => { const d = Store.discover(me, q), mine = Store.myGroups(me); return `<div class="top"><h1>الجروبات</h1>${btn('جروب جديد', 'go', 'newgroup', 'sm')}</div><main><h2>جروباتي</h2>${mine.map(g => { const n = Store.isAdmin(me, g.id) ? Object.keys(g.requests).length : 0; return gRow(g) + (n ? btn(`${n} طلب انضمام، راجعهم`, 'requests', g.id, 'sm alt') : ''); }).join('') || '<p class="dim">لسه مفيش.</p>'}
    <h2>اكتشف</h2><input id="q" type="search" aria-label="دوّر على جروب" placeholder="دوّر بالاسم أو المنطقة" value="${e(q)}"><div id="found">${found(d)}</div></main>` + nav('groups'); },
  newgroup: () => top('جروب جديد') + `<main><form data-f="newgroup" class="card">${field('name', 'اسم الجروب')}${field('area', 'المنطقة')}${field('about', 'وصف الجروب', '', 'بتطلعوا إمتى؟ وإيه شروطكم؟', 1)}${field('question', 'سؤال للي عايز ينضم', 'مين يعرفك في الجروب؟')}<p class="err" role="alert">${e(err)}</p><button class="btn">ابعته للموافقة</button><p class="dim">الجروب بيظهر للناس بعد موافقة صاحب التطبيق، عشان محدش ينتحل اسم جروب معروف.</p></form></main>`,
  group: g => { const x = Store.group(g); if (!x) return top('الجروب مش موجود') + '<main></main>'; const r = Store.role(me, g), ask = x.requests[me], n = Object.keys(x.requests).length; return `<main><div class="cov" style="background-image:url(img/cover.jpg)"></div>
    <div class="row" style="align-items:flex-start"><button class="ic" data-a="back" aria-label="رجوع">${svg(I.back)}</button><div class="g"><h1>${e(x.name)}</h1><span class="dim">${e(x.area)}</span></div>${x.verified ? '<span class="tag b">موثّق</span>' : ''}</div>
    <p>${e(x.about)}</p><div class="stats"><div><strong>${Object.keys(x.members).length}</strong><span class="dim">عضو</span></div><div><strong>${Object.values(x.members).filter(v => v !== 'member').length}</strong><span class="dim">أدمن</span></div></div>
    ${x.status === 'pending' ? '<div class="card"><b>الجروب مستني الموافقة</b><span class="dim">تقدر تجهّز الغرف دلوقتي. الشات والانضمام بيفتحوا بعد الموافقة.</span></div>' : ''}
    ${r ? `${Store.isAdmin(me, g) && n ? btn(`${n} طلب انضمام، راجعهم`, 'requests', g) : ''}
      <div class="row"><h2 class="g">الغرف</h2>${Store.isAdmin(me, g) ? btn('غرفة جديدة', 'sheet', g, 'sm alt', 'room') : ''}</div>
      ${Store.rooms(me, g).map(m => { const last = Store.messages(me, m.id).filter(k => !k.sys).pop(), un = Store.unread(me, m.id); return li('room', m.id, `<span class="ic">${svg(m.kind === 'news' ? I.news : m.kind === 'admins' ? I.lock : I.chat)}</span>`, e(m.name), last ? e(Store.user(last.by).name.split(' ')[0] + ': ' + last.text.slice(0, 40)) : 'لسه مفيش رسايل', un ? `<span class="tag">${un}</span>` : ''); }).join('')}
      ${btn('الأعضاء', 'members', g, 'alt')}${r !== 'founder' ? btn('اخرج من الجروب', 'sheet', g, 'alt', 'leave') : ''}`
    : ask ? `<div class="card"><b>طلبك وصل للأدمن</b><span class="dim">أول ما يقبلك الغرف هتتفتح لك.</span>${btn('إلغاء الطلب', 'cancel', g, 'alt')}</div>`
    : `<form data-f="join" data-id="${g}" class="card"><h2>اطلب انضمام</h2>${field('answer', e(x.question))}<p class="err" role="alert">${e(err)}</p><button class="btn">ابعت الطلب</button></form><div class="row dim">${svg(I.lock)}<span>الشات للأعضاء بس.</span></div>`}</main>`; },
  requests: g => { const x = Store.group(g), k = Object.entries(x.requests); return top('طلبات الانضمام') + `<main>${k.length ? k.map(([u, r]) => { const p = Store.user(u); return `<div class="card"><div class="row">${av(p.name, u)}<div class="g"><b>${e(p.name)}</b><br><span class="dim">${e(p.bike)}، ${e(p.area)}</span></div></div><span class="dim">${e(x.question)}</span><p>${e(r.answer)}</p><div class="row"><button class="btn sm g" data-a="accept" data-id="${g}" data-x="${u}">اقبل</button><button class="btn sm alt g" data-a="reject" data-id="${g}" data-x="${u}">ارفض</button></div></div>`; }).join('') : '<p class="dim">مفيش طلبات دلوقتي.</p>'}</main>`; },
  members: g => { const x = Store.group(g), o = { founder: 0, admin: 1, member: 2 }; return top('أعضاء ' + x.name) + `<main>${Object.entries(x.members).sort((a, b) => o[a[1]] - o[b[1]]).map(([u, r]) => { const p = Store.user(u); return li('sheet', g, av(p.name, u), e(p.name), e(p.bike), `<span class="tag ${r === 'member' ? 'n' : ''}">${roleName[r]}</span>`).replace('data-a="sheet"', `data-a="sheet" data-x="member:${u}"`); }).join('')}</main>`; },
  room: r => { const x = Store.room(r); if (!x || !Store.canRead(me, r)) return top('الغرفة مش متاحة') + '<main></main>'; Store.see(me, r); return top(x.name) + `<div class="msgs" id="msgs">${talk(r)}</div>
    ${Store.canWrite(me, r) ? `<form class="bar" data-f="send" data-id="${r}"><input id="msg" name="text" aria-label="رسالة" placeholder="اكتب رسالة" maxlength="1000" autocomplete="off"><button class="ic" style="background:var(--gold);color:var(--bg);width:48px;height:48px" aria-label="ابعت">${svg(I.send)}</button></form>` : `<div class="bar dim">${Store.group(x.group).status === 'pending' ? 'الشات بيفتح بعد الموافقة على الجروب.' : 'الأدمن بس يكتب هنا.'}</div>`}`; },
  owner: () => { if (!Store.isOwner(me)) return '<main></main>' + nav('home'); const p = Store.pendingGroups(me), r = Store.reports(me); return `<div class="top"><h1>لوحة التحكم</h1></div><main><h2>جروبات مستنية موافقتك</h2>${p.length ? p.map(g => { const f = Store.user(Object.keys(g.members)[0]); return `<div class="card"><b>${e(g.name)}</b><span class="dim">${e(g.area)}. المؤسس: ${e(f.name)}، ${e(f.bike)}</span><p>${e(g.about)}</p>${btn('وافق ووثّق', 'gok', g.id, 'sm', '1')}<div class="row"><button class="btn sm alt g" data-a="gok" data-id="${g.id}">وافق بس</button><button class="btn sm alt g" data-a="sheet" data-id="${g.id}" data-x="gno">ارفض</button></div></div>`; }).join('') : '<p class="dim">مفيش جروبات مستنية.</p>'}
    <h2>بلاغات</h2>${r.length ? r.map(b => `<div class="card"><div class="row"><b class="g">${e(b.why)}</b><span class="dim">${e(b.groupName || Store.group(b.group)?.name)}</span></div><p>${e(b.text)}</p><span class="dim">كتبها ${e(Store.user(b.who).name)}، وبلّغ عنها ${e(Store.user(b.by).name)}</span><div class="row"><button class="btn sm red g" data-a="delmsg" data-id="${b.msg}">امسح الرسالة</button><button class="btn sm alt g" data-a="closerep" data-id="${b.id}">تجاهل</button></div></div>`).join('') : '<p class="dim">مفيش بلاغات.</p>'}</main>` + nav('owner'); },
  profile: () => { const u = Store.user(me); return `<div class="top"><h1>حسابي</h1></div><main><form data-f="profile" class="card">${profileForm(u)}<p class="err" role="alert">${e(err)}</p><button class="btn">احفظ</button></form>
    ${u.blocked.length ? '<h2>ناس حاظرهم</h2>' + u.blocked.map(b => `<div class="row"><b class="g">${e(Store.user(b).name)}</b>${btn('فك الحظر', 'unblock', b, 'sm alt')}</div>`).join('') : ''}
    ${cloud ? `<div class="card"><b dir="ltr" style="overflow-wrap:anywhere">${e(Store.email())}</b><span class="dim">${Store.verified() ? 'الإيميل متفعّل' : 'الإيميل لسه مش متفعّل. افتح الرسالة اللي وصلتك ودوس على اللينك، وبعدها ارجع هنا.'}</span>${Store.verified() ? '' : `<div class="row"><button class="btn sm g" data-a="recheck">فعّلته</button><button class="btn sm alt g" data-a="mailagain">ابعتها تاني</button></div>`}</div>${btn('اخرج من الحساب', 'logout', '', 'alt')}` : btn('بدّل الحساب', 'logout', '', 'alt') + btn('رجّع التجربة من الأول', 'sheet', '', 'alt', 'reset')}${Store.isOwner(me) ? '' : btn('امسح حسابي', 'sheet', '', 'alt', 'delme')}
    <p class="dim">الصور: Monkinvideos من <a style="color:var(--gold)" href="https://commons.wikimedia.org/wiki/User:Monkinvideos">Wikimedia Commons</a>، برخصة <a style="color:var(--gold)" href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>، واتعدّل فيها القص والإضاءة.</p></main>` + nav('profile'); },
};
const lastFor = r => Store.messages(me, r).filter(m => !m.sys && m.by !== me).pop();
const hear = m => Headset.speak(`${Store.user(m.by).name} بيقول: ${m.text}`).catch(x => { say(x.message); render(1); });
const checkHs = async () => { ride.dev = await Headset.status(); if (stack.at(-1)[0] === 'ride') render(1); };
const found = d => d.length ? d.map(gRow).join('') : '<p class="dim">مفيش جروب بالاسم ده.</p>';
const ask = (t, s, b) => `<h2>${t}</h2><p class="dim">${s}</p>${b}`;
const SH = {
  msg: m => { const x = Store.message(m); if (!x) return ''; return `<h2>الرسالة</h2><p style="overflow-wrap:anywhere">${e(x.text)}</p>${Store.canDelete(me, m) ? btn('امسحها', 'delmsg', m, 'red') : ''}${x.by !== me ? ['إهانة أو تهديد', 'نصب', 'محتوى مش لائق', 'إعلانات مزعجة'].map(w => btn('بلّغ: ' + w, 'report', m, 'alt', w)).join('') + btn('احظر ' + e(Store.user(x.by).name), 'block', x.by, 'alt') : ''}`; },
  room: g => `<h2>غرفة جديدة</h2><form data-f="addroom" data-id="${g}" style="display:contents">${field('name', 'اسم الغرفة', '', 'مثلًا الصيانة')}<label>مين يستخدمها؟<select id="f-kind" name="kind"><option value="all">كل الأعضاء</option><option value="news">الأدمن يكتب والكل يقرا</option><option value="admins">الأدمنز بس</option></select></label><p class="err" role="alert">${e(err)}</p><button class="btn">اعملها</button></form>`,
  leave: g => ask('تخرج من الجروب؟', 'عشان ترجع هتبعت طلب جديد.', btn('اخرج', 'leave', g, 'red')),
  gno: g => ask('ترفض الجروب؟', 'الجروب وغرفه هيتمسحوا، ومش هترجع.', btn('ارفض وامسح', 'gno', g, 'red')),
  reset: () => ask('ترجّع التجربة من الأول؟', 'كل اللي كتبته هنا هيتمسح.', btn('رجّعها', 'reset', '', 'red')),
  delme: () => cloud ? `<h2>تمسح حسابك؟</h2><p class="dim">حسابك ورسايلك في الجروبات اللي إنت فيها هيتمسحوا نهائي.</p><form data-f="delme" style="display:contents">${secret('password', 'اكتب كلمة السر للتأكيد', 'current-password')}<p class="err" role="alert">${e(err)}</p><button class="btn red">امسح حسابي</button></form>` : ask('تمسح حسابك؟', 'حسابك ورسايلك هيتمسحوا نهائي.', btn('امسح حسابي', 'delme', '', 'red')),
  member: (g, u) => { const p = Store.user(u), r = Store.role(u, g), mr = Store.role(me, g); let b = ''; if (u !== me) { if (mr === 'founder') b += (r === 'member' ? btn('خليه أدمن', 'role', g, '', u + ':admin') : btn('رجّعه عضو', 'role', g, 'alt', u + ':member')) + btn('انقل له ملكية الجروب', 'role', g, 'alt', u + ':founder'); if (Store.isAdmin(me, g) && r !== 'founder' && (r === 'member' || mr === 'founder')) b += btn('شيله من الجروب', 'kick', g, 'alt', u) + btn('شيله وامنع رجوعه', 'ban', g, 'red', u); b += btn(Store.user(me).blocked.includes(u) ? 'فك الحظر' : 'احظره عندي', Store.user(me).blocked.includes(u) ? 'unblock' : 'block', u, 'alt'); } return `<div class="row">${av(p.name, u)}<div class="g"><h2>${e(p.name)}</h2><span class="dim">${e(p.bike)}، ${e(p.area)}</span></div></div>${b}`; },
};
let shown = '';
function render(keep) {
  const m = $('main'), y = keep && m ? m.scrollTop : 0, [v, a] = stack.at(-1); if (cloud) Store.watch(v === 'room' ? a : '');
  let s = ''; if (sheet) { const [k, u] = sheet[0].split(':'); s = SH[k](sheet[1], u); if (s) s = `<div class="shade" data-a="close"><div class="sheet" role="dialog" aria-modal="true">${s}${btn('إغلاق', 'close', '', 'alt')}</div></div>`; }
  const html = V[v](a) + s + (note ? `<div class="toast" role="status">${e(note)}</div>` : ''); if (keep === 'live' && html === shown) return;
  const f = document.activeElement, typed = keep === 'live' ? [...app.querySelectorAll('input[id],textarea[id],select[id]')].map(x => [x.id, x.value, x === f ? [x.selectionStart, x.selectionEnd] : null]) : [];
  shown = html; app.innerHTML = html;
  for (const [id, val, at] of typed) { const x = document.getElementById(id); if (!x) continue; if (id !== 'ride-room') x.value = val; if (at) { x.focus({ preventScroll: true }); try { x.setSelectionRange(...at); } catch (k) {} } }
  const n = $('main'); if (n) n.scrollTop = y; const c = $('#msgs'); if (c) c.scrollTop = c.scrollHeight;
}
/* New data from the server: in a chat only the messages change, so the keyboard stays open. */
function live() {
  const p = Store.phase(), was = me; me = Store.me(); const [v, a] = stack.at(-1);
  if (p === 'in') { if (was !== me || ['loading', 'finish', 'login', 'signup'].includes(v)) { stack = [['home']]; sheet = null; return render(); } }
  else { const to = { out: 'login', finish: 'finish' }[p] || 'loading'; if (to === 'login' && ['login', 'signup', 'forgot'].includes(v)) return; if (busy && to === 'loading') return; if (v !== to) { stack = [[to]]; sheet = null; return render(); } return render('live'); }
  const c = $('#msgs');
  if (v === 'room' && c && !sheet && Store.canRead(me, a) && !!$('form.bar') === Store.canWrite(me, a)) { const end = c.scrollHeight - c.scrollTop - c.clientHeight < 80, y = c.scrollTop, t = talk(a); if (c.dataset.t !== t) { c.innerHTML = t; c.dataset.t = t; c.scrollTop = end ? c.scrollHeight : y; } Store.see(me, a); shown = ''; return; }
  render('live');
}
const say = t => { note = t; clearTimeout(nt); nt = setTimeout(() => { note = ''; $('.toast')?.remove(); }, 2600); };
const go = (...v) => { err = '';  sheet = null; stack.push(v); render(); };
const A = {
  ride: () => { go('ride'); Headset.awake(true); checkHs(); }, hscheck: () => { ride.dev = null; render(1); checkHs(); },
  hstest: () => { Headset.speak('كيميت حورس معاك في الخوذة. طريق السلامة.').catch(x => { say(x.message); render(1); }); }, ridread: () => { ride.read = !ride.read; render(1); },
  ridlast: () => { const m = lastFor(ride.room); if (m) hear(m); }, quick: i => { Store.send(me, ride.room, QUICK[i]); Headset.speak('اتبعت: ' + QUICK[i]).catch(() => {}); say('اتبعت: ' + QUICK[i]); render(1); },
  login: i => { setMe(i); stack = [['home']]; render(); }, recheck: async () => { say(await Store.recheck() ? 'الإيميل اتفعّل' : 'لسه مش متفعّل'); render(1); }, mailagain: async () => { await Store.verifyMail(); say('الرسالة اتبعتت. بص في Spam كمان.'); render(1); },
  logout: async () => { if (cloud) { Headset.stop(); return Store.signOut(); } setMe(null); stack = [['login']]; sheet = null; render(); },
  go: i => go(i), back: () => { err = ''; if (stack.at(-1)[0] === 'ride') { Headset.awake(false); Headset.stop(); } if (stack.length > 1) stack.pop(); else stack = [[me ? 'home' : 'login']]; render(); }, tab: i => { err = ''; q = ''; stack = [[i]]; render(); },
  open: i => go('group', i), room: i => go('room', i), members: i => go('members', i), requests: i => go('requests', i),
  sheet: (i, x) => { err = ''; sheet = [x, i]; render(1); $('.sheet button,.sheet input')?.focus(); }, close: () => { sheet = null; render(1); },
  cancel: async i => { await Store.cancelJoin(me, i); say('الطلب اتلغى'); render(1); },
  accept: async (i, x) => { await Store.decideJoin(me, i, x, true); say('بقى عضو في الجروب'); render(1); }, reject: async (i, x) => { await Store.decideJoin(me, i, x, false); say('الطلب اترفض'); render(1); },
  gok: async (i, x) => { await Store.decideGroup(me, i, true, x); say('الجروب اشتغل'); render(1); }, gno: async i => { await Store.decideGroup(me, i, false); sheet = null; say('الجروب اترفض'); render(1); },
  delmsg: async i => { await Store.deleteMessage(me, i); sheet = null; say('الرسالة اتمسحت'); render(1); }, report: async (i, x) => { await Store.report(me, i, x); sheet = null; say('بلاغك وصل'); render(1); }, closerep: async i => { await Store.closeReport(me, i); render(1); },
  block: async i => { await Store.block(me, i, true); sheet = null; say('مش هتشوف رسايله تاني'); render(1); }, unblock: async i => { await Store.block(me, i, false); sheet = null; say('الحظر اتفك'); render(1); },
  role: async (i, x) => { const [u, r] = x.split(':'); await Store.setRole(me, i, u, r); sheet = null; say('اتغيّر'); render(1); },
  kick: async (i, x) => { await Store.kick(me, i, x); sheet = null; say('اتشال من الجروب'); render(1); }, ban: async (i, x) => { await Store.kick(me, i, x, true); sheet = null; say('اتشال ومش هيقدر يرجع'); render(1); },
  leave: async i => { await Store.leave(me, i); stack = [['groups']]; sheet = null; say('خرجت من الجروب'); render(); },
  reset: () => { Store.reset(); A.logout(); }, delme: async () => { await Store.deleteUser(me); A.logout(); },
};
const F = {
  signin: d => Store.signIn(d.email, d.password), finish: d => Store.finish(d), delme: d => Store.deleteUser(me, d.password),
  forgot: async d => { await Store.resetMail(d.email); stack.pop(); say('لو الإيميل ده ليه حساب، هتوصلك رسالة'); render(); },
  signup: d => { if (cloud) return Store.signUp(d); setMe(Store.addUser(d)); stack = [['home']]; render(); }, profile: async d => { await Store.editUser(me, d); say('اتحفظ'); render(1); },
  newgroup: async d => { const g = await Store.addGroup(me, d); stack.pop(); say('اتبعت للموافقة'); go('group', g); }, join: async (d, i) => { await Store.askJoin(me, i, d.answer); say('طلبك اتبعت'); render(1); },
  addroom: async (d, i) => { await Store.addRoom(me, i, d.name, d.kind); sheet = null; say('الغرفة اتعملت'); render(1); }, send: (d, i) => { if (!d.text.trim()) return; Store.send(me, i, d.text); render(); $('#msg').focus(); },
};
let busy = false;
const wait = async (f, bad) => { if (busy) return; busy = true; const t = setTimeout(() => app.classList.add('busy'), 250); try { await f(); } catch (x) { bad(x.message); } finally { clearTimeout(t); busy = false; app.classList.remove('busy'); if (cloud) live(); } };
app.addEventListener('click', ev => { const b = ev.target.closest('[data-a]'); if (!b || (b.classList.contains('shade') && ev.target !== b)) return; err = ''; note = ''; wait(() => A[b.dataset.a](b.dataset.id, b.dataset.x), t => { say(t); render(1); }); });
app.addEventListener('submit', ev => { ev.preventDefault(); const f = ev.target, d = Object.fromEntries(new FormData(f)); err = ''; wait(() => F[f.dataset.f](d, f.dataset.id), t => { const p = [...app.querySelectorAll('form')].find(x => x.dataset.f === f.dataset.f)?.querySelector('.err'); if (p) p.textContent = t; else { say(t); render(1); } }); });
app.addEventListener('input', ev => { if (ev.target.id === 'q') { q = ev.target.value; $('#found').innerHTML = found(Store.discover(me, q)); } });
app.addEventListener('change', ev => { if (ev.target.id === 'ride-room') { ride.room = ev.target.value; render(1); } });
/* The server connection calls this for each new message; it is read aloud only while ride mode is open. */
window.kemetIncoming = m => { if (me && ride.read && stack.at(-1)[0] === 'ride' && m.room === ride.room && m.by !== me && Store.canRead(me, m.room) && !Store.user(me).blocked.includes(m.by)) { hear(m); render(1); } };
/* Android back button: true means the app handled it. */
window.kemetBack = () => { if (sheet) { A.close(); return true; } if (stack.length > 1) { A.back(); return true; } if (me && stack[0][0] !== 'home') { A.tab('home'); return true; } return false; };
addEventListener('keydown', ev => { if (ev.key === 'Escape' && sheet) A.close(); });
if (cloud) Store.listen(live, m => window.kemetIncoming(m), t => { say(t); render('live'); });
render();
}
