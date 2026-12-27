// ===== روابط الصفحة =====
const LINKS = {
  facebook: "https://www.facebook.com/share/1KKdiRTH3G/",
  instagram: "https://www.instagram.com/sadaq_ahjariyahofficial/",
  tiktok: "https://www.tiktok.com/@sadaq.jariyah1",
  app: "https://mg910195-byte.github.io/"
};
const SIGN = "\n\n📱 من تطبيق «صلاتي وأذكاري»\n🤍 تابع صفحة «صدقة جارية» على فيسبوك:\n" + LINKS.facebook;
const NATIVE = (window.Capacitor && Capacitor.isNativePlatform && Capacitor.isNativePlatform()) ? Capacitor.Plugins : null;
// نسخة الآيفون: حد ٦٤ إشعار، والصوت أقصى ٣٠ ثانية (أول «الله أكبر الله أكبر»، والأذان كامل لما يدوس على الإشعار)
const IOS = !!(NATIVE && Capacitor.getPlatform && Capacitor.getPlatform() === "ios");
async function shareText(body, btn) {
  const text = body + SIGN;
  try {
    if (NATIVE && NATIVE.Share) { await NATIVE.Share.share({ text, dialogTitle: "مشاركة" }); return; }
    if (navigator.share) await navigator.share({ text });
    else { await navigator.clipboard.writeText(text); if (btn) btn.textContent = "اتنسخ ✓"; }
  } catch (e) {}
}

// ===== أدوات مساعدة =====
const $ = id => document.getElementById(id);
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
};
const AR_DIGITS = "٠١٢٣٤٥٦٧٨٩";
const ar = s => String(s).replace(/\d/g, d => AR_DIGITS[d]);
const todayKey = () => { const d = new Date(); return d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate(); };
const dayOfYear = () => { const d = new Date(); return Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 864e5); };
const vib = ms => { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) {} };

// ===== حساب مواقيت الصلاة (طريقة الهيئة المصرية العامة للمساحة) =====
const rad = d => d * Math.PI / 180, deg = r => r * 180 / Math.PI;
const fixA = a => { a = a - 360 * Math.floor(a / 360); return a < 0 ? a + 360 : a; };
const fixH = h => { h = h - 24 * Math.floor(h / 24); return h < 0 ? h + 24 : h; };

function julian(y, m, d) {
  if (m <= 2) { y -= 1; m += 12; }
  const A = Math.floor(y / 100), B = 2 - A + Math.floor(A / 4);
  return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + B - 1524.5;
}
function sunPos(jd) {
  const D = jd - 2451545.0;
  const g = fixA(357.529 + 0.98560028 * D), q = fixA(280.459 + 0.98564736 * D);
  const L = fixA(q + 1.915 * Math.sin(rad(g)) + 0.020 * Math.sin(rad(2 * g)));
  const e = 23.439 - 0.00000036 * D;
  const RA = deg(Math.atan2(Math.cos(rad(e)) * Math.sin(rad(L)), Math.cos(rad(L)))) / 15;
  return { decl: deg(Math.asin(Math.sin(rad(e)) * Math.sin(rad(L)))), eqt: q / 15 - fixH(RA) };
}
function prayerTimes(date, lat, lng) {
  const tz = -date.getTimezoneOffset() / 60;
  const jDate = julian(date.getFullYear(), date.getMonth() + 1, date.getDate()) - lng / (15 * 24);
  const mid = t => fixH(12 - sunPos(jDate + t).eqt);
  const angleTime = (angle, t, before) => {
    const dec = sunPos(jDate + t).decl, noon = mid(t);
    const T = deg(Math.acos((-Math.sin(rad(angle)) - Math.sin(rad(dec)) * Math.sin(rad(lat))) /
      (Math.cos(rad(dec)) * Math.cos(rad(lat))))) / 15;
    return noon + (before ? -T : T);
  };
  const asr = t => {
    const dec = sunPos(jDate + t).decl;
    const ang = -deg(Math.atan(1 / (1 + Math.tan(rad(Math.abs(lat - dec))))));
    return angleTime(ang, t);
  };
  const raw = {
    fajr: angleTime(19.5, 5 / 24, true),
    sunrise: angleTime(0.833, 6 / 24, true),
    dhuhr: mid(12 / 24),
    asr: asr(13 / 24),
    maghrib: angleTime(0.833, 18 / 24),
    isha: angleTime(17.5, 18 / 24)
  };
  const out = {};
  for (const k in raw) {
    const h = raw[k] + tz - lng / 15;
    const d = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 0, 0, 0);
    d.setTime(d.getTime() + Math.round(h * 60) * 60000);
    out[k] = d;
  }
  return out;
}

// ===== الموقع =====
const CAIRO = { lat: 30.0444, lng: 31.2357, label: "القاهرة (افتراضي)" };
let loc = store.get("loc", null) || CAIRO;
loc.label = (loc.label || "").replace("📍 ", ""); // علامة موقع واحدة بس (الأيقونة)
function askLocation(manual, silent) {
  if (!navigator.geolocation) return;
  if (!silent) $("locLabel").textContent = "بنحدد موقعك…";
  navigator.geolocation.getCurrentPosition(p => {
    const moved = loc.label === CAIRO.label || Math.abs(p.coords.latitude - loc.lat) > 0.03 || Math.abs(p.coords.longitude - loc.lng) > 0.03;
    if (silent && !moved) return; // نفس المكان: مفيش داعي نعيد حساب أي حاجة
    loc = { lat: p.coords.latitude, lng: p.coords.longitude, label: "موقعك الحالي" };
    store.set("loc", loc); renderHome(); renderQibla(); if (window.syncWidget) syncWidget(); if (typeof scheduleNative === "function") scheduleNative();
  }, () => {
    if (silent) return;
    $("locLabel").textContent = loc.label + (manual ? " — مقدرناش نوصل لموقعك، اتأكد إن الـ GPS شغال" : "");
  }, { enableHighAccuracy: false, timeout: 15000, maximumAge: 3600000 });
}

