// يظبط مشروع أندرويد بعد "npx cap add android"
const fs = require("fs"), path = require("path");
const A = path.join(__dirname, "android");
const VERSION_CODE = 36, VERSION_NAME = "1.11.0";

// 1) الصلاحيات
const mf = path.join(A, "app/src/main/AndroidManifest.xml");
let m = fs.readFileSync(mf, "utf8");
const perms = ["android.permission.POST_NOTIFICATIONS", "android.permission.SCHEDULE_EXACT_ALARM",
  "android.permission.RECEIVE_BOOT_COMPLETED", "android.permission.VIBRATE", "android.permission.WAKE_LOCK",
  "android.permission.ACCESS_COARSE_LOCATION", "android.permission.ACCESS_FINE_LOCATION",
  "android.permission.MODIFY_AUDIO_SETTINGS", "android.permission.FOREGROUND_SERVICE",
  "android.permission.FOREGROUND_SERVICE_MEDIA_PLAYBACK"];
const add = perms.filter(p => !m.includes(`"${p}"`)).map(p => `    <uses-permission android:name="${p}" />`).join("\n");
m = m.replace(/<\/manifest>\s*$/, add + "\n</manifest>\n");
// ويدجت الصلاة الجاية
if (!m.includes(".PrayerWidget")) m = m.replace(/<\/application>/, `    <receiver android:name=".PrayerWidget" android:exported="false">
            <intent-filter>
                <action android:name="android.appwidget.action.APPWIDGET_UPDATE" />
                <action android:name="android.intent.action.BOOT_COMPLETED" />
                <action android:name="android.intent.action.TIME_SET" />
                <action android:name="android.intent.action.TIMEZONE_CHANGED" />
                <action android:name="com.sadaqajariya.salati.WIDGET_TICK" />
            </intent-filter>
            <meta-data android:name="android.appwidget.provider" android:resource="@xml/prayer_widget_info" />
        </receiver>
    </application>`);
// التذكير الصوتي (على صوت المنبّه)
if (!m.includes(".VoiceReceiver")) m = m.replace(/<\/application>/, `    <receiver android:name=".VoiceReceiver" android:exported="false">
            <intent-filter>
                <action android:name="android.intent.action.BOOT_COMPLETED" />
                <action android:name="android.intent.action.MY_PACKAGE_REPLACED" />
                <action android:name="android.intent.action.TIME_SET" />
                <action android:name="android.intent.action.TIMEZONE_CHANGED" />
            </intent-filter>
        </receiver>
    </application>`);
// خدمة تشغيل الأذان للآخر
if (!m.includes(".VoiceService")) m = m.replace(/<\/application>/, `    <service android:name=".VoiceService" android:exported="false" android:foregroundServiceType="mediaPlayback" />
    </application>`);
// مشاركة الصور (FileProvider خاص بينا)
if (!m.includes(".shareimg")) m = m.replace(/<\/application>/, `    <provider android:name="androidx.core.content.FileProvider" android:authorities="\${applicationId}.shareimg" android:exported="false" android:grantUriPermissions="true">
            <meta-data android:name="android.support.FILE_PROVIDER_PATHS" android:resource="@xml/share_paths" />
        </provider>
    </application>`);
// أندرويد أوتو: مشغّل القرآن والأذكار على شاشة العربية
if (!m.includes(".CarMediaService")) m = m.replace(/<\/application>/, `    <service android:name=".CarMediaService" android:exported="true" android:foregroundServiceType="mediaPlayback">
            <intent-filter>
                <action android:name="android.media.browse.MediaBrowserService" />
            </intent-filter>
        </service>
        <receiver android:name="androidx.media.session.MediaButtonReceiver" android:exported="true">
            <intent-filter>
                <action android:name="android.intent.action.MEDIA_BUTTON" />
            </intent-filter>
        </receiver>
        <meta-data android:name="com.google.android.gms.car.application" android:resource="@xml/automotive_app_desc" />
    </application>`);
// Firebase Analytics من غير معرّف الإعلانات (التطبيق مفيهوش إعلانات، ومتسجّل كده في Play Console)
if (!m.includes("xmlns:tools")) m = m.replace(/<manifest\b/, '<manifest xmlns:tools="http://schemas.android.com/tools"');
if (!m.includes("permission.AD_ID")) m = m.replace(/<application\b/, '<uses-permission android:name="com.google.android.gms.permission.AD_ID" tools:node="remove" />\n    <application');
if (!m.includes("google_analytics_adid_collection_enabled")) m = m.replace(/<\/application>/, `    <meta-data android:name="google_analytics_adid_collection_enabled" android:value="false" />
    </application>`);
// Firebase: شكل ولون إشعارات الرسايل العامة
if (!m.includes("default_notification_icon")) m = m.replace(/<\/application>/, `    <meta-data android:name="com.google.firebase.messaging.default_notification_icon" android:resource="@drawable/ic_stat_notify" />
        <meta-data android:name="com.google.firebase.messaging.default_notification_color" android:resource="@color/salati_notif" />
        <meta-data android:name="com.google.firebase.messaging.default_notification_channel_id" android:value="general" />
    </application>`);
