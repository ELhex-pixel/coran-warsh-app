package io.github.elhex_pixel.qurani;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Canvas;
import android.graphics.Paint;
import android.graphics.Rect;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;

import androidx.core.app.NotificationCompat;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.ArrayList;
import java.util.List;

final class AdhanScheduler {
    static final String CHANNEL_ID = "adhan_alerts_v2";
    static final String REMINDER_CHANNEL_ID = "adhan_reminders_v3"; // v166 : nouveau canal son+vibration (v2 immuable sans vibration)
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
    static final String EXTRA_KIND = "kind";
    static final String EXTRA_TITLE = "title";
    static final String EXTRA_BODY = "body";

    static class Item {
        String key = "";
        String name = "";
        String mode = "audio";
        int track = 0;
        long at = 0;
        // v102 : "adhan" (défaut), "pre" (rappel 5 min avant), "dua" (doua du jour)
        String kind = "adhan";
        String title = "";
        String body = "";
    }

    private AdhanScheduler() {}

    static void ensureChannel(Context context) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return;
        NotificationManager nm = context.getSystemService(NotificationManager.class);
        if (nm == null || nm.getNotificationChannel(CHANNEL_ID) != null) return;
        NotificationChannel ch = new NotificationChannel(CHANNEL_ID, "أذان الصلاة", NotificationManager.IMPORTANCE_HIGH);
        ch.setDescription("تنبيهات مواقيت الصلاة والأذان");
        // v163 : le canal v1 était créé sans son ni vibration et Android
        // rend ce réglage immuable : nouveau canal v2 avec son d'alarme
        // système + vibration, pour que l'adhan s'entende même si le
        // service audio est refusé en arrière-plan.
        ch.setSound(android.media.RingtoneManager.getDefaultUri(android.media.RingtoneManager.TYPE_ALARM),
                new android.media.AudioAttributes.Builder()
                        .setUsage(android.media.AudioAttributes.USAGE_ALARM)
                        .setContentType(android.media.AudioAttributes.CONTENT_TYPE_SONIFICATION)
                        .build());
        ch.enableVibration(true);
        ch.setVibrationPattern(new long[]{0, 800, 600, 800, 600, 1200});
        ch.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
        // v166 : respecter le mode silencieux / Ne pas déranger du téléphone, ne rien forcer.
        nm.createNotificationChannel(ch);
    }

    static void ensureReminderChannel(Context context) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return;
        NotificationManager nm = context.getSystemService(NotificationManager.class);
        if (nm == null || nm.getNotificationChannel(REMINDER_CHANNEL_ID) != null) return;
        NotificationChannel ch = new NotificationChannel(REMINDER_CHANNEL_ID, "تذكيرات الصلاة والدعاء", NotificationManager.IMPORTANCE_HIGH);
        ch.setDescription("منبّه قبل الأذان بخمس دقائق ودعاء اليوم");
        // v166 demande YASS : son de notification + vibration sur rappel, doua, مراجعة, test.
        ch.setSound(android.media.RingtoneManager.getDefaultUri(android.media.RingtoneManager.TYPE_NOTIFICATION),
                new android.media.AudioAttributes.Builder()
                        .setUsage(android.media.AudioAttributes.USAGE_NOTIFICATION)
                        .setContentType(android.media.AudioAttributes.CONTENT_TYPE_SONIFICATION)
                        .build());
        ch.enableVibration(true);
        ch.setVibrationPattern(new long[]{0, 200, 100, 200});
        ch.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
        nm.createNotificationChannel(ch);
    }

    static int notificationIdFor(Item it) {
        if (it == null || "adhan".equals(it.kind)) return NOTIFICATION_ID;
        return 4400 + Math.abs((it.key + "@" + it.at).hashCode() % 400);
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
            it.kind = o.optString("kind", "adhan");
            it.title = o.optString("title", "");
            it.body = o.optString("body", "");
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
        in.putExtra(EXTRA_KIND, it.kind);
        in.putExtra(EXTRA_TITLE, it.title);
        in.putExtra(EXTRA_BODY, it.body);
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

    /** v154 : logo grand et net, avec marge bleu nuit pour que les masques
     *  ronds/arrondis des vrais Android ne rognent jamais l'emblème doré. */
    static Bitmap paddedNotificationIcon(Context context) {
        Bitmap source = BitmapFactory.decodeResource(context.getResources(), R.mipmap.ic_launcher);
        if (source == null) return null;
        int size = 384;
        int inner = Math.round(size * 0.82f);
        int offset = (size - inner) / 2;
        Bitmap out = Bitmap.createBitmap(size, size, Bitmap.Config.ARGB_8888);
        Canvas canvas = new Canvas(out);
        canvas.drawColor(Color.rgb(0x07, 0x14, 0x26));
        Paint paint = new Paint(Paint.ANTI_ALIAS_FLAG | Paint.FILTER_BITMAP_FLAG);
        canvas.drawBitmap(source, null, new Rect(offset, offset, offset + inner, offset + inner), paint);
        return out;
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
                .setLargeIcon(paddedNotificationIcon(context))
                .setSubText("قرآني")
                .setContentTitle("حان وقت صلاة " + it.name)
                .setContentText("مواقيت الصلاة — قرآني")
                .setCategory(NotificationCompat.CATEGORY_ALARM)
                .setPriority(NotificationCompat.PRIORITY_MAX)
                .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
                .setAutoCancel(false)
                // v102 (demande de YASS) : notification balayable — un glissement
                // sur le côté l'enlève, l'adhan continue ; bouton إيقاف conservé.
                .setOngoing(false)
                .setContentIntent(contentIntent)
                .addAction(0, "إيقاف", stopIntent);
    }

    /** Notification finale après l'adhan : elle ne disparaît pas toute seule,
     *  l'utilisateur l'enlève en la balayant (demande de YASS, v102). */
    static NotificationCompat.Builder finishedNotification(Context context, Item it) {
        ensureChannel(context);
        Intent open = new Intent(context, MainActivity.class);
        open.setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent contentIntent = PendingIntent.getActivity(context, 9003, open,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        return new NotificationCompat.Builder(context, CHANNEL_ID)
                .setSmallIcon(R.drawable.ic_stat_adhan)
                .setLargeIcon(paddedNotificationIcon(context))
                .setSubText("قرآني")
                .setContentTitle("انتهى أذان " + it.name)
                .setContentText("اسحب الإشعار لإزالته — قرآني")
                .setCategory(NotificationCompat.CATEGORY_ALARM)
                .setPriority(NotificationCompat.PRIORITY_DEFAULT)
                .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
                .setAutoCancel(true)
                .setOngoing(false)
                .setContentIntent(contentIntent);
    }

    /** Rappel avant l'adhan / doua du jour : simple notification balayable. */
    static NotificationCompat.Builder reminderNotification(Context context, Item it) {
        ensureReminderChannel(context);
        Intent open = new Intent(context, MainActivity.class);
        open.setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent contentIntent = PendingIntent.getActivity(context, 9004, open,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        String title = it.title != null && !it.title.isEmpty() ? it.title : it.name;
        String body = it.body != null ? it.body : "";
        // v151 : notification moderne (demande YASS) — grande icône logo
        // bleu nuit/doré, couleur, vibration douce, actions ouvrir/لاحقاً.
        String openLabel = "review".equals(it.kind) ? "افتح المراجعة"
                : "dua".equals(it.kind) ? "افتح الدعاء" : "افتح الصلاة";
        Intent later = new Intent(context, AdhanAlarmReceiver.class);
        later.setAction("io.github.elhex_pixel.qurani.NOTIF_LATER");
        PendingIntent laterIntent = PendingIntent.getBroadcast(context, 9005, later,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        return new NotificationCompat.Builder(context, REMINDER_CHANNEL_ID)
                .setSmallIcon(R.drawable.ic_stat_adhan)
                .setLargeIcon(paddedNotificationIcon(context))
                .setSubText("قرآني")
                .setColor(Color.rgb(0x1B, 0x2A, 0x44))
                .setContentTitle(title)
                .setContentText(body)
                .setStyle(new NotificationCompat.BigTextStyle().bigText(body))
                .setVibrate(new long[]{0, 200, 100, 200})
                .setDefaults(NotificationCompat.DEFAULT_SOUND | NotificationCompat.DEFAULT_VIBRATE)
                .setPriority(NotificationCompat.PRIORITY_HIGH)
                .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
                .setAutoCancel(true)
                .setOngoing(false)
                .setContentIntent(contentIntent)
                .addAction(0, openLabel, contentIntent)
                .addAction(0, "لاحقاً", laterIntent);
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
