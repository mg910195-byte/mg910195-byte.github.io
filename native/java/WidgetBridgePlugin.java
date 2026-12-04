package com.sadaqajariya.salati;

import android.content.SharedPreferences;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

// بيحفظ موقع المستخدم عشان الويدجت يحسب مواقيت الصلاة
@CapacitorPlugin(name = "WidgetBridge")
public class WidgetBridgePlugin extends Plugin {
    @PluginMethod
    public void save(PluginCall call) {
        Double lat = call.getDouble("lat");
        Double lng = call.getDouble("lng");
        if (lat == null || lng == null) { call.reject("lat/lng missing"); return; }
        SharedPreferences.Editor e = getContext().getSharedPreferences(PrayerWidget.PREFS, 0).edit();
        e.putFloat("lat", lat.floatValue());
        e.putFloat("lng", lng.floatValue());
        e.apply();
        PrayerWidget.updateAll(getContext());
        call.resolve();
    }
}
