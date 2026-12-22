/*
 * instApped Android runtime — © 2026 instApped. All rights reserved.
 * Licensed only for use inside apps built by instApped (https://instapped.com/license.html).
 * Reuse outside such apps needs written permission: instapped@gmail.com
 */
package com.castel.generatedapp;

import android.Manifest;
import android.app.AlertDialog;
import android.app.DownloadManager;
import android.content.ActivityNotFoundException;
import android.content.ContentValues;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.graphics.drawable.Drawable;
import android.net.ConnectivityManager;
import android.net.Network;
import android.net.NetworkCapabilities;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.os.Handler;
import android.os.Looper;
import android.os.Message;
import android.print.PrintAttributes;
import android.print.PrintDocumentAdapter;
import android.print.PrintManager;
import android.os.SystemClock;
import android.provider.MediaStore;
import android.provider.Settings;
import android.graphics.Canvas;
import android.graphics.Paint;
import android.graphics.RectF;
import android.graphics.drawable.GradientDrawable;
import android.widget.ProgressBar;
import android.util.Base64;
import android.util.Log;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.view.Window;
import android.view.WindowManager;
import android.webkit.CookieManager;
import android.webkit.GeolocationPermissions;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.URLUtil;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.widget.Toast;

import java.io.BufferedInputStream;
import java.io.BufferedOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.security.MessageDigest;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;
import java.util.function.Consumer;
import java.util.zip.ZipEntry;
import java.util.zip.ZipInputStream;

import androidx.activity.ComponentActivity;
import androidx.activity.OnBackPressedCallback;
import androidx.activity.result.ActivityResultLauncher;
import androidx.activity.result.contract.ActivityResultContracts;
import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import androidx.core.content.ContextCompat;
import androidx.core.content.FileProvider;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import androidx.activity.result.IntentSenderRequest;
import androidx.swiperefreshlayout.widget.SwipeRefreshLayout;
import androidx.work.Constraints;
import androidx.work.Data;
import androidx.work.ExistingPeriodicWorkPolicy;
import androidx.work.NetworkType;
import androidx.work.PeriodicWorkRequest;
import androidx.work.WorkManager;
import com.google.android.play.core.appupdate.AppUpdateInfo;
import com.google.android.play.core.appupdate.AppUpdateManager;
import com.google.android.play.core.appupdate.AppUpdateManagerFactory;
import com.google.android.play.core.appupdate.AppUpdateOptions;
import com.google.android.play.core.install.InstallStateUpdatedListener;
import com.google.android.play.core.install.model.AppUpdateType;
import com.google.android.play.core.install.model.InstallStatus;
import com.google.android.play.core.install.model.UpdateAvailability;
import androidx.webkit.ServiceWorkerClientCompat;
import androidx.webkit.ServiceWorkerControllerCompat;
import androidx.webkit.WebResourceErrorCompat;
import androidx.webkit.WebViewAssetLoader;
import androidx.webkit.WebViewClientCompat;
import androidx.webkit.WebViewCompat;
import androidx.webkit.WebViewFeature;

public class MainActivity extends ComponentActivity {
    private WebView webView;
    private WebViewAssetLoader assetLoader;
    private ValueCallback<Uri[]> fileChooserCallback;
    private final ExecutorService dataExecutor = Executors.newSingleThreadExecutor();
    private File offlineDataDir;
    private long lastBackPressedAt = 0L;

    // ---- Build options: each line below is rewritten by scripts/generate-app.py ----
    private static final boolean OFFLINE_STORAGE = false;
    private static final boolean AUTO_UPDATE = false;
    private static final int CACHE_MODE = WebSettings.LOAD_DEFAULT;

    private static final boolean ALLOW_EXTERNAL_LINKS = true;
    private static final boolean ENABLE_ZOOM = false;
    private static final boolean FULLSCREEN = false;
    private static final boolean BACK_NAVIGATION = true;
    private static final boolean PULL_TO_REFRESH = false;
    private static final boolean KEEP_AWAKE = false;
    private static final boolean ALLOW_LOCATION = false;
    private static final boolean ALLOW_CAMERA = false;
    private static final boolean ALLOW_MICROPHONE = false;
    private static final String SPLASH_MODE = "icon";
    private static final boolean SPLASH_FIT_COVER = true;
    private static final int SPLASH_MIN_MS = 600;
    private static final int THEME_COLOR = 0xFF080B14;
    private static final int SPLASH_COLOR = 0xFF080B14;
    private static final String[] INTERNAL_HOSTS = {};
    private static final String USER_AGENT_SUFFIX = "";
    private static final boolean UPDATE_ALERTS = false;
    private static final boolean PLAY_UPDATES = true;
    private static final String UPDATE_FEED_URL = "";
    private static final int UPDATE_CHECK_HOURS = 12;
    private static final boolean PAGE_NOTIFICATIONS = false;
    private static final boolean SPLASH_BADGE = false;
    private static final boolean WATERMARK = false;
    private static final boolean PLAY_BILLING = false;
    private static final boolean MEDIA_PLAYER = false;
    private static final boolean LOCAL_FILES = false;
    private static final boolean DEVICE_TRUST = false;
    private static final boolean APP_LINKS = true;
    private static final String CONTACT_TYPE = "";
    private static final String CONTACT_VALUE = "";
    private static final String CONTACT_LABEL = "";
    private static final boolean RATE_PROMPT = false;
    private static final String START_URL = "__TARGET_URL__";
    // ---- End of build options ----

    private static final String TAG = "CastelAppFactory";
    private static final int SPLASH_MAX_MS = 8000;
    // Address the app's own files are served from. An app built from HTML can use
    // its website's address instead, so it keeps the storage (saved data, sign-ins,
    // licenses) of an earlier version that loaded that website.
    private static final String LOCAL_HOST = "appassets.androidplatform.net";

    private FrameLayout root;
    private FrameLayout content;
    private SwipeRefreshLayout swipe;
    private View splashView;
    private View errorView;
    private TextView errorTitle;
    private TextView errorBody;
    private TextView errorSteps;
    private TextView errorDetail;
    private TextView errorStatus;
    private ProgressBar errorSpinner;
    private Button errorRetry;
    private Button errorSettings;
    private Button errorBrowser;
    private ErrorIcon errorIcon;
    private boolean loadFailed = false;
    private boolean retrying = false;
    private int failedCode = 0;
    private String failedDescription = "";
    private FrameLayout videoContainer;
    private View customView;
    private WebChromeClient.CustomViewCallback customViewCallback;
    private WindowInsetsControllerCompat insetsController;
    private ConnectivityManager connectivity;
    private ConnectivityManager.NetworkCallback networkCallback;
    private final long startedAt = SystemClock.elapsedRealtime();
    private boolean contentReady = false;
    private boolean splashHidden = false;
    private boolean errorShowing = false;
    // Zoom off: the page's scale once it has loaded; anything above it gets undone.
    private float zoomBaseScale = 0f;
    private boolean loadedWhileOffline = false;
    private String failedUrl = null;
    private Consumer<Map<String, Boolean>> pendingPermissionResult;
    private Uri captureUri;
    private AppUpdateManager appUpdateManager;
    private InstallStateUpdatedListener installListener;
    private boolean updatePromptShown = false;
    private final ActivityResultLauncher<IntentSenderRequest> playUpdateLauncher =
            registerForActivityResult(new ActivityResultContracts.StartIntentSenderForResult(), result -> { });
    private FrameLayout popupLayer;
    private WebView popupView;
    private TextView popupTitle;
    private final Handler linkHandler = new Handler(Looper.getMainLooper(), msg -> {
        String url = msg.getData() == null ? null : msg.getData().getString("url");
        openLinkFromNewWindow(url);
        return true;
    });

    private final ActivityResultLauncher<String[]> permissionLauncher =
            registerForActivityResult(new ActivityResultContracts.RequestMultiplePermissions(), result -> {
                Consumer<Map<String, Boolean>> callback = pendingPermissionResult;
                pendingPermissionResult = null;
                if (callback != null) callback.accept(result);
            });

    @Override
    protected void onCreate(@Nullable Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        Log.i(TAG, "APP_CREATE");
        UpdateFeed.clearIfUpdated(getApplicationContext());
        if (RATE_PROMPT) countLaunch();
        Window window = getWindow();
        try {
            configureWindow(window);
            initializeWebView(window, savedInstanceState);
        } catch (Throwable fatal) {
            Log.e(TAG, "LAUNCH_FAILED:" + fatal, fatal);
            showLaunchError(fatal);
        }
    }

    // ------------------------------------------------------------------ window

    private void configureWindow(Window window) {
        // Draw edge to edge on every Android version (Android 15+ forces it at
        // target API 35+) and pad the content by the system bar and keyboard
        // insets, so pages are never hidden behind the status bar or keyboard.
        WindowCompat.setDecorFitsSystemWindows(window, false);
        window.setStatusBarColor(Color.TRANSPARENT);
        window.setNavigationBarColor(Color.TRANSPARENT);
        if (Build.VERSION.SDK_INT < 30) {
            window.setSoftInputMode(WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE);
        }
        insetsController = WindowCompat.getInsetsController(window, window.getDecorView());
        boolean lightBars = isLightColor(THEME_COLOR);
        insetsController.setAppearanceLightStatusBars(lightBars);
        insetsController.setAppearanceLightNavigationBars(lightBars);
        if (KEEP_AWAKE) window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        if (FULLSCREEN && Build.VERSION.SDK_INT >= 28) {
            WindowManager.LayoutParams lp = window.getAttributes();
            lp.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
            window.setAttributes(lp);
        }
        applyFullscreen();
    }

    private void applyFullscreen() {
        if (insetsController == null) return;
        if (FULLSCREEN || customView != null) {
            insetsController.setSystemBarsBehavior(WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
            insetsController.hide(WindowInsetsCompat.Type.systemBars());
        } else {
            insetsController.show(WindowInsetsCompat.Type.systemBars());
        }
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus && (FULLSCREEN || customView != null)) applyFullscreen();
    }

    // ----------------------------------------------------------------- webview

    private void initializeWebView(Window window, @Nullable Bundle savedInstanceState) {
        root = new FrameLayout(this);
        root.setBackgroundColor(THEME_COLOR);
        content = new FrameLayout(this);
        root.addView(content, match());

        webView = new WebView(this);
        webView.setBackgroundColor(Color.WHITE);
        if (PULL_TO_REFRESH) {
            swipe = new SwipeRefreshLayout(this);
            swipe.addView(webView, match());
            swipe.setColorSchemeColors(isLightColor(THEME_COLOR) ? Color.BLACK : THEME_COLOR);
            swipe.setOnChildScrollUpCallback((parent, child) -> webView != null && webView.getScrollY() > 0);
            swipe.setOnRefreshListener(() -> { if (errorShowing) retry(); else if (webView != null) webView.reload(); });
            content.addView(swipe, match());
        } else {
            content.addView(webView, match());
        }
        if (!CONTACT_TYPE.isEmpty() && !CONTACT_VALUE.isEmpty()) {
            FrameLayout.LayoutParams lp = new FrameLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, dp(48), Gravity.BOTTOM | Gravity.END);
            lp.setMargins(dp(16), dp(16), dp(16), dp(24));
            content.addView(buildContactButton(), lp);
        }
        errorView = buildErrorView();
        errorView.setVisibility(View.GONE);
        content.addView(errorView, match());
        if (WATERMARK) content.addView(buildWatermark(), watermarkParams());

        videoContainer = new FrameLayout(this);
        videoContainer.setBackgroundColor(Color.BLACK);
        videoContainer.setVisibility(View.GONE);
        root.addView(videoContainer, match());

