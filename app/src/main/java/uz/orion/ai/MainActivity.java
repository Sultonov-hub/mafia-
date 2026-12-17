package uz.orion.ai;

import android.Manifest;
import android.app.Activity;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.media.AudioFormat;
import android.media.AudioManager;
import android.media.AudioRecord;
import android.media.AudioTrack;
import android.content.res.AssetManager;
import android.net.ConnectivityManager;
import android.net.NetworkInfo;
import java.io.ByteArrayOutputStream;
import android.media.MediaRecorder;
import android.net.Uri;
import android.media.MediaPlayer;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.speech.RecognitionListener;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.view.View;
import android.view.Window;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.File;
import java.io.FileOutputStream;
import java.security.MessageDigest;
import java.util.Arrays;
import java.util.Comparator;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.ArrayList;
import java.util.Locale;
import java.util.zip.ZipEntry;
import java.util.zip.ZipOutputStream;
import java.io.FileInputStream;
import java.io.RandomAccessFile;
import kotlin.Unit;
import uz.gapi.gapiring.Gapiring;

/**
 * Orion AI: a voice-only companion with an EMO-style animated face.
 * The face and the conversation logic live in assets/ (HTML + JS);
 * this activity gives them a microphone (SpeechRecognizer), a voice
 * (offline Gapiring Uzbek voice, phone TextToSpeech as a fallback) and an online brain (Gemini API, text only).
 */
public class MainActivity extends Activity {

    private WebView web;
    private SpeechRecognizer recognizer;
    private TextToSpeech tts;
    private boolean ttsReady = false;
    private String ttsLang = "none";
    private final ArrayList<String> ttsLangs = new ArrayList<String>();
    private final Handler ui = new Handler(Looper.getMainLooper());
    private int utter = 0;
    private long lastLevel = 0;
    private static final int REQ_MIC = 7;
    private MediaPlayer player;
    private int playToken = 0;
    // offline Uzbek voice (Gapiring v2, model inside the app)
    private volatile Gapiring gapi;
    private volatile String gapiState = "preparing";
    private volatile int gapiToken = 0;
    // offline Uzbek encyclopedia (built from uz.wikipedia)
    private Ency ency;
    private volatile boolean textMode = false;

    private static String md5(String x) {
        try {
            byte[] d = MessageDigest.getInstance("MD5").digest(x.getBytes("UTF-8"));
            StringBuilder sb = new StringBuilder();
            for (byte b : d) sb.append(String.format("%02x", b));
            return sb.toString();
        } catch (Exception e) { return String.valueOf(x.hashCode()); }
    }

    private volatile AudioTrack track;

    private void stopPlayer() {
        playToken++;
        AudioTrack t = track;
        track = null;
        if (t != null) { try { t.pause(); t.flush(); t.release(); } catch (Exception ignored) { } }
        if (player != null) {
            try { player.stop(); } catch (Exception ignored) { }
            try { player.release(); } catch (Exception ignored) { }
            player = null;
        }
    }


    /** sample rate from a mime type like "audio/L16;codec=pcm;rate=24000" (default 24 kHz) */
    private static int rateOf(String mime) {
        try {
            java.util.regex.Matcher m = java.util.regex.Pattern.compile("rate=(\\d+)").matcher(mime == null ? "" : mime);
            if (m.find()) return Integer.parseInt(m.group(1));
        } catch (Exception ignored) { }
        return 24000;
    }

    /** 44-byte header that turns raw 16-bit mono PCM into a playable WAV file */
    private static byte[] wavHeader(int dataLen, int rate) {
        java.nio.ByteBuffer b = java.nio.ByteBuffer.allocate(44).order(java.nio.ByteOrder.LITTLE_ENDIAN);
        b.put(new byte[]{'R', 'I', 'F', 'F'}).putInt(36 + dataLen).put(new byte[]{'W', 'A', 'V', 'E'});
        b.put(new byte[]{'f', 'm', 't', ' '}).putInt(16).putShort((short) 1).putShort((short) 1)
                .putInt(rate).putInt(rate * 2).putShort((short) 2).putShort((short) 16);
        b.put(new byte[]{'d', 'a', 't', 'a'}).putInt(dataLen);
        return b.array();
    }