// ===== الرئيسية =====
const NAMES = { fajr: "الفجر", sunrise: "الشروق", dhuhr: "الظهر", asr: "العصر", maghrib: "المغرب", isha: "العشاء" };
const fmt = d => d.toLocaleTimeString("ar-EG", { hour: "numeric", minute: "2-digit" });
let today = null, lastDay = "";

function renderDates() {
  const now = new Date();
  let hijri = "";
  try { hijri = new Intl.DateTimeFormat("ar-EG-u-ca-islamic-umalqura", { day: "numeric", month: "long", year: "numeric" }).format(now); } catch (e) {}
  const greg = now.toLocaleDateString("ar-EG", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  $("dates").textContent = greg + (hijri ? "\n" + hijri : ""); // الميلادي فوق والهجري تحته
}
function renderHome() {
  today = prayerTimes(new Date(), loc.lat, loc.lng);
  // لما الموقع يتحدد من الـ GPS مفيش داعي نكتب «موقعك الحالي»؛ بنكتب الاسم بس لو لسه على القاهرة الافتراضية
  const gps = loc.label !== CAIRO.label;
  $("locBtn").classList.toggle("gps", gps);
  $("locLabel").textContent = gps ? "" : loc.label; if ($("locLabel2")) $("locLabel2").textContent = loc.label;
  $("times").innerHTML = Object.keys(NAMES).map(k =>
    `<div class="time" id="t-${k}"><span>${NAMES[k]}</span><b>${fmt(today[k])}</b></div>`).join("");
  const h = HADITH[dayOfYear() % HADITH.length], d = DUA[dayOfYear() % DUA.length];
  $("hadith").textContent = hadithText(h); $("hadithSrc").textContent = h.s;
  $("dua").textContent = d.t; $("duaSrc").textContent = d.s;
  renderDates(); tick();
}
function tick() {
  if (todayKey() !== lastDay) { lastDay = todayKey(); if (today) { renderHome(); return; } }
  if (!today) return;
  const now = new Date();
  const order = ["fajr", "dhuhr", "asr", "maghrib", "isha"];
  let next = order.find(k => today[k] > now), at;
  if (next) at = today[next];
  else { next = "fajr"; const t = new Date(now); t.setDate(t.getDate() + 1); at = prayerTimes(t, loc.lat, loc.lng).fajr; }
  const s = Math.max(0, Math.floor((at - now) / 1000));
  const p = n => String(n).padStart(2, "0");
  $("nextName").textContent = "صلاة " + NAMES[next]; $("nextAt").textContent = ($("locLabel").textContent ? " • " : "الأذان ") + fmt(at);
  $("nextCd").textContent = ar(p(Math.floor(s / 3600)) + ":" + p(Math.floor(s % 3600 / 60)) + ":" + p(s % 60));
  document.querySelectorAll(".time").forEach(e => e.classList.toggle("on", e.id === "t-" + next));
}

// ===== المشاركة =====
document.querySelectorAll("[data-share]").forEach(b => b.onclick = async () => {
  const k = b.dataset.share;
  shareText($(k).textContent + "\n(" + $(k + "Src").textContent + ")", b);
});

// ===== الأذكار =====
let mode = new Date().getHours() >= 12 ? "e" : "m";
function lastPrayer() {
  if (!today) return "x"; const now = new Date();
  return ["isha", "maghrib", "asr", "dhuhr", "fajr"].find(k => today[k] <= now) || "isha-y";
}
function adhKey() { return "adh-" + mode + "-" + todayKey() + (mode === "p" ? "-" + lastPrayer() : ""); }
function adhkarFor(m) {
  if (m === "p") return AFTER_PRAYER.map((x, i) => ({ i, text: x.t, n: x.n, s: x.s }));
  return ADHKAR.map((x, i) => ({ i, text: x.t || x[m], n: x.n, s: x.s })).filter(x => x.text);
}
function renderAdhkar() {
  $("segM").classList.toggle("on", mode === "m"); $("segE").classList.toggle("on", mode === "e"); $("segP").classList.toggle("on", mode === "p");
  const key = adhKey();
  const done = store.get(key, {});
  const list = adhkarFor(mode);
  $("adhkarList").innerHTML = list.map(x => {
    const left = Math.max(0, x.n - (done[x.i] || 0));
    return `<div class="card dhikr ${left ? "" : "done"}" data-i="${x.i}" data-n="${x.n}">
      <div class="quote">${x.text}</div>
      <div class="foot"><span class="src">${x.s} — ${ar(x.n)} ${x.n > 10 ? "مرة" : x.n > 2 ? "مرات" : "مرة"}</span>
      <span class="row" style="align-items:center;flex-wrap:nowrap;flex:0 0 auto"><button class="shr" data-s="${x.i}" aria-label="مشاركة">↗ مشاركة</button>
      <span class="cnt">${left ? ar(left) : "✓"}</span></span></div></div>`;
  }).join("");
  const total = list.reduce((a, x) => a + x.n, 0), got = list.reduce((a, x) => a + Math.min(x.n, done[x.i] || 0), 0);
  $("prog").style.width = (100 * got / total) + "%";
  $("adhkarList").querySelectorAll(".shr").forEach(b => b.onclick = ev => {
    ev.stopPropagation();
    const x = list.find(y => y.i === +b.dataset.s);
    shareText(x.text + "\n(" + x.s + ")", b);
  });
  $("adhkarList").querySelectorAll(".dhikr").forEach(el => el.onclick = () => {
    const i = el.dataset.i, n = +el.dataset.n, d = store.get(key, {});
    if ((d[i] || 0) >= n) return;
    d[i] = (d[i] || 0) + 1; store.set(key, d); vib(d[i] >= n ? 60 : 15);
    renderAdhkar();
  });
}
$("segM").onclick = () => { mode = "m"; renderAdhkar(); };
$("segE").onclick = () => { mode = "e"; renderAdhkar(); };
$("segP").onclick = () => { mode = "p"; renderAdhkar(); };
$("resetAdhkar").onclick = () => { store.set(adhKey(), {}); renderAdhkar(); window.scrollTo(0, 0); };

// ===== السبحة =====
let tIdx = store.get("tIdx", 0), tCount = 0;
$("tsel").innerHTML = TASBEEH.map((t, i) => `<option value="${i}">${t}</option>`).join("");
$("tsel").value = tIdx;
function renderT() {
  $("tnum").textContent = ar(tCount); $("tlabel").textContent = TASBEEH[tIdx];
  $("ttotal").textContent = ar(store.get("tTotal-" + todayKey(), 0));
}
$("tsel").onchange = e => { tIdx = +e.target.value; store.set("tIdx", tIdx); tCount = 0; renderT(); };
$("tap").onclick = () => {
  tCount++; const k = "tTotal-" + todayKey(); store.set(k, store.get(k, 0) + 1);
  vib(tCount % 33 === 0 ? 200 : 10); renderT();
};
$("treset").onclick = () => { tCount = 0; renderT(); };

// ===== القبلة =====
const KAABA = { lat: 21.4225, lng: 39.8262 };
function qiblaBearing(lat, lng) {
  const p1 = rad(lat), p2 = rad(KAABA.lat), dl = rad(KAABA.lng - lng);
  return fixA(deg(Math.atan2(Math.sin(dl), Math.cos(p1) * Math.tan(p2) - Math.sin(p1) * Math.cos(dl))));
}
let qBearing = 0, heading = null, rugAngle = null, wasOk = false;
function renderQibla() {
  qBearing = qiblaBearing(loc.lat, loc.lng);
  $("qdeg").textContent = "القبلة على " + ar(Math.round(qBearing)) + "° من الشمال — " + loc.label.replace("📍 ", "");
  updateRug();
}
// السجادة بتشاور على القبلة الحقيقية، والكعبة فوق هي قدام الموبايل.
// لف ناحية ما السجادة مايلة لحد ما تبص على الكعبة، ساعتها تبقى في اتجاه القبلة
function updateRug() {
  const target = heading === null ? qBearing : qBearing - heading;
  if (rugAngle === null) rugAngle = target;
  else { let d = ((target - rugAngle) % 360 + 540) % 360 - 180; rugAngle += d; }
  $("rug").style.transform = `rotate(${rugAngle}deg)`;
  const off = Math.abs(((rugAngle % 360) + 540) % 360 - 180);
  const ok = heading !== null && off <= 5;
  $("compass").classList.toggle("ok", ok);
  const turn = heading === null ? 0 : ((qBearing - heading) % 360 + 540) % 360 - 180;
  $("qok").textContent = ok ? "✓ انت كده في اتجاه القبلة" : heading === null ? "" : (turn > 0 ? "↻ لف يمين " : "↺ لف شمال ") + ar(Math.round(Math.abs(turn))) + "°";
  if (ok && !wasOk) vib([60, 60, 60]);
  wasOk = ok;
}
let compassOn = false;
function onHeading(h) { heading = h; updateRug(); }
function onOrient(e) {
  if (typeof e.webkitCompassHeading === "number") onHeading(e.webkitCompassHeading);
  else if (e.absolute && e.alpha !== null) onHeading(360 - e.alpha);
}
$("compassBtn").onclick = async () => {
  if (compassOn) return;
  try {
    if (typeof DeviceOrientationEvent !== "undefined" && DeviceOrientationEvent.requestPermission) {
      const r = await DeviceOrientationEvent.requestPermission(); if (r !== "granted") throw 0;
    }
    if ("ondeviceorientationabsolute" in window) window.addEventListener("deviceorientationabsolute", onOrient);
    else window.addEventListener("deviceorientation", onOrient);
    compassOn = true; $("compassBtn").textContent = "البوصلة شغالة ✓";
    $("qhint").textContent = "لف بنفسك والموبايل في إيدك ناحية ما السجادة مايلة، لحد ما تبص على الكعبة 🕋";
  } catch (e) { $("qhint").textContent = "الموبايل ده مش بيدعم البوصلة — استخدم الدرجة المكتوبة فوق"; }
};

// ===== الأطفال =====
function renderKids() {
  const got = store.get("stars", []);
  $("stars").textContent = "⭐ نجومك: " + ar(got.length) + " من " + ar(KIDS.length);
  $("kidsList").innerHTML = KIDS.map((k, i) => `<div class="kid">
    <div class="top"><span class="em">${k.e}</span>${k.title}</div>
    <div class="quote">${k.t}</div><div class="src">${k.s}</div>
    <button class="star ${got.includes(i) ? "got" : ""}" data-i="${i}">${got.includes(i) ? "⭐ حفظته!" : "حفظته؟ دوس هنا"}</button></div>`).join("");
  $("kidsList").querySelectorAll(".star").forEach(b => b.onclick = () => {
    const s = store.get("stars", []), i = +b.dataset.i;
    if (s.includes(i)) s.splice(s.indexOf(i), 1); else { s.push(i); vib(80); }
    store.set("stars", s); renderKids();
  });
}
$("pIslam").innerHTML = PILLARS.islam.map(x => `<li>${x}</li>`).join("");
$("pIman").innerHTML = PILLARS.iman.map(x => `<li>${x}</li>`).join("");

// ===== التنقل =====
const titles = { more: "المزيد", settings: "الإعدادات", home: "صلاتي وأذكاري", quran: "القرآن الكريم", adhkar: "الأذكار", tasbeeh: "السبحة", qibla: "القبلة", kids: "ركن الأطفال", hadith: "أحاديث نبوية", dua: "الأدعية", news: "آخر الأخبار" };
document.querySelectorAll("nav button").forEach(b => b.onclick = () => {
  document.querySelectorAll("nav button").forEach(x => x.classList.toggle("on", x === b));
  document.querySelectorAll(".page").forEach(p => p.classList.toggle("on", p.id === "p-" + b.dataset.p));
  $("title").textContent = titles[b.dataset.p];
  if (b.dataset.p === "adhkar") renderAdhkar();
  if (b.dataset.p === "quran" && window.openQuran) openQuran();
  window.scrollTo(0, 0);
});


// ===== الأحاديث =====
let hCat = 0;
function renderHadith() {
  $("hcats").innerHTML = HADITH_CATS.map((c, i) => `<button class="${i === hCat ? "on" : ""}" data-c="${i}">${c}</button>`).join("");
  $("hcats").querySelectorAll("button").forEach(b => b.onclick = () => { hCat = +b.dataset.c; renderHadith(); });
  const list = HADITH.filter(h => hCat === 0 || h.c === hCat);
  $("hadithList").innerHTML = list.map((h, i) => `<div class="card"><div class="quote">${hadithText(h)}</div>
    <div class="foot" style="display:flex;justify-content:space-between;align-items:center;margin-top:8px">
    <span class="src">${h.s} — ${HADITH_CATS[h.c]}</span><button class="btn ghost" data-h="${HADITH.indexOf(h)}">مشاركة</button></div></div>`).join("");
  $("hadithList").querySelectorAll("[data-h]").forEach(b => b.onclick = async () => {
    const h = HADITH[+b.dataset.h];
    shareText(hadithText(h) + "\n(" + h.s + ")", b);
  });
}
renderHadith();

// ===== الأدعية =====
function renderDua() {
  $("duaList").innerHTML = DUA.map((d, i) => `<div class="card"><div class="quote">${d.t}</div>
    <div class="foot" style="display:flex;justify-content:space-between;align-items:center;margin-top:8px">
    <span class="src">${d.s}</span><button class="btn ghost" data-d="${i}">مشاركة</button></div></div>`).join("");
  $("duaList").querySelectorAll("[data-d]").forEach(b => b.onclick = () => { const d = DUA[+b.dataset.d]; shareText("🤲 " + d.t + "\n(" + d.s + ")", b); });
}

// ===== التنبيهات: الأذان والصلاة على النبي =====
$("optAdhan").checked = store.get("optAdhan", true);
$("optAdhkar").checked = store.get("optAdhkar", true);
$("optSalawat").checked = store.get("optSalawat", true);
$("optKahf").checked = store.get("optKahf", true);
$("optFast").checked = store.get("optFast", true);
$("optDhikr").checked = store.get("optDhikr", true);
$("optAdhanSound").checked = store.get("optAdhanSound", true);
$("optAdhkarSound").checked = store.get("optAdhkarSound", true);
// تسجيل الزهراني اتشال (كان أذان فجر)، فاللي كان مختاره يتحوّل للحمداني
if (!["adhan_hamathani", "adhan_makkah"].includes(store.get("adhanVoice", ""))) store.set("adhanVoice", "adhan_hamathani");
$("adhanVoice").value = store.get("adhanVoice", "adhan_hamathani");
["optAdhan", "optAdhkar", "optSalawat", "optKahf", "optFast", "optDhikr", "optAdhanSound", "optAdhkarSound"].forEach(id => $(id).onchange = e => store.set(id, e.target.checked));
$("adhanVoice").onchange = e => store.set("adhanVoice", e.target.value);
// أذكار كل ساعة (بالترتيب) — الصوت بيشتغل لو ملف الصوت موجود، وإلا إشعار مكتوب بس
const HOURLY_DHIKR = [
  { k: "subhan", t: "سبحان الله" }, { k: "hamd", t: "الحمد لله" }, { k: "akbar", t: "الله أكبر" },
  { k: "tahlil", t: "لا إله إلا الله" }, { k: "hawqala", t: "لا حول ولا قوة إلا بالله العلي العظيم" }, { k: "istighfar", t: "أستغفر الله", b: "﴿وَاسْتَغْفِرُوا اللَّهَ إِنَّ اللَّهَ غَفُورٌ رَحِيمٌ﴾ 🤍" }
];

let goMode = "p";
// إشعار على الموبايل (بيظهر حتى لو التطبيق في الخلفية)
async function notify(title, body, tag) {
  if (NATIVE) return;
  try {
    if (!("Notification" in window) || Notification.permission !== "granted") return;
    const reg = navigator.serviceWorker && await navigator.serviceWorker.getRegistration();
    const opt = { body, tag, icon: "icon-192.png", badge: "icon-192.png", lang: "ar", dir: "rtl", vibrate: [200, 100, 200] };
    if (reg) reg.showNotification(title, opt); else new Notification(title, opt);
  } catch (e) {}
}
async function renderNotifBtn() {
  const b = $("notifBtn"); if (!b) return;
  if (NATIVE && NATIVE.LocalNotifications) {
    try {
      const p = await NATIVE.LocalNotifications.checkPermissions();
      let exact = "granted";
      if (NATIVE.LocalNotifications.checkExactNotificationSetting) exact = (await NATIVE.LocalNotifications.checkExactNotificationSetting()).exact_alarm;
      b.style.display = (p.display === "granted" && exact === "granted") ? "none" : "";
      b.textContent = p.display !== "granted" ? "شغّل الإشعارات" : "اسمح بالمواعيد الدقيقة عشان الإشعار ييجي في وقته";
    } catch (e) {}
    return;
  }
  const p = ("Notification" in window) ? Notification.permission : "unsupported";
  b.style.display = p === "granted" ? "none" : "";
  b.textContent = p === "denied" ? "الإشعارات مقفولة من إعدادات الموبايل" : "شغّل الإشعارات";
}
$("notifBtn").onclick = async () => {
  if (NATIVE && NATIVE.LocalNotifications) {
    const LN = NATIVE.LocalNotifications;
    try {
      const p = await LN.requestPermissions();
      if (p.display === "granted" && LN.checkExactNotificationSetting) {
        const e = await LN.checkExactNotificationSetting();
        if (e.exact_alarm !== "granted") await LN.changeExactNotificationSetting();
      }
    } catch (e) {}
    await scheduleNative(); renderNotifBtn(); return;
  }
  try { if ("Notification" in window) await Notification.requestPermission(); } catch (e) {}
  renderNotifBtn();
  notify("صلاتي وأذكاري 🤍", "الإشعارات اشتغلت ✓ هنفكرك بكل صلاة وبالصلاة على النبي ﷺ كل ساعة", "test");
};

// ===== التذكير الصوتي (أندرويد): على صوت المنبّه بمستوى بتختاره =====
// الإضافات بتاعتنا بتيجي من Capacitor.Plugins (مفيش registerPlugin في التطبيق من غير bundler)
function nativePlugin(name) {
  try {
    if (!NATIVE || !window.Capacitor) return null;
    if (Capacitor.isPluginAvailable && !Capacitor.isPluginAvailable(name)) return null;
    if (Capacitor.Plugins && Capacitor.Plugins[name]) return Capacitor.Plugins[name];
    if (typeof Capacitor.registerPlugin === "function") return Capacitor.registerPlugin(name);
  } catch (e) {}
  return null;
}
const VOICE = nativePlugin("VoiceAlarm");
function renderVoice() {
  if (!VOICE || !$("voiceBox")) return;
  $("voiceBox").style.display = "";
  const v = store.get("voiceVol", 90);
  $("voiceVol").value = v; $("voiceVolLbl").textContent = ar(v) + "٪";
  $("optRespect").checked = store.get("respectSilent", true);
}
function pushVoiceOptions() { if (VOICE) return VOICE.setOptions({ volume: store.get("voiceVol", 90), respectSilent: store.get("respectSilent", true) }).catch(() => {}); }
if (VOICE) {
  renderVoice(); pushVoiceOptions();
  $("voiceVol").oninput = e => { $("voiceVolLbl").textContent = ar(e.target.value) + "٪"; };
  $("voiceVol").onchange = e => { store.set("voiceVol", +e.target.value); pushVoiceOptions(); };
  $("optRespect").onchange = e => { store.set("respectSilent", e.target.checked); pushVoiceOptions(); };
  $("voiceTest").onclick = async () => { await pushVoiceOptions(); VOICE.test({ sound: "salawat_voice" }).catch(() => {}); };
  $("adhanBox").style.display = "";
  $("adhanTest").onclick = async () => { await pushVoiceOptions(); VOICE.test({ sound: $("adhanVoice").value }).catch(() => {}); };
  $("adhanStop").onclick = () => VOICE.stop().catch(() => {});
  $("fajrTest").onclick = async () => { await pushVoiceOptions(); VOICE.test({ sound: "adhan_fajr" }).catch(() => {}); };
  $("duaTest").onclick = async () => { await pushVoiceOptions(); VOICE.test({ sound: "dua_adhan" }).catch(() => {}); };
  $("adhkarVoiceBox").style.display = "";
  $("amTest").onclick = async () => { await pushVoiceOptions(); VOICE.test({ sound: "adhkar_am" }).catch(() => {}); };
  $("pmTest").onclick = async () => { await pushVoiceOptions(); VOICE.test({ sound: "adhkar_pm" }).catch(() => {}); };
  $("amStop").onclick = () => VOICE.stop().catch(() => {});
  // تقرير آخر خطأ (لو حصل)
  if (VOICE.lastCrash) VOICE.lastCrash().then(r => {
    if (!r || !r.text) return;
    $("crashBox").style.display = ""; $("crashText").textContent = r.text;
    $("crashCopy").onclick = () => { try { navigator.clipboard.writeText(r.text); showToast("اتنسخ ✓"); } catch (e) {} };
    $("crashClear").onclick = () => { VOICE.clearCrash().catch(() => {}); $("crashBox").style.display = "none"; };
  }).catch(() => {});
}

// ===== الآيفون: نختار أقرب الإشعارات (iOS بيقبل ٦٤ بس) ونحط صوت الأذان =====
const IOS_MAX = 60;
function iosNotifs(list, now) {
  const order = ["fajr", "dhuhr", "asr", "maghrib", "isha"];
  const rep = [], dated = [];
  list.forEach(n => {
    if (n.id >= 9100 && n.id < 9200) return; // ذكر الساعة ونص: مش بيكفي في حد الآيفون
    if (n.id === 8000) return;               // تذكير التجديد بنحسبه تحت
    if (n.id >= 1000 && n.id < 1300) {        // مواعيد الصلاة
      const k = order[(n.id - 1000) % 10] || "dhuhr";
      n.sound = k === "fajr" ? "adhan_fajr_ios.wav" : "adhan_hamathani_ios.wav";
      n.extra = Object.assign({}, n.extra, { adhan: k });
    }
    (n.schedule && n.schedule.on ? rep : dated).push(n);
  });
  dated.sort((x, y) => +new Date(x.schedule.at) - +new Date(y.schedule.at));
  const keep = dated.slice(0, Math.max(0, IOS_MAX - rep.length - 1));
  if (keep.length) {
    const last = new Date(keep[keep.length - 1].schedule.at);
    const renew = new Date(last.getFullYear(), last.getMonth(), last.getDate() - 1, 20, 0);
    if (renew > now) keep.push({ id: 8000, title: "📅 افتح صلاتي وأذكاري", body: "افتح التطبيق عشان مواعيد الصلاة والأذان تتجدد 🤍", schedule: { at: renew } });
  }
  return rep.concat(keep);
}
// لما يدوس على إشعار الأذان: التطبيق يكمّل الأذان كامل وبعده دعاء الأذان
let iosAdhanAudio = null;
function iosPlayAdhan(k) {
  try {
    if (iosAdhanAudio) { iosAdhanAudio.pause(); iosAdhanAudio = null; }
    const a = new Audio("audio/" + (k === "fajr" ? "adhan_fajr" : "adhan_hamathani") + ".m4a");
    iosAdhanAudio = a;
    a.onended = () => { const d = new Audio("audio/dua_adhan.m4a"); iosAdhanAudio = d; d.play().catch(() => {}); };
    a.play().catch(() => {});
    showToast("🕌 حان الآن موعد صلاة " + (NAMES[k] || "") + " — دوس هنا لإيقاف الأذان");
    $("toast").onclick = () => { if (iosAdhanAudio) iosAdhanAudio.pause(); iosAdhanAudio = null; $("toast").classList.remove("on"); };
  } catch (e) {}
}
if (IOS && NATIVE.LocalNotifications) try {
  NATIVE.LocalNotifications.addListener("localNotificationActionPerformed", e => {
    const x = e && e.notification && e.notification.extra;
    if (x && x.adhan) iosPlayAdhan(x.adhan);
  });
  // لو التطبيق مفتوح وقت الأذان: يشتغل الأذان كامل على طول
  NATIVE.LocalNotifications.addListener("localNotificationReceived", n => {
    const x = n && n.extra;
    if (x && x.adhan && !document.hidden) iosPlayAdhan(x.adhan);
  });
} catch (e) {}

// ===== إشعارات التطبيق الحقيقي (بتوصل حتى والتطبيق مقفول) =====
const DAYS_AHEAD = 30;
const FAJR_DHIKR_AFTER = 60 * 60000; // إشعار «سبحان الله وبحمده عدد خلقه» بعد الفجر بساعة
const FAJR_DHIKR = { title: "🌅 ٤ كلمات بس.. قولهم ٣ مرات", body: "سبحان الله وبحمده، عدد خلقه، ورضا نفسه، وزنة عرشه، ومداد كلماته 🤍 (رواه مسلم)" };
const ADHKAR_AFTER = 45 * 60000; // أذكار الصباح بعد الفجر بـ ٤٥ دقيقة، والمساء بعد العصر بـ ٤٥ دقيقة
const SALAWAT_FROM = 8, SALAWAT_TO = 22; // تذكير الصلاة على النبي من ٨ الصبح لـ ١٠ بالليل بس
let scheduling = false;
async function scheduleNative() {
  if (!NATIVE || !NATIVE.LocalNotifications || scheduling) return;
  const LN = NATIVE.LocalNotifications; scheduling = true;
  try {
    if ((await LN.checkPermissions()).display !== "granted") return;
    try {
      await LN.createChannel({ id: "prayers", name: "مواعيد الصلاة", importance: 5, vibration: true, visibility: 1 });
      await LN.createChannel({ id: "reminders", name: "الأذكار والصلاة على النبي ﷺ", importance: 4, vibration: true, visibility: 1 });
      try { await LN.deleteChannel({ id: "salawat" }); } catch (e) {}
      await LN.createChannel({ id: "salawat_voice", name: "الصلاة على النبي ﷺ", importance: 4, vibration: true, visibility: 1, sound: "salawat_voice.wav" });
    } catch (e) {}
    const pend = await LN.getPending();
    if (pend.notifications.length) await LN.cancel({ notifications: pend.notifications.map(n => ({ id: n.id })) });
    const list = [], now = new Date(), order = ["fajr", "dhuhr", "asr", "maghrib", "isha"];
    for (let d = 0; d < DAYS_AHEAD; d++) {
      const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() + d, 12);
      const t = prayerTimes(day, loc.lat, loc.lng);
      if ($("optAdhan").checked && !(VOICE && $("optAdhanSound").checked)) order.forEach((k, i) => {
        if (t[k] > now) list.push({ id: 1000 + d * 10 + i, title: "🕌 حان الآن موعد صلاة " + NAMES[k],
          body: "قوموا إلى صلاتكم يرحمكم الله 🤍", channelId: "prayers", schedule: { at: t[k], allowWhileIdle: true } });
      });
      if ($("optKahf").checked && day.getDay() === 5) {
        const k = new Date(day.getFullYear(), day.getMonth(), day.getDate(), 9, 30);
        if (k > now) list.push({ id: 7000 + d, title: "🕌 جمعة مباركة", body: "متنساش تقرأ سورة الكهف النهارده 🤍 اضغط هنا تفتحها",
          channelId: "reminders", extra: { open: "kahf" }, schedule: { at: k, allowWhileIdle: true } });
      }
      // تذكير بالصيام المستحب: الساعة ٩ بالليل في الليلة اللي قبله
      if ($("optFast").checked && window.fastReason) {
        const nx = new Date(day.getFullYear(), day.getMonth(), day.getDate() + 1, 12), why = fastReason(nx);
        const at = new Date(day.getFullYear(), day.getMonth(), day.getDate(), 21, 0);
        if (why && at > now) list.push({ id: 7500 + d, title: "🌙 بكره " + why.t, body: why.f + " — انوي الصيام وتسحّر 🤍", channelId: "reminders", schedule: { at, allowWhileIdle: true } });
      }
      if ($("optAdhkar").checked && !(VOICE && $("optAdhkarSound").checked)) {
        const am = new Date(+t.fajr + ADHKAR_AFTER), pm = new Date(+t.asr + ADHKAR_AFTER);
        if (am > now) list.push({ id: 3000 + d * 2, title: "☀️ أذكار الصباح", body: "متنساش أذكار الصباح.. حصّن يومك 🤍", channelId: "reminders", schedule: { at: am, allowWhileIdle: true } });
        const fd = new Date(+t.fajr + FAJR_DHIKR_AFTER);
        if (fd > now) list.push({ id: 3500 + d, title: FAJR_DHIKR.title, body: FAJR_DHIKR.body, channelId: "reminders", schedule: { at: fd, allowWhileIdle: true } });
        if (pm > now) list.push({ id: 3001 + d * 2, title: "🌙 أذكار المساء", body: "متنساش أذكار المساء 🤍", channelId: "reminders", schedule: { at: pm, allowWhileIdle: true } });
      }
    }
    // تذكير قبل ما المواعيد تخلص: لو حد مفتحش التطبيق شهر، نفكّره يفتحه عشان تتجدد
    if ($("optAdhan").checked || $("optAdhkar").checked) {
      const renew = new Date(now.getFullYear(), now.getMonth(), now.getDate() + DAYS_AHEAD - 3, 20, 0);
      list.push({ id: 8000, title: "📅 افتح صلاتي وأذكاري", body: "افتح التطبيق مرة عشان مواعيد الصلاة تتجدد للشهر الجاي 🤍",
        channelId: "reminders", schedule: { at: renew, allowWhileIdle: true } });
    }
    if (VOICE) {
      // الصلاة على النبي ﷺ بصوت على صوت المنبّه (مش مربوط بصوت الإشعارات)
      try { await LN.deleteChannel({ id: "salawat_voice" }); } catch (e) {}
      const items = [], adhanAt = [];
      // الأذان بالصوت (أذان الحرم المكي)
      if ($("optAdhan").checked && $("optAdhanSound").checked) for (let d = 0; d < DAYS_AHEAD; d++) {
        const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() + d, 12), t = prayerTimes(day, loc.lat, loc.lng);
        order.forEach(k => { if (t[k] > now) { const snd = k === "fajr" ? "adhan_fajr" : $("adhanVoice").value; adhanAt.push(+t[k]); items.push({ at: +t[k], sound: snd,
          title: "🕌 حان الآن موعد أذان " + NAMES[k], body: "قوموا إلى صلاتكم يرحمكم الله 🤍" });
          // دعاء النبي ﷺ بعد الأذان: بيشتغل من التطبيق نفسه على طول بعد ما الأذان يخلص (VoicePlayer)
          } });
      }
      // أذكار الصباح والمساء بالصوت
      const adhkarAt = [];
      if ($("optAdhkar").checked && $("optAdhkarSound").checked) for (let d = 0; d < DAYS_AHEAD; d++) {
        const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() + d, 12), t = prayerTimes(day, loc.lat, loc.lng);
        const am = +t.fajr + ADHKAR_AFTER, pm = +t.asr + ADHKAR_AFTER;
        if (am > +now) { adhkarAt.push(am); items.push({ at: am, sound: "adhkar_am", title: "☀️ أذكار الصباح", body: "حصّن يومك بأذكار الصباح 🤍 افتح التطبيق وكمّلها" }); }
        const fd = +t.fajr + FAJR_DHIKR_AFTER;
        if (fd > +now) { adhkarAt.push(fd); items.push({ at: fd, sound: "fajr_dhikr", title: FAJR_DHIKR.title, body: FAJR_DHIKR.body }); }
        if (pm > +now) { adhkarAt.push(pm); items.push({ at: pm, sound: "adhkar_pm", title: "🌙 أذكار المساء", body: "متنساش أذكار المساء 🤍 افتح التطبيق وكمّلها" }); }
      }
      // منشغّلش تذكير وقت الأذان (٦ دقايق بعده) ولا وقت أذكار الصباح والمساء (دقيقتين بعدها)
      const nearAdhan = at => adhanAt.some(a => at >= a - 60000 && at < a + 6 * 60000) || adhkarAt.some(a => at >= a - 60000 && at < a + 2 * 60000);
      if ($("optSalawat").checked) for (let d = 0; d < DAYS_AHEAD; d++) for (let h = SALAWAT_FROM; h <= SALAWAT_TO; h++) {
        const at = new Date(now.getFullYear(), now.getMonth(), now.getDate() + d, h, 0, 0);
        if (at > now && !nearAdhan(+at)) items.push({ at: +at, sound: "salawat_voice", title: "💚 صلِّ على النبي ﷺ", body: "اللهم صلِّ وسلم على سيدنا محمد ﷺ" });
      }
      if ($("optDhikr").checked) for (let d = 0; d < DAYS_AHEAD; d++) for (let h = SALAWAT_FROM; h <= SALAWAT_TO; h++) {
        const at = new Date(now.getFullYear(), now.getMonth(), now.getDate() + d, h, 30, 0), x = HOURLY_DHIKR[(h - SALAWAT_FROM) % HOURLY_DHIKR.length];
        if (at > now && !nearAdhan(+at)) items.push({ at: +at, sound: "dhikr_" + x.k, title: "📿 " + x.t, body: x.b || ("قول معايا: " + x.t + " 🤍") });
      }
      try { await VOICE.setSchedule({ items }); } catch (e) {}
    } else if ($("optSalawat").checked) for (let h = SALAWAT_FROM; h <= SALAWAT_TO; h++) list.push({ id: 9000 + h, title: "💚 صلِّ على النبي ﷺ", body: "اللهم صلِّ وسلم على سيدنا محمد ﷺ",
      channelId: "salawat_voice", sound: "salawat_voice.wav", schedule: { on: { hour: h, minute: 0 }, allowWhileIdle: true } });
    if (!VOICE && $("optDhikr").checked) for (let h = SALAWAT_FROM; h <= SALAWAT_TO; h++) { const x = HOURLY_DHIKR[(h - SALAWAT_FROM) % HOURLY_DHIKR.length];
      list.push({ id: 9100 + h, title: "📿 " + x.t, body: "قول معايا: " + x.t + " 🤍", channelId: "reminders", schedule: { on: { hour: h, minute: 30 }, allowWhileIdle: true } }); }
    if (IOS) list = iosNotifs(list, now);
    if (list.length) await LN.schedule({ notifications: list });
  } catch (e) { console.log("schedule error", e); }
  finally { scheduling = false; }
}
if (NATIVE) {
  $("notifNote").textContent = "الإشعارات بتوصلك في مواعيدها حتى والتطبيق مقفول. افتح التطبيق مرة كل شهر عشان المواعيد تتجدد.";
  ["optAdhan", "optAdhkar", "optSalawat", "optKahf", "optFast", "optDhikr", "optAdhanSound", "adhanVoice", "optAdhkarSound"].forEach(id => $(id).addEventListener("change", scheduleNative));
  document.addEventListener("visibilitychange", () => { if (!document.hidden) { scheduleNative(); renderNotifBtn(); } });
  setTimeout(async () => {
    try {
      const LN = NATIVE.LocalNotifications;
      if ((await LN.checkPermissions()).display !== "granted") await LN.requestPermissions();
      // أول مرة بس: لو المواعيد الدقيقة مقفولة، نفتح الإعداد بتاعها عشان الإشعار ييجي في وقته بالظبط
      if ((await LN.checkPermissions()).display === "granted" && LN.checkExactNotificationSetting && !store.get("askedExact", false)) {
        const e = await LN.checkExactNotificationSetting();
        if (e.exact_alarm !== "granted") {
          store.set("askedExact", true);
          showToast("فعّل «المنبهات والتذكيرات» عشان إشعار الصلاة ييجي في وقته بالظبط");
          setTimeout(() => LN.changeExactNotificationSetting().catch(() => {}), 2500);
        }
      }
    } catch (e) {}
    scheduleNative(); renderNotifBtn();
  }, 1500);
}
renderNotifBtn();
function showAlert(icon, sub, title, btn, m) {
  notify(icon + " " + sub + " " + title, title === "أذكار الصباح" || title === "أذكار المساء" ? "افتح التطبيق واقرأ " + title : "قوموا إلى صلاتكم", "alert-" + title);
  $("mIcon").textContent = icon; $("mSub").textContent = sub; $("adhanName").textContent = title;
  $("mGo").textContent = btn; goMode = m; $("aDua").style.display = m === "p" ? "" : "none";
  $("adhanModal").classList.add("on"); vib([300, 150, 300]);
}
$("stopAdhan").onclick = () => $("adhanModal").classList.remove("on");
$("mGo").onclick = () => { $("adhanModal").classList.remove("on"); mode = goMode; document.querySelector('nav button[data-p="adhkar"]').click(); };

