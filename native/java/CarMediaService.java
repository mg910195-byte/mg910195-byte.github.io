package com.sadaqajariya.salati;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.ServiceInfo;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.media.AudioAttributes;
import android.media.AudioFocusRequest;
import android.media.AudioManager;
import android.media.MediaPlayer;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.PowerManager;
import android.support.v4.media.MediaBrowserCompat;
import android.support.v4.media.MediaDescriptionCompat;
import android.support.v4.media.MediaMetadataCompat;
import android.support.v4.media.session.MediaSessionCompat;
import android.support.v4.media.session.PlaybackStateCompat;

import androidx.annotation.NonNull;
import androidx.core.app.NotificationCompat;
import androidx.core.app.ServiceCompat;
import androidx.media.MediaBrowserServiceCompat;
import androidx.media.session.MediaButtonReceiver;

import java.util.ArrayList;
import java.util.List;

// مشغّل القرآن والأذكار على شاشة العربية (Android Auto) وسماعات البلوتوث
public class CarMediaService extends MediaBrowserServiceCompat {
    static final String ROOT = "root", QURAN = "quran", ADHKAR = "adhkar";
    static final String CH = "car_player";
    static final int NOTIF_ID = 7301;

    static final String[] RECITER_NAMES = {"مشاري العفاسي", "ماهر المعيقلي"};
    static final String[] RECITER_URLS = {
            "https://cdn.mp3quran.net/audio/mishary-alafasy/r1/",
            "https://cdn.mp3quran.net/audio/maher-muaiqly/r3/"};
    static final String[][] ADHKAR_ITEMS = {
            {"adhkar_am", "أذكار الصباح"},
            {"adhkar_pm", "أذكار المساء"},
            {"fajr_dhikr", "سبحان الله وبحمده عدد خلقه"},
            {"dua_adhan", "الدعاء بعد الأذان"},
            {"salawat_voice", "الصلاة على النبي ﷺ"}};
    static final String[] SURA = {"الفاتحة","البقرة","آل عمران","النساء","المائدة","الأنعام","الأعراف","الأنفال","التوبة","يونس","هود","يوسف","الرعد","إبراهيم","الحجر","النحل","الإسراء","الكهف","مريم","طه","الأنبياء","الحج","المؤمنون","النور","الفرقان","الشعراء","النمل","القصص","العنكبوت","الروم","لقمان","السجدة","الأحزاب","سبأ","فاطر","يس","الصافات","ص","الزمر","غافر","فصلت","الشورى","الزخرف","الدخان","الجاثية","الأحقاف","محمد","الفتح","الحجرات","ق","الذاريات","الطور","النجم","القمر","الرحمن","الواقعة","الحديد","المجادلة","الحشر","الممتحنة","الصف","الجمعة","المنافقون","التغابن","الطلاق","التحريم","الملك","القلم","الحاقة","المعارج","نوح","الجن","المزمل","المدثر","القيامة","الإنسان","المرسلات","النبأ","النازعات","عبس","التكوير","الانفطار","المطففين","الانشقاق","البروج","الطارق","الأعلى","الغاشية","الفجر","البلد","الشمس","الليل","الضحى","الشرح","التين","العلق","القدر","البينة","الزلزلة","العاديات","القارعة","التكاثر","العصر","الهمزة","الفيل","قريش","الماعون","الكوثر","الكافرون","النصر","المسد","الإخلاص","الفلق","الناس"};

    private MediaSessionCompat session;
    private MediaPlayer player;
    private AudioManager am;
    private AudioFocusRequest focusReq;
    private final Handler h = new Handler(Looper.getMainLooper());
    private String current = "q:0:1"; // q:reciter:surah  أو  a:index
    private boolean prepared = false, resumeOnFocus = false, foreground = false, buffering = false, started = false;
    private Bitmap art;
    private static CarMediaService inst;
    private boolean resumeAfterVoice = false;
    private final Runnable resumeVoice = () -> { if (resumeAfterVoice) { resumeAfterVoice = false; resume(); } };

    private volatile boolean autoConnected = false; // شاشة العربية (أندرويد أوتو) متوصّلة دلوقتي
    private boolean voiceActive = false;

