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
  const PT_TITLES = { times: "مواقيت الصلاة", wird: "ورد اليوم", saved: "المحفوظات" };

  // صفحة من غير زرار في الشريط (الرئيسية تفضل منورة تحت)
  window.showPage = function (p, navOn) {
    document.querySelectorAll("nav button").forEach(x => x.classList.toggle("on", x.dataset.p === (navOn || "home")));
    document.querySelectorAll(".page").forEach(x => x.classList.toggle("on", x.id === "p-" + p));
    $("title").textContent = PT_TITLES[p] || titles[p] || "";
    if (p === "times") renderTimesPage();
    if (p === "saved") renderSaved();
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
  $("tileTsb").onclick = () => document.querySelector('nav button[data-p="tasbeeh"]').click();

  // ---- المحفوظات ----
  const getFavs = () => store.get("favs", []);
  const setFavs = f => store.set("favs", f);
  const isFav = t => getFavs().some(x => x.t === t);
  function toggleFav(t, s, kind, q) {
    let f = getFavs();
    if (f.some(x => x.t === t)) f = f.filter(x => x.t !== t);
    else f.unshift(q ? { t, s, k: kind, q, d: Date.now() } : { t, s, k: kind, d: Date.now() });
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

  let sCat = "الكل";
  function ayahPage(q) {
    const Q = window.QURAN; if (!Q || !q) return 0;
    let p = 1; Q.pages.forEach(([ps, pa], i) => { if (ps < q[0] || (ps === q[0] && pa <= q[1])) p = i + 1; }); return p;
  }
  function renderSaved() {
    const all = getFavs();
    const cats = ["الكل", ...["آية", "حديث", "دعاء", "ذكر"].filter(k => all.some(x => x.k === k))];
    if (!cats.includes(sCat)) sCat = "الكل";
    $("savedCats").innerHTML = all.length ? cats.map(c => `<button class="${c === sCat ? "on" : ""}" data-c="${c}">${c === "الكل" ? "الكل" : c === "آية" ? "آيات" : c === "حديث" ? "أحاديث" : c === "دعاء" ? "أدعية" : "أذكار"}</button>`).join("") : "";
    $("savedCats").querySelectorAll("button").forEach(b => b.onclick = () => { sCat = b.dataset.c; renderSaved(); });
    const f = all.map((x, i) => ({ ...x, i })).filter(x => sCat === "الكل" || x.k === sCat);
    $("savedList").innerHTML = all.length ? f.map(x => `<div class="card saved"><div class="quote${x.k === "آية" ? " qayah" : ""}">${x.t}</div>
      <div class="foot"><span class="src">${x.k ? x.k + " — " : ""}${x.s || ""}</span><span class="row">${x.q ? `<button class="shr" data-o="${x.i}">📖 افتح</button>` : ""}<button class="shr" data-i="${x.i}">↗ مشاركة</button><button class="favb on" data-r="${x.i}" aria-label="شيل من المحفوظات">${favIcon}</button></span></div></div>`).join("")
      : `<div class="card center empty"><span class="emi"><svg class="i"><use href="#i-bookmark"/></svg></span><b>مفيش محفوظات لسه</b><div class="note">دوس على علامة الحفظ جنب أي ذِكر أو حديث أو دعاء، أو على أي آية في المصحف، وهتلاقيه هنا.</div></div>`;
    $("savedList").querySelectorAll("[data-i]").forEach(b => b.onclick = () => { const x = all[+b.dataset.i]; shareText(x.t + "\n(" + (x.s || "") + ")", b); });
    $("savedList").querySelectorAll("[data-r]").forEach(b => b.onclick = () => { const x = all[+b.dataset.r]; toggleFav(x.t); renderSaved(); syncDayFavs(); });
    $("savedList").querySelectorAll("[data-o]").forEach(b => b.onclick = () => {
      const x = all[+b.dataset.o];
      document.querySelector('nav button[data-p="quran"]').click();
      setTimeout(() => { const pg = ayahPage(x.q); if (pg && window.openQuranPage) openQuranPage(pg); else if (window.openQuranSura) openQuranSura(x.q[0]); }, 250);
    });
  }
  window.renderSaved = renderSaved;

  // التاريخ تحت العنوان في الرئيسية بس (زي التصميم)
  const syncHome = () => document.body.classList.toggle("onhome", $("p-home").classList.contains("on"));
  new MutationObserver(syncHome).observe($("p-home"), { attributes: true, attributeFilter: ["class"] });
  syncHome();
  // المحفوظات بقت صفحة في المزيد
})();
// المزيد: صفوف + زرار المحفوظات، والقرآن: متابعة القراءة والسبحة
document.querySelectorAll("[data-nav]").forEach(b => b.onclick = () => showPage(b.dataset.nav, "more"));
$("qBanGo").onclick = () => $("tileWird").click();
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
      if (nx > -1) setTimeout(() => { idx = nx; show(); const c = cards()[idx]; lastDone = c ? c.classList.contains("done") : null; }, 450);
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
setTimeout(() => { const s = $("splash"); if (s) { s.classList.add("out"); setTimeout(() => s.remove(), 600); } }, window.SPLASH_MS || 2000);

