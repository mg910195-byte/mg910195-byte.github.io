package com.sadaqajariya.salati;

import java.util.Calendar;
import java.util.TimeZone;

// نفس حساب التطبيق: الهيئة المصرية العامة للمساحة (فجر ١٩٫٥، عشاء ١٧٫٥، عصر شافعي)
public final class PrayerCalc {
    private static double rad(double d) { return d * Math.PI / 180; }
    private static double deg(double r) { return r * 180 / Math.PI; }
    private static double fixA(double a) { a = a - 360 * Math.floor(a / 360); return a < 0 ? a + 360 : a; }
    private static double fixH(double h) { h = h - 24 * Math.floor(h / 24); return h < 0 ? h + 24 : h; }

    private static double julian(int y, int m, int d) {
        if (m <= 2) { y -= 1; m += 12; }
        double A = Math.floor(y / 100.0), B = 2 - A + Math.floor(A / 4);
        return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + B - 1524.5;
    }
    private static double[] sun(double jd) {
        double D = jd - 2451545.0;
        double g = fixA(357.529 + 0.98560028 * D), q = fixA(280.459 + 0.98564736 * D);
        double L = fixA(q + 1.915 * Math.sin(rad(g)) + 0.020 * Math.sin(rad(2 * g)));
        double e = 23.439 - 0.00000036 * D;
        double RA = deg(Math.atan2(Math.cos(rad(e)) * Math.sin(rad(L)), Math.cos(rad(L)))) / 15;
        return new double[]{deg(Math.asin(Math.sin(rad(e)) * Math.sin(rad(L)))), q / 15 - fixH(RA)};
    }

    /** يرجّع أوقات الفجر والظهر والعصر والمغرب والعشاء (millis) لليوم ده */
    public static long[] times(Calendar day, double lat, double lng) {
        int y = day.get(Calendar.YEAR), mo = day.get(Calendar.MONTH) + 1, d = day.get(Calendar.DAY_OF_MONTH);
        Calendar mid = Calendar.getInstance(); mid.clear(); mid.set(y, mo - 1, d, 0, 0, 0);
        double tz = TimeZone.getDefault().getOffset(mid.getTimeInMillis() + 12 * 3600000L) / 3600000.0;
        final double jDate = julian(y, mo, d) - lng / (15 * 24);
        double[] raw = new double[5];
        raw[0] = angle(jDate, lat, 19.5, 5 / 24.0, true);
        raw[1] = noon(jDate, 12 / 24.0);
        double dec = sun(jDate + 13 / 24.0)[0];
        double asrAng = -deg(Math.atan(1 / (1 + Math.tan(rad(Math.abs(lat - dec))))));
        raw[2] = angle(jDate, lat, asrAng, 13 / 24.0, false);
        raw[3] = angle(jDate, lat, 0.833, 18 / 24.0, false);
        raw[4] = angle(jDate, lat, 17.5, 18 / 24.0, false);
        long[] out = new long[5];
        for (int i = 0; i < 5; i++) {
            double h = raw[i] + tz - lng / 15;
            out[i] = mid.getTimeInMillis() + Math.round(h * 60) * 60000L;
        }
        return out;
    }
    private static double noon(double jDate, double t) { return fixH(12 - sun(jDate + t)[1]); }
    private static double angle(double jDate, double lat, double ang, double t, boolean before) {
        double dec = sun(jDate + t)[0], n = noon(jDate, t);
        double T = deg(Math.acos((-Math.sin(rad(ang)) - Math.sin(rad(dec)) * Math.sin(rad(lat))) /
                (Math.cos(rad(dec)) * Math.cos(rad(lat))))) / 15;
        return n + (before ? -T : T);
    }
}
