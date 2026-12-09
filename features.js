// ===== متابعتي اليومية + الختمة + الزكاة + الجمعة + رمضان =====
const PRAYERS5 = ["fajr", "dhuhr", "asr", "maghrib", "isha"];
const dayKey = d => d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate();
const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, 12);

// ---------- صفحات من غير زرار في القايمة ----------
function goPage(p, title) {
  document.querySelectorAll("nav button").forEach(x => x.classList.toggle("on", x.dataset.p === "more"));
  document.querySelectorAll(".page").forEach(x => x.classList.toggle("on", x.id === "p-" + p));
  $("title").textContent = title; window.scrollTo(0, 0);
}

// ---------- متابعتي اليومية ----------
const GOALS = [
  { k: "quran", t: "📖 ورد القرآن" },
  { k: "am", t: "☀️ أذكار الصباح" },
  { k: "pm", t: "🌙 أذكار المساء" },
  { k: "tasbeeh", t: "📿 ١٠٠ تسبيحة" },
  { k: "sadaqa", t: "🤲 صدقة" },
  { k: "duha", t: "🌤 صلاة الضحى" },
  { k: "qiyam", t: "🌌 قيام الليل / الوتر" }
];
function trk(d) { return store.get("trk-" + dayKey(d || new Date()), {}); }
function setTrk(k, v) { const t = trk(); t[k] = v ? 1 : 0; store.set("trk-" + dayKey(new Date()), t); }
function adhkarDone(m) {
  const done = store.get("adh-" + m + "-" + todayKey(), {});
  return ADHKAR.map((x, i) => ({ i, n: x.n, ok: x.t || x[m] })).filter(x => x.ok).every(x => (done[x.i] || 0) >= x.n);
}
function autoTicks(t) {
  if (store.get("tTotal-" + todayKey(), 0) >= store.get("tGoal", 100)) t.tasbeeh = 1;
  try { if (adhkarDone("m")) t.am = 1; if (adhkarDone("e")) t.pm = 1; } catch (e) {}
  const kh = store.get("khatma", null); if (kh && kh.last === dayKey(new Date())) t.quran = 1;
  return t;
}
function streak() {
  let n = 0, d = new Date();
  const full = x => PRAYERS5.every(k => x[k]);
  if (!full(trk(d))) d = addDays(d, -1); // النهارده لسه مخلصش
  while (full(trk(d)) && n < 999) { n++; d = addDays(d, -1); }
  return n;
}
function renderTracker() {
  const t = autoTicks(trk()); store.set("trk-" + todayKey(), t);
  const now = new Date();
  $("trkPrayers").innerHTML = PRAYERS5.map(k => {
    const due = today && today[k] <= now;
    return `<button class="pchk ${t[k] ? "on" : ""} ${due && !t[k] ? "due" : ""}" data-k="${k}"><span>${t[k] ? '<svg class="i" style="width:20px;height:20px;stroke-width:2.6"><use href="#i-check"/></svg>' : ""}</span>${NAMES[k]}</button>`;
  }).join("");
  $("trkGoals").innerHTML = GOALS.map(g => `<button class="gchk ${t[g.k] ? "on" : ""}" data-k="${g.k}">${t[g.k] ? "✅" : "⬜"} ${g.t}</button>`).join("");
  const all = PRAYERS5.length + GOALS.length, got = [...PRAYERS5, ...GOALS.map(g => g.k)].filter(k => t[k]).length;
  $("trkBar").style.width = (100 * got / all) + "%";
  $("trkCount").textContent = ar(got) + " من " + ar(all) + " هدف";
  const s = streak();
  $("trkStreak").textContent = s ? "🔥 " + ar(s) + (s > 10 ? " يوم" : s > 2 ? " أيام" : " يوم") + " متواصلة" : "ابدأ سلسلتك النهارده 🔥";
  const wk = [];
  for (let i = 6; i >= 0; i--) {
    const d = addDays(now, -i), x = trk(d), c = PRAYERS5.filter(k => x[k]).length;
    wk.push(`<div class="wd ${i === 0 ? "today" : ""}"><i style="--p:${c / 5}">${ar(c)}</i><small>${d.toLocaleDateString("ar-EG", { weekday: "short" })}</small></div>`);
  }
  $("trkWeek").innerHTML = wk.join("");
  document.querySelectorAll("#trkPrayers .pchk, #trkGoals .gchk").forEach(b => b.onclick = () => {
    const k = b.dataset.k, cur = trk()[k]; setTrk(k, !cur); vib(cur ? 10 : 40);
    if (!cur && PRAYERS5.every(p => trk()[p])) showToast("ما شاء الله 🤍 صليت الخمس صلوات النهارده");
    renderTracker();
  });
}

