package com.castel.generatedapp;

import android.app.Activity;
import android.content.Intent;
import android.content.ActivityNotFoundException;
import android.os.Handler;
import android.os.Looper;
import android.speech.RecognizerIntent;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.speech.tts.Voice;
import android.webkit.WebView;

import androidx.webkit.JavaScriptReplyProxy;
import androidx.webkit.WebMessageCompat;
import androidx.webkit.WebViewCompat;
import androidx.webkit.WebViewFeature;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.util.ArrayList;
import java.util.Collections;
import java.util.Locale;
import java.util.Set;

/** System speech for an opted-in Aster HTML edition. Replies stay in the document that requested them. */
final class AsterSpeech {
    private static final int REQUEST_DICTATION = 4728;
    private final Activity activity;
    private final Handler main = new Handler(Looper.getMainLooper());
    private TextToSpeech tts;
    private boolean ready, closed;
    private JavaScriptReplyProxy listener, dictationReply, readingReply;
    private int dictationId, readingId;
    private long playbackSerial;
    private String utteranceEnd = "";

    private AsterSpeech(Activity activity) { this.activity = activity; }

    static AsterSpeech attach(Activity activity, WebView webView, String host) {
        if (!WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER)) return null;
        AsterSpeech speech = new AsterSpeech(activity);
        WebViewCompat.addWebMessageListener(webView, "AsterSpeech", Collections.singleton("https://" + host),
            (view, message, origin, isMainFrame, reply) -> {
                if (!isMainFrame || speech.closed || message.getType() != WebMessageCompat.TYPE_STRING) return;
                String raw = message.getData();
                if (raw == null || raw.length() > 210000) return;
                try { speech.receive(new JSONObject(raw), reply); } catch (JSONException ignored) { }
            });
        return speech;
    }

    private static JSONObject event(String type, int id) throws JSONException {
        return new JSONObject().put("type", type).put("id", id);
    }
    private void post(JavaScriptReplyProxy dest, JSONObject data) {
        if (!closed && dest != null) try { dest.postMessage(data.toString()); } catch (RuntimeException ignored) { }
    }
    private void error(JavaScriptReplyProxy dest, int id, String message) {
        try { post(dest, event("error", id).put("message", message)); } catch (JSONException ignored) { }
    }
    private Intent dictationIntent(String lang) {
        Intent request = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
        request.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
        request.putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 1);
        request.putExtra(RecognizerIntent.EXTRA_PROMPT, "Dictate a message for Aster");
        if (!lang.isEmpty()) request.putExtra(RecognizerIntent.EXTRA_LANGUAGE, lang);
        return request;
    }
    private void capabilities() {
        if (listener == null || closed) return;
        try {
            JSONArray voices = new JSONArray();
            Set<Voice> list = ready ? tts.getVoices() : null;
            if (list != null) {
                for (Voice v : list) {
                    voices.put(new JSONObject().put("id", v.getName()).put("name", v.getName())
                            .put("lang", v.getLocale().toLanguageTag()));
                }
            }
            boolean dictate = dictationIntent("").resolveActivity(activity.getPackageManager()) != null;
            post(listener, event("capabilities", 0).put("speech", ready)
                    .put("dictation", dictate).put("voices", voices));
        } catch (JSONException | RuntimeException ex) { error(listener, 0, "Device voices could not be listed."); }
    }
    private void receive(JSONObject d, JavaScriptReplyProxy reply) throws JSONException {
        int id = d.optInt("id"); String lang = d.optString("lang");
        if (lang.length() > 64) lang = "";
        switch (d.optString("op")) {
            case "capabilities":
                listener = reply;
                if (tts == null) {
                    try {
                        tts = new TextToSpeech(activity.getApplicationContext(), status -> main.post(() -> {
                            if (closed) return;
                            ready = status == TextToSpeech.SUCCESS;
                            if (ready) installPlaybackListener();
                            capabilities();
                        }));
                    } catch (RuntimeException ignored) { ready = false; }
                }
                capabilities(); break;
            case "dictate":
                if (dictationReply != null) { error(reply, id, "Finish the current dictation first."); break; }
                try {
                    activity.startActivityForResult(dictationIntent(lang), REQUEST_DICTATION);
                    dictationReply = reply; dictationId = id;
                } catch (ActivityNotFoundException | SecurityException e) {
                    error(reply, id, "A device speech recognizer is unavailable. Use the keyboard microphone.");
                }
                break;
            case "cancel": if (dictationId == id && dictationReply != null) cancelDictation(); break;
            case "speak":
                speak(d.optString("text"), lang, d.optString("voice"), d.optDouble("rate", 1.0), reply, id);
                break;
            case "stop": if (id == readingId && readingReply != null) stopReading(); break;
            default: error(reply, id, "Unknown speech action.");
        }
    }
    private void installPlaybackListener() {
        tts.setOnUtteranceProgressListener(new UtteranceProgressListener() {
            @Override public void onStart(String id) { }
            @Override public void onDone(String id) {
                main.post(() -> {
                    if (closed || !utteranceEnd.equals(id) || readingReply == null) return;
                    try { post(readingReply, event("ended", readingId)); } catch (JSONException ignored) { }
                    readingReply = null; utteranceEnd = "";
                });
            }
            @Override public void onError(String id) {
                main.post(() -> {
                    if (closed || readingReply == null || id == null || !id.startsWith("a" + playbackSerial + "-")) return;
                    error(readingReply, readingId, "Device speech playback failed."); stopReading();
                });
            }
        });
    }
    private void speak(String text, String lang, String voiceName, double rate, JavaScriptReplyProxy reply, int id) {
        if (!ready || text.trim().isEmpty() || text.length() > 100000) {
            error(reply, id, "The device voice is unavailable or the reply exceeds its playback limit."); return;
        }
        stopReading(); readingReply = reply; readingId = id;
        try {
            tts.setLanguage(lang.isEmpty() ? Locale.getDefault() : Locale.forLanguageTag(lang));
            if (!voiceName.isEmpty()) {
                Set<Voice> voices = tts.getVoices();
                if (voices != null) for (Voice v : voices) if (v.getName().equals(voiceName)) { tts.setVoice(v); break; }
            }
            tts.setSpeechRate((float)Math.max(0.5, Math.min(2.0, rate)));
            int limit = Math.max(2, TextToSpeech.getMaxSpeechInputLength() - 1), start = 0, n = 0;
            while (start < text.length()) {
                int end = Math.min(text.length(), start + limit);
                if (end < text.length()) {
                    int space = text.lastIndexOf(' ', end);
                    if (space > start + limit / 2) end = space;
                    else if (Character.isHighSurrogate(text.charAt(end - 1))) end--;
                }
                String token = "a" + playbackSerial + "-" + n++;
                if (end == text.length()) utteranceEnd = token;
                if (tts.speak(text.substring(start, end), TextToSpeech.QUEUE_ADD, null, token) == TextToSpeech.ERROR)
                    throw new IllegalStateException();
                start = end;
            }
        } catch (RuntimeException e) { error(reply, id, "Device speech playback failed."); stopReading(); }
    }
    boolean onResult(int requestCode, int resultCode, Intent data) {
        if (requestCode != REQUEST_DICTATION) return false;
        JavaScriptReplyProxy dest = dictationReply; dictationReply = null;
        if (dest == null) return true;
        try {
            ArrayList<String> text = data == null ? null : data.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS);
            boolean ok = resultCode == Activity.RESULT_OK && text != null && !text.isEmpty() && text.get(0) != null;
            JSONObject response = event(ok ? "transcript" : "cancelled", dictationId);
            if (ok) response.put("text", text.get(0));
            post(dest, response);
        } catch (JSONException ignored) { }
        return true;
    }
    private void cancelDictation() {
        dictationReply = null;
        try { activity.finishActivity(REQUEST_DICTATION); } catch (RuntimeException ignored) { }
    }
    private void stopReading() {
        playbackSerial++; readingReply = null; utteranceEnd = "";
        if (ready) try { tts.stop(); } catch (RuntimeException ignored) { }
    }
    void leaveDocument() {
        listener = null;
        if (dictationReply != null) cancelDictation();
        stopReading();
    }
    void close() {
        closed = true; leaveDocument(); main.removeCallbacksAndMessages(null);
        if (tts != null) { tts.shutdown(); tts = null; }
    }
}
