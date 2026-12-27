package io.github.elhex_pixel.qurani;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.os.Build;

import androidx.core.app.NotificationCompat;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.ArrayList;
import java.util.List;

final class AdhanScheduler {
    static final String CHANNEL_ID = "adhan_alerts_v1";
    static final String PREFS = "adhan_scheduler";
    static final String KEY_ITEMS = "items";
    static final int NOTIFICATION_ID = 4201;
    static final String ACTION_FIRE = "io.github.elhex_pixel.qurani.ADHAN_FIRE";
    static final String ACTION_TEST = "io.github.elhex_pixel.qurani.ADHAN_TEST";
    static final String EXTRA_KEY = "prayer_key";
    static final String EXTRA_NAME = "prayer_name";
    static final String EXTRA_MODE = "mode";
    static final String EXTRA_TRACK = "track";
    static final String EXTRA_AT = "at";

    static class Item {
        String key = "";
        String name = "";
        String mode = "audio";
        int track = 0;
        long at = 0;
    }

    private AdhanScheduler() {}

    static void ensureChannel(Context context) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return;
        NotificationManager nm = context.getSystemService(NotificationManager.class);
        if (nm == null || nm.getNotificationChannel(CHANNEL_ID) != null) return;
        NotificationChannel ch = new NotificationChannel(CHANNEL_ID, "أذان الصلاة", NotificationManager.IMPORTANCE_HIGH);
        ch.setDescription("تنبيهات مواقيت الصلاة والأذان");
        ch.setSound(null, null);
        ch.enableVibration(false);
        ch.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
        ch.setBypassDnd(true);
        nm.createNotificationChannel(ch);
    }

    static List<Item> parseItems(JSONArray arr) {
        List<Item> items = new ArrayList<>();
        if (arr == null) return items;
        for (int i = 0; i < arr.length(); i++) {
            JSONObject o = arr.optJSONObject(i);
            if (o == null) continue;
            Item it = new Item();
            it.key = o.optString("key", "");
            it.name = o.optString("name", it.key);
            it.mode = o.optString("mode", "audio");
            it.track = o.optInt("track", 0);
            it.at = o.optLong("at", 0);
            if (it.key.isEmpty() || it.at <= 0) continue;
            items.add(it);
        }
        return items;
    }

    static boolean canExact(AlarmManager am) {
        if (am == null) return false;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) return am.canScheduleExactAlarms();
        return true;
    }

    private static Intent fireIntent(Context context, Item it) {
        Intent in = new Intent(context, AdhanAlarmReceiver.class);
        in.setAction(ACTION_FIRE);
        in.setData(Uri.parse("adhan://fire/" + it.at + "/" + it.key));
        in.putExtra(EXTRA_KEY, it.key);
        in.putExtra(EXTRA_NAME, it.name);
        in.putExtra(EXTRA_MODE, it.mode);
        in.putExtra(EXTRA_TRACK, it.track);
        in.putExtra(EXTRA_AT, it.at);
        return in;
    }

    private static PendingIntent pendingFor(Context context, Item it, int requestCode, boolean noCreate) {
        int flags = PendingIntent.FLAG_IMMUTABLE | (noCreate ? PendingIntent.FLAG_NO_CREATE : PendingIntent.FLAG_UPDATE_CURRENT);
        return PendingIntent.getBroadcast(context, requestCode, fireIntent(context, it), flags);
    }

    private static void cancelStored(Context context, AlarmManager am, String raw) {
        if (am == null || raw == null) return;
        try {
            JSONArray old = new JSONArray(raw);
            for (int i = 0; i < old.length(); i++) {
                JSONObject o = old.optJSONObject(i);
                if (o == null) continue;
                Item it = new Item();
                it.key = o.optString("key", "");
                it.at = o.optLong("at", 0);
                if (it.key.isEmpty() || it.at <= 0) continue;
                PendingIntent pi = pendingFor(context, it, i, true);
                if (pi != null) {
                    am.cancel(pi);
                    pi.cancel();
                }
            }
        } catch (Exception ignored) {}
    }

    static void replaceSchedule(Context context, JSONArray items) {
        ensureChannel(context);
        SharedPreferences prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        AlarmManager am = context.getSystemService(AlarmManager.class);
        cancelStored(context, am, prefs.getString(KEY_ITEMS, "[]"));

        JSONArray safeItems = items != null ? items : new JSONArray();
        List<Item> list = parseItems(safeItems);
        long now = System.currentTimeMillis();
        if (am != null) {
            for (int i = 0; i < list.size(); i++) {
                Item it = list.get(i);
                if (it.at <= now) continue;
                PendingIntent pi = pendingFor(context, it, i, false);
                try {
                    if (canExact(am)) am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, it.at, pi);
                    else am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, it.at, pi);
                } catch (SecurityException e) {
                    am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, it.at, pi);
                }
            }
        }
        prefs.edit().putString(KEY_ITEMS, safeItems.toString()).apply();
    }

    static void rescheduleFromStorage(Context context) {
        SharedPreferences prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        try {
            replaceSchedule(context, new JSONArray(prefs.getString(KEY_ITEMS, "[]")));
        } catch (Exception ignored) {}
    }

    static int countUpcoming(Context context) {
        SharedPreferences prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        long now = System.currentTimeMillis();
        int count = 0;
        try {
            for (Item it : parseItems(new JSONArray(prefs.getString(KEY_ITEMS, "[]")))) {
                if (it.at > now) count++;
            }
        } catch (Exception ignored) {}
        return count;
    }

    static NotificationCompat.Builder baseNotification(Context context, Item it) {
        ensureChannel(context);
        Intent open = AdhanAlertActivity.intentFor(context, it);
        PendingIntent contentIntent = PendingIntent.getActivity(context, 9001, open,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        Intent stop = AdhanService.stopIntent(context);
        PendingIntent stopIntent = PendingIntent.getService(context, 9002, stop,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        return new NotificationCompat.Builder(context, CHANNEL_ID)
                .setSmallIcon(R.drawable.ic_stat_adhan)
                .setContentTitle("حان وقت صلاة " + it.name)
                .setContentText("مواقيت الصلاة — قرآني")
                .setCategory(NotificationCompat.CATEGORY_ALARM)
                .setPriority(NotificationCompat.PRIORITY_MAX)
                .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
                .setAutoCancel(false)
                .setOngoing(true)
                .setContentIntent(contentIntent)
                .addAction(0, "إيقاف", stopIntent)
                .setDeleteIntent(stopIntent);
    }

    static void triggerTest(Context context) {
        Item it = new Item();
        it.key = "test";
        it.name = "تجريبية";
        it.mode = "audio";
        it.track = 1;
        it.at = System.currentTimeMillis();
        Intent in = new Intent(context, AdhanAlarmReceiver.class);
        in.setAction(ACTION_TEST);
        in.putExtra(EXTRA_KEY, it.key);
        in.putExtra(EXTRA_NAME, it.name);
        in.putExtra(EXTRA_MODE, it.mode);
        in.putExtra(EXTRA_TRACK, it.track);
        in.putExtra(EXTRA_AT, it.at);
        context.sendBroadcast(in);
    }
}
