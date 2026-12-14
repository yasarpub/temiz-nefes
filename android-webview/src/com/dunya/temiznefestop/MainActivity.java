package com.dunya.temiznefestop;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.ContentValues;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.media.AudioAttributes;
import android.media.RingtoneManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.provider.MediaStore;
import android.provider.Settings;
import android.view.View;
import android.view.Window;
import android.webkit.CookieManager;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

import java.io.ByteArrayInputStream;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;

public class MainActivity extends Activity {

    private static final String APP_HOST = "appassets.androidplatform.net";
    private static final String START_URL = "https://" + APP_HOST + "/assets/www/index.html";
    private static final String LEGACY_NOTIF_CHANNEL_ID = "temiz_nefes_messages";
    private static final String NOTIF_CHANNEL_ID = "temiz_nefes_messages_v2";
    private static final long[] VIBRATION_PATTERN = new long[]{0L, 220L, 110L, 220L};
    private static final int REQ_POST_NOTIFICATIONS = 4201;
    private static final int REQ_FILE_CHOOSER = 4202;

    private WebView webView;
    private ValueCallback<Uri[]> filePathCallback;
    private Uri pendingCameraImageUri;
    private long lastBackPressMs = 0L;
    private int notifIdCounter = 100;

    @SuppressLint({"SetJavaScriptEnabled", "JavascriptInterface"})
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        applySystemBars(false);
        ensureNotificationChannel();

