package com.sadaqajariya.salati;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import android.os.SystemClock;
import android.widget.RemoteViews;
import java.util.Calendar;
import java.util.Locale;

// ويدجت الصلاة الجاية والوقت الفاضل عليها
public class PrayerWidget extends AppWidgetProvider {
    public static final String PREFS = "salati_widget";
    private static final String ACTION_TICK = "com.sadaqajariya.salati.WIDGET_TICK";
    private static final String[] NAMES = {"الفجر", "الظهر", "العصر", "المغرب", "العشاء"};

    @Override
    public void onUpdate(Context ctx, AppWidgetManager mgr, int[] ids) { render(ctx, mgr, ids); }

    @Override
    public void onReceive(Context ctx, Intent intent) {
        super.onReceive(ctx, intent);
        String a = intent.getAction();
        if (ACTION_TICK.equals(a) || Intent.ACTION_TIME_CHANGED.equals(a) || Intent.ACTION_TIMEZONE_CHANGED.equals(a)
                || Intent.ACTION_DATE_CHANGED.equals(a) || Intent.ACTION_BOOT_COMPLETED.equals(a)) updateAll(ctx);
    }

    public static void updateAll(Context ctx) {
        AppWidgetManager mgr = AppWidgetManager.getInstance(ctx);
        int[] ids = mgr.getAppWidgetIds(new ComponentName(ctx, PrayerWidget.class));
        if (ids != null && ids.length > 0) render(ctx, mgr, ids);
    }

    private static String arDigits(String s) {
        StringBuilder b = new StringBuilder();
        for (char c : s.toCharArray()) b.append(c >= '0' && c <= '9' ? (char) ('٠' + (c - '0')) : c);
        return b.toString();
    }

    private static String fmt(long t) {
        Calendar c = Calendar.getInstance(); c.setTimeInMillis(t);
        int h = c.get(Calendar.HOUR_OF_DAY), m = c.get(Calendar.MINUTE);
        String ap = h < 12 ? "ص" : "م"; int h12 = h % 12 == 0 ? 12 : h % 12;
        return arDigits(String.format(Locale.US, "%d:%02d", h12, m)) + " " + ap;
    }

    private static void render(Context ctx, AppWidgetManager mgr, int[] ids) {
        SharedPreferences p = ctx.getSharedPreferences(PREFS, 0);
        double lat = p.getFloat("lat", 30.0444f), lng = p.getFloat("lng", 31.2357f);
        long now = System.currentTimeMillis();
        int idx = -1; long at = 0;
        for (int day = 0; day < 2 && idx < 0; day++) {
            Calendar c = Calendar.getInstance(); c.add(Calendar.DAY_OF_YEAR, day);
            long[] t = PrayerCalc.times(c, lat, lng);
            for (int i = 0; i < 5; i++) if (t[i] > now) { idx = i; at = t[i]; break; }
        }
        if (idx < 0) { idx = 0; at = now + 3600000L; }

        Intent open = new Intent(ctx, MainActivity.class);
        open.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent pi = PendingIntent.getActivity(ctx, 0, open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);

        for (int id : ids) {
            RemoteViews v = new RemoteViews(ctx.getPackageName(), R.layout.prayer_widget);
            v.setTextViewText(R.id.w_name, "صلاة " + NAMES[idx]);
            v.setTextViewText(R.id.w_time, fmt(at));
            long base = SystemClock.elapsedRealtime() + (at - now);
            v.setChronometer(R.id.w_cd, base, null, true);
            if (Build.VERSION.SDK_INT >= 24) v.setChronometerCountDown(R.id.w_cd, true);
            v.setOnClickPendingIntent(R.id.w_root, pi);
            mgr.updateAppWidget(id, v);
        }
        schedule(ctx, at + 1000);
    }

    private static void schedule(Context ctx, long when) {
        AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;
        Intent i = new Intent(ctx, PrayerWidget.class); i.setAction(ACTION_TICK);
        PendingIntent pi = PendingIntent.getBroadcast(ctx, 7, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        try {
            boolean exact = Build.VERSION.SDK_INT < 31 || am.canScheduleExactAlarms();
            if (exact) am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, when, pi);
            else am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, when, pi);
        } catch (SecurityException e) {
            am.set(AlarmManager.RTC, when, pi);
        }
    }
}
