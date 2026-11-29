package com.castel.generatedapp;

import android.annotation.SuppressLint;
import android.provider.Settings;
import android.util.Log;
import android.webkit.JavascriptInterface;

import com.google.android.play.core.integrity.IntegrityManager;
import com.google.android.play.core.integrity.IntegrityManagerFactory;
import com.google.android.play.core.integrity.IntegrityTokenRequest;

import org.json.JSONObject;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;

/**
 * window.CastelTrust — device identity for one-per-phone free trials.
 * Only compiled into apps built with "deviceTrust": true (owner builds only).
 *
 *   CastelTrust.available()              -> true
 *   CastelTrust.id("cb")                 -> window.cb({"id":"<64 hex>"} | {"error":"…"})
 *   CastelTrust.integrity(nonce, "cb")   -> window.cb({"token":"…"} | {"error":"…"})
 *
 * The ID is SHA-256 of the Android ID and the package name. Android keeps the
 * Android ID across uninstalls and reinstalls of an app signed with the same key
 * (it changes only after a factory reset), so the build service can keep one
 * trial per phone. The raw Android ID never leaves the phone.
 * Both calls answer only on this app's own pages.
 */
public class DeviceTrust {
    private static final String TAG = "CastelTrust";
    private final MainActivity activity;

    public DeviceTrust(MainActivity activity) { this.activity = activity; }

    @JavascriptInterface public boolean available() { return true; }

    @JavascriptInterface public void id(String callback) {
        guard(callback, () -> {
            try {
                reply(callback, new JSONObject().put("id", deviceId()).toString());
            } catch (Exception e) {
                reply(callback, error("This phone couldn't be identified."));
            }
        });
    }

    @JavascriptInterface public void integrity(String nonce, String callback) {
        guard(callback, () -> {
            if (nonce == null || !nonce.matches("[A-Za-z0-9_-]{16,500}")) { reply(callback, error("Bad nonce.")); return; }
            try {
                IntegrityManager manager = IntegrityManagerFactory.create(activity.getApplicationContext());
                manager.requestIntegrityToken(IntegrityTokenRequest.builder().setNonce(nonce).build())
                        .addOnSuccessListener(r -> {
                            try { reply(callback, new JSONObject().put("token", r.token()).toString()); }
                            catch (Exception e) { reply(callback, error("Play Integrity failed.")); }
                        })
                        .addOnFailureListener(e -> {
                            Log.w(TAG, "Play Integrity request failed", e);
                            reply(callback, error("Google Play couldn't check this app (" + e.getClass().getSimpleName() + ")."));
                        });
            } catch (Throwable t) {
                Log.w(TAG, "Play Integrity isn't available", t);
                reply(callback, error("Google Play Integrity isn't available on this phone."));
            }
        });
    }

    @SuppressLint("HardwareIds")
    private String deviceId() throws Exception {
        String androidId = Settings.Secure.getString(activity.getContentResolver(), Settings.Secure.ANDROID_ID);
        if (androidId == null || androidId.isEmpty()) throw new IllegalStateException("No Android ID");
        MessageDigest md = MessageDigest.getInstance("SHA-256");
        byte[] hash = md.digest(("instapped-trust|" + activity.getPackageName() + "|" + androidId).getBytes(StandardCharsets.UTF_8));
        StringBuilder sb = new StringBuilder();
        for (byte b : hash) sb.append(String.format(java.util.Locale.ROOT, "%02x", b));
        return sb.toString();
    }

    private static String error(String message) {
        try { return new JSONObject().put("error", message).toString(); } catch (Exception e) { return "{\"error\":\"failed\"}"; }
    }

    /** Runs the task only when the WebView shows this app's own page. */
    private void guard(String callback, Runnable task) {
        activity.runOnUiThread(() -> {
            if (!activity.isOwnPage()) { reply(callback, error("Only available on this app's own pages.")); return; }
            task.run();
        });
    }

    private void reply(String callback, String json) {
        if (callback == null || !callback.matches("[A-Za-z_$][A-Za-z0-9_$]*")) return;
        activity.runPageScript("window['" + callback + "']&&window['" + callback + "'](" + json + ")");
    }
}