    // هل الموبايل متوصّل بأندرويد أوتو؟ ساعتها الأذان يطلع كصوت ميديا من سماعات العربية
    static boolean carConnected(Context c) {
        try {
            android.app.UiModeManager um = (android.app.UiModeManager) c.getSystemService(Context.UI_MODE_SERVICE);
            return um != null && um.getCurrentModeType() == android.content.res.Configuration.UI_MODE_TYPE_CAR;
        } catch (Throwable e) { return false; }
    }

    static void voiceStarted() { voiceStarted(null, 0); }

    // الأذان أو التذكير الصوتي بدأ: نوقّف القرآن مؤقتًا، ونبيّن اسم الأذان على شاشة العربية
    static void voiceStarted(final String title, final long durMs) {
        final CarMediaService s = inst;
        if (s == null) return;
        s.h.post(() -> {
            s.h.removeCallbacks(s.resumeVoice);
            if (s.isPlaying()) { s.resumeAfterVoice = true; s.player.pause(); s.setState(PlaybackStateCompat.STATE_PAUSED); }
            if (title != null && (s.autoConnected || carConnected(s)) ) {
                s.voiceActive = true;
                MediaMetadataCompat.Builder b = new MediaMetadataCompat.Builder()
                        .putString(MediaMetadataCompat.METADATA_KEY_MEDIA_ID, "voice")
                        .putString(MediaMetadataCompat.METADATA_KEY_TITLE, cleanTitle(title))
                        .putString(MediaMetadataCompat.METADATA_KEY_ARTIST, "صلاتي وأذكاري")
                        .putString(MediaMetadataCompat.METADATA_KEY_ALBUM, "صلاتي وأذكاري");
                if (s.art != null) b.putBitmap(MediaMetadataCompat.METADATA_KEY_ALBUM_ART, s.art);
                if (durMs > 0) b.putLong(MediaMetadataCompat.METADATA_KEY_DURATION, durMs);
                s.session.setMetadata(b.build());
                s.session.setPlaybackState(new PlaybackStateCompat.Builder()
                        .setActions(PlaybackStateCompat.ACTION_PAUSE | PlaybackStateCompat.ACTION_STOP | PlaybackStateCompat.ACTION_PLAY_PAUSE)
                        .setState(PlaybackStateCompat.STATE_PLAYING, 0, 1f).build());
            }
        });
    }

    static void voiceEnded() {
        final CarMediaService s = inst;
        if (s == null) return;
        s.h.post(() -> {
            if (s.voiceActive) { s.voiceActive = false; s.updateMeta(); s.setState(PlaybackStateCompat.STATE_PAUSED); }
            s.h.removeCallbacks(s.resumeVoice); s.h.postDelayed(s.resumeVoice, 2000);
        });
    }

    private static String cleanTitle(String t) {
        // نشيل الإيموجي اللي في أول عنوان الإشعار
        String r = t.replaceAll("^[^\\p{L}]+", "").trim();
        return r.isEmpty() ? t : r;
    }

    // ---------- شجرة المحتوى ----------
    @Override
    public BrowserRoot onGetRoot(@NonNull String pkg, int uid, Bundle hints) {
        if (pkg != null && (pkg.contains("projection.gearhead") || pkg.contains("android.car"))) autoConnected = true;
        Bundle extras = new Bundle();
        extras.putBoolean("android.media.browse.CONTENT_STYLE_SUPPORTED", true);
        extras.putInt("android.media.browse.CONTENT_STYLE_BROWSABLE_HINT", 1); // قائمة
        extras.putInt("android.media.browse.CONTENT_STYLE_PLAYABLE_HINT", 1);
        return new BrowserRoot(ROOT, extras);
    }

    @Override
    public void onLoadChildren(@NonNull String parent, @NonNull Result<List<MediaBrowserCompat.MediaItem>> result) {
        List<MediaBrowserCompat.MediaItem> out = new ArrayList<>();
        if (ROOT.equals(parent)) {
            for (int r = 0; r < RECITER_NAMES.length; r++)
                out.add(folder(QURAN + ":" + r, "القرآن الكريم", RECITER_NAMES[r]));
            out.add(folder(ADHKAR, "الأذكار والأدعية", "بصوت مسموع"));
        } else if (parent.startsWith(QURAN + ":")) {
            int r = parseInt(parent.substring(QURAN.length() + 1), 0);
            for (int s = 1; s <= 114; s++) out.add(playable("q:" + r + ":" + s, "سورة " + SURA[s - 1], RECITER_NAMES[r]));
        } else if (ADHKAR.equals(parent)) {
            for (int i = 0; i < ADHKAR_ITEMS.length; i++) out.add(playable("a:" + i, ADHKAR_ITEMS[i][1], "صلاتي وأذكاري"));
        }
        result.sendResult(out);
    }