// ---------- الختمة ----------
function renderKhatma() {
  const kh = store.get("khatma", null), box = $("khatma");
  if (!box) return;
  if (!kh) {
    box.innerHTML = `<h2><svg class="i"><use href="#i-cal"/></svg>خطة ختم القرآن</h2><div class="note" style="margin:0 0 10px">اختار هتختم في قد إيه، وإحنا نقسّملك الورد كل يوم</div>
      <div class="khopts">${[7, 15, 30, 60].map(d => `<button class="btn ghost" data-d="${d}">${ar(d)} يوم<small>${ar(Math.ceil(604 / d))} صفحة يوميًا</small></button>`).join("")}</div>`;
    box.querySelectorAll("[data-d]").forEach(b => b.onclick = () => {
      store.set("khatma", { days: +b.dataset.d, daily: Math.ceil(604 / +b.dataset.d), pos: 1, start: dayKey(new Date()), last: "", count: store.get("khCount", 0) });
      renderKhatma();
    });
    return;
  }
  const from = kh.pos, to = Math.min(604, kh.pos + kh.daily - 1), doneToday = kh.last === dayKey(new Date());
  const [sy, ly] = kh.start.split("-").map(Number), st = new Date(sy, ly - 1, +kh.start.split("-")[2]);
  const dayN = Math.floor((new Date() - st) / 864e5) + 1, expected = Math.min(604, (dayN - (doneToday ? 0 : 1)) * kh.daily + 1);
  const behind = !doneToday && kh.pos < expected - kh.daily, pct = Math.round(100 * (kh.pos - 1) / 604);
  box.innerHTML = `<div class="kh"><div class="pr" style="--p:${pct}"><div>${ar(pct)}٪<small>من الختمة</small></div></div>
    <div class="t">${doneToday ? `<b>خلّصت ورد النهارده</b><p>ربنا يتقبل 🤍 • ختمة في ${ar(kh.days)} يوم${kh.count ? " • ختمت " + ar(kh.count) + " مرة" : ""}</p>`
      : `<b>ورد النهارده</b><p>من صفحة ${ar(from)} لـ ${ar(to)} • ختمة في ${ar(kh.days)} يوم${behind ? " • متأخر شوية" : ""}</p>
      <div class="row"><button class="btn" id="khRead">اقرأ الورد</button><button class="btn ghost" id="khDone">خلّصته</button></div>`}</div></div>
    <div class="row" style="justify-content:center;margin-top:6px"><button class="linkbtn" id="khReset">غيّر الخطة</button></div>`;
  if ($("khRead")) $("khRead").onclick = () => window.openQuranPage && openQuranPage(from);
  if ($("khDone")) $("khDone").onclick = () => {
    kh.pos = to + 1; kh.last = dayKey(new Date());
    if (kh.pos > 604) { kh.count = (kh.count || 0) + 1; store.set("khCount", kh.count); kh.pos = 1; kh.start = dayKey(addDays(new Date(), 1)); showToast("🎉 مبروك ختمت القرآن! اللهم اجعل القرآن ربيع قلوبنا"); }
    store.set("khatma", kh); setTrk("quran", 1); vib(60); renderKhatma(); renderTracker();
  };
  $("khReset").onclick = () => { if (confirmBox("تغيير الخطة هيبدأ الختمة من الأول. متأكد؟")) { store.set("khatma", null); renderKhatma(); } };
}
function confirmBox(m) { try { return window.confirm(m); } catch (e) { return true; } }

