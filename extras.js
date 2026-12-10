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
  // فورم بوستات الصفحة المعتمد: خلفية القالب (الجامع والفانوس والمصحف والبانر والصندوق والختم) والكلام بيترسم فوقها
  const W = 1536, H = 1024, c = document.createElement("canvas"); c.width = W; c.height = H;
  const x = c.getContext("2d");
  try { await Promise.all([document.fonts.load('60px "QuranFont"'), document.fonts.load('700 60px "Vazirmatn"'), document.fonts.load('500 60px "Vazirmatn"')]); } catch (e) {}
  const load = src => new Promise(r => { const im = new Image(); im.onload = () => r(im); im.onerror = () => r(null); im.src = src; });
  const [bg, ORN, ROS] = await Promise.all([load("img/share-tpl.webp"), load("img/share-orn.png"), load("img/share-ros.png")]);
  if (bg) x.drawImage(bg, 0, 0, W, H); else { x.fillStyle = "#f6e7c8"; x.fillRect(0, 0, W, H); }
  const CX = 948, maxW = 640;
  x.textAlign = "center"; x.direction = "rtl";
  const wrapW = (s, mw) => { const words = s.split(/\s+/), out = []; let cur = ""; words.forEach(w => { const t = cur ? cur + " " + w : w; if (x.measureText(t).width > mw && cur) { out.push(cur); cur = w; } else cur = t; }); if (cur) out.push(cur); return out; };
  // سطور متوازنة: مفيش كلمة لوحدها في آخر سطر
  const wrap = (s, mw = maxW) => { if (s.includes("\n")) return s.split("\n"); const base = wrapW(s, mw); if (base.length < 2) return base; let lo = mw * .72, hi = mw; for (let k = 0; k < 14; k++) { const mid = (lo + hi) / 2; if (wrapW(s, mid).length > base.length) lo = mid; else hi = mid; } return wrapW(s, hi); };
  const fit = (t, font, w) => { let s = parseInt(font.match(/(\d+)px/)[1]); do { x.font = font.replace(/\d+px/, s + "px"); s -= 1; } while (x.measureText(t).width > w && s > 18); };
  // العنوان جوه البانر الكحلي
  const label = o.label || o.title; fit(label, '600 40px "Vazirmatn"', 290); x.fillStyle = "#f3e3bf"; x.fillText(label, CX, 138);
  // الشرح
  let nl = [], nlh = 48; if (o.note) { x.font = '500 33px "Vazirmatn"'; nl = wrap(o.note, 580).slice(0, 4); }
  const top = 208, bottom = 728, srcH = o.src ? 78 : 0, noteH = nl.length ? nl.length * nlh + 12 : 0;
  // النص الكبير: أكبر خط يدخل
  let size = 98, lines = [];
  for (; size >= 30; size -= 2) { x.font = size + 'px "QuranFont"'; lines = wrap(o.text.replace(/[﴿﴾]/g, "").trim()); if (lines.length * size * 1.55 + srcH + noteH <= bottom - top) break; }
  const lh = size * 1.55, block = lines.length * lh, total = block + srcH + noteH;
  const vt = top + (bottom - top - total) / 2, y0 = vt + lh * .72;
  x.fillStyle = "#1b120a"; x.strokeStyle = "#1b120a"; x.lineWidth = Math.max(1, size / 42); x.lineJoin = "round";
  lines.forEach((l, i) => { x.fillText(l, CX, y0 + i * lh); x.strokeText(l, CX, y0 + i * lh); });
  // زخارف الأرابيسك على جنبين النص
  const tw = Math.max(...lines.map(l => x.measureText(l).width));
  if (ORN) { const sc = Math.max(.7, Math.min(1.05, block / 230)), ow = ORN.width * sc, oh = ORN.height * sc, ym = vt + block / 2 - 4, dx = Math.min(388, tw / 2 + 95);
    x.drawImage(ORN, CX - dx - ow / 2, ym - oh / 2, ow, oh);
    x.save(); x.translate(CX + dx, ym); x.scale(-1, 1); x.drawImage(ORN, -ow / 2, -oh / 2, ow, oh); x.restore(); }
  // المصدر بين وردتين وخطين دهبي
  let yy = vt + block;
  if (o.src) { fit(o.src, '500 31px "Vazirmatn"', 300); x.fillStyle = "#26190d"; const ys = yy + 44; x.fillText(o.src, CX, ys); const sw = x.measureText(o.src).width;
    const ry = ys - 11; if (ROS) { const rw = ROS.width * .85, rh = ROS.height * .85;
      x.drawImage(ROS, CX - sw / 2 - 18 - rw, ry - rh / 2, rw, rh); x.save(); x.translate(CX + sw / 2 + 18 + rw / 2, ry); x.scale(-1, 1); x.drawImage(ROS, -rw / 2, -rh / 2, rw, rh); x.restore();
      x.strokeStyle = "#a8782e"; x.lineWidth = 1.6; x.beginPath(); x.moveTo(CX - sw / 2 - 18 - rw + 2, ry); x.lineTo(CX - 330, ry); x.moveTo(CX + sw / 2 + 18 + rw - 2, ry); x.lineTo(CX + 330, ry); x.stroke(); }
    yy += srcH; }
  // سطور الشرح
  if (nl.length) { x.font = '500 33px "Vazirmatn"'; x.fillStyle = "#22170c"; nl.forEach((l, i) => x.fillText(l, CX, yy + 12 + 34 + i * nlh)); }
  // الدعاء جوه الصندوق الكحلي
  if (o.box) { let bs = 34, bl; do { x.font = '500 ' + bs + 'px "Vazirmatn"'; bl = wrap(o.box, 630); bs -= 2; } while (bl.length > 2 && bs > 22);
    const blh = bs * 1.6, by = 816 - (bl.length - 1) * blh / 2 + bs * .38; x.fillStyle = "#f8edd6"; bl.forEach((l, i) => x.fillText(l, CX, by + i * blh)); }
  // العلامة المائية فوق الكل، باهتة
  x.save(); x.fillStyle = "rgba(255,255,255,.13)"; x.strokeStyle = "rgba(90,60,20,.07)"; x.lineWidth = 1;
  for (let r = 0, wy = 46; wy < H + 40; wy += 112, r++) for (let k = 0, wx = (r % 2 ? 0 : 150) - 150; wx < W + 150; wx += 300, k++) {
    const t = (k + r) % 2 ? "Sada2a Garya" : "صدقة جارية";
    x.save(); x.translate(wx, wy); x.rotate(-0.2); x.font = t[0] === "S" ? '700 22px "Vazirmatn"' : '700 24px "Vazirmatn"';
    x.direction = t[0] === "S" ? "ltr" : "rtl"; x.fillText(t, 0, 0); x.strokeText(t, 0, 0); x.restore();
  }
  x.restore();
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
    b.innerHTML = '<svg class="i"><use href="#i-img"/></svg><span>صورة</span>';
    b.onclick = ev => { ev.stopPropagation(); const info = cardInfo(f.closest(".card, .dhikr")); if (info) shareCardImage(info); };
    f.parentNode.insertBefore(b, f);
  });
  document.querySelectorAll("#savedList [data-r]").forEach(f => {
    if (f.previousElementSibling && f.previousElementSibling.classList.contains("imgb")) return;
    const b = document.createElement("button"); b.className = "imgb"; b.setAttribute("aria-label", "شارك كصورة");
    b.innerHTML = '<svg class="i"><use href="#i-img"/></svg><span>صورة</span>';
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