    private MediaBrowserCompat.MediaItem folder(String id, String title, String sub) {
        return new MediaBrowserCompat.MediaItem(new MediaDescriptionCompat.Builder()
                .setMediaId(id).setTitle(title).setSubtitle(sub).setIconBitmap(art).build(),
                MediaBrowserCompat.MediaItem.FLAG_BROWSABLE);
    }

    private MediaBrowserCompat.MediaItem playable(String id, String title, String sub) {
        return new MediaBrowserCompat.MediaItem(new MediaDescriptionCompat.Builder()
                .setMediaId(id).setTitle(title).setSubtitle(sub).build(),
                MediaBrowserCompat.MediaItem.FLAG_PLAYABLE);
    }

    // ---------- دورة حياة الخدمة ----------
    @Override
    public void onCreate() {
        super.onCreate();
        inst = this;
        CrashLog.install(getApplicationContext());
        am = (AudioManager) getSystemService(Context.AUDIO_SERVICE);
        try { art = BitmapFactory.decodeResource(getResources(), getResources().getIdentifier("ic_launcher", "mipmap", getPackageName())); } catch (Throwable ignored) { }
        SharedPreferences sp = getSharedPreferences("car_player", MODE_PRIVATE);
        current = sp.getString("last", current);
        session = new MediaSessionCompat(this, "SalatiCar");
        session.setCallback(cb);
        Intent open = getPackageManager().getLaunchIntentForPackage(getPackageName());
        if (open != null) session.setSessionActivity(PendingIntent.getActivity(this, 0, open, PendingIntent.FLAG_IMMUTABLE));
        setSessionToken(session.getSessionToken());
        updateMeta();
        setState(PlaybackStateCompat.STATE_PAUSED);
        session.setActive(true);
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        // لازم نبقى في المقدمة على طول لو اتشغّلنا بـ startForegroundService
        started = true;
        goForeground(true);
        MediaButtonReceiver.handleIntent(session, intent);
        if (!isPlaying() && !buffering) { dropForeground(); }
        return START_NOT_STICKY;
    }

    @Override
    public void onTaskRemoved(Intent rootIntent) {
        if (!isPlaying()) stopSelf();
    }

    @Override
    public void onDestroy() {
        if (inst == this) inst = null;
        autoConnected = false;
        h.removeCallbacksAndMessages(null);
        release();
        abandonFocus();
        if (session != null) { session.setActive(false); session.release(); }
        super.onDestroy();
    }

    // ---------- أوامر التحكم (من شاشة العربية / الدريكسيون / البلوتوث) ----------
    private final MediaSessionCompat.Callback cb = new MediaSessionCompat.Callback() {
        @Override public void onPlay() { if (prepared && player != null) resume(); else load(current, true); }
        @Override public void onPlayFromMediaId(String id, Bundle extras) { load(id, true); }
        @Override public void onPlayFromSearch(String q, Bundle extras) { load(search(q), true); }
        @Override public void onPause() { if (voiceActive) { stopVoice(); return; } pause(); }
        @Override public void onStop() { if (voiceActive) { stopVoice(); return; } stopAll(); }
        @Override public void onSkipToNext() { load(step(current, 1), true); }
        @Override public void onSkipToPrevious() { load(step(current, -1), true); }
        @Override public void onSeekTo(long pos) { if (player != null && prepared) { player.seekTo((int) pos); setState(isPlaying() ? PlaybackStateCompat.STATE_PLAYING : PlaybackStateCompat.STATE_PAUSED); } }
    };

