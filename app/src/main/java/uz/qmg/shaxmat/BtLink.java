package uz.qmg.shaxmat;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.Activity;
import android.bluetooth.BluetoothAdapter;
import android.bluetooth.BluetoothDevice;
import android.bluetooth.BluetoothManager;
import android.bluetooth.BluetoothServerSocket;
import android.bluetooth.BluetoothSocket;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.os.Build;
import android.provider.Settings;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import org.json.JSONArray;
import org.json.JSONObject;
import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.Set;
import java.util.UUID;

/**
 * Offline game between two phones over classic Bluetooth (RFCOMM).
 * The phones are paired first in the system settings; then one phone creates a game (gets a game ID),
 * the other picks that phone from the paired list and enters the ID. Messages are lines of JSON.
 * Events go to JavaScript as window.__btEvt(type, data).
 */
@SuppressLint("MissingPermission")
public class BtLink {
    static final UUID APP_UUID = UUID.fromString("5b1e2f6a-3c4d-4e8f-9a0b-51a7c0de3d01");
    static final int REQ_PERM = 7101, REQ_ENABLE = 7102;
    private final Activity act;
    private final WebView web;
    private volatile BluetoothServerSocket server;
    private volatile BluetoothSocket sock;
    private volatile OutputStream out;
    private volatile boolean closing;

    BtLink(Activity a, WebView w) { act = a; web = w; }

    private BluetoothAdapter adapter() {
        try {
            BluetoothManager m = (BluetoothManager) act.getSystemService(Context.BLUETOOTH_SERVICE);
            return m != null ? m.getAdapter() : BluetoothAdapter.getDefaultAdapter();
        } catch (Throwable t) { return null; }
    }
    private boolean hasPerm() {
        return Build.VERSION.SDK_INT < 31 || act.checkSelfPermission("android.permission.BLUETOOTH_CONNECT") == PackageManager.PERMISSION_GRANTED;
    }
    void evt(String type, String data) {
        final String js = "window.__btEvt&&window.__btEvt(" + JSONObject.quote(type) + "," + JSONObject.quote(data == null ? "" : data) + ")";
        act.runOnUiThread(() -> web.evaluateJavascript(js, null));
    }

    @JavascriptInterface public String state() {
        BluetoothAdapter a = adapter();
        if (a == null) return "none";
        if (!hasPerm()) return "noperm";
        try { return a.isEnabled() ? "on" : "off"; } catch (Throwable t) { return "noperm"; }
    }
    @JavascriptInterface public void askPerm() {
        if (Build.VERSION.SDK_INT >= 31) act.runOnUiThread(() -> act.requestPermissions(new String[]{"android.permission.BLUETOOTH_CONNECT"}, REQ_PERM));
        else evt("perm", "ok");
    }
    @JavascriptInterface public void enable() {
        act.runOnUiThread(() -> { try { act.startActivityForResult(new Intent(BluetoothAdapter.ACTION_REQUEST_ENABLE), REQ_ENABLE); } catch (Throwable t) { evt("error", "Bluetoothni yoqib bo'lmadi"); } });
    }
    @JavascriptInterface public void openSettings() {
        act.runOnUiThread(() -> { try { act.startActivity(new Intent(Settings.ACTION_BLUETOOTH_SETTINGS)); } catch (Throwable ignored) { } });
    }
    @JavascriptInterface public String myName() {
        try { BluetoothAdapter a = adapter(); return a != null && hasPerm() ? String.valueOf(a.getName()) : ""; } catch (Throwable t) { return ""; }
    }
    @JavascriptInterface public String paired() {
        JSONArray arr = new JSONArray();
        try {
            BluetoothAdapter a = adapter();
            if (a != null && hasPerm()) {
                Set<BluetoothDevice> set = a.getBondedDevices();
                if (set != null) for (BluetoothDevice d : set) {
                    JSONObject o = new JSONObject(); o.put("name", d.getName() == null ? d.getAddress() : d.getName()); o.put("addr", d.getAddress());
                    try { o.put("phone", d.getBluetoothClass() != null && d.getBluetoothClass().getMajorDeviceClass() == android.bluetooth.BluetoothClass.Device.Major.PHONE); } catch (Throwable ignored) { }
                    arr.put(o);
                }
            }
        } catch (Throwable ignored) { }
        return arr.toString();
    }

    // phone A: wait for the friend
    @JavascriptInterface public void host() {
        close(); closing = false;
        new Thread(() -> {
            try {
                BluetoothAdapter a = adapter();
                server = a.listenUsingRfcommWithServiceRecord("Shaxmat3D", APP_UUID);
                evt("listening", "");
                BluetoothSocket s = server.accept();
                try { server.close(); } catch (Throwable ignored) { }
                server = null;
                attach(s);
            } catch (Throwable t) { if (!closing) evt("error", "Kutish to'xtadi: " + t.getMessage()); }
        }, "bt-host").start();
    }
    // phone B: connect to the chosen paired phone
    @JavascriptInterface public void join(final String addr) {
        close(); closing = false;
        new Thread(() -> {
            BluetoothSocket s = null;
            try {
                BluetoothAdapter a = adapter();
                try { a.cancelDiscovery(); } catch (Throwable ignored) { }
                BluetoothDevice d = a.getRemoteDevice(addr);
                s = d.createRfcommSocketToServiceRecord(APP_UUID);
                s.connect();
                attach(s);
            } catch (Throwable t) {
                try { if (s != null) s.close(); } catch (Throwable ignored) { }
                if (!closing) evt("error", "Ulanib bo'lmadi. Do'stingiz telefonida «O'yin yaratish» bosilganini tekshiring.");
            }
        }, "bt-join").start();
    }
    private void attach(BluetoothSocket s) throws Exception {
        sock = s; out = s.getOutputStream();
        String name = "";
        try { name = s.getRemoteDevice().getName(); } catch (Throwable ignored) { }
        evt("connected", name == null ? "" : name);
        BufferedReader in = new BufferedReader(new InputStreamReader(s.getInputStream(), StandardCharsets.UTF_8));
        try {
            String line;
            while ((line = in.readLine()) != null) evt("msg", line);
        } catch (Throwable ignored) { }
        if (!closing) evt("closed", "");
        close();
    }
    @JavascriptInterface public boolean send(String line) {
        OutputStream o = out;
        if (o == null) return false;
        try { synchronized (this) { o.write((line.replace("\n", " ") + "\n").getBytes(StandardCharsets.UTF_8)); o.flush(); } return true; }
        catch (Throwable t) { evt("closed", ""); return false; }
    }
    @JavascriptInterface public void close() {
        closing = true;
        try { if (server != null) server.close(); } catch (Throwable ignored) { }
        try { if (sock != null) sock.close(); } catch (Throwable ignored) { }
        server = null; sock = null; out = null;
    }
    void onPerm(boolean ok) { evt("perm", ok ? "ok" : "no"); }
    void onEnable(boolean ok) { evt("enabled", ok ? "ok" : "no"); }
}