// ===== زرار الرجوع + زرار الرجوع بتاع الموبايل =====
(function () {
  const MAIN = ["home", "quran", "adhkar", "tasbeeh", "more"];
  const cur = () => { const p = document.querySelector(".page.on"); return p ? p.id.slice(2) : "home"; };
  let restoring = false, last = cur();
  try { history.replaceState({ p: last }, ""); } catch (e) {}
  function openPage(p) {
    if (MAIN.includes(p)) return document.querySelector('nav button[data-p="' + p + '"]').click();
    if (p === "times" || p === "wird") return showPage(p);
    if (p === "saved") return showPage("saved", "more");
    if (p === "cal" || p === "stats") return showPage(p, "more");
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
  // المصحف والقايمة بتاعة الآية: زرار الرجوع يقفلهم الأول
  let ignorePop = 0; const byBack = {};
  function overlay(id, key) {
    let was = $(id).classList.contains("on");
    new MutationObserver(() => {
      const on = $(id).classList.contains("on");
      if (on === was) return; was = on;
      if (on) { try { history.pushState({ p: cur(), [key]: 1 }, ""); } catch (e) {} return; }
      if (byBack[key]) { byBack[key] = false; return; }
      if (history.state && history.state[key]) { ignorePop++; history.back(); }
    }).observe($(id), { attributes: true, attributeFilter: ["class"] });
  }
  overlay("qReader", "reader"); overlay("qSheet", "sheet");
  window.addEventListener("popstate", e => {
    if (ignorePop) { ignorePop--; return; }
    if ($("qSheet").classList.contains("on")) { byBack.sheet = true; $("qSheet").classList.remove("on"); return; }
    if ($("qReader").classList.contains("on")) { byBack.reader = true; $("qClose").click(); return; }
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

// ===== الحفظ في الأحاديث والأدعية والمصحف =====
(function () {
  const icon = '<svg class="i"><use href="#i-bookmark"/></svg>';
  const isFav = t => store.get("favs", []).some(x => x.t === t);
  function addListFavs(listId, kind) {
    document.querySelectorAll("#" + listId + " > .card").forEach(c => {
      if (c.querySelector(".favb")) return;
      const q = c.querySelector(".quote"), sh = c.querySelector(".foot button"); if (!q || !sh) return;
      const t = q.textContent, s = ((c.querySelector(".src") || {}).textContent || "").split(" — ")[0];
      const b = document.createElement("button");
      b.className = "favb" + (isFav(t) ? " on" : ""); b.setAttribute("aria-label", "حفظ"); b.innerHTML = icon;
      b.onclick = ev => { ev.stopPropagation(); b.classList.toggle("on", toggleFav(t, s, kind)); };
      const wrap = document.createElement("span"); wrap.className = "row favrow";
      sh.parentNode.insertBefore(wrap, sh); wrap.appendChild(b); wrap.appendChild(sh);
    });
  }
  [["hadithList", "حديث"], ["duaList", "دعاء"]].forEach(([id, k]) => {
    new MutationObserver(() => addListFavs(id, k)).observe($(id), { childList: true });
    addListFavs(id, k);
  });
  // المصحف: زرار «احفظ الآية» في القايمة اللي بتطلع لما تدوس على آية
  const ayahText = () => { const Q = window.QURAN, s = +$("qSheet").dataset.s, a = +$("qSheet").dataset.a; return Q && s ? { t: "﴿" + Q.ayat[s - 1][a - 1] + "﴾", s: "سورة " + Q.suras[s - 1].name + " - " + ar(a), q: [s, a] } : null; };
  function syncAyahFav() { const x = ayahText(); const on = !!(x && isFav(x.t)); $("qsFav").classList.toggle("on", on); $("qsFav").querySelector("span").textContent = on ? "محفوظة في المحفوظات ✓" : "احفظ الآية في المحفوظات"; }
  new MutationObserver(syncAyahFav).observe($("qSheet"), { attributes: true, attributeFilter: ["class", "data-a"] });
  $("qsFav").onclick = () => { const x = ayahText(); if (!x) return; toggleFav(x.t, x.s, "آية", x.q); syncAyahFav(); };
})();

// ===== الحركة =====
(function () {
  // نور كارت الصلاة بيزيد كل ما الأذان يقرب
  function near() {
    if (!today) return;
    const now = new Date(), ks = ["fajr", "dhuhr", "asr", "maghrib", "isha"];
    const nk = ks.find(k => today[k] > now); if (!nk) return;
    const prev = ks.slice().reverse().find(k => today[k] <= now);
    const start = prev ? today[prev] : new Date(today[nk] - 6 * 3600e3);
    const f = Math.max(0, Math.min(1, (now - start) / (today[nk] - start)));
    document.querySelector(".hero").style.setProperty("--near", f.toFixed(2));
  }
  near(); setInterval(near, 60e3);
  // السبحة
  let lastC = tCount;
  new MutationObserver(() => {
    const tap = $("tap"); if (tCount <= lastC) { lastC = tCount; return; } lastC = tCount;
    const r = document.createElement("span"); r.className = "ripple"; tap.appendChild(r); setTimeout(() => r.remove(), 650);
    tap.classList.add("hit"); setTimeout(() => tap.classList.remove("hit"), 120);
    const goal = store.get("tGoal", 100), tot = store.get("tTotal-" + todayKey(), 0);
    if (tCount % 33 === 0 || tot === goal) {
      tap.classList.remove("burst"); void tap.offsetWidth; tap.classList.add("burst");
      for (let i = 0; i < 12; i++) { const s = document.createElement("span"); s.className = "spark"; s.style.setProperty("--a", (i * 30) + "deg"); tap.appendChild(s); setTimeout(() => s.remove(), 950); }
    }
  }).observe($("tnum"), { childList: true, characterData: true, subtree: true });
  // متابعتي: الصح الجديد بس هو اللي بينط
  let onSet = new Set([...document.querySelectorAll("#trkPrayers .pchk.on")].map(x => x.textContent));
  new MutationObserver(() => {
    const now = [...document.querySelectorAll("#trkPrayers .pchk.on")];
    now.forEach(x => { if (!onSet.has(x.textContent)) { x.classList.add("pop"); } });
    onSet = new Set(now.map(x => x.textContent));
  }).observe($("trkPrayers"), { childList: true });
})();

// ===== حركات تانية: الأذكار، القبلة، المصحف، العد التنازلي =====
(function () {
  // الأذكار: تزحلق الكارت + رسالة لما تخلص الكل
  let lastCur = null, allDone = false, lastMode2 = null;
  new MutationObserver(() => {
    const cs = [...document.querySelectorAll("#adhkarList .dhikr")]; if (!cs.length) return;
    const cur = cs.find(c => c.classList.contains("cur"));
    const key = cur ? cur.querySelector(".quote").textContent : null;
    if (cur && key !== lastCur && lastCur !== null && !$("p-adhkar").classList.contains("allmode")) { cur.classList.remove("slide"); void cur.offsetWidth; cur.classList.add("slide"); }
    lastCur = key;
    const done = cs.every(c => c.classList.contains("done"));
    if (mode !== lastMode2) { lastMode2 = mode; allDone = done; return; }
    if (done && !allDone) {
      const d = document.createElement("div"); d.id = "adhDone";
      d.innerHTML = `<div class="box"><b>تقبّل الله 🤍</b><span>${mode === "m" ? "خلّصت أذكار الصباح" : mode === "e" ? "خلّصت أذكار المساء" : "خلّصت الأذكار"}</span></div>`;
      document.body.appendChild(d); vib([40, 60, 40]);
      const close = () => { d.classList.add("out"); setTimeout(() => d.remove(), 400); };
      d.onclick = close; setTimeout(close, 2600);
    }
    allDone = done;
  }).observe($("adhkarList"), { subtree: true, attributes: true, attributeFilter: ["class"], childList: true });
  // القبلة
  new MutationObserver(() => $("qok").classList.toggle("okt", $("compass").classList.contains("ok"))).observe($("compass"), { attributes: true, attributeFilter: ["class"] });
  // المصحف: قلب الصفحة (الاتجاه حسب رقم الصفحة)
  let lastPg = null;
  new MutationObserver(() => {
    const m = ($("qPageNo") && $("qPageNo").textContent) || "";
    const n = parseInt(m.replace(/[٠-٩]/g, d => "٠١٢٣٤٥٦٧٨٩".indexOf(d)), 10) || 0;
    if (lastPg !== null && n && n !== lastPg) { const p = $("qPage"); p.classList.remove("turn", "back"); void p.offsetWidth; p.classList.add("turn"); if (n < lastPg) p.classList.add("back"); }
    if (n) lastPg = n;
  }).observe($("qPage"), { childList: true });
  // العد التنازلي: كل دقيقة الرقم بيتقلب
  const cd = document.querySelector(".hero .cd");
  if (cd) { let lastMin = ""; new MutationObserver(() => { const m = cd.textContent.slice(0, -3); if (m !== lastMin) { lastMin = m; cd.classList.remove("tick"); void cd.offsetWidth; cd.classList.add("tick"); } }).observe(cd, { childList: true, characterData: true, subtree: true }); }
})();
// ===== زرار اسأل صلاتي العايم: فقاعة تعريف مرة كل فتحة =====
(function () {
  if (sessionStorage.getItem("bubbleShown")) return;
  // الفقاعة بتطلع من زرار المساعد زي الدخان، وبترجع تدخل فيه
  setTimeout(() => {
    const b = $("aiBubble"), btn = document.querySelector(".aibtn"), hd = document.querySelector("header.dh");
    if (!b || !btn || !hd) return;
    const r = btn.getBoundingClientRect(), h = hd.getBoundingClientRect();
    b.style.setProperty("--bx", (r.left - h.left + r.width / 2 - 22) + "px");
    b.style.setProperty("--by", (r.bottom - h.top + 34) + "px");
    b.classList.add("show");
    setTimeout(() => { b.classList.remove("show"); b.classList.add("out"); setTimeout(() => b.classList.remove("out"), 900); }, 5200);
  }, 2600);
  try { sessionStorage.setItem("bubbleShown", "1"); } catch (e) {}
})();

// ===== ذِكر كل شوية فوق على الشمال (ولما تدوس بيتحسب في السبحة) =====
(function () {
  const DH = ["سبحان الله", "الحمد لله", "لا إله إلا الله", "الله أكبر", "سبحان الله وبحمده", "سبحان الله العظيم", "أستغفر الله", "لا حول ولا قوة إلا بالله", "اللهم صلِّ وسلم على نبينا محمد", "حسبي الله لا إله إلا هو"];
  let i = Math.floor(Math.random() * DH.length), hideT = null;
  const bub = $("dhkBubble"); if (!bub) return;
  function show() {
    if (!document.body.classList.contains("onhome") || document.querySelector(".modal.on") || $("splash")) return;
    $("dhkText").textContent = DH[i % DH.length]; i++;
    $("dhkHint").textContent = "دوس لو قلتها 🤍";
    bub.classList.add("show"); $("hDhikr").classList.remove("glow"); void $("hDhikr").offsetWidth; $("hDhikr").classList.add("glow");
    clearTimeout(hideT); hideT = setTimeout(() => bub.classList.remove("show"), 6000);
  }
  function said() {
    const k = "tTotal-" + todayKey(), v = store.get(k, 0) + 1; store.set(k, v);
    if ($("ttotal")) $("ttotal").textContent = ar(v);
    $("dhkHint").textContent = "اتحسبت في السبحة ✓";
    const p = document.createElement("span"); p.className = "plus"; p.textContent = "+١"; bub.appendChild(p); setTimeout(() => p.remove(), 900);
    vib(20); clearTimeout(hideT); hideT = setTimeout(() => bub.classList.remove("show"), 1600);
    if (window.renderTracker) renderTracker();
  }
  bub.onclick = said;
  $("hDhikr").onclick = () => { if (bub.classList.contains("show")) said(); else show(); };
  setTimeout(show, 7000); setInterval(show, 60000);
})();