    // البحث بالصوت: "شغّل سورة الكهف" أو "أذكار الصباح"
    private String search(String q) {
        if (q == null) return current;
        String t = q.replace("سورة", "").replace("سوره", "").trim();
        for (int i = 0; i < ADHKAR_ITEMS.length; i++) if (!t.isEmpty() && ADHKAR_ITEMS[i][1].contains(t)) return "a:" + i;
        int r = q.contains("المعيقلي") || q.contains("ماهر") ? 1 : 0;
        for (int s = 1; s <= 114; s++) if (!t.isEmpty() && (t.contains(SURA[s - 1]) || SURA[s - 1].equals(t))) return "q:" + r + ":" + s;
        return current;
    }

    private String step(String id, int d) {
        String[] p = id.split(":");
        if (p[0].equals("q") && p.length == 3) {
            int s = parseInt(p[2], 1) + d;
            if (s < 1) s = 114; if (s > 114) s = 1;
            return "q:" + p[1] + ":" + s;
        }
        int i = parseInt(p.length > 1 ? p[1] : "0", 0) + d;
        if (i < 0) i = ADHKAR_ITEMS.length - 1; if (i >= ADHKAR_ITEMS.length) i = 0;
        return "a:" + i;
    }

    // ---------- التشغيل ----------
    private void load(String id, boolean autoPlay) {
        if (id == null) return;
        current = id;
        getSharedPreferences("car_player", MODE_PRIVATE).edit().putString("last", id).apply();
        release();
        buffering = true;
        updateMeta();
        setState(PlaybackStateCompat.STATE_BUFFERING);
        goForeground(true);
        try {
            player = new MediaPlayer();
            player.setAudioAttributes(new AudioAttributes.Builder()
                    .setUsage(AudioAttributes.USAGE_MEDIA)
                    .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build());
            player.setWakeMode(getApplicationContext(), PowerManager.PARTIAL_WAKE_LOCK);
            String[] p = id.split(":");
            if (p[0].equals("q")) {
                int r = Math.max(0, Math.min(RECITER_URLS.length - 1, parseInt(p[1], 0)));
                int s = Math.max(1, Math.min(114, parseInt(p[2], 1)));
                player.setDataSource(this, Uri.parse(RECITER_URLS[r] + String.format(java.util.Locale.US, "%03d", s) + ".mp3"));
            } else {
                int i = Math.max(0, Math.min(ADHKAR_ITEMS.length - 1, parseInt(p[1], 0)));
                int res = getResources().getIdentifier(ADHKAR_ITEMS[i][0], "raw", getPackageName());
                player.setDataSource(this, Uri.parse("android.resource://" + getPackageName() + "/" + res));
            }
            player.setOnPreparedListener(mp -> {
                prepared = true;
                buffering = false;
                updateMeta();
                if (autoPlay) resume(); else setState(PlaybackStateCompat.STATE_PAUSED);
            });
            player.setOnCompletionListener(mp -> {
                // القرآن: نكمّل السورة اللي بعدها. الأذكار: نقف.
                if (current.startsWith("q:")) load(step(current, 1), true);
                else { setState(PlaybackStateCompat.STATE_STOPPED); dropForeground(); abandonFocus(); }
            });
            player.setOnErrorListener((mp, what, extra) -> {
                prepared = false;
                buffering = false;
                PlaybackStateCompat.Builder b = baseState(PlaybackStateCompat.STATE_ERROR);
                b.setErrorMessage(PlaybackStateCompat.ERROR_CODE_APP_ERROR, "تأكد من اتصال الإنترنت وحاول تاني");
                session.setPlaybackState(b.build());
                dropForeground();
                return true;
            });
            player.prepareAsync();
        } catch (Throwable e) {
            buffering = false;
            setState(PlaybackStateCompat.STATE_ERROR);
            dropForeground();
        }
    }

    private void resume() {
        if (player == null || !prepared) return;
        if (!requestFocus()) return;
        player.start();
        setState(PlaybackStateCompat.STATE_PLAYING);
        goForeground(true);
    }

    private void pause() {
        resumeAfterVoice = false;
        if (player != null && prepared && player.isPlaying()) player.pause();
        setState(PlaybackStateCompat.STATE_PAUSED);
        dropForeground();
    }

    private void stopAll() {
        release();
        abandonFocus();
        setState(PlaybackStateCompat.STATE_STOPPED);
        dropForeground();
        started = false;
        stopSelf();
    }

