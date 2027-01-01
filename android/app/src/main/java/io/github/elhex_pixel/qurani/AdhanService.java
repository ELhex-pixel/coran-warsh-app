package io.github.elhex_pixel.qurani;

import android.app.Notification;
import android.app.NotificationManager;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.res.AssetFileDescriptor;
import android.media.AudioAttributes;
import android.media.MediaPlayer;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.PowerManager;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.os.VibratorManager;

import androidx.core.app.NotificationManagerCompat;

public class AdhanService extends Service {
    public static final String ACTION_STOP = "io.github.elhex_pixel.qurani.ADHAN_STOP";
    static volatile boolean running = false;

    private MediaPlayer player;
    private AdhanScheduler.Item current;
    private boolean finishedNaturally = false;
    private Vibrator vibrator;
    private PowerManager.WakeLock wakeLock;
    private final Handler handler = new Handler(Looper.getMainLooper());

    static Intent intentFor(Context context, AdhanScheduler.Item it) {
        Intent in = new Intent(context, AdhanService.class);
        in.putExtra(AdhanScheduler.EXTRA_KEY, it.key);
        in.putExtra(AdhanScheduler.EXTRA_NAME, it.name);
        in.putExtra(AdhanScheduler.EXTRA_MODE, it.mode);
        in.putExtra(AdhanScheduler.EXTRA_TRACK, it.track);
        in.putExtra(AdhanScheduler.EXTRA_AT, it.at);
        return in;
    }

    static Intent stopIntent(Context context) {
        Intent in = new Intent(context, AdhanService.class);
        in.setAction(ACTION_STOP);
        return in;
    }

    @Override
    public void onCreate() {
        super.onCreate();
        running = true;
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent != null && ACTION_STOP.equals(intent.getAction())) {
            // Bouton إيقاف : tout s'arrête, notification comprise.
            finishedNaturally = false;
            stopPlayback();
            stopSelf();
            return START_NOT_STICKY;
        }
        AdhanScheduler.Item it = new AdhanScheduler.Item();
        it.key = intent != null ? intent.getStringExtra(AdhanScheduler.EXTRA_KEY) : "test";
        it.name = intent != null ? intent.getStringExtra(AdhanScheduler.EXTRA_NAME) : "الصلاة";
        it.mode = intent != null ? intent.getStringExtra(AdhanScheduler.EXTRA_MODE) : "audio";
        it.track = intent != null ? intent.getIntExtra(AdhanScheduler.EXTRA_TRACK, 0) : 0;
        it.at = intent != null ? intent.getLongExtra(AdhanScheduler.EXTRA_AT, System.currentTimeMillis()) : System.currentTimeMillis();
        if (it.name == null || it.name.isEmpty()) it.name = "الصلاة";
        if (it.mode == null || it.mode.isEmpty()) it.mode = "audio";
        current = it;
        finishedNaturally = false;