fs.writeFileSync(mf, m);

// 2) رقم النسخة
const bg = path.join(A, "app/build.gradle");
let g = fs.readFileSync(bg, "utf8");
// مكتبة التحديث من جوه التطبيق (Google Play In-App Updates)
if (!g.includes("com.google.android.play:app-update")) g = g.replace(/dependencies\s*\{/, "dependencies {\n    implementation 'com.google.android.play:app-update:2.1.0'");
// تقييم التطبيق من جوه التطبيق (Google Play In-App Review)
if (!g.includes("com.google.android.play:review")) g = g.replace(/dependencies\s*\{/, "dependencies {\n    implementation 'com.google.android.play:review:2.0.2'");
// مشغّل الصوت لأندرويد أوتو
if (!g.includes("androidx.media:media")) g = g.replace(/dependencies\s*\{/, "dependencies {\n    implementation 'androidx.media:media:1.7.0'");
// الإشعارات العامة (WorkManager)
if (!g.includes("androidx.work:work-runtime")) g = g.replace(/dependencies\s*\{/, "dependencies {\n    implementation 'androidx.work:work-runtime:2.10.0'");
// Firebase: الإحصائيات وتقارير الأعطال
if (!g.includes("firebase-bom")) g = g.replace(/dependencies\s*\{/, "dependencies {\n    implementation platform('com.google.firebase:firebase-bom:33.7.0')\n    implementation 'com.google.firebase:firebase-analytics'");
const rg = path.join(A, "build.gradle");
let root = fs.readFileSync(rg, "utf8");
if (!root.includes("firebase-crashlytics-gradle")) root = root.replace(/(classpath\s+['"]com\.google\.gms:google-services:[^'"]+['"])/, "$1\n        classpath 'com.google.firebase:firebase-crashlytics-gradle:3.0.2'");
fs.writeFileSync(rg, root);
// Crashlytics بس لو الـ plugin اتضاف (من غيره المكتبة بتقفل التطبيق)
if (root.includes("firebase-crashlytics-gradle") && !g.includes("com.google.firebase.crashlytics")) {
  g = g.replace(/dependencies\s*\{/, "dependencies {\n    implementation 'com.google.firebase:firebase-crashlytics'");
  g += "\napply plugin: 'com.google.firebase.crashlytics'\n";
}
console.log("crashlytics:", root.includes("firebase-crashlytics-gradle"));
g = g.replace(/versionCode\s+\d+/, "versionCode " + VERSION_CODE).replace(/versionName\s+"[^"]*"/, `versionName "${VERSION_NAME}"`);
fs.writeFileSync(bg, g);

// 2.5) قواعد R8 (نسخة Play Store بتتضغط): نحافظ على WorkManager/Room وكلاسات التطبيق اللي بتتنادى بالاسم
const pg = path.join(A, "app/proguard-rules.pro");
let pr = fs.existsSync(pg) ? fs.readFileSync(pg, "utf8") : "";
if (!pr.includes("salati-keep")) {
  pr += `
# salati-keep
-keep class com.sadaqajariya.salati.** { *; }
-keep class androidx.work.** { *; }
-keep class * extends androidx.room.RoomDatabase { <init>(); }
-keep class androidx.room.** { *; }
-dontwarn androidx.work.**
`;
  fs.writeFileSync(pg, pr);
}

// 3) Target SDK 36 على الأقل (شرط جوجل بلاي)
const vg = path.join(A, "variables.gradle");
let v = fs.readFileSync(vg, "utf8");
v = v.replace(/(compileSdkVersion|targetSdkVersion)\s*=\s*(\d+)/g, (s, k, n) => `${k} = ${Math.max(+n, 36)}`);
fs.writeFileSync(vg, v);

// 3.5) ملف Firebase
fs.copyFileSync(path.join(__dirname, "google-services.json"), path.join(A, "app/google-services.json"));
const colors = path.join(A, "app/src/main/res/values/salati_colors.xml");
fs.mkdirSync(path.dirname(colors), { recursive: true });
fs.writeFileSync(colors, '<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="salati_notif">#5a3620</color>\n</resources>\n');

// 4) الأيقونات
const res = path.join(A, "app/src/main/res");
const any = path.join(res, "mipmap-anydpi-v26");
if (fs.existsSync(any)) fs.rmSync(any, { recursive: true });
const src = path.join(__dirname, "res");
for (const d of fs.readdirSync(src)) {
  fs.mkdirSync(path.join(res, d), { recursive: true });
  for (const f of fs.readdirSync(path.join(src, d))) fs.copyFileSync(path.join(src, d, f), path.join(res, d, f));
}
// 5) كود الويدجت + الجسر (Java)
const jdir = path.join(A, "app/src/main/java/com/sadaqajariya/salati");
fs.mkdirSync(jdir, { recursive: true });
for (const f of fs.readdirSync(path.join(__dirname, "java"))) fs.copyFileSync(path.join(__dirname, "java", f), path.join(jdir, f));
console.log("patched:", { VERSION_CODE, VERSION_NAME, sdk: v.match(/targetSdkVersion\s*=\s*\d+/)[0] });