// ---------- الزكاة ----------
function calcZakat() {
  const v = id => Math.max(0, parseFloat(($(id).value || "0").replace(/[٠-٩]/g, d => "٠١٢٣٤٥٦٧٨٩".indexOf(d))) || 0);
  const g24 = v("zGoldPrice");
  const goldGrams24 = v("zG24") + v("zG21") * 21 / 24 + v("zG18") * 18 / 24;
  const total = v("zCash") + goldGrams24 * g24 + v("zSilver") + v("zTrade") + v("zOwed") - v("zDebt");
  const nisab = 85 * g24;
  const money = n => ar(Math.round(n).toLocaleString("en-US")) + " ج.م";
  store.set("zakatIn", ["zCash", "zGoldPrice", "zG24", "zG21", "zG18", "zSilver", "zTrade", "zOwed", "zDebt"].reduce((o, k) => (o[k] = $(k).value, o), {}));
  if (!g24) { $("zOut").innerHTML = `<div class="note">اكتب سعر جرام الذهب عيار ٢٤ النهارده عشان نحسب النصاب</div>`; return; }
  $("zOut").innerHTML = `<div class="time"><span>إجمالي أموالك</span><b>${money(total)}</b></div>
    <div class="time"><span>النصاب (٨٥ جرام ذهب عيار ٢٤)</span><b>${money(nisab)}</b></div>
    ${total >= nisab ? `<div class="zres">زكاتك: <b>${money(total * 0.025)}</b><small>٢٫٥٪ من الإجمالي — لو عدّت سنة هجرية كاملة على المال وهو فوق النصاب</small></div>`
      : `<div class="zres no">مالك تحت النصاب، فمفيش عليك زكاة مال دلوقتي 🤍</div>`}`;
}
function initZakat() {
  const saved = store.get("zakatIn", {});
  Object.keys(saved).forEach(k => { if ($(k)) $(k).value = saved[k]; });
  document.querySelectorAll("#p-zakat input").forEach(i => i.oninput = calcZakat);
  calcZakat();
}

// ---------- رمضان ----------
const hijriMonth = d => { try { return +new Intl.DateTimeFormat("en-u-ca-islamic-umalqura", { month: "numeric" }).format(d); } catch (e) { return 0; } };
const hijriDay = d => { try { return +new Intl.DateTimeFormat("en-u-ca-islamic-umalqura", { day: "numeric" }).format(d); } catch (e) { return 0; } };
function ramadanDays() {
  let d = new Date(), out = [];
  for (let i = 0; i < 400 && out.length < 30; i++) {
    const x = addDays(new Date(), i);
    if (hijriMonth(x) === 9) out.push(x); else if (out.length) break;
  }
  if (hijriMonth(d) === 9) { // لو إحنا في رمضان، نجيب الأيام اللي فاتت كمان
    out = []; let s = new Date(); while (hijriMonth(addDays(s, -1)) === 9) s = addDays(s, -1);
    for (let x = addDays(s, 0); hijriMonth(x) === 9; x = addDays(x, 1)) out.push(x);
  }
  return out;
}
const inRamadan = () => hijriMonth(new Date()) === 9;
function ramadanCountdown() {
  const now = new Date(), t = prayerTimes(now, loc.lat, loc.lng);
  let label, at;
  if (now < new Date(+t.fajr - 10 * 60000)) { label = "على الإمساك"; at = new Date(+t.fajr - 10 * 60000); }
  else if (now < t.maghrib) { label = "على الإفطار"; at = t.maghrib; }
  else { const tm = prayerTimes(addDays(now, 1), loc.lat, loc.lng); label = "على الإمساك"; at = new Date(+tm.fajr - 10 * 60000); }
  const s = Math.max(0, Math.floor((at - now) / 1000)), p = n => String(n).padStart(2, "0");
  return { label, at, txt: ar(p(Math.floor(s / 3600)) + ":" + p(Math.floor(s % 3600 / 60)) + ":" + p(s % 60)) };
}
function renderRamadan() {
  const days = ramadanDays();
  if (!days.length) { $("rTable").innerHTML = '<div class="note">مقدرناش نحدد مواعيد رمضان على الموبايل ده</div>'; return; }
  const first = days[0], diff = Math.ceil((first - new Date()) / 864e5);
  $("rHead").innerHTML = inRamadan() ? `<div class="name">🌙 رمضان كريم</div><div class="src">اليوم ${ar(hijriDay(new Date()))} رمضان</div>`
    : `<div class="name">🌙 فاضل على رمضان</div><div class="cd">${ar(diff)} يوم</div><div class="src">أول يوم متوقع: ${first.toLocaleDateString("ar-EG", { weekday: "long", day: "numeric", month: "long" })}</div>`;
  $("rTable").innerHTML = `<table class="imsak"><tr><th>رمضان</th><th>اليوم</th><th>الإمساك</th><th>الفجر</th><th>المغرب</th></tr>` +
    days.map((d, i) => {
      const t = prayerTimes(d, loc.lat, loc.lng), isT = dayKey(d) === dayKey(new Date());
      return `<tr class="${isT ? "on" : ""}"><td>${ar(i + 1)}</td><td>${d.toLocaleDateString("ar-EG", { weekday: "short", day: "numeric", month: "numeric" })}</td><td>${fmt(new Date(+t.fajr - 10 * 60000))}</td><td>${fmt(t.fajr)}</td><td>${fmt(t.maghrib)}</td></tr>`;
    }).join("") + "</table>";
}

