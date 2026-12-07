package com.sadaqajariya.salati;

import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import androidx.core.app.ServiceCompat;

// خدمة بتشغّل الصوت للآخر (الأذان كامل ٣–٤ دقايق) حتى والتطبيق مقفول
public class VoiceService extends Service {
    private final Handler h = new Handler(Looper.getMainLooper());
    private Runnable guard;

    public static void start(Context c, String sound, String title, String body) {
        Intent i = new Intent(c, VoiceService.class)
                .putExtra("sound", sound).putExtra("title", title).putExtra("body", body);
        if (Build.VERSION.SDK_INT >= 26) c.startForegroundService(i); else c.startService(i);
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        final Context c = getApplicationContext();
        String sound = intent == null ? null : intent.getStringExtra("sound");
        String title = intent == null ? null : intent.getStringExtra("title");
        String body = intent == null ? "" : intent.getStringExtra("body");
        CrashLog.install(c);
        boolean fg = false;
        try {
            ServiceCompat.startForeground(this, VoicePlayer.NOTIF_ID_PUBLIC, VoicePlayer.build(c, title, body, true),
                    Build.VERSION.SDK_INT >= 29 ? ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK : 0);
            fg = true;
        } catch (Throwable e) { }
        if (!fg) {
            // محاولة تانية من غير نوع
            try { startForeground(VoicePlayer.NOTIF_ID_PUBLIC, VoicePlayer.build(c, title, body, true)); fg = true; } catch (Throwable e) { }
        }
        if (!fg) {
            // النظام رافض: نشغّل الصوت من غير الخدمة ونقفلها فورًا
            try { VoicePlayer.play(c, sound, title, body, null, false); } catch (Throwable ignored) { }
            stopSelf();
            return START_NOT_STICKY;
        }
        if (guard != null) h.removeCallbacks(guard);
        try { VoicePlayer.play(c, sound, title, body, this::done, false); } catch (Throwable e) { done(); }
        final int s = VoicePlayer.currentSession();
        // أمان: أقصى مدة ٦ دقايق
        guard = () -> { if (VoicePlayer.currentSession() == s) VoicePlayer.stop(c); done(); };
        h.postDelayed(guard, 6 * 60000L);
        return START_NOT_STICKY;
    }

    private void done() {
        h.post(() -> {
            if (VoicePlayer.playing()) return; // صوت جديد بدأ
            try { ServiceCompat.stopForeground(this, ServiceCompat.STOP_FOREGROUND_DETACH); } catch (Exception ignored) { }
            stopSelf();
        });
    }

    @Override
    public void onDestroy() {
        if (guard != null) h.removeCallbacks(guard);
        super.onDestroy();
    }

    @Override
    public IBinder onBind(Intent intent) { return null; }
}
