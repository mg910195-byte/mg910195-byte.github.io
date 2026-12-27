// يظبط مشروع الآيفون بعد "npx cap add ios"
// node ios/patch.js <مكان فولدر native>
const fs = require("fs"), path = require("path");
const NATIVE = path.resolve(process.argv[2] || "native");
const APP = path.join(NATIVE, "ios/App/App");
const VERSION = "1.11.0", BUILD = process.env.IOS_BUILD || "1";

// 1) Info.plist: الاسم، رسائل الإذن، الصوت في الخلفية، التشفير
const plistPath = path.join(APP, "Info.plist");
let p = fs.readFileSync(plistPath, "utf8");
function setKey(key, xml) {
  const re = new RegExp(`\\s*<key>${key}</key>\\s*(<string>[^<]*</string>|<true/>|<false/>|<array>[\\s\\S]*?</array>)`);
  p = re.test(p) ? p.replace(re, `\n\t<key>${key}</key>\n\t${xml}`) : p.replace(/<\/dict>\s*<\/plist>\s*$/, `\t<key>${key}</key>\n\t${xml}\n</dict>\n</plist>\n`);
}
setKey("CFBundleDisplayName", "<string>صلاتي وأذكاري</string>");
setKey("CFBundleShortVersionString", `<string>${VERSION}</string>`);
setKey("CFBundleVersion", `<string>${BUILD}</string>`);
setKey("CFBundleDevelopmentRegion", "<string>ar</string>");
setKey("NSLocationWhenInUseUsageDescription", "<string>بنستخدم موقعك عشان نحسب مواعيد الصلاة واتجاه القبلة لمدينتك بالظبط.</string>");
setKey("UIBackgroundModes", "<array>\n\t\t<string>audio</string>\n\t</array>");
setKey("ITSAppUsesNonExemptEncryption", "<false/>");
setKey("UISupportedInterfaceOrientations", "<array>\n\t\t<string>UIInterfaceOrientationPortrait</string>\n\t</array>");
fs.writeFileSync(plistPath, p);

// 2) أصوات الإشعارات (أقل من ٣٠ ثانية) جوه التطبيق
const snd = [path.join(__dirname, "sounds"), path.join(NATIVE, "res/raw")];
const files = ["adhan_hamathani_ios.wav", "adhan_fajr_ios.wav", "salawat_voice.wav"];
for (const f of files) {
  const src = snd.map(d => path.join(d, f)).find(fs.existsSync);
  if (!src) { console.error("missing sound", f); process.exit(1); }
  fs.copyFileSync(src, path.join(APP, f));
}
fs.writeFileSync(path.join(__dirname, "sounds.txt"), files.join("\n") + "\n");

// 3) الأيقونة: ١٠٢٤×١٠٢٤ (اتعملت في الـ workflow)
const icon = path.join(__dirname, "AppIcon-1024.png");
const iconDir = path.join(APP, "Assets.xcassets/AppIcon.appiconset");
if (fs.existsSync(icon) && fs.existsSync(iconDir)) {
  for (const f of fs.readdirSync(iconDir)) if (f.endsWith(".png")) fs.copyFileSync(icon, path.join(iconDir, f));
}
console.log("ios patched", VERSION, BUILD);
