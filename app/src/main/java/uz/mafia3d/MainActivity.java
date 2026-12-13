package uz.mafia3d;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.view.View;
import android.view.Window;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.util.List;
import java.util.Locale;
import kotlin.Unit;
import uz.gapi.gapiring.Gapiring;

public class MainActivity extends Activity {
    private static final String RHVOICE = "com.github.olga_yakovleva.rhvoice.android";
    private static final int PICK_IMAGE = 7;
    private WebView web;
    private TextToSpeech tts;
    private volatile String ttsState = "init";
    private boolean triedRh = false;
    private ValueCallback<Uri[]> fileCb;
    private volatile Gapiring gapi;
    private volatile String gapiState = "init";

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        Window w = getWindow();
        w.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        if (Build.VERSION.SDK_INT >= 28) {
            w.getAttributes().layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
        }
        web = new WebView(this);
        web.setBackgroundColor(Color.rgb(5, 4, 5));
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(true);
        s.setLoadWithOverviewMode(true);
        s.setUseWideViewPort(true);
        s.setSupportZoom(false);
        web.setWebViewClient(new WebViewClient());
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
                if (fileCb != null) fileCb.onReceiveValue(null);
                fileCb = cb;
                Intent i = new Intent(Intent.ACTION_GET_CONTENT);
                i.addCategory(Intent.CATEGORY_OPENABLE);
                i.setType("image/*");
                try {
                    startActivityForResult(Intent.createChooser(i, "Rasm tanlang"), PICK_IMAGE);
                } catch (Exception e) {
                    fileCb = null;
                    return false;
                }
                return true;
            }
        });
        web.addJavascriptInterface(new Bridge(), "NativeTTS");
        setContentView(web);
        immersive();
        initTts(null);
        new Thread(() -> {
            try { gapi = Gapiring.Companion.create(getApplicationContext(), 2); gapiState = "uz"; }
            catch (Throwable t) { gapiState = "none"; }
        }, "gapiring-init").start();
        if (state != null) web.restoreState(state);
        else web.loadUrl("file:///android_asset/index.html");
    }

    /* ---------- Text to speech: prefers an Uzbek voice (e.g. RHVoice) ---------- */
    private void initTts(String engine) {
        TextToSpeech.OnInitListener l = status -> {
            if (status != TextToSpeech.SUCCESS) { fallback(); return; }
            int r = tts.setLanguage(new Locale("uz", "UZ"));
            if (r < 0) r = tts.setLanguage(new Locale("uz"));
            if (r >= 0) {
                ttsState = "uz";
                tts.setOnUtteranceProgressListener(new UtteranceProgressListener() {
                    @Override public void onStart(String id) { }
                    @Override public void onDone(String id) { done(id); }
                    @Override public void onError(String id) { done(id); }
                });
            } else fallback();
        };
        tts = engine == null ? new TextToSpeech(this, l) : new TextToSpeech(this, l, engine);
    }

    private void fallback() {
        if (!triedRh) {
            triedRh = true;
            boolean has = false;
            try {
                List<TextToSpeech.EngineInfo> list = tts.getEngines();
                for (TextToSpeech.EngineInfo e : list) if (RHVOICE.equals(e.name)) has = true;
            } catch (Exception ignored) { }
            if (has) {
                try { tts.shutdown(); } catch (Exception ignored) { }
                initTts(RHVOICE);
                return;
            }
        }
        ttsState = "none";
    }

    private void done(String id) {
        final String js = "window.__ttsDone&&window.__ttsDone('" + id.replace("'", "") + "')";
        runOnUiThread(() -> web.evaluateJavascript(js, null));
    }

    private static String Gapiring_defaultManner(String role) {
        try { return uz.gapi.gapiring.Speech.INSTANCE.defaultManner(role); } catch (Throwable t) { return "calm"; }
    }

    class Bridge {
        @JavascriptInterface public String status() {
            if ("uz".equals(gapiState)) return "uz";
            if ("init".equals(gapiState)) return "init";
            return ttsState;
        }
        @JavascriptInterface public String engine() { return "uz".equals(gapiState) ? "gapiring" : ttsState; }
        // Gapiring: voice m1/f1, role narrator/emotional/..., manner by name; falls back to system TTS
        @JavascriptInterface public void speak2(String text, String voice, String role, String manner, float pitch, float rate, String id) {
            Gapiring g = gapi;
            if (g != null && "uz".equals(gapiState)) {
                try {
                    g.play(text, voice, role, manner, 0, "normal", false, false, () -> { done(id); return Unit.INSTANCE; });
                    return;
                } catch (Throwable t) {
                    try { g.play(text, voice, role, Gapiring_defaultManner(role), 0, "normal", false, false, () -> { done(id); return Unit.INSTANCE; }); return; } catch (Throwable ignored) { }
                }
            }
            speak(text, pitch, rate, id, false);
        }
        @JavascriptInterface public void speak(String text, float pitch, float rate, String id, boolean flush) {
            if (tts == null || !"uz".equals(ttsState)) { done(id); return; }
            tts.setPitch(pitch);
            tts.setSpeechRate(rate);
            tts.speak(text, flush ? TextToSpeech.QUEUE_FLUSH : TextToSpeech.QUEUE_ADD, new Bundle(), id);
        }
        @JavascriptInterface public void stop() { if (tts != null) tts.stop(); Gapiring g = gapi; if (g != null) try { g.stop(); } catch (Throwable ignored) { } }
        @JavascriptInterface public void retry() { triedRh = false; ttsState = "init"; try { tts.shutdown(); } catch (Exception ignored) { } runOnUiThread(() -> initTts(null)); }
        @JavascriptInterface public void openTtsSettings() {
            runOnUiThread(() -> {
                try { startActivity(new Intent("com.android.settings.TTS_SETTINGS")); }
                catch (Exception e) { try { startActivity(new Intent(android.provider.Settings.ACTION_SETTINGS)); } catch (Exception ignored) { } }
            });
        }
        @JavascriptInterface public void openRhvoice() {
            runOnUiThread(() -> {
                try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse("market://details?id=" + RHVOICE))); }
                catch (Exception e) { try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse("https://play.google.com/store/apps/details?id=" + RHVOICE))); } catch (Exception ignored) { } }
            });
        }
    }

    @Override
    protected void onActivityResult(int req, int res, Intent data) {
        super.onActivityResult(req, res, data);
        if (req == PICK_IMAGE && fileCb != null) {
            Uri[] r = null;
            if (res == RESULT_OK && data != null && data.getData() != null) r = new Uri[]{data.getData()};
            fileCb.onReceiveValue(r);
            fileCb = null;
        }
    }

    private void immersive() {
        getWindow().getDecorView().setSystemUiVisibility(
            View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
            | View.SYSTEM_UI_FLAG_FULLSCREEN
            | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
            | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
            | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
            | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN);
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) immersive();
    }

    @Override
    protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        web.saveState(out);
    }

    @Override
    protected void onPause() { super.onPause(); web.onPause(); if (tts != null) tts.stop(); Gapiring g = gapi; if (g != null) try { g.stop(); } catch (Throwable ignored) { } }

    @Override
    protected void onResume() { super.onResume(); web.onResume(); immersive(); }

    @Override
    protected void onDestroy() { if (tts != null) tts.shutdown(); Gapiring g = gapi; if (g != null) try { g.close(); } catch (Throwable ignored) { } super.onDestroy(); }

    @Override
    public void onBackPressed() {
        new AlertDialog.Builder(this)
            .setTitle("Mafia 3D")
            .setMessage("Oʻyindan chiqasizmi?")
            .setPositiveButton("Ha, chiqish", (d, i) -> finish())
            .setNegativeButton("Yoʻq", null)
            .show();
    }
}
