package uz.orion.speaking;

import android.Manifest;
import android.app.Activity;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.res.AssetFileDescriptor;
import android.content.res.AssetManager;
import android.graphics.Color;
import android.media.AudioFormat;
import android.media.AudioManager;
import android.media.AudioRecord;
import android.media.MediaCodec;
import android.media.MediaCodecInfo;
import android.media.MediaFormat;
import android.media.MediaPlayer;
import android.media.MediaRecorder;
import android.media.ToneGenerator;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.util.Base64;
import android.view.Window;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.ByteBuffer;
import java.util.Iterator;
import java.util.Locale;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.json.JSONObject;

/** Speaking Ustoz: dars oqimi assets ichida (JS), bu yerda tayyor ovozlar, mikrofon va telefon ichidagi quloq (Vosk). */
public class MainActivity extends Activity {
    private static final int MIC = 7, RATE = 16000;
    private static final String EAR = "model-en", EAR_VER = "vosk-model-small-en-us-0.15";
    private WebView web;
    private final Handler ui = new Handler(Looper.getMainLooper());
    private volatile int sayTok = 0;
    private TextToSpeech tts; private volatile String en = "idle";
    private MediaPlayer player;
    private volatile Ear ear; private Ear asked;
    private volatile org.vosk.Model model; private volatile String earState = "preparing";