// ---------- الجمعة ----------
const isFriday = () => new Date().getDay() === 5;
function renderSpecial() {
  $("friCard").style.display = isFriday() ? "" : "none";
  $("ramCard").style.display = inRamadan() ? "" : "none";
}
function openKahf() { document.querySelector('nav button[data-p="quran"]').click(); setTimeout(() => window.openQuranSura && openQuranSura(18), 300); }

// ---------- التشغيل ----------
$("friKahf").onclick = openKahf;
$("toolZakat").onclick = () => { goPage("zakat", "حاسبة الزكاة"); initZakat(); };
$("toolRamadan").onclick = () => { goPage("ramadan", "إمساكية رمضان"); renderRamadan(); };
$("ramOpen").onclick = () => $("toolRamadan").click();
$("tileWird").onclick = () => { document.querySelector('nav button[data-p="quran"]').click(); const kh = store.get("khatma", null); if (kh) setTimeout(() => openQuranPage(kh.pos), 200); };
$("tileQibla").onclick = () => goPage("qibla", "القبلة");
$("trkToggle").onclick = () => { const c = $("trkCard"); c.classList.toggle("open"); $("trkToggle").textContent = c.classList.contains("open") ? "إخفاء" : "عرض الكل"; };
$("setBtn").onclick = () => { goPage("settings", "الإعدادات"); renderTheme(); };
const GO_TITLES = { hadith: "أحاديث نبوية", dua: "الأدعية", prophets: "قصص الأنبياء", news: "آخر الأخبار", qibla: "القبلة", kids: "ركن الأطفال", zakat: "حاسبة الزكاة", ramadan: "إمساكية رمضان", settings: "الإعدادات" };
document.querySelectorAll("[data-go]").forEach(b => b.onclick = () => {
  const p = b.dataset.go; goPage(p, GO_TITLES[p]);
  if (p === "prophets") renderProphets();
  if (p === "dua") renderDua(); if (p === "news") renderNews(); if (p === "zakat") initZakat(); if (p === "ramadan") renderRamadan(); if (p === "settings") renderTheme();
});
// ---------- الوضع الليلي ----------
const mq = window.matchMedia ? matchMedia("(prefers-color-scheme: dark)") : null;
// تلقائي = فاتح من الفجر للمغرب، وليلي من المغرب للفجر (حسب مواقيت موقعك)
function isNight() {
  try {
    const now = new Date(), t = prayerTimes(now, loc.lat, loc.lng);
    const m = d => d.getHours() * 60 + d.getMinutes();
    store.set("dayWin", [m(t.fajr), m(t.maghrib)]);
    return now < t.fajr || now >= t.maghrib;
  } catch (e) { const h = new Date().getHours(); return h < 6 || h >= 18; }
}
function applyTheme() {
  const t = store.get("theme", "auto"), dark = t === "dark" || (t === "auto" && isNight());
  document.documentElement.dataset.theme = dark ? "dark" : "light";
  const m = document.querySelector('meta[name="theme-color"]'); if (m) m.content = dark ? "#0f1a2e" : "#f8f3ea";
}
function renderTheme() { const t = store.get("theme", "auto"); document.querySelectorAll("[data-theme-set]").forEach(b => b.classList.toggle("on", b.dataset.themeSet === t)); }
document.querySelectorAll("[data-theme-set]").forEach(b => b.onclick = () => { store.set("theme", b.dataset.themeSet); applyTheme(); renderTheme(); });
applyTheme();
setInterval(applyTheme, 60000);
document.addEventListener("visibilitychange", () => { if (!document.hidden) applyTheme(); });
renderTracker(); renderKhatma(); renderSpecial();
setInterval(() => {
  if (inRamadan()) { const c = ramadanCountdown(); $("ramLabel").textContent = c.label; $("ramCd").textContent = c.txt; if ($("rCd")) { $("rCdL").textContent = c.label; $("rCd").textContent = c.txt; } }
}, 1000);
document.addEventListener("visibilitychange", () => { if (!document.hidden) { renderTracker(); renderKhatma(); renderSpecial(); syncWidget(); } });
document.querySelectorAll('nav button[data-p="home"]').forEach(b => b.addEventListener("click", renderTracker));
document.querySelectorAll('nav button[data-p="quran"]').forEach(b => b.addEventListener("click", renderKhatma));
if (inRamadan()) { $("rCdBox").style.display = ""; }

