package app.ride.nativebridge;

import android.Manifest;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.pm.ServiceInfo;
import android.location.Location;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import androidx.core.app.NotificationCompat;
import androidx.core.app.ServiceCompat;
import androidx.core.content.ContextCompat;
import com.getcapacitor.JSObject;
import com.google.android.gms.location.FusedLocationProviderClient;
import com.google.android.gms.location.LocationCallback;
import com.google.android.gms.location.LocationRequest;
import com.google.android.gms.location.LocationResult;
import com.google.android.gms.location.LocationServices;
import com.google.android.gms.location.Priority;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;
import java.util.TimeZone;
import java.util.UUID;
import org.json.JSONArray;
import org.json.JSONObject;

/**
 * Records the trip with the GPS as a foreground service, so it keeps going with the screen off or Ride closed.
 * Every fix is stored (with a sequence number); the web app measures the final distance with its own filter.
 * The rough distance kept here is only for the notification and the car screen.
 *
 * The trip itself lives in RideStore (survives the process being killed); the service only follows it:
 * sync() aligns the GPS and the auto-stop timer with whatever RideStore says.
 *
 * Android 12+ only lets a foreground service start from the background in some cases (a Bluetooth broadcast that needs
 * BLUETOOTH_CONNECT is one of them, a tap on the car screen or on a notification button another). When Android refuses,
 * the trip stays open, JS gets a fixError (code 2) and the service is started again as soon as Ride is on screen
 * (RideNativePlugin.handleOnResume).
 */
public class TripService extends Service {
    static final String ACTION_START = "app.ride.TRIP_START";
    static final String ACTION_STOP = "app.ride.TRIP_STOP";
    static final String ACTION_CANCEL_STOP = "app.ride.TRIP_CANCEL_STOP";
    static final String CHANNEL = "ride_trip";
    static final int NOTIF_ID = 4711;

    static volatile TripService running;
    static volatile double liveKm = 0, liveSpeed = 0;
    /** true when the last attempt to start the foreground service was refused by Android. */
    static volatile boolean lastStartFailed = false;
    private static final Object LOCK = new Object();

    private FusedLocationProviderClient fused;
    private LocationCallback callback;
    private final Handler handler = new Handler(Looper.getMainLooper());
    private final Runnable stopRunnable = () -> finish();
    private String boundTrip = null;
    private long seq = 0, lastNotif = 0;
    private double minAcc = 35;
    private Location last;

    // ---------- static entry points (any thread) ----------
    static String iso(long ms) {
        SimpleDateFormat f = new SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss.SSS'Z'", Locale.US);
        f.setTimeZone(TimeZone.getTimeZone("UTC"));
        return f.format(new Date(ms));
    }

    /** Starts a new trip for this car (from the radio, the car screen or the app). Returns the trip id. */
    static String startNew(Context ctx, JSONObject vehicle, String trigger, String device) {
        RideStore.init(ctx);
        synchronized (LOCK) {
            JSONObject cur = RideStore.activeTrip();
            if (cur != null) {
                if (vehicle.optString("id").equals(cur.optString("vehicleId"))) { ensureRunning(ctx); return cur.optString("tripId"); }
                stopNow(ctx); // a trip of another car is still open
            }
            String id = "n" + Long.toString(System.currentTimeMillis(), 36) + UUID.randomUUID().toString().substring(0, 4);
            return start(ctx, id, vehicle.optString("id"), vehicle.optString("name"), trigger, device, iso(System.currentTimeMillis()), null, true);
        }
    }

    static String start(Context ctx, String tripId, String vehicleId, String vehicleName, String trigger, String device, String startIso, String accountId, boolean fresh) {
        RideStore.init(ctx);
        synchronized (LOCK) {
            try {
                JSONObject cur = RideStore.activeTrip();
                if (cur == null || !tripId.equals(cur.optString("tripId"))) {
                    JSONObject t = new JSONObject();
                    t.put("tripId", tripId); t.put("vehicleId", vehicleId == null ? "" : vehicleId); t.put("vehicleName", vehicleName);
                    t.put("trigger", trigger); t.put("device", device == null ? JSONObject.NULL : device);
                    t.put("start", startIso);
                    t.put("accountId", accountId != null && !accountId.isEmpty() ? accountId : RideStore.profiles().optString("accountId"));
                    RideStore.setStopAt(0);
                    RideStore.setActiveTrip(t);
                    liveKm = 0; liveSpeed = 0;
                    JSObject ev = new JSObject(t.toString());
                    ev.put("fresh", fresh);
                    RideNativePlugin.emit("tripStarted", ev, true);
                }
            } catch (Exception ignored) {}
        }
        ensureRunning(ctx);
        return tripId;
    }

