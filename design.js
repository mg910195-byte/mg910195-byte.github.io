// ===== التصميم الجديد (ديسمبر 2026): شاشة المواقيت، المحفوظات، أزرار الرئيسية =====
(function () {
  titles.saved = "المحفوظات"; titles.times = "مواقيت الصلاة";
  const PT_TITLES = { tasbeeh: "التسبيح", times: "مواقيت الصلاة" };

  // صفحة من غير زرار في الشريط (الرئيسية تفضل منورة تحت)
  window.showPage = function (p, navOn) {
    document.querySelectorAll("nav button").forEach(x => x.classList.toggle("on", x.dataset.p === (navOn || "home")));
    document.querySelectorAll(".page").forEach(x => x.classList.toggle("on", x.id === "p-" + p));
    $("title").textContent = PT_TITLES[p] || titles[p] || "";
    if (p === "times") renderTimesPage();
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
    b.classList.toggle("on", toggleFav($(k).textContent, $(k + "Src").textContent, k === "dua" ? "دعاء" : "حديث"));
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
  const FADL = ["سبحان الله وبحمده: من قالها مائة مرة حُطّت خطاياه", "الحمد لله تملأ الميزان", "أفضل الذكر لا إله إلا الله", "من الباقيات الصالحات", "أستغفر الله وأتوب إليه", "كنز من كنوز الجنة", "من صلى عليّ صلاة صلى الله عليه بها عشرًا"];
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
