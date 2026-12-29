package io.github.elhex_pixel.qurani;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * v102 : pont JS -> notification média Android (lecteur « en haut »).
 * Le JavaScript envoie titre/artiste/état ; les boutons de la notification
 * reviennent ici en événements "mediaAction".
 */
@CapacitorPlugin(name = "QuranMedia")
public class QuranMediaPlugin extends Plugin {
    private static QuranMediaPlugin instance;

    @Override
    public void load() {
        instance = this;
    }

    static void dispatch(String action, double seekTimeSeconds) {
        QuranMediaPlugin plugin = instance;
        if (plugin == null) return;
        JSObject data = new JSObject();
        data.put("action", action);
        data.put("seekTime", seekTimeSeconds);
        plugin.notifyListeners("mediaAction", data);
    }

    @PluginMethod
    public void update(PluginCall call) {
        MediaPlaybackService.update(
                getContext(),
                call.getString("title", "قرآني"),
                call.getString("artist", ""),
                call.getString("album", "قرآني"),
                Boolean.TRUE.equals(call.getBoolean("playing", false)),
                numberValue(call, "duration"),
                numberValue(call, "position"),
                Boolean.TRUE.equals(call.getBoolean("canNext", false)),
                Boolean.TRUE.equals(call.getBoolean("canPrev", false)));
        call.resolve();
    }

    /** Les nombres JS arrivent en Integer ou Long selon leur taille :
     *  lire via Number couvre les deux (getLong seul raterait les petits). */
    private static long numberValue(PluginCall call, String name) {
        try {
            Object v = call.getData().opt(name);
            return v instanceof Number ? ((Number) v).longValue() : 0L;
        } catch (Exception e) {
            return 0L;
        }
    }

    @PluginMethod
    public void clear(PluginCall call) {
        MediaPlaybackService.clear(getContext());
        call.resolve();
    }
}
