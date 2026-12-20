package uz.orion.ustoz;

import android.Manifest;
import android.app.Activity;
import android.content.ClipData;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Color;
import android.graphics.Matrix;
import android.media.AudioFormat;
import android.media.AudioManager;
import android.media.AudioRecord;
import android.media.ExifInterface;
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
import android.provider.MediaStore;
import android.provider.Settings;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.speech.tts.Voice;
import android.util.Base64;
import android.view.View;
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
import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.Iterator;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import kotlin.Unit;
import org.json.JSONArray;
import org.json.JSONObject;
import uz.gapi.gapiring.Gapiring;

/** Orion Ustoz: ekranlar assets ichida (HTML + JS), bu yerda mikrofon, kamera, ikki tilli ovoz, internet va eslatmalar. */
public class MainActivity extends Activity {
    private static final int MIC = 7, NOTE = 8, CAM = 21, GAL = 22, BOOK = 23, RATE = 16000;
    private WebView web;
    private final Handler ui = new Handler(Looper.getMainLooper());
    private volatile Gapiring gapi;
    private volatile String uz = "idle", en = "preparing";
    private volatile int sayTok = 0;
    private TextToSpeech tts;
    private final ArrayList<Voice> voices = new ArrayList<Voice>();
    private volatile Ear ear;
    private MediaPlayer player, rec;
    private boolean askAuto; private int askMax;

