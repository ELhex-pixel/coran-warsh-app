package io.github.elhex_pixel.qurani;

import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.os.Build;

import androidx.core.app.NotificationCompat;

public class AdhanAlarmReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context context, Intent intent) {
        if (intent == null) return;
        String action = intent.getAction();
        if (!AdhanScheduler.ACTION_FIRE.equals(action) && !AdhanScheduler.ACTION_TEST.equals(action)) return;

        AdhanScheduler.Item it = new AdhanScheduler.Item();
        it.key = intent.getStringExtra(AdhanScheduler.EXTRA_KEY);
        it.name = intent.getStringExtra(AdhanScheduler.EXTRA_NAME);
        it.mode = intent.getStringExtra(AdhanScheduler.EXTRA_MODE);
        it.track = intent.getIntExtra(AdhanScheduler.EXTRA_TRACK, 0);
        it.at = intent.getLongExtra(AdhanScheduler.EXTRA_AT, System.currentTimeMillis());
        it.kind = intent.getStringExtra(AdhanScheduler.EXTRA_KIND);
        it.title = intent.getStringExtra(AdhanScheduler.EXTRA_TITLE);
        it.body = intent.getStringExtra(AdhanScheduler.EXTRA_BODY);
        if (it.kind == null || it.kind.isEmpty()) it.kind = "adhan";
        if (it.key == null || it.key.isEmpty()) it.key = "test";
        if (it.name == null || it.name.isEmpty()) it.name = "الصلاة";
        if (it.mode == null || it.mode.isEmpty()) it.mode = "audio";

        // v102 : rappel 5 min avant l'adhan / doua du jour = simple
        // notification balayable, pas de service ni d'écran plein écran.
        if ("pre".equals(it.kind) || "dua".equals(it.kind) || "review".equals(it.kind)) {
            NotificationManager rnm = context.getSystemService(NotificationManager.class);
            if (rnm != null) {
                try {
                    rnm.notify(AdhanScheduler.notificationIdFor(it),
                            AdhanScheduler.reminderNotification(context, it).build());
                } catch (SecurityException ignored) {}
            }
            return;
        }
        AdhanScheduler.ensureChannel(context);
        NotificationCompat.Builder builder = AdhanScheduler.baseNotification(context, it);
        boolean withAlarmUi = !"silent".equals(it.mode);
        if (withAlarmUi) {
            Intent fullScreen = AdhanAlertActivity.intentFor(context, it);
            PendingIntent fsPi = PendingIntent.getActivity(context, 9100, fullScreen,
                    PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
            builder.setFullScreenIntent(fsPi, true);
        }
        NotificationManager nm = context.getSystemService(NotificationManager.class);
        if (nm != null) {
            try {
                nm.notify(AdhanScheduler.NOTIFICATION_ID, builder.build());
            } catch (SecurityException ignored) {}
        }
        if (withAlarmUi) {
            try {
                Intent svc = AdhanService.intentFor(context, it);
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) context.startForegroundService(svc);
                else context.startService(svc);
            } catch (Exception ignored) {
                // Android 12+ peut refuser un FGS depuis l'arrière-plan : l'écran plein écran relancera le service.
            }
        }
    }
}
