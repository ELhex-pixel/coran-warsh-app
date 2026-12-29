package io.github.elhex_pixel.qurani;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.media.MediaMetadata;
import android.media.session.MediaSession;
import android.media.session.PlaybackState;
import android.os.Build;
import android.os.IBinder;

/**
 * v102 : lecteur visible « en haut » sur Android (notification + écran
 * verrouillé avec contrôles), comme sur iPhone. Le son reste joué par la
 * WebView ; ce service de premier plan mediaPlayback affiche la notification
 * média et renvoie les actions (lecture/pause/suivant/précédent/arrêt/seek)
 * au JavaScript via QuranMediaPlugin.
 */
public class MediaPlaybackService extends Service {
    static final String ACTION_UPDATE = "io.github.elhex_pixel.qurani.MEDIA_UPDATE";
    static final String ACTION_CLEAR = "io.github.elhex_pixel.qurani.MEDIA_CLEAR";
    static final String ACTION_PLAY = "io.github.elhex_pixel.qurani.MEDIA_PLAY";
    static final String ACTION_PAUSE = "io.github.elhex_pixel.qurani.MEDIA_PAUSE";
    static final String ACTION_STOP = "io.github.elhex_pixel.qurani.MEDIA_STOP";
    static final String ACTION_NEXT = "io.github.elhex_pixel.qurani.MEDIA_NEXT";
    static final String ACTION_PREV = "io.github.elhex_pixel.qurani.MEDIA_PREV";
    private static final String CHANNEL_ID = "media_playback_v1";
    private static final int NOTIFICATION_ID = 4301;

    private MediaSession session;
    private String title = "قرآني";
    private String artist = "";
    private String album = "قرآني";
    private boolean playing = false;
    private boolean canNext = false;
    private boolean canPrev = false;
    private long durationMs = 0;
    private long positionMs = 0;

