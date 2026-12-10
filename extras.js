// ===== إضافات (ديسمبر 2026): مشاركة كصورة + التقويم والمناسبات + إحصائياتي =====

// ---------- التاريخ الهجري ----------
function hparts(d) {
  try {
    const p = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura", { day: "numeric", month: "numeric", year: "numeric" }).formatToParts(d);
    const g = t => +((p.find(x => x.type === t) || {}).value || "0").replace(/\D/g, "");
    return { d: g("day"), m: g("month"), y: g("year") };
  } catch (e) { return { d: 0, m: 0, y: 0 }; }
}
const H_MONTHS = ["محرم", "صفر", "ربيع الأول", "ربيع الآخر", "جمادى الأولى", "جمادى الآخرة", "رجب", "شعبان", "رمضان", "شوال", "ذو القعدة", "ذو الحجة"];
const dayAt = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, 12);

// ---------- أيام الصيام المستحبة ----------
const FADL = {
  arafa: "صيام يوم عرفة يكفّر السنة اللي قبله واللي بعده (مسلم)",
  ashura: "صيام عاشوراء يكفّر السنة اللي قبله (مسلم)",
  tasua: "قال ﷺ: «لئن بقيت إلى قابل لأصومن التاسع» (مسلم)",
  white: "صيام ثلاثة أيام من كل شهر صيام الدهر كله (البخاري ومسلم)",
  monthu: "تُعرض الأعمال يوم الإثنين والخميس، فأحب أن يُعرض عملي وأنا صائم (الترمذي)",
  dhul: "ما من أيام العمل الصالح فيها أحب إلى الله من هذه الأيام العشر (البخاري)",
  shawwal: "من صام رمضان ثم أتبعه ستًا من شوال كان كصيام الدهر (مسلم)"
};
// بيرجع سبب الصيام المستحب لليوم ده (أو null)
function fastReason(d) {
  const h = hparts(d), wd = d.getDay();
  if (!h.m) return null;
  if (h.m === 9) return null;                                   // رمضان فرض
  if (h.m === 10 && h.d === 1) return null;                     // عيد الفطر
  if (h.m === 12 && h.d >= 10 && h.d <= 13) return null;        // العيد وأيام التشريق
  if (h.m === 12 && h.d === 9) return { k: "arafa", t: "يوم عرفة", f: FADL.arafa };
  if (h.m === 1 && h.d === 10) return { k: "ashura", t: "يوم عاشوراء", f: FADL.ashura };
  if (h.m === 1 && h.d === 9) return { k: "tasua", t: "يوم تاسوعاء", f: FADL.tasua };
  if (h.m === 12 && h.d >= 1 && h.d <= 8) return { k: "dhul", t: "من العشر الأوائل من ذي الحجة", f: FADL.dhul };
  if (h.d >= 13 && h.d <= 15) return { k: "white", t: "من الأيام البيض (" + ar(h.d) + " " + H_MONTHS[h.m - 1] + ")", f: FADL.white };
  if (h.m === 10 && h.d === 2) return { k: "shawwal", t: "أول أيام الست من شوال", f: FADL.shawwal };
  if (wd === 1) return { k: "monthu", t: "صيام الإثنين", f: FADL.monthu };
  if (wd === 4) return { k: "monthu", t: "صيام الخميس", f: FADL.monthu };
  return null;
}
window.fastReason = fastReason;