    // إيقاف الأذان من شاشة العربية
    private void stopVoice() {
        try { VoicePlayer.stop(getApplicationContext()); } catch (Throwable ignored) { }
        voiceActive = false; resumeAfterVoice = false; updateMeta(); setState(PlaybackStateCompat.STATE_PAUSED);
    }

    private void release() {
        prepared = false;
        buffering = false;
        if (player != null) { try { player.reset(); player.release(); } catch (Throwable ignored) { } player = null; }
    }

    private boolean isPlaying() { try { return player != null && prepared && player.isPlaying(); } catch (Throwable e) { return false; } }

    // ---------- Audio focus: الأذان أو المكالمة أو الخرايط بتوقّف القرآن ----------
    private final AudioManager.OnAudioFocusChangeListener focus = change -> h.post(() -> {
        if (change == AudioManager.AUDIOFOCUS_LOSS) { resumeOnFocus = false; resumeAfterVoice = false; pause(); }
        else if (change == AudioManager.AUDIOFOCUS_LOSS_TRANSIENT || change == AudioManager.AUDIOFOCUS_LOSS_TRANSIENT_CAN_DUCK) {
            if (isPlaying()) { resumeOnFocus = true; pause(); }
        } else if (change == AudioManager.AUDIOFOCUS_GAIN && resumeOnFocus) { resumeOnFocus = false; resume(); }
    });

