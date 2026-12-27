package io.github.elhex_pixel.qurani;

import android.Manifest;
import android.app.Activity;
import android.app.AlarmManager;
import android.app.NotificationManager;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.os.PowerManager;
import android.provider.Settings;

import androidx.core.app.ActivityCompat;
import androidx.core.app.NotificationManagerCompat;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.util.ArrayList;
import java.util.List;

@CapacitorPlugin(name = "AdhanScheduler")
public class AdhanSchedulerPlugin extends Plugin {
    private static final int REQ_RUNTIME = 7301;
    private static final String KEY_ASKED = "asked_runtime";

    @PluginMethod
    public void schedule(PluginCall call) {
        JSArray items = call.getArray("items");
        AdhanScheduler.replaceSchedule(getContext(), items != null ? items : new JSArray());
        JSObject ret = new JSObject();
        ret.put("scheduledCount", AdhanScheduler.countUpcoming(getContext()));
        call.resolve(ret);
    }

    @PluginMethod
    public void getStatus(PluginCall call) {
        Context ctx = getContext();
        JSObject ret = new JSObject();
        boolean notif;
        if (Build.VERSION.SDK_INT >= 33) {
            notif = ctx.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED;
        } else {
            notif = NotificationManagerCompat.from(ctx).areNotificationsEnabled();
        }
        ret.put("notifications", notif ? "granted" : "prompt");
        AlarmManager am = ctx.getSystemService(AlarmManager.class);
        ret.put("exactAlarm", am != null && AdhanScheduler.canExact(am));
        boolean fullScreen = true;
        if (Build.VERSION.SDK_INT >= 34) {
            NotificationManager nm = ctx.getSystemService(NotificationManager.class);
            fullScreen = nm == null || nm.canUseFullScreenIntent();
        }
        ret.put("fullScreen", fullScreen);
        PowerManager pm = ctx.getSystemService(PowerManager.class);
        ret.put("batteryUnrestricted", pm != null && pm.isIgnoringBatteryOptimizations(ctx.getPackageName()));
        ret.put("scheduledCount", AdhanScheduler.countUpcoming(ctx));
        ret.put("locationGranted", ctx.checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED
                || ctx.checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED);
        call.resolve(ret);
    }

    @PluginMethod
    public void requestNotificationPermission(PluginCall call) {
        requestRuntimePermissions(false);
        call.resolve();
    }

    @PluginMethod
    public void ensurePermissions(PluginCall call) {
        Context ctx = getContext();
        SharedPreferences prefs = ctx.getSharedPreferences(AdhanScheduler.PREFS, Context.MODE_PRIVATE);
        boolean asked = prefs.getBoolean(KEY_ASKED, false);
        if (asked) {
            // Demande uniquement les permissions encore manquantes (sans relancer si déjà refusées)
            requestRuntimePermissions(false);
        } else {
            prefs.edit().putBoolean(KEY_ASKED, true).apply();
            requestRuntimePermissions(true);
        }
        AdhanScheduler.ensureChannel(ctx);
        call.resolve();
    }

    @PluginMethod
    public void requestPermissions(PluginCall call) {
        requestRuntimePermissions(false);
        openMissingSettings();
        call.resolve();
    }

    @PluginMethod
    public void testAdhan(PluginCall call) {
        try {
            AdhanScheduler.triggerTest(getContext());
            call.resolve();
        } catch (Exception e) {
            call.reject("test_failed", e);
        }
    }

    private void requestRuntimePermissions(boolean includeLocation) {
        Activity act = getActivity();
        if (act == null) return;
        List<String> needed = new ArrayList<>();
        if (Build.VERSION.SDK_INT >= 33
                && act.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
            needed.add(Manifest.permission.POST_NOTIFICATIONS);
        }
        if (includeLocation || act.checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) != PackageManager.PERMISSION_GRANTED) {
            if (act.checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) != PackageManager.PERMISSION_GRANTED) {
                needed.add(Manifest.permission.ACCESS_FINE_LOCATION);
            }
            if (act.checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION) != PackageManager.PERMISSION_GRANTED) {
                needed.add(Manifest.permission.ACCESS_COARSE_LOCATION);
            }
        }
        if (!needed.isEmpty()) {
            ActivityCompat.requestPermissions(act, needed.toArray(new String[0]), REQ_RUNTIME);
        }
    }

    private void openMissingSettings() {
        final Activity act = getActivity();
        if (act == null) return;
        final Context ctx = getContext();
        Handler handler = new Handler(Looper.getMainLooper());
        long delay = 600;

        AlarmManager am = ctx.getSystemService(AlarmManager.class);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S && am != null && !am.canScheduleExactAlarms()) {
            final long d = delay;
            handler.postDelayed(() -> {
                try {
                    act.startActivity(new Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM,
                            Uri.parse("package:" + ctx.getPackageName())));
                } catch (Exception e) {
                    try { act.startActivity(new Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM)); } catch (Exception ignored) {}
                }
            }, d);
            delay += 900;
        }
        if (Build.VERSION.SDK_INT >= 34) {
            NotificationManager nm = ctx.getSystemService(NotificationManager.class);
            if (nm != null && !nm.canUseFullScreenIntent()) {
                final long d = delay;
                handler.postDelayed(() -> {
                    try {
                        act.startActivity(new Intent(Settings.ACTION_MANAGE_APP_USE_FULL_SCREEN_INTENT,
                                Uri.parse("package:" + ctx.getPackageName())));
                    } catch (Exception ignored) {}
                }, d);
                delay += 900;
            }
        }
        PowerManager pm = ctx.getSystemService(PowerManager.class);
        if (pm != null && !pm.isIgnoringBatteryOptimizations(ctx.getPackageName())) {
            final long d = delay;
            handler.postDelayed(() -> {
                try {
                    act.startActivity(new Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS));
                } catch (Exception ignored) {}
            }, d);
        }
    }
}