// ---------- المناسبات ----------
const OCC = [
  { m: 1, d: 1, t: "بداية العام الهجري", f: "عام هجري جديد، اسأل الله فيه البركة والقبول" },
  { m: 1, d: 9, t: "يوم تاسوعاء", f: FADL.tasua, fast: 1 },
  { m: 1, d: 10, t: "يوم عاشوراء", f: FADL.ashura, fast: 1 },
  { m: 7, d: 1, t: "بداية شهر رجب", f: "من الأشهر الحُرُم، فأكثر فيه من الطاعات" },
  { m: 8, d: 1, t: "بداية شهر شعبان", f: "كان النبي ﷺ يصوم شعبان إلا قليلًا (البخاري ومسلم)" },
  { m: 9, d: 1, t: "أول أيام رمضان", f: "من صام رمضان إيمانًا واحتسابًا غُفر له ما تقدم من ذنبه (البخاري ومسلم)" },
  { m: 9, d: 21, t: "العشر الأواخر من رمضان", f: "التمسوا ليلة القدر في الوتر من العشر الأواخر (البخاري)" },
  { m: 10, d: 1, t: "عيد الفطر", f: "تقبّل الله منا ومنكم 🤍" },
  { m: 10, d: 2, t: "الست من شوال", f: FADL.shawwal, fast: 1 },
  { m: 12, d: 1, t: "العشر الأوائل من ذي الحجة", f: FADL.dhul, fast: 1 },
  { m: 12, d: 9, t: "يوم عرفة", f: FADL.arafa, fast: 1 },
  { m: 12, d: 10, t: "عيد الأضحى", f: "تقبّل الله منا ومنكم 🤍" }
];
function upcoming(days) {
  const out = [], now = new Date();
  for (let i = 0; i < days; i++) {
    const d = dayAt(now, i), h = hparts(d);
    OCC.filter(o => o.m === h.m && o.d === h.d).forEach(o => out.push({ ...o, date: d, i, h }));
    if (h.d === 13 && h.m !== 9 && h.m !== 12) out.push({ t: "الأيام البيض (" + H_MONTHS[h.m - 1] + ")", f: FADL.white, fast: 1, date: d, i, h, white: 1 });
  }
  return out;
}
const daysLeft = n => n === 0 ? "النهارده" : n === 1 ? "بكره" : "باقي " + ar(n) + (n > 10 ? " يوم" : n > 2 ? " أيام" : " يوم");
const gDate = d => d.toLocaleDateString("ar-EG", { weekday: "long", day: "numeric", month: "long" });

function renderOccCard() {
  const box = $("occCard"), now = new Date(), why = fastReason(now), tom = fastReason(dayAt(now, 1));
  const nx = upcoming(120)[0];
  let html;
  if (why) html = `<span class="oi">🌙</span><span class="ot"><small>النهارده يُستحب الصيام</small><b>${why.t}</b><em>${why.f}</em></span>`;
  else if (tom) html = `<span class="oi">🌙</span><span class="ot"><small>بكره يُستحب الصيام</small><b>${tom.t}</b><em>${tom.f}</em></span>`;
  else if (nx) html = `<span class="oi">📅</span><span class="ot"><small>المناسبة الجاية · ${daysLeft(nx.i)}</small><b>${nx.t}</b><em>${nx.f}</em></span>`;
  else { box.style.display = "none"; return; }
  box.innerHTML = html + '<svg class="i chev"><use href="#i-chev"/></svg>';
}
function renderCal() {
  const now = new Date(), h = hparts(now);
  $("calToday").textContent = gDate(now) + "\n" + ar(h.d) + " " + H_MONTHS[h.m - 1] + " " + ar(h.y) + " هـ";
  const list = upcoming(365).filter((x, i, a) => !x.white || a.findIndex(y => y.white) === i || x.i < 120);
  const week = `<div class="card calweek"><b>🌙 كل إثنين وخميس</b><div class="note">${FADL.monthu}</div></div>`;
  $("calList").innerHTML = week + list.map(x => `<div class="card calrow ${x.fast ? "fast" : ""}">
      <div class="cd1"><b>${ar(x.h.d)}</b><small>${H_MONTHS[x.h.m - 1]}</small></div>
      <div class="cd2"><b>${x.t}</b><small>${gDate(x.date)} · ${daysLeft(x.i)}</small><em>${x.f}</em></div>
      ${x.fast ? '<span class="ftag">صيام</span>' : ""}</div>`).join("");
}

