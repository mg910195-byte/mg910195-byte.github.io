// ===== التصميم الجديد (ديسمبر 2026): شاشة المواقيت، المحفوظات، أزرار الرئيسية =====
(function () {
  titles.saved = "المحفوظات"; titles.times = "مواقيت الصلاة";
  // آية اليوم
  function renderAyah() {
    const A = window.AYAT_DAY || []; if (!A.length) return;
    const x = A[dayOfYear() % A.length];
    $("ayah").textContent = "﴿" + x.t + "﴾";
    $("ayahSrc").textContent = x.s.replace(/\d+/g, d => ar(d));
  }
  renderAyah();
  const PT_TITLES = { tasbeeh: "التسبيح", times: "مواقيت الصلاة", wird: "ورد اليوم" };

  // صفحة من غير زرار في الشريط (الرئيسية تفضل منورة تحت)
  window.showPage = function (p, navOn) {
    document.querySelectorAll("nav button").forEach(x => x.classList.toggle("on", x.dataset.p === (navOn || "home")));
    document.querySelectorAll(".page").forEach(x => x.classList.toggle("on", x.id === "p-" + p));
    $("title").textContent = PT_TITLES[p] || titles[p] || "";
    if (p === "times") renderTimesPage();
    if (p === "wird") renderWird();
    window.scrollTo(0, 0);
  };

  // ---- شاشة مواقيت الصلاة ----
  const ORDER = ["fajr", "sunrise", "dhuhr", "asr", "maghrib", "isha"];
  function nextKey() {
    if (!today) return "";
    const now = new Date();
    return ["fajr", "dhuhr", "asr", "maghrib", "isha"].find(k => today[k] > now) || "fajr";
  }
  function renderTimesPage() {
    if (!today) return;
    $("dates2").textContent = $("dates").textContent;
    $("ptLoc").textContent = loc.label;
    const nk = nextKey();
    $("ptList").innerHTML = ORDER.map(k => {
      const t = fmt(today[k]);
      return `<div class="ptrow ${k === nk ? "on" : ""}" data-k="${k}"><span class="pti pi-${k}"></span><span class="ptn">${NAMES[k]}</span><b class="ptt">${t}</b></div>`;
    }).join("");
    if (window.renderTracker) renderTracker();
  }
  window.renderTimesPage = renderTimesPage;
  document.querySelector(".hero").addEventListener("click", e => { if (!e.target.closest("#locBtn")) showPage("times"); });
  $("timesBar").addEventListener("click", () => showPage("times"));

  // ---- أزرار الرئيسية ----
  $("tileAm").onclick = () => { mode = "m"; document.querySelector('nav button[data-p="adhkar"]').click(); };
  $("tileTsb").onclick = () => showPage("tasbeeh");

  // ---- المحفوظات ----
  const getFavs = () => store.get("favs", []);
  const setFavs = f => store.set("favs", f);
  const isFav = t => getFavs().some(x => x.t === t);
  function toggleFav(t, s, kind) {
    let f = getFavs();
    if (f.some(x => x.t === t)) f = f.filter(x => x.t !== t);
    else f.unshift({ t, s, k: kind, d: Date.now() });
    setFavs(f); return f.some(x => x.t === t);
  }
  window.toggleFav = toggleFav;
  const favIcon = '<svg class="i"><use href="#i-bookmark"/></svg>';

  // حديث ودعاء اليوم
  function syncDayFavs() {
    document.querySelectorAll("[data-fav]").forEach(b => b.classList.toggle("on", isFav($(b.dataset.fav).textContent)));
  }
  document.querySelectorAll("[data-fav]").forEach(b => b.onclick = () => {
    const k = b.dataset.fav;
    b.classList.toggle("on", toggleFav($(k).textContent, $(k + "Src").textContent, k === "dua" ? "دعاء" : k === "ayah" ? "آية" : "حديث"));
  });
  new MutationObserver(syncDayFavs).observe($("hadith"), { childList: true, characterData: true, subtree: true });
  syncDayFavs();

  // الأذكار: علامة حفظ على كل ذِكر
  function addDhikrFavs() {
    document.querySelectorAll("#adhkarList .dhikr").forEach(c => {
      if (c.querySelector(".favb")) return;
      const t = c.querySelector(".quote").textContent, s = (c.querySelector(".src") || {}).textContent || "";
      const b = document.createElement("button");
      b.className = "favb" + (isFav(t) ? " on" : ""); b.setAttribute("aria-label", "حفظ"); b.innerHTML = favIcon;
      b.onclick = ev => { ev.stopPropagation(); b.classList.toggle("on", toggleFav(t, s.split(" — ")[0], "ذكر")); };
      const row = c.querySelector(".foot .row"); if (row) row.prepend(b);
    });
  }
  new MutationObserver(addDhikrFavs).observe($("adhkarList"), { childList: true });

  function renderSaved() {
    const f = getFavs();
    $("savedList").innerHTML = f.length ? f.map((x, i) => `<div class="card saved"><div class="quote">${x.t}</div>
      <div class="foot"><span class="src">${x.k ? x.k + " — " : ""}${x.s || ""}</span><span class="row"><button class="shr" data-i="${i}">↗ مشاركة</button><button class="favb on" data-r="${i}" aria-label="شيل من المحفوظات">${favIcon}</button></span></div></div>`).join("")
      : `<div class="card center empty"><span class="emi"><svg class="i"><use href="#i-bookmark"/></svg></span><b>مفيش محفوظات لسه</b><div class="note">دوس على علامة الحفظ جنب أي ذِكر أو حديث أو دعاء، وهتلاقيه هنا.</div></div>`;
    $("savedList").querySelectorAll("[data-i]").forEach(b => b.onclick = () => { const x = f[+b.dataset.i]; shareText(x.t + "\n(" + (x.s || "") + ")", b); });
    $("savedList").querySelectorAll("[data-r]").forEach(b => b.onclick = () => { const x = f[+b.dataset.r]; toggleFav(x.t); renderSaved(); syncDayFavs(); });
  }
  window.renderSaved = renderSaved;

  // التاريخ تحت العنوان في الرئيسية بس (زي التصميم)
  const syncHome = () => document.body.classList.toggle("onhome", $("p-home").classList.contains("on"));
  new MutationObserver(syncHome).observe($("p-home"), { attributes: true, attributeFilter: ["class"] });
  syncHome();
  document.querySelector('nav button[data-p="saved"]').addEventListener("click", renderSaved);
})();
// المزيد: صفوف + زرار المحفوظات، والقرآن: متابعة القراءة والسبحة
document.querySelectorAll("[data-nav]").forEach(b => b.onclick = () => document.querySelector('nav button[data-p="' + b.dataset.nav + '"]').click());
$("qBanGo").onclick = () => $("tileWird").click();
$("qTsb").onclick = () => showPage("tasbeeh");
// ===== السبحة: حلقة الدورة (٣٣) + الدورات + أذكار مقترحة =====
(function () {
  const FADL = ["يسبّح مائة تسبيحة فتُكتب له ألف حسنة", "من قالها مائة مرة حُطّت خطاياه ولو كانت مثل زبد البحر", "كلمتان خفيفتان على اللسان، ثقيلتان في الميزان، حبيبتان إلى الرحمن", "كان النبي ﷺ يُكثر أن يقولها في ركوعه وسجوده", "الحمد لله تملأ الميزان", "أفضل الذكر لا إله إلا الله", "من الباقيات الصالحات", "أستغفر الله وأتوب إليه", "كنز من كنوز الجنة", "من صلى عليّ صلاة صلى الله عليه بها عشرًا"];
  function sync() {
    const c = tCount % 33, rounds = Math.floor(tCount / 33);
    $("tap").style.setProperty("--tp", tCount && !c ? 1 : c / 33);
    $("tRounds").textContent = ar(rounds);
    document.querySelectorAll("#tSug button").forEach((b, i) => b.classList.toggle("on", i === tIdx));
  }
  $("tSug").innerHTML = TASBEEH.map((t, i) => `<button data-i="${i}"><b>${t}</b><small>${FADL[i] || ""}</small></button>`).join("");
  $("tSug").querySelectorAll("button").forEach(b => b.onclick = () => { $("tsel").value = b.dataset.i; $("tsel").onchange({ target: $("tsel") }); window.scrollTo({ top: 0, behavior: "smooth" }); });
  new MutationObserver(sync).observe($("tnum"), { childList: true, characterData: true, subtree: true });
  sync();
})();
// ===== هدف السبحة اليومي (اختياري لحد ١٠٠٠) =====
(function () {
  function applyGoal() {
    const g = store.get("tGoal", 100);
    $("tGoalSel").value = g; $("tGoal").textContent = ar(g);
    const goal = GOALS.find(x => x.k === "tasbeeh"); if (goal) goal.t = "📿 " + ar(g) + " تسبيحة";
    const done = store.get("tTotal-" + todayKey(), 0) >= g;
    document.querySelector(".tgoal").classList.toggle("done", done);
  }
  $("tGoalSel").onchange = e => { store.set("tGoal", +e.target.value); applyGoal(); if (window.renderTracker) renderTracker(); };
  new MutationObserver(applyGoal).observe($("ttotal"), { childList: true, characterData: true, subtree: true });
  applyGoal();
})();