    private void playFile(final File f) {
        ui.post(new Runnable() {
            @Override public void run() {
                stopPlayer();
                final int token = playToken;
                try {
                    if (tts != null) tts.stop();
                    player = new MediaPlayer();
                    player.setAudioStreamType(AudioManager.STREAM_MUSIC);
                    player.setDataSource(f.getAbsolutePath());
                    player.setOnCompletionListener(new MediaPlayer.OnCompletionListener() {
                        @Override public void onCompletion(MediaPlayer mp) {
                            if (token == playToken) { stopPlayer(); js("Orion.onSpeakEnd()"); }
                        }
                    });
                    player.setOnErrorListener(new MediaPlayer.OnErrorListener() {
                        @Override public boolean onError(MediaPlayer mp, int w, int e) {
                            if (token == playToken) { stopPlayer(); js("Orion.onSpeakEnd()"); }
                            return true;
                        }
                    });
                    player.prepare();
                    player.start();
                    f.setLastModified(System.currentTimeMillis());
                    js("Orion.onSpeakStart()");
                } catch (Exception e) {
                    stopPlayer();
                    js("Orion.onClipError(" + JSONObject.quote("play: " + e.getMessage()) + ")");
                }
            }
        });
    }

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        requestWindowFeature(Window.FEATURE_NO_TITLE);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        getWindow().setSoftInputMode(WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE);
        getWindow().setStatusBarColor(Color.rgb(3, 5, 16));
        getWindow().setNavigationBarColor(Color.rgb(3, 5, 16));

        web = new WebView(this);
        web.setBackgroundColor(Color.BLACK);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        web.setWebViewClient(new WebViewClient());
        web.setWebChromeClient(new WebChromeClient());
        web.addJavascriptInterface(new Bridge(), "Android");
        setContentView(web);
        hideBars();
        web.loadUrl("file:///android_asset/index.html");
        ency = new Ency(this);
        new Thread(new Runnable() { @Override public void run() { ency.prepare(); js("Orion.onEncy()"); } }, "ency").start();
        prepareVosk();   // offline Uzbek ears: ready in the background
        new Thread(new Runnable() {   // offline Uzbek voice: unpacks the model on the first run
            @Override public void run() {
                try { gapi = Gapiring.Companion.create(getApplicationContext(), 2); gapiState = "ready"; js("Orion.onGapi('ready')"); }
                catch (Throwable t) { gapiState = "error"; js("Orion.onGapi(" + JSONObject.quote("error: " + t) + ")"); }
            }
        }, "gapiring").start();

        tts = new TextToSpeech(this, new TextToSpeech.OnInitListener() {
            @Override
            public void onInit(int status) {
                if (status != TextToSpeech.SUCCESS) {
                    js("Orion.onTtsReady('none')");
                    return;
                }
                String[][] cands = {{"uz", "UZ"}, {"tr", "TR"}, {"ru", "RU"}, {"en", "US"}};
                for (String[] c : cands) {
                    try {
                        if (tts.isLanguageAvailable(new Locale(c[0], c[1])) >= TextToSpeech.LANG_AVAILABLE) {
                            ttsLangs.add(c[0]);
                        }
                    } catch (Exception ignored) { }
                }
                ttsReady = true;
                pickLang(ttsLangs.isEmpty() ? "default" : ttsLangs.get(0));
                tts.setOnUtteranceProgressListener(new UtteranceProgressListener() {
                    @Override public void onStart(String id) { js("Orion.onSpeakStart()"); }
                    @Override public void onDone(String id) { js("Orion.onSpeakEnd()"); }
                    @Override public void onError(String id) { js("Orion.onSpeakEnd()"); }
                });
                js("Orion.onTtsReady(" + JSONObject.quote(ttsLang) + ")");
            }
        });

