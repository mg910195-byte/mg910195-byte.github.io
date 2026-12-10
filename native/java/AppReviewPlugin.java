package com.sadaqajariya.salati;

import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.play.core.review.ReviewInfo;
import com.google.android.play.core.review.ReviewManager;
import com.google.android.play.core.review.ReviewManagerFactory;

// تقييم التطبيق من جوه التطبيق (Google Play In-App Review)
@CapacitorPlugin(name = "AppReview")
public class AppReviewPlugin extends Plugin {
    @PluginMethod
    public void request(PluginCall call) {
        try {
            final ReviewManager manager = ReviewManagerFactory.create(getContext());
            manager.requestReviewFlow().addOnCompleteListener(task -> {
                if (task.isSuccessful() && getActivity() != null) {
                    ReviewInfo info = task.getResult();
                    manager.launchReviewFlow(getActivity(), info).addOnCompleteListener(done -> call.resolve());
                } else {
                    call.resolve();
                }
            });
        } catch (Throwable e) {
            call.resolve();
        }
    }
}