    /**
     * Makes sure the foreground service is following the stored trip. Never throws: Android 12+ can refuse to start a
     * foreground service from the background (ForegroundServiceStartNotAllowedException / SecurityException).
     */
    static boolean ensureRunning(Context ctx) {
        if (RideStore.activeTrip() == null) return true;
        TripService s = running;
        if (s != null) { s.handler.post(s::sync); return true; }
        try {
            ContextCompat.startForegroundService(ctx, new Intent(ctx, TripService.class).setAction(ACTION_START));
            lastStartFailed = false;
            return true;
        } catch (Exception e) {
            reportStartFailure();
            return false;
        }
    }

    private static void reportStartFailure() {
        lastStartFailed = true;
        JSObject err = new JSObject();
        err.put("code", 2);
        err.put("message", "O Android não deixou o Ride medir a viagem em segundo plano. Abra o Ride para continuar.");
        RideNativePlugin.emit("fixError", err, false);
    }

    /** Ends the trip now (stored trip first, so a new trip can start right away), then lets the service follow. */
    static void stopNow(Context ctx) {
        closeActive();
        TripService s = running;
        if (s != null) s.handler.post(s::sync);
    }

    /** The radio went away: end the trip at this time unless it comes back. */
    static void scheduleStop(Context ctx, long at) {
        if (RideStore.activeTrip() == null) return;
        RideStore.setStopAt(at); // persisted: still valid if the process is killed and the service restarts
        if (!ensureRunning(ctx)) {
            // no service to hold the timer: use a plain timer and hope the process lives; otherwise the trip is closed when Ride opens
            new Handler(Looper.getMainLooper()).postDelayed(() -> { if (RideStore.stopAt() == at) closeActive(); }, Math.max(0, at - System.currentTimeMillis()));
        }
    }

    static void cancelStop(Context ctx) {
        if (RideStore.stopAt() == 0) return;
        RideStore.setStopAt(0);
        TripService s = running;
        if (s != null) s.handler.post(s::sync);
    }

    /** "Continuar" pressed on the notification or the car screen: tell the web app too, so its own timer stops. */
    static void cancelStopByUser(Context ctx) {
        boolean had = RideStore.stopAt() > 0;
        cancelStop(ctx);
        if (had) { JSObject ev = new JSObject(); ev.put("action", "keep"); RideNativePlugin.emit("carAction", ev, false); }
    }

    /** Closes the stored trip (once, whoever asks first) and moves it to the pending list. */
    private static boolean closeActive() {
        synchronized (LOCK) {
            JSONObject t = RideStore.activeTrip();
            if (t == null) return false;
            try {
                t.put("end", iso(System.currentTimeMillis()));
                RideStore.finishTrip(t);
                RideNativePlugin.emit("tripEnded", new JSObject(t.toString()), true);
            } catch (Exception ignored) {}
            liveKm = 0; liveSpeed = 0;
            return true;
        }
    }