// ===== ورد اليوم =====
function renderWird() {
  const kh = store.get("khatma", null), box = $("wirdBox"), J = window.JUZ_START || [];
  const juzOfPage = p => { let j = 1; J.forEach((s, i) => { if (s <= p) j = i + 1; }); return j; };
  if (!kh) {
    box.innerHTML = `<div class="wimg"><img class="pic d" src="img/quran-d.webp" alt=""><img class="pic n" src="img/quran-n.webp" alt=""></div><div class="wtop"><span class="src">الورد الحالي</span><b class="wjuz">ابدأ خطة ختمة</b></div>
      <div class="note center">اختار هتختم القرآن في قد إيه، وإحنا نقسّملك الورد كل يوم.</div>
      <div class="center"><button class="pill big" id="wPlan">اختار الخطة</button></div>`;
    $("wPlan").onclick = () => document.querySelector('nav button[data-p="quran"]').click();
    return;
  }
  const pos = Math.min(604, kh.pos), juz = juzOfPage(pos), pct = Math.round(100 * (kh.pos - 1) / 604);
  const doneJuz = J.filter((s, i) => (J[i + 1] || 605) <= kh.pos).length;
  const NUM = ["الأول","الثاني","الثالث","الرابع","الخامس","السادس","السابع","الثامن","التاسع","العاشر","الحادي عشر","الثاني عشر","الثالث عشر","الرابع عشر","الخامس عشر","السادس عشر","السابع عشر","الثامن عشر","التاسع عشر","العشرون","الحادي والعشرون","الثاني والعشرون","الثالث والعشرون","الرابع والعشرون","الخامس والعشرون","السادس والعشرون","السابع والعشرون","الثامن والعشرون","التاسع والعشرون","الثلاثون"];
  const doneToday = kh.last === dayKey(new Date());
  box.innerHTML = `<div class="wimg sm"><img class="pic d" src="img/quran-d.webp" alt=""><img class="pic n" src="img/quran-n.webp" alt=""></div><div class="wtop"><span class="src">الورد الحالي</span><b class="wjuz">الجزء ${NUM[juz - 1]}</b></div>
    <div class="wbar"><i style="width:${pct}%"></i></div><div class="wmeta"><span>${ar(pct)}٪</span><span>صفحة ${ar(pos)} - جزء ${ar(juz)}</span></div>
    <div class="center"><button class="pill big" id="wGo">${doneToday ? "اقرأ زيادة" : "متابعة القراءة"}</button></div>
    <div class="tstats wst"><div><b>${ar(doneJuz)}</b><span>أجزاء خلصت</span></div><div><b>${ar(kh.daily)}</b><span>صفحة يوميًا</span></div><div><b>${ar(kh.count || 0)}</b><span>ختمة</span></div></div>
    <div class="note center">${doneToday ? "خلّصت ورد النهارده، ربنا يتقبل 🤍" : "ورد النهارده: من صفحة " + ar(pos) + " لـ " + ar(Math.min(604, pos + kh.daily - 1))}</div>`;
  $("wGo").onclick = () => { document.querySelector('nav button[data-p="quran"]').click(); setTimeout(() => window.openQuranPage && openQuranPage(pos), 200); };
}
$("tileWird").onclick = () => showPage("wird");
$("qBanGo").onclick = () => showPage("wird");

