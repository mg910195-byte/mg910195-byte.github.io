package com.sadaqajariya.salati;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Handler;
import android.os.Looper;
import java.util.concurrent.atomic.AtomicBoolean;
import org.json.JSONObject;

// بيستقبل ميعاد التذكير الصوتي، وزرار «إيقاف الصوت»، وإعادة تشغيل الموبايل
public class VoiceReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context ctx, Intent intent) {
        final Context c = ctx.getApplicationContext();
        CrashLog.install(c);
        String a = intent.getAction();
        if (VoicePlayer.ACTION_STOP.equals(a)) { VoicePlayer.stop(c); return; }
        if (!VoicePlayer.ACTION_FIRE.equals(a)) { VoicePlayer.scheduleNext(c); return; } // بعد إعادة التشغيل أو تغيير الوقت

        final PendingResult pr = goAsync();
        final AtomicBoolean finished = new AtomicBoolean(false);
        final Runnable done = () -> { if (finished.compareAndSet(false, true)) { try { pr.finish(); } catch (Exception ignored) { } } };

        SharedPreferences p = VoicePlayer.prefs(c);
        JSONObject n = null;
        try { n = new JSONObject(p.getString("next", "{}")); } catch (Exception ignored) { }
        long now = System.currentTimeMillis();
        long at = n == null ? 0 : n.optLong("at", 0);
        boolean onTime = at > 0 && Math.abs(now - at) < 10 * 60000L; // لو اتأخر أكتر من ١٠ دقايق منشغّلوش
        if (at > 0) p.edit().putLong("lastAt", at).apply();
        VoicePlayer.scheduleNext(c);

        if (!onTime) { done.run(); return; }
        // الأفضل: خدمة في المقدمة عشان الأذان يكمل للآخر
        try {
            VoiceService.start(c, n.optString("sound", "salawat_voice"), n.optString("title", null), n.optString("body", ""));
            done.run();
            return;
        } catch (Exception ignored) { }
        VoicePlayer.play(c, n.optString("sound", "salawat_voice"), n.optString("title", null), n.optString("body", ""), done, false);
        // أمان: منسيبش الصوت شغال أكتر من ٥٥ ثانية من غير خدمة
        final int s = VoicePlayer.currentSession();
        new Handler(Looper.getMainLooper()).postDelayed(() -> {
            if (VoicePlayer.currentSession() == s) VoicePlayer.stop(c);
            done.run();
        }, 55000);
    }
}
