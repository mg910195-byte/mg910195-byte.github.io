package com.sadaqajariya.salati;

import android.content.SharedPreferences;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

// الجسر بين التطبيق والتذكير الصوتي
@CapacitorPlugin(name = "VoiceAlarm")
public class VoicePlugin extends Plugin {
    @PluginMethod
    public void setSchedule(PluginCall call) {
        JSArray items = call.getArray("items");
        VoicePlayer.saveSchedule(getContext(), items == null ? "[]" : items.toString());
        JSObject r = new JSObject();
        r.put("count", items == null ? 0 : items.length());
        call.resolve(r);
    }

    @PluginMethod
    public void setOptions(PluginCall call) {
        SharedPreferences.Editor e = VoicePlayer.prefs(getContext()).edit();
        Integer v = call.getInt("volume");
        if (v != null) e.putInt("volume", Math.max(0, Math.min(100, v)));
        Boolean rs = call.getBoolean("respectSilent");
        if (rs != null) e.putBoolean("respectSilent", rs);
        e.apply();
        call.resolve();
    }

    @PluginMethod
    public void test(PluginCall call) {
        final String s = call.getString("sound", "salawat_voice");
        getActivity().runOnUiThread(() -> VoicePlayer.play(getContext(), s, null, null, null, true));
        call.resolve();
    }

    @PluginMethod
    public void lastCrash(PluginCall call) {
        JSObject r = new JSObject();
        r.put("text", CrashLog.last(getContext()));
        call.resolve(r);
    }

    @PluginMethod
    public void clearCrash(PluginCall call) { CrashLog.clear(getContext()); call.resolve(); }

    @PluginMethod
    public void stop(PluginCall call) {
        getActivity().runOnUiThread(() -> VoicePlayer.stop(getContext()));
        call.resolve();
    }
}