// ---------- الويدجت (أندرويد) ----------
async function syncWidget() {
  try {
    window._WB = window._WB || (window.nativePlugin && nativePlugin("WidgetBridge"));
    if (!window._WB) return;
    await window._WB.save({ lat: loc.lat, lng: loc.lng });
  } catch (e) {}
}
window.syncWidget = syncWidget;
syncWidget();

// ---------- فتح الكهف من الإشعار ----------
try {
  if (NATIVE && NATIVE.LocalNotifications) NATIVE.LocalNotifications.addListener("localNotificationActionPerformed", e => {
    const x = e && e.notification && e.notification.extra;
    if (x && x.open === "kahf") openKahf();
  });
} catch (e) {}

// ---------- آخر الأخبار من صفحة «صدقة جارية» (بوستات + ريلز) ----------
// لينك الصفحة بيتقري من config.json على الموقع، فلو اتغيّر بنغيّره من غير تحديث للتطبيق
let newsCfg = null;
async function newsConfig() {
  if (newsCfg) return newsCfg;
  try {
    const r = await fetch("https://mg910195-byte.github.io/config.json?t=" + Date.now(), { cache: "no-store" });
    newsCfg = await r.json(); store.set("cfg", newsCfg);
  } catch (e) { newsCfg = store.get("cfg", null) || {}; }
  return newsCfg;
}
async function renderNews() {
  const box = $("newsFrame"), msg = $("newsMsg");
  const cfg = await newsConfig(), page = cfg.fbPage || LINKS.facebook;
  $("newsOpen").href = page;
  if (!navigator.onLine) { box.innerHTML = ""; msg.style.display = ""; msg.textContent = "آخر الأخبار محتاجة نت. اتصل بالنت وارجع هنا تاني."; return; }
  const w = Math.max(180, Math.min(500, Math.floor(box.clientWidth || 340)));
  const h = Math.max(420, Math.floor(window.innerHeight - 250));
  const key = page + "|" + w + "|" + h;
  if (box.dataset.k === key && box.firstChild) return;
  box.dataset.k = key;
  const src = "https://www.facebook.com/plugins/page.php?href=" + encodeURIComponent(page) +
    "&tabs=timeline&width=" + w + "&height=" + h + "&small_header=true&adapt_container_width=true&hide_cover=false&show_facepile=false&locale=ar_AR";
  msg.style.display = ""; msg.textContent = "بيحمّل آخر البوستات…";
  const f = document.createElement("iframe");
  f.src = src; f.width = w; f.height = h; f.title = "آخر الأخبار";
  f.setAttribute("scrolling", "yes"); f.setAttribute("frameborder", "0"); f.setAttribute("allowfullscreen", "true");
  f.setAttribute("allow", "autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share");
  f.onload = () => { msg.style.display = "none"; };
  box.innerHTML = ""; box.appendChild(f);
}