        Notification notification = AdhanScheduler.baseNotification(this, it)
                .setContentText("جاري تشغيل الأذان…")
                .build();
        startForeground(AdhanScheduler.NOTIFICATION_ID, notification);
        play(it);
        return START_NOT_STICKY;
    }

    private void play(AdhanScheduler.Item it) {
        releasePlayback();
        boolean audio = "audio".equals(it.mode) && it.track > 0;
        boolean vibrate = !"silent".equals(it.mode);
        if (vibrate) startVibration();
        if (audio) {
            try {
                AssetFileDescriptor afd = getAssets().openFd("adhan/azan" + it.track + ".mp3");
                MediaPlayer mp = new MediaPlayer();
                mp.setAudioAttributes(new AudioAttributes.Builder()
                        .setUsage(AudioAttributes.USAGE_ALARM)
                        .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC)
                        .build());
                mp.setDataSource(afd.getFileDescriptor(), afd.getStartOffset(), afd.getLength());
                afd.close();
                mp.setOnCompletionListener(m -> {
                    if (player != m) return;
                    player = null;
                    try { m.release(); } catch (Exception ignored) {}
                    finishNaturally();
                });
                mp.setOnErrorListener((m, what, extra) -> {
                    if (player != m) return true;
                    finishNaturally();
                    return true;
                });
                mp.prepare();
                mp.setVolume(1f, 1f);
                mp.start();
                player = mp;
                PowerManager pm = getSystemService(PowerManager.class);
                if (pm != null) {
                    wakeLock = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "qurani:adhan");
                    wakeLock.acquire(10 * 60 * 1000L);
                }
            } catch (Exception e) {
                // v163 : fichier local absent (build sans assets) -> flux
                // distant du même adhan depuis le site, sinon silence total.
                try {
                    MediaPlayer mp = new MediaPlayer();
                    mp.setAudioAttributes(new AudioAttributes.Builder()
                            .setUsage(AudioAttributes.USAGE_ALARM)
                            .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC)
                            .build());
                    mp.setDataSource("https://elhex-pixel.github.io/coran-warsh-app/Adhan%20mp3/azan" + it.track + ".mp3");
                    mp.setOnCompletionListener(m -> { if (player == m) { player = null; try { m.release(); } catch (Exception ignored) {} finishNaturally(); } });
                    mp.setOnErrorListener((m, what, extra) -> { if (player == m) finishNaturally(); return true; });
                    mp.setOnPreparedListener(m -> { m.setVolume(1f, 1f); m.start(); });
                    player = mp;
                    mp.prepareAsync();
                } catch (Exception e2) {
                    handler.postDelayed(this::finishNaturally, 8000);
                }
            }
        } else {
            handler.postDelayed(this::finishNaturally, 15000);
        }
    }

    private void startVibration() {
        try {
            Vibrator v;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                VibratorManager vm = getSystemService(VibratorManager.class);
                v = vm != null ? vm.getDefaultVibrator() : null;
            } else {
                v = (Vibrator) getSystemService(Context.VIBRATOR_SERVICE);
            }
            if (v != null && v.hasVibrator()) {
                long[] pattern = {0, 800, 600, 800, 600, 800, 600, 1200};
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                    v.vibrate(VibrationEffect.createWaveform(pattern, -1));
                } else {
                    v.vibrate(pattern, -1);
                }
                vibrator = v;
            }
        } catch (Exception ignored) {}
    }

    private void releasePlayback() {
        handler.removeCallbacksAndMessages(null);
        MediaPlayer p = player;
        player = null;
        if (p != null) {
            try { p.setOnCompletionListener(null); } catch (Exception ignored) {}
            try { p.setOnErrorListener(null); } catch (Exception ignored) {}
            try { p.stop(); } catch (Exception ignored) {}
            try { p.release(); } catch (Exception ignored) {}
        }
        if (vibrator != null) {
            try { vibrator.cancel(); } catch (Exception ignored) {}
            vibrator = null;
        }
        if (wakeLock != null) {
            try { if (wakeLock.isHeld()) wakeLock.release(); } catch (Exception ignored) {}
            wakeLock = null;
        }
    }

    /**
     * Fin naturelle de l'adhan : le service s'arrête mais la notification
     * RESTE, balayable — elle ne disparaît pas toute seule (demande de YASS).
     */
    private void finishNaturally() {
        finishedNaturally = true;
        releasePlayback();
        AdhanAlertActivity.finishIfShown();
        try {
            stopForeground(false);
            NotificationManager nm = getSystemService(NotificationManager.class);
            if (nm != null && current != null) {
                nm.notify(AdhanScheduler.NOTIFICATION_ID,
                        AdhanScheduler.finishedNotification(this, current).build());
            }
        } catch (Exception ignored) {}
        stopSelf();
    }

    private void stopPlayback() {
        releasePlayback();
        if (!finishedNaturally) {
            try {
                NotificationManager nm = getSystemService(NotificationManager.class);
                if (nm != null) nm.cancel(AdhanScheduler.NOTIFICATION_ID);
                NotificationManagerCompat.from(this).cancel(AdhanScheduler.NOTIFICATION_ID);
            } catch (Exception ignored) {}
        }
        AdhanAlertActivity.finishIfShown();
    }

    @Override
    public void onDestroy() {
        running = false;
        stopPlayback();
        super.onDestroy();
    }
}
