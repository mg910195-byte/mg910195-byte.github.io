// يبني quran.js من نص Tanzil (عثماني) + بيانات الصفحات، و reciters.js من MP3Quran
const fs = require("fs");
const txt = fs.readFileSync("/tmp/quran-uthmani.txt", "utf8");
const meta = fs.readFileSync("/tmp/quran-data.js", "utf8");
const QuranData = new Function(meta + "; return QuranData;")();
const ayat = Array.from({ length: 114 }, () => []);
for (const line of txt.split(/\r?\n/)) {
  const m = line.match(/^(\d+)\|(\d+)\|(.*)$/); if (!m) continue;
  ayat[+m[1] - 1][+m[2] - 1] = m[3];
}
const total = ayat.reduce((s, a) => s + a.length, 0);
if (total !== 6236) throw new Error("ayah count " + total);
const suras = QuranData.Sura.slice(1, 115).map(s => ({ ayas: s[1], name: s[4], type: s[7] }));
const pages = QuranData.Page.slice(1, 605).map(p => [p[0], p[1]]);
const juz = QuranData.Juz.slice(1, 31).map(p => [p[0], p[1]]);
const credit = (txt.match(/#[\s\S]*$/) || [""])[0];
fs.writeFileSync("quran.js",
  "// Tanzil Quran Text (Uthmani). Copyright (C) 2007-2026 Tanzil Project. License: Creative Commons Attribution 3.0.\n" +
  "// This copy of the Quran text is carefully produced, highly verified and continuously monitored by a group of specialists in Tanzil Project.\n" +
  "// Permission is granted to copy and distribute verbatim copies of this text, but CHANGING IT IS NOT ALLOWED. Source: https://tanzil.net\n" +
  "window.QURAN=" + JSON.stringify({ ayat, suras, pages, juz }) + ";\n");
const R = JSON.parse(fs.readFileSync("/tmp/reciters.json", "utf8")).reciters;
const want = [["مشاري", "العفاسي"], ["ماهر", "المعيقلي"]];
const out = [];
for (const w of want) {
  const r = R.find(x => w.every(k => x.name.includes(k)));
  if (!r) throw new Error("reciter not found " + w);
  const m = r.moshaf.filter(m => +m.surah_total === 114).sort((a, b) => (/مرتل/.test(b.name) - /مرتل/.test(a.name)))[0] || r.moshaf[0];
  out.push({ id: r.id, name: r.name, moshaf: m.name, server: m.server, surahs: m.surah_list.split(",").map(Number) });
}
fs.writeFileSync("reciters.js", "// تلاوات من MP3Quran.net\nwindow.RECITERS=" + JSON.stringify(out) + ";\n");
console.log("ok", total, out.map(o => o.name + " " + o.server + " " + o.moshaf));
