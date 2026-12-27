package io.github.elhex_pixel.qurani;

import android.app.NotificationManager;
import android.content.Context;
import android.content.Intent;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.os.Build;
import android.os.Bundle;
import android.view.Gravity;
import android.view.View;
import android.view.WindowManager;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.app.Activity;

import androidx.appcompat.app.AppCompatActivity;

import java.lang.ref.WeakReference;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;

public class AdhanAlertActivity extends AppCompatActivity {
    private static WeakReference<AdhanAlertActivity> current;
    private AdhanScheduler.Item item = new AdhanScheduler.Item();
    private TextView nameView;
    private TextView timeView;

    static Intent intentFor(Context context, AdhanScheduler.Item it) {
        Intent in = new Intent(context, AdhanAlertActivity.class);
        in.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        in.putExtra(AdhanScheduler.EXTRA_KEY, it.key);
        in.putExtra(AdhanScheduler.EXTRA_NAME, it.name);
        in.putExtra(AdhanScheduler.EXTRA_MODE, it.mode);
        in.putExtra(AdhanScheduler.EXTRA_TRACK, it.track);
        in.putExtra(AdhanScheduler.EXTRA_AT, it.at);
        return in;
    }

    static void finishIfShown() {
        final AdhanAlertActivity act = current != null ? current.get() : null;
        if (act == null) return;
        act.runOnUiThread(() -> {
            try { act.finish(); } catch (Exception ignored) {}
        });
    }

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        current = new WeakReference<>(this);
        showOverLockScreen();
        readItem(getIntent());
        buildUi();
        ensureServiceRunning();
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        showOverLockScreen();
        readItem(intent);
        if (nameView != null) nameView.setText(item.name);
        if (timeView != null) timeView.setText(formatTime(item.at));
    }

    @Override
    protected void onDestroy() {
        AdhanAlertActivity act = current != null ? current.get() : null;
        if (act == this) current = null;
        super.onDestroy();
    }

    private void showOverLockScreen() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) {
            setShowWhenLocked(true);
            setTurnScreenOn(true);
        }
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON
                | WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED
                | WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON
                | WindowManager.LayoutParams.FLAG_DISMISS_KEYGUARD
                | WindowManager.LayoutParams.FLAG_ALLOW_LOCK_WHILE_SCREEN_ON);
    }

    private void readItem(Intent intent) {
        AdhanScheduler.Item it = new AdhanScheduler.Item();
        if (intent != null) {
            it.key = intent.getStringExtra(AdhanScheduler.EXTRA_KEY);
            it.name = intent.getStringExtra(AdhanScheduler.EXTRA_NAME);
            it.mode = intent.getStringExtra(AdhanScheduler.EXTRA_MODE);
            it.track = intent.getIntExtra(AdhanScheduler.EXTRA_TRACK, 0);
            it.at = intent.getLongExtra(AdhanScheduler.EXTRA_AT, System.currentTimeMillis());
        }
        if (it.key == null || it.key.isEmpty()) it.key = "test";
        if (it.name == null || it.name.isEmpty()) it.name = "الصلاة";
        if (it.mode == null || it.mode.isEmpty()) it.mode = "audio";
        if (it.at <= 0) it.at = System.currentTimeMillis();
        item = it;
    }

    private String formatTime(long at) {
        try {
            return new SimpleDateFormat("HH:mm", Locale.US).format(new Date(at));
        } catch (Exception e) {
            return "";
        }
    }

    private void buildUi() {
        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setGravity(Gravity.CENTER);
        root.setPadding(dp(32), dp(48), dp(32), dp(48));
        GradientDrawable bg = new GradientDrawable(GradientDrawable.Orientation.TOP_BOTTOM,
                new int[]{Color.parseColor("#26344D"), Color.parseColor("#3D4E68")});
        root.setBackground(bg);

        TextView kicker = new TextView(this);
        kicker.setText("حان وقت صلاة");
        kicker.setTextColor(Color.parseColor("#D9B57A"));
        kicker.setTextSize(20);
        kicker.setGravity(Gravity.CENTER);
        root.addView(kicker);

        nameView = new TextView(this);
        nameView.setText(item.name);
        nameView.setTextColor(Color.WHITE);
        nameView.setTextSize(52);
        nameView.setTypeface(Typeface.DEFAULT_BOLD);
        nameView.setGravity(Gravity.CENTER);
        LinearLayout.LayoutParams nameLp = new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.WRAP_CONTENT, LinearLayout.LayoutParams.WRAP_CONTENT);
        nameLp.topMargin = dp(12);
        root.addView(nameView, nameLp);

        timeView = new TextView(this);
        timeView.setText(formatTime(item.at));
        timeView.setTextColor(Color.parseColor("#E8C48A"));
        timeView.setTextSize(30);
        timeView.setGravity(Gravity.CENTER);
        timeView.setLayoutDirection(View.LAYOUT_DIRECTION_LTR);
        LinearLayout.LayoutParams timeLp = new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.WRAP_CONTENT, LinearLayout.LayoutParams.WRAP_CONTENT);
        timeLp.topMargin = dp(8);
        root.addView(timeView, timeLp);

        View spacer = new View(this);
        root.addView(spacer, new LinearLayout.LayoutParams(1, dp(48)));

        Button stop = new Button(this);
        stop.setText("إيقاف الأذان");
        stop.setAllCaps(false);
        stop.setTextColor(Color.parseColor("#26344D"));
        stop.setTextSize(20);
        stop.setTypeface(Typeface.DEFAULT_BOLD);
        GradientDrawable btnBg = new GradientDrawable();
        btnBg.setShape(GradientDrawable.RECTANGLE);
        btnBg.setCornerRadius(dp(32));
        btnBg.setColor(Color.parseColor("#C3924D"));
        stop.setBackground(btnBg);
        stop.setPadding(dp(40), dp(16), dp(40), dp(16));
        stop.setOnClickListener(v -> stopAdhan());
        root.addView(stop, new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.WRAP_CONTENT, LinearLayout.LayoutParams.WRAP_CONTENT));

        setContentView(root);
    }

    private int dp(int value) {
        return Math.round(value * getResources().getDisplayMetrics().density);
    }

    private void ensureServiceRunning() {
        if ("silent".equals(item.mode)) return;
        if (AdhanService.running) return;
        try {
            Intent svc = AdhanService.intentFor(this, item);
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) startForegroundService(svc);
            else startService(svc);
        } catch (Exception ignored) {}
    }

    private void stopAdhan() {
        try {
            startService(AdhanService.stopIntent(this));
        } catch (Exception ignored) {}
        try {
            NotificationManager nm = getSystemService(NotificationManager.class);
            if (nm != null) nm.cancel(AdhanScheduler.NOTIFICATION_ID);
        } catch (Exception ignored) {}
        finish();
    }

    @Override
    public void onBackPressed() {
        // L'adhan continue jusqu'à la fin ou l'appui sur « إيقاف الأذان »
        moveTaskToBack(true);
    }
}
