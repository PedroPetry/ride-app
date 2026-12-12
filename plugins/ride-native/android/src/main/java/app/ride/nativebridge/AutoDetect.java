package app.ride.nativebridge;

import android.annotation.SuppressLint;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.SystemClock;
import androidx.core.app.NotificationCompat;
import androidx.core.content.ContextCompat;
import com.getcapacitor.JSObject;
import com.google.android.gms.location.ActivityRecognition;
import com.google.android.gms.location.ActivityTransition;
import com.google.android.gms.location.ActivityTransitionEvent;
import com.google.android.gms.location.ActivityTransitionRequest;
import com.google.android.gms.location.ActivityTransitionResult;
import com.google.android.gms.location.DetectedActivity;
import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Date;
import java.util.List;
import java.util.Locale;
import org.json.JSONArray;
import org.json.JSONObject;

/**
 * Automatic trips: Ride notices movement even when the person forgot to start the trip (motorbike without Bluetooth,
 * car whose radio is not registered) and asks whether it was their vehicle before anything reaches the odometer.
 *
 * How it works on Android:
 *  1. Google's Activity Recognition says "in a vehicle" (low battery, works with Ride closed): ActivityTransitionReceiver.
 *  2. TripService starts a "probe": it records the GPS quietly and only believes the movement when the speed stays at or
 *     above the limit (default 30 km/h) for the chosen time (default 15 s), so bikes and walking never trigger it.
 *     The last known position (if recent) is kept as the starting point, so the stretch already driven is recovered.
 *  3. Question 1 (silent banner): "Movimento detectado. Era o seu veículo?" with one button per vehicle and "Não fui eu".
 *  4. After 5 minutes stopped the trip is closed and, if nobody answered, question 2 comes with the distance.
 *  5. Unanswered trips wait in the app as "viagem pendente" for the chosen number of days. Nothing reaches the odometer
 *     before an answer. "Não fui eu" throws the whole trip away.
 */
final class AutoDetect {
    private AutoDetect() {}

    static final String CH_START = "ride_auto_start";
    static final String CH_ASK = "ride_auto_ask";
    static final String CH_DONE = "ride_auto_done";
    static final int ID_START = 4712, ID_ASK = 4713, ID_DONE = 4714;

    // ---------- settings (sent by the web app inside the profiles) ----------
    static JSONObject cfg() {
        JSONObject c = RideStore.profiles().optJSONObject("autoDetect");
        return c == null ? new JSONObject() : c;
    }
    static boolean enabled() { return cfg().optBoolean("on"); }
    static double thrKmh() { return Math.max(10, cfg().optDouble("thrKmh", 30)); }
    static long durMs() { return (long) (Math.max(5, cfg().optDouble("durSec", 15)) * 1000); }
    static long pendingMs() { return (long) (Math.max(1, cfg().optDouble("pendingDays", 7)) * 86400000L); }

    static boolean hasPermission(Context ctx) {
        if (Build.VERSION.SDK_INT < 29) return true; // before Android 10 the permission is not a runtime one
        return ContextCompat.checkSelfPermission(ctx, "android.permission.ACTIVITY_RECOGNITION") == PackageManager.PERMISSION_GRANTED;
    }

    // ---------- Activity Recognition (registration) ----------
    /**
     * Registers or removes the "in a vehicle" updates to match the setting. Registration is lost at every reboot, so it is
     * repeated after boot, after an update of Ride and every time Ride is opened (force).
     */
    static void sync(Context ctx, boolean force) {
        RideStore.init(ctx);
        try {
            boolean want = enabled() && hasPermission(ctx);
            int boot = RideStore.bootId() + 1, reg = RideStore.autoReg();
            if (want) {
                if (force || reg != boot) { register(ctx); RideStore.setAutoReg(boot); }
                RideStore.purgeStaleAuto(pendingMs());
            } else if (reg != 0) {
                unregister(ctx);
                RideStore.setAutoReg(0);
            }
        } catch (Exception ignored) {}
    }