// ---------- إحصائياتي ----------
let stMonth = 0;
function monthDays(off) {
  const now = new Date(), first = new Date(now.getFullYear(), now.getMonth() - off, 1, 12);
  const last = off === 0 ? now.getDate() : new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  return Array.from({ length: last }, (_, i) => new Date(first.getFullYear(), first.getMonth(), i + 1, 12));
}
const tsbOf = d => store.get("tTotal-" + dayKey(d), 0);
function renderStats() {
  const names = [0, 1, 2].map(o => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - o); return d.toLocaleDateString("ar-EG", { month: "long" }); });
  $("stMonths").innerHTML = names.map((n, i) => `<button class="${i === stMonth ? "on" : ""}" data-m="${i}">${n}</button>`).join("");
  $("stMonths").querySelectorAll("button").forEach(b => b.onclick = () => { stMonth = +b.dataset.m; renderStats(); });
  const days = monthDays(stMonth), T = days.map(d => trk(d));
  const prayers = T.reduce((s, t) => s + PRAYERS5.filter(k => t[k]).length, 0);
  const full = T.filter(t => PRAYERS5.every(k => t[k])).length;
  const cnt = k => T.filter(t => t[k]).length;
  const tsb = days.reduce((s, d) => s + tsbOf(d), 0);
  let best = 0, run = 0; T.forEach(t => { run = PRAYERS5.every(k => t[k]) ? run + 1 : 0; best = Math.max(best, run); });
  const first = days[0].getDay(); // الأحد = ٠
  const cells = Array(first).fill('<i class="e"></i>').concat(T.map((t, i) => { const c = PRAYERS5.filter(k => t[k]).length; return `<i style="--p:${c / 5}" title="${ar(i + 1)}">${ar(i + 1)}</i>`; }));
  $("stBox").innerHTML = `
    <div class="stbig"><b>${ar(prayers)}</b><span>صلاة اتعلّمت من ${ar(days.length * 5)}</span><div class="wbar"><i style="width:${Math.round(100 * prayers / (days.length * 5))}%"></i></div></div>
    <div class="tstats st6">
      <div><b>${ar(full)}</b><span>يوم صلواته كاملة</span></div>
      <div><b>${ar(best)}</b><span>أطول سلسلة</span></div>
      <div><b>${ar(cnt("am"))}</b><span>يوم أذكار الصباح</span></div>
      <div><b>${ar(cnt("pm"))}</b><span>يوم أذكار المساء</span></div>
      <div><b>${ar(tsb)}</b><span>تسبيحة</span></div>
      <div><b>${ar(cnt("quran"))}</b><span>يوم ورد القرآن</span></div>
      <div><b>${ar(cnt("qiyam"))}</b><span>ليلة قيام / وتر</span></div>
      <div><b>${ar(cnt("sadaqa"))}</b><span>يوم صدقة</span></div>
      <div><b>${ar(cnt("duha"))}</b><span>يوم ضحى</span></div>
    </div>
    <h2 style="margin-top:14px">الصلوات يوم بيوم</h2>
    <div class="heat"><small>ح</small><small>ن</small><small>ث</small><small>ر</small><small>خ</small><small>ج</small><small>س</small>${cells.join("")}</div>
    <div class="note center">كل ما اللون يغمق، كل ما صلواتك في اليوم ده كانت أكمل</div>`;
  // الشارات (آخر ٩٠ يوم)
  const all = Array.from({ length: 90 }, (_, i) => dayAt(new Date(), -i)), A = all.map(d => trk(d));
  let r = 0, bestAll = 0; A.slice().reverse().forEach(t => { r = PRAYERS5.every(k => t[k]) ? r + 1 : 0; bestAll = Math.max(bestAll, r); });
  let ra = 0, adhRun = 0; A.slice().reverse().forEach(t => { ra = t.am && t.pm ? ra + 1 : 0; adhRun = Math.max(adhRun, ra); });
  const maxTsb = Math.max(0, ...all.map(tsbOf)), monthTsb = monthDays(0).reduce((s, d) => s + tsbOf(d), 0);
  const kh = store.get("khatma", null);
  const B = [
    ["🕌", "أول يوم كامل", "صلّيت الخمس صلوات في يوم", bestAll >= 1],
    ["🔥", "أسبوع كامل", "٧ أيام صلواتك كاملة ورا بعض", bestAll >= 7],
    ["🌟", "شهر كامل", "٣٠ يوم صلواتك كاملة ورا بعض", bestAll >= 30],
    ["☀️", "محافظ على الأذكار", "أذكار الصباح والمساء ٧ أيام ورا بعض", adhRun >= 7],
    ["📿", "ألف تسبيحة", "١٠٠٠ تسبيحة في يوم واحد", maxTsb >= 1000],
    ["💎", "عشرة آلاف", "١٠٬٠٠٠ تسبيحة في الشهر ده", monthTsb >= 10000],
    ["🌌", "قائم الليل", "١٠ ليالي قيام أو وتر", A.filter(t => t.qiyam).length >= 10],
    ["📖", "ختمة", "ختمت القرآن مرة", !!(kh && kh.count >= 1)]
  ];
  $("stBadges").innerHTML = B.map(([e, t, d, ok]) => `<div class="badge ${ok ? "on" : ""}"><span>${e}</span><b>${t}</b><small>${d}</small></div>`).join("");
}

