// يبني tafsir.js (التفسير الميسّر — مجمع الملك فهد) من الملف اللي نزل في /tmp
// المصدر الأول: Tanzil (sura|aya|text) — الاحتياطي: tafsir_api (JSON لكل سورة)
const fs = require("fs");
const N = [7,286,200,176,120,165,206,75,129,109,123,111,43,52,99,128,111,110,98,135,112,78,118,64,77,227,93,88,69,60,34,30,73,54,45,83,182,88,75,85,54,53,89,59,37,35,38,29,18,45,60,49,62,55,78,96,29,22,24,13,14,11,11,18,12,12,30,52,52,44,28,28,20,56,40,31,50,40,46,42,29,19,36,25,22,17,19,26,30,20,15,21,11,8,8,19,5,8,8,11,11,8,3,9,5,4,7,3,6,3,5,4,5,6];
const T = N.map(n => Array(n).fill(""));
let src = "";
const clean = s => String(s || "").replace(/\s+/g, " ").trim();

if (fs.existsSync("/tmp/muyassar.txt")) {
  for (const line of fs.readFileSync("/tmp/muyassar.txt", "utf8").split(/\r?\n/)) {
    const m = line.match(/^(\d+)\|(\d+)\|(.*)$/); if (!m) continue;
    const s = +m[1], a = +m[2]; if (T[s - 1] && a <= N[s - 1]) T[s - 1][a - 1] = clean(m[3]);
  }
  src = "tanzil";
}
let missing = T.reduce((c, x) => c + x.filter(v => !v).length, 0);
if (missing && fs.existsSync("/tmp/tafsir-json")) {
  for (let s = 1; s <= 114; s++) {
    const f = `/tmp/tafsir-json/${s}.json`; if (!fs.existsSync(f)) continue;
    const j = JSON.parse(fs.readFileSync(f, "utf8"));
    for (const x of (j.ayahs || j)) { const a = +(x.ayah || x.verse || x.aya); if (a && a <= N[s - 1] && !T[s - 1][a - 1]) T[s - 1][a - 1] = clean(x.text); }
  }
  src += "+tafsir_api";
  missing = T.reduce((c, x) => c + x.filter(v => !v).length, 0);
}
if (missing) throw new Error("missing tafsir for " + missing + " ayat (" + src + ")");
if (!/الحمد|الثناء/.test(T[0][1])) throw new Error("unexpected text in 1:2 -> " + T[0][1]);
fs.writeFileSync("tafsir.js",
  "// التفسير الميسّر — إعداد نخبة من العلماء، مجمع الملك فهد لطباعة المصحف الشريف (" + src + ")\n" +
  "window.TAFSIR=" + JSON.stringify(T) + ";\n");
console.log("ok", src, fs.statSync("tafsir.js").size, "bytes;", "1:1 =", T[0][0].slice(0, 80));
