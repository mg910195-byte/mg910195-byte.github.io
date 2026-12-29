package com.sadaqajariya.salati;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.res.AssetFileDescriptor;
import android.media.AudioAttributes;
import android.media.AudioManager;
import android.media.MediaPlayer;
import android.os.Build;
import androidx.core.app.NotificationCompat;
import org.json.JSONArray;
import org.json.JSONObject;

// التذكير الصوتي (الأذان، والصلاة على النبي ﷺ، وأذكار كل ساعة):
// بيشتغل على صوت المنبّه، فمش مربوط بصوت الإشعارات، ومستواه بيتظبط من جوه التطبيق.
public class VoicePlayer {
    public static final String PREFS = "salati_voice";
    public static final String ACTION_FIRE = "com.sadaqajariya.salati.VOICE_FIRE";
    public static final String ACTION_STOP = "com.sadaqajariya.salati.VOICE_STOP";
    private static final String CHANNEL = "voice_alerts";
    private static final int NOTIF_ID = 4242;

    private static MediaPlayer player;
    private static int savedVol = -1;
    private static Runnable onDone;
    private static int session = 0;
    private static String curTitle, curBody;

    public static SharedPreferences prefs(Context c) { return c.getSharedPreferences(PREFS, 0); }

    // ---------- المواعيد ----------
    public static void saveSchedule(Context c, String json) {
        prefs(c).edit().putString("items", json).apply();
        scheduleNext(c);
    }