    static void update(Context context, String title, String artist, String album,
                       boolean playing, long durationMs, long positionMs,
                       boolean canNext, boolean canPrev) {
        Intent in = new Intent(context, MediaPlaybackService.class);
        in.setAction(ACTION_UPDATE);
        in.putExtra("title", title);
        in.putExtra("artist", artist);
        in.putExtra("album", album);
        in.putExtra("playing", playing);
        in.putExtra("duration", durationMs);
        in.putExtra("position", positionMs);
        in.putExtra("canNext", canNext);
        in.putExtra("canPrev", canPrev);
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) context.startForegroundService(in);
            else context.startService(in);
        } catch (Exception ignored) {
            // Android 12+ peut refuser un FGS depuis l'arrière-plan : la
            // Media Session web reste le repli, sans crash.
        }
    }

    static void clear(Context context) {
        Intent in = new Intent(context, MediaPlaybackService.class);
        in.setAction(ACTION_CLEAR);
        try { context.startService(in); } catch (Exception ignored) {}
    }

    @Override
    public void onCreate() {
        super.onCreate();
        ensureChannel();
        session = new MediaSession(this, "QuraniMediaSession");
        session.setCallback(new MediaSession.Callback() {
            @Override public void onPlay() { QuranMediaPlugin.dispatch("play", 0); }
            @Override public void onPause() { QuranMediaPlugin.dispatch("pause", 0); }
            @Override public void onStop() { QuranMediaPlugin.dispatch("stop", 0); }
            @Override public void onSkipToNext() { QuranMediaPlugin.dispatch("next", 0); }
            @Override public void onSkipToPrevious() { QuranMediaPlugin.dispatch("prev", 0); }
            @Override public void onSeekTo(long pos) { QuranMediaPlugin.dispatch("seekto", pos / 1000.0); }
        });
        session.setActive(true);
    }

    @Override
    public IBinder onBind(Intent intent) { return null; }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        String action = intent != null ? intent.getAction() : null;
        if (ACTION_CLEAR.equals(action)) {
            stopForeground(true);
            stopSelf();
            return START_NOT_STICKY;
        }
        if (ACTION_PLAY.equals(action)) { QuranMediaPlugin.dispatch("play", 0); return START_STICKY; }
        if (ACTION_PAUSE.equals(action)) { QuranMediaPlugin.dispatch("pause", 0); return START_STICKY; }
        if (ACTION_NEXT.equals(action)) { QuranMediaPlugin.dispatch("next", 0); return START_STICKY; }
        if (ACTION_PREV.equals(action)) { QuranMediaPlugin.dispatch("prev", 0); return START_STICKY; }
        if (ACTION_STOP.equals(action)) {
            QuranMediaPlugin.dispatch("stop", 0);
            stopForeground(true);
            stopSelf();
            return START_NOT_STICKY;
        }
        if (intent != null) {
            String t = intent.getStringExtra("title");
            if (t != null && !t.isEmpty()) title = t;
            String ar = intent.getStringExtra("artist");
            artist = ar != null ? ar : "";
            String al = intent.getStringExtra("album");
            if (al != null && !al.isEmpty()) album = al;
            playing = intent.getBooleanExtra("playing", playing);
            durationMs = Math.max(0, intent.getLongExtra("duration", durationMs));
            positionMs = Math.max(0, intent.getLongExtra("position", positionMs));
            canNext = intent.getBooleanExtra("canNext", canNext);
            canPrev = intent.getBooleanExtra("canPrev", canPrev);
        }
        updateSession();
        startForeground(NOTIFICATION_ID, buildNotification());
        return START_STICKY;
    }

    private void updateSession() {
        if (session == null) return;
        MediaMetadata.Builder meta = new MediaMetadata.Builder()
                .putString(MediaMetadata.METADATA_KEY_TITLE, title)
                .putString(MediaMetadata.METADATA_KEY_ARTIST, artist)
                .putString(MediaMetadata.METADATA_KEY_ALBUM, album);
        if (durationMs > 0) meta.putLong(MediaMetadata.METADATA_KEY_DURATION, durationMs);
        session.setMetadata(meta.build());
        long actions = PlaybackState.ACTION_PLAY | PlaybackState.ACTION_PAUSE
                | PlaybackState.ACTION_STOP | PlaybackState.ACTION_SEEK_TO;
        if (canNext) actions |= PlaybackState.ACTION_SKIP_TO_NEXT;
        if (canPrev) actions |= PlaybackState.ACTION_SKIP_TO_PREVIOUS;
        session.setPlaybackState(new PlaybackState.Builder()
                .setActions(actions)
                .setState(playing ? PlaybackState.STATE_PLAYING : PlaybackState.STATE_PAUSED,
                        positionMs, playing ? 1f : 0f)
                .build());
    }

    private PendingIntent serviceIntent(String action, int requestCode) {
        Intent in = new Intent(this, MediaPlaybackService.class);
        in.setAction(action);
        return PendingIntent.getService(this, requestCode, in,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    private Notification buildNotification() {
        Intent open = new Intent(this, MainActivity.class);
        open.setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent contentIntent = PendingIntent.getActivity(this, 9301, open,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        Notification.Builder builder = Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
                ? new Notification.Builder(this, CHANNEL_ID)
                : new Notification.Builder(this);
        builder.setSmallIcon(R.drawable.ic_stat_adhan)
                .setContentTitle(title)
                .setContentText(artist.isEmpty() ? album : artist)
                .setSubText(album)
                .setVisibility(Notification.VISIBILITY_PUBLIC)
                .setOngoing(playing)
                .setAutoCancel(false)
                .setContentIntent(contentIntent)
                .setDeleteIntent(serviceIntent(ACTION_STOP, 9302));
        int compactCount = 0;
        if (canPrev) {
            builder.addAction(android.R.drawable.ic_media_previous, "السابق", serviceIntent(ACTION_PREV, 9303));
            compactCount++;
        }
        builder.addAction(playing ? android.R.drawable.ic_media_pause : android.R.drawable.ic_media_play,
                playing ? "إيقاف مؤقت" : "تشغيل",
                serviceIntent(playing ? ACTION_PAUSE : ACTION_PLAY, 9304));
        compactCount++;
        if (canNext) {
            builder.addAction(android.R.drawable.ic_media_next, "التالي", serviceIntent(ACTION_NEXT, 9305));
            compactCount++;
        }
        builder.addAction(android.R.drawable.ic_menu_close_clear_cancel, "إيقاف", serviceIntent(ACTION_STOP, 9306));
        if (session != null) {
            Notification.MediaStyle style = new Notification.MediaStyle()
                    .setMediaSession(session.getSessionToken());
            if (compactCount > 0) {
                int[] compact = new int[Math.min(3, compactCount)];
                for (int i = 0; i < compact.length; i++) compact[i] = i;
                style.setShowActionsInCompactView(compact);
            }
            builder.setStyle(style);
        }
        return builder.build();
    }

    private void ensureChannel() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return;
        NotificationManager nm = getSystemService(NotificationManager.class);
        if (nm == null || nm.getNotificationChannel(CHANNEL_ID) != null) return;
        NotificationChannel ch = new NotificationChannel(CHANNEL_ID, "مشغّل الصوت", NotificationManager.IMPORTANCE_LOW);
        ch.setDescription("التحكم في التلاوة والأذكار من الإشعارات وشاشة القفل");
        ch.setSound(null, null);
        ch.enableVibration(false);
        ch.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
        nm.createNotificationChannel(ch);
    }

    @Override
    public void onDestroy() {
        if (session != null) {
            session.setActive(false);
            session.release();
            session = null;
        }
        super.onDestroy();
    }
}