function fireOnce(id) {
  const fired = store.get("fired", {}); if (fired[id]) return false;
  fired[id] = 1; store.set("fired", Object.fromEntries(Object.entries(fired).slice(-30))); return true;
}
function checkAlerts() {
  if (!today) return;
  const now = new Date(), day = todayKey(), win = (t) => now - t >= 0 && now - t < 120000;
  if ($("optAdhan").checked) ["fajr", "dhuhr", "asr", "maghrib", "isha"].forEach(k => {
    if (win(today[k]) && fireOnce(day + "-" + k)) showAlert("🕌", "حان الآن موعد", "صلاة " + NAMES[k], "🤲 أذكار بعد الصلاة", "p");
  });
  if ($("optAdhkar").checked) {
    const m = new Date(+today.fajr + ADHKAR_AFTER), e = new Date(+today.asr + ADHKAR_AFTER);
    if (win(m) && fireOnce(day + "-am")) showAlert("☀️", "متنساش", "أذكار الصباح", "☀️ افتح أذكار الصباح", "m");
    if (win(e) && fireOnce(day + "-pm")) showAlert("🌙", "متنساش", "أذكار المساء", "🌙 افتح أذكار المساء", "e");
  }
}
let toastTimer;
function showToast(t) {
  $("toast").textContent = t; $("toast").classList.add("on");
  clearTimeout(toastTimer); toastTimer = setTimeout(() => $("toast").classList.remove("on"), 8000);
}
$("toast").onclick = () => $("toast").classList.remove("on");
let lastSalawat = Date.now();
function checkSalawat() {
  if (!$("optSalawat").checked) return;
  const hr = new Date().getHours(); if (hr < SALAWAT_FROM || hr > SALAWAT_TO) return;
  if (Date.now() - lastSalawat >= 60 * 60000) { lastSalawat = Date.now(); notify("💚 صلِّ على النبي ﷺ", "اللهم صلِّ وسلم على سيدنا محمد ﷺ", "salawat"); showToast("اللهم صلِّ وسلم على سيدنا محمد ﷺ"); vib(80); }
}
function checkDhikr() {
  if (NATIVE || !$("optDhikr").checked) return;
  const n = new Date(), h = n.getHours(); if (h < SALAWAT_FROM || h > SALAWAT_TO || n.getMinutes() !== 30) return;
  if (!fireOnce(todayKey() + "-dh" + h)) return;
  const x = HOURLY_DHIKR[(h - SALAWAT_FROM) % HOURLY_DHIKR.length];
  notify("📿 " + x.t, "قول معايا: " + x.t + " 🤍", "dhikr"); showToast("📿 " + x.t); vib(80);
}
setInterval(() => { checkAlerts(); checkSalawat(); checkDhikr(); }, 5000);