    private static PendingIntent fireIntent(Context c) {
        Intent i = new Intent(c, VoiceReceiver.class).setAction(ACTION_FIRE);
        return PendingIntent.getBroadcast(c, 4243, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    public static void scheduleNext(Context c) {
        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;
        PendingIntent pi = fireIntent(c);
        am.cancel(pi);
        SharedPreferences p = prefs(c);
        long now = System.currentTimeMillis(), last = p.getLong("lastAt", 0);
        JSONObject next = null;
        try {
            JSONArray a = new JSONArray(p.getString("items", "[]"));
            for (int i = 0; i < a.length(); i++) {
                JSONObject o = a.getJSONObject(i);
                long at = o.optLong("at", 0);
                if (at > now + 1000 && at > last && (next == null || at < next.optLong("at", Long.MAX_VALUE))) next = o;
            }
        } catch (Exception ignored) { }
        if (next == null) { p.edit().remove("next").apply(); return; }
        p.edit().putString("next", next.toString()).apply();
        long at = next.optLong("at", 0);
        try {
            if (Build.VERSION.SDK_INT >= 31 && !am.canScheduleExactAlarms()) am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi);
            else am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi);
        } catch (SecurityException e) {
            am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi);
        }
    }

    // ---------- الإشعار ----------
    public static final int NOTIF_ID_PUBLIC = NOTIF_ID;

    public static Notification build(Context c, String title, String body, boolean withStop) {
        NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
        if (Build.VERSION.SDK_INT >= 26 && nm != null) {
            NotificationChannel ch = new NotificationChannel(CHANNEL, "التذكير الصوتي والأذان", NotificationManager.IMPORTANCE_HIGH);
            ch.setSound(null, null);
            ch.enableVibration(true);
            ch.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
            nm.createNotificationChannel(ch);
        }
        int icon = c.getResources().getIdentifier("ic_stat_notify", "drawable", c.getPackageName());
        if (icon == 0) icon = c.getApplicationInfo().icon;
        NotificationCompat.Builder b = new NotificationCompat.Builder(c, CHANNEL)
                .setSmallIcon(icon)
                .setContentTitle(title == null ? "صلاتي وأذكاري" : title)
                .setContentText(body == null ? "" : body)
                .setStyle(new NotificationCompat.BigTextStyle().bigText(body == null ? "" : body))
                .setColor(0xFF5A3620)
                .setPriority(NotificationCompat.PRIORITY_HIGH)
                .setCategory(NotificationCompat.CATEGORY_REMINDER)
                .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
                .setOnlyAlertOnce(true)
                .setAutoCancel(true);
        Intent open = c.getPackageManager().getLaunchIntentForPackage(c.getPackageName());
        if (open != null) b.setContentIntent(PendingIntent.getActivity(c, 4244, open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
        if (withStop) {
            Intent stop = new Intent(c, VoiceReceiver.class).setAction(ACTION_STOP);
            PendingIntent sp = PendingIntent.getBroadcast(c, 4245, stop, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
            b.addAction(0, "إيقاف الصوت", sp);
            b.setDeleteIntent(sp);
        }
        return b.build();
    }

    private static void notifyUser(Context c, String title, String body, boolean withStop) {
        try {
            NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm == null) return;
            nm.notify(NOTIF_ID, build(c, title, body, withStop));
        } catch (Exception ignored) { }
    }

    // ---------- التشغيل ----------
    public static int currentSession() { return session; }
    public static synchronized boolean playing() { return player != null; }

    // force = true: تجربة من الإعدادات (بيتجاهل وضع الصامت)
    public static synchronized void play(Context ctx, String sound, String title, String body, Runnable done, boolean force) {
        final Context c = ctx.getApplicationContext();
        stop(c);
        session++;
        onDone = done;
        curTitle = title; curBody = body;
        SharedPreferences p = prefs(c);
        int vol = p.getInt("volume", 90);
        boolean respect = p.getBoolean("respectSilent", true);
        AudioManager am = (AudioManager) c.getSystemService(Context.AUDIO_SERVICE);
        boolean silent = am != null && am.getRingerMode() != AudioManager.RINGER_MODE_NORMAL;
        int res = c.getResources().getIdentifier(sound == null ? "" : sound, "raw", c.getPackageName());
        boolean mute = res == 0 || vol <= 0 || (!force && respect && silent);
        if (title != null) notifyUser(c, title, body, !mute);
        if (mute) { finish(); return; }
        // متوصّل بأندرويد أوتو: الصوت يطلع كميديا من سماعات العربية، من غير ما نغيّر صوت المنبّه
        final boolean car = CarMediaService.carConnected(c);
        try {
            if (am != null && !car) {
                int max = am.getStreamMaxVolume(AudioManager.STREAM_ALARM);
                int target = Math.max(1, Math.round(max * vol / 100f));
                savedVol = am.getStreamVolume(AudioManager.STREAM_ALARM);
                try { am.setStreamVolume(AudioManager.STREAM_ALARM, target, 0); } catch (Exception e) { savedVol = -1; }
            }
            MediaPlayer mp = new MediaPlayer();
            mp.setAudioAttributes(new AudioAttributes.Builder()
                    .setUsage(car ? AudioAttributes.USAGE_MEDIA : AudioAttributes.USAGE_ALARM)
                    .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
                    .build());
            AssetFileDescriptor afd = c.getResources().openRawResourceFd(res);
            mp.setDataSource(afd.getFileDescriptor(), afd.getStartOffset(), afd.getLength());
            afd.close();
            // دعاء النبي ﷺ بعد الأذان: يشتغل على طول أول ما الأذان يخلص (لو المستخدم موقّفش الأذان)
            mp.setOnCompletionListener(m -> {
                if (sound != null && sound.startsWith("adhan_")) {
                    Runnable d;
                    synchronized (VoicePlayer.class) { d = onDone; onDone = null; }
                    stop(c);
                    play(c, "dua_adhan", "🤲 دعاء بعد الأذان",
                            "اللهم رب هذه الدعوة التامة، والصلاة القائمة، آت محمدًا الوسيلة والفضيلة، وابعثه مقامًا محمودًا الذي وعدته", d, force);
                } else stop(c);
            });
            mp.setOnErrorListener((m, what, extra) -> { stop(c); return true; });
            mp.prepare();
            player = mp;
            try { CarMediaService.voiceStarted(title, mp.getDuration()); } catch (Throwable ignored) { }
            mp.start();
        } catch (Exception e) {
            stop(c);
        }
    }

    public static synchronized void stop(Context c) {
        boolean wasPlaying = player != null;
        if (player != null) {
            try { player.stop(); } catch (Exception ignored) { }
            try { player.release(); } catch (Exception ignored) { }
            player = null;
        }
        if (savedVol >= 0) {
            try {
                AudioManager am = (AudioManager) c.getSystemService(Context.AUDIO_SERVICE);
                if (am != null) am.setStreamVolume(AudioManager.STREAM_ALARM, savedVol, 0);
            } catch (Exception ignored) { }
            savedVol = -1;
        }
        // نشيل زرار «إيقاف الصوت» من الإشعار بعد ما الصوت يخلص
        if (wasPlaying && curTitle != null) notifyUser(c, curTitle, curBody, false);
        if (wasPlaying) { try { CarMediaService.voiceEnded(); } catch (Throwable ignored) { } }
        finish();
    }

    private static void finish() {
        Runnable d = onDone;
        onDone = null;
        if (d != null) { try { d.run(); } catch (Exception ignored) { } }
    }
}
