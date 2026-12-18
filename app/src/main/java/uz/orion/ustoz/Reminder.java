package uz.orion.ustoz;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import java.text.SimpleDateFormat;
import java.util.Calendar;
import java.util.Date;
import java.util.Locale;
import org.json.JSONArray;
import org.json.JSONObject;

/** Dars va uy vazifasi eslatmalari: har kuni, telefon qayta yoqilganda ham ishlaydi. */
public class Reminder extends BroadcastReceiver {
    private static final String FIRE = "uz.orion.ustoz.FIRE", CH = "dars";
    static final int MAX = 20;
    static SharedPreferences prefs(Context c) { return c.getSharedPreferences("rem", Context.MODE_PRIVATE); }
    static String today() { return new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(new Date()); }

    @Override public void onReceive(Context c, Intent in) {
        if (FIRE.equals(in.getAction())) {
            try {
                JSONArray a = new JSONArray(prefs(c).getString("list", "[]"));
                int i = in.getIntExtra("i", -1);
                if (i >= 0 && i < a.length()) {
                    JSONObject o = a.getJSONObject(i);
                    if (needed(c, o.optString("cond"))) {
                        JSONArray t = o.getJSONArray("texts");
                        show(c, o.optString("cond").startsWith("lesson") ? 1 : 2, o.getString("title"), t.getString(Calendar.getInstance().get(Calendar.DAY_OF_YEAR) % t.length()));
                    }
                }
            } catch (Exception ignored) { }
        }
        schedule(c);
    }

    private static boolean needed(Context c, String cond) {
        SharedPreferences p = prefs(c);
        if (cond.startsWith("lesson")) {
            int done = today().equals(p.getString("day", "")) ? p.getInt("lessons", 0) : 0;
            return done < Integer.parseInt(cond.substring(6));
        }
        return !"hw".equals(cond) || p.getInt("hw", 0) > 0;
    }

    static void schedule(Context c) {
        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        JSONArray a;
        try { a = new JSONArray(prefs(c).getString("list", "[]")); } catch (Exception e) { a = new JSONArray(); }
        int imm = PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT;
        for (int i = 0; i < MAX; i++) {
            PendingIntent pi = PendingIntent.getBroadcast(c, 100 + i, new Intent(c, Reminder.class).setAction(FIRE).putExtra("i", i), imm);
            am.cancel(pi);
            JSONObject o = a.optJSONObject(i);
            if (o == null) continue;
            Calendar k = Calendar.getInstance();
            k.set(Calendar.HOUR_OF_DAY, o.optInt("h")); k.set(Calendar.MINUTE, o.optInt("m")); k.set(Calendar.SECOND, 0); k.set(Calendar.MILLISECOND, 0);
            if (k.getTimeInMillis() <= System.currentTimeMillis() + 1000) k.add(Calendar.DAY_OF_MONTH, 1);
            try {
                if (Build.VERSION.SDK_INT >= 31 && !am.canScheduleExactAlarms()) am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, k.getTimeInMillis(), pi);
                else am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, k.getTimeInMillis(), pi);
            } catch (SecurityException e) { am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, k.getTimeInMillis(), pi); }
        }
    }

    static void show(Context c, int id, String title, String text) {
        NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
        Notification.Builder b;
        if (Build.VERSION.SDK_INT >= 26) {
            NotificationChannel ch = new NotificationChannel(CH, "Dars eslatmalari", NotificationManager.IMPORTANCE_HIGH);
            ch.enableVibration(true); ch.setVibrationPattern(new long[]{0, 500, 200, 500});
            nm.createNotificationChannel(ch);
            b = new Notification.Builder(c, CH);
        } else b = new Notification.Builder(c).setPriority(Notification.PRIORITY_HIGH).setDefaults(Notification.DEFAULT_ALL);
        Intent open = new Intent(c, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        b.setSmallIcon(R.drawable.ic_note).setColor(0xFFC4122F).setContentTitle(title).setContentText(text).setStyle(new Notification.BigTextStyle().bigText(text))
                .setAutoCancel(true).setCategory(Notification.CATEGORY_REMINDER)
                .setContentIntent(PendingIntent.getActivity(c, 1, open, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT));
        try { nm.notify(id, b.build()); } catch (SecurityException ignored) { }
    }
}