    private void js(final String code) {
        ui.post(new Runnable() { @Override public void run() { if (web != null) web.evaluateJavascript("try{Ustoz." + code + "}catch(e){console.error(e)}", null); } });
    }
    private static String q(String s) { return s == null ? "null" : JSONObject.quote(s).replace("\u2028", "\\u2028").replace("\u2029", "\\u2029"); }
    private File media() { File d = new File(getFilesDir(), "media"); d.mkdirs(); return d; }

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        Window w = getWindow();
        w.setStatusBarColor(Color.rgb(27, 74, 61)); w.setNavigationBarColor(Build.VERSION.SDK_INT >= 27 ? Color.WHITE : Color.BLACK);
        web = new WebView(this);
        int f = 0; if (Build.VERSION.SDK_INT >= 26) f |= View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
        web.setSystemUiVisibility(f);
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
            File[] old = media().listFiles();
            if (old != null) for (File x : old) if (System.currentTimeMillis() - x.lastModified() > 2L * 86400000L) x.delete();
        } }).start();
        startTts();
    }

    private void startTts() {
        final TextToSpeech[] me = new TextToSpeech[1];
        me[0] = tts = new TextToSpeech(this, new TextToSpeech.OnInitListener() { @Override public void onInit(int st) {
            if (st != TextToSpeech.SUCCESS) { en = "none"; js("onVoice()"); return; }
            TextToSpeech t = me[0] != null ? me[0] : tts; if (t == null) return;
            int r = t.setLanguage(Locale.UK); if (r < 0) r = t.setLanguage(Locale.US);
            voices.clear();
            try {
                Set<Voice> all = t.getVoices();
                if (all != null) for (Voice v : all) if ("en".equals(v.getLocale().getLanguage()) && !v.isNetworkConnectionRequired() && !v.getFeatures().contains(TextToSpeech.Engine.KEY_FEATURE_NOT_INSTALLED) && ("GB".equals(v.getLocale().getCountry()) || "US".equals(v.getLocale().getCountry()))) voices.add(v);
                Collections.sort(voices, new Comparator<Voice>() { @Override public int compare(Voice a, Voice b) {
                    int x = a.getLocale().getCountry().compareTo(b.getLocale().getCountry()); if (x != 0) return x;   // GB birinchi
                    x = b.getQuality() - a.getQuality(); return x != 0 ? x : a.getName().compareTo(b.getName()); } });
            } catch (Exception ignored) { }
            t.setOnUtteranceProgressListener(new UtteranceProgressListener() {
                @Override public void onStart(String id) { }
                @Override public void onDone(String id) { js("onSayEnd(" + id + ")"); }
                @Override public void onError(String id) { js("onSayEnd(" + id + ")"); }
            });
            en = r >= 0 ? "ready" : "none"; js("onVoice()");
        } });
    }

    @Override public void onRequestPermissionsResult(int code, String[] p, int[] r) {
        if (code == MIC) { if (r.length > 0 && r[0] == PackageManager.PERMISSION_GRANTED) listen(askAuto, askMax); else js("onRec(null,0,false)"); }
    }
    @Override protected void onPause() { super.onPause(); silence(); Ear e = ear; if (e != null) { e.cancel = true; js("onRec(null,0,false)"); } js("onPause()"); }
    @Override protected void onResume() { super.onResume(); if ("none".equals(en) && tts != null) { tts.shutdown(); en = "preparing"; startTts(); } js("onResume()"); }
    @Override protected void onDestroy() {
        Ear e = ear; if (e != null) e.cancel = true;
        if (tts != null) tts.shutdown(); if (gapi != null) try { gapi.close(); } catch (Throwable ignored) { }
        web = null; super.onDestroy();
    }
    @Override public void onBackPressed() {
        web.evaluateJavascript("(function(){try{return Ustoz.onBack()}catch(e){return false}})()", new android.webkit.ValueCallback<String>() {
            @Override public void onReceiveValue(String v) { if (!"true".equals(v)) moveTaskToBack(true); } });
    }
    private void silence() {
        sayTok = -1; Gapiring g = gapi; if (g != null) try { g.stop(); } catch (Throwable ignored) { }
        ui.post(new Runnable() { @Override public void run() { if (tts != null) tts.stop(); if (rec != null) { try { rec.release(); } catch (Exception ignored) { } rec = null; } if (player != null) { try { player.release(); } catch (Exception ignored) { } player = null; } } });
    }

    // ---------------------------------------------------------------- mikrofon -> WAV
    private void listen(boolean auto, int max) { Ear o = ear; if (o != null) o.cancel = true; Ear e = new Ear(auto, max); ear = e; e.start(); }
    private class Ear extends Thread {
        final boolean auto; final int max; volatile boolean stop, cancel;
        Ear(boolean a, int m) { auto = a; max = m; }
        @Override public void run() {
            String name = "rec_" + System.currentTimeMillis() + ".aac"; File f = new File(media(), name);
            AudioRecord r = null; long bytes = 0; boolean speech = false, ok = false;
            try (Aac o = new Aac(f)) {
                int min = AudioRecord.getMinBufferSize(RATE, AudioFormat.CHANNEL_IN_MONO, AudioFormat.ENCODING_PCM_16BIT);
                r = new AudioRecord(MediaRecorder.AudioSource.VOICE_RECOGNITION, RATE, AudioFormat.CHANNEL_IN_MONO, AudioFormat.ENCODING_PCM_16BIT, Math.max(min, RATE * 2));
                r.startRecording();
                byte[] buf = new byte[3200]; double noise = 250; int loud = 0, quiet = 0, n; long t0 = System.currentTimeMillis();
                while (!stop && !cancel && System.currentTimeMillis() - t0 < max * 1000L) {
                    n = r.read(buf, 0, buf.length); if (n < 0) throw new Exception("mic " + n); if (n == 0) continue;
                    o.pcm(buf, n); bytes += n;
                    long sum = 0; for (int i = 0; i + 1 < n; i += 2) { int v = (short) ((buf[i] & 255) | (buf[i + 1] << 8)); sum += (long) v * v; }
                    double rms = Math.sqrt(sum / Math.max(1.0, n / 2.0)), gate = Math.max(380, noise * 2.6);
                    if (rms > gate) { loud++; quiet = 0; if (loud >= 3) speech = true; } else { noise = noise * 0.95 + Math.min(rms, 1500) * 0.05; quiet++; if (quiet > 3 && !speech) loud = 0; }
                    js("onLevel(" + String.format(Locale.US, "%.2f", Math.min(1, rms / 5000)) + ")");
                    if (auto && speech && quiet > 20) break;                      // gapdan keyin 2 soniya jimlik
                    if (auto && !speech && System.currentTimeMillis() - t0 > 12000) break;
                }
                ok = true;
            } catch (Exception ignored) { } finally { if (r != null) { try { r.stop(); } catch (Exception ignored) { } r.release(); } }
            if (ear == this) ear = null;
            if (cancel) { f.delete(); return; }
            js("onRec(" + (ok ? q(name) : "null") + "," + String.format(Locale.US, "%.1f", bytes / (RATE * 2.0)) + "," + speech + ")");
        }
    }

    // ---------------------------------------------------------------- kamera va galereya
    @Override protected void onActivityResult(int req, int res, final Intent data) {
        if (req == BOOK) { addBook(res == RESULT_OK && data != null ? data.getData() : null); return; }
        if (req != CAM && req != GAL) return;
        final Uri u = req == CAM ? PhotoProvider.URI : data == null ? null : data.getData();
        if (res != RESULT_OK || u == null) { js("onPhoto(null,null)"); return; }
        new Thread(new Runnable() { @Override public void run() {
            try {
                BitmapFactory.Options o = new BitmapFactory.Options(); o.inJustDecodeBounds = true;
                try (InputStream in = getContentResolver().openInputStream(u)) { BitmapFactory.decodeStream(in, null, o); }
                int big = Math.max(o.outWidth, o.outHeight), k = 1; while (big / (k * 2) >= 1500) k *= 2;
                o = new BitmapFactory.Options(); o.inSampleSize = k; Bitmap b;
                try (InputStream in = getContentResolver().openInputStream(u)) { b = BitmapFactory.decodeStream(in, null, o); }
                int rot = 0; try (InputStream in = getContentResolver().openInputStream(u)) { int x = new ExifInterface(in).getAttributeInt(ExifInterface.TAG_ORIENTATION, 1); rot = x == 6 ? 90 : x == 3 ? 180 : x == 8 ? 270 : 0; } catch (Exception ignored) { }
                Matrix m = new Matrix(); float z = Math.min(1f, 1500f / Math.max(b.getWidth(), b.getHeight())); m.postScale(z, z); m.postRotate(rot);
                b = Bitmap.createBitmap(b, 0, 0, b.getWidth(), b.getHeight(), m, true);
                String name = "photo_" + System.currentTimeMillis() + ".jpg";
                try (FileOutputStream f = new FileOutputStream(new File(media(), name))) { b.compress(Bitmap.CompressFormat.JPEG, 74, f); }
                float t = 240f / Math.max(b.getWidth(), b.getHeight()); ByteArrayOutputStream th = new ByteArrayOutputStream();
                Bitmap.createScaledBitmap(b, Math.max(1, (int) (b.getWidth() * t)), Math.max(1, (int) (b.getHeight() * t)), true).compress(Bitmap.CompressFormat.JPEG, 70, th);
                js("onPhoto(" + q(name) + "," + q("data:image/jpeg;base64," + Base64.encodeToString(th.toByteArray(), Base64.NO_WRAP)) + ")");
            } catch (Throwable e) { js("onPhoto(null,null)"); }
        } }).start();
    }

    // ---------------------------------------------------------------- o'quvchining PDF kitoblari (faqat ilovaning ichki xotirasida)
    private File book(String id) { File d = new File(getFilesDir(), "books"); d.mkdirs(); return new File(d, id + ".pdf"); }
    private void addBook(final Uri u) {
        if (u == null) { js("onBook(null,null,0,null)"); return; }
        new Thread(new Runnable() { @Override public void run() {
            String id = "k" + System.currentTimeMillis(), name = "Kitob", err = "bad"; File f = book(id); int n = 0;
            try (android.database.Cursor c = getContentResolver().query(u, new String[]{android.provider.OpenableColumns.DISPLAY_NAME}, null, null, null)) { if (c != null && c.moveToFirst() && c.getString(0) != null) name = c.getString(0); } catch (Exception ignored) { }
            try {
                try (InputStream in = getContentResolver().openInputStream(u); FileOutputStream o = new FileOutputStream(f)) { byte[] b = new byte[65536]; int k; long all = 0; while ((k = in.read(b)) > 0) { o.write(b, 0, k); all += k; if (all > 150L * 1024 * 1024) { err = "big"; throw new Exception("big"); } } }
                try (android.os.ParcelFileDescriptor d = android.os.ParcelFileDescriptor.open(f, android.os.ParcelFileDescriptor.MODE_READ_ONLY); android.graphics.pdf.PdfRenderer r = new android.graphics.pdf.PdfRenderer(d)) { n = r.getPageCount(); }
                if (n < 1) throw new Exception("empty");
                js("onBook(" + q(id) + "," + q(name) + "," + n + ",null)");
            } catch (SecurityException e) { f.delete(); js("onBook(null,null,0,'lock')"); } catch (Throwable e) { f.delete(); js("onBook(null,null,0," + q(err) + ")"); }
        } }).start();
    }
    private final Object pdf = new Object();   // PdfRenderer bir vaqtda bitta betni ochadi

    private static byte[] readAll(InputStream in) throws Exception {
        ByteArrayOutputStream o = new ByteArrayOutputStream(); byte[] b = new byte[65536]; int n; while ((n = in.read(b)) > 0) o.write(b, 0, n); return o.toByteArray();
    }
    private static final Pattern FILE = Pattern.compile("@@FILE:((?:rec|photo)_\\d+\\.(?:aac|jpg))@@");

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
                    if (code >= 400) { InputStream in = c.getErrorStream(); js("onHttp(" + q(id) + "," + code + "," + q(in == null ? "" : new String(readAll(in), "UTF-8")) + ")"); return; }
                    java.io.BufferedReader r = new java.io.BufferedReader(new java.io.InputStreamReader(c.getInputStream(), "UTF-8")); String l;
                    while ((l = r.readLine()) != null) if (l.startsWith("data:")) js("onData(" + q(id) + "," + q(l.substring(5)) + ")");
                    js("onHttp(" + q(id) + ",200,'')");
                } catch (Exception e) { js("onHttp(" + q(id) + ",0," + q(String.valueOf(e)) + ")"); } finally { live.remove(id); if (c != null) c.disconnect(); }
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
                    js("onHttp(" + q(id) + "," + code + "," + q(in == null ? "" : new String(readAll(in), "UTF-8")) + ")");
                } catch (Exception e) { js("onHttp(" + q(id) + ",0," + q(String.valueOf(e)) + ")"); } finally { if (c != null) c.disconnect(); }
            } }).start();
        }

        // ---- ovoz: darslar ovozi assets/aud ichida tayyor, kuchsiz telefonda ham darhol chiqadi
        @JavascriptInterface public void playAsset(final int tok, final String name, final float rate) {
            sayTok = tok; if (!name.matches("[A-Za-z0-9_]+")) { js("onSayEnd(" + tok + ")"); return; }
            ui.post(new Runnable() { @Override public void run() {
                if (sayTok != tok) return;
                try (android.content.res.AssetFileDescriptor d = getAssets().openFd("aud/" + name + ".m4a")) {
                    if (rec != null) rec.release(); final MediaPlayer m = rec = new MediaPlayer();
                    m.setDataSource(d.getFileDescriptor(), d.getStartOffset(), d.getLength());
                    m.setOnCompletionListener(new MediaPlayer.OnCompletionListener() { @Override public void onCompletion(MediaPlayer x) { if (sayTok == tok) js("onSayEnd(" + tok + ")"); } });
                    m.setOnErrorListener(new MediaPlayer.OnErrorListener() { @Override public boolean onError(MediaPlayer x, int a, int b) { if (sayTok == tok) js("onSayEnd(" + tok + ")"); return true; } });
                    m.prepare(); if (rate != 1f) try { m.setPlaybackParams(m.getPlaybackParams().setSpeed(rate)); } catch (Exception ignored) { } m.start();
                } catch (Exception e) { js("onSayEnd(" + tok + ")"); }
            } });
        }
        /** Jonli o'zbek ovozi og'ir model: faqat AI suhbatida, birinchi kerak bo'lganda yuklanadi */
        @JavascriptInterface public synchronized void prepUz() {
            if (!"idle".equals(uz)) return; uz = "preparing";
            new Thread(new Runnable() { @Override public void run() {
                try { gapi = Gapiring.Companion.create(getApplicationContext(), Math.max(1, Math.min(4, Runtime.getRuntime().availableProcessors() / 2))); uz = "ready"; } catch (Throwable t) { uz = "error"; }
                js("onVoice()");
            } }).start();
        }
        @JavascriptInterface public boolean weak() {
            android.app.ActivityManager a = (android.app.ActivityManager) getSystemService(ACTIVITY_SERVICE); android.app.ActivityManager.MemoryInfo i = new android.app.ActivityManager.MemoryInfo(); a.getMemoryInfo(i);
            return a.isLowRamDevice() || i.totalMem < 2500L * 1024 * 1024 || Runtime.getRuntime().availableProcessors() < 6;
        }
        @JavascriptInterface public String uzState() { return uz; }
        @JavascriptInterface public String enState() { return en; }
        @JavascriptInterface public void sayUz(final int tok, final String text, final String voice, final String role, final String manner) {
            final Gapiring g = gapi; sayTok = tok; if (g == null) { js("onSayEnd(" + tok + ")"); return; }
            final kotlin.jvm.functions.Function0<Unit> end = new kotlin.jvm.functions.Function0<Unit>() { @Override public Unit invoke() { if (sayTok == tok) js("onSayEnd(" + tok + ")"); return Unit.INSTANCE; } };
            try { g.play(text, voice, role, manner, 1, null, false, false, end); }
            catch (Throwable t) { try { g.play(text, voice, role, null, 1, null, false, false, end); } catch (Throwable t2) { js("onSayEnd(" + tok + ")"); } }
        }
        @JavascriptInterface public void sayEn(final int tok, final String text, final float rate, final int who) {
            sayTok = tok;
            ui.post(new Runnable() { @Override public void run() {
                if (sayTok != tok) return;
                if (!"ready".equals(en)) { js("onSayEnd(" + tok + ")"); return; }
                boolean many = voices.size() > 1;
                try { if (!voices.isEmpty()) tts.setVoice(voices.get(who % voices.size())); } catch (Exception ignored) { }
                tts.setPitch(new float[]{1f, many ? 1.06f : 1.3f, many ? 0.94f : 0.8f, many ? 1f : 1.15f}[who % 4]); tts.setSpeechRate(rate * 0.93f);
                if (tts.speak(text, TextToSpeech.QUEUE_FLUSH, new Bundle(), String.valueOf(tok)) != TextToSpeech.SUCCESS) js("onSayEnd(" + tok + ")");
            } });
        }
        @JavascriptInterface public void stopSay() { silence(); }
        @JavascriptInterface public void installEn() { ui.post(new Runnable() { @Override public void run() { try { startActivity(new Intent(TextToSpeech.Engine.ACTION_INSTALL_TTS_DATA)); } catch (Exception e) { try { startActivity(new Intent("com.android.settings.TTS_SETTINGS")); } catch (Exception ignored) { } } } }); }
        @JavascriptInterface public void beep() { try { final ToneGenerator t = new ToneGenerator(AudioManager.STREAM_MUSIC, 80); t.startTone(ToneGenerator.TONE_PROP_BEEP, 180); ui.postDelayed(new Runnable() { @Override public void run() { t.release(); } }, 400); } catch (Exception ignored) { } }

        // ---- mikrofon
        @JavascriptInterface public void recStart(final boolean auto, final int max) {
            ui.post(new Runnable() { @Override public void run() {
                if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) { askAuto = auto; askMax = max; requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}, MIC); }
                else listen(auto, max);
            } });
        }
        @JavascriptInterface public void recStop() { Ear e = ear; if (e != null) e.stop = true; }
        @JavascriptInterface public void recCancel() { Ear e = ear; if (e != null) { e.cancel = true; ear = null; } }
        @JavascriptInterface public void playRec(final String n) {
            if (!n.matches("rec_\\d+\\.aac")) return;
            ui.post(new Runnable() { @Override public void run() { try { if (player != null) player.release(); player = new MediaPlayer(); player.setDataSource(new File(media(), n).getPath()); player.prepare(); player.start(); } catch (Exception ignored) { } } });
        }

        // ---- kamera
        @JavascriptInterface public void photo(final boolean camera) {
            ui.post(new Runnable() { @Override public void run() {
                try {
                    if (camera) {
                        PhotoProvider.file(MainActivity.this).delete(); PhotoProvider.file(MainActivity.this).createNewFile();
                        Intent i = new Intent(MediaStore.ACTION_IMAGE_CAPTURE).putExtra(MediaStore.EXTRA_OUTPUT, PhotoProvider.URI).addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION | Intent.FLAG_GRANT_READ_URI_PERMISSION);
                        i.setClipData(ClipData.newRawUri("", PhotoProvider.URI)); startActivityForResult(i, CAM);
                    } else startActivityForResult(new Intent(Intent.ACTION_GET_CONTENT).setType("image/*").addCategory(Intent.CATEGORY_OPENABLE), GAL);
                } catch (Exception e) { js("onPhoto(null,null)"); }
            } });
        }

        // ---- kitoblar
        @JavascriptInterface public void pickBook() { ui.post(new Runnable() { @Override public void run() { try { startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT).setType("application/pdf").addCategory(Intent.CATEGORY_OPENABLE), BOOK); } catch (Exception e) { js("onBook(null,null,0,'bad')"); } } }); }
        @JavascriptInterface public void delBook(String id) { if (id.matches("k\\d+")) book(id).delete(); }
        @JavascriptInterface public void bookPage(final String id, final int p) {
            if (!id.matches("k\\d+")) return;
            new Thread(new Runnable() { @Override public void run() { synchronized (pdf) {
                try (android.os.ParcelFileDescriptor d = android.os.ParcelFileDescriptor.open(book(id), android.os.ParcelFileDescriptor.MODE_READ_ONLY); android.graphics.pdf.PdfRenderer r = new android.graphics.pdf.PdfRenderer(d); android.graphics.pdf.PdfRenderer.Page g = r.openPage(p)) {
                    float z = Math.min(1150f / g.getWidth(), 1700f / g.getHeight());
                    Bitmap b = Bitmap.createBitmap(Math.max(1, Math.round(g.getWidth() * z)), Math.max(1, Math.round(g.getHeight() * z)), Bitmap.Config.ARGB_8888); b.eraseColor(Color.WHITE);
                    g.render(b, null, null, android.graphics.pdf.PdfRenderer.Page.RENDER_MODE_FOR_DISPLAY);
                    ByteArrayOutputStream o = new ByteArrayOutputStream(); b.compress(Bitmap.CompressFormat.JPEG, 78, o); b.recycle();
                    String n = "photo_" + System.currentTimeMillis() + ".jpg"; try (FileOutputStream f = new FileOutputStream(new File(media(), n))) { f.write(o.toByteArray()); }
                    js("onPage(" + q(n) + "," + q("data:image/jpeg;base64," + Base64.encodeToString(o.toByteArray(), Base64.NO_WRAP)) + ")");
                } catch (Throwable e) { js("onPage(null,null)"); }
            } } }).start();
        }

        // ---- eslatmalar
        @JavascriptInterface public void setReminders(String j) { Reminder.prefs(MainActivity.this).edit().putString("list", j).apply(); Reminder.schedule(MainActivity.this); }
        @JavascriptInterface public void status(String day, int lessons, int hw) { Reminder.prefs(MainActivity.this).edit().putString("day", day).putInt("lessons", lessons).putInt("hw", hw).apply(); }
        @JavascriptInterface public void testReminder() { askNotify(); Reminder.show(MainActivity.this, 3, "DARS BOSHLANDI!", "Ustoz kutyapti. Eslatma ishlayapti, bahona qolmadi!"); }
        @JavascriptInterface public void askNotify() { if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission("android.permission.POST_NOTIFICATIONS") != PackageManager.PERMISSION_GRANTED) ui.post(new Runnable() { @Override public void run() { requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"}, NOTE); } }); }
        @JavascriptInterface public void battery() { ui.post(new Runnable() { @Override public void run() { try { startActivity(new Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS, Uri.parse("package:" + getPackageName()))); } catch (Exception e) { try { startActivity(new Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS)); } catch (Exception ignored) { } } } }); }
        @JavascriptInterface public void lessonOn(final boolean b) { ui.post(new Runnable() { @Override public void run() { if (b) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); } }); }
        @JavascriptInterface public void openUrl(final String u) { if (u.startsWith("https://")) ui.post(new Runnable() { @Override public void run() { try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(u))); } catch (Exception ignored) { } } }); }
    }
}