    private void js(final String code) {
        ui.post(new Runnable() { @Override public void run() { if (web != null) web.evaluateJavascript("try{" + code + "}catch(e){console.error(e)}", null); } });
    }
    private static String q(String s) { return s == null ? "null" : JSONObject.quote(s).replace("\u2028", "\\u2028").replace("\u2029", "\\u2029"); }
    private File media() { File d = new File(getFilesDir(), "media"); d.mkdirs(); return d; }

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        Window w = getWindow(); setVolumeControlStream(AudioManager.STREAM_MUSIC);
        w.setStatusBarColor(Color.rgb(22, 42, 99)); w.setNavigationBarColor(Color.rgb(22, 42, 99));
        web = new WebView(this); web.setBackgroundColor(Color.rgb(22, 42, 99));
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true); s.setTextZoom(100);
        web.setWebChromeClient(new WebChromeClient());
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) { return !String.valueOf(r.getUrl()).startsWith("file:///android_asset/"); }
        });
        web.addJavascriptInterface(new Bridge(), "Android");
        if (Build.VERSION.SDK_INT >= 30) w.setDecorFitsSystemWindows(true);
        setContentView(web);
        web.loadUrl("file:///android_asset/index.html");
        new Thread(new Runnable() { @Override public void run() {
            File[] old = media().listFiles(); if (old != null) for (File x : old) x.delete();
            loadEar();
        } }).start();
    }

    // ---------------------------------------------------------------- quloq: birinchi ochilishda model ilovadan ko'chiriladi
    private void loadEar() {
        try {
            File dir = new File(getFilesDir(), EAR), mark = new File(dir, ".ok"); String have = "";
            if (mark.exists()) try (FileInputStream in = new FileInputStream(mark)) { have = new String(readAll(in), "UTF-8"); }
            if (!EAR_VER.equals(have)) { wipe(dir); copy(getAssets(), EAR, dir); try (FileOutputStream o = new FileOutputStream(mark)) { o.write(EAR_VER.getBytes("UTF-8")); } }
            org.vosk.LibVosk.setLogLevel(org.vosk.LogLevel.WARNINGS);
            model = new org.vosk.Model(dir.getAbsolutePath()); earState = "ready";
        } catch (Throwable t) { earState = "error"; }
        js("UI.onEar(" + q(earState) + ")");
    }
    private static void wipe(File f) { File[] k = f.listFiles(); if (k != null) for (File x : k) wipe(x); f.delete(); }
    private static void copy(AssetManager am, String path, File to) throws Exception {
        String[] l = am.list(path);
        if (l == null || l.length == 0) { to.getParentFile().mkdirs(); try (InputStream in = am.open(path); FileOutputStream o = new FileOutputStream(to)) { byte[] b = new byte[65536]; int n; while ((n = in.read(b)) > 0) o.write(b, 0, n); } return; }
        to.mkdirs(); for (String n : l) copy(am, path + "/" + n, new File(to, n));
    }

    @Override public void onRequestPermissionsResult(int code, String[] p, int[] r) {
        if (code != MIC) return; Ear e = asked; asked = null;
        if (r.length > 0 && r[0] == PackageManager.PERMISSION_GRANTED) { if (e != null) begin(e); } else js("Flow.onHeard({err:'mic'})");
    }
    @Override protected void onPause() { super.onPause(); if (asked == null) js("UI.onPause()"); /* ruxsat oynasi darsni to'xtatmasin */ }
    @Override protected void onDestroy() { Ear e = ear; if (e != null) e.cancel = true; if (tts != null) tts.shutdown(); if (player != null) try { player.release(); } catch (Exception ignored) { } web = null; super.onDestroy(); }
    @Override public void onBackPressed() {
        web.evaluateJavascript("(function(){try{return UI.back()}catch(e){return false}})()", new android.webkit.ValueCallback<String>() {
            @Override public void onReceiveValue(String v) { if (!"true".equals(v)) moveTaskToBack(true); } });
    }

    private void begin(Ear e) { Ear o = ear; if (o != null) o.cancel = true; ear = e; e.start(); }
    private class Ear extends Thread {
        final String grammar; final int max, quietMs, nothingMs; final boolean aac; volatile boolean stop, cancel;
        Ear(String g, int m, int qm, int nm, boolean a) { grammar = g; max = m; quietMs = qm; nothingMs = nm; aac = a; }
        private String text(String j, String k) { try { return new JSONObject(j).optString(k, "").trim(); } catch (Exception e) { return ""; } }
        @Override public void run() {
            AudioRecord r = null; org.vosk.Recognizer v = null; Aac o = null; String said = "", name = null, err = null; double spoke = 0;
            try {
                if (aac) { name = "rec_" + System.currentTimeMillis() + ".aac"; o = new Aac(new File(media(), name)); }
                else {
                    while (model == null && "preparing".equals(earState) && !cancel) Thread.sleep(120);
                    if (cancel) return; if (model == null) { err = "ear"; return; }
                    v = grammar.length() > 0 ? new org.vosk.Recognizer(model, (float) RATE, grammar) : new org.vosk.Recognizer(model, (float) RATE);
                }
                int min = AudioRecord.getMinBufferSize(RATE, AudioFormat.CHANNEL_IN_MONO, AudioFormat.ENCODING_PCM_16BIT);
                r = new AudioRecord(MediaRecorder.AudioSource.VOICE_RECOGNITION, RATE, AudioFormat.CHANNEL_IN_MONO, AudioFormat.ENCODING_PCM_16BIT, Math.max(min, RATE * 2));
                if (r.getState() != AudioRecord.STATE_INITIALIZED) { err = "mic"; return; }
                r.startRecording(); js("UI.onOpen()");
                byte[] b = new byte[3200]; double noise = 250; int loud = 0; long t0 = System.currentTimeMillis(), lastLoud = t0; boolean speech = false;
                while (!stop && !cancel) {
                    long now = System.currentTimeMillis(); if (now - t0 > max * 1000L) break;
                    int n = r.read(b, 0, b.length); if (n < 0) throw new Exception("mic"); if (n == 0) continue;
                    long sum = 0; for (int i = 0; i + 1 < n; i += 2) { int x = (short) ((b[i] & 255) | (b[i + 1] << 8)); sum += (long) x * x; }
                    double rms = Math.sqrt(sum / Math.max(1.0, n / 2.0)), gate = Math.max(360, noise * 2.4);
                    if (rms > gate) { loud++; spoke += n / (RATE * 2.0); lastLoud = now; if (loud >= 2) speech = true; } else { noise = noise * 0.94 + Math.min(rms, 1500) * 0.06; if (!speech) loud = 0; }
                    if (o != null) o.pcm(b, n);
                    if (v != null && v.acceptWaveForm(b, n)) said = (said + " " + text(v.getResult(), "text")).trim();
                    js("UI.onLevel(" + String.format(Locale.US, "%.2f", Math.min(1, rms / 4500)) + ")");
                    if (speech ? now - lastLoud > quietMs : now - t0 > nothingMs) break;
                }
                if (v != null && !cancel) said = (said + " " + text(v.getFinalResult(), "text")).trim();
            } catch (Throwable t) { err = "mic"; }
            finally {
                if (r != null) { try { r.stop(); } catch (Exception ignored) { } r.release(); }
                if (v != null) v.close(); if (o != null) try { o.close(); } catch (Exception ignored) { }
                if (ear == this) ear = null;
                if (cancel) { if (name != null) new File(media(), name).delete(); }
                else js("Flow.onHeard({text:" + q(said.replace("[unk]", " ").replaceAll("\\s+", " ").trim()) + ",speech:" + String.format(Locale.US, "%.1f", spoke) + ",file:" + q(name) + (err == null ? "" : ",err:" + q(err)) + "})");
            }
        }
    }

    /** Suhbatdagi jonli gaplar uchun: Google ovoz dvigateli bo'lsa, o'shani, undagi eng sifatli inglizcha ovozni tanlaydi */
    private String googleTts() { try { getPackageManager().getPackageInfo("com.google.android.tts", 0); return "com.google.android.tts"; } catch (Exception e) { return null; } }
    private void bestVoice() {
        try {
            android.speech.tts.Voice best = null; int top = -1;
            for (android.speech.tts.Voice v : tts.getVoices()) {
                if (!"en".equals(v.getLocale().getLanguage()) || v.getFeatures().contains(TextToSpeech.Engine.KEY_FEATURE_NOT_INSTALLED)) continue;
                String c = v.getLocale().getCountry(); int sc = v.getQuality() + ("US".equals(c) ? 60 : "GB".equals(c) ? 30 : 0) + (v.isNetworkConnectionRequired() ? 0 : 20);
                if (sc > top) { top = sc; best = v; }
            }
            if (best != null) tts.setVoice(best);
        } catch (Exception ignored) { }
    }

    private static byte[] readAll(InputStream in) throws Exception {
        ByteArrayOutputStream o = new ByteArrayOutputStream(); byte[] b = new byte[65536]; int n; while ((n = in.read(b)) > 0) o.write(b, 0, n); return o.toByteArray();
    }
    private static final Pattern FILE = Pattern.compile("@@FILE:(rec_\\d+\\.aac)@@");

    private final java.util.concurrent.ConcurrentHashMap<String, HttpURLConnection> live = new java.util.concurrent.ConcurrentHashMap<String, HttpURLConnection>();
    private void send(HttpURLConnection c, String body) throws Exception {
        c.setDoOutput(true);
        try (OutputStream o = c.getOutputStream()) {
            Matcher m = FILE.matcher(body); int at = 0;
            while (m.find()) { o.write(body.substring(at, m.start()).getBytes("UTF-8")); try (FileInputStream f = new FileInputStream(new File(media(), m.group(1)))) { o.write(Base64.encode(readAll(f), Base64.NO_WRAP)); } at = m.end(); }
            o.write(body.substring(at).getBytes("UTF-8"));
        }
    }

    /** Ovozni 24 kbit/s AAC (ADTS) ga siqadi: WAV dan o'n barobar yengil */
    private static class Aac implements java.io.Closeable {
        private final MediaCodec k; private final FileOutputStream f; private final MediaCodec.BufferInfo bi = new MediaCodec.BufferInfo(); private long sent = 0;
        Aac(File file) throws Exception {
            f = new FileOutputStream(file); k = MediaCodec.createEncoderByType("audio/mp4a-latm");
            MediaFormat m = MediaFormat.createAudioFormat("audio/mp4a-latm", RATE, 1);
            m.setInteger(MediaFormat.KEY_AAC_PROFILE, MediaCodecInfo.CodecProfileLevel.AACObjectLC); m.setInteger(MediaFormat.KEY_BIT_RATE, 24000); m.setInteger(MediaFormat.KEY_MAX_INPUT_SIZE, 8192);
            k.configure(m, null, null, MediaCodec.CONFIGURE_FLAG_ENCODE); k.start();
        }
        void pcm(byte[] b, int n) throws Exception {
            int at = 0, idle = 0;
            while (at < n) {
                int i = k.dequeueInputBuffer(10000);
                if (i >= 0) { ByteBuffer d = k.getInputBuffer(i); d.clear(); int s = Math.min(d.remaining(), n - at); d.put(b, at, s); k.queueInputBuffer(i, 0, s, sent * 1000000L / (RATE * 2), 0); sent += s; at += s; idle = 0; }
                else if (++idle > 200) throw new Exception("aac");
                drain(0);
            }
        }
        private boolean drain(long wait) throws Exception {
            int i;
            while ((i = k.dequeueOutputBuffer(bi, wait)) != MediaCodec.INFO_TRY_AGAIN_LATER) {
                if (i < 0) continue;
                if (bi.size > 0 && (bi.flags & MediaCodec.BUFFER_FLAG_CODEC_CONFIG) == 0) {
                    byte[] d = new byte[bi.size]; ByteBuffer o = k.getOutputBuffer(i); o.position(bi.offset); o.get(d); int len = d.length + 7;
                    // ADTS: MPEG-4, LC, 16 kHz (indeks 8), mono
                    f.write(new byte[]{(byte) 0xFF, (byte) 0xF1, (byte) ((1 << 6) | (8 << 2)), (byte) ((1 << 6) | (len >> 11)), (byte) (len >> 3), (byte) (((len & 7) << 5) | 0x1F), (byte) 0xFC}); f.write(d);
                }
                k.releaseOutputBuffer(i, false); if ((bi.flags & MediaCodec.BUFFER_FLAG_END_OF_STREAM) != 0) return true;
            }
            return false;
        }
        @Override public void close() throws java.io.IOException {
            try { int i = -1; for (int t = 0; t < 100 && i < 0; t++) { i = k.dequeueInputBuffer(10000); drain(0); } if (i >= 0) { k.queueInputBuffer(i, 0, 0, sent * 1000000L / (RATE * 2), MediaCodec.BUFFER_FLAG_END_OF_STREAM); for (int t = 0; t < 100 && !drain(10000); t++) { } } k.stop(); } catch (Exception ignored) { }
            finally { k.release(); f.close(); }
        }
    }

    private class Bridge {
        @JavascriptInterface public void dataSave(String n, String j) {
            if (!n.matches("[a-z]+\\.json")) return;
            synchronized (MainActivity.this) { try { File t = new File(getFilesDir(), n + ".part"), f = new File(getFilesDir(), n); try (FileOutputStream o = new FileOutputStream(t)) { o.write(j.getBytes("UTF-8")); o.getFD().sync(); } t.renameTo(f); } catch (Exception ignored) { } }
        }
        @JavascriptInterface public String dataLoad(String n) { if (!n.matches("[a-z]+\\.json")) return ""; try (FileInputStream i = new FileInputStream(new File(getFilesDir(), n))) { return new String(readAll(i), "UTF-8"); } catch (Exception e) { return ""; } }

        /** Javobni bo'laklab o'qiydi (SSE): har bir "data:" qatori darhol ekranga boradi */
        @JavascriptInterface public void httpStream(final String id, final String url, final String headers, final String body) {
            new Thread(new Runnable() { @Override public void run() {
                HttpURLConnection c = null;
                try {
                    if (!url.startsWith("https://")) throw new Exception("https");
                    c = (HttpURLConnection) new URL(url).openConnection(); live.put(id, c); c.setConnectTimeout(9000); c.setReadTimeout(60000); c.setRequestMethod("POST"); c.setRequestProperty("Accept-Encoding", "identity");
                    JSONObject h = new JSONObject(headers); for (Iterator<String> i = h.keys(); i.hasNext(); ) { String k = i.next(); c.setRequestProperty(k, h.getString(k)); }
                    send(c, body); int code = c.getResponseCode();
                    if (code >= 400) { InputStream in = c.getErrorStream(); js("Core.Net.done(" + q(id) + "," + code + "," + q(in == null ? "" : new String(readAll(in), "UTF-8")) + ")"); return; }
                    java.io.BufferedReader r = new java.io.BufferedReader(new java.io.InputStreamReader(c.getInputStream(), "UTF-8")); String l;
                    while ((l = r.readLine()) != null) if (l.startsWith("data:")) js("Core.Net.data(" + q(id) + "," + q(l.substring(5)) + ")");
                    js("Core.Net.done(" + q(id) + ",200,'')");
                } catch (Exception e) { js("Core.Net.done(" + q(id) + ",0," + q(String.valueOf(e)) + ")"); } finally { live.remove(id); if (c != null) c.disconnect(); }
            } }).start();
        }
        @JavascriptInterface public void httpStop(final String id) { new Thread(new Runnable() { @Override public void run() { HttpURLConnection c = live.remove(id); if (c != null) c.disconnect(); } }).start(); }

        /** HTTPS so'rov; matndagi @@FILE:nom@@ o'rniga fayl base64 holida qo'yiladi */
        @JavascriptInterface public void http(final String id, final String method, final String url, final String headers, final String body) {
            new Thread(new Runnable() { @Override public void run() {
                HttpURLConnection c = null;
                try {
                    if (!url.startsWith("https://")) throw new Exception("https");
                    c = (HttpURLConnection) new URL(url).openConnection(); c.setConnectTimeout(9000); c.setReadTimeout(110000); c.setRequestMethod(method);
                    JSONObject h = new JSONObject(headers); for (Iterator<String> i = h.keys(); i.hasNext(); ) { String k = i.next(); c.setRequestProperty(k, h.getString(k)); }
                    if (body.length() > 0) {
                        send(c, body);
                    }
                    int code = c.getResponseCode(); InputStream in = code >= 400 ? c.getErrorStream() : c.getInputStream();
                    js("Core.Net.done(" + q(id) + "," + code + "," + q(in == null ? "" : new String(readAll(in), "UTF-8")) + ")");
                } catch (Exception e) { js("Core.Net.done(" + q(id) + ",0," + q(String.valueOf(e)) + ")"); } finally { if (c != null) c.disconnect(); }
            } }).start();
        }

        // ---- darslarning tayyor ovozi: assets/aud
        @JavascriptInterface public void play(final int tok, final String name, final float rate) {
            sayTok = tok; if (!name.matches("[a-z0-9]+")) { js("Flow.onSayEnd(" + tok + ")"); return; }
            ui.post(new Runnable() { @Override public void run() {
                if (sayTok != tok) return;
                try (AssetFileDescriptor d = getAssets().openFd("aud/" + name + ".m4a")) {
                    if (player != null) player.release(); final MediaPlayer m = player = new MediaPlayer();
                    m.setDataSource(d.getFileDescriptor(), d.getStartOffset(), d.getLength());
                    m.setOnCompletionListener(new MediaPlayer.OnCompletionListener() { @Override public void onCompletion(MediaPlayer x) { if (sayTok == tok) js("Flow.onSayEnd(" + tok + ")"); } });
                    m.setOnErrorListener(new MediaPlayer.OnErrorListener() { @Override public boolean onError(MediaPlayer x, int a, int b) { if (sayTok == tok) js("Flow.onSayEnd(" + tok + ")"); return true; } });
                    m.prepare(); if (rate != 1f) try { m.setPlaybackParams(m.getPlaybackParams().setSpeed(rate)); } catch (Exception ignored) { } m.start();
                } catch (Exception e) { js("Flow.onSayEnd(" + tok + ")"); }
            } });
        }
        // ---- AI suhbatidagi yangi gaplar: telefonning inglizcha ovozi
        @JavascriptInterface public void sayEn(final int tok, final String text, final float rate) {
            sayTok = tok;
            ui.post(new Runnable() { @Override public void run() {
                if (sayTok != tok) return;
                if ("preparing".equals(en)) { ui.postDelayed(this, 200); return; }
                if (tts == null || "none".equals(en)) { if (tts != null) tts.shutdown(); final Runnable again = this; en = "preparing";
                    tts = new TextToSpeech(MainActivity.this, new TextToSpeech.OnInitListener() { @Override public void onInit(final int st) { ui.post(new Runnable() { @Override public void run() {
                        int r = -2; if (st == TextToSpeech.SUCCESS && tts != null) { r = tts.setLanguage(Locale.US); if (r < 0) r = tts.setLanguage(Locale.UK); if (r >= 0) bestVoice(); }
                        if (r < 0) { en = "none"; js("UI.noTts();Flow.onSayEnd(" + tok + ")"); return; }
                        tts.setOnUtteranceProgressListener(new UtteranceProgressListener() { @Override public void onStart(String i) { } @Override public void onDone(String i) { js("Flow.onSayEnd(" + i + ")"); } @Override public void onError(String i) { js("Flow.onSayEnd(" + i + ")"); } });
                        en = "ready"; again.run(); } }); } }, googleTts());
                    return; }
                tts.setSpeechRate(rate * 0.95f); if (tts.speak(text, TextToSpeech.QUEUE_FLUSH, new Bundle(), String.valueOf(tok)) != TextToSpeech.SUCCESS) js("Flow.onSayEnd(" + tok + ")");
            } });
        }
        @JavascriptInterface public void installTts() { ui.post(new Runnable() { @Override public void run() { try { startActivity(new Intent(TextToSpeech.Engine.ACTION_INSTALL_TTS_DATA)); } catch (Exception e) { try { startActivity(new Intent("com.android.settings.TTS_SETTINGS")); } catch (Exception ignored) { } } } }); }
        @JavascriptInterface public void stopSay() { sayTok = -1; ui.post(new Runnable() { @Override public void run() { if (sayTok != -1) return; if (tts != null) tts.stop(); if (player != null) { try { player.release(); } catch (Exception ignored) { } player = null; } } }); }
        @JavascriptInterface public void beep() { ui.post(new Runnable() { @Override public void run() { try { final ToneGenerator t = new ToneGenerator(AudioManager.STREAM_MUSIC, 70); t.startTone(ToneGenerator.TONE_PROP_BEEP, 120); ui.postDelayed(new Runnable() { @Override public void run() { t.release(); } }, 350); } catch (Exception ignored) { } } }); }

        // ---- mikrofon
        @JavascriptInterface public void listen(final String grammar, final int max, final int quiet, final int nothing, final boolean aac) {
            ui.post(new Runnable() { @Override public void run() {
                Ear e = new Ear(grammar, max, quiet, nothing, aac);
                if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED) begin(e); else { asked = e; requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}, MIC); }
            } });
        }
        @JavascriptInterface public void listenStop() { Ear e = ear; if (e != null) e.stop = true; }
        @JavascriptInterface public void listenCancel() { ui.post(new Runnable() { @Override public void run() { asked = null; Ear e = ear; if (e != null) { e.cancel = true; ear = null; } } }); }
        @JavascriptInterface public String earState() { return earState; }
        @JavascriptInterface public void awake(final boolean on) { ui.post(new Runnable() { @Override public void run() {
            if (on) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            AudioManager a = (AudioManager) getSystemService(AUDIO_SERVICE); if (on) a.requestAudioFocus(null, AudioManager.STREAM_MUSIC, AudioManager.AUDIOFOCUS_GAIN_TRANSIENT); else a.abandonAudioFocus(null); } }); }
        @JavascriptInterface public void settings() { ui.post(new Runnable() { @Override public void run() { try { startActivity(new Intent(android.provider.Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + getPackageName()))); } catch (Exception ignored) { } } }); }
        @JavascriptInterface public void web(final String u) { if (u.startsWith("https://")) ui.post(new Runnable() { @Override public void run() { try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(u))); } catch (Exception ignored) { } } }); }
    }
}