        webView = new WebView(this);
        webView.setBackgroundColor(Color.parseColor("#F3F8F6"));
        webView.setOverScrollMode(View.OVER_SCROLL_NEVER);

        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(true);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setBuiltInZoomControls(false);
        settings.setDisplayZoomControls(false);
        settings.setUseWideViewPort(true);
        settings.setLoadWithOverviewMode(true);
        settings.setCacheMode(WebSettings.LOAD_DEFAULT);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);

        CookieManager cookieManager = CookieManager.getInstance();
        cookieManager.setAcceptCookie(true);
        cookieManager.setAcceptThirdPartyCookies(webView, true);

        webView.addJavascriptInterface(new AndroidBridge(), "AndroidBridge");

        webView.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                Uri uri = request != null ? request.getUrl() : null;
                if (uri != null && APP_HOST.equalsIgnoreCase(uri.getHost())) {
                    return serveLocalAsset(uri.getPath());
                }
                // Firebase ve tüm dış HTTPS istekleri normal ağ üzerinden geçer
                return super.shouldInterceptRequest(view, request);
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri uri = request != null ? request.getUrl() : null;
                if (uri == null) return false;
                if (APP_HOST.equalsIgnoreCase(uri.getHost())) {
                    return false;
                }
                // Dış bağlantıları harici tarayıcıda aç
                if ("https".equalsIgnoreCase(uri.getScheme()) || "http".equalsIgnoreCase(uri.getScheme())) {
                    try {
                        startActivity(new Intent(Intent.ACTION_VIEW, uri));
                    } catch (Exception ignored) {}
                    return true;
                }
                return true;
            }
        });

        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(
                    WebView view,
                    ValueCallback<Uri[]> callback,
                    FileChooserParams fileChooserParams
            ) {
                if (filePathCallback != null) {
                    filePathCallback.onReceiveValue(null);
                    filePathCallback = null;
                }
                filePathCallback = callback;
                pendingCameraImageUri = null;

                // Galeri seçimi intent'i
                Intent galleryIntent = new Intent(Intent.ACTION_GET_CONTENT);
                galleryIntent.addCategory(Intent.CATEGORY_OPENABLE);
                galleryIntent.setType("image/*");

                // Kamera çekimi intent'i (MediaStore ile Android 7-15+ uyumlu)
                Intent cameraIntent = null;
                try {
                    Intent capture = new Intent(MediaStore.ACTION_IMAGE_CAPTURE);
                    if (capture.resolveActivity(getPackageManager()) != null) {
                        ContentValues cv = new ContentValues();
                        cv.put(MediaStore.Images.Media.DISPLAY_NAME, "temiz_nefes_avatar_" + System.currentTimeMillis() + ".jpg");
                        cv.put(MediaStore.Images.Media.MIME_TYPE, "image/jpeg");
                        Uri photoUri = getContentResolver().insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, cv);
                        if (photoUri != null) {
                            pendingCameraImageUri = photoUri;
                            capture.putExtra(MediaStore.EXTRA_OUTPUT, photoUri);
                            capture.addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION | Intent.FLAG_GRANT_READ_URI_PERMISSION);
                            cameraIntent = capture;
                        }
                    }
                } catch (Exception ignored) {
                    pendingCameraImageUri = null;
                }

                Intent chooser = Intent.createChooser(galleryIntent, "Profil Fotoğrafı Seç");
                if (cameraIntent != null) {
                    chooser.putExtra(Intent.EXTRA_INITIAL_INTENTS, new Intent[]{cameraIntent});
                }

                try {
                    startActivityForResult(chooser, REQ_FILE_CHOOSER);
                    return true;
                } catch (Exception e) {
                    cleanupPendingCameraUri();
                    filePathCallback = null;
                    return false;
                }
            }
        });

        setContentView(webView);
        webView.loadUrl(START_URL);
    }

    private void applySystemBars(boolean isDark) {
        Window window = getWindow();
        if (window == null) return;
        int bgColor = Color.parseColor(isDark ? "#0B1413" : "#F3F8F6");
        int navColor = Color.parseColor(isDark ? "#121F1D" : "#FFFFFF");
        window.setStatusBarColor(bgColor);
        window.setNavigationBarColor(navColor);

        View decor = window.getDecorView();
        if (decor != null && Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            int flags = decor.getSystemUiVisibility();
            if (isDark) {
                flags &= ~View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR;
            } else {
                flags |= View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR;
            }
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                if (isDark) {
                    flags &= ~View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
                } else {
                    flags |= View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
                }
            }
            decor.setSystemUiVisibility(flags);
        }
    }

    private WebResourceResponse serveLocalAsset(String rawPath) {
        String cleanPath = (rawPath == null || rawPath.isEmpty() || "/".equals(rawPath))
                ? "www/index.html"
                : rawPath.replaceFirst("^/+", "");

        // https://appassets.androidplatform.net/assets/www/... yolunu APK assets/www/... ile eşleştir
        if (cleanPath.startsWith("assets/")) {
            cleanPath = cleanPath.substring("assets/".length());
        }
        if (cleanPath.isEmpty() || "www".equals(cleanPath) || "www/".equals(cleanPath)) {
            cleanPath = "www/index.html";
        }
        if (cleanPath.contains("..")) {
            return notFoundResponse("Gecersiz yol");
        }

        try {
            InputStream stream = getAssets().open(cleanPath);
            String mime = guessMimeType(cleanPath);
            String encoding = isTextMime(mime) ? "UTF-8" : null;
            Map<String, String> headers = new HashMap<>();
            headers.put("Cache-Control", "no-cache");
            headers.put("Access-Control-Allow-Origin", "*");
            return new WebResourceResponse(mime, encoding, 200, "OK", headers, stream);
        } catch (Exception e) {
            return notFoundResponse("Asset bulunamadi: " + cleanPath);
        }
    }

    private WebResourceResponse notFoundResponse(String msg) {
        byte[] body = msg.getBytes(StandardCharsets.UTF_8);
        return new WebResourceResponse(
                "text/plain",
                "UTF-8",
                404,
                "Not Found",
                null,
                new ByteArrayInputStream(body)
        );
    }

    private static String guessMimeType(String path) {
        String lower = path.toLowerCase(Locale.ROOT);
        if (lower.endsWith(".html") || lower.endsWith(".htm")) return "text/html";
        if (lower.endsWith(".css")) return "text/css";
        if (lower.endsWith(".js") || lower.endsWith(".mjs")) return "application/javascript";
        if (lower.endsWith(".json")) return "application/json";
        if (lower.endsWith(".svg")) return "image/svg+xml";
        if (lower.endsWith(".png")) return "image/png";
        if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
        if (lower.endsWith(".webp")) return "image/webp";
        if (lower.endsWith(".ico")) return "image/x-icon";
        if (lower.endsWith(".woff2")) return "font/woff2";
        return "application/octet-stream";
    }

    private static boolean isTextMime(String mime) {
        return mime.startsWith("text/")
                || "application/javascript".equals(mime)
                || "application/json".equals(mime)
                || "image/svg+xml".equals(mime);
    }

    private String computeHashedDeviceId() {
        try {
            @SuppressLint("HardwareIds")
            String rawId = Settings.Secure.getString(getContentResolver(), Settings.Secure.ANDROID_ID);
            if (rawId == null || rawId.trim().isEmpty()) {
                rawId = Build.BRAND + "_" + Build.MODEL + "_" + Build.FINGERPRINT;
            }
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] hash = digest.digest(("tn_top_v1:" + rawId).getBytes(StandardCharsets.UTF_8));
            StringBuilder sb = new StringBuilder("and_");
            for (int i = 0; i < 10 && i < hash.length; i++) {
                sb.append(String.format(Locale.ROOT, "%02x", hash[i]));
            }
            return sb.toString();
        } catch (Exception e) {
            return "";
        }
    }

    private void ensureNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm == null) return;
            try {
                nm.deleteNotificationChannel(LEGACY_NOTIF_CHANNEL_ID);
            } catch (Exception ignored) {}

            NotificationChannel ch = new NotificationChannel(
                    NOTIF_CHANNEL_ID,
                    "Topluluk Mesajları",
                    NotificationManager.IMPORTANCE_HIGH
            );
            ch.setDescription("Temiz Nefes sesli ve titreşimli sohbet bildirimleri");

            Uri defaultSoundUri = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION);
            AudioAttributes audioAttrs = new AudioAttributes.Builder()
                    .setUsage(AudioAttributes.USAGE_NOTIFICATION)
                    .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                    .build();
            ch.setSound(defaultSoundUri, audioAttrs);

            ch.enableVibration(true);
            ch.setVibrationPattern(VIBRATION_PATTERN);
            ch.enableLights(true);
            ch.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
            nm.createNotificationChannel(ch);
        }
    }

    private boolean hasNotificationPermission() {
        if (Build.VERSION.SDK_INT >= 33) {
            return checkSelfPermission("android.permission.POST_NOTIFICATIONS") == PackageManager.PERMISSION_GRANTED;
        }
        return true;
    }

    private void cleanupPendingCameraUri() {
        if (pendingCameraImageUri != null) {
            try {
                getContentResolver().delete(pendingCameraImageUri, null, null);
            } catch (Exception ignored) {}
            pendingCameraImageUri = null;
        }
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == REQ_FILE_CHOOSER) {
            if (filePathCallback == null) {
                cleanupPendingCameraUri();
                return;
            }
            Uri[] results = null;
            if (resultCode == Activity.RESULT_OK) {
                if (data != null && data.getData() != null) {
                    results = new Uri[]{data.getData()};
                    cleanupPendingCameraUri();
                } else if (pendingCameraImageUri != null) {
                    results = new Uri[]{pendingCameraImageUri};
                    pendingCameraImageUri = null;
                }
            } else {
                cleanupPendingCameraUri();
            }
            filePathCallback.onReceiveValue(results);
            filePathCallback = null;
        }
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (requestCode == REQ_POST_NOTIFICATIONS && webView != null) {
            final boolean granted = grantResults != null && grantResults.length > 0
                    && grantResults[0] == PackageManager.PERMISSION_GRANTED;
            webView.post(() -> webView.evaluateJavascript(
                    "(function(){ if(window.__onAndroidNotificationPermission) window.__onAndroidNotificationPermission(" + (granted ? "true" : "false") + "); })()",
                    null
            ));
        }
    }

    @Override
    public void onBackPressed() {
        if (webView != null) {
            webView.evaluateJavascript(
                    "(function(){ return (window.__handleAndroidBack && window.__handleAndroidBack()) ? '1' : '0'; })()",
                    value -> {
                        if ("\"1\"".equals(value) || "1".equals(value)) {
                            return;
                        }
                        long now = System.currentTimeMillis();
                        if (now - lastBackPressMs < 2000) {
                            finish();
                        } else {
                            lastBackPressMs = now;
                            Toast.makeText(MainActivity.this, "Çıkmak için tekrar geri tuşuna bas", Toast.LENGTH_SHORT).show();
                        }
                    }
            );
        } else {
            super.onBackPressed();
        }
    }

    @Override
    protected void onDestroy() {
        if (webView != null) {
            webView.destroy();
            webView = null;
        }
        super.onDestroy();
    }

    private class AndroidBridge {
        @JavascriptInterface
        public String getDeviceId() {
            return computeHashedDeviceId();
        }

        @JavascriptInterface
        public String getPlatform() {
            return "android-webview";
        }

        @JavascriptInterface
        public void setTheme(final String theme) {
            runOnUiThread(() -> {
                boolean isDark = "dark".equalsIgnoreCase(theme);
                applySystemBars(isDark);
                if (webView != null) {
                    webView.setBackgroundColor(Color.parseColor(isDark ? "#0B1413" : "#F3F8F6"));
                }
            });
        }

        @JavascriptInterface
        public void vibrate(long ms) {
            try {
                Vibrator v = (Vibrator) getSystemService(Context.VIBRATOR_SERVICE);
                if (v == null || !v.hasVibrator()) return;
                long dur = Math.max(10L, Math.min(300L, ms));
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                    v.vibrate(VibrationEffect.createOneShot(dur, VibrationEffect.DEFAULT_AMPLITUDE));
                } else {
                    //noinspection deprecation
                    v.vibrate(dur);
                }
            } catch (Exception ignored) {}
        }

        @JavascriptInterface
        public String getNotificationPermissionState() {
            return hasNotificationPermission() ? "granted" : "prompt";
        }

        @JavascriptInterface
        public void requestNotificationPermission() {
            runOnUiThread(() -> {
                if (Build.VERSION.SDK_INT >= 33 && !hasNotificationPermission()) {
                    requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"}, REQ_POST_NOTIFICATIONS);
                } else if (webView != null) {
                    webView.evaluateJavascript(
                            "(function(){ if(window.__onAndroidNotificationPermission) window.__onAndroidNotificationPermission(true); })()",
                            null
                    );
                }
            });
        }

        @JavascriptInterface
        public String getFcmToken() {
            try {
                SharedPreferences prefs = getSharedPreferences("tn_fcm", MODE_PRIVATE);
                return prefs.getString("fcmToken", "");
            } catch (Exception e) {
                return "";
            }
        }

        @JavascriptInterface
        public void showLocalNotification(final String title, final String body) {
            if (!hasNotificationPermission()) return;
            runOnUiThread(() -> {
                try {
                    ensureNotificationChannel();
                    NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
                    if (nm == null) return;

                    Intent intent = new Intent(MainActivity.this, MainActivity.class);
                    intent.setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
                    int flags = PendingIntent.FLAG_UPDATE_CURRENT;
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                        flags |= PendingIntent.FLAG_IMMUTABLE;
                    }
                    PendingIntent pi = PendingIntent.getActivity(MainActivity.this, 0, intent, flags);

                    Notification.Builder builder = (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O)
                            ? new Notification.Builder(MainActivity.this, NOTIF_CHANNEL_ID)
                            : new Notification.Builder(MainActivity.this);

                    builder.setSmallIcon(R.mipmap.ic_launcher)
                            .setContentTitle(title != null && !title.isEmpty() ? title : "Temiz Nefes Topluluk")
                            .setContentText(body != null ? body : "Yeni mesaj")
                            .setCategory(Notification.CATEGORY_MESSAGE)
                            .setVisibility(Notification.VISIBILITY_PUBLIC)
                            .setAutoCancel(true)
                            .setContentIntent(pi);

                    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) {
                        Uri defaultSoundUri = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION);
                        //noinspection deprecation
                        builder.setPriority(Notification.PRIORITY_HIGH)
                                .setSound(defaultSoundUri)
                                .setVibrate(VIBRATION_PATTERN)
                                .setDefaults(Notification.DEFAULT_ALL);
                    }

                    nm.notify(++notifIdCounter, builder.build());
                } catch (Exception ignored) {}
            });
        }
    }
}
