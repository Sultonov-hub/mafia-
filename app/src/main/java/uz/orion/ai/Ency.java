package uz.orion.ai;

import android.content.Context;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.BufferedInputStream;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.RandomAccessFile;
import java.util.zip.GZIPInputStream;

/**
 * Orion's offline Uzbek encyclopedia (built from uz.wikipedia when the app is built).
 * The asset wiki-uz.gz holds lines "key\tTitle\tText" sorted by key; on the first start it is unpacked
 * once into the app's files, and every lookup is a binary search on disk, so it costs no memory.
 */
final class Ency {
    // the build tools store "wiki-uz.gz" unpacked as "wiki-uz"; both forms are accepted
    private static final String ASSET = "wiki-uz", ASSET_GZ = "wiki-uz.gz";
    private final Context ctx;
    private volatile File file;
    volatile String state = "none";   // none, preparing, ready, error
    volatile int articles = 0;

    Ency(Context c) { ctx = c.getApplicationContext(); }

    /** unpack the asset once (again only when the app was updated with a different one) */
    void prepare() {
        state = "preparing";
        try {
            long size;
            String name = ASSET;
            boolean gz = false;
            try (InputStream probe = ctx.getAssets().open(ASSET)) { size = probe.available(); }
            catch (Exception e) {
                try (InputStream probe = ctx.getAssets().open(ASSET_GZ)) { size = probe.available(); name = ASSET_GZ; gz = true; }
                catch (Exception e2) { state = "none"; return; }
            }
            File out = new File(ctx.getFilesDir(), "wiki-uz.tsv"), mark = new File(ctx.getFilesDir(), "wiki-uz.ok");
            String want = size + ":" + ctx.getPackageManager().getPackageInfo(ctx.getPackageName(), 0).lastUpdateTime;
            String have = "";
            if (mark.exists()) { have = readSmall(mark); }
            if (!out.exists() || !want.equals(have)) {
                File tmp = new File(ctx.getFilesDir(), "wiki-uz.part");
                int lines = 0;
                InputStream raw = new BufferedInputStream(ctx.getAssets().open(name), 1 << 16);
                try (InputStream in = gz ? new GZIPInputStream(raw, 1 << 16) : raw;
                     FileOutputStream o = new FileOutputStream(tmp)) {
                    byte[] buf = new byte[1 << 16];
                    int n;
                    while ((n = in.read(buf)) > 0) {
                        o.write(buf, 0, n);
                        for (int i = 0; i < n; i++) if (buf[i] == '\n') lines++;
                    }
                }
                out.delete();
                if (!tmp.renameTo(out)) throw new Exception("rename");
                try (FileOutputStream m = new FileOutputStream(mark)) { m.write(want.getBytes("UTF-8")); }
                try (FileOutputStream m = new FileOutputStream(new File(ctx.getFilesDir(), "wiki-uz.count"))) { m.write(String.valueOf(lines).getBytes("UTF-8")); }
            }
            try { articles = Integer.parseInt(readSmall(new File(ctx.getFilesDir(), "wiki-uz.count")).trim()); } catch (Exception ignored) { }
            file = out;
            state = "ready";
        } catch (Throwable t) {
            state = "error";
        }
    }

    private static String readSmall(File f) {
        try (FileInputStream in = new FileInputStream(f)) {
            byte[] b = new byte[256]; int n = in.read(b); return n > 0 ? new String(b, 0, n, "UTF-8") : "";
        } catch (Exception e) { return ""; }
    }

    /** reads the whole line that starts at or after pos (skipping the rest of a line pos falls inside) */
    private static String lineAt(RandomAccessFile raf, long pos, long[] startOut) throws Exception {
        long len = raf.length();
        if (pos > 0) {
            raf.seek(pos - 1);
            int c;
            while ((c = raf.read()) != -1 && c != '\n') { }
            pos = raf.getFilePointer();
        } else raf.seek(0);
        if (pos >= len) return null;
        startOut[0] = pos;
        ByteArrayOutputStream b = new ByteArrayOutputStream(512);
        byte[] buf = new byte[1024];
        outer:
        while (true) {
            int n = raf.read(buf);
            if (n <= 0) break;
            for (int i = 0; i < n; i++) { if (buf[i] == '\n') { b.write(buf, 0, i); break outer; } }
            b.write(buf, 0, n);
        }
        return new String(b.toByteArray(), "UTF-8");
    }

    private static String keyOf(String line) { int t = line.indexOf('\t'); return t < 0 ? line : line.substring(0, t); }

    /** exact match of one key, or null */
    private String find(RandomAccessFile raf, String key) throws Exception {
        long lo = 0, hi = raf.length();
        long[] st = new long[1];
        while (lo < hi) {
            long mid = (lo + hi) >>> 1;
            String line = lineAt(raf, mid, st);
            if (line == null) { hi = mid; continue; }
            int c = keyOf(line).compareTo(key);
            if (c == 0) return line;
            if (c < 0) lo = st[0] + line.getBytes("UTF-8").length + 1;
            else hi = mid;
        }
        String line = lineAt(raf, lo, st);
        return line != null && keyOf(line).equals(key) ? line : null;
    }

    /** first of the candidate keys that is an article: {"title","text"} or "" */
    String lookup(String keysJson) {
        File f = file;
        if (f == null) return "";
        try (RandomAccessFile raf = new RandomAccessFile(f, "r")) {
            JSONArray keys = new JSONArray(keysJson);
            for (int i = 0; i < keys.length(); i++) {
                String k = keys.optString(i, "").trim();
                if (k.length() < 2) continue;
                String line = find(raf, k);
                if (line == null) continue;
                String[] p = line.split("\t", 3);
                if (p.length < 3) continue;
                if (">".equals(p[1])) {              // a redirect: follow it once
                    String target = p[2];
                    String tk = target.toLowerCase().replaceAll("[‘’ʻʼ`´']", "").replaceAll("[^a-z0-9]+", " ").trim();
                    line = find(raf, tk);
                    if (line == null) continue;
                    p = line.split("\t", 3);
                    if (p.length < 3 || ">".equals(p[1])) continue;
                }
                JSONObject o = new JSONObject();
                o.put("title", p[1]);
                o.put("text", p[2]);
                o.put("key", k);
                return o.toString();
            }
        } catch (Exception ignored) { }
        return "";
    }
}