// ===== رمضان: صف الإمساكية =====
$("rGoTable").onclick = () => $("rTableCard").scrollIntoView({ behavior: "smooth", block: "start" });

// ===== الأذكار: ذِكر واحد في كل مرة بأسهم (زي التصميم) =====
(function () {
  let idx = 0, lastMode = null, lastDone = null, all = store.get("adhAll", false);
  const cards = () => [...document.querySelectorAll("#adhkarList .dhikr")];
  function show() {
    const cs = cards(); if (!cs.length) return;
    idx = Math.max(0, Math.min(idx, cs.length - 1));
    cs.forEach((c, i) => c.classList.toggle("cur", i === idx));
    $("aPos").textContent = ar(idx + 1) + " من " + ar(cs.length);
    $("aPrev").disabled = idx === 0; $("aNext").disabled = idx === cs.length - 1;
  }
  function onRender() {
    const cs = cards(); if (!cs.length) return;
    if (mode !== lastMode) { lastMode = mode; idx = Math.max(0, cs.findIndex(c => !c.classList.contains("done"))); }
    else if (lastDone === false && cs[idx] && cs[idx].classList.contains("done")) {
      const nx = cs.findIndex((c, i) => i > idx && !c.classList.contains("done"));
      if (nx > -1) setTimeout(() => { idx = nx; show(); }, 450);
    }
    show(); lastDone = cs[idx] ? cs[idx].classList.contains("done") : null;
  }
  new MutationObserver(onRender).observe($("adhkarList"), { childList: true });
  $("aPrev").onclick = () => { idx--; show(); lastDone = cards()[idx].classList.contains("done"); };
  $("aNext").onclick = () => { idx++; show(); lastDone = cards()[idx].classList.contains("done"); };
  function setAll(v) { all = v; store.set("adhAll", v); $("p-adhkar").classList.toggle("allmode", v); $("aAll").textContent = v ? "واحد واحد" : "عرض الكل"; }
  $("aAll").onclick = () => setAll(!all);
  setAll(all);
})();