// ---------- مشاركة كصورة ----------
async function shareCardImage(o) {
  // فورم بوستات الصفحة: منظر الجامع والفانوس والمصحف على الشمال، والكلام على اليمين فوق السما
  const W = 1536, H = 1024, c = document.createElement("canvas"); c.width = W; c.height = H;
  const x = c.getContext("2d");
  try { await Promise.all([document.fonts.load('60px "QuranFont"'), document.fonts.load('700 60px "Vazirmatn"')]); } catch (e) {}
  const bg = await new Promise(r => { const im = new Image(); im.onload = () => r(im); im.onerror = () => r(null); im.src = "img/share-bg.webp"; });
  if (bg) x.drawImage(bg, 0, 0, W, H); else { x.fillStyle = "#f6e7c8"; x.fillRect(0, 0, W, H); }
  const g = x.createLinearGradient(W, 0, 520, 0); g.addColorStop(0, "rgba(255,244,222,.55)"); g.addColorStop(.75, "rgba(255,244,222,.38)"); g.addColorStop(1, "rgba(255,244,222,0)");
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  const BROWN = "#3a2614", GOLD = "#a87a34", CX = 1010, maxW = 700;
  x.textAlign = "center"; x.direction = "rtl";
  // العلامة المائية: «صدقة جارية» صغيرة باهتة متكررة
  // علامة الصفحة المائية: «صدقة جارية» بالعربي و Sada2a Garya بالتبادل
  x.save(); x.fillStyle = "rgba(255,255,255,.11)"; x.strokeStyle = "rgba(90,60,20,.06)"; x.lineWidth = 1;
  for (let r = 0, yy = 46; yy < H + 40; yy += 112, r++) for (let k = 0, xx = (r % 2 ? 0 : 150) - 150; xx < W + 150; xx += 300, k++) {
    const t = (k + r) % 2 ? "Sada2a Garya" : "صدقة جارية";
    x.save(); x.translate(xx, yy); x.rotate(-0.2); x.font = t[0] === "S" ? '700 22px "Vazirmatn"' : '700 24px "Vazirmatn"';
    x.direction = t[0] === "S" ? "ltr" : "rtl"; x.fillText(t, 0, 0); x.strokeText(t, 0, 0); x.restore();
  }
  x.restore(); x.direction = "rtl";
  const star = (cx, cy, r) => { x.beginPath(); for (let i = 0; i < 16; i++) { const a = Math.PI / 8 * i - Math.PI / 2, rr = i % 2 ? r * .55 : r; x.lineTo(cx + rr * Math.cos(a), cy + rr * Math.sin(a)); } x.closePath(); x.fill(); };
  const orn = (y, w) => { x.strokeStyle = GOLD; x.lineWidth = 2; x.beginPath(); x.moveTo(CX - w, y); x.lineTo(CX - 26, y); x.moveTo(CX + 26, y); x.lineTo(CX + w, y); x.stroke(); x.fillStyle = GOLD; star(CX, y, 11); star(CX - 20, y, 5); star(CX + 20, y, 5); };
  const rr = (X, Y, w, h, r) => { x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + w, Y, X + w, Y + h, r); x.arcTo(X + w, Y + h, X, Y + h, r); x.arcTo(X, Y + h, X, Y, r); x.arcTo(X, Y, X + w, Y, r); x.closePath(); };
  // العنوان في بانر كحلي بحد دهبي
  x.font = '700 38px "Vazirmatn"'; const lw = x.measureText(o.label || o.title).width + 90;
  rr(CX - lw / 2, 92, lw, 70, 12); x.fillStyle = "rgba(20,30,46,.94)"; x.fill(); x.strokeStyle = "#c9a15c"; x.lineWidth = 3; x.stroke();
  x.fillStyle = "#f6e6c4"; x.fillText(o.label || o.title, CX, 140);
  x.fillStyle = GOLD; [CX - lw / 2 - 26, CX + lw / 2 + 26].forEach(xx => { star(xx, 127, 12); star(xx + (xx < CX ? -22 : 22), 127, 5); });
  orn(190, 380);
  // النص الكبير: أكبر خط يدخل
  const hasBox = !!o.box, noteH = o.note ? 150 : 0, bottom = (hasBox ? 700 : 800) - noteH, top = 225;
  let size = 86, lines = [];
  const wrapW = (s, mw) => { const words = s.split(/\s+/), out = []; let cur = ""; words.forEach(w => { const t = cur ? cur + " " + w : w; if (x.measureText(t).width > mw && cur) { out.push(cur); cur = w; } else cur = t; }); if (cur) out.push(cur); return out; };
  // سطور متوازنة: أضيق عرض بيدّي نفس عدد السطور (مفيش كلمة لوحدها في الآخر)
  const wrap = (s, mw = maxW) => { const base = wrapW(s, mw); if (base.length < 2) return base; let lo = mw * .45, hi = mw; for (let k = 0; k < 14; k++) { const mid = (lo + hi) / 2; if (wrapW(s, mid).length > base.length) lo = mid; else hi = mid; } return wrapW(s, hi); };
  const srcH = o.src ? 90 : 0;
  for (; size >= 30; size -= 2) { x.font = size + 'px "QuranFont"'; lines = wrap(o.text); if (lines.length * size * 1.7 + srcH <= bottom - top) break; }
  const lh = size * 1.7, block = lines.length * lh, y0 = top + (bottom - top - block - srcH) / 2 + lh * .72;
  x.fillStyle = BROWN; x.shadowColor = "rgba(255,240,210,.9)"; x.shadowBlur = 12;
  lines.forEach((l, i) => x.fillText(l, CX, y0 + i * lh)); x.shadowBlur = 0;
  // زخارف على الجنبين
  x.fillStyle = GOLD; const ym = y0 - lh * .72 + block / 2;
  [CX - maxW / 2 - 50, CX + maxW / 2 + 50].forEach(xx => { star(xx, ym, 16); star(xx, ym - 34, 6); star(xx, ym + 34, 6); });
  if (o.src) { const ys = y0 + (lines.length - 1) * lh + size * .8 + 36; x.fillStyle = BROWN; x.font = '600 30px "Vazirmatn"'; x.fillText(o.src, CX, ys); const tw = x.measureText(o.src).width; x.fillStyle = GOLD; star(CX - tw / 2 - 26, ys - 10, 9); star(CX + tw / 2 + 26, ys - 10, 9);
    x.strokeStyle = GOLD; x.lineWidth = 1.5; x.beginPath(); x.moveTo(CX - tw / 2 - 46, ys - 10); x.lineTo(CX - 340, ys - 10); x.moveTo(CX + tw / 2 + 46, ys - 10); x.lineTo(CX + 340, ys - 10); x.stroke(); }
  // سطر الشرح (لبوستات الصفحة)
  if (o.note) { x.font = '600 30px "Vazirmatn"'; x.fillStyle = "#4a3420"; const nl = wrap(o.note); const ny = bottom + 40; nl.slice(0, 3).forEach((l, i) => x.fillText(l, CX, ny + i * 44)); }
  // الصندوق الكحلي
  if (hasBox) {
    x.font = '600 32px "Vazirmatn"'; const bl = wrap(o.box, 680), bh = bl.length * 50 + 40, bw = Math.max(...bl.map(l => x.measureText(l).width)) + 90, by = 790;
    rr(CX - bw / 2, by, bw, bh, 22); x.fillStyle = "rgba(20,30,46,.94)"; x.fill(); x.strokeStyle = "#c9a15c"; x.lineWidth = 3; x.stroke();
    x.fillStyle = "#fbf1de"; bl.forEach((l, i) => x.fillText(l, CX, by + 54 + i * 50));
  }
  // ختم «صدقة جارية» في الركن
  const SX = 1408, SY = 912, SR = 92;
  const sg = x.createRadialGradient(SX - 20, SY - 25, 10, SX, SY, SR); sg.addColorStop(0, "#3a3020"); sg.addColorStop(1, "#1b1710");
  x.beginPath(); x.arc(SX, SY, SR, 0, Math.PI * 2); x.fillStyle = sg; x.fill();
  x.lineWidth = 5; x.strokeStyle = "#d4ad62"; x.stroke();
  x.beginPath(); x.arc(SX, SY, SR - 10, 0, Math.PI * 2); x.lineWidth = 1.5; x.stroke();
  x.fillStyle = "#e2bd72"; x.font = '800 44px "Vazirmatn"'; x.fillText("صدقة", SX, SY - 6); x.fillText("جارية", SX, SY + 44);
  star(SX, SY - 58, 7); star(SX, SY + 72, 6);
  const caption = o.text + (o.src ? "\n(" + o.src + ")" : "") + SIGN;
  const data = c.toDataURL("image/png");
  try {
    if (NATIVE && NATIVE.ImageShare) { await NATIVE.ImageShare.share({ data, text: caption }); return; }
    const blob = await (await fetch(data)).blob(), file = new File([blob], "salati.png", { type: "image/png" });
    if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], text: caption }); return; }
    const a = document.createElement("a"); a.href = data; a.download = "صدقة-جارية.png"; document.body.appendChild(a); a.click(); a.remove();
  } catch (e) {}
}
window.shareCardImage = shareCardImage;

