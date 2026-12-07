package com.sadaqajariya.salati;

import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.os.Build;
import androidx.annotation.NonNull;
import androidx.core.app.NotificationCompat;
import androidx.work.Constraints;
import androidx.work.ExistingPeriodicWorkPolicy;
import androidx.work.NetworkType;
import androidx.work.PeriodicWorkRequest;
import androidx.work.WorkManager;
import androidx.work.Worker;
import androidx.work.WorkerParameters;
import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.concurrent.TimeUnit;
import org.json.JSONObject;

// إشعار عام من «صدقة جارية»: التطبيق بيبص على notify.json كل ربع ساعة تقريبًا،
// ولو فيه رسالة جديدة (رقم id أكبر من آخر واحدة) بيظهرها كإشعار.
public class AnnounceWorker extends Worker {
    private static final String URL_JSON = "https://mg910195-byte.github.io/notify.json";
    private static final String CHANNEL = "announce";

    public AnnounceWorker(@NonNull Context c, @NonNull WorkerParameters p) { super(c, p); }

    public static void schedule(Context c) {
        try {
            Constraints cons = new Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build();
            PeriodicWorkRequest r = new PeriodicWorkRequest.Builder(AnnounceWorker.class, 15, TimeUnit.MINUTES)
                    .setConstraints(cons).build();
            WorkManager.getInstance(c).enqueueUniquePeriodicWork("announce", ExistingPeriodicWorkPolicy.KEEP, r);
        } catch (Exception ignored) { }
    }

    @NonNull
    @Override
    public Result doWork() {
        Context c = getApplicationContext();
        CrashLog.install(c);
        try {
            HttpURLConnection con = (HttpURLConnection) new URL(URL_JSON + "?t=" + System.currentTimeMillis()).openConnection();
            con.setConnectTimeout(15000); con.setReadTimeout(15000); con.setUseCaches(false);
            StringBuilder sb = new StringBuilder();
            try (BufferedReader br = new BufferedReader(new InputStreamReader(con.getInputStream(), "UTF-8"))) {
                String l; while ((l = br.readLine()) != null) sb.append(l);
            }
            JSONObject o = new JSONObject(sb.toString());
            long id = o.optLong("id", 0);
            SharedPreferences p = c.getSharedPreferences("salati_announce", 0);
            long last = p.getLong("lastId", -1);
            if (last < 0) { p.edit().putLong("lastId", id).apply(); return Result.success(); } // أول مرة: منعرضش القديم
            if (id <= last) return Result.success();
            p.edit().putLong("lastId", id).apply();
            String title = o.optString("title", ""), body = o.optString("body", ""), url = o.optString("url", "");
            if (title.isEmpty() && body.isEmpty()) return Result.success();
            show(c, (int) (id % 100000), title.isEmpty() ? "صدقة جارية 🤍" : title, body, url);
        } catch (Exception e) {
            return Result.success();
        }
        return Result.success();
    }

    private static void show(Context c, int nid, String title, String body, String url) {
        NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null) return;
        if (Build.VERSION.SDK_INT >= 26) {
            NotificationChannel ch = new NotificationChannel(CHANNEL, "رسائل من صدقة جارية", NotificationManager.IMPORTANCE_HIGH);
            ch.enableVibration(true);
            nm.createNotificationChannel(ch);
        }
        int icon = c.getResources().getIdentifier("ic_stat_notify", "drawable", c.getPackageName());
        if (icon == 0) icon = c.getApplicationInfo().icon;
        Intent open = url != null && url.startsWith("http")
                ? new Intent(Intent.ACTION_VIEW, Uri.parse(url))
                : c.getPackageManager().getLaunchIntentForPackage(c.getPackageName());
        NotificationCompat.Builder b = new NotificationCompat.Builder(c, CHANNEL)
                .setSmallIcon(icon).setContentTitle(title).setContentText(body)
                .setStyle(new NotificationCompat.BigTextStyle().bigText(body))
                .setColor(0xFF5A3620).setPriority(NotificationCompat.PRIORITY_HIGH).setAutoCancel(true);
        if (open != null) b.setContentIntent(PendingIntent.getActivity(c, 5100 + nid % 100, open,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
        try { nm.notify(5000 + nid % 1000, b.build()); } catch (SecurityException ignored) { }
    }
}
