// ===== المساعد — بيرد من محتوى التطبيق بس (من غير نت ومن غير ذكاء اصطناعي) =====
(function () {
  const SURA_NAMES = ["الفاتحة","البقرة","آل عمران","النساء","المائدة","الأنعام","الأعراف","الأنفال","التوبة","يونس","هود","يوسف","الرعد","إبراهيم","الحجر","النحل","الإسراء","الكهف","مريم","طه","الأنبياء","الحج","المؤمنون","النور","الفرقان","الشعراء","النمل","القصص","العنكبوت","الروم","لقمان","السجدة","الأحزاب","سبأ","فاطر","يس","الصافات","ص","الزمر","غافر","فصلت","الشورى","الزخرف","الدخان","الجاثية","الأحقاف","محمد","الفتح","الحجرات","ق","الذاريات","الطور","النجم","القمر","الرحمن","الواقعة","الحديد","المجادلة","الحشر","الممتحنة","الصف","الجمعة","المنافقون","التغابن","الطلاق","التحريم","الملك","القلم","الحاقة","المعارج","نوح","الجن","المزمل","المدثر","القيامة","الإنسان","المرسلات","النبأ","النازعات","عبس","التكوير","الانفطار","المطففين","الانشقاق","البروج","الطارق","الأعلى","الغاشية","الفجر","البلد","الشمس","الليل","الضحى","الشرح","التين","العلق","القدر","البينة","الزلزلة","العاديات","القارعة","التكاثر","العصر","الهمزة","الفيل","قريش","الماعون","الكوثر","الكافرون","النصر","المسد","الإخلاص","الفلق","الناس"];
  const SURA_AYAS = [7,286,200,176,120,165,206,75,129,109,123,111,43,52,99,128,111,110,98,135,112,78,118,64,77,227,93,88,69,60,34,30,73,54,45,83,182,88,75,85,54,53,89,59,37,35,38,29,18,45,60,49,62,55,78,96,29,22,24,13,14,11,11,18,12,12,30,52,52,44,28,28,20,56,40,31,50,40,46,42,29,19,36,25,22,17,19,26,30,20,15,21,11,8,8,19,5,8,8,11,11,8,3,9,5,4,7,3,6,3,5,4,5,6];

  // ---------- تطبيع النص العربي ----------
  const norm = s => String(s || "")
    .replace(/[ً-ٰٟۖ-ۭـ]/g, "")
    .replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").replace(/ؤ/g, "و").replace(/ئ/g, "ي")
    .replace(/[؟?!.,،؛:"'«»()\-]/g, " ").replace(/\s+/g, " ").trim().toLowerCase();
  const stem = w => {
    for (const p of ["وال", "بال", "فال", "كال", "لل", "ال"]) if (w.startsWith(p) && w.length - p.length >= 2) return w.slice(p.length);
    if ((w.startsWith("و") || w.startsWith("ب")) && w.length > 4) return w.slice(1);
    return w;
  };
  const tokens = s => norm(s).split(" ").filter(Boolean).map(stem);
  const SURA_N = SURA_NAMES.map(n => stem(norm(n).replace(/ /g, "")));

  // ---------- محتوى التطبيق ----------
  const find = (arr, frag) => arr.find(x => norm(x.t || x.m || "").includes(norm(frag)));
  const D = frag => { const x = find(DUA, frag); return x && { t: x.t, s: x.s }; };
  const H = frag => { const x = find(HADITH, frag); return x && { t: hadithText(x), s: x.s, h: 1 }; };
  const K = title => { const x = KIDS.find(k => k.title === title); return x && { title: x.e + " " + x.title, t: x.t, s: x.s }; };
  const A = frag => { const x = find(ADHKAR.concat(AFTER_PRAYER), frag); return x && { t: x.t || x.m, s: x.s + (x.n > 1 ? " — " + ar(x.n) + " مرة" : "") }; };

  const TOPICS = [
    { w: ["مذاكر", "امتحان", "امتحانات", "علم", "دراسه", "حفظ", "نجاح", "مدرسه", "كليه", "ثانويه", "شهاده", "فهم", "اذاكر"], intro: "ربنا يوفقك وينجحك 🤍 قول:", items: () => [D("زدني علما"), D("اشرح لي صدري"), H("سلك طريقا")] },
    { w: ["هم", "حزن", "حزين", "زعلان", "ضيق", "مخنوق", "قلق", "قلقان", "خايف", "خوف", "كرب", "مضايق", "مهموم", "تعبان", "زهقان", "متضايق"], intro: "ربنا يفرّج همك ويريّح قلبك 🤍", items: () => [D("الهم والحزن"), D("إلا أنت سبحانك"), D("حسبنا الله")] },
    { w: ["غضب", "عصبي", "عصبيه", "زعق", "متعصب", "متنرفز", "نرفزه", "اتخانق", "خناقه"], items: () => [H("لا تغضب"), H("بالصرعة"), H("الرفق")] },
    { w: ["جار", "جيران", "الجار"], items: () => [H("يوصيني بالجار"), H("فليكرم جاره")] },
    { w: ["صدقه", "اتصدق", "تبرع", "فقير", "فقرا", "خير"], items: () => [H("ما نقصت"), H("بشق تمرة"), H("انقطع عنه عمله")] },
    { w: ["اكل", "طعام", "باكل", "هاكل", "ناكل", "الاكل", "شبعت"], items: () => [K("قبل الأكل"), K("بعد الأكل")] },
    { w: ["نوم", "انام", "هنام", "نايم", "صحيت", "اصحي", "صحيان", "استيقاظ", "انعس"], items: () => [K("قبل النوم"), K("لما أصحى من النوم")] },
    { w: ["خروج", "اخرج", "خارج", "نازل", "منزل", "سفر", "مسافر", "عربيه", "ركوب", "اركب", "مشوار", "طريق", "سواقه"], items: () => [K("لما أخرج من البيت"), K("لما أركب العربية")] },
    { w: ["حمام", "خلاء", "تواليت"], items: () => [K("دخول الحمام"), K("الخروج من الحمام")] },
    { w: ["عطس", "عطست", "عطسه", "يعطس", "بعطس", "بيعطس"], items: () => [K("لما أعطس")] },
    { w: ["لبس", "هدوم", "البس", "ملابس"], items: () => [K("لما ألبس هدومي")] },
    { w: ["هدايه", "ثبات", "ايمان", "قلبي", "التزام", "ملتزم"], items: () => [D("مقلب القلوب"), D("لا تزغ"), D("الهدى والتقى")] },
    { w: ["استغفار", "استغفر", "ذنب", "ذنوب", "توبه", "اتوب", "مغفره", "معصيه", "غلطت"], intro: "باب التوبة مفتوح دايمًا 🤍", items: () => [A("أستغفر الله وأتوب إليه"), D("إلا أنت سبحانك"), H("زبد البحر")] },
    { w: ["تسبيح", "ذكر", "فضل الذكر", "اذكر"], items: () => [H("كلمتان خفيفتان"), H("أحب الكلام"), H("الحي والميت")], act: ["tasbeeh"] },
    { w: ["صلي علي النبي", "صلاه علي النبي", "الصلاه علي النبي", "صلوات", "صلوا علي"], items: () => [H("صلى الله عليه بها عشرا"), A("صل وسلم على نبينا")] },
    { w: ["خشوع", "جماعه", "سجود", "ساجد", "فضل الصلاه", "مسجد"], items: () => [H("أقرب ما يكون"), H("بسبع وعشرين"), H("نهرا بباب")] },
    { w: ["رزق", "ديون", "مديون", "قرض", "سلف", "وظيفه", "شغل", "شغلانه", "فلوس", "فقر", "دين", "الدين", "قضاء", "سداد", "غني", "الغني"], intro: "ربنا يوسّع رزقك ويقضي دينك 🤍", items: () => [D("مالك الملك"), D("اكفني بحلالك"), D("ضلع الدين"), H("يبسط له في رزقه")] },
    { w: ["رحم", "صله", "قرايب", "اقارب"], items: () => [H("يبسط له في رزقه"), H("من لا يرحم")] },
    { w: ["كذب", "صدق", "نميمه", "اخلاق", "رفق", "لسان"], items: () => [H("الصدق يهدي"), H("فليقل خيرا"), H("لا يدخل الجنة نمام"), H("سلم المسلمون")] },
    { w: ["نيه", "اخلاص"], items: () => [H("إنما الأعمال")] },
    { w: ["والد", "والدي", "والدين", "ابويا", "امي", "ابوي", "ماما", "بابا", "متوفي", "ميت", "مات", "توفي", "المرحوم", "المرحومه", "اموات", "اب", "ام", "الوالدين", "لامي", "لابويا", "لابوي", "لماما", "لبابا", "لوالدي", "لوالدتي", "لوالدي", "والدتي", "ابي"], intro: "ربنا يحفظ والديك ويرحم مَن رحل منهم 🤍", items: () => [D("ارحمهما"), D("ولوالدي"), H("انقطع عنه عمله"), H("أحق الناس")] },
    { w: ["اولاد", "ذريه", "عيال", "ابني", "بنتي", "ولادي", "زوجي", "زوجتي", "مراتي", "جوزي", "خلفه", "اسره", "بيتي"], intro: "ربنا يبارك لك في بيتك وأهلك 🤍", items: () => [D("قرة أعين"), H("كلكم راع")] }
  ];
  TOPICS.forEach(tp => tp.w = tp.w.map(x => norm(x)));

  // كل محتوى التطبيق للبحث العام
  const ALL = [].concat(
    DUA.map(x => ({ t: x.t, s: x.s })),
    KIDS.map(x => ({ title: x.e + " " + x.title, t: x.t, s: x.s, k: x.title })),
    HADITH.map(x => ({ t: hadithText(x), s: x.s, h: 1, k: HADITH_CATS[x.c] || "" }))
  ).map(x => ({ ...x, tok: new Set(tokens(x.t + " " + (x.k || ""))) }));
  const STOP = new Set(["عايز", "عاوز", "ابغي", "اريد", "ممكن", "لو", "سمحت", "دعاء", "ادعيه", "حديث", "احاديث", "عن", "في", "من", "علي", "الي", "ايه", "اي", "حاجه", "انا", "يا", "قولي", "قول", "هات", "اديني", "ده", "دي", "ازاي", "عشان", "علشان", "مع", "او", "و", "لما", "كده", "اللي", "الله", "بتاع", "بتاعه"].map(stem));

  // ---------- واجهة ----------
  const log = $("chatLog");
  const mk = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
  function addUser(t) { const b = mk("div", "msg me", t); log.appendChild(b); scrollEnd(); }
  const AV = '<span class="bav"><svg viewBox="0 0 24 24"><path d="M15.5 4.5a7.5 7.5 0 1 0 4 13.6A8.5 8.5 0 0 1 15.5 4.5z" fill="currentColor"/><path d="M17.6 6.2l.7 1.6 1.7.2-1.3 1.1.4 1.7-1.5-.9-1.5.9.4-1.7-1.3-1.1 1.7-.2z" fill="currentColor"/></svg></span>';
  function addBot(r) {
    const last = log.lastElementChild;
    if (!last || !last.classList.contains("bot")) { const h = mk("div", "bothead"); h.innerHTML = AV + "<b>مساعدك</b>"; log.appendChild(h); }
    const b = mk("div", "msg bot");
    if (r.text) b.appendChild(mk("div", "mt", r.text));
    (r.items || []).filter(Boolean).forEach(x => {
      const c = mk("div", "mi");
      if (x.title) c.appendChild(mk("div", "mh", x.title));
      c.appendChild(mk("div", "quote", x.t));
      const f = mk("div", "mf");
      f.appendChild(mk("span", "src", x.s));
      const sh = mk("button", "linka", "↗ مشاركة");
      sh.onclick = () => shareText(x.t + "\n(" + x.s + ")", sh);
      f.appendChild(sh); c.appendChild(f); b.appendChild(c);
    });
    if (r.acts && r.acts.length) {
      const row = mk("div", "row ma");
      r.acts.forEach(a => { const btn = mk("button", "btn ghost", a.l); btn.onclick = a.f; row.appendChild(btn); });
      b.appendChild(row);
    }
    if (r.chips && r.chips.length) {
      const row = mk("div", "chips mc");
      r.chips.forEach(q => { const c = mk("button", "", q); c.onclick = () => ask(q); row.appendChild(c); });
      b.appendChild(row);
    }
    log.appendChild(b); scrollEnd();
  }
  function scrollEnd() { setTimeout(() => window.scrollTo({ top: document.body.scrollHeight, behavior: "smooth" }), 30); }

  // ---------- أزرار الانتقال ----------
  const navTo = p => { const b = document.querySelector('nav button[data-p="' + p + '"]'); if (b) b.click(); else if (window.showPage) showPage(p); };
  const ACT = {
    adhkar: m => ({ l: "افتح " + (m === "m" ? "أذكار الصباح" : m === "e" ? "أذكار المساء" : "أذكار بعد الصلاة"), f: () => { mode = m; navTo("adhkar"); } }),
    tasbeeh: () => ({ l: "📿 افتح السبحة", f: () => navTo("tasbeeh") }),
    qibla: () => ({ l: "🧭 افتح القبلة", f: () => goPage("qibla", "القبلة") }),
    zakat: () => ({ l: "افتح حاسبة الزكاة", f: () => $("toolZakat").click() }),
    ramadan: () => ({ l: "افتح الإمساكية", f: () => $("toolRamadan").click() }),
    kahf: () => ({ l: "📖 اقرأ سورة الكهف", f: () => openKahf() }),
    quran: () => ({ l: "📖 افتح المصحف", f: () => navTo("quran") }),
    wird: () => ({ l: "📖 ورد اليوم", f: () => $("tileWird").click() }),
    hadith: () => ({ l: "كل الأحاديث", f: () => goPage("hadith", "أحاديث نبوية") }),
    kids: () => ({ l: "⭐ ركن الأطفال", f: () => goPage("kids", "ركن الأطفال") }),
    prophets: () => ({ l: "📜 قصص الأنبياء", f: () => { goPage("prophets", "قصص الأنبياء"); renderProphets(); } }),
    settings: () => ({ l: "⚙️ الإعدادات", f: () => $("setBtn").click() }),
    share: () => ({ l: "شارك التطبيق", f: () => $("shareApp").click() }),
    fb: () => ({ l: "صفحة فيسبوك", f: () => window.open(LINKS.facebook, "_blank") }),
    ig: () => ({ l: "إنستجرام", f: () => window.open(LINKS.instagram, "_blank") }),
    tt: () => ({ l: "تيك توك", f: () => window.open(LINKS.tiktok, "_blank") }),
    sura: (n, play) => ({ l: (play ? "▶ استمع لسورة " : "📖 اقرأ سورة ") + SURA_NAMES[n - 1], f: () => {
      navTo("quran"); setTimeout(() => { window.openQuranSura && openQuranSura(n); if (play) setTimeout(() => { const b = $("qPlaySura"); if (b) b.click(); }, 700); }, 300);
    } }),
    iftaa: () => ({ l: "🌐 موقع دار الإفتاء", f: () => window.open("https://www.dar-alifta.org", "_blank") })
  };

  const SUGGEST = ["الصلاة الجاية امتى؟", "دعاء للمذاكرة", "دعاء الهم والحزن", "أذكار الصباح", "اتجاه القبلة", "سورة الملك", "دعاء قبل النوم", "حديث عن الصدقة"];
  const HELP = {
    text: "أنا مساعد «صلاتي وأذكاري» 🤍 بدوّرلك جوه التطبيق وأرد عليك من الأذكار والأدعية والأحاديث الموثقة اللي فيه، وأقولك مواقيت الصلاة، وأفتحلك أي سورة أو أي جزء في التطبيق.\nللفتاوى والأحكام الشرعية اسأل دار الإفتاء المصرية.\nجرّب تسألني:",
    chips: SUGGEST
  };

  // ---------- مواقيت الصلاة ----------
  const P_WORDS = { fajr: ["فجر"], sunrise: ["شروق"], dhuhr: ["ظهر", "الضهر", "ضهر"], asr: ["عصر"], maghrib: ["مغرب"], isha: ["عشا", "عشاء", "عشاءه"] };
  function prayerAnswer(tok) {
    const now = new Date(), t = prayerTimes(now, loc.lat, loc.lng);
    const left = at => { const m = Math.max(0, Math.round((at - now) / 60000)); const h = Math.floor(m / 60), mm = m % 60; return (h ? ar(h) + " ساعة" + (mm ? " و" : "") : "") + (mm ? ar(mm) + " دقيقة" : "") || "أقل من دقيقة"; };
    const want = Object.keys(P_WORDS).find(k => P_WORDS[k].some(w => tok.has(stem(norm(w)))));
    if (want) {
      let at = t[want], day = "النهارده";
      if (at <= now) { const tm = new Date(now); tm.setDate(tm.getDate() + 1); at = prayerTimes(tm, loc.lat, loc.lng)[want]; day = "بكرة"; }
      return { text: (want === "sunrise" ? "الشروق " : "صلاة " + NAMES[want] + " ") + day + " الساعة " + fmt(at) + "\nفاضل عليها " + left(at) + " — في " + loc.label + "." };
    }
    const order = ["fajr", "dhuhr", "asr", "maghrib", "isha"];
    let nx = order.find(k => t[k] > now), at;
    if (nx) at = t[nx]; else { nx = "fajr"; const tm = new Date(now); tm.setDate(tm.getDate() + 1); at = prayerTimes(tm, loc.lat, loc.lng).fajr; }
    const list = Object.keys(NAMES).map(k => NAMES[k] + ": " + fmt(t[k])).join("\n");
    return { text: "الصلاة الجاية: " + NAMES[nx] + " الساعة " + fmt(at) + " (فاضل " + left(at) + ")\n\nمواقيت النهارده في " + loc.label + ":\n" + list, acts: [{ l: "📍 غيّر الموقع", f: () => askLocation(true) }] };
  }

  // ---------- العقل ----------
  function reply(raw) {
    const n = norm(raw), tokA = tokens(raw), tok = new Set(tokA);
    const has = (...ws) => ws.some(w => n.includes(norm(w)));
    const hasT = (...ws) => ws.some(w => tok.has(stem(norm(w))));
    let pre = "";
    if (has("السلام عليكم", "سلام عليكم")) pre = "وعليكم السلام ورحمة الله وبركاته 🤍\n";
    else if (hasT("اهلا", "هاي", "هلا", "مرحبا", "ازيك", "صباح", "مساء") && tokA.length <= 2 && !has("اذكار", "ورد")) pre = "أهلًا بيك 🤍\n";
    const done = r => { if (pre) r.text = pre + (r.text || ""); return r; };
    const rest = tokA.filter(w => !["سلام", "عليكم", "ورحمه", "رحمه", "وبركاته", "بركاته", "اهلا", "هاي", "هلا", "مرحبا", "ازيك", "صباح", "خير", "مساء", "نور"].includes(w));

    if (hasT("شكرا", "متشكر", "جزاك", "تسلم", "ميرسي") && rest.length <= 4) return done({ text: "وإياك يا رب 🤍 ادعيلنا ولكل اللي ساهم في التطبيق بالخير." });
    if (pre && rest.length === 0) return done({ ...HELP });

    // فتاوى → دار الإفتاء
    if (hasT("حكم", "حلال", "حرام", "يجوز", "جايز", "فتوي", "فتوه", "كفاره", "طلاق", "ميراث", "ورث", "نذر", "مكروه", "يبطل", "بيبطل", "بطلان") || has("ينفع اني", "ينفع ان", "هل يصح", "اعمل ايه لو", "يفطر"))
      return done({ text: "السؤال ده محتاج فتوى من متخصص، وأنا مساعد بسيط بيرد من محتوى التطبيق بس، ومش عايز أقولك حاجة غلط في دينك 🤍\nاسأل دار الإفتاء المصرية: اتصل بالرقم المختصر ١٠٧ أو من موقعهم.", acts: [ACT.iftaa()] });

    if (has("انت مين", "مين انت", "بتعمل ايه", "تقدر تعمل", "تعمل ايه", "اسمك", "بتعرف تعمل", "ساعدني ازاي") || n === "مساعده" || n === "help") return done({ ...HELP });
    if (hasT("تفسير", "تفسر", "معني") && has("ايه", "ايات", "سوره", "قران")) return done({ text: "التفسير مش موجود في التطبيق لسه 🤍 تقدر تقرأ الآية وتسمعها من المصحف، وللتفسير ارجع لتفسير موثوق زي «التفسير الميسر».", acts: [ACT.quran()] });
    if (has("مين عمل", "مين صاحب", "مين اللي عمل", "عن التطبيق", "التطبيق ده", "مين مطور"))
      return done({ text: "«صلاتي وأذكاري» صدقة جارية 🤍 مجاني ومن غير إعلانات، من صفحة «صدقة جارية» — Directed by Mostafa Gamal.\nادعوا لمن قام على هذا العمل ولوالديه بالرحمة والمغفرة.", acts: [ACT.fb(), ACT.share()] });
    if (hasT("فيسبوك", "فيس", "انستجرام", "انستا", "تيك", "تيكتوك", "صفحه"))
      return done({ text: "تابع صفحة «صدقة جارية» — أحاديث وأدعية وأذكار كل يوم 🤍", acts: [ACT.fb(), ACT.ig(), ACT.tt()] });
    if (has("شارك التطبيق", "انشر التطبيق", "ابعت التطبيق", "رابط التطبيق", "لينك التطبيق"))
      return done({ text: "ابعته لحبايبك وخد ثوابهم إن شاء الله 🤍", acts: [ACT.share()] });

    // الأذكار
    if (has("اذكار", "الاذكار", "ورد الصباح", "ورد المساء", "ذكر الصباح", "ذكر المساء") || (hasT("صباح", "مساء") && hasT("ذكر", "اذكار"))) {
      const m = has("بعد الصلاه", "بعد الصلوات", "بعد الفرض", "بعد السلام") ? "p" : has("مساء", "المسا", "بالليل", "الليل") ? "e" : has("صباح", "الصبح") ? "m" : (new Date().getHours() >= 12 ? "e" : "m");
      const nm = m === "m" ? "أذكار الصباح" : m === "e" ? "أذكار المساء" : "أذكار بعد الصلاة";
      const first = adhkarFor(m)[m === "p" ? 0 : 4];
      return done({ text: nm + " كاملة موجودة في التطبيق، وكل ذكر بعدّاد. أولها مثلًا:", items: [first && { t: first.text, s: first.s }], acts: [ACT.adhkar(m)] });
    }

    // سورة
    const si = n.indexOf("سوره");
    let sura = 0;
    if (si >= 0) {
      const after = tokens(n.slice(si + 4)).join("");
      sura = SURA_N.findIndex(x => after.startsWith(x)) + 1;
      if (!sura) { const num = parseInt(n.slice(si + 4).replace(/[٠-٩]/g, d => AR_DIGITS.indexOf(d)), 10); if (num >= 1 && num <= 114) sura = num; }
    } else if (has("اقرا", "اسمع", "تلاوه", "شغل", "شغللي", "قران", "مصحف")) {
      sura = SURA_N.findIndex(x => x.length >= 2 && tokA.includes(x)) + 1;
    }
    if (hasT("قصص", "قصه", "حكايه", "انبياء", "الانبياء")) return done({ text: "في التطبيق قصص الأنبياء الـ٢٥ اللي في القرآن، من آدم لسيدنا محمد ﷺ، ولكل قصة آيات ودروس ونسخة مبسّطة للأطفال 🧒", acts: [ACT.prophets()] });
    if (hasT("تفسير", "تفسيرها", "التفسير", "الميسر") || has("معنى الاية", "معني الايه", "يعني ايه الايه")) return done({ text: "افتح المصحف واضغط على أي آية، هيظهرلك التفسير الميسّر بتاعها تحتها، وتقدر تشاركه 📖", acts: [ACT.quran()] });
    if (sura) {
      if (sura === 18) return done({ text: "سورة الكهف — ١١٠ آية.", items: [{ t: "«من قرأ سورة الكهف في يوم الجمعة أضاء له من النور ما بين الجمعتين»", s: "صححه الألباني" }], acts: [ACT.sura(18), ACT.sura(18, true)] });
      return done({ text: "سورة " + SURA_NAMES[sura - 1] + " — رقم " + ar(sura) + " في المصحف، وعدد آياتها " + ar(SURA_AYAS[sura - 1]) + ".", acts: [ACT.sura(sura), ACT.sura(sura, true)] });
    }
    if (si >= 0) return done({ text: "مالقيتش السورة دي 🤔 اكتب اسمها زي ما هو في المصحف، مثلًا: سورة الملك، سورة يس، سورة الرحمن.", acts: [ACT.quran()] });
    if (hasT("كهف", "جمعه")) return done({ text: "سورة الكهف يوم الجمعة 🤍", items: [{ t: "«من قرأ سورة الكهف في يوم الجمعة أضاء له من النور ما بين الجمعتين»", s: "صححه الألباني" }], acts: [ACT.kahf()] });
    if (hasT("ختمه", "اختم", "ورد", "وردي")) return done({ text: "خطة الختمة وورد اليوم في صفحة القرآن 📖", acts: [ACT.wird(), ACT.quran()] });
    if (hasT("حفظ", "احفظ", "تكرار", "كرر") && has("ايه", "قران", "سوره", "ايات")) return done({ text: "عشان تحفظ: افتح المصحف ودوس على أي آية، هتلاقي «كرر الآية للحفظ» — تختار ٣ أو ٥ أو ١٠ مرات أو تكرار على طول، وكمان تقدر تخفي الآية وتسمّعها لنفسك.", acts: [ACT.quran()] });
    if (has("تحميل", "احمل", "من غير نت", "اوفلاين", "بدون نت")) return done({ text: "تقدر تحمّل أي سورة وتسمعها من غير نت: افتح السورة في المصحف ودوس «↓ تحميل» تحت. ونص المصحف كله شغال من غير نت أصلًا.", acts: [ACT.quran()] });
    if (hasT("قران", "مصحف", "قاري", "قراء", "العفاسي", "المعيقلي", "تلاوه")) return done({ text: "المصحف كامل برواية حفص، والتلاوات بصوت مشاري العفاسي وماهر المعيقلي. اكتبلي «سورة …» وأنا أفتحهالك.", acts: [ACT.quran()] });

    if (hasT("سبحه", "مسبحه", "سبح", "اسبح", "عداد", "تسابيح")) return done({ text: "السبحة فيها سبحان الله، والحمد لله، والله أكبر، والاستغفار، والصلاة على النبي ﷺ وغيرهم، وبتعدّ إجمالي يومك.", items: [H("كلمتان خفيفتان")], acts: [ACT.tasbeeh()] });
    if (hasT("قبله", "اتجاه", "الكعبه", "كعبه")) {
      let deg = ""; try { deg = "\nالقبلة من " + loc.label + " على زاوية " + ar(Math.round(qiblaBearing(loc.lat, loc.lng))) + "° من الشمال."; } catch (e) {}
      return done({ text: "افتح البوصلة وحط الموبايل مفرود وبعيد عن المعادن، والسجادة هتلف ناحية القبلة." + deg, acts: [ACT.qibla()] });
    }
    if (hasT("زكاه", "نصاب", "زكي", "ازكي")) return done({ text: "حاسبة الزكاة بتجمع فلوسك ودهبك وتجارتك وتطرح الديون، وتقولك وصلت للنصاب ولا لأ، وتحسبلك ٢٫٥٪. وفي أي حالة خاصة اسأل دار الإفتاء.", items: [H("بني الإسلام")], acts: [ACT.zakat()] });
    if (hasT("رمضان", "امساكيه", "سحور", "اسحر", "صيام", "صايم", "صوم")) return done({ text: "إمساكية رمضان محسوبة لموقعك، فيها الإمساك والفجر والمغرب لكل يوم 🌙", acts: [ACT.ramadan()] });

    // مواقيت
    if (has("مواعيد", "مواقيت", "ميعاد", "امتي", "امته", "الصلاه الجايه", "الصلاه الجاي", "فاضل", "باقي", "كام") || Object.values(P_WORDS).flat().some(w => tok.has(stem(norm(w)))) || has("اذان", "الاذان") && has("امتي", "كام", "فاضل"))
      if (!has("دعاء", "حديث") || has("امتي", "مواعيد", "ميعاد", "فاضل")) return done(prayerAnswer(tok));

    // إعدادات وأسئلة عن التطبيق
    if (hasT("اشعار", "اشعارات", "تنبيه", "تنبيهات", "منبه", "اذان", "صوت", "تذكير"))
      return done({ text: "من الإعدادات تقدر تشغّل: تنبيه بمواعيد الصلاة، وتذكير أذكار الصباح والمساء، وتذكير الكهف يوم الجمعة، وتذكير الصلاة على النبي ﷺ كل ساعة. لو الإشعارات مش بتوصل، اتأكد إنك سمحت للتطبيق بالإشعارات والمنبهات من إعدادات الموبايل.", acts: [ACT.settings()] });
    if (hasT("ليلي", "غامق", "فاتح", "دارك", "الوان", "شكل", "ثيم")) return done({ text: "من الإعدادات ← الشكل: «تلقائي» بيخلي التطبيق فاتح من الفجر للمغرب وليلي بعد المغرب، أو تختار فاتح أو ليلي على طول.", acts: [ACT.settings()] });
    if (hasT("موقع", "موقعي", "مكان", "مدينه", "بلد", "مكاني", "لوكيشن")) return done({ text: "موقعك دلوقتي: " + loc.label + ". المواقيت محسوبة بطريقة الهيئة المصرية العامة للمساحة.", acts: [{ l: "📍 حدّث موقعي", f: () => askLocation(true) }] });
    if (hasT("اطفال", "طفل", "للاطفال", "صغير", "صغيره", "اركان")) return done({ text: "ركن الأطفال فيه أدعية اليوم بشكل بسيط ونجوم تشجيع ⭐ وأركان الإسلام والإيمان.", items: [K("قبل الأكل"), K("قبل النوم")], acts: [ACT.kids()] });

    // موضوعات الأدعية والأحاديث
    const wantH = hasT("حديث", "احاديث") && !hasT("دعاء", "ادعيه"), wantD = hasT("دعاء", "ادعيه", "ادعي", "اقول");
    let best = null, bs = 0;
    const tm = w => { w = stem(w); return tok.has(w) || (w.length >= 3 && tokA.some(x => x.startsWith(w))); };
    TOPICS.forEach(tp => { const s = tp.w.filter(w => w.includes(" ") ? n.includes(w) : tm(w)).length; if (s > bs) { bs = s; best = tp; } });
    if (best) {
      let items = best.items().filter(Boolean);
      if (wantH && items.some(x => x.h)) items = items.filter(x => x.h);
      else if (wantD && items.some(x => !x.h)) items = items.filter(x => !x.h);
      return done({ text: best.intro || "", items, acts: (best.act || []).map(a => ACT[a]()) });
    }

    // بحث عام في المحتوى
    const q = tokA.filter(w => w.length > 1 && !STOP.has(w));
    if (q.length) {
      const scored = ALL.map(x => ({ x, s: q.filter(w => x.tok.has(w) || [...x.tok].some(y => y.length > 3 && w.length > 3 && (y.startsWith(w) || w.startsWith(y)))).length }))
        .filter(o => o.s > 0 && (!wantH || o.x.h) && (!wantD || !o.x.h)).sort((a, b) => b.s - a.s).slice(0, 3);
      if (scored.length) return done({ text: "ده اللي لقيته في التطبيق:", items: scored.map(o => o.x) });
    }
    if (wantH) { const h = HADITH[dayOfYear() % HADITH.length]; return done({ text: "حديث اليوم:", items: [{ t: hadithText(h), s: h.s }], acts: [ACT.hadith()] }); }
    if (wantD) { const d = DUA[dayOfYear() % DUA.length]; return done({ text: "دعاء اليوم:", items: [d], chips: ["دعاء للمذاكرة", "دعاء الهم والحزن", "دعاء للوالدين", "دعاء الرزق", "دعاء السفر"] }); }

    return done({ text: "مالقيتش رد على ده في محتوى التطبيق 🤍 أنا بدوّر في الأذكار والأدعية والأحاديث اللي فيه بس. جرّب تكتبها بطريقة تانية، أو اختار من دول:", chips: SUGGEST });
  }

  let wantName = false;
  function typing(fn) { const t = mk("div", "msg bot typing"); t.innerHTML = "<i></i><i></i><i></i>"; log.appendChild(t); scrollEnd(); setTimeout(() => { t.remove(); fn(); }, 650); }
  function ask(q) {
    q = String(q || "").trim(); if (!q) return;
    addUser(q);
    if (wantName) {
      wantName = false;
      const n = q.replace(/^(انا|أنا|اسمي|إسمي|ناديني|نادينى)\s+/, "").split(/\s+/).slice(0, 2).join(" ").slice(0, 20);
      store.set("userName", n);
      typing(() => addBot({ text: "تشرفت بيك يا " + n + " 🤍\nدلوقتي اسألني عن أي حاجة: دعاء، حديث، ذِكر، ميعاد صلاة، أو سورة تحب تقراها.", chips: SUGGEST }));
      return;
    }
    let r; try { r = reply(q); } catch (e) { r = { text: "حصلت مشكلة صغيرة، جرّب تاني 🙏" }; }
    typing(() => addBot(r));
  }

  function greet() {
    const name = store.get("userName", ""), h = new Date().getHours();
    const hi = h < 12 ? "صباح الخير" : "مساء الخير";
    if (!name) {
      wantName = true;
      addBot({ text: "السلام عليكم ورحمة الله وبركاته 🤍\nأهلاً بيك، " + hi + "\nأنا مساعدك في «صلاتي وأذكاري» ✨\nقبل ما نبدأ.. تحب أناديك بإيه؟ اكتب اسمك 🤍" });
      return;
    }
    addBot({ text: "السلام عليكم ورحمة الله وبركاته 🤍\nأهلاً بيك يا " + name + "، " + hi + "\nأنا مساعدك في «صلاتي وأذكاري» ✨\nموجود معاك ٢٤ ساعة أدوّرلك على أي دعاء أو حديث أو ذِكر من التطبيق، وأقولك مواقيت الصلاة، وأفتحلك أي سورة\nخلّينا نبدأ، أساعدك إزاي؟", chips: SUGGEST });
  }
  $("chatForm").onsubmit = e => { e.preventDefault(); const i = $("chatIn"); ask(i.value); i.value = ""; };
  let started = false;
  window.openChat = () => {
    goPage("chat", "مساعدك");
    if (!started) { started = true; greet(); }
  };
  document.querySelectorAll("[data-chat]").forEach(b => b.onclick = window.openChat);
  window._chatReply = reply; // للاختبار
})();