    private static PendingIntent transitionPi(Context ctx) {
        Intent i = new Intent(ctx, ActivityTransitionReceiver.class).setAction("app.ride.ACTIVITY_TRANSITION");
        // Google Play services fills the result into the intent, so the PendingIntent has to be mutable (explicit component: required on Android 14)
        int flags = PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 31 ? PendingIntent.FLAG_MUTABLE : 0);
        return PendingIntent.getBroadcast(ctx, 7001, i, flags);
    }

    @SuppressLint("MissingPermission")
    private static void register(Context ctx) {
        List<ActivityTransition> l = new ArrayList<>();
        l.add(new ActivityTransition.Builder().setActivityType(DetectedActivity.IN_VEHICLE).setActivityTransition(ActivityTransition.ACTIVITY_TRANSITION_ENTER).build());
        l.add(new ActivityTransition.Builder().setActivityType(DetectedActivity.IN_VEHICLE).setActivityTransition(ActivityTransition.ACTIVITY_TRANSITION_EXIT).build());
        ActivityRecognition.getClient(ctx).requestActivityTransitionUpdates(new ActivityTransitionRequest(l), transitionPi(ctx)).addOnFailureListener(e -> RideStore.setAutoReg(0));
    }

    @SuppressLint("MissingPermission")
    private static void unregister(Context ctx) {
        ActivityRecognition.getClient(ctx).removeActivityTransitionUpdates(transitionPi(ctx));
    }

    /** Called by ActivityTransitionReceiver with the broadcast Google Play services sent. */
    static void onTransition(Context ctx, Intent intent) {
        RideStore.init(ctx);
        if (!enabled() || intent == null || !ActivityTransitionResult.hasResult(intent)) return;
        ActivityTransitionResult r = ActivityTransitionResult.extractResult(intent);
        if (r == null) return;
        for (ActivityTransitionEvent e : r.getTransitionEvents()) {
            if (e.getActivityType() != DetectedActivity.IN_VEHICLE) continue;
            long ago = Math.max(0, (SystemClock.elapsedRealtimeNanos() - e.getElapsedRealTimeNanos()) / 1_000_000L);
            long at = System.currentTimeMillis() - ago;
            if (e.getTransitionType() == ActivityTransition.ACTIVITY_TRANSITION_ENTER) TripService.startProbe(ctx, at);
            else if (e.getTransitionType() == ActivityTransition.ACTIVITY_TRANSITION_EXIT) TripService.onVehicleExit(ctx);
        }
    }

    // ---------- clues about whose vehicle it is ----------
    /** A vehicle whose registered radio is connected right now (without "start by Bluetooth" turned on): a good guess, still asked. */
    static JSONObject radioVehicle() {
        JSONArray c = RideStore.connected();
        for (int i = 0; i < c.length(); i++) {
            JSONObject d = c.optJSONObject(i);
            if (d == null || d.optString("vehicleId").isEmpty()) continue;
            JSONObject v = RideStore.vehicle(d.optString("vehicleId"));
            if (v != null) return v;
        }
        return null;
    }

    /** "unknown-radio": the phone is linked to a car-type Bluetooth device that is nobody's registered radio. Possibly a ride with someone else. */
    static String hint() {
        JSONArray c = RideStore.connected();
        for (int i = 0; i < c.length(); i++) {
            JSONObject d = c.optJSONObject(i);
            if (d != null && d.optBoolean("isCar") && d.optString("vehicleId").isEmpty()) return "unknown-radio";
        }
        return "";
    }

    // ---------- answers ----------
    /**
     * The person answered ("yes, this vehicle" / "no") on a notification or inside the app.
     * fromWeb: the app already applied it, so nothing is stored or announced back.
     */
    static void answer(Context ctx, String tripId, String answer, boolean fromWeb) {
        RideStore.init(ctx);
        boolean no = "no".equals(answer);
        JSONObject veh = no ? null : RideStore.vehicle(answer);
        if (!no && veh == null) { cancel(ctx, tripId); return; } // a vehicle that no longer exists
        JSONObject act = RideStore.activeTrip();
        boolean live = act != null && tripId.equals(act.optString("tripId"));
        if (live) {
            if (no) TripService.discardActive(ctx);
            else {
                try {
                    act.put("vehicleId", veh.optString("id")); act.put("vehicleName", veh.optString("name")); act.put("confirmed", true);
                    RideStore.setActiveTrip(act);
                } catch (Exception ignored) {}
                TripService.refresh(ctx);
            }
        } else if (no) RideStore.dropPending(tripId);
        else RideStore.confirmPending(tripId, veh.optString("id"), veh.optString("name"));
        cancel(ctx, tripId);
        if (!fromWeb && !(live && no)) { // a trip thrown away while the app follows it is reported by tripDiscarded
            RideStore.putAnswer(tripId, answer);
            JSObject ev = new JSObject(); ev.put("tripId", tripId); ev.put("answer", answer);
            RideNativePlugin.emit("autoAnswer", ev, true);
        }
    }

    // ---------- notifications ----------
    private static NotificationManager nm(Context ctx) { return (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE); }

    private static void ensureChannels(Context ctx) {
        if (Build.VERSION.SDK_INT < 26) return;
        NotificationManager nm = nm(ctx);
        if (nm.getNotificationChannel(CH_START) == null) {
            // heads-up banner without sound or vibration: it must not distract anyone who is riding
            NotificationChannel c = new NotificationChannel(CH_START, "Movimento detectado", NotificationManager.IMPORTANCE_HIGH);
            c.setDescription("Aviso silencioso quando o Ride percebe que você está em movimento e pergunta se era o seu veículo");
            c.setSound(null, null); c.enableVibration(false);
            nm.createNotificationChannel(c);
        }
        if (nm.getNotificationChannel(CH_ASK) == null) {
            NotificationChannel c = new NotificationChannel(CH_ASK, "Viagem para confirmar", NotificationManager.IMPORTANCE_DEFAULT);
            c.setDescription("Pergunta no fim de uma viagem detectada automaticamente");
            nm.createNotificationChannel(c);
        }
        if (nm.getNotificationChannel(CH_DONE) == null) {
            NotificationChannel c = new NotificationChannel(CH_DONE, "Viagem gravada", NotificationManager.IMPORTANCE_LOW);
            c.setDescription("Resumo de uma viagem automática que você já confirmou");
            nm.createNotificationChannel(c);
        }
    }

    private static PendingIntent openPi(Context ctx) {
        Intent open = ctx.getPackageManager().getLaunchIntentForPackage(ctx.getPackageName());
        return open == null ? null : PendingIntent.getActivity(ctx, 11, open, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    }

    private static PendingIntent answerPi(Context ctx, String tripId, String answer) {
        // the data URI makes every button a different PendingIntent (extras alone would not)
        Intent i = new Intent(ctx, AutoAnswerReceiver.class).setAction(AutoAnswerReceiver.ACTION)
            .setData(Uri.parse("ride://auto/" + Uri.encode(tripId) + "/" + Uri.encode(answer)))
            .putExtra("tripId", tripId).putExtra("answer", answer);
        return PendingIntent.getBroadcast(ctx, (tripId + "|" + answer).hashCode(), i, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    }

    private static String shortName(String s) { return s.length() > 18 ? s.substring(0, 17) + "…" : s; }

    /** The vehicle already guessed for the trip first, then the active one, then the others. */
    private static List<JSONObject> orderedVehicles(JSONObject trip) {
        List<JSONObject> out = new ArrayList<>();
        JSONArray vs = RideStore.profiles().optJSONArray("vehicles");
        if (vs == null) return out;
        String first = trip.optString("vehicleId");
        if (first.isEmpty()) first = RideStore.profiles().optString("activeVehicleId");
        for (int i = 0; i < vs.length(); i++) { JSONObject v = vs.optJSONObject(i); if (v != null && v.optString("id").equals(first)) out.add(v); }
        for (int i = 0; i < vs.length(); i++) { JSONObject v = vs.optJSONObject(i); if (v != null && !v.optString("id").equals(first)) out.add(v); }
        return out;
    }

    /** At most three buttons fit: one per vehicle (up to two) or the best guess plus "Escolher" (opens Ride), and always "Não fui eu". */
    private static void addAnswerActions(Context ctx, NotificationCompat.Builder b, JSONObject trip) {
        String id = trip.optString("tripId");
        List<JSONObject> vs = orderedVehicles(trip);
        if (vs.size() <= 2) {
            for (JSONObject v : vs) b.addAction(0, "Sim, " + shortName(v.optString("name", "este")), answerPi(ctx, id, v.optString("id")));
        } else {
            b.addAction(0, "Sim, " + shortName(vs.get(0).optString("name", "este")), answerPi(ctx, id, vs.get(0).optString("id")));
            PendingIntent o = openPi(ctx);
            if (o != null) b.addAction(0, "Escolher", o);
        }
        b.addAction(0, "Não fui eu", answerPi(ctx, id, "no"));
    }

    private static String hintText(JSONObject trip) {
        return "unknown-radio".equals(trip.optString("hint")) ? "Seu celular está ligado a um rádio Bluetooth que não é de nenhum dos seus veículos: pode ser carona." : "";
    }

    /** Question 1: the movement was confirmed. Silent banner with the answer buttons. */
    static void notifyStart(Context ctx, JSONObject trip, double kmh) {
        try {
            ensureChannels(ctx);
            String hint = hintText(trip);
            String text = "Era o seu veículo? A viagem já está sendo gravada." + (hint.isEmpty() ? "" : " " + hint);
            NotificationCompat.Builder b = new NotificationCompat.Builder(ctx, CH_START)
                .setSmallIcon(R.drawable.ride_stat)
                .setContentTitle(String.format(Locale.US, "Movimento detectado · %d km/h", Math.round(kmh)))
                .setContentText(text)
                .setStyle(new NotificationCompat.BigTextStyle().bigText(text))
                .setPriority(NotificationCompat.PRIORITY_HIGH)
                .setCategory(NotificationCompat.CATEGORY_STATUS)
                .setOnlyAlertOnce(true)
                .setAutoCancel(true);
            PendingIntent o = openPi(ctx);
            if (o != null) b.setContentIntent(o);
            addAnswerActions(ctx, b, trip);
            nm(ctx).notify("s:" + trip.optString("tripId"), ID_START, b.build());
        } catch (Exception ignored) {}
    }

    /** Question 2 (or a summary when it was already answered): the trip ended after 5 minutes stopped. */
    static void notifyEnd(Context ctx, JSONObject trip, double km) {
        try {
            ensureChannels(ctx);
            String id = trip.optString("tripId");
            nm(ctx).cancel("s:" + id, ID_START);
            Locale pt = new Locale("pt", "BR");
            long s = TripService.parseIso(trip.optString("start")), e = TripService.parseIso(trip.optString("end"));
            SimpleDateFormat hm = new SimpleDateFormat("HH:mm", pt);
            String when = s > 0 && e > 0 ? hm.format(new Date(s)) + " às " + hm.format(new Date(e)) + " · " + Math.max(1, Math.round((e - s) / 60000.0)) + " min" : "";
            String dist = String.format(pt, "%.1f km", km);
            boolean confirmed = trip.optBoolean("confirmed") && !trip.optString("vehicleId").isEmpty();
            NotificationCompat.Builder b;
            if (confirmed) {
                b = new NotificationCompat.Builder(ctx, CH_DONE)
                    .setSmallIcon(R.drawable.ride_stat)
                    .setContentTitle("Viagem gravada · " + trip.optString("vehicleName", "Ride"))
                    .setContentText(dist + (when.isEmpty() ? "" : " · " + when) + ". Somada ao odômetro.")
                    .setPriority(NotificationCompat.PRIORITY_LOW)
                    .setAutoCancel(true);
                PendingIntent o = openPi(ctx);
                if (o != null) b.setContentIntent(o);
                nm(ctx).notify("q:" + id, ID_DONE, b.build());
                return;
            }
            String hint = hintText(trip);
            long days = Math.max(1, Math.round(pendingMs() / 86400000.0));
            String text = "Cerca de " + dist + (when.isEmpty() ? "" : " · " + when) + ". Só soma ao odômetro se você confirmar." + (hint.isEmpty() ? "" : " " + hint)
                + " Fica pendente no Ride por " + days + (days == 1 ? " dia." : " dias.");
            b = new NotificationCompat.Builder(ctx, CH_ASK)
                .setSmallIcon(R.drawable.ride_stat)
                .setContentTitle("Você fez uma viagem de " + dist + "?")
                .setContentText(text)
                .setStyle(new NotificationCompat.BigTextStyle().bigText(text))
                .setPriority(NotificationCompat.PRIORITY_DEFAULT)
                .setCategory(NotificationCompat.CATEGORY_RECOMMENDATION)
                .setAutoCancel(true);
            PendingIntent o = openPi(ctx);
            if (o != null) b.setContentIntent(o);
            addAnswerActions(ctx, b, trip);
            nm(ctx).notify("q:" + id, ID_ASK, b.build());
        } catch (Exception ignored) {}
    }

    /** Removes the questions of a trip (answered, thrown away or expired). */
    static void cancel(Context ctx, String tripId) {
        try { NotificationManager n = nm(ctx); n.cancel("s:" + tripId, ID_START); n.cancel("q:" + tripId, ID_ASK); } catch (Exception ignored) {}
    }
}