        if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
            requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}, REQ_MIC);
        }
    }

    private void pickLang(String code) {
        if (!ttsReady) return;
        if ("default".equals(code) || "none".equals(code)) {
            ttsLang = "default";
            return;
        }
        String country = "uz".equals(code) ? "UZ" : "tr".equals(code) ? "TR" : "ru".equals(code) ? "RU" : "US";
        int r = tts.setLanguage(new Locale(code, country));
        ttsLang = r >= TextToSpeech.LANG_AVAILABLE ? code : "default";
    }

    private void hideBars() {
        if (textMode) { web.setSystemUiVisibility(View.SYSTEM_UI_FLAG_VISIBLE); return; }
        web.setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                | View.SYSTEM_UI_FLAG_FULLSCREEN
                | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
                | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN);
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) hideBars();
    }

    private void js(final String code) {
        ui.post(new Runnable() {
            @Override public void run() {
                if (web != null) web.evaluateJavascript("try{" + code + "}catch(e){}", null);
            }
        });
    }

    private volatile boolean holdMode = false;

    private void ensureRecognizer() {
        if (recognizer != null) return;
        recognizer = SpeechRecognizer.createSpeechRecognizer(this);
        recognizer.setRecognitionListener(new RecognitionListener() {
            @Override public void onReadyForSpeech(Bundle b) { js("Orion.onListenStart()"); }
            @Override public void onBeginningOfSpeech() { }
            @Override public void onRmsChanged(float db) {
                long now = System.currentTimeMillis();
                if (now - lastLevel > 80) {
                    lastLevel = now;
                    js("Orion.onLevel(" + db + ")");
                }
            }
            @Override public void onBufferReceived(byte[] buf) { }
            @Override public void onEndOfSpeech() { js("Orion.onListenEnd()"); }
            @Override public void onError(int code) {
                // 1 network timeout, 2 network, 4 server, 12/13 language not available: the offline recogniser takes over
                if ((code == 1 || code == 2 || code == 4 || code == 12 || code == 13) && voskModel != null && !voskTried) {
                    voskTried = true;
                    startVosk(lastHold);
                    return;
                }
                js("Orion.onListenError(" + code + ")");
            }
            @Override public void onResults(Bundle b) {
                ArrayList<String> r = b.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
                String t = (r != null && !r.isEmpty()) ? r.get(0) : "";
                js("Orion.onHeard(" + JSONObject.quote(t) + ")");
            }
            @Override public void onPartialResults(Bundle b) {
                ArrayList<String> r = b.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
                if (r != null && !r.isEmpty()) js("Orion.onPartial(" + JSONObject.quote(r.get(0)) + ")");
            }
            @Override public void onEvent(int type, Bundle b) { }
        });
    }

    @Override
    public void onRequestPermissionsResult(int code, String[] perms, int[] res) {
        if (code == REQ_MIC) {
            boolean ok = res.length > 0 && res[0] == PackageManager.PERMISSION_GRANTED;
            js("Orion.onPermission(" + ok + ")");
        }
    }

    @Override
    protected void onPause() {
        super.onPause();
        stopVosk(false);
        if (recognizer != null) recognizer.cancel();
        if (tts != null) tts.stop();
        stopPlayer();
        gapiToken++;
        if (gapi != null) { try { gapi.stop(); } catch (Throwable ignored) { } }
        js("Orion.onPause()");
    }

    /** the back button goes to the home screen first; on the home screen it closes the app */
    @Override
    public void onBackPressed() {
        if (web == null) { super.onBackPressed(); return; }
        web.evaluateJavascript("(function(){try{return Orion.onBack();}catch(e){return false;}})()", new android.webkit.ValueCallback<String>() {
            @Override public void onReceiveValue(String v) { if (!"true".equals(v)) finish(); }
        });
    }

    @Override
    protected void onResume() {
        super.onResume();
        js("Orion.onResume()");
    }

    @Override
    protected void onDestroy() {
        stopVosk(false);
        if (voskModel != null) { try { voskModel.close(); } catch (Exception ignored) { } }
        if (recognizer != null) recognizer.destroy();
        if (tts != null) tts.shutdown();
        stopPlayer();
        if (gapi != null) { try { gapi.close(); } catch (Throwable ignored) { } }
        super.onDestroy();
    }

    /** Methods the web page can call as Android.xxx(...) */
    private class Bridge {

        // ---- voice studio
        @JavascriptInterface
        public void recStart(final String id) { recStartImpl(id); }

        @JavascriptInterface
        public void recStop() { recording = false; }

        @JavascriptInterface
        public void recPlay(final String id) {
            if (!safeId(id)) return;
            final File f = new File(studioDir(), id + ".wav");
            if (!f.exists()) return;
            ui.post(new Runnable() { @Override public void run() { if (tts != null) tts.stop(); playFile(f); } });
        }

        @JavascriptInterface
        public void recDelete(String id) {
            if (!safeId(id)) return;
            new File(studioDir(), id + ".wav").delete();
        }

        /** {"orion_0001": seconds, ...} for every saved recording */
        @JavascriptInterface
        public String recList() {
            JSONObject o = new JSONObject();
            File[] fs = studioDir().listFiles();
            if (fs != null) for (File f : fs) {
                String n = f.getName();
                if (!n.endsWith(".wav") || f.length() <= 44) continue;
                try {
                    RandomAccessFile raf = new RandomAccessFile(f, "r");
                    raf.seek(24);
                    int rate = Integer.reverseBytes(raf.readInt());
                    raf.close();
                    o.put(n.substring(0, n.length() - 4), (f.length() - 44) / 2.0 / Math.max(rate, 1));
                } catch (Exception ignored) { }
            }
            return o.toString();
        }

        /** asks the user where to save the ZIP (Downloads, Drive...), then writes metadata.csv + wavs/ into it */
        @JavascriptInterface
        public void recExport(final String metadata, final String fileName) {
            exportMeta = metadata;
            ui.post(new Runnable() {
                @Override public void run() {
                    try {
                        Intent i = new Intent(Intent.ACTION_CREATE_DOCUMENT);
                        i.addCategory(Intent.CATEGORY_OPENABLE);
                        i.setType("application/zip");
                        i.putExtra(Intent.EXTRA_TITLE, fileName);
                        startActivityForResult(i, EXPORT_REQ);
                    } catch (Exception e) {
                        js("Studio.onExportError(" + JSONObject.quote(String.valueOf(e.getMessage())) + ")");
                    }
                }
            });
        }

        @JavascriptInterface
        public boolean hasMic() {
            return SpeechRecognizer.isRecognitionAvailable(MainActivity.this);
        }

        @JavascriptInterface
        public void listen(final String lang) {
            ui.post(new Runnable() {
                @Override public void run() {
                    if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
                        requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}, REQ_MIC);
                        js("Orion.onListenError(9)");
                        return;
                    }
                    if (tts != null) tts.stop();
                    stopPlayer();
                    stopVosk(false);
                    voskTried = false;
                    lastHold = holdMode;
                    if (!isOnline() && voskModel != null) {   // no internet: listen offline straight away
                        holdMode = false;
                        voskTried = true;
                        startVosk(lastHold);
                        return;
                    }
                    ensureRecognizer();
                    Intent i = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
                    i.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
                    i.putExtra(RecognizerIntent.EXTRA_LANGUAGE, lang);
                    i.putExtra(RecognizerIntent.EXTRA_LANGUAGE_PREFERENCE, lang);
                    i.putExtra("android.speech.extra.EXTRA_ADDITIONAL_LANGUAGES", new String[]{lang});
                    i.putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true);
                    i.putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 3);
                    i.putExtra(RecognizerIntent.EXTRA_CALLING_PACKAGE, getPackageName());
                    if (holdMode) {
                        i.putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_COMPLETE_SILENCE_LENGTH_MILLIS, 6000L);
                        i.putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_POSSIBLY_COMPLETE_SILENCE_LENGTH_MILLIS, 6000L);
                        i.putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_MINIMUM_LENGTH_MILLIS, 15000L);
                    }
                    holdMode = false;
                    try {
                        recognizer.cancel();
                        recognizer.startListening(i);
                    } catch (Exception e) {
                        js("Orion.onListenError(5)");
                    }
                }
            });
        }

        /** push-to-talk: the finger was lifted, so stop recording and recognise what was said */
        @JavascriptInterface
        public void finishListen() {
            ui.post(new Runnable() {
                @Override public void run() {
                    if (vosk != null) { stopVosk(true); return; }
                    if (recognizer != null) recognizer.stopListening();
                }
            });
        }

        /** push-to-talk: like listen(), but waits through pauses while the finger is held */
        @JavascriptInterface
        public void listenHold(final String lang) {
            holdMode = true;
            listen(lang);
        }

        @JavascriptInterface
        public void stopListen() {
            ui.post(new Runnable() {
                @Override public void run() { stopVosk(false); if (recognizer != null) recognizer.cancel(); }
            });
        }

        /** "ready", "preparing" or "none": the offline Uzbek recogniser */
        @JavascriptInterface
        public String offlineEar() { return voskModel != null ? "ready" : voskPreparing ? "preparing" : "none"; }

        @JavascriptInterface
        public boolean online() { return isOnline(); }


        @JavascriptInterface
        public String ttsState() {
            return ttsReady ? ttsLang : "";
        }

        @JavascriptInterface
        public String ttsLangs() {
            JSONArray a = new JSONArray();
            for (String l : ttsLangs) a.put(l);
            return a.toString();
        }

        @JavascriptInterface
        public String setVoice(final String code) {
            pickLang(code);
            return ttsLang;
        }

        @JavascriptInterface
        public void speak(final String text, final float pitch, final float rate) {
            ui.post(new Runnable() {
                @Override public void run() {
                    if (!ttsReady) { js("Orion.onSpeakEnd()"); return; }
                    tts.setPitch(pitch);
                    tts.setSpeechRate(rate);
                    Bundle p = new Bundle();
                    utter++;
                    tts.speak(text, TextToSpeech.QUEUE_FLUSH, p, "orion" + utter);
                }
            });
        }

        @JavascriptInterface
        public void stopSpeak() {
            gapiToken++;
            Gapiring g = gapi;
            if (g != null) { try { g.stop(); } catch (Throwable ignored) { } }
            ui.post(new Runnable() {
                @Override public void run() { if (tts != null) tts.stop(); stopPlayer(); }
            });
        }

        /** "preparing", "ready" or "error: ...": the offline Uzbek voice */
        @JavascriptInterface
        public String gapiState() { return gapiState; }

        /** Speak with the offline Uzbek voice. voice m1/f1, role narrator/emotional/assistant, manner by name ("" = default). */
        @JavascriptInterface
        public void gapiSpeak(final String text, final String voice, final String role, final String manner) {
            final Gapiring g = gapi;
            final int token = ++gapiToken;
            if (g == null) { js("Orion.onSpeakEnd()"); return; }
            ui.post(new Runnable() { @Override public void run() { if (tts != null) tts.stop(); stopPlayer(); } });
            try { g.stop(); } catch (Throwable ignored) { }
            final kotlin.jvm.functions.Function0<Unit> done = new kotlin.jvm.functions.Function0<Unit>() {
                @Override public Unit invoke() { if (token == gapiToken) js("Orion.onSpeakEnd()"); return Unit.INSTANCE; }
            };
            try {
                js("Orion.onSpeakStart()");
                g.play(text, voice, role, manner == null || manner.length() == 0 ? null : manner, 1, null, false, false, done);
            } catch (Throwable t) {
                try { g.play(text, voice, role, null, 1, null, false, false, done); }
                catch (Throwable t2) { js("Orion.onGapiFail(" + JSONObject.quote(String.valueOf(t2)) + ")"); }
            }
        }




        /** Orion's knowledge, kept in the app's own files (no size limit, survives clearing the web storage) */
        @JavascriptInterface
        public void dataSave(String name, String json) {
            if (name == null || !name.matches("[a-z0-9_.\\-]{1,40}")) return;
            try {
                File d = new File(getFilesDir(), "data");
                if (!d.exists()) d.mkdirs();
                File tmp = new File(d, name + ".part"), f = new File(d, name);
                FileOutputStream o = new FileOutputStream(tmp);
                o.write(json.getBytes("UTF-8"));
                o.close();
                if (!tmp.renameTo(f)) { f.delete(); tmp.renameTo(f); }
            } catch (Exception ignored) { }
        }

        @JavascriptInterface
        public String dataLoad(String name) {
            if (name == null || !name.matches("[a-z0-9_.\\-]{1,40}")) return "";
            File f = new File(new File(getFilesDir(), "data"), name);
            if (!f.exists()) return "";
            try {
                FileInputStream in = new FileInputStream(f);
                byte[] b = new byte[(int) f.length()];
                int off = 0, n;
                while (off < b.length && (n = in.read(b, off, b.length - off)) > 0) off += n;
                in.close();
                return new String(b, 0, off, "UTF-8");
            } catch (Exception e) { return ""; }
        }


        /** Generic HTTPS request for the web page; the answer comes back as Orion.onHttp(id, code, body). */
        @JavascriptInterface
        public void http(final String id, final String method, final String url, final String headersJson, final String body) {
            new Thread(new Runnable() {
                @Override public void run() {
                    HttpURLConnection c = null;
                    try {
                        c = (HttpURLConnection) new URL(url).openConnection();
                        c.setConnectTimeout(15000);
                        c.setReadTimeout(45000);
                        c.setRequestMethod(method);
                        c.setRequestProperty("User-Agent", "OrionAI/4.0 (Android; uz.orion.ai)");
                        JSONObject h = new JSONObject(headersJson == null || headersJson.length() == 0 ? "{}" : headersJson);
                        JSONArray names = h.names();
                        if (names != null) for (int k = 0; k < names.length(); k++) {
                            String n = names.getString(k);
                            c.setRequestProperty(n, h.getString(n));
                        }
                        if (body != null && body.length() > 0) {
                            c.setDoOutput(true);
                            OutputStream os = c.getOutputStream();
                            os.write(body.getBytes("UTF-8"));
                            os.close();
                        }
                        int code = c.getResponseCode();
                        InputStream in = code >= 400 ? c.getErrorStream() : c.getInputStream();
                        StringBuilder sb = new StringBuilder();
                        if (in != null) {
                            BufferedReader br = new BufferedReader(new InputStreamReader(in, "UTF-8"));
                            String line;
                            while ((line = br.readLine()) != null) sb.append(line).append('\n');
                            br.close();
                        }
                        js("Orion.onHttp(" + JSONObject.quote(id) + "," + code + "," + JSONObject.quote(sb.toString()) + ")");
                    } catch (Exception e) {
                        js("Orion.onHttp(" + JSONObject.quote(id) + ",0," + JSONObject.quote(String.valueOf(e.getMessage())) + ")");
                    } finally {
                        if (c != null) c.disconnect();
                    }
                }
            }).start();
        }

        /** text chat needs the keyboard: system bars come back so the page can shrink above it */
        @JavascriptInterface
        public void setTextMode(final boolean on) {
            ui.post(new Runnable() { @Override public void run() { textMode = on; hideBars(); } });
        }

        /** offline encyclopedia: first matching key of a JSON array -> {"title","text"} or "" */
        @JavascriptInterface
        public String wikiLocal(String keysJson) { return ency == null ? "" : ency.lookup(keysJson); }

        /** the universal key built into the app at build time (GitHub secret ORION_API_KEY), or "" */
        @JavascriptInterface
        public String builtinKey() {
            try (InputStream in = getAssets().open("orion.key")) {
                byte[] b = new byte[512]; int n = in.read(b);
                return n > 0 ? new String(b, 0, n, "UTF-8").trim() : "";
            } catch (Exception e) { return ""; }
        }

        @JavascriptInterface
        public String wikiState() {
            try { JSONObject o = new JSONObject(); o.put("state", ency == null ? "none" : ency.state); o.put("articles", ency == null ? 0 : ency.articles); return o.toString(); }
            catch (Exception e) { return "{}"; }
        }

        @JavascriptInterface
        public void openUrl(final String url) {
            if (url == null || !url.matches("https?://.+")) return;
            ui.post(new Runnable() { @Override public void run() {
                try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url))); } catch (Exception ignored) { }
            } });
        }

        @JavascriptInterface
        public void copy(final String text) {
            ui.post(new Runnable() { @Override public void run() {
                try {
                    android.content.ClipboardManager cm = (android.content.ClipboardManager) getSystemService(CLIPBOARD_SERVICE);
                    cm.setPrimaryClip(android.content.ClipData.newPlainText("Orion", text));
                    android.widget.Toast.makeText(MainActivity.this, "Nusxa olindi", android.widget.Toast.LENGTH_SHORT).show();
                } catch (Exception ignored) { }
            } });
        }

        @JavascriptInterface
        public void exit() {
            ui.post(new Runnable() {
                @Override public void run() { finish(); }
            });
        }
    }









    private static void saveWav(File f, byte[] pcm, int rate) {
        try {
            File tmp = new File(f.getPath() + ".part");
            FileOutputStream o = new FileOutputStream(tmp);
            int len = pcm.length;
            byte[] h = new byte[44];
            String[] tags = {"RIFF", "WAVE", "fmt ", "data"};
            System.arraycopy(tags[0].getBytes("US-ASCII"), 0, h, 0, 4);
            le(h, 4, 36 + len);
            System.arraycopy(tags[1].getBytes("US-ASCII"), 0, h, 8, 4);
            System.arraycopy(tags[2].getBytes("US-ASCII"), 0, h, 12, 4);
            le(h, 16, 16); h[20] = 1; h[22] = 1;
            le(h, 24, rate); le(h, 28, rate * 2); h[32] = 2; h[34] = 16;
            System.arraycopy(tags[3].getBytes("US-ASCII"), 0, h, 36, 4);
            le(h, 40, len);
            o.write(h);
            o.write(pcm);
            o.close();
            if (!tmp.renameTo(f)) tmp.delete();
        } catch (Exception ignored) { }
    }

    private static void le(byte[] b, int at, int v) {
        b[at] = (byte) v; b[at + 1] = (byte) (v >> 8); b[at + 2] = (byte) (v >> 16); b[at + 3] = (byte) (v >> 24);
    }

    // ------------------------------------------------------------------ offline Uzbek speech recognition (Vosk, model inside the app)
    private static final String VOSK_ASSET = "model-uz", VOSK_VER = "vosk-model-small-uz-0.22";
    private volatile org.vosk.Model voskModel;
    private volatile boolean voskPreparing = false, voskTried = false, lastHold = false;

    private boolean isOnline() {
        try {
            ConnectivityManager cm = (ConnectivityManager) getSystemService(CONNECTIVITY_SERVICE);
            NetworkInfo ni = cm == null ? null : cm.getActiveNetworkInfo();
            return ni != null && ni.isConnected();
        } catch (Exception e) { return true; }
    }

    /** First start: copy the model out of the app (about 100 MB, once), then load it. */
    private void prepareVosk() {
        if (voskModel != null || voskPreparing) return;
        voskPreparing = true;
        new Thread(new Runnable() {
            @Override public void run() {
                try {
                    File dir = new File(getFilesDir(), VOSK_ASSET), mark = new File(dir, ".ok");
                    String have = "";
                    if (mark.exists()) { FileInputStream in = new FileInputStream(mark); byte[] b = new byte[64]; int n = in.read(b); in.close(); have = n > 0 ? new String(b, 0, n, "UTF-8") : ""; }
                    if (!have.equals(VOSK_VER)) {
                        js("Orion.onEar('preparing')");
                        deleteTree(dir);
                        copyAssets(getAssets(), VOSK_ASSET, dir);
                        FileOutputStream o = new FileOutputStream(mark); o.write(VOSK_VER.getBytes("UTF-8")); o.close();
                    }
                    org.vosk.LibVosk.setLogLevel(org.vosk.LogLevel.WARNINGS);
                    voskModel = new org.vosk.Model(dir.getAbsolutePath());
                    js("Orion.onEar('ready')");
                } catch (Throwable e) {
                    js("Orion.onEar(" + JSONObject.quote("error: " + e) + ")");
                } finally { voskPreparing = false; }
            }
        }).start();
    }

    private static void deleteTree(File f) {
        File[] k = f.listFiles();
        if (k != null) for (File x : k) deleteTree(x);
        f.delete();
    }

    private static void copyAssets(AssetManager am, String path, File to) throws Exception {
        String[] list = am.list(path);
        if (list == null || list.length == 0) {     // a file
            to.getParentFile().mkdirs();
            InputStream in = am.open(path);
            FileOutputStream out = new FileOutputStream(to);
            byte[] buf = new byte[65536];
            int n;
            while ((n = in.read(buf)) > 0) out.write(buf, 0, n);
            out.close();
            in.close();
            return;
        }
        to.mkdirs();
        for (String name : list) copyAssets(am, path + "/" + name, new File(to, name));
    }

    private static String voskText(String json, String field) {
        try { return new JSONObject(json).optString(field, "").trim(); } catch (Exception e) { return ""; }
    }

    /** Offline listening: the microphone is read here and fed to the Vosk recogniser.
     *  Push-to-talk keeps listening until finishListen(); otherwise a pause after speech ends it. */
    private volatile Ear vosk;

    private class Ear extends Thread {
        final boolean hold;
        volatile boolean stop = false, finish = false;
        Ear(boolean hold) { this.hold = hold; }

        @Override public void run() {
            final int rate = 16000;
            AudioRecord rec = null;
            org.vosk.Recognizer r = null;
            String said = "";
            boolean heardAny = false, ok = true;
            try {
                r = new org.vosk.Recognizer(voskModel, (float) rate);
                int min = AudioRecord.getMinBufferSize(rate, AudioFormat.CHANNEL_IN_MONO, AudioFormat.ENCODING_PCM_16BIT);
                rec = new AudioRecord(MediaRecorder.AudioSource.VOICE_RECOGNITION, rate, AudioFormat.CHANNEL_IN_MONO,
                        AudioFormat.ENCODING_PCM_16BIT, Math.max(min, rate));
                rec.startRecording();
                js("Orion.onListenStart()");
                short[] buf = new short[1600];          // 0.1 s
                long began = System.currentTimeMillis(), lastLevel = 0;
                long limit = hold ? 60000 : 9000;
                while (!stop && !finish && System.currentTimeMillis() - began < limit) {
                    int n = rec.read(buf, 0, buf.length);
                    if (n <= 0) continue;
                    long sum = 0;
                    for (int i = 0; i < n; i++) sum += (long) buf[i] * buf[i];
                    double rms = Math.sqrt(sum / (double) n);
                    long now = System.currentTimeMillis();
                    if (now - lastLevel > 80) { lastLevel = now; js("Orion.onLevel(" + Math.max(0, Math.min(10, (rms - 300) / 300)) + ")"); }
                    if (r.acceptWaveForm(buf, n)) {
                        String t = voskText(r.getResult(), "text");
                        if (t.length() > 0) {
                            said = (said + " " + t).trim();
                            if (!hold) break;           // a whole phrase and a pause after it
                        }
                    } else {
                        String p = voskText(r.getPartialResult(), "partial");
                        if (p.length() > 0) { heardAny = true; js("Orion.onPartial(" + JSONObject.quote((said + " " + p).trim()) + ")"); }
                    }
                    if (!hold && !heardAny && said.length() == 0 && now - began > 6000) break;   // nobody spoke
                }
                if (!stop) {
                    String t = voskText(r.getFinalResult(), "text");
                    if (t.length() > 0) said = (said + " " + t).trim();
                }
            } catch (Throwable e) {
                ok = false;
                if (!stop) js("Orion.onListenError(5)");
            } finally {
                if (rec != null) { try { rec.stop(); } catch (Exception ignored) { } try { rec.release(); } catch (Exception ignored) { } }
                if (r != null) { try { r.close(); } catch (Exception ignored) { } }
                if (vosk == this) vosk = null;
            }
            if (stop || !ok) return;
            js("Orion.onListenEnd()");
            js(said.length() > 0 ? "Orion.onHeard(" + JSONObject.quote(said) + ")" : "Orion.onListenError(7)");
        }
    }

    private void startVosk(final boolean hold) {
        stopVosk(false);
        if (voskModel == null) { js("Orion.onListenError(2)"); return; }
        Ear e = new Ear(hold);
        vosk = e;
        e.start();
    }

    /** finish=true: stop recording but still recognise what was said (push-to-talk released) */
    private void stopVosk(boolean finish) {
        Ear e = vosk;
        if (e == null) return;
        if (finish) { e.finish = true; return; }
        e.stop = true;
        vosk = null;
    }

    // ------------------------------------------------------------------ voice studio: record the owner's voice for a custom TTS model
    private static final int EXPORT_REQ = 4711;
    private volatile boolean recording = false;
    private Thread recThread;
    private String exportMeta = "";

    private File studioDir() {
        File d = new File(getFilesDir(), "studio/wavs");
        if (!d.exists()) d.mkdirs();
        return d;
    }

    private static boolean safeId(String id) { return id != null && id.matches("[A-Za-z0-9_\\-]{1,64}"); }

    private void recStartImpl(final String id) {
        if (!safeId(id) || recording) return;
        if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
            requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}, 1);
            js("Studio.onRecError('mic')");
            return;
        }
        recording = true;
        recThread = new Thread(new Runnable() {
            @Override public void run() {
                int[] rates = {44100, 22050, 16000};
                AudioRecord ar = null; int rate = 0, buf = 0;
                for (int r : rates) {
                    int min = AudioRecord.getMinBufferSize(r, AudioFormat.CHANNEL_IN_MONO, AudioFormat.ENCODING_PCM_16BIT);
                    if (min <= 0) continue;
                    try {
                        AudioRecord a = new AudioRecord(MediaRecorder.AudioSource.MIC, r, AudioFormat.CHANNEL_IN_MONO,
                                AudioFormat.ENCODING_PCM_16BIT, Math.max(min * 2, r / 5));
                        if (a.getState() == AudioRecord.STATE_INITIALIZED) { ar = a; rate = r; buf = min; break; }
                        a.release();
                    } catch (Exception ignored) { }
                }
                if (ar == null) { recording = false; js("Studio.onRecError('init')"); return; }
                File tmp = new File(studioDir(), id + ".part");
                long bytes = 0; int peak = 0;
                try {
                    FileOutputStream out = new FileOutputStream(tmp);
                    out.write(new byte[44]);   // header filled in at the end
                    short[] pcm = new short[Math.max(buf / 2, 1024)];
                    byte[] b = new byte[pcm.length * 2];
                    ar.startRecording();
                    long lastLevel = 0;
                    int winPeak = 0;
                    while (recording) {
                        int n = ar.read(pcm, 0, pcm.length);
                        if (n <= 0) continue;
                        for (int i = 0; i < n; i++) {
                            int v = Math.abs((int) pcm[i]);
                            if (v > peak) peak = v;
                            if (v > winPeak) winPeak = v;
                            b[2 * i] = (byte) (pcm[i] & 0xff);
                            b[2 * i + 1] = (byte) ((pcm[i] >> 8) & 0xff);
                        }
                        out.write(b, 0, n * 2);
                        bytes += n * 2;
                        long now = System.currentTimeMillis();
                        if (now - lastLevel > 70) { js("Studio.onLevel(" + (winPeak / 32768.0) + ")"); winPeak = 0; lastLevel = now; }
                        if (bytes > rate * 2L * 60) recording = false;   // a single sentence never needs a minute
                    }
                    ar.stop();
                    out.close();
                    RandomAccessFile raf = new RandomAccessFile(tmp, "rw");
                    raf.seek(0);
                    raf.write(wavHeader((int) bytes, rate));
                    raf.close();
                    File f = new File(studioDir(), id + ".wav");
                    if (f.exists()) f.delete();
                    if (!tmp.renameTo(f)) throw new Exception("rename");
                    double dur = bytes / 2.0 / rate;
                    js("Studio.onRecorded(" + JSONObject.quote(id) + "," + dur + "," + (peak / 32768.0) + "," + rate + ")");
                } catch (Exception e) {
                    tmp.delete();
                    js("Studio.onRecError(" + JSONObject.quote(String.valueOf(e.getMessage())) + ")");
                } finally {
                    try { ar.release(); } catch (Exception ignored) { }
                    recording = false;
                }
            }
        });
        recThread.start();
    }

    private void writeZip(Uri uri) {
        try {
            OutputStream os = getContentResolver().openOutputStream(uri);
            ZipOutputStream zip = new ZipOutputStream(os);
            zip.putNextEntry(new ZipEntry("metadata.csv"));
            zip.write(exportMeta.getBytes("UTF-8"));
            zip.closeEntry();
            File[] fs = studioDir().listFiles();
            int n = 0;
            byte[] buf = new byte[65536];
            if (fs != null) for (File f : fs) {
                if (!f.getName().endsWith(".wav")) continue;
                zip.putNextEntry(new ZipEntry("wavs/" + f.getName()));
                FileInputStream in = new FileInputStream(f);
                int r;
                while ((r = in.read(buf)) > 0) zip.write(buf, 0, r);
                in.close();
                zip.closeEntry();
                n++;
            }
            zip.close();
            js("Studio.onExported(" + n + ")");
        } catch (Exception e) {
            js("Studio.onExportError(" + JSONObject.quote(String.valueOf(e.getMessage())) + ")");
        }
    }

    @Override
    protected void onActivityResult(int req, int res, final Intent data) {
        super.onActivityResult(req, res, data);
        if (req != EXPORT_REQ) return;
        if (res != RESULT_OK || data == null || data.getData() == null) { js("Studio.onExportError('cancel')"); return; }
        final Uri uri = data.getData();
        new Thread(new Runnable() { @Override public void run() { writeZip(uri); } }).start();
    }
}