// ---------- قصص الأنبياء ----------
let prLoading = null, prKids = store.get("prKids", false);
function prScript(src) {
  return new Promise((ok, no) => { const el = document.createElement("script"); el.src = src; el.onload = ok; el.onerror = no; document.head.appendChild(el); });
}
function loadProphets() {
  if (window.PROPHETS && window.QURAN) return Promise.resolve();
  if (!prLoading) prLoading = Promise.all([window.PROPHETS ? 0 : prScript("prophets.js"), window.QURAN ? 0 : prScript("quran.js")])
    .catch(e => { prLoading = null; throw e; });
  return prLoading;
}
const prName = p => "سيدنا " + p.n + (p.n.includes("ﷺ") ? "" : " عليه السلام");
function renderProphets() {
  $("prView").style.display = "none"; $("prList").style.display = "";
  if (!window.PROPHETS || !window.QURAN) {
    $("prList").innerHTML = '<div class="card center src">بيحمّل القصص…</div>';
    loadProphets().then(renderProphets).catch(() => { $("prList").innerHTML = '<div class="card center src">حصلت مشكلة في التحميل، جرّب تاني</div>'; });
    return;
  }
  $("prList").innerHTML = '<div class="card"><div class="note" style="margin:0">قصص الأنبياء الـ٢٥ المذكورين في القرآن الكريم، من القرآن والسنة الصحيحة، ولكل قصة نسخة مبسّطة للأطفال 🧒</div></div>' +
    '<div class="card">' + PROPHETS.map((p, i) => `<button class="qrow" data-i="${i}"><span class="qn">${ar(i + 1)}</span><span class="qt"><b>${prName(p)}</b><small>${p.e}</small></span></button>`).join("") + '</div>';
  $("prList").querySelectorAll("[data-i]").forEach(b => b.onclick = () => openProphet(+b.dataset.i));
}
function openProphet(i) {
  const p = PROPHETS[i], v = $("prView");
  $("prList").style.display = "none"; v.style.display = "";
  const ayat = p.q.map(([s, a, b]) => `<div class="quote praya">${QURAN.ayat[s - 1].slice(a - 1, b).map((t, j) => t + " ﴿" + ar(a + j) + "﴾").join(" ")}</div>
    <div class="src" style="margin-bottom:10px">[سورة ${QURAN.suras[s - 1].name}: ${ar(a)}${b > a ? "–" + ar(b) : ""}]</div>`).join("");
  const body = () => prKids ? `<p>${p.k}</p>` : p.s.map(x => `<p>${x}</p>`).join("");
  v.innerHTML = `<div class="row" style="justify-content:flex-start;margin-bottom:10px"><button class="btn ghost" id="prBack">→ كل القصص</button></div>
    <div class="card"><h2>${prName(p)}</h2><div class="src" style="margin-top:0">${p.e}</div>
      <div class="seg" style="margin-top:12px"><button data-k="0" class="${prKids ? "" : "on"}">القصة</button><button data-k="1" class="${prKids ? "on" : ""}">للأطفال 🧒</button></div>
      <div id="prBody" class="prbody${prKids ? " kid" : ""}">${body()}</div></div>
    <div class="card"><h2>من القرآن الكريم</h2>${ayat}</div>
    <div class="card"><h2>دروس وعِبَر</h2><ul class="prless">${p.l.map(x => `<li>${x}</li>`).join("")}</ul></div>
    <div class="row" style="justify-content:center;gap:8px;flex-wrap:wrap"><button class="btn" id="prShare"><svg class="i"><use href="#i-share"/></svg>شارك القصة</button>${i < PROPHETS.length - 1 ? `<button class="btn ghost" id="prNext">قصة ${prName(PROPHETS[i + 1])} ←</button>` : ""}</div>`;
  $("prBack").onclick = () => { renderProphets(); window.scrollTo(0, 0); };
  v.querySelectorAll(".seg button").forEach(b => b.onclick = () => {
    prKids = b.dataset.k === "1"; store.set("prKids", prKids);
    v.querySelectorAll(".seg button").forEach(x => x.classList.toggle("on", x === b));
    $("prBody").className = "prbody" + (prKids ? " kid" : ""); $("prBody").innerHTML = body();
  });
  $("prShare").onclick = () => shareText("📜 قصة " + prName(p) + "\n\n" + (prKids ? p.k : p.s.join("\n\n")) + "\n\n✨ دروس وعِبَر:\n• " + p.l.join("\n• "), $("prShare"));
  if ($("prNext")) $("prNext").onclick = () => openProphet(i + 1);
  window.scrollTo(0, 0);
}
