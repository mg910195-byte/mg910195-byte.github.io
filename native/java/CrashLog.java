package com.sadaqajariya.salati;

import android.content.Context;
import android.os.Build;
import java.io.PrintWriter;
import java.io.StringWriter;

// بيحفظ آخر خطأ حصل في التطبيق (حتى لو في الخلفية) عشان يظهر في الإعدادات ونعرف سببه
public class CrashLog {
    private static boolean installed = false;

    public static synchronized void install(Context ctx) {
        if (installed) return;
        installed = true;
        final Context c = ctx.getApplicationContext();
        final Thread.UncaughtExceptionHandler prev = Thread.getDefaultUncaughtExceptionHandler();
        Thread.setDefaultUncaughtExceptionHandler((t, e) -> {
            try {
                StringWriter sw = new StringWriter();
                e.printStackTrace(new PrintWriter(sw));
                String v = "?";
                try { v = c.getPackageManager().getPackageInfo(c.getPackageName(), 0).versionName; } catch (Exception ignored) { }
                String s = "v" + v + " • Android " + Build.VERSION.RELEASE + " (" + Build.VERSION.SDK_INT + ") • "
                        + Build.MANUFACTURER + " " + Build.MODEL + " • " + new java.util.Date() + "\n" + sw;
                if (s.length() > 6000) s = s.substring(0, 6000);
                c.getSharedPreferences("salati_crash", 0).edit().putString("last", s).commit();
            } catch (Throwable ignored) { }
            if (prev != null) prev.uncaughtException(t, e);
        });
    }

    public static String last(Context c) { return c.getSharedPreferences("salati_crash", 0).getString("last", ""); }
    public static void clear(Context c) { c.getSharedPreferences("salati_crash", 0).edit().remove("last").apply(); }
}
