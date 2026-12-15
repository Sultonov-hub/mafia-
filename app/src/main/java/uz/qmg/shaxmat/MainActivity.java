package uz.qmg.shaxmat;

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
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import android.media.AudioAttributes;
import android.media.AudioFormat;
import android.media.AudioTrack;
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
    private BtLink bt;
    private volatile String gapiState = "init";
    // Gapiring pipeline: one thread synthesizes (also ahead of time), another plays — so the next line is ready when the current one ends
    private final ExecutorService synthQ = Executors.newSingleThreadExecutor();
    private final ExecutorService playQ = Executors.newSingleThreadExecutor();
    private final HashMap<String, Clip> clips = new HashMap<>();
    private volatile int playToken = 0;
    private volatile AudioTrack track;
    private volatile Clip curClip;

    static final class Clip {
        final ArrayList<float[]> parts = new ArrayList<>();
        boolean finished; volatile boolean cancel;
        synchronized void add(float[] a) { parts.add(a); notifyAll(); }
        synchronized void finish() { finished = true; notifyAll(); }
        // wait until the whole line is synthesized, so it plays without stops in the middle
        synchronized void waitFinished(long ms) throws InterruptedException {
            long until = System.currentTimeMillis() + ms;
            while (!finished && !cancel) { long w = until - System.currentTimeMillis(); if (w <= 0) return; wait(Math.min(w, 200)); }
        }
        synchronized float[] get(int i) throws InterruptedException {
            long until = System.currentTimeMillis() + 60000;
            while (i >= parts.size() && !finished && !cancel) { long w = until - System.currentTimeMillis(); if (w <= 0) return null; wait(Math.min(w, 500)); }
            return i < parts.size() ? parts.get(i) : null;
        }
    }
    private static List<String> sentences(String t) {
        ArrayList<String> out = new ArrayList<>(); StringBuilder cur = new StringBuilder();
        for (String s : t.split("(?<=[.!?…])\\s+")) {
            if (cur.length() > 0) cur.append(' ');
            cur.append(s);
            if (cur.length() >= 30) { out.add(cur.toString()); cur.setLength(0); }
        }
        if (cur.length() > 0) { if (!out.isEmpty() && cur.length() < 12) out.set(out.size() - 1, out.get(out.size() - 1) + " " + cur); else out.add(cur.toString()); }
        return out;
    }
    private float[] synth(Gapiring g, String s, String voice, String role, String manner) {
        String m = manner == null || manner.isEmpty() ? null : manner;
        // try the asked manner, then the role's own default, then a safe one — never stay silent
        String[] tries = { m, Gapiring_defaultManner(role), "friendly", null };
        for (String mm : tries) {
            try { float[] a = g.speak(s, voice, role, mm, 1, null, false, false); if (a != null && a.length > 0) return a; }
            catch (Throwable ignored) { }
        }
        try { return g.speak(s, voice, "emotional", "calm", 1, null, false, false); } catch (Throwable t) { return null; }
    }
    private Clip clipFor(String text, String voice, String role, String manner) {
        String key = voice + "|" + role + "|" + manner + "|" + text;
        synchronized (clips) {
            Clip c = clips.remove(key);
            if (c != null && !c.cancel) return c;
        }
        return startClip(key, text, voice, role, manner, false);
    }
    private Clip startClip(String key, String text, String voice, String role, String manner, boolean store) {
        final Clip c = new Clip();
        if (store) synchronized (clips) { if (clips.containsKey(key)) return clips.get(key); if (clips.size() > 12) clips.clear(); clips.put(key, c); }
        final Gapiring g = gapi;
        synthQ.execute(() -> {
            try { for (String s : sentences(text)) { if (c.cancel || g == null) break; float[] a = synth(g, s, voice, role, manner); if (a != null) c.add(a); } }
            finally { c.finish(); }
        });
        return c;
    }
    private void playClip(final Clip c, final String id) {
        final int tok = ++playToken;
        Clip old = curClip; if (old != null && old != c) old.cancel = true; curClip = c;
        playQ.execute(() -> {
            AudioTrack t = null;
            try {
                Gapiring g = gapi; int sr = g != null ? g.getSampleRate() : 24000;
                c.waitFinished(7000);
                if (tok != playToken) return;
                int min = AudioTrack.getMinBufferSize(sr, AudioFormat.CHANNEL_OUT_MONO, AudioFormat.ENCODING_PCM_FLOAT);
                t = new AudioTrack.Builder()
                        .setAudioAttributes(new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_GAME).setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build())
                        .setAudioFormat(new AudioFormat.Builder().setEncoding(AudioFormat.ENCODING_PCM_FLOAT).setSampleRate(sr).setChannelMask(AudioFormat.CHANNEL_OUT_MONO).build())
                        .setBufferSizeInBytes(Math.max(min, sr * 4 / 2)).setTransferMode(AudioTrack.MODE_STREAM).build();
                track = t; t.play(); started(id);
                long frames = 0;
                for (int i = 0; ; i++) {
                    if (tok != playToken) break;
                    float[] a = c.get(i); if (a == null) break;
                    for (int off = 0; off < a.length && tok == playToken; ) { int n = Math.min(4096, a.length - off); int w = t.write(a, off, n, AudioTrack.WRITE_NON_BLOCKING); if (w < 0) break; if (w == 0) { Thread.sleep(15); continue; } off += w; frames += w; }
                    float[] gap = new float[sr / 8];
                    for (int off = 0; off < gap.length && tok == playToken; ) { int w = t.write(gap, off, gap.length - off, AudioTrack.WRITE_NON_BLOCKING); if (w < 0) break; if (w == 0) { Thread.sleep(15); continue; } off += w; frames += w; }
                }
                // pad with silence so short clips pass the start threshold and the play head reaches the end
                float[] pad = new float[Math.max(1024, t.getBufferSizeInFrames())];
                for (int off = 0; off < pad.length && tok == playToken; ) { int w = t.write(pad, off, pad.length - off, AudioTrack.WRITE_NON_BLOCKING); if (w < 0) break; if (w == 0) { Thread.sleep(15); continue; } off += w; }
                long guard = System.currentTimeMillis() + frames * 1000L / sr + 3000;
                while (tok == playToken && (t.getPlaybackHeadPosition() & 0xffffffffL) < frames && System.currentTimeMillis() < guard) Thread.sleep(25);
            } catch (Throwable ignored) {
            } finally {
                if (t != null) { try { t.stop(); } catch (Throwable ignored) { } try { t.release(); } catch (Throwable ignored) { } }
                if (track == t) track = null;
                done(id);
            }
        });
    }
    private void stopGapi() {
        playToken++;
        Clip old = curClip; if (old != null) old.cancel = true;
        synchronized (clips) { for (Clip c : clips.values()) c.cancel = true; clips.clear(); }
        AudioTrack t = track; if (t != null) { try { t.pause(); t.flush(); } catch (Throwable ignored) { } }
    }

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
        bt = new BtLink(this, web);
        web.addJavascriptInterface(bt, "NativeBT");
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

    private void started(String id) {
        final String js = "window.__ttsStart&&window.__ttsStart('" + id.replace("'", "") + "')";
        runOnUiThread(() -> web.evaluateJavascript(js, null));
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
                AudioTrack t = track; playToken++; if (t != null) { try { t.pause(); t.flush(); } catch (Throwable ignored) { } }
                playClip(clipFor(text, voice, role, manner), id);
                return;
            }
            speak(text, pitch, rate, id, false);
        }
        // synthesize a line in advance while another one is still playing
        @JavascriptInterface public void prefetch(String text, String voice, String role, String manner) {
            if (gapi == null || !"uz".equals(gapiState)) return;
            startClip(voice + "|" + role + "|" + manner + "|" + text, text, voice, role, manner, true);
        }
        @JavascriptInterface public void speak(String text, float pitch, float rate, String id, boolean flush) {
            if (tts == null || !"uz".equals(ttsState)) { done(id); return; }
            tts.setPitch(pitch);
            tts.setSpeechRate(rate);
            tts.speak(text, flush ? TextToSpeech.QUEUE_FLUSH : TextToSpeech.QUEUE_ADD, new Bundle(), id);
        }
        @JavascriptInterface public void stop() { if (tts != null) tts.stop(); stopGapi(); }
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
        if (req == BtLink.REQ_ENABLE && bt != null) { bt.onEnable(res == RESULT_OK); return; }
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
    protected void onPause() { super.onPause(); web.onPause(); if (tts != null) tts.stop(); stopGapi(); }

    @Override
    protected void onResume() { super.onResume(); web.onResume(); immersive(); }

    @Override
    public void onRequestPermissionsResult(int req, String[] perms, int[] res) {
        super.onRequestPermissionsResult(req, perms, res);
        if (req == BtLink.REQ_PERM && bt != null) bt.onPerm(res.length > 0 && res[0] == android.content.pm.PackageManager.PERMISSION_GRANTED);
    }
    @Override
    protected void onDestroy() { if (bt != null) bt.close(); if (tts != null) tts.shutdown(); stopGapi(); synthQ.shutdownNow(); playQ.shutdownNow(); Gapiring g = gapi; if (g != null) try { g.close(); } catch (Throwable ignored) { } super.onDestroy(); }

    @Override
    public void onBackPressed() {
        // let the game close its own windows first (news, settings, pause...)
        web.evaluateJavascript("window.__back ? String(window.__back()) : 'false'", v -> {
            if ("\"true\"".equals(v) || "true".equals(v)) return;
            new AlertDialog.Builder(this)
                .setTitle("Shaxmat 3D")
                .setMessage("Oʻyindan chiqasizmi?")
                .setPositiveButton("Ha, chiqish", (d, i) -> finish())
                .setNegativeButton("Yoʻq", null)
                .show();
        });
    }
}