// ===== تابعنا =====
$("fbBtn").href = LINKS.facebook; $("igBtn").href = LINKS.instagram; $("ttBtn").href = LINKS.tiktok;
$("shareApp").onclick = () => shareText("🤍 حمّل تطبيق «صلاتي وأذكاري»: مواقيت الصلاة، الأذكار، الأحاديث، السبحة والقبلة — مجاني وبدون إعلانات\n" + LINKS.app, $("shareApp"));

// ===== التشغيل =====
$("locBtn").onclick = () => askLocation(true);
$("locBtn2").onclick = () => askLocation(true);
renderHome(); renderAdhkar(); renderT(); renderQibla(); renderKids();
setInterval(tick, 1000);
if (!store.get("askedLoc", false)) { store.set("askedLoc", true); askLocation(false); }
// تحديث الموقع تلقائي: كل ما التطبيق يتفتح (بحد أقصى مرة كل ساعة) لو الإذن متاح، من غير ما نسأل تاني لو اترفض
async function autoLocation() {
  if (!navigator.geolocation) return;
  let st = "prompt";
  try { st = (await navigator.permissions.query({ name: "geolocation" })).state; } catch (e) {}
  if (st === "denied" || (st === "prompt" && loc.label !== CAIRO.label)) return;
  // لو الإذن متاح: كل ساعة بالكتير. لو لسه على القاهرة الافتراضية ومحتاجين نسأل: مرة في اليوم بس عشان منزهقش المستخدم
  if (Date.now() - store.get("locAt", 0) < (st === "granted" ? 3600000 : 86400000)) return;
  store.set("locAt", Date.now());
  askLocation(false, true);
}
setTimeout(autoLocation, 3000);
document.addEventListener("visibilitychange", () => { if (!document.hidden) autoLocation(); });
if (!NATIVE && "serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});


// إشعارات Firebase: الجهاز بيتسجّل علشان توصله الرسايل اللي بتتبعت لكل المستخدمين
(async function initPush() {
  const PN = NATIVE && NATIVE.PushNotifications;
  if (!PN || IOS) return;
  try {
    await PN.createChannel({ id: "general", name: "رسائل صلاتي وأذكاري", description: "تذكيرات ورسائل لكل المستخدمين", importance: 4, visibility: 1, vibration: true });
    // لو التطبيق مفتوح: نعرض الرسالة كإشعار عادي
    PN.addListener("pushNotificationReceived", async (n) => {
      try {
        const LN = NATIVE.LocalNotifications;
        if (LN) await LN.schedule({ notifications: [{ id: Math.floor(Math.random() * 100000) + 900000, title: n.title || "صلاتي وأذكاري", body: n.body || "", channelId: "general" }] });
      } catch (e) {}
    });
    await PN.register();
  } catch (e) {}
})();