// زرار «صورة» جنب كل علامة حفظ
const BOX = "اللهم أنزل علينا من خيرك ورحمتك ورزقك، وافتح لنا أبوابًا لا نحتسبها 💛";
function withLabel(o) {
  const L = /آية/.test(o.title) ? "قال الله تعالى:" : /حديث/.test(o.title) ? "قال رسول الله ﷺ:" : /دعاء/.test(o.title) ? "دعاء" : "ذِكر";
  const text = L.startsWith("قال رسول") ? o.text.replace(/^\s*قال رسول الله ﷺ\s*:\s*/, "") : o.text;
  return { ...o, text, label: L, box: BOX };
}
function cardInfo(card) {
  const q = card.querySelector(".quote"); if (!q) return null;
  let t = q.textContent.trim(), src = ((card.querySelector(".src") || {}).textContent || "").trim();
  let title = "ذِكر";
  if (card.closest("#hadithList")) title = "حديث نبوي";
  else if (card.closest("#duaList")) title = "دعاء";
  else if (card.closest("#savedList")) { const k = src.split(" — ")[0]; title = k === "آية" ? "آية من القرآن" : k === "حديث" ? "حديث نبوي" : k === "دعاء" ? "دعاء" : "ذِكر"; src = src.split(" — ").slice(1).join(" — ") || src; }
  else if (q.id === "ayah") title = "آية اليوم";
  else if (q.id === "hadith") title = "حديث اليوم";
  else if (q.id === "dua") title = "دعاء اليوم";
  src = src.split(" — ")[0].replace(/^[\s(]+|[\s)]+$/g, "");
  return withLabel({ title, text: t, src });
}
function addImgButtons() {
  document.querySelectorAll(".favb:not([data-r])").forEach(f => {
    if (f.previousElementSibling && f.previousElementSibling.classList.contains("imgb")) return;
    if (f.id === "qsFav" || f.closest("#qSheet")) return;
    const b = document.createElement("button"); b.className = "imgb"; b.setAttribute("aria-label", "شارك كصورة");
    b.innerHTML = '<svg class="i"><use href="#i-img"/></svg>';
    b.onclick = ev => { ev.stopPropagation(); const info = cardInfo(f.closest(".card, .dhikr")); if (info) shareCardImage(info); };
    f.parentNode.insertBefore(b, f);
  });
  document.querySelectorAll("#savedList [data-r]").forEach(f => {
    if (f.previousElementSibling && f.previousElementSibling.classList.contains("imgb")) return;
    const b = document.createElement("button"); b.className = "imgb"; b.setAttribute("aria-label", "شارك كصورة");
    b.innerHTML = '<svg class="i"><use href="#i-img"/></svg>';
    b.onclick = ev => { ev.stopPropagation(); const info = cardInfo(f.closest(".card")); if (info) shareCardImage(info); };
    f.parentNode.insertBefore(b, f);
  });
}
let imgT = null;
new MutationObserver(() => { clearTimeout(imgT); imgT = setTimeout(addImgButtons, 60); }).observe(document.querySelector("main"), { childList: true, subtree: true });
addImgButtons();
// المصحف: زرار «شارك الآية كصورة»
(function () {
  const row = $("qsFav").parentNode, b = document.createElement("button");
  b.className = "btn ghost qsfav"; b.innerHTML = '<svg class="i"><use href="#i-img"/></svg><span>شارك الآية كصورة</span>';
  b.onclick = () => { const Q = window.QURAN, s = +$("qSheet").dataset.s, a = +$("qSheet").dataset.a; if (!Q || !s) return; shareCardImage(withLabel({ title: "آية من القرآن", text: "﴿" + Q.ayat[s - 1][a - 1] + "﴾", src: "سورة " + Q.suras[s - 1].name + " - الآية " + ar(a) })); };
  row.appendChild(b);
})();