    private boolean requestFocus() {
        if (am == null) return true;
        int r;
        if (Build.VERSION.SDK_INT >= 26) {
            focusReq = new AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN)
                    .setAudioAttributes(new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_MEDIA)
                            .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build())
                    .setWillPauseWhenDucked(true)
                    .setOnAudioFocusChangeListener(focus, h).build();
            r = am.requestAudioFocus(focusReq);
        } else r = am.requestAudioFocus(focus, AudioManager.STREAM_MUSIC, AudioManager.AUDIOFOCUS_GAIN);
        return r == AudioManager.AUDIOFOCUS_REQUEST_GRANTED;
    }

    private void abandonFocus() {
        if (am == null) return;
        if (Build.VERSION.SDK_INT >= 26) { if (focusReq != null) am.abandonAudioFocusRequest(focusReq); }
        else am.abandonAudioFocus(focus);
    }

    // ---------- الحالة والبيانات ----------
    private String[] titles(String id) {
        String[] p = id.split(":");
        if (p[0].equals("q") && p.length == 3) {
            int r = Math.max(0, Math.min(RECITER_NAMES.length - 1, parseInt(p[1], 0)));
            int s = Math.max(1, Math.min(114, parseInt(p[2], 1)));
            return new String[]{"سورة " + SURA[s - 1], RECITER_NAMES[r]};
        }
        int i = Math.max(0, Math.min(ADHKAR_ITEMS.length - 1, parseInt(p.length > 1 ? p[1] : "0", 0)));
        return new String[]{ADHKAR_ITEMS[i][1], "صلاتي وأذكاري"};
    }

    private void updateMeta() {
        String[] t = titles(current);
        MediaMetadataCompat.Builder b = new MediaMetadataCompat.Builder()
                .putString(MediaMetadataCompat.METADATA_KEY_MEDIA_ID, current)
                .putString(MediaMetadataCompat.METADATA_KEY_TITLE, t[0])
                .putString(MediaMetadataCompat.METADATA_KEY_ARTIST, t[1])
                .putString(MediaMetadataCompat.METADATA_KEY_ALBUM, "صلاتي وأذكاري");
        if (art != null) b.putBitmap(MediaMetadataCompat.METADATA_KEY_ALBUM_ART, art);
        if (player != null && prepared) { try { b.putLong(MediaMetadataCompat.METADATA_KEY_DURATION, player.getDuration()); } catch (Throwable ignored) { } }
        session.setMetadata(b.build());
    }

    private PlaybackStateCompat.Builder baseState(int st) {
        long pos = 0;
        try { if (player != null && prepared) pos = player.getCurrentPosition(); } catch (Throwable ignored) { }
        return new PlaybackStateCompat.Builder()
                .setActions(PlaybackStateCompat.ACTION_PLAY | PlaybackStateCompat.ACTION_PAUSE | PlaybackStateCompat.ACTION_PLAY_PAUSE
                        | PlaybackStateCompat.ACTION_STOP | PlaybackStateCompat.ACTION_SKIP_TO_NEXT | PlaybackStateCompat.ACTION_SKIP_TO_PREVIOUS
                        | PlaybackStateCompat.ACTION_PLAY_FROM_MEDIA_ID | PlaybackStateCompat.ACTION_PLAY_FROM_SEARCH | PlaybackStateCompat.ACTION_SEEK_TO)
                .setState(st, pos, st == PlaybackStateCompat.STATE_PLAYING ? 1f : 0f);
    }

    private void setState(int st) {
        session.setPlaybackState(baseState(st).build());
        if (foreground || st == PlaybackStateCompat.STATE_PAUSED) notifyNow();
    }

    // ---------- الإشعار (مطلوب علشان التشغيل يكمّل والشاشة مقفولة) ----------
    private Notification buildNotif() {
        NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
        if (Build.VERSION.SDK_INT >= 26 && nm.getNotificationChannel(CH) == null) {
            NotificationChannel c = new NotificationChannel(CH, "تشغيل القرآن والأذكار", NotificationManager.IMPORTANCE_LOW);
            c.setShowBadge(false);
            nm.createNotificationChannel(c);
        }
        String[] t = titles(current);
        boolean playing = isPlaying();
        int icon = getResources().getIdentifier("ic_stat_notify", "drawable", getPackageName());
        if (icon == 0) icon = android.R.drawable.ic_media_play;
        NotificationCompat.Builder b = new NotificationCompat.Builder(this, CH)
                .setSmallIcon(icon).setLargeIcon(art)
                .setContentTitle(t[0]).setContentText(t[1])
                .setContentIntent(session.getController().getSessionActivity())
                .setDeleteIntent(MediaButtonReceiver.buildMediaButtonPendingIntent(this, PlaybackStateCompat.ACTION_STOP))
                .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
                .setOnlyAlertOnce(true)
                .addAction(android.R.drawable.ic_media_previous, "السابق", MediaButtonReceiver.buildMediaButtonPendingIntent(this, PlaybackStateCompat.ACTION_SKIP_TO_PREVIOUS))
                .addAction(playing ? android.R.drawable.ic_media_pause : android.R.drawable.ic_media_play, playing ? "إيقاف مؤقت" : "تشغيل",
                        MediaButtonReceiver.buildMediaButtonPendingIntent(this, PlaybackStateCompat.ACTION_PLAY_PAUSE))
                .addAction(android.R.drawable.ic_media_next, "التالي", MediaButtonReceiver.buildMediaButtonPendingIntent(this, PlaybackStateCompat.ACTION_SKIP_TO_NEXT))
                .setStyle(new androidx.media.app.NotificationCompat.MediaStyle()
                        .setMediaSession(session.getSessionToken()).setShowActionsInCompactView(0, 1, 2));
        return b.build();
    }

    private void notifyNow() {
        try { ((NotificationManager) getSystemService(NOTIFICATION_SERVICE)).notify(NOTIF_ID, buildNotif()); } catch (Throwable ignored) { }
    }

    private void goForeground(boolean force) {
        if (foreground && !force) return;
        if (!started) {
            // الخدمة متوصّلة بس (من شاشة العربية): نبدأها رسميًا علشان التشغيل يكمّل. لو النظام رافض نكمّل وهي متوصّلة.
            try {
                Intent i = new Intent(this, CarMediaService.class);
                if (Build.VERSION.SDK_INT >= 26) startForegroundService(i); else startService(i);
                started = true;
            } catch (Throwable e) { return; }
        }
        try {
            ServiceCompat.startForeground(this, NOTIF_ID, buildNotif(),
                    Build.VERSION.SDK_INT >= 29 ? ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK : 0);
            foreground = true;
        } catch (Throwable e) {
            foreground = false;
        }
    }

    private void dropForeground() {
        if (!foreground) return;
        try { ServiceCompat.stopForeground(this, ServiceCompat.STOP_FOREGROUND_DETACH); } catch (Throwable ignored) { }
        foreground = false;
    }

    private static int parseInt(String s, int d) { try { return Integer.parseInt(s); } catch (Exception e) { return d; } }
}