    // ---------- service ----------
    @Override public IBinder onBind(Intent intent) { return null; }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        RideStore.init(this);
        running = this;
        try { startInForeground(); }
        catch (Exception e) { // Android refused the location service (app in background without the needed permission)
            running = null;
            reportStartFailure();
            stopSelf();
            return START_NOT_STICKY;
        }
        String action = intent != null ? intent.getAction() : ACTION_START; // null intent: restarted after the process was killed
        if (ACTION_STOP.equals(action)) { stopNow(this); return START_NOT_STICKY; }
        if (ACTION_CANCEL_STOP.equals(action)) cancelStopByUser(this);
        sync();
        return RideStore.activeTrip() != null ? START_STICKY : START_NOT_STICKY;
    }

    /** Main thread. Follows the stored trip: (re)binds GPS and timer when there is one, shuts the service down when there is none. */
    void sync() {
        JSONObject t = RideStore.activeTrip();
        if (t == null) { teardown(); return; }
        String id = t.optString("tripId");
        if (!id.equals(boundTrip)) { // first start, restart after a kill, or another trip took over
            boundTrip = id;
            seq = lastSeq(id);
            rebuildLive(id);
        }
        handler.removeCallbacks(stopRunnable);
        long at = RideStore.stopAt();
        if (at > 0) handler.postDelayed(stopRunnable, Math.max(0, at - System.currentTimeMillis()));
        updateNotification(true);
        if (callback == null) beginLocation();
    }

    private long lastSeq(String tripId) {
        JSONArray f = RideStore.fixes(tripId, 0);
        return f.length() == 0 ? 0 : f.optJSONObject(f.length() - 1).optLong("seq");
    }

    /** After a restart, the rough distance is rebuilt from the fixes already on disk. */
    private void rebuildLive(String tripId) {
        liveKm = 0; liveSpeed = 0; last = null;
        minAcc = RideStore.profiles().optDouble("minAcc", 35);
        JSONArray fx = RideStore.fixes(tripId, 0);
        for (int i = 0; i < fx.length(); i++) {
            JSONObject f = fx.optJSONObject(i);
            if (f == null) continue;
            Location l = new Location("ride");
            l.setLatitude(f.optDouble("lat")); l.setLongitude(f.optDouble("lng")); l.setTime(f.optLong("t"));
            if (!f.isNull("acc")) l.setAccuracy((float) f.optDouble("acc"));
            if (!f.isNull("speed")) l.setSpeed((float) f.optDouble("speed"));
            measure(l);
        }
    }

    private void startInForeground() {
        NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
        if (Build.VERSION.SDK_INT >= 26 && nm.getNotificationChannel(CHANNEL) == null) {
            NotificationChannel ch = new NotificationChannel(CHANNEL, "Viagem em andamento", NotificationManager.IMPORTANCE_LOW);
            ch.setDescription("Mostra a distância enquanto o Ride mede a viagem");
            nm.createNotificationChannel(ch);
        }
        int type = Build.VERSION.SDK_INT >= 29 ? ServiceInfo.FOREGROUND_SERVICE_TYPE_LOCATION : 0;
        ServiceCompat.startForeground(this, NOTIF_ID, buildNotification(), type);
    }

    private Notification buildNotification() {
        JSONObject t = RideStore.activeTrip();
        String car = t != null ? t.optString("vehicleName", "Ride") : "Ride";
        String text = String.format(new Locale("pt", "BR"), "%.1f km", liveKm);
        long stopAt = RideStore.stopAt();
        if (stopAt > 0) {
            long s = Math.max(0, (stopAt - System.currentTimeMillis()) / 1000);
            text += String.format(Locale.US, " · rádio desconectado, encerra em %d:%02d", s / 60, s % 60);
        } else if (liveSpeed > 1) text += String.format(Locale.US, " · %d km/h", Math.round(liveSpeed));
        Intent open = getPackageManager().getLaunchIntentForPackage(getPackageName());
        PendingIntent openPi = open == null ? null : PendingIntent.getActivity(this, 1, open, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        PendingIntent stopPi = PendingIntent.getService(this, 2, new Intent(this, TripService.class).setAction(ACTION_STOP), PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        NotificationCompat.Builder b = new NotificationCompat.Builder(this, CHANNEL)
            .setSmallIcon(R.drawable.ride_stat)
            .setContentTitle("Viagem · " + car)
            .setContentText(text)
            .setOngoing(true)
            .setOnlyAlertOnce(true)
            .setCategory(NotificationCompat.CATEGORY_NAVIGATION)
            .addAction(0, "Encerrar viagem", stopPi);
        if (openPi != null) b.setContentIntent(openPi);
        if (stopAt > 0) {
            PendingIntent keepPi = PendingIntent.getService(this, 3, new Intent(this, TripService.class).setAction(ACTION_CANCEL_STOP), PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
            b.addAction(0, "Continuar", keepPi);
        }
        return b.build();
    }

    void updateNotification(boolean force) {
        long now = System.currentTimeMillis();
        if (!force && now - lastNotif < 5000) return;
        lastNotif = now;
        NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
        try { nm.notify(NOTIF_ID, buildNotification()); } catch (Exception ignored) {}
    }

    private void beginLocation() {
        if (ContextCompat.checkSelfPermission(this, Manifest.permission.ACCESS_FINE_LOCATION) != PackageManager.PERMISSION_GRANTED) {
            JSObject e = new JSObject(); e.put("code", 1); e.put("message", "Permissão de localização negada");
            RideNativePlugin.emit("fixError", e, false);
            return; // the trip stays open; fixes start when Ride is opened again (handleOnResume) after the permission is given
        }
        fused = LocationServices.getFusedLocationProviderClient(this);
        LocationRequest req = new LocationRequest.Builder(Priority.PRIORITY_HIGH_ACCURACY, 2000)
            .setMinUpdateIntervalMillis(1000)
            .setMinUpdateDistanceMeters(3)
            .setWaitForAccurateLocation(false)
            .build();
        LocationCallback cb = new LocationCallback() {
            @Override public void onLocationResult(LocationResult r) { for (Location l : r.getLocations()) onFix(l); }
        };
        try {
            fused.requestLocationUpdates(req, cb, Looper.getMainLooper());
            callback = cb;
        } catch (SecurityException se) {
            JSObject e = new JSObject(); e.put("code", 1); e.put("message", String.valueOf(se.getMessage()));
            RideNativePlugin.emit("fixError", e, false);
        }
    }

    private void onFix(Location l) {
        if (boundTrip == null) return;
        seq++;
        try {
            JSObject f = new JSObject();
            f.put("seq", seq);
            f.put("lat", l.getLatitude()); f.put("lng", l.getLongitude());
            f.put("acc", l.hasAccuracy() ? l.getAccuracy() : JSONObject.NULL);
            f.put("speed", l.hasSpeed() ? l.getSpeed() : JSONObject.NULL);
            f.put("t", l.getTime());
            RideStore.appendFix(boundTrip, f);
            RideNativePlugin.emit("fix", f, false);
        } catch (Exception ignored) {}
        if (seq % 20 == 1) minAcc = RideStore.profiles().optDouble("minAcc", 35);
        if (measure(l)) { updateNotification(false); RideStore.changed(); }
    }

    /** Rough distance for the notification and the car screen (same rules as the app). True when the fix moved the odometer. */
    private boolean measure(Location l) {
        if (l.hasAccuracy() && l.getAccuracy() > minAcc) return false;
        if (last == null) { last = l; return false; }
        double d = last.distanceTo(l), dt = (l.getTime() - last.getTime()) / 1000.0;
        if (dt <= 0 || d / dt > 70) return false;
        double thr = Math.max(4, ((l.hasAccuracy() ? l.getAccuracy() : 10) + (last.hasAccuracy() ? last.getAccuracy() : 10)) / 4);
        liveSpeed = l.hasSpeed() ? l.getSpeed() * 3.6 : (d / dt) * 3.6;
        if (d < thr) return false;
        liveKm += d / 1000.0;
        last = l;
        return true;
    }

    /** The waiting time after the radio disconnected is over (or "Encerrar" was pressed): close the trip. */
    void finish() {
        closeActive();
        sync(); // no trip left: shuts the service down
    }

    private void teardown() {
        handler.removeCallbacks(stopRunnable);
        if (fused != null && callback != null) fused.removeLocationUpdates(callback);
        callback = null; last = null; boundTrip = null;
        if (running == this) running = null;
        ServiceCompat.stopForeground(this, ServiceCompat.STOP_FOREGROUND_REMOVE);
        stopSelf();
    }

    @Override public void onDestroy() {
        if (fused != null && callback != null) fused.removeLocationUpdates(callback);
        handler.removeCallbacks(stopRunnable);
        if (running == this) running = null;
        super.onDestroy();
    }
}