        setContentView(root);
        ViewCompat.setOnApplyWindowInsetsListener(content, (v, insets) -> {
            int types = WindowInsetsCompat.Type.ime();
            if (!FULLSCREEN) types |= WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout();
            Insets bars = insets.getInsets(types);
            v.setPadding(bars.left, bars.top, bars.right, bars.bottom);
            return WindowInsetsCompat.CONSUMED;
        });
        setupSplash(savedInstanceState != null);

        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(true);
        settings.setBuiltInZoomControls(ENABLE_ZOOM);
        settings.setDisplayZoomControls(false);
        settings.setSupportZoom(ENABLE_ZOOM);
        if (!ENABLE_ZOOM) {
            // Zoom off means the app never changes scale: no pinch, no double-tap,
            // no jump-in when a text field gets focus, and the phone's font-size
            // setting doesn't blow up the layout.
            settings.setTextZoom(100);
            if (WebViewFeature.isFeatureSupported(WebViewFeature.DOCUMENT_START_SCRIPT)) {
                try { WebViewCompat.addDocumentStartJavaScript(webView, NO_ZOOM_SCRIPT, Collections.singleton("*")); } catch (Exception ignored) {}
            }
        }
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setLoadsImagesAutomatically(true);
        settings.setJavaScriptCanOpenWindowsAutomatically(true);
        // Behave like mobile Chrome: real popup windows (window.open, sign-in
        // popups), wide viewport for pages without a viewport tag.
        settings.setSupportMultipleWindows(true);
        settings.setUseWideViewPort(true);
        settings.setLoadWithOverviewMode(true);
        settings.setGeolocationEnabled(ALLOW_LOCATION);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_COMPATIBILITY_MODE);
        if (!USER_AGENT_SUFFIX.isEmpty()) settings.setUserAgentString(settings.getUserAgentString() + " " + USER_AGENT_SUFFIX);
        CookieManager.getInstance().setAcceptCookie(true);
        CookieManager.getInstance().setAcceptThirdPartyCookies(webView, true);
        offlineDataDir = new File(getFilesDir(), "offline-data");
        if (OFFLINE_STORAGE) offlineDataDir.mkdirs();
        webView.addJavascriptInterface(new OfflineStorageBridge(), "CastelApp");
        if (PLAY_BILLING) attachPlayBilling();
        if (MEDIA_PLAYER) attachMediaBridge();
        if (LOCAL_FILES) attachLocalFiles();
        if (DEVICE_TRUST) attachDeviceTrust();

        connectivity = (ConnectivityManager) getSystemService(Context.CONNECTIVITY_SERVICE);
        applyCacheMode();
        registerNetworkCallback();

        assetLoader = new WebViewAssetLoader.Builder()
                .setDomain(LOCAL_HOST)
                .addPathHandler("/data/", path -> {
                    if (!OFFLINE_STORAGE) return null;
                    try {
                        String safe = path.replace('\\', '/');
                        if (safe.contains("..") || safe.startsWith("/")) return null;
                        File f = new File(offlineDataDir, safe);
                        if (!f.isFile()) return null;
                        return new WebResourceResponse(mimeType(safe), charsetFor(safe), new FileInputStream(f));
                    } catch (Exception ignored) { return null; }
                })
                // The page's library folders (window.CastelFiles), when this app has them.
                .addPathHandler("/castel-files/", path -> filesHooks == null ? null : filesHooks.serve(path))
                // Legacy start URL (/assets/index.html) keeps working for older builds.
                .addPathHandler("/assets/", path -> serveLocalAsset(path, false))
                // Uploaded sites are served from the root, like a normal web host, so
                // root-relative paths (/css/app.css) and client-side routes work.
                .addPathHandler("/", path -> serveLocalAsset(path, true))
                .build();
        if (WebViewFeature.isFeatureSupported(WebViewFeature.SERVICE_WORKER_BASIC_USAGE)
                && WebViewFeature.isFeatureSupported(WebViewFeature.SERVICE_WORKER_SHOULD_INTERCEPT_REQUEST)) {
            // Let service workers (PWAs, offline caches) load the app's own files.
            ServiceWorkerControllerCompat.getInstance().setServiceWorkerClient(new ServiceWorkerClientCompat() {
                @Override
                public WebResourceResponse shouldInterceptRequest(@NonNull WebResourceRequest request) {
                    return assetLoader.shouldInterceptRequest(request.getUrl());
                }
            });
        }

        webView.setWebViewClient(new WebViewClientCompat() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                if (mediaHooks != null) {
                    WebResourceResponse media = mediaHooks.intercept(request);
                    if (media != null) return media;
                }
                return assetLoader.shouldInterceptRequest(request.getUrl());
            }
            @Override
            @SuppressWarnings("deprecation")
            public WebResourceResponse shouldInterceptRequest(WebView view, String url) {
                return assetLoader.shouldInterceptRequest(Uri.parse(url));
            }
            @Override
            public boolean shouldOverrideUrlLoading(@NonNull WebView view, @NonNull WebResourceRequest request) {
                if (!request.isForMainFrame()) return false;
                return handleNavigation(request.getUrl(), request.hasGesture(), request.isRedirect());
            }
            @Override
            @SuppressWarnings("deprecation")
            public boolean shouldOverrideUrlLoading(WebView view, String url) {
                return handleNavigation(Uri.parse(url), true, false);
            }
            @Override
            public void onPageStarted(WebView view, String url, android.graphics.Bitmap favicon) {
                super.onPageStarted(view, url, favicon);
                Log.i("CastelAppFactory", "PAGE_STARTED:" + url);
                zoomBaseScale = 0f;
                loadFailed = false;
                if (!isOnline() && CACHE_MODE != WebSettings.LOAD_NO_CACHE) loadedWhileOffline = true;
            }
            @Override
            public void onScaleChanged(WebView view, float oldScale, float newScale) {
                super.onScaleChanged(view, oldScale, newScale);
                if (ENABLE_ZOOM) return;
                // Last line of defence when zoom is off (a page or the keyboard
                // zoomed in anyway): go straight back. zoomBy never goes below the
                // page's smallest scale, so this can't shrink or loop.
                if (zoomBaseScale <= 0f || newScale < zoomBaseScale) { zoomBaseScale = newScale; return; }
                if (newScale > zoomBaseScale * 1.02f) {
                    final float factor = zoomBaseScale / newScale;
                    if (factor >= 0.01f) view.post(() -> { try { view.zoomBy(factor); } catch (Exception ignored) {} });
                }
            }
            @Override
            public void onPageFinished(WebView view, String url) {
                super.onPageFinished(view, url);
                Log.i("CastelAppFactory", "PAGE_LOADED:" + url);
                if (swipe != null) swipe.setRefreshing(false);
                // The error screen stays up until a page really loads, so the
                // WebView's own "Webpage not available" page is never seen.
                if (errorShowing && !loadFailed && url != null && !url.startsWith("about:") && !url.startsWith("data:")) hideError();
                // WebView's native DownloadListener cannot handle blob: URLs used by
                // canvas/image exports. Capture download links and hand their bytes
                // to the native bridge so exports save to Android Downloads.
                String downloadBridgeScript = "(function(){if(window.__castelBlobDownloadsInstalled)return;window.__castelBlobDownloadsInstalled=true;document.addEventListener('click',function(ev){var a=ev.target&&ev.target.closest?ev.target.closest('a[download]'):null;if(!a)return;var href=a.href||'';if(!href.startsWith('blob:')&&!href.startsWith('data:'))return;ev.preventDefault();ev.stopImmediatePropagation();var name=a.getAttribute('download')||'download.png';var send=function(data){try{window.CastelApp.saveBase64File(data,name)}catch(e){console.error('Native save failed',e)}};if(href.startsWith('data:')){send(href);return;}fetch(href).then(function(r){return r.blob()}).then(function(blob){var reader=new FileReader();reader.onloadend=function(){send(reader.result)};reader.readAsDataURL(blob)}).catch(function(e){console.error('Blob export failed',e)});},true)})()";
                view.evaluateJavascript(downloadBridgeScript, null);
                if (!ENABLE_ZOOM) {
                    view.evaluateJavascript(NO_ZOOM_SCRIPT, null);
                    zoomBaseScale = currentScale(view);
                }
                // Android WebView has no navigator.share; route it to the native share sheet.
                // Files (pictures, videos) go through shareBase64File, so navigator.share({ files }) works as in mobile Chrome.
                String shareShim = "(function(){if(navigator.share||!window.CastelApp)return;navigator.share=function(d){d=d||{};var f=d.files&&d.files[0];if(f&&window.CastelApp.shareBase64File){return new Promise(function(ok,no){var r=new FileReader();r.onload=function(){try{window.CastelApp.shareBase64File(String(r.result),String(f.name||'share'),[d.text,d.url].filter(Boolean).join('\\n'));ok()}catch(e){no(e)}};r.onerror=function(){no(r.error)};r.readAsDataURL(f)})}try{window.CastelApp.share(String(d.title||''),String(d.text||''),String(d.url||''));return Promise.resolve()}catch(e){return Promise.reject(e)}};navigator.canShare=function(d){return !(d&&d.files&&d.files.length)||!!window.CastelApp.shareBase64File}})()";
                view.evaluateJavascript(shareShim, null);
                // window.print() does nothing in WebView by default; use Android printing (also saves PDFs).
                view.evaluateJavascript("(function(){if(!window.CastelApp||window.__castelPrint)return;window.__castelPrint=1;window.print=function(){window.CastelApp.print(document.title||'')}})()", null);
                if (PAGE_NOTIFICATIONS) view.evaluateJavascript(NOTIFICATION_SHIM, null);
                if (!errorShowing && url != null && !url.startsWith("about:")) {
                    boolean first = !contentReady;
                    contentReady = true;
                    maybeHideSplash();
                    if (first && UPDATE_ALERTS) root.postDelayed(MainActivity.this::startUpdateChecks, SPLASH_MIN_MS + 1500);
                    if (first && RATE_PROMPT) root.postDelayed(MainActivity.this::maybeAskForRating, SPLASH_MIN_MS + 6000);
                }
            }
            @Override
            @androidx.annotation.RequiresApi(26)
            public boolean onRenderProcessGone(WebView view, android.webkit.RenderProcessGoneDetail detail) {
                // The page's renderer crashed or was killed for memory. Mobile Chrome
                // shows an error and lets you reload; never take the whole app down.
                Log.e(TAG, "RENDERER_GONE:crash=" + detail.didCrash());
                recoverFromRendererLoss(view);
                return true;
            }
            @Override
            public void onReceivedError(@NonNull WebView view, @NonNull WebResourceRequest request, @NonNull WebResourceErrorCompat error) {
                super.onReceivedError(view, request, error);
                if (request.isForMainFrame()) {
                    loadFailed = true;
                    failedCode = WebViewFeature.isFeatureSupported(WebViewFeature.WEB_RESOURCE_ERROR_GET_CODE) ? error.getErrorCode() : 0;
                    CharSequence desc = WebViewFeature.isFeatureSupported(WebViewFeature.WEB_RESOURCE_ERROR_GET_DESCRIPTION) ? error.getDescription() : null;
                    failedDescription = desc == null ? "" : desc.toString();
                    Log.e("CastelAppFactory", "PAGE_ERROR:" + request.getUrl() + ":" + failedCode + ":" + failedDescription);
                    showError(request.getUrl().toString());
                }
            }
        });

        // WebView does not download attachment responses by itself. Route APK/AAB
        // and other attachment downloads through Android's system DownloadManager
        // so they appear in Downloads and survive leaving this screen.
        webView.setDownloadListener((url, userAgent, contentDisposition, mimeType, contentLength) -> {
            try {
                Uri uri = Uri.parse(url);
                String scheme = uri.getScheme();
                if (scheme == null || !(scheme.equalsIgnoreCase("https") || scheme.equalsIgnoreCase("http"))) {
                    Toast.makeText(this, "This download link is not supported.", Toast.LENGTH_LONG).show();
                    return;
                }
                DownloadManager.Request request = new DownloadManager.Request(uri);
                String fileName = URLUtil.guessFileName(url, contentDisposition, mimeType);
                if (fileName == null || fileName.trim().isEmpty()) fileName = "download";
                fileName = fileName.replaceAll("[\\\\/:*?\\\"<>|]", "_");
                request.setTitle(fileName);
                request.setDescription("Downloading " + fileName);
                request.setMimeType(mimeType == null || mimeType.isEmpty() ? "application/octet-stream" : mimeType);
                // Send the page's session so downloads behind a login still work.
                String cookies = CookieManager.getInstance().getCookie(url);
                if (cookies != null && !cookies.isEmpty()) request.addRequestHeader("Cookie", cookies);
                if (userAgent != null && !userAgent.isEmpty()) request.addRequestHeader("User-Agent", userAgent);
                request.setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED);
                request.setAllowedOverMetered(true);
                request.setAllowedOverRoaming(true);
                request.setDestinationInExternalPublicDir(Environment.DIRECTORY_DOWNLOADS, fileName);
                DownloadManager manager = (DownloadManager) getSystemService(Context.DOWNLOAD_SERVICE);
                if (manager == null) throw new IllegalStateException("Android download service is unavailable");
                manager.enqueue(request);
                Toast.makeText(this, "Download started. Check your notifications or Downloads folder.", Toast.LENGTH_LONG).show();
            } catch (Exception e) {
                Log.e("CastelAppFactory", "DOWNLOAD_START_FAILED", e);
                Toast.makeText(this, "Could not start download. Please try again.", Toast.LENGTH_LONG).show();
            }
        });

        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
                if (fileChooserCallback != null) fileChooserCallback.onReceiveValue(null);
                fileChooserCallback = callback;
                boolean wantsImage = acceptsType(params.getAcceptTypes(), "image/");
                boolean wantsVideo = acceptsType(params.getAcceptTypes(), "video/");
                if ((wantsImage || wantsVideo) && ALLOW_CAMERA
                        && ContextCompat.checkSelfPermission(MainActivity.this, Manifest.permission.CAMERA) != PackageManager.PERMISSION_GRANTED) {
                    // Apps that declare CAMERA must hold it before using the camera app.
                    requestAndroidPermissions(new String[]{Manifest.permission.CAMERA}, granted ->
                            openFileChooser(params, wantsImage, wantsVideo, granted.contains(Manifest.permission.CAMERA)));
                } else {
                    openFileChooser(params, wantsImage, wantsVideo, true);
                }
                return true;
            }
            @Override
            public boolean onCreateWindow(WebView view, boolean isDialog, boolean isUserGesture, Message resultMsg) {
                WebView.HitTestResult hit = view.getHitTestResult();
                int type = hit == null ? WebView.HitTestResult.UNKNOWN_TYPE : hit.getType();
                if (isUserGesture && type == WebView.HitTestResult.SRC_ANCHOR_TYPE) {
                    // <a target="_blank">: treat like a normal link tap.
                    openLinkFromNewWindow(hit.getExtra());
                    return false;
                }
                if (isUserGesture && type == WebView.HitTestResult.SRC_IMAGE_ANCHOR_TYPE) {
                    view.requestFocusNodeHref(linkHandler.obtainMessage());
                    return false;
                }
                // window.open(): a real popup, so window.opener, postMessage and
                // window.close() work for sign-in and payment popups.
                WebView child = openPopupWindow();
                WebView.WebViewTransport transport = (WebView.WebViewTransport) resultMsg.obj;
                transport.setWebView(child);
                resultMsg.sendToTarget();
                return true;
            }
            @Override
            public void onShowCustomView(View view, CustomViewCallback callback) {
                // Fullscreen video (for example, the YouTube fullscreen button).
                if (customView != null) { callback.onCustomViewHidden(); return; }
                customView = view;
                customViewCallback = callback;
                videoContainer.addView(view, match());
                videoContainer.setVisibility(View.VISIBLE);
                applyFullscreen();
            }
            @Override
            public void onHideCustomView() { exitCustomView(); }
            @Override
            public boolean onConsoleMessage(android.webkit.ConsoleMessage message) {
                // Page console output in logcat (adb logcat -s CastelAppFactory) for debugging.
                Log.i(TAG, "CONSOLE:" + message.messageLevel() + ":" + message.message() + " @" + message.sourceId() + ":" + message.lineNumber());
                return true;
            }
            @Override
            public void onGeolocationPermissionsShowPrompt(String origin, GeolocationPermissions.Callback callback) {
                if (!ALLOW_LOCATION) { callback.invoke(origin, false, false); return; }
                requestAndroidPermissions(new String[]{Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION},
                        granted -> callback.invoke(origin, granted.contains(Manifest.permission.ACCESS_FINE_LOCATION) || granted.contains(Manifest.permission.ACCESS_COARSE_LOCATION), false));
            }
            @Override
            public void onPermissionRequest(PermissionRequest request) {
                runOnUiThread(() -> handleWebPermission(request));
            }
        });

        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                if (customView != null) { exitCustomView(); return; }
                if (popupView != null) {
                    if (popupView.canGoBack()) popupView.goBack(); else closePopupWindow();
                    return;
                }
                WebView currentWebView = webView;
                if (BACK_NAVIGATION) {
                    if (errorShowing && currentWebView != null && currentWebView.canGoBack()) {
                        hideError();
                        currentWebView.goBack();
                        return;
                    }
                    if (currentWebView != null && currentWebView.canGoBack()) {
                        currentWebView.goBack();
                        lastBackPressedAt = 0L;
                        return;
                    }
                    // Do not immediately close the app when there is no WebView
                    // history (common on the initial screen or in single-page apps).
                    long now = SystemClock.elapsedRealtime();
                    if (now - lastBackPressedAt >= 2000L) {
                        lastBackPressedAt = now;
                        Toast.makeText(MainActivity.this,
                                "You're at the start. Press Back again to exit.",
                                Toast.LENGTH_SHORT).show();
                        return;
                    }
                }
                setEnabled(false);
                getOnBackPressedDispatcher().onBackPressed();
                setEnabled(true);
            }
        });

        // Restore the page after Android recreates the screen (dark-mode switch,
        // process death). An empty history (recreated before the first page
        // loaded) must still load the start page, or the app stays blank.
        android.webkit.WebBackForwardList history = savedInstanceState == null ? null : webView.restoreState(savedInstanceState);
        boolean restored = history != null && history.getSize() > 0;
        Log.i(TAG, "WEBVIEW_READY:" + (restored ? "restored" : "fresh"));
        if (!restored) {
            // Android can recreate the screen before this runs (it then has no WebView): skip it there.
            webView.post(() -> { if (webView != null) webView.loadUrl("__TARGET_URL__"); });
        }
    }

    // ------------------------------------------------------------------ splash

    private void setupSplash(boolean restoring) {
        if (restoring && splashHidden) return;
        boolean art = "art".equals(SPLASH_MODE) && splashArtId() != 0;
        // A plain overlay, never a draw-blocking listener: holding the first frame
        // starves the main thread's message queue and the page would never load.
        // On Android 12+ the system splash shows the icon first and this overlay
        // continues it seamlessly until the page is ready.
        splashView = buildSplashView(art);
        root.addView(splashView, match());
        root.postDelayed(this::forceHideSplash, SPLASH_MAX_MS);
    }

    @SuppressWarnings("DiscouragedApi")
    private int splashArtId() {
        return getResources().getIdentifier("splash_art", "drawable", getPackageName());
    }

    private View buildSplashView(boolean art) {
        FrameLayout splash = new FrameLayout(this);
        splash.setBackgroundColor(SPLASH_COLOR);
        splash.setClickable(true);
        ImageView image = new ImageView(this);
        image.setContentDescription(getApplicationInfo().loadLabel(getPackageManager()));
        if (art) {
            image.setImageResource(splashArtId());
            image.setScaleType(SPLASH_FIT_COVER ? ImageView.ScaleType.CENTER_CROP : ImageView.ScaleType.FIT_CENTER);
            splash.addView(image, match());
        } else {
            Drawable icon = getPackageManager().getApplicationIcon(getApplicationInfo());
            image.setImageDrawable(icon);
            int size = dp(Build.VERSION.SDK_INT >= 31 ? 160 : 112);
            splash.addView(image, new FrameLayout.LayoutParams(size, size, Gravity.CENTER));
        }
        if (SPLASH_BADGE) {
            // Free-plan apps: a small, unobtrusive credit at the bottom of the splash.
            TextView badge = new TextView(this);
            badge.setText("Made with instApped");
            badge.setTextSize(TypedValue.COMPLEX_UNIT_SP, 12);
            badge.setTextColor(isLightColor(SPLASH_COLOR) ? Color.argb(150, 16, 26, 46) : Color.argb(170, 255, 255, 255));
            FrameLayout.LayoutParams lp = new FrameLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT, Gravity.BOTTOM | Gravity.CENTER_HORIZONTAL);
            lp.bottomMargin = dp(48);
            splash.addView(badge, lp);
        }
        return splash;
    }

    /**
     * Free-plan apps: a small, semi-transparent "made with instApped" mark in the
     * bottom-left corner of every screen. It never takes touches, so the page under
     * it still works.
     */
    private View buildWatermark() {
        TextView mark = new TextView(this);
        mark.setText("made with instApped");
        mark.setTextSize(TypedValue.COMPLEX_UNIT_SP, 13);
        mark.setTextColor(Color.WHITE);
        mark.setIncludeFontPadding(false);
        mark.setPadding(dp(10), dp(5), dp(10), dp(5));
        android.graphics.drawable.GradientDrawable pill = new android.graphics.drawable.GradientDrawable();
        pill.setCornerRadius(dp(14));
        pill.setColor(Color.argb(150, 16, 26, 46));
        mark.setBackground(pill);
        mark.setAlpha(0.7f);
        mark.setClickable(false);
        mark.setFocusable(false);
        mark.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_NO);
        mark.setTag("instapped-watermark");
        return mark;
    }

    private FrameLayout.LayoutParams watermarkParams() {
        FrameLayout.LayoutParams lp = new FrameLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT, Gravity.BOTTOM | Gravity.START);
        lp.leftMargin = dp(10);
        lp.bottomMargin = dp(10);
        return lp;
    }

    private void maybeHideSplash() {
        if (splashView == null || splashHidden) return;
        long wait = Math.max(0, SPLASH_MIN_MS - (SystemClock.elapsedRealtime() - startedAt));
        root.postDelayed(this::forceHideSplash, wait);
    }

    private void forceHideSplash() {
        if (splashView == null || splashHidden) return;
        splashHidden = true;
        final View splash = splashView;
        splash.animate().alpha(0f).setDuration(220).withEndAction(() -> {
            if (root != null) root.removeView(splash);
        }).start();
    }

    // ------------------------------------------------------------ offline/error

    /** A friendly error screen with what happened, what to do, and buttons for it. */
    private View buildErrorView() {
        boolean light = isLightColor(THEME_COLOR);
        int fg = light ? Color.rgb(16, 26, 46) : Color.WHITE;
        android.widget.ScrollView scroll = new android.widget.ScrollView(this);
        scroll.setFillViewport(true);
        scroll.setBackgroundColor(THEME_COLOR);
        scroll.setClickable(true);
        LinearLayout box = new LinearLayout(this);
        box.setOrientation(LinearLayout.VERTICAL);
        box.setGravity(Gravity.CENTER);
        box.setPadding(dp(28), dp(40), dp(28), dp(32));
        errorIcon = new ErrorIcon(this, fg);
        LinearLayout.LayoutParams iconLp = new LinearLayout.LayoutParams(dp(72), dp(72));
        iconLp.bottomMargin = dp(18);
        box.addView(errorIcon, iconLp);
        errorTitle = new TextView(this);
        errorTitle.setTextColor(fg);
        errorTitle.setTextSize(TypedValue.COMPLEX_UNIT_SP, 22);
        errorTitle.setTypeface(android.graphics.Typeface.DEFAULT_BOLD);
        errorTitle.setGravity(Gravity.CENTER);
        errorBody = new TextView(this);
        errorBody.setTextColor(fg);
        errorBody.setAlpha(0.82f);
        errorBody.setTextSize(TypedValue.COMPLEX_UNIT_SP, 15.5f);
        errorBody.setGravity(Gravity.CENTER);
        errorBody.setLineSpacing(0, 1.15f);
        errorBody.setPadding(0, dp(8), 0, dp(14));
        errorSteps = new TextView(this);
        errorSteps.setTextColor(fg);
        errorSteps.setAlpha(0.9f);
        errorSteps.setTextSize(TypedValue.COMPLEX_UNIT_SP, 14.5f);
        errorSteps.setLineSpacing(dp(3), 1f);
        GradientDrawable stepsBg = new GradientDrawable();
        stepsBg.setCornerRadius(dp(14));
        stepsBg.setColor(light ? 0x0F101A2E : 0x1AFFFFFF);
        errorSteps.setBackground(stepsBg);
        errorSteps.setPadding(dp(16), dp(12), dp(16), dp(12));
        errorRetry = errorButton("Try again", fg, true);
        errorRetry.setOnClickListener(v -> retry());
        errorSettings = errorButton("Wi-Fi and mobile data settings", fg, false);
        errorSettings.setOnClickListener(v -> openConnectionSettings());
        errorBrowser = errorButton("Open in browser", fg, false);
        errorBrowser.setOnClickListener(v -> { if (failedUrl != null && failedUrl.matches("(?i)https?://.+")) openOutside(Uri.parse(failedUrl)); });
        LinearLayout status = new LinearLayout(this);
        status.setOrientation(LinearLayout.HORIZONTAL);
        status.setGravity(Gravity.CENTER);
        errorSpinner = new ProgressBar(this, null, android.R.attr.progressBarStyleSmall);
        errorSpinner.setIndeterminateTintList(android.content.res.ColorStateList.valueOf(fg));
        errorStatus = new TextView(this);
        errorStatus.setTextColor(fg);
        errorStatus.setAlpha(0.8f);
        errorStatus.setTextSize(TypedValue.COMPLEX_UNIT_SP, 13.5f);
        errorStatus.setPadding(dp(8), 0, 0, 0);
        status.addView(errorSpinner, new LinearLayout.LayoutParams(dp(18), dp(18)));
        status.addView(errorStatus);
        errorDetail = new TextView(this);
        errorDetail.setTextColor(fg);
        errorDetail.setAlpha(0.55f);
        errorDetail.setTextSize(TypedValue.COMPLEX_UNIT_SP, 12);
        errorDetail.setGravity(Gravity.CENTER);
        errorDetail.setPadding(0, dp(14), 0, 0);
        LinearLayout.LayoutParams wrap = new LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        LinearLayout.LayoutParams full = new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        full.topMargin = dp(10);
        LinearLayout.LayoutParams stepsLp = new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        stepsLp.bottomMargin = dp(10);
        LinearLayout.LayoutParams statusLp = new LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        statusLp.topMargin = dp(14);
        box.addView(errorTitle, wrap);
        box.addView(errorBody, wrap);
        box.addView(errorSteps, stepsLp);
        box.addView(errorRetry, full);
        box.addView(errorSettings, new LinearLayout.LayoutParams(full));
        box.addView(errorBrowser, new LinearLayout.LayoutParams(full));
        box.addView(status, statusLp);
        box.addView(errorDetail, wrap);
        LinearLayout column = new LinearLayout(this);
        column.setGravity(Gravity.CENTER);
        column.addView(box, new LinearLayout.LayoutParams(Math.min(dp(420), getResources().getDisplayMetrics().widthPixels), ViewGroup.LayoutParams.WRAP_CONTENT));
        scroll.addView(column, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        return scroll;
    }

    private Button errorButton(String label, int fg, boolean primary) {
        Button b = new Button(this);
        b.setText(label);
        b.setAllCaps(false);
        b.setTextSize(TypedValue.COMPLEX_UNIT_SP, 15.5f);
        b.setTypeface(android.graphics.Typeface.DEFAULT_BOLD);
        b.setMinHeight(dp(52));
        b.setStateListAnimator(null);
        GradientDrawable bg = new GradientDrawable();
        bg.setCornerRadius(dp(14));
        if (primary) {
            bg.setColor(fg);
            b.setTextColor(THEME_COLOR | 0xFF000000);
        } else {
            bg.setColor(Color.TRANSPARENT);
            bg.setStroke(dp(1), (fg & 0x00FFFFFF) | 0x66000000);
            b.setTextColor(fg);
        }
        b.setBackground(bg);
        return b;
    }

    /** Small line icon: Wi-Fi with a slash when offline, otherwise an exclamation mark. */
    static final class ErrorIcon extends View {
        private final Paint paint = new Paint(Paint.ANTI_ALIAS_FLAG);
        private boolean offline = true;
        ErrorIcon(Context c, int color) {
            super(c);
            paint.setColor(color);
            paint.setStyle(Paint.Style.STROKE);
            paint.setStrokeCap(Paint.Cap.ROUND);
        }
        void setOffline(boolean value) { offline = value; invalidate(); }
        @Override protected void onDraw(Canvas canvas) {
            float w = getWidth(), h = getHeight(), s = Math.min(w, h);
            paint.setStrokeWidth(s * 0.07f);
            paint.setAlpha(255);
            if (offline) {
                float cx = w / 2f, cy = h * 0.74f;
                for (int i = 1; i <= 3; i++) {
                    float r = s * 0.15f * i;
                    canvas.drawArc(new RectF(cx - r, cy - r, cx + r, cy + r), 225, 90, false, paint);
                }
                paint.setStyle(Paint.Style.FILL);
                canvas.drawCircle(cx, cy, s * 0.05f, paint);
                paint.setStyle(Paint.Style.STROKE);
                canvas.drawLine(w * 0.2f, h * 0.18f, w * 0.8f, h * 0.86f, paint);
            } else {
                float r = s * 0.42f;
                canvas.drawCircle(w / 2f, h / 2f, r, paint);
                canvas.drawLine(w / 2f, h / 2f - r * 0.5f, w / 2f, h / 2f + r * 0.12f, paint);
                paint.setStyle(Paint.Style.FILL);
                canvas.drawCircle(w / 2f, h / 2f + r * 0.45f, s * 0.045f, paint);
                paint.setStyle(Paint.Style.STROKE);
            }
        }
    }

    private void showError(String url) {
        failedUrl = url;
        errorShowing = true;
        retrying = false;
        boolean online = isOnline();
        String d = failedDescription == null ? "" : failedDescription.toUpperCase(Locale.ROOT);
        int c = failedCode;
        String title, body, steps;
        boolean showSettings = true;
        if (!online) {
            title = "You're offline";
            body = "This app needs the internet to load this page.";
            steps = "\u2022  Turn on Wi-Fi or mobile data\n\u2022  Turn off airplane mode\n\u2022  The app reloads by itself when you're back online";
        } else if (c == WebViewClient.ERROR_HOST_LOOKUP || d.contains("NAME_NOT_RESOLVED") || d.contains("INTERNET_DISCONNECTED")) {
            title = "Can't reach the server";
            body = "The address couldn't be found. Your connection may be weak, or the site may be down for a moment.";
            steps = "\u2022  Check that your Wi-Fi or data is working\n\u2022  Try again in a minute\n\u2022  If other apps work, the site may be down. Try later";
        } else if (c == WebViewClient.ERROR_FAILED_SSL_HANDSHAKE || d.contains("SSL") || d.contains("CERT")) {
            title = "Secure connection failed";
            body = "The page couldn't be loaded safely.";
            steps = "\u2022  Make sure your phone's date and time are set automatically\n\u2022  On public Wi-Fi, open the browser and sign in to the network first\n\u2022  Try again on mobile data";
        } else if (c == WebViewClient.ERROR_TIMEOUT || c == WebViewClient.ERROR_CONNECT || c == WebViewClient.ERROR_IO
                || d.contains("ABORTED") || d.contains("RESET") || d.contains("CLOSED") || d.contains("TIMED_OUT") || d.contains("NETWORK_CHANGED") || d.contains("REFUSED")) {
            title = "The connection dropped";
            body = "The connection was interrupted before the page finished loading.";
            steps = "\u2022  Move to a spot with a stronger signal\n\u2022  Switch between Wi-Fi and mobile data\n\u2022  Tap Try again";
        } else if (c == WebViewClient.ERROR_FILE_NOT_FOUND || c == WebViewClient.ERROR_BAD_URL || c == WebViewClient.ERROR_UNSUPPORTED_SCHEME) {
            title = "Page not found";
            body = "This page doesn't exist or can't be opened in the app.";
            steps = "\u2022  Tap Try again\n\u2022  Go back and open it from the menu\n\u2022  If it keeps happening, contact the app's developer";
            showSettings = false;
        } else if (c == WebViewClient.ERROR_TOO_MANY_REQUESTS) {
            title = "Too many requests";
            body = "The site is busy right now.";
            steps = "\u2022  Wait a minute, then tap Try again";
            showSettings = false;
        } else {
            title = "This page couldn't load";
            body = "Something went wrong while loading.";
            steps = "\u2022  Check your connection\n\u2022  Tap Try again\n\u2022  If it keeps happening, open it in the browser";
        }
        errorIcon.setOffline(!online || showSettings);
        errorTitle.setText(title);
        errorBody.setText(body);
        errorSteps.setText(steps);
        errorSettings.setVisibility(showSettings ? View.VISIBLE : View.GONE);
        errorBrowser.setVisibility(online && url != null && url.matches("(?i)https?://.+") ? View.VISIBLE : View.GONE);
        errorRetry.setEnabled(true);
        errorRetry.setAlpha(1f);
        errorSpinner.setVisibility(View.GONE);
        errorStatus.setText(online ? "" : "Waiting for a connection\u2026");
        errorStatus.setVisibility(online ? View.GONE : View.VISIBLE);
        String detail = failedDescription == null || failedDescription.isEmpty() ? (c != 0 ? "Error code " + c : "") : failedDescription.replace("net::", "");
        errorDetail.setText(detail.isEmpty() ? "" : "Details: " + detail);
        errorView.setVisibility(View.VISIBLE);
        if (swipe != null) swipe.setRefreshing(false);
        forceHideSplash();
    }

    private void hideError() {
        errorShowing = false;
        retrying = false;
        errorView.setVisibility(View.GONE);
    }

    private void retry() {
        if (webView == null) return;
        String target = failedUrl;
        if (!errorShowing) { webView.reload(); return; }
        // Keep the error screen up while trying; it goes away once the page loads.
        retrying = true;
        errorRetry.setEnabled(false);
        errorRetry.setAlpha(0.6f);
        errorSpinner.setVisibility(View.VISIBLE);
        errorStatus.setText("Trying again\u2026");
        errorStatus.setVisibility(View.VISIBLE);
        applyCacheMode();
        loadFailed = false;
        if (target != null && !target.isEmpty()) webView.loadUrl(target); else webView.reload();
        root.postDelayed(() -> {
            if (errorShowing && retrying) {
                retrying = false;
                errorRetry.setEnabled(true);
                errorRetry.setAlpha(1f);
                errorSpinner.setVisibility(View.GONE);
                errorStatus.setText("Still trying. Check your connection, then tap Try again.");
            }
        }, 20000);
    }

    private void openConnectionSettings() {
        Intent panel = Build.VERSION.SDK_INT >= 29 ? new Intent(Settings.Panel.ACTION_INTERNET_CONNECTIVITY) : new Intent(Settings.ACTION_WIRELESS_SETTINGS);
        try {
            startActivity(panel);
        } catch (Exception e) {
            try { startActivity(new Intent(Settings.ACTION_SETTINGS)); } catch (Exception ignored) { }
        }
    }

    // ------------------------------------------------------- contact button

    private View buildContactButton() {
        String type = CONTACT_TYPE;
        int color = type.equals("whatsapp") ? 0xFF1FA855 : type.equals("messenger") ? 0xFF0A7CFF : (THEME_COLOR | 0xFF000000);
        int text = isLightColor(color) ? Color.rgb(16, 26, 46) : Color.WHITE;
        String label = !CONTACT_LABEL.isEmpty() ? CONTACT_LABEL
                : type.equals("whatsapp") ? "WhatsApp us" : type.equals("call") ? "Call us" : type.equals("messenger") ? "Message us" : "Email us";
        TextView b = new TextView(this);
        b.setText(label);
        b.setTextColor(text);
        b.setTextSize(TypedValue.COMPLEX_UNIT_SP, 15);
        b.setTypeface(android.graphics.Typeface.DEFAULT_BOLD);
        b.setGravity(Gravity.CENTER);
        b.setPadding(dp(20), 0, dp(20), 0);
        GradientDrawable bg = new GradientDrawable();
        bg.setCornerRadius(dp(24));
        bg.setColor(color);
        if (isLightColor(color)) bg.setStroke(dp(1), 0x33101A2E);
        b.setBackground(bg);
        b.setElevation(dp(6));
        b.setContentDescription(label);
        b.setOnClickListener(v -> {
            String value = CONTACT_VALUE.trim();
            Uri target;
            if (type.equals("whatsapp")) target = Uri.parse("https://wa.me/" + value.replaceAll("[^0-9]", ""));
            else if (type.equals("call")) target = Uri.parse("tel:" + value.replaceAll("[^0-9+]", ""));
            else if (type.equals("messenger")) target = Uri.parse("https://m.me/" + Uri.encode(value));
            else target = Uri.parse("mailto:" + value);
            openOutside(target);
        });
        return b;
    }

    // ------------------------------------------------------- rating prompt

    private void countLaunch() {
        android.content.SharedPreferences prefs = getSharedPreferences("instapped.rate", MODE_PRIVATE);
        android.content.SharedPreferences.Editor e = prefs.edit();
        if (prefs.getLong("first", 0) == 0) e.putLong("first", System.currentTimeMillis());
        e.putInt("launches", prefs.getInt("launches", 0) + 1).apply();
    }

    /** After a few days and launches, asks once (politely) for a Google Play rating. */
    private void maybeAskForRating() {
        if (!RATE_PROMPT || isFinishing() || isDestroyed() || errorShowing || updatePromptShown) return;
        android.content.SharedPreferences prefs = getSharedPreferences("instapped.rate", MODE_PRIVATE);
        if (prefs.getBoolean("never", false)) return;
        int launches = prefs.getInt("launches", 0);
        long first = prefs.getLong("first", System.currentTimeMillis());
        if (launches < prefs.getInt("nextAt", 5) || System.currentTimeMillis() - first < 3L * 24 * 3600 * 1000) return;
        if (!installedFromPlay()) return;
        String name = String.valueOf(getApplicationInfo().loadLabel(getPackageManager()));
        new AlertDialog.Builder(this)
                .setTitle("Enjoying " + name + "?")
                .setMessage("A quick rating on Google Play helps other people find it.")
                .setPositiveButton("Rate now", (d, w) -> {
                    prefs.edit().putBoolean("never", true).apply();
                    try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse("market://details?id=" + getPackageName()))); }
                    catch (Exception ex) { openOutside(Uri.parse("https://play.google.com/store/apps/details?id=" + getPackageName())); }
                })
                .setNeutralButton("Later", (d, w) -> prefs.edit().putInt("nextAt", launches + 5).apply())
                .setNegativeButton("No thanks", (d, w) -> prefs.edit().putBoolean("never", true).apply())
                .show();
    }

    private boolean isOnline() {
        try {
            if (connectivity == null) return true;
            Network network = connectivity.getActiveNetwork();
            if (network == null) return false;
            NetworkCapabilities caps = connectivity.getNetworkCapabilities(network);
            return caps != null && caps.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET);
        } catch (Exception e) {
            return true;
        }
    }

    private void applyCacheMode() {
        if (webView == null) return;
        int mode = CACHE_MODE;
        // Standard caching follows the site's headers online, and falls back to
        // anything already cached while offline instead of showing an error.
        if (mode == WebSettings.LOAD_DEFAULT && !isOnline()) mode = WebSettings.LOAD_CACHE_ELSE_NETWORK;
        webView.getSettings().setCacheMode(mode);
    }

    private void registerNetworkCallback() {
        if (connectivity == null) return;
        networkCallback = new ConnectivityManager.NetworkCallback() {
            @Override
            public void onAvailable(@NonNull Network network) {
                runOnUiThread(() -> {
                    applyCacheMode();
                    if (errorShowing) retry();
                    else if (AUTO_UPDATE && loadedWhileOffline && webView != null) {
                        loadedWhileOffline = false;
                        webView.reload();
                    }
                });
            }
            @Override
            public void onLost(@NonNull Network network) {
                runOnUiThread(MainActivity.this::applyCacheMode);
            }
        };
        try {
            connectivity.registerDefaultNetworkCallback(networkCallback);
        } catch (Exception e) {
            Log.w(TAG, "NETWORK_CALLBACK_UNAVAILABLE", e);
            networkCallback = null;
        }
    }

    // ------------------------------------------------------------- permissions

    void requestAndroidPermissions(String[] permissions, Consumer<List<String>> onResult) {
        List<String> granted = new ArrayList<>();
        List<String> missing = new ArrayList<>();
        for (String p : permissions) {
            if (ContextCompat.checkSelfPermission(this, p) == PackageManager.PERMISSION_GRANTED) granted.add(p);
            else missing.add(p);
        }
        if (missing.isEmpty()) { onResult.accept(granted); return; }
        if (pendingPermissionResult != null) { onResult.accept(granted); return; }
        pendingPermissionResult = result -> {
            for (Map.Entry<String, Boolean> e : result.entrySet()) if (Boolean.TRUE.equals(e.getValue())) granted.add(e.getKey());
            onResult.accept(granted);
        };
        try {
            permissionLauncher.launch(missing.toArray(new String[0]));
        } catch (Exception e) {
            pendingPermissionResult = null;
            onResult.accept(granted);
        }
    }

    private void handleWebPermission(PermissionRequest request) {
        List<String> resources = new ArrayList<>();
        List<String> needed = new ArrayList<>();
        for (String r : request.getResources()) {
            if (PermissionRequest.RESOURCE_VIDEO_CAPTURE.equals(r) && ALLOW_CAMERA) { resources.add(r); needed.add(Manifest.permission.CAMERA); }
            else if (PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(r) && ALLOW_MICROPHONE) { resources.add(r); needed.add(Manifest.permission.RECORD_AUDIO); }
        }
        if (resources.isEmpty()) { request.deny(); return; }
        requestAndroidPermissions(needed.toArray(new String[0]), granted -> {
            List<String> allow = new ArrayList<>();
            for (int i = 0; i < resources.size(); i++) if (granted.contains(needed.get(i))) allow.add(resources.get(i));
            if (allow.isEmpty()) request.deny(); else request.grant(allow.toArray(new String[0]));
        });
    }

    // ------------------------------------------------------------- lifecycle

    private void exitCustomView() {
        if (customView == null) return;
        videoContainer.removeView(customView);
        videoContainer.setVisibility(View.GONE);
        customView = null;
        if (customViewCallback != null) customViewCallback.onCustomViewHidden();
        customViewCallback = null;
        applyFullscreen();
    }

    @Override
    protected void onSaveInstanceState(@NonNull Bundle outState) {
        super.onSaveInstanceState(outState);
        if (webView != null) webView.saveState(outState);
    }

    @Override
    protected void onPause() {
        super.onPause();
        activityResumed = false;
        // A playing music app keeps its page running in the background (MediaPlaybackService
        // holds the foreground notification); everything else pauses as before.
        if (webView != null && !(mediaHooks != null && mediaHooks.keepRunning())) webView.onPause();
        CookieManager.getInstance().flush();
    }

    @Override
    protected void onResume() {
        super.onResume();
        activityResumed = true;
        if (webView != null) webView.onResume();
        if (UPDATE_ALERTS && PLAY_UPDATES) resumePlayUpdate();
    }

    private class OfflineStorageBridge {
        @JavascriptInterface public boolean enabled() { return OFFLINE_STORAGE; }
        @JavascriptInterface public boolean hasData(String key) { return OFFLINE_STORAGE && fileForKey(key).isFile(); }
        @JavascriptInterface public String dataUrl(String key) {
            return hasData(key) ? "https://" + LOCAL_HOST + "/data/" + safeKey(key) : "";
        }
        @JavascriptInterface public String metadata(String key) {
            File f = fileForKey(key);
            return f.isFile() ? Long.toString(f.lastModified()) + ":" + Long.toString(f.length()) : "";
        }
        @JavascriptInterface public boolean autoUpdateEnabled() { return AUTO_UPDATE; }
        @JavascriptInterface public boolean isOnline() { return MainActivity.this.isOnline(); }
        @JavascriptInterface public String appInfo() {
            try {
                PackageInfo info = getPackageManager().getPackageInfo(getPackageName(), 0);
                long code = Build.VERSION.SDK_INT >= 28 ? info.getLongVersionCode() : legacyVersionCode(info);
                return "{\"packageName\":\"" + getPackageName() + "\",\"versionName\":\"" + String.valueOf(info.versionName).replace("\"", "") + "\",\"versionCode\":" + code + ",\"android\":" + Build.VERSION.SDK_INT + "}";
            } catch (Exception e) { return "{}"; }
        }
        @JavascriptInterface public void share(String title, String text, String url) {
            runOnUiThread(() -> {
                try {
                    StringBuilder body = new StringBuilder();
                    if (text != null && !text.isEmpty()) body.append(text);
                    if (url != null && !url.isEmpty()) { if (body.length() > 0) body.append("\n"); body.append(url); }
                    Intent send = new Intent(Intent.ACTION_SEND);
                    send.setType("text/plain");
                    send.putExtra(Intent.EXTRA_TEXT, body.toString());
                    if (title != null && !title.isEmpty()) send.putExtra(Intent.EXTRA_SUBJECT, title);
                    startActivity(Intent.createChooser(send, title == null || title.isEmpty() ? null : title));
                } catch (Exception e) {
                    Toast.makeText(MainActivity.this, "Sharing isn't available on this device.", Toast.LENGTH_SHORT).show();
                }
            });
        }
        /** Shares a picture, video or other file (a base64 data: URL) to another app through the system share sheet. */
        @JavascriptInterface public void shareBase64File(String dataUrl, String fileName, String text) {
            try {
                if (dataUrl == null || !dataUrl.startsWith("data:") || !dataUrl.contains(",")) throw new IllegalArgumentException("Invalid data URL");
                String meta = dataUrl.substring(0, dataUrl.indexOf(','));
                if (!meta.toLowerCase(Locale.ROOT).contains(";base64")) throw new IllegalArgumentException("Expected base64 data");
                String mime = meta.substring(5).split(";")[0];
                if (mime.isEmpty()) mime = "application/octet-stream";
                String payload = dataUrl.substring(dataUrl.indexOf(',') + 1);
                if (payload.length() > 80000000) throw new IllegalArgumentException("File is too large");
                byte[] bytes = Base64.decode(payload, Base64.DEFAULT);
                String safeName = fileName == null ? "share" : fileName.replaceAll("[\\\\/:*?\\\"<>|]", "_");
                if (safeName.trim().isEmpty()) safeName = "share";
                File dir = new File(getCacheDir(), "shares");
                if (!dir.isDirectory() && !dir.mkdirs()) throw new IllegalStateException("No room to share");
                File[] old = dir.listFiles();
                if (old != null) for (File f : old) if (System.currentTimeMillis() - f.lastModified() > 3600000L) f.delete();
                File out = new File(dir, safeName);
                try (FileOutputStream stream = new FileOutputStream(out)) { stream.write(bytes); stream.flush(); }
                Uri uri = FileProvider.getUriForFile(MainActivity.this, getPackageName() + ".instapped.files", out);
                final String type = mime;
                runOnUiThread(() -> {
                    try {
                        Intent send = new Intent(Intent.ACTION_SEND);
                        send.setType(type);
                        send.putExtra(Intent.EXTRA_STREAM, uri);
                        if (text != null && !text.isEmpty()) send.putExtra(Intent.EXTRA_TEXT, text);
                        send.setClipData(android.content.ClipData.newRawUri("", uri));
                        send.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                        startActivity(Intent.createChooser(send, null));
                    } catch (Exception e) {
                        Toast.makeText(MainActivity.this, "Sharing isn't available on this device.", Toast.LENGTH_SHORT).show();
                    }
                });
            } catch (Exception e) {
                Log.e("CastelAppFactory", "SHARE_FILE_FAILED", e);
                runOnUiThread(() -> Toast.makeText(MainActivity.this, "Could not share that file.", Toast.LENGTH_LONG).show());
            }
        }
        @JavascriptInterface public void notify(String title, String body, String tag) {
            if (!PAGE_NOTIFICATIONS) return;
            int id = 2000 + Math.abs((tag == null || tag.isEmpty() ? String.valueOf(System.currentTimeMillis()) : tag).hashCode() % 5000);
            UpdateFeed.post(MainActivity.this, UpdateFeed.CHANNEL_MESSAGES, "Messages", id,
                    title == null || title.isEmpty() ? UpdateFeed.appName(MainActivity.this) : title, body == null ? "" : body, "");
        }
        @JavascriptInterface public String notificationPermission() {
            if (!PAGE_NOTIFICATIONS) return "denied";
            return notificationsAllowed() ? "granted" : "default";
        }
        @JavascriptInterface public void requestNotificationPermission() {
            runOnUiThread(() -> requestNotificationPermissionThen(granted -> {
                if (webView != null) webView.evaluateJavascript("window.__castelNotifyResolve&&window.__castelNotifyResolve('" + (granted ? "granted" : "denied") + "')", null);
            }));
        }
        @JavascriptInterface public void checkForUpdate() {
            runOnUiThread(() -> { updatePromptShown = false; startUpdateChecks(); });
        }
        @JavascriptInterface public void print(String jobName) {
            runOnUiThread(() -> printPage(jobName));
        }
        @JavascriptInterface public void openExternal(String url) {
            runOnUiThread(() -> { if (url != null && url.matches("(?i)https?://.+")) openOutside(Uri.parse(url)); });
        }
        @JavascriptInterface public void saveBase64File(String dataUrl, String fileName) {
            try {
                if (dataUrl == null || !dataUrl.startsWith("data:") || !dataUrl.contains(",")) {
                    throw new IllegalArgumentException("Invalid data URL");
                }
                String meta = dataUrl.substring(0, dataUrl.indexOf(','));
                if (!meta.toLowerCase(Locale.ROOT).contains(";base64")) throw new IllegalArgumentException("Expected base64 data");
                String mime = meta.substring(5).split(";")[0];
                if (mime.isEmpty()) mime = "application/octet-stream";
                String payload = dataUrl.substring(dataUrl.indexOf(',') + 1);
                if (payload.length() > 40000000) throw new IllegalArgumentException("File is too large");
                byte[] bytes = Base64.decode(payload, Base64.DEFAULT);
                String safeName = fileName == null ? "download.png" : fileName.replaceAll("[\\\\/:*?\\\"<>|]", "_");
                if (safeName.trim().isEmpty()) safeName = "download.png";
                if (Build.VERSION.SDK_INT >= 29) {
                    // Android 10+ shared storage: write through MediaStore, no permission needed.
                    ContentValues values = new ContentValues();
                    values.put(MediaStore.MediaColumns.DISPLAY_NAME, safeName);
                    values.put(MediaStore.MediaColumns.MIME_TYPE, mime);
                    values.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS);
                    Uri item = getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values);
                    if (item == null) throw new IllegalStateException("Downloads folder unavailable");
                    try (OutputStream stream = getContentResolver().openOutputStream(item)) {
                        if (stream == null) throw new IllegalStateException("Could not open Downloads");
                        stream.write(bytes);
                        stream.flush();
                    }
                } else {
                    if (ContextCompat.checkSelfPermission(MainActivity.this, Manifest.permission.WRITE_EXTERNAL_STORAGE) != PackageManager.PERMISSION_GRANTED) {
                        runOnUiThread(() -> requestAndroidPermissions(new String[]{Manifest.permission.WRITE_EXTERNAL_STORAGE}, granted ->
                                Toast.makeText(MainActivity.this, granted.isEmpty() ? "Allow storage access to save files." : "Storage allowed. Tap save again.", Toast.LENGTH_LONG).show()));
                        return;
                    }
                    File downloads = Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS);
                    if (!downloads.exists() && !downloads.mkdirs()) throw new IllegalStateException("Downloads folder unavailable");
                    File output = new File(downloads, safeName);
                    try (FileOutputStream stream = new FileOutputStream(output)) { stream.write(bytes); stream.flush(); }
                }
                runOnUiThread(() -> Toast.makeText(MainActivity.this, "Saved to Downloads.", Toast.LENGTH_LONG).show());
            } catch (Exception e) {
                Log.e("CastelAppFactory", "BLOB_DOWNLOAD_FAILED", e);
                runOnUiThread(() -> Toast.makeText(MainActivity.this, "Could not save file. Please try again.", Toast.LENGTH_LONG).show());
            }
        }
        @JavascriptInterface public void downloadArtifact(String url, String fileName) {
            try {
                requireHttpUrl(url);
                Uri uri = Uri.parse(url);
                String safeName = fileName == null ? "download" : fileName.replaceAll("[\\\\/:*?\\\"<>|]", "_");
                if (safeName.trim().isEmpty()) safeName = "download";
                DownloadManager.Request request = new DownloadManager.Request(uri);
                request.setTitle(safeName);
                request.setDescription("Downloading " + safeName);
                request.setMimeType(safeName.toLowerCase(Locale.ROOT).endsWith(".apk") ? "application/vnd.android.package-archive" : "application/octet-stream");
                request.setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED);
                request.setAllowedOverMetered(true);
                request.setAllowedOverRoaming(true);
                request.setDestinationInExternalPublicDir(Environment.DIRECTORY_DOWNLOADS, safeName);
                DownloadManager manager = (DownloadManager) getSystemService(Context.DOWNLOAD_SERVICE);
                if (manager == null) throw new IllegalStateException("Android download service is unavailable");
                manager.enqueue(request);
                runOnUiThread(() -> Toast.makeText(MainActivity.this, "Download started. Check notifications or Downloads.", Toast.LENGTH_LONG).show());
            } catch (Exception e) {
                Log.e("CastelAppFactory", "ARTIFACT_DOWNLOAD_FAILED", e);
                runOnUiThread(() -> Toast.makeText(MainActivity.this, "Could not start download. Please try again.", Toast.LENGTH_LONG).show());
            }
        }
        @JavascriptInterface public void deleteData(String key) { if (OFFLINE_STORAGE) deleteRecursively(fileForKey(key)); }
        @JavascriptInterface public void downloadData(String url, String key, String callback) {
            if (!OFFLINE_STORAGE) { callJs(callback, false, "Offline storage is disabled"); return; }
            dataExecutor.execute(() -> {
                try {
                    requireHttpUrl(url);
                    File target = fileForKey(key);
                    File temp = new File(offlineDataDir, "." + safeKey(key) + ".download");
                    downloadTo(url, temp);
                    replaceFileAtomically(temp, target);
                    callJs(callback, true, "");
                } catch (Exception e) { callJs(callback, false, e.getMessage() == null ? "Download failed" : e.getMessage()); }
            });
        }
        @JavascriptInterface public void downloadBundle(String url, String key, String sha256, String callback) {
            if (!OFFLINE_STORAGE) { callJs(callback, false, "Offline storage is disabled"); return; }
            dataExecutor.execute(() -> {
                try {
                    requireHttpUrl(url);
                    String safe = safeKey(key);
                    File bundleRoot = fileForKey(safe);
                    File zipTemp = new File(offlineDataDir, "." + safe + ".bundle.zip.download");
                    File staging = new File(offlineDataDir, "." + safe + ".bundle.staging");
                    deleteRecursively(staging);
                    downloadTo(url, zipTemp);
                    if (sha256 != null && !sha256.trim().isEmpty() && !sha256.matches("(?i)[0-9a-f]{64}")) throw new IllegalArgumentException("SHA-256 must be 64 hexadecimal characters");
                    if (sha256 != null && !sha256.trim().isEmpty() && !sha256.equalsIgnoreCase(sha256(zipTemp))) throw new IllegalStateException("Bundle integrity check failed");
                    extractBundle(zipTemp, staging);
                    File marker = new File(staging, ".castel-bundle");
                    try (FileOutputStream out = new FileOutputStream(marker)) { out.write(("updated=" + System.currentTimeMillis()).getBytes("UTF-8")); }
                    replaceDirectoryAtomically(staging, bundleRoot);
                    zipTemp.delete();
                    callJs(callback, true, "");
                } catch (Exception e) { callJs(callback, false, e.getMessage() == null ? "Bundle download failed" : e.getMessage()); }
            });
        }
        @JavascriptInterface public String bundleUrl(String key, String relativePath) {
            if (!OFFLINE_STORAGE) return "";
            String safe = safeKey(key);
            String path = relativePath == null ? "" : relativePath.replace("\\", "/");
            if (path.isEmpty() || path.startsWith("/") || path.contains("..")) return "";
            File f = new File(new File(offlineDataDir, safe), path);
            return f.isFile() ? "https://" + LOCAL_HOST + "/data/" + safe + "/" + path : "";
        }
    }

    @SuppressWarnings("deprecation")
    private static long legacyVersionCode(PackageInfo info) { return info.versionCode; }

    private String mimeType(String path) {
        String p = path.toLowerCase(Locale.ROOT);
        if (p.endsWith(".html") || p.endsWith(".htm")) return "text/html";
        if (p.endsWith(".css")) return "text/css";
        if (p.endsWith(".js") || p.endsWith(".mjs") || p.endsWith(".cjs")) return "text/javascript";
        if (p.endsWith(".json") || p.endsWith(".map")) return "application/json";
        if (p.endsWith(".webmanifest")) return "application/manifest+json";
        if (p.endsWith(".wasm")) return "application/wasm";
        if (p.endsWith(".xml")) return "application/xml";
        if (p.endsWith(".txt") || p.endsWith(".md")) return "text/plain";
        if (p.endsWith(".csv")) return "text/csv";
        if (p.endsWith(".ico")) return "image/x-icon";
        if (p.endsWith(".avif")) return "image/avif";
        if (p.endsWith(".bmp")) return "image/bmp";
        if (p.endsWith(".woff2")) return "font/woff2";
        if (p.endsWith(".woff")) return "font/woff";
        if (p.endsWith(".ttf")) return "font/ttf";
        if (p.endsWith(".otf")) return "font/otf";
        if (p.endsWith(".mp3")) return "audio/mpeg";
        if (p.endsWith(".m4a")) return "audio/mp4";
        if (p.endsWith(".ogg") || p.endsWith(".oga")) return "audio/ogg";
        if (p.endsWith(".wav")) return "audio/wav";
        if (p.endsWith(".mp4") || p.endsWith(".m4v")) return "video/mp4";
        if (p.endsWith(".webm")) return "video/webm";
        if (p.endsWith(".pdf")) return "application/pdf";
        if (p.endsWith(".png")) return "image/png";
        if (p.endsWith(".jpg") || p.endsWith(".jpeg")) return "image/jpeg";
        if (p.endsWith(".webp")) return "image/webp";
        if (p.endsWith(".gif")) return "image/gif";
        if (p.endsWith(".svg")) return "image/svg+xml";
        return "application/octet-stream";
    }

    private String charsetFor(String path) {
        String p = path.toLowerCase(Locale.ROOT);
        if (p.endsWith(".html") || p.endsWith(".htm") || p.endsWith(".css") || p.endsWith(".js") ||
            p.endsWith(".mjs") || p.endsWith(".cjs") || p.endsWith(".map") || p.endsWith(".webmanifest") || p.endsWith(".xml") || p.endsWith(".md") ||
            p.endsWith(".json") || p.endsWith(".txt") || p.endsWith(".csv") || p.endsWith(".svg")) return "UTF-8";
        return null;
    }

    private File fileForKey(String key) { return new File(offlineDataDir, safeKey(key)); }

    private void requireHttpUrl(String url) {
        if (url == null || !url.matches("https?://.+")) throw new IllegalArgumentException("Only HTTP/HTTPS downloads are supported");
    }

    private void downloadTo(String url, File target) throws Exception {
        File parent = target.getParentFile();
        if (parent != null) parent.mkdirs();
        HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
        c.setConnectTimeout(20000); c.setReadTimeout(60000); c.setInstanceFollowRedirects(true);
        try {
            int code = c.getResponseCode();
            if (code < 200 || code >= 300) throw new IllegalStateException("HTTP " + code);
            try (InputStream in = c.getInputStream(); FileOutputStream out = new FileOutputStream(target)) {
                byte[] buf = new byte[16384]; int n;
                while ((n = in.read(buf)) != -1) out.write(buf, 0, n);
                out.getFD().sync();
            }
        } finally { c.disconnect(); }
    }

    private String sha256(File file) throws Exception {
        MessageDigest digest = MessageDigest.getInstance("SHA-256");
        try (InputStream in = new FileInputStream(file)) {
            byte[] buf = new byte[16384]; int n;
            while ((n = in.read(buf)) != -1) digest.update(buf, 0, n);
        }
        StringBuilder out = new StringBuilder();
        for (byte b : digest.digest()) out.append(String.format("%02x", b & 0xff));
        return out.toString();
    }

    private void extractBundle(File zipFile, File staging) throws Exception {
        if (!staging.mkdirs() && !staging.isDirectory()) throw new IllegalStateException("Could not create bundle staging directory");
        long total = 0; byte[] buf = new byte[16384];
        try (ZipInputStream zin = new ZipInputStream(new BufferedInputStream(new FileInputStream(zipFile)))) {
            ZipEntry entry;
            while ((entry = zin.getNextEntry()) != null) {
                String name = entry.getName().replace("\\", "/");
                if (name.isEmpty() || name.startsWith("/") || name.contains("..") || name.indexOf(0) >= 0) throw new IllegalArgumentException("Unsafe bundle entry");
                if (entry.isDirectory()) { new File(staging, name).mkdirs(); continue; }
                File out = new File(staging, name);
                File parent = out.getParentFile(); if (parent != null) parent.mkdirs();
                try (BufferedOutputStream stream = new BufferedOutputStream(new FileOutputStream(out))) {
                    int n; while ((n = zin.read(buf)) != -1) {
                        total += n;
                        if (total > 250L * 1024L * 1024L) throw new IllegalStateException("Bundle exceeds 250 MB");
                        stream.write(buf, 0, n);
                    }
                }
                zin.closeEntry();
            }
        }
    }

    private void replaceFileAtomically(File temp, File target) throws Exception {
        if (!temp.renameTo(target)) {
            if (!temp.isFile()) throw new IllegalStateException("Downloaded file is missing");
            File backup = new File(target.getParentFile(), "." + target.getName() + ".old");
            backup.delete();
            if (target.exists() && !target.renameTo(backup)) throw new IllegalStateException("Could not stage existing data");
            if (!temp.renameTo(target)) {
                if (backup.exists()) backup.renameTo(target);
                throw new IllegalStateException("Could not save downloaded data");
            }
            backup.delete();
        }
    }

    private void replaceDirectoryAtomically(File staging, File target) throws Exception {
        File backup = new File(target.getParentFile(), "." + target.getName() + ".old");
        deleteRecursively(backup);
        if (target.exists() && !target.renameTo(backup)) throw new IllegalStateException("Could not stage existing bundle");
        if (!staging.renameTo(target)) {
            if (backup.exists()) backup.renameTo(target);
            throw new IllegalStateException("Could not activate downloaded bundle");
        }
        deleteRecursively(backup);
    }

    private void deleteRecursively(File file) {
        if (file == null || !file.exists()) return;
        if (file.isDirectory()) {
            File[] children = file.listFiles();
            if (children != null) for (File child : children) deleteRecursively(child);
        }
        file.delete();
    }

    private String safeKey(String key) {
        String k = key == null ? "" : key.replaceAll("[^A-Za-z0-9._-]", "_");
        return k.isEmpty() ? "data" : k;
    }
    private void callJs(String callback, boolean ok, String error) {
        if (webView == null || callback == null || !callback.matches("[A-Za-z_$][A-Za-z0-9_$.]*")) return;
        String safe = error == null ? "" : error.replace("\\", "\\\\").replace("\"", "\\\"");
        String js = callback + "(" + ok + ",\"" + safe + "\")";
        runOnUiThread(() -> { if (webView != null) webView.evaluateJavascript(js, null); });
    }

    // ---- Music support (only compiled in when the page uses CastelMedia / mediaPlayer option) ----
    /** Implemented by the optional MediaBridge class. */
    interface MediaHooks {
        WebResourceResponse intercept(WebResourceRequest request);
        boolean keepRunning();
        void close();
    }
    private volatile MediaHooks mediaHooks;
    private boolean activityResumed;

    @android.annotation.SuppressLint("JavascriptInterface")
    private void attachMediaBridge() {
        try {
            Class<?> type = Class.forName(MainActivity.class.getPackage().getName() + ".MediaBridge");
            Object bridge = type.getConstructor(MainActivity.class).newInstance(this);
            mediaHooks = (MediaHooks) bridge;
            webView.addJavascriptInterface(bridge, "CastelMedia");
        } catch (Throwable t) {
            Log.w(TAG, "Music support isn't available in this build", t);
        }
    }

    /** True when the main WebView shows this app's own page (not a third-party site opened inside it). Main thread only. */
    boolean isOwnPage() {
        String url = webView == null ? null : webView.getUrl();
        return url != null && isInternalHost(Uri.parse(url).getHost());
    }

    boolean askedBefore(String permission) {
        return getSharedPreferences("instapped.media", MODE_PRIVATE).getBoolean("asked:" + permission, false);
    }

    void markAsked(String permission) {
        getSharedPreferences("instapped.media", MODE_PRIVATE).edit().putBoolean("asked:" + permission, true).apply();
    }

    void runMediaScript(String js) {
        if (webView != null) webView.evaluateJavascript(js, null);
    }

    /** Playback started or stopped while the app may be in the background. Main thread. */
    void onMediaPlayingChanged(boolean playing) {
        if (webView == null || activityResumed) return;
        if (playing || (mediaHooks != null && mediaHooks.keepRunning())) webView.onResume();
        else webView.onPause();
    }

    // ---- Library folders (only compiled in when the page uses CastelFiles / localFiles option) ----
    /** Implemented by the optional LocalFiles class. */
    interface FilesHooks {
        WebResourceResponse serve(String path);
        boolean onActivityResult(int requestCode, int resultCode, Intent data);
        void close();
    }
    private volatile FilesHooks filesHooks;

    @android.annotation.SuppressLint("JavascriptInterface")
    private void attachLocalFiles() {
        try {
            Class<?> type = Class.forName(MainActivity.class.getPackage().getName() + ".LocalFiles");
            Object bridge = type.getConstructor(MainActivity.class).newInstance(this);
            filesHooks = (FilesHooks) bridge;
            webView.addJavascriptInterface(bridge, "CastelFiles");
        } catch (Throwable t) {
            Log.w(TAG, "Library folders aren't available in this build", t);
        }
    }

    // DeviceTrust's methods carry @JavascriptInterface; lint can't see that through reflection.
    @android.annotation.SuppressLint("JavascriptInterface")
    private void attachDeviceTrust() {
        try {
            Class<?> type = Class.forName(MainActivity.class.getPackage().getName() + ".DeviceTrust");
            webView.addJavascriptInterface(type.getConstructor(MainActivity.class).newInstance(this), "CastelTrust");
        } catch (Throwable t) {
            Log.w(TAG, "Device trust isn't available in this build", t);
        }
    }

    /** Runs a script in the page from any thread. */
    void runPageScript(String js) {
        runOnUiThread(() -> { if (webView != null) webView.evaluateJavascript(js, null); });
    }

    // ---- Google Play Billing (only compiled in when the playBilling option is on) ----
    private Object playBilling;

    // PlayBilling's methods carry @JavascriptInterface; lint can't see that through reflection.
    @android.annotation.SuppressLint("JavascriptInterface")
    private void attachPlayBilling() {
        try {
            Class<?> type = Class.forName(MainActivity.class.getPackage().getName() + ".PlayBilling");
            playBilling = type.getConstructor(MainActivity.class).newInstance(this);
            webView.addJavascriptInterface(playBilling, "CastelBilling");
        } catch (Throwable t) {
            Log.w(TAG, "Play Billing isn't available in this build", t);
        }
    }

    /** Runs a billing request only for this app's own pages, never for third-party sites opened inside it. */
    void billingGuard(String callback, Runnable task) {
        runOnUiThread(() -> {
            String url = webView == null ? null : webView.getUrl();
            String host = url == null ? null : Uri.parse(url).getHost();
            if (!isInternalHost(host)) {
                billingReply(callback, "{\"error\":\"Purchases are only available on this app's own pages.\"}");
                return;
            }
            task.run();
        });
    }

    void billingReply(String callback, String json) {
        if (callback == null || !callback.matches("[A-Za-z_$][A-Za-z0-9_$]*")) return;
        String js = "window['" + callback + "']&&window['" + callback + "'](" + org.json.JSONObject.quote(json) + ")";
        runOnUiThread(() -> { if (webView != null) webView.evaluateJavascript(js, null); });
    }

    private void showLaunchError(Throwable error) {
        TextView message = new TextView(this);
        message.setTextColor(Color.WHITE);
        message.setTextSize(16);
        message.setBackgroundColor(Color.rgb(8, 11, 20));
        message.setPadding(40, 60, 40, 40);
        message.setText("The app could not start.\n\n" + error.getClass().getSimpleName() +
                (error.getMessage() == null ? "" : "\n" + error.getMessage()));
        setContentView(message);
    }

    // -------------------------------------------------------- renderer loss

    private int rendererRecoveries = 0;

    private void recoverFromRendererLoss(WebView dead) {
        if (dead == popupView) { closePopupWindow(); return; }
        if (dead != webView) return;
        String url = dead.getUrl();
        // Replace the dead WebView with a fresh one using the same setup.
        if (swipe != null) swipe.removeView(dead); else content.removeView(dead);
        dead.destroy();
        webView = null;
        if (++rendererRecoveries > 3) {
            showLaunchError(new IllegalStateException("The page keeps crashing. Close and reopen the app."));
            return;
        }
        if (connectivity != null && networkCallback != null) {
            try { connectivity.unregisterNetworkCallback(networkCallback); } catch (Exception ignored) { }
            networkCallback = null;
        }
        Bundle none = null;
        content.removeAllViews();
        root.removeAllViews();
        initializeWebView(getWindow(), none);
        if (url != null && !url.isEmpty() && !url.startsWith("about:")) {
            final String target = url;
            webView.post(() -> { if (webView != null) webView.loadUrl(target); });
        }
    }

    // ---------------------------------------------------------- update alerts

    /** Web Notification API backed by Android notifications (while the app is running). */
    // Locks the page's viewport at 1x (keeps its width) so Chromium can't zoom:
    // WebView's zoom settings alone still let it zoom into focused text fields
    // and honour pages that allow scaling. Pages without a viewport tag are left as they are.
    @SuppressWarnings("deprecation")
    private static float currentScale(WebView view) {
        try { return view.getScale(); } catch (Exception e) { return 0f; }
    }

    private static final String NO_ZOOM_SCRIPT = "(function(){if(window.__castelNoZoom)return;window.__castelNoZoom=1;"
        + "var R=/^\\s*(initial-scale|minimum-scale|maximum-scale|user-scalable)\\s*=/i;"
        + "function lock(c){var p=String(c||'').split(/[,;]/),o=[];for(var i=0;i<p.length;i++){var t=p[i].trim();if(t&&!R.test(t))o.push(t)}"
        + "o.push('initial-scale=1','minimum-scale=1','maximum-scale=1','user-scalable=no');return o.join(',')}"
        + "var busy=false;function fix(){if(busy)return;busy=true;try{var m=document.querySelectorAll('meta[name=viewport]');"
        + "for(var i=0;i<m.length;i++){var c=m[i].getAttribute('content')||'',w=lock(c);if(c!==w)m[i].setAttribute('content',w)}}catch(e){}busy=false}"
        + "fix();try{new MutationObserver(fix).observe(document,{childList:true,subtree:true,attributes:true,attributeFilter:['content']})}catch(e){}"
        + "document.addEventListener('DOMContentLoaded',fix)})()";
    private static final String NOTIFICATION_SHIM = "(function(){if(window.__castelNotify||!window.CastelApp)return;window.__castelNotify=1;"
            + "function N(t,o){o=o||{};this.title=String(t);this.body=String(o.body||'');window.CastelApp.notify(this.title,this.body,String(o.tag||''));}"
            + "N.prototype.close=function(){};N.prototype.addEventListener=function(){};"
            + "Object.defineProperty(N,'permission',{get:function(){return window.CastelApp.notificationPermission()}});"
            + "N.requestPermission=function(cb){return new Promise(function(res){window.__castelNotifyResolve=function(p){if(cb)cb(p);res(p)};window.CastelApp.requestNotificationPermission()})};"
            + "window.Notification=N})()";

    boolean notificationsAllowed() {
        if (Build.VERSION.SDK_INT >= 33 && ContextCompat.checkSelfPermission(this, "android.permission.POST_NOTIFICATIONS") != PackageManager.PERMISSION_GRANTED) return false;
        android.app.NotificationManager nm = (android.app.NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
        return nm == null || nm.areNotificationsEnabled();
    }

    void requestNotificationPermissionThen(Consumer<Boolean> done) {
        if (Build.VERSION.SDK_INT < 33) { done.accept(notificationsAllowed()); return; }
        requestAndroidPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"},
                granted -> done.accept(granted.contains("android.permission.POST_NOTIFICATIONS")));
    }

    private void startUpdateChecks() {
        if (!UPDATE_ALERTS || isFinishing()) return;
        // Ask once for notification permission (Android 13+) so update alerts can be shown.
        android.content.SharedPreferences prefs = getSharedPreferences("instapped.updates", MODE_PRIVATE);
        if (!prefs.getBoolean("askedNotifications", false)) {
            prefs.edit().putBoolean("askedNotifications", true).apply();
            requestNotificationPermissionThen(granted -> { });
        }
        if (!UPDATE_FEED_URL.isEmpty()) {
            try {
                Constraints constraints = new Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build();
                PeriodicWorkRequest request = new PeriodicWorkRequest.Builder(UpdateCheckWorker.class, Math.max(1, UPDATE_CHECK_HOURS), TimeUnit.HOURS)
                        .setConstraints(constraints)
                        .setInputData(new Data.Builder().putString(UpdateCheckWorker.KEY_FEED_URL, UPDATE_FEED_URL).build())
                        .build();
                WorkManager.getInstance(getApplicationContext())
                        .enqueueUniquePeriodicWork(UpdateCheckWorker.UNIQUE_NAME, ExistingPeriodicWorkPolicy.UPDATE, request);
            } catch (Exception e) {
                Log.w(TAG, "UPDATE_SCHEDULE_FAILED", e);
            }
        }
        if (PLAY_UPDATES && installedFromPlay()) checkPlayUpdate();
        else if (!UPDATE_FEED_URL.isEmpty()) checkFeedNow();
    }

    @SuppressWarnings("deprecation")
    private boolean installedFromPlay() {
        try {
            String installer = Build.VERSION.SDK_INT >= 30
                    ? getPackageManager().getInstallSourceInfo(getPackageName()).getInstallingPackageName()
                    : getPackageManager().getInstallerPackageName(getPackageName());
            return "com.android.vending".equals(installer);
        } catch (Exception e) {
            return false;
        }
    }

    private void checkFeedNow() {
        dataExecutor.execute(() -> {
            try {
                UpdateFeed feed = UpdateFeed.fetch(UPDATE_FEED_URL);
                if (feed == null) return;
                runOnUiThread(() -> {
                    if (isFinishing() || isDestroyed()) return;
                    if (feed.hasUpdate(this)) showUpdatePrompt(feed);
                    // Announcements still arrive as notifications.
                    dataExecutor.execute(() -> { UpdateFeed copy = feed; copy.versionCode = 0; copy.notifyIfNew(getApplicationContext()); });
                });
            } catch (Exception e) {
                Log.w(TAG, "UPDATE_FEED_FAILED", e);
            }
        });
    }

    private void showUpdatePrompt(UpdateFeed feed) {
        if (updatePromptShown) return;
        updatePromptShown = true;
        boolean required = feed.isRequired(this);
        AlertDialog.Builder dialog = new AlertDialog.Builder(this)
                .setTitle(feed.updateTitle())
                .setMessage(required ? feed.updateMessage().replace(" Tap to update.", "") + "\n\nThis version is no longer supported. Please update to continue."
                        : feed.updateMessage().replace(" Tap to update.", ""))
                .setCancelable(!required)
                .setPositiveButton("Update", (d, w) -> {
                    openOutside(Uri.parse(feed.updateUrl(this)));
                    if (required) finish();
                });
        if (!required) dialog.setNegativeButton("Later", null);
        dialog.show();
    }

    private void checkPlayUpdate() {
        try {
            appUpdateManager = AppUpdateManagerFactory.create(this);
            appUpdateManager.getAppUpdateInfo().addOnSuccessListener(info -> {
                if (info.updateAvailability() != UpdateAvailability.UPDATE_AVAILABLE) {
                    if (!UPDATE_FEED_URL.isEmpty()) checkFeedNow();
                    return;
                }
                boolean urgent = info.updatePriority() >= 4 && info.isUpdateTypeAllowed(AppUpdateType.IMMEDIATE);
                int type = urgent || !info.isUpdateTypeAllowed(AppUpdateType.FLEXIBLE) ? AppUpdateType.IMMEDIATE : AppUpdateType.FLEXIBLE;
                if (!info.isUpdateTypeAllowed(type)) return;
                if (type == AppUpdateType.FLEXIBLE) {
                    installListener = state -> { if (state.installStatus() == InstallStatus.DOWNLOADED) promptRestartForUpdate(); };
                    appUpdateManager.registerListener(installListener);
                }
                appUpdateManager.startUpdateFlowForResult(info, playUpdateLauncher, AppUpdateOptions.newBuilder(type).build());
            }).addOnFailureListener(e -> { if (!UPDATE_FEED_URL.isEmpty()) checkFeedNow(); });
        } catch (Exception e) {
            Log.w(TAG, "PLAY_UPDATE_CHECK_FAILED", e);
            if (!UPDATE_FEED_URL.isEmpty()) checkFeedNow();
        }
    }

    private void promptRestartForUpdate() {
        if (isFinishing() || appUpdateManager == null) return;
        new AlertDialog.Builder(this)
                .setTitle("Update ready")
                .setMessage("The update has downloaded. Restart the app to finish installing it.")
                .setPositiveButton("Restart", (d, w) -> appUpdateManager.completeUpdate())
                .setNegativeButton("Later", null)
                .show();
    }

    private void resumePlayUpdate() {
        if (appUpdateManager == null) return;
        appUpdateManager.getAppUpdateInfo().addOnSuccessListener((AppUpdateInfo info) -> {
            if (info.installStatus() == InstallStatus.DOWNLOADED) promptRestartForUpdate();
            else if (info.updateAvailability() == UpdateAvailability.DEVELOPER_TRIGGERED_UPDATE_IN_PROGRESS) {
                appUpdateManager.startUpdateFlowForResult(info, playUpdateLauncher, AppUpdateOptions.newBuilder(AppUpdateType.IMMEDIATE).build());
            }
        });
    }

    // ------------------------------------------------------------ local site

    /**
     * Serve the uploaded HTML/ZIP site from APK assets like a static web host:
     * folder URLs get index.html, extensionless routes try .html, and unknown
     * routes fall back to index.html so single-page apps can route.
     */
    private WebResourceResponse serveLocalAsset(String path, boolean spaFallback) {
        String p = path == null ? "" : path.replace('\\', '/');
        while (p.startsWith("/")) p = p.substring(1);
        if (p.contains("..") || p.indexOf(0) >= 0) return null;
        List<String> candidates = new ArrayList<>();
        if (p.isEmpty() || p.endsWith("/")) {
            candidates.add(p + "index.html");
        } else {
            candidates.add(p);
            String last = p.substring(p.lastIndexOf('/') + 1);
            if (!last.contains(".")) { candidates.add(p + ".html"); candidates.add(p + "/index.html"); }
        }
        for (String candidate : candidates) {
            WebResourceResponse response = openAsset(candidate);
            if (response != null) return response;
        }
        String last = p.substring(p.lastIndexOf('/') + 1);
        if (spaFallback && !last.contains(".")) return openAsset("index.html");
        return null;
    }

    private WebResourceResponse openAsset(String assetPath) {
        try {
            InputStream in = getAssets().open(assetPath, android.content.res.AssetManager.ACCESS_STREAMING);
            return new WebResourceResponse(mimeType(assetPath), charsetFor(assetPath), in);
        } catch (Exception notFound) {
            return null;
        }
    }

    // ------------------------------------------------------- files & printing

    private static boolean acceptsType(String[] acceptTypes, String prefix) {
        if (acceptTypes == null || acceptTypes.length == 0) return true;
        boolean any = true;
        for (String raw : acceptTypes) {
            if (raw == null) continue;
            for (String t : raw.split(",")) {
                String type = t.trim().toLowerCase(Locale.ROOT);
                if (type.isEmpty()) continue;
                any = false;
                if (type.equals("*/*") || type.startsWith(prefix)) return true;
                if (prefix.equals("image/") && type.matches("\\.(jpe?g|png|gif|webp|heic|heif|bmp)")) return true;
                if (prefix.equals("video/") && type.matches("\\.(mp4|mov|webm|3gp|mkv)")) return true;
            }
        }
        return any;
    }

    private void openFileChooser(WebChromeClient.FileChooserParams params, boolean wantsImage, boolean wantsVideo, boolean cameraAllowed) {
        captureUri = null;
        try {
            List<Intent> cameraIntents = new ArrayList<>();
            if (cameraAllowed && wantsImage) {
                Intent photo = new Intent(MediaStore.ACTION_IMAGE_CAPTURE);
                Uri out = newCaptureUri(".jpg");
                if (out != null) { photo.putExtra(MediaStore.EXTRA_OUTPUT, out); grantCapture(photo); cameraIntents.add(photo); captureUri = out; }
            }
            if (cameraAllowed && wantsVideo) {
                Intent video = new Intent(MediaStore.ACTION_VIDEO_CAPTURE);
                Uri out = newCaptureUri(".mp4");
                if (out != null) {
                    video.putExtra(MediaStore.EXTRA_OUTPUT, out); grantCapture(video); cameraIntents.add(video);
                    if (captureUri == null) captureUri = out;
                }
            }
            Intent intent;
            if (params.isCaptureEnabled() && cameraIntents.size() == 1) {
                // <input capture>: go straight to the camera, like mobile Chrome.
                intent = cameraIntents.get(0);
            } else {
                intent = Intent.createChooser(pickerIntent(params), null);
                if (!cameraIntents.isEmpty()) intent.putExtra(Intent.EXTRA_INITIAL_INTENTS, cameraIntents.toArray(new Intent[0]));
            }
            startActivityForResult(intent, 1001);
        } catch (Exception e) {
            if (fileChooserCallback != null) fileChooserCallback.onReceiveValue(null);
            fileChooserCallback = null;
            Toast.makeText(this, "No app is available to choose a file.", Toast.LENGTH_SHORT).show();
        }
    }

    /**
     * The picker for <input type=file>. accept="" lists like ".ydk" or ".cdb" have no Android MIME type, and WebView
     * turns them into a filter that hides those files (or every file). When any accepted extension has no known
     * type, show all files instead, as mobile Chrome does; the page still checks what was picked.
     */
    private static Intent pickerIntent(WebChromeClient.FileChooserParams params) {
        Intent intent = params.createIntent();
        String[] accept = params.getAcceptTypes();
        boolean unknown = false;
        if (accept != null) {
            for (String raw : accept) {
                if (raw == null) continue;
                for (String t : raw.split(",")) {
                    t = t.trim().toLowerCase(Locale.ROOT);
                    if (t.startsWith(".") && android.webkit.MimeTypeMap.getSingleton().getMimeTypeFromExtension(t.substring(1)) == null) unknown = true;
                }
            }
        }
        if (unknown) {
            intent.setType("*/*");
            intent.removeExtra(Intent.EXTRA_MIME_TYPES);
        }
        return intent;
    }

    private Uri newCaptureUri(String extension) {
        try {
            File dir = new File(getCacheDir(), "captures");
            if (!dir.isDirectory() && !dir.mkdirs()) return null;
            File file = new File(dir, "capture-" + System.currentTimeMillis() + extension);
            return FileProvider.getUriForFile(this, getPackageName() + ".instapped.files", file);
        } catch (Exception e) {
            Log.w(TAG, "CAPTURE_URI_FAILED", e);
            return null;
        }
    }

    private static void grantCapture(Intent intent) {
        intent.addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION | Intent.FLAG_GRANT_READ_URI_PERMISSION);
    }

    private void printPage(String jobName) {
        try {
            PrintManager printManager = (PrintManager) getSystemService(Context.PRINT_SERVICE);
            if (printManager == null || webView == null) throw new IllegalStateException("Printing unavailable");
            WebView target = popupView != null ? popupView : webView;
            String name = jobName == null || jobName.trim().isEmpty() ? String.valueOf(getApplicationInfo().loadLabel(getPackageManager())) : jobName.trim();
            PrintDocumentAdapter adapter = target.createPrintDocumentAdapter(name);
            printManager.print(name, adapter, new PrintAttributes.Builder().build());
        } catch (Exception e) {
            Toast.makeText(this, "Printing isn't available on this device.", Toast.LENGTH_SHORT).show();
        }
    }

    // ----------------------------------------------------------------- popups

    private void openLinkFromNewWindow(String url) {
        if (url == null || url.isEmpty() || webView == null) return;
        Uri uri = Uri.parse(url);
        if (!handleNavigation(uri, true, false)) webView.loadUrl(url);
    }

    private WebView openPopupWindow() {
        closePopupWindow();
        boolean light = isLightColor(THEME_COLOR);
        popupLayer = new FrameLayout(this);
        popupLayer.setBackgroundColor(Color.WHITE);
        popupLayer.setClickable(true);
        LinearLayout column = new LinearLayout(this);
        column.setOrientation(LinearLayout.VERTICAL);
        LinearLayout bar = new LinearLayout(this);
        bar.setOrientation(LinearLayout.HORIZONTAL);
        bar.setGravity(Gravity.CENTER_VERTICAL);
        bar.setBackgroundColor(THEME_COLOR);
        bar.setPadding(dp(16), 0, dp(4), 0);
        popupTitle = new TextView(this);
        popupTitle.setTextColor(light ? Color.rgb(16, 26, 46) : Color.WHITE);
        popupTitle.setTextSize(TypedValue.COMPLEX_UNIT_SP, 15);
        popupTitle.setSingleLine(true);
        popupTitle.setText("Loading…");
        Button close = new Button(this);
        close.setText("Close");
        close.setAllCaps(false);
        close.setOnClickListener(v -> closePopupWindow());
        bar.addView(popupTitle, new LinearLayout.LayoutParams(0, dp(52), 1f));
        bar.addView(close, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT));
        WebView child = new WebView(this);
        WebSettings cs = child.getSettings();
        cs.setJavaScriptEnabled(true);
        cs.setDomStorageEnabled(true);
        cs.setDatabaseEnabled(true);
        cs.setAllowFileAccess(false);
        cs.setSupportMultipleWindows(false);
        cs.setJavaScriptCanOpenWindowsAutomatically(true);
        cs.setUseWideViewPort(true);
        cs.setLoadWithOverviewMode(true);
        cs.setMediaPlaybackRequiresUserGesture(false);
        cs.setUserAgentString(webView.getSettings().getUserAgentString());
        CookieManager.getInstance().setAcceptThirdPartyCookies(child, true);
        child.setWebViewClient(new WebViewClientCompat() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                return assetLoader.shouldInterceptRequest(request.getUrl());
            }
            @Override
            public boolean shouldOverrideUrlLoading(@NonNull WebView view, @NonNull WebResourceRequest request) {
                String scheme = request.getUrl().getScheme();
                if (scheme == null) return true;
                scheme = scheme.toLowerCase(Locale.ROOT);
                // Popups (sign-in, payments) keep their web pages; other schemes leave the app.
                if (scheme.equals("http") || scheme.equals("https") || scheme.equals("about") || scheme.equals("data") || scheme.equals("blob")) return false;
                return handleNavigation(request.getUrl(), true, false);
            }
            @Override
            public void onPageFinished(WebView view, String url) {
                super.onPageFinished(view, url);
                if (popupTitle != null) {
                    String title = view.getTitle();
                    popupTitle.setText(title == null || title.isEmpty() || title.startsWith("http") ? Uri.parse(url).getHost() : title);
                }
            }
        });
        child.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onCloseWindow(WebView window) { closePopupWindow(); }
            @Override
            public void onReceivedTitle(WebView view, String title) {
                if (popupTitle != null && title != null && !title.isEmpty()) popupTitle.setText(title);
            }
        });
        column.addView(bar, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT));
        column.addView(child, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, 0, 1f));
        popupLayer.addView(column, match());
        content.addView(popupLayer, match());
        popupView = child;
        return child;
    }

    private void closePopupWindow() {
        if (popupLayer == null) return;
        content.removeView(popupLayer);
        if (popupView != null) {
            popupView.stopLoading();
            popupView.destroy();
        }
        popupView = null;
        popupLayer = null;
        popupTitle = null;
    }

    // -------------------------------------------------------------- navigation

    /** True for links that belong to this app and should stay inside it. */
    private boolean isInternalHost(String host) {
        if (host == null) return false;
        host = host.toLowerCase(Locale.ROOT);
        if (LOCAL_HOST.equals(host)) return true;
        for (String allowed : INTERNAL_HOSTS) {
            String a = allowed.toLowerCase(Locale.ROOT);
            if (host.equals(a) || host.endsWith("." + a)) return true;
        }
        String start = Uri.parse(START_URL).getHost();
        if (start == null || LOCAL_HOST.equalsIgnoreCase(start)) return false;
        String s = stripWww(start.toLowerCase(Locale.ROOT));
        String h = stripWww(host);
        // Same site: example.com, www.example.com and any subdomain of the start host.
        return h.equals(s) || h.endsWith("." + s) || s.endsWith("." + h);
    }

    /** Links that work best in the app made for them. Sign-in pages stay in the app. */
    static boolean isAppLink(Uri uri) {
        String host = uri.getHost() == null ? "" : uri.getHost().toLowerCase(Locale.ROOT);
        String path = uri.getPath() == null ? "" : uri.getPath().toLowerCase(Locale.ROOT);
        if (host.startsWith("www.")) host = host.substring(4);
        if (host.startsWith("m.") && !host.equals("m.me")) host = host.substring(2);
        if (path.matches(".*/(dialog|login|oauth|oauth2|plugins|sharer|share|signin|auth)(/.*)?")) return false;
        if (host.equals("maps.google.com") || host.equals("maps.app.goo.gl") || host.equals("ul.waze.com")) return true;
        if ((host.equals("google.com") || host.matches("google\\.[a-z.]{2,6}")) && path.startsWith("/maps")) return true;
        if (host.equals("goo.gl") && path.startsWith("/maps")) return true;
        if (host.equals("waze.com") && (path.startsWith("/ul") || path.startsWith("/live-map"))) return true;
        if (host.equals("play.google.com") && path.startsWith("/store")) return true;
        switch (host) {
            case "wa.me": case "api.whatsapp.com": case "chat.whatsapp.com": case "m.me": case "t.me": case "telegram.me":
            case "youtube.com": case "youtu.be": case "music.youtube.com": case "instagram.com": case "facebook.com": case "fb.com": case "fb.me":
            case "tiktok.com": case "vt.tiktok.com": case "x.com": case "twitter.com": case "messenger.com": case "invite.viber.com": case "linkedin.com":
                return true;
            default:
                return false;
        }
    }

    private static String stripWww(String host) { return host.startsWith("www.") ? host.substring(4) : host; }

    private boolean handleNavigation(Uri uri, boolean userGesture, boolean redirect) {
        String scheme = uri.getScheme();
        if (scheme == null) return true;
        scheme = scheme.toLowerCase(Locale.ROOT);

        if (scheme.equals("http") || scheme.equals("https")) {
            // App pages, the app's own website and listed domains stay in the app.
            if (isInternalHost(uri.getHost())) return false;
            // Maps, chat apps, app stores and social links open in their own apps
            // (Google Maps, WhatsApp, Messenger...), or the browser if not installed.
            if (APP_LINKS && !redirect && isAppLink(uri)) { openOutside(uri); return true; }
            // "Open external links" off: every link opens inside the app.
            if (!ALLOW_EXTERNAL_LINKS) return false;
            // Redirects and script navigations without a tap (sign-in flows,
            // www/https redirects) stay in the app so it never ends up blank.
            if (redirect || !userGesture) return false;
            openOutside(uri);
            return true;
        }
        if (scheme.equals("file") || scheme.equals("about") || scheme.equals("data") || scheme.equals("blob") || scheme.equals("javascript")) {
            return false;
        }
        if (scheme.equals("intent")) {
            try {
                Intent intent = Intent.parseUri(uri.toString(), Intent.URI_INTENT_SCHEME);
                intent.addCategory(Intent.CATEGORY_BROWSABLE);
                intent.setComponent(null);
                intent.setSelector(null);
                try {
                    startActivity(intent);
                } catch (ActivityNotFoundException notInstalled) {
                    String fallback = intent.getStringExtra("browser_fallback_url");
                    if (fallback != null && fallback.matches("(?i)https?://.+")) {
                        if (webView != null) webView.loadUrl(fallback);
                    } else if (intent.getPackage() != null) {
                        openOutside(Uri.parse("market://details?id=" + intent.getPackage()));
                    } else {
                        Toast.makeText(this, "This link cannot be opened on this device.", Toast.LENGTH_SHORT).show();
                    }
                }
            } catch (Exception e) {
                Log.w(TAG, "INTENT_LINK_FAILED:" + uri, e);
                Toast.makeText(this, "This link cannot be opened on this device.", Toast.LENGTH_SHORT).show();
            }
            return true;
        }
        // Hand off mailto:, tel:, sms:, geo:, market: and other app schemes.
        openOutside(uri);
        return true;
    }

    private void openOutside(Uri uri) {
        try {
            Intent intent = new Intent(Intent.ACTION_VIEW, uri);
            intent.addCategory(Intent.CATEGORY_BROWSABLE);
            startActivity(intent);
        } catch (Exception e) {
            Log.w("CastelAppFactory", "EXTERNAL_LINK_OPEN_FAILED:" + uri, e);
            Toast.makeText(this, "No app is available to open this link.", Toast.LENGTH_SHORT).show();
        }
    }

    // ----------------------------------------------------------------- helpers

    private static FrameLayout.LayoutParams match() {
        return new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT);
    }

    private int dp(int value) {
        return Math.round(value * getResources().getDisplayMetrics().density);
    }

    private static boolean isLightColor(int color) {
        double r = Color.red(color) / 255.0, g = Color.green(color) / 255.0, b = Color.blue(color) / 255.0;
        return (0.2126 * r + 0.7152 * g + 0.0722 * b) > 0.6;
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, @Nullable Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (filesHooks != null && filesHooks.onActivityResult(requestCode, resultCode, data)) return;
        if (requestCode == 1001 && fileChooserCallback != null) {
            Uri[] results = WebChromeClient.FileChooserParams.parseResult(resultCode, data);
            boolean pickedNothing = data == null || (data.getData() == null && data.getClipData() == null);
            if (resultCode == RESULT_OK && pickedNothing && captureUri != null) results = new Uri[]{captureUri};
            captureUri = null;
            fileChooserCallback.onReceiveValue(results);
            fileChooserCallback = null;
        }
    }

    @Override
    protected void onDestroy() {
        dataExecutor.shutdownNow();
        if (mediaHooks != null) { try { mediaHooks.close(); } catch (Exception ignored) { } mediaHooks = null; }
        if (filesHooks != null) { try { filesHooks.close(); } catch (Exception ignored) { } filesHooks = null; }
        if (playBilling instanceof java.io.Closeable) {
            try { ((java.io.Closeable) playBilling).close(); } catch (Exception ignored) { }
        }
        if (appUpdateManager != null && installListener != null) {
            try { appUpdateManager.unregisterListener(installListener); } catch (Exception ignored) { }
        }
        if (connectivity != null && networkCallback != null) {
            try { connectivity.unregisterNetworkCallback(networkCallback); } catch (Exception ignored) { }
        }
        if (fileChooserCallback != null) fileChooserCallback.onReceiveValue(null);
        closePopupWindow();
        if (webView != null) {
            webView.stopLoading();
            webView.destroy();
            webView = null;
        }
        super.onDestroy();
    }
}
