package com.sadaqajariya.salati;

import android.os.Bundle;
import android.webkit.WebView;
import androidx.activity.OnBackPressedCallback;
import com.getcapacitor.BridgeActivity;
import com.google.android.play.core.appupdate.AppUpdateInfo;
import com.google.android.play.core.appupdate.AppUpdateManager;
import com.google.android.play.core.appupdate.AppUpdateManagerFactory;
import com.google.android.play.core.appupdate.AppUpdateOptions;
import com.google.android.play.core.install.model.AppUpdateType;
import com.google.android.play.core.install.model.UpdateAvailability;

public class MainActivity extends BridgeActivity {
    private static final int UPDATE_REQ = 4711;
    private AppUpdateManager updates;

    @Override
    public void onCreate(Bundle savedInstanceState) {
        CrashLog.install(this);
        registerPlugin(WidgetBridgePlugin.class);
        registerPlugin(VoicePlugin.class);
        registerPlugin(ImageSharePlugin.class);
        registerPlugin(AppReviewPlugin.class);
        super.onCreate(savedInstanceState);
        try { updates = AppUpdateManagerFactory.create(this); } catch (Exception e) { updates = null; }
        try { AnnounceWorker.schedule(getApplicationContext()); } catch (Throwable ignored) { }
        // زرار الرجوع في الموبايل: يرجع للصفحة اللي قبلها جوه التطبيق، ولو مفيش يقفل زي العادي
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                WebView wv = null;
                try { wv = getBridge().getWebView(); } catch (Throwable ignored) { }
                if (wv != null && wv.canGoBack()) { wv.goBack(); return; }
                setEnabled(false);
                getOnBackPressedDispatcher().onBackPressed();
                setEnabled(true);
            }
        });
    }

    // كل ما التطبيق يتفتح: لو فيه نسخة جديدة على جوجل بلاي، نعرض شاشة التحديث على طول
    @Override
    public void onResume() {
        super.onResume();
        if (updates == null) return;
        updates.getAppUpdateInfo().addOnSuccessListener(info -> {
            int a = info.updateAvailability();
            if ((a == UpdateAvailability.UPDATE_AVAILABLE && info.isUpdateTypeAllowed(AppUpdateType.IMMEDIATE))
                    || a == UpdateAvailability.DEVELOPER_TRIGGERED_UPDATE_IN_PROGRESS) {
                startUpdate(info);
            }
        });
    }

    private void startUpdate(AppUpdateInfo info) {
        try {
            updates.startUpdateFlowForResult(info, this, AppUpdateOptions.newBuilder(AppUpdateType.IMMEDIATE).build(), UPDATE_REQ);
        } catch (Exception ignored) { }
    }
}
