// ===== المصحف: قراءة + استماع =====
(function () {
  let BASMALA = "";
  const pad3 = n => String(n).padStart(3, "0");
  let Q = null, page = store.get("qPage", 1), qFont = store.get("qFont", 24), loading = null;
  let reciter = store.get("qReciter", 0), playing = 0; // رقم السورة اللي بتتقري
  const audio = new Audio(); audio.preload = "none";

  function load() {
    if (window.QURAN && window.RECITERS) { Q = window.QURAN; BASMALA = Q.ayat[0][0]; return Promise.resolve(); }
    if (loading) return loading;
    // ممكن quran.js يكون اتحمّل قبل كده من صفحة قصص الأنبياء، فنحمّل الناقص بس
    loading = Promise.all([window.QURAN ? "" : "quran.js", window.RECITERS ? "" : "reciters.js"].filter(Boolean).map(src => new Promise((ok, no) => {
      const s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = no; document.head.appendChild(s);
    }))).then(() => { Q = window.QURAN; BASMALA = Q.ayat[0][0]; });
    return loading;
  }

  // ---- الفهرس ----
  let tab = "s";
  function suraPage(s) { for (let p = 1; p <= 604; p++) { const [ps] = Q.pages[p - 1]; if (ps > s) return p - 1; if (ps === s) return p; } return 604; }
  function pageOf(s, a) {
    let p = 1;
    for (let i = 0; i < 604; i++) { const [ps, pa] = Q.pages[i]; if (ps < s || (ps === s && pa <= a)) p = i + 1; else break; }
    return p;
  }
  function juzOf(p) { const [s, a] = Q.pages[p - 1]; let j = 1; Q.juz.forEach(([js, ja], i) => { if (js < s || (js === s && ja <= a)) j = i + 1; }); return j; }

  function renderIndex() {
    const last = store.get("qPage", 0);
    $("qResume").style.display = last > 1 ? "" : "none";
    $("qResume").textContent = "كمّل القراءة من صفحة " + ar(last);
    $("qTabS").classList.toggle("on", tab === "s"); $("qTabJ").classList.toggle("on", tab === "j");
    const norm = x => x.replace(/[\u064B-\u0670\u06D6-\u06ED\u0640]/g, "").replace(/[إأآٱ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").trim();
    const qs = norm(($("qSearch") && $("qSearch").value) || "");
    $("qSearch").style.display = tab === "s" ? "" : "none";
    if (tab === "s") {
      $("qList").innerHTML = Q.suras.map((s, i) => (qs && !norm(s.name).includes(qs) && String(i + 1) !== qs) ? "" : `<button class="qrow" data-p="${suraPage(i + 1)}" data-s="${i + 1}">
        <span class="qn">${ar(i + 1)}</span><span class="qt"><b>سورة ${s.name}</b><small>${s.type === "Meccan" ? "مكية" : "مدنية"} • ${ar(s.ayas)} آية</small></span>
        <span class="qp">${ar(suraPage(i + 1))}</span></button>`).join("");
    } else {
      $("qList").innerHTML = Q.juz.map(([s, a], i) => `<button class="qrow" data-p="${pageOf(s, a)}">
        <span class="qn">${ar(i + 1)}</span><span class="qt"><b>الجزء ${ar(i + 1)}</b><small>سورة ${Q.suras[s - 1].name} • آية ${ar(a)}</small></span>
        <span class="qp">${ar(pageOf(s, a))}</span></button>`).join("");
    }
    $("qList").querySelectorAll(".qrow").forEach(b => b.onclick = () => openPage(+b.dataset.p));
  }

  // ---- صفحة المصحف ----
  function pageAyat(p) {
    const [s0, a0] = Q.pages[p - 1], end = p < 604 ? Q.pages[p] : [115, 1], out = [];
    let s = s0, a = a0;
    while (s < end[0] || (s === end[0] && a < end[1])) {
      if (a > Q.suras[s - 1].ayas) { s++; a = 1; continue; }
      out.push([s, a]); a++;
    }
    return out;
  }
  function renderPage() {
    const list = pageAyat(page); let html = "", cur = 0;
    for (const [s, a] of list) {
      if (a === 1) {
        if (cur) html += "</p>";
        html += `<div class="sura-head"><span>سورة ${Q.suras[s - 1].name}</span></div>`;
        if (s !== 1 && s !== 9) html += `<div class="basmala">${BASMALA}</div>`;
        html += `<p class="qtext" style="font-size:${qFont}px">`; cur = s;
      } else if (!cur) { html += `<p class="qtext" style="font-size:${qFont}px">`; cur = s; }
      let t = Q.ayat[s - 1][a - 1];
      if (a === 1 && s !== 1 && s !== 9) { const w = t.split(" "); const bw = BASMALA.split(" "); if (w[1] === bw[1] && w[2] === bw[2] && w[3] === bw[3]) t = w.slice(4).join(" "); }
      html += `<span class="aya${playing === s && curA === a ? " now" : ""}${rep && rep.s === s && rep.a === a ? " rep" : ""}" data-s="${s}" data-a="${a}">${t}</span> <span class="anum">﴿${ar(a)}﴾</span> `;
    }
    html += "</p>";
    const [s0] = list[0];
    $("qHeadL").textContent = "الجزء " + ar(juzOf(page));
    $("qHeadR").textContent = "سورة " + Q.suras[s0 - 1].name;
    $("qPageNo").textContent = ar(page);
    $("qPage").innerHTML = html;
    $("qPage").querySelectorAll(".aya").forEach(el => el.onclick = () => openSheet(+el.dataset.s, +el.dataset.a));
    $("qPage").scrollTop = 0;
    $("qPlaySura").textContent = (playing === s0 && !audio.paused ? "❚❚ إيقاف سورة " : "▶ استمع لسورة ") + Q.suras[s0 - 1].name;
    $("qPlaySura").dataset.s = s0; dlLabel(s0);
    store.set("qPage", page);
  }
  function openPage(p) {
    page = Math.min(604, Math.max(1, p)); $("qReader").classList.add("on"); document.body.style.overflow = "hidden"; renderPage();
    if (!store.get("tafHint", false)) { store.set("tafHint", true); setTimeout(() => showToast("📖 اضغط على أي آية عشان تشوف تفسيرها"), 600); }
  }
  function go(d) { if (page + d >= 1 && page + d <= 604) { page += d; renderPage(); } }

  // ---- الصوت ----
  function rec() { return window.RECITERS[reciter] || window.RECITERS[0]; }
  const AC = "quran-audio", url = s => rec().server + pad3(s) + ".mp3";
  let blobUrl = null;
  async function cached(s) { try { return await (await caches.open(AC)).match(url(s)); } catch (e) { return null; } }
  async function download(s) {
    const b = $("qDl"); b.disabled = true; b.textContent = "جاري التحميل…";
    try {
      const r = await fetch(url(s)); if (!r.ok) throw 0;
      await (await caches.open(AC)).put(url(s), r);
      showToast("اتحملت سورة " + Q.suras[s - 1].name + " ✓ تقدر تسمعها من غير نت");
    } catch (e) { showToast("التحميل محتاج نت، جرّب تاني"); }
    b.disabled = false; dlLabel(s);
  }
  async function dlLabel(s) { const b = $("qDl"); b.dataset.s = s; b.textContent = (await cached(s)) ? "✓ متحملة" : "↓ تحميل"; }
  // ---- تقليب الصفحة مع التلاوة: أوقات الآيات من mp3quran لنفس التسجيل ----
  let timings = null, tSura = 0, curA = 0;
  const TC = "quran-timing";
  async function loadTimings(s) {
    timings = null; tSura = s; curA = 0;
    const r = rec(); if (!r.timing) return;
    const key = "https://www.mp3quran.net/api/v3/ayat_timing?surah=" + s + "&read=" + r.timing;
    let data = null;
    try { const c = await (await caches.open(TC)).match(key); if (c) data = await c.json(); } catch (e) {}
    const save = d => { try { caches.open(TC).then(c => c.put(key, new Response(JSON.stringify(d), { headers: { "Content-Type": "application/json" } }))); } catch (e) {} };
    if (!Array.isArray(data)) try { const res = await fetch(key); if (res.ok) { data = await res.json(); if (Array.isArray(data)) save(data); } } catch (e) {}
    const CH = window.Capacitor && Capacitor.Plugins && Capacitor.Plugins.CapacitorHttp;
    if (!Array.isArray(data) && CH) try { const res = await CH.get({ url: key }); data = typeof res.data === "string" ? JSON.parse(res.data) : res.data; if (Array.isArray(data)) save(data); } catch (e) {}
    if (tSura !== s || !Array.isArray(data)) return;
    timings = data.filter(x => x.ayah > 0).map(x => [+x.ayah, +x.start_time, +x.end_time]).sort((x, y) => x[1] - y[1]);
  }
  function markNow() {
    const box = $("qPage"); if (!box) return;
    box.querySelectorAll(".aya.now").forEach(e => e.classList.remove("now"));
    if (playing && curA) box.querySelectorAll(`.aya[data-s="${playing}"][data-a="${curA}"]`).forEach(e => e.classList.add("now"));
  }
  function followAyah() {
    if (!timings || tSura !== playing) return;
    const t = audio.currentTime * 1000; let a = 0;
    for (const [ay, st] of timings) { if (st <= t + 150) a = ay; else break; }
    if (a === curA) return;
    curA = a;
    if (!$("qReader").classList.contains("on") || !a) { markNow(); return; }
    const target = pageOf(playing, a);
    if (target !== page) { page = target; renderPage(); } else markNow();
    const el = $("qPage").querySelector(".aya.now"); if (el) try { el.scrollIntoView({ block: "nearest", behavior: "smooth" }); } catch (e) {}
  }
  async function playSura(s) {
    playing = s; loadTimings(s);
    const c = await cached(s);
    if (blobUrl) { URL.revokeObjectURL(blobUrl); blobUrl = null; }
    if (c) { blobUrl = URL.createObjectURL(await c.blob()); audio.src = blobUrl; } else audio.src = url(s);
    audio.play().catch(() => showToast("محتاج نت عشان تسمع التلاوة"));
    updateBar();
    if ("mediaSession" in navigator) try {
      navigator.mediaSession.metadata = new MediaMetadata({ title: "سورة " + Q.suras[s - 1].name, artist: rec().name, album: "صلاتي وأذكاري", artwork: [{ src: "icon-512.png", sizes: "512x512", type: "image/png" }] });
      navigator.mediaSession.setActionHandler("nexttrack", () => s < 114 && playSura(s + 1));
      navigator.mediaSession.setActionHandler("previoustrack", () => s > 1 && playSura(s - 1));
    } catch (e) {}
  }
  function updateBar() {
    const bar = $("qBar");
    if (!playing) { bar.classList.remove("on"); return; }
    bar.classList.add("on");
    $("qBarT").textContent = "سورة " + Q.suras[playing - 1].name + " — " + rec().name;
    $("qBarP").textContent = audio.paused ? "▶" : "❚❚";
    if ($("qReader").classList.contains("on")) renderPage();
  }
  audio.addEventListener("play", updateBar);
  audio.addEventListener("pause", updateBar);
  audio.addEventListener("waiting", () => { $("qBarP").textContent = "…"; });
  audio.addEventListener("playing", updateBar);
  audio.addEventListener("ended", () => {
    if (playing < 114) { const n = playing + 1; playSura(n); if ($("qReader").classList.contains("on")) { page = suraPage(n); renderPage(); } }
    else { playing = 0; updateBar(); }
  });
  audio.addEventListener("timeupdate", () => {
    followAyah();
    if (!audio.duration) return;
    $("qBarFill").style.width = (100 * audio.currentTime / audio.duration) + "%";
  });

  // ---- تكرار الآية للحفظ ----
  const AYAH_DIR = { "مشاري العفاسي": "Alafasy_128kbps", "ماهر المعيقلي": "MaherAlMuaiqly128kbps" };
  const ayahUrl = (s, a) => "https://everyayah.com/data/" + (AYAH_DIR[rec().name] || "Alafasy_128kbps") + "/" + pad3(s) + pad3(a) + ".mp3";
  const rAudio = new Audio(); let rep = null, repTimes = store.get("qRepN", 3);
  let tafLoading = null;
  function loadTafsir() {
    if (window.TAFSIR) return Promise.resolve();
    if (!tafLoading) tafLoading = new Promise((ok, no) => {
      const el = document.createElement("script"); el.src = "tafsir.js"; el.onload = ok;
      el.onerror = () => { tafLoading = null; no(); }; document.head.appendChild(el);
    });
    return tafLoading;
  }
  function showTafsir(s, a) {
    const box = $("qsTaf"); box.scrollTop = 0;
    if (window.TAFSIR) { box.textContent = window.TAFSIR[s - 1][a - 1]; return; }
    box.textContent = "جاري تحميل التفسير…";
    loadTafsir().then(() => { if (+$("qSheet").dataset.s === s && +$("qSheet").dataset.a === a) box.textContent = window.TAFSIR[s - 1][a - 1]; })
      .catch(() => { box.textContent = "حصلت مشكلة في تحميل التفسير، جرّب تاني"; });
  }
  function openSheet(s, a) {
    $("qsT").textContent = "سورة " + Q.suras[s - 1].name + " — آية " + ar(a);
    showTafsir(s, a);
    $("qsTimes").querySelectorAll("button").forEach(b => b.classList.toggle("on", +b.dataset.n === repTimes));
    const hidNow = !!$("qPage").querySelector(`.aya.hid[data-s="${s}"][data-a="${a}"]`);
    $("qsHide").textContent = hidNow ? "👁 اظهر الآية" : "🙈 اخفي الآية للحفظ";
    $("qSheet").dataset.s = s; $("qSheet").dataset.a = a; $("qSheet").classList.add("on");
  }
  function startRepeat(s, a, n) {
    audio.pause(); rep = { s, a, left: n, total: n }; playRep(); $("qSheet").classList.remove("on"); renderPage();
  }
  function playRep() {
    if (!rep) return;
    rAudio.src = ayahUrl(rep.s, rep.a); rAudio.play().catch(() => { showToast("محتاج نت عشان تسمع الآية"); stopRepeat(); });
    $("qRepBar").classList.add("on");
    $("qRepT").textContent = "🔁 آية " + ar(rep.a) + " — " + (rep.total === 0 ? "تكرار مستمر" : "مرة " + ar(rep.total - rep.left + 1) + " من " + ar(rep.total));
  }
  function stopRepeat() { rAudio.pause(); rep = null; $("qRepBar").classList.remove("on"); if ($("qReader").classList.contains("on")) renderPage(); }
  rAudio.addEventListener("ended", () => {
    if (!rep) return;
    if (rep.total === 0 || --rep.left > 0) setTimeout(playRep, 700);
    else { stopRepeat(); showToast("خلصت التكرار ✓ جرّب تقولها من غير ما تبص 🤍"); }
  });

  // ---- الأحداث ----
  function init() {
    $("qTabS").onclick = () => { tab = "s"; renderIndex(); };
    $("qTabJ").onclick = () => { tab = "j"; renderIndex(); };
    $("qSearch").oninput = renderIndex;
    $("qResume").onclick = () => openPage(store.get("qPage", 1));
    $("qClose").onclick = () => { stopRepeat(); $("qReader").classList.remove("on"); document.body.style.overflow = ""; renderIndex(); };
    $("qNext").onclick = () => go(1);
    $("qPrev").onclick = () => go(-1);
    $("qBigger").onclick = () => { qFont = Math.min(40, qFont + 2); store.set("qFont", qFont); renderPage(); };
    $("qSmaller").onclick = () => { qFont = Math.max(16, qFont - 2); store.set("qFont", qFont); renderPage(); };
    $("qPlaySura").onclick = () => {
      const s = +$("qPlaySura").dataset.s;
      if (playing === s) { audio.paused ? audio.play() : audio.pause(); } else playSura(s);
    };
    $("qDl").onclick = async () => { const s = +$("qDl").dataset.s; if (await cached(s)) { showToast("السورة دي متحملة بالفعل ✓"); return; } download(s); };
    $("qsTimes").querySelectorAll("button").forEach(b => b.onclick = () => { repTimes = +b.dataset.n; store.set("qRepN", repTimes); $("qsTimes").querySelectorAll("button").forEach(x => x.classList.toggle("on", x === b)); });
    $("qsRepeat").onclick = () => startRepeat(+$("qSheet").dataset.s, +$("qSheet").dataset.a, repTimes);
    $("qsOnce").onclick = () => startRepeat(+$("qSheet").dataset.s, +$("qSheet").dataset.a, 1);
    $("qsHide").onclick = () => { const el = $("qPage").querySelector(`.aya[data-s="${$("qSheet").dataset.s}"][data-a="${$("qSheet").dataset.a}"]`); if (el) el.classList.toggle("hid"); $("qSheet").classList.remove("on"); };
    $("qsClose").onclick = () => $("qSheet").classList.remove("on");
    $("qsTafShare").onclick = () => {
      const s = +$("qSheet").dataset.s, a = +$("qSheet").dataset.a;
      loadTafsir().then(() => shareText("﴿" + Q.ayat[s - 1][a - 1] + "﴾ [" + Q.suras[s - 1].name + ": " + ar(a) + "]\n\n📖 التفسير الميسّر:\n" + window.TAFSIR[s - 1][a - 1], $("qsTafShare"))).catch(() => {});
    };
    $("qRepStop").onclick = stopRepeat;
    $("qBarP").onclick = () => { audio.paused ? audio.play() : audio.pause(); };
    $("qBarX").onclick = () => { audio.pause(); audio.removeAttribute("src"); playing = 0; updateBar(); };
    const sel = $("qReciter");
    sel.innerHTML = window.RECITERS.map((r, i) => `<option value="${i}">${r.name}</option>`).join("");
    sel.value = reciter;
    sel.onchange = () => { reciter = +sel.value; store.set("qReciter", reciter); if (playing) playSura(playing); };
    // سحب الصفحة: لليسار = الصفحة الجاية (زي المصحف)
    let x0 = null, y0 = 0;
    const pg = $("qPage");
    pg.addEventListener("touchstart", e => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
    pg.addEventListener("touchend", e => {
      if (x0 === null) return; const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; x0 = null;
      if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) go(dx > 0 ? 1 : -1);
    }, { passive: true });
  }

  let ready = false;
  function withQ(fn) { load().then(() => { if (!ready) { init(); ready = true; } fn(); }); }
  window.openQuranPage = p => withQ(() => openPage(p));
  window.openQuranSura = s => withQ(() => openPage(suraPage(s)));
  window.openQuran = function () {
    $("qList").innerHTML = '<div class="center src">جاري تحميل المصحف…</div>';
    load().then(() => { if (!ready) { init(); ready = true; } renderIndex(); })
      .catch(() => { $("qList").innerHTML = '<div class="center src">حصلت مشكلة في تحميل المصحف، جرّب تاني</div>'; loading = null; });
  };
})();