// ===== شاشة البداية =====
setTimeout(() => { const s = $("splash"); if (s) { s.classList.add("out"); setTimeout(() => s.remove(), 600); } }, 1300);

// ===== زرار الرجوع + زرار الرجوع بتاع الموبايل =====
(function () {
  const MAIN = ["home", "quran", "adhkar", "saved", "more"];
  const cur = () => { const p = document.querySelector(".page.on"); return p ? p.id.slice(2) : "home"; };
  let restoring = false, last = cur();
  try { history.replaceState({ p: last }, ""); } catch (e) {}
  function openPage(p) {
    if (MAIN.includes(p)) return document.querySelector('nav button[data-p="' + p + '"]').click();
    if (p === "times" || p === "wird" || p === "tasbeeh") return showPage(p);
    if (p === "chat") return document.querySelector("[data-chat]").click();
    if (p === "settings") return $("setBtn").click();
    const g = document.querySelector('#p-more [data-go="' + p + '"]') || document.querySelector('[data-go="' + p + '"]');
    if (g) return g.click();
    document.querySelector('nav button[data-p="home"]').click();
  }
  function sync() {
    const p = cur();
    document.body.classList.toggle("sub", !MAIN.includes(p));
    if (p === last) return;
    last = p;
    if (restoring) { restoring = false; return; }
    try { history.pushState({ p }, ""); } catch (e) {}
  }
  new MutationObserver(sync).observe($("p-home").parentNode, { attributes: true, subtree: true, attributeFilter: ["class"] });
  window.addEventListener("popstate", e => {
    const p = (e.state && e.state.p) || "home";
    if (p === cur()) return;
    restoring = true; openPage(p);
    setTimeout(() => { restoring = false; }, 50);
  });
  $("backBtn").onclick = () => {
    if (history.state && history.length > 1) history.back();
    else document.querySelector('nav button[data-p="home"]').click();
  };
  sync();
})();