// ---------- ربط الصفحات ----------
const PT_TITLES_EXTRA = { cal: "التقويم والمناسبات", stats: "إحصائياتي" };
const _showPage = window.showPage;
window.showPage = function (p, navOn) {
  _showPage(p, navOn);
  if (PT_TITLES_EXTRA[p]) $("title").textContent = PT_TITLES_EXTRA[p];
  if (p === "cal") renderCal();
  if (p === "stats") renderStats();
};
document.querySelectorAll('[data-nav="cal"],[data-nav="stats"]').forEach(b => b.onclick = () => showPage(b.dataset.nav, "more"));
$("occCard").onclick = () => showPage("cal", "more");
renderOccCard();

// ---------- تقييم التطبيق ----------
(function () {
  const PLAY = "https://play.google.com/store/apps/details?id=com.sadaqajariya.salati";
  // عدد الأيام اللي فتح فيها التطبيق
  const days = store.get("useDays", []), k = dayKey(new Date());
  if (!days.includes(k)) { days.push(k); store.set("useDays", days.slice(-60)); }
  async function ask() {
    if (NATIVE && NATIVE.AppReview) { try { await NATIVE.AppReview.request(); } catch (e) {} }
  }
  // بنطلب التقييم في لحظة حلوة (بعد ما يخلّص الأذكار أو يوصل هدف السبحة)، بعد ٥ أيام استخدام، ومرة كل شهرين بالكتير
  function maybeAsk() {
    const last = store.get("reviewAsked", 0), n = store.get("reviewCount", 0);
    if (store.get("useDays", []).length < 5 || n >= 3 || Date.now() - last < 60 * 864e5) return;
    store.set("reviewAsked", Date.now()); store.set("reviewCount", n + 1);
    setTimeout(ask, 2800);
  }
  window.maybeAskReview = maybeAsk;
  new MutationObserver(ms => { if (ms.some(m => [...m.addedNodes].some(x => x.id === "adhDone"))) maybeAsk(); }).observe(document.body, { childList: true });
  const tg = document.querySelector(".tgoal");
  if (tg) new MutationObserver(() => { if (tg.classList.contains("done")) maybeAsk(); }).observe(tg, { attributes: true, attributeFilter: ["class"] });
  // صف «قيّم التطبيق» في المزيد: بيفتح صفحة التطبيق على Play على طول
  $("rateRow").onclick = () => { const a = document.createElement("a"); a.href = PLAY; a.target = "_blank"; a.rel = "noopener"; document.body.appendChild(a); a.click(); a.remove(); };
})();
