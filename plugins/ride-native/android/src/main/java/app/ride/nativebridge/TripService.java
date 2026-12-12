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
import android.os.PowerManager;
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
 * sync() aligns the GPS and the timers with whatever RideStore says.
 *
 * Android 12+ only lets a foreground service start from the background in some cases (a Bluetooth broadcast that needs
 * BLUETOOTH_CONNECT is one of them, an activity recognition transition another, a tap on the car screen or on a notification
 * button a third). When Android refuses, the trip stays open, JS gets a fixError (code 2) and the service is started again as
 * soon as Ride is on screen (RideNativePlugin.handleOnResume).
 *
 * Automatic trips (trigger "auto", see AutoDetect): the trip starts as a "probe" (meta.probing = true). It is recorded
 * from the first second but nobody is told until the speed stays at or above the limit for the chosen time. A probe that
 * never gets there is deleted after 4 minutes (or when the phone stops being "in a vehicle"). A confirmed automatic trip ends
 * by itself after 5 minutes without moving.
 */
public class TripService extends Service {
    static final String ACTION_START = "app.ride.TRIP_START";
    static final String ACTION_STOP = "app.ride.TRIP_STOP";
    static final String ACTION_CANCEL_STOP = "app.ride.TRIP_CANCEL_STOP";
    static final String CHANNEL = "ride_trip";
    static final int NOTIF_ID = 4711;

    /** An automatic probe is dropped when the speed does not prove the movement within this time. */
    static final long PROBE_MAX_MS = 4 * 60_000L;
    /** An automatic trip ends after this long without moving. */
    static final long IDLE_MS = 5 * 60_000L;
    static final long TICK_MS = 15_000L;
    /** Speed (km/h) from which the vehicle counts as moving for the "stopped for 5 minutes" timer. */
    static final double MOVE_KMH = 8;
    /** The last known position is only used as the starting point if it is at most this old. */
    static final long ORIGIN_MAX_MS = 15 * 60_000L;
    /** An unanswered automatic trip shorter than this is thrown away (a few metres of someone just rolling the vehicle). */
    static final double MIN_AUTO_KM = 0.3;

    static volatile TripService running;
    static volatile double liveKm = 0, liveSpeed = 0;
    /** true when the last attempt to start the foreground service was refused by Android. */
    static volatile boolean lastStartFailed = false;
    private static final Object LOCK = new Object();

    private FusedLocationProviderClient fused;
    private LocationCallback callback;
    private boolean starting = false;
    private final Handler handler = new Handler(Looper.getMainLooper());
    private final Runnable stopRunnable = () -> finish();
    private final Runnable autoTick = () -> autoCheck();
    private String boundTrip = null;
    private long seq = 0, lastNotif = 0;
    private double minAcc = 35;
    private Location last;
    // automatic trips
    private boolean isAuto = false, probing = false;
    private double thrKmh = 30;
    private long durMs = 15_000, aboveSince = 0, lastMoveAt = 0;
    private Location prevLoc;
    private PowerManager.WakeLock wl;

    // ---------- static entry points (any thread) ----------
    static String iso(long ms) {
        SimpleDateFormat f = new SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss.SSS'Z'", Locale.US);
        f.setTimeZone(TimeZone.getTimeZone("UTC"));
        return f.format(new Date(ms));
    }

    /** Epoch ms of an ISO time written by iso(), 0 when it cannot be read. */
    static long parseIso(String s) {
        try {
            SimpleDateFormat f = new SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss.SSS'Z'", Locale.US);
            f.setTimeZone(TimeZone.getTimeZone("UTC"));
            Date d = f.parse(s);
            return d == null ? 0 : d.getTime();
        } catch (Exception e) { return 0; }
    }

    /** Starts a new trip for this car (from the radio, the car screen or the app). Returns the trip id. */
    static String startNew(Context ctx, JSONObject vehicle, String trigger, String device) {
        RideStore.init(ctx);
        synchronized (LOCK) {
            JSONObject cur = RideStore.activeTrip();
            if (cur != null) {
                if ("auto".equals(cur.optString("trigger"))) {
                    if (cur.optBoolean("probing")) discardActive(ctx); // not proven yet: the radio is better evidence, start over as a normal trip
                    else { // the radio of a registered vehicle showed up in the middle of an automatic trip: that answers the question
                        AutoDetect.answer(ctx, cur.optString("tripId"), vehicle.optString("id"), false);
                        ensureRunning(ctx);
                        return cur.optString("tripId");
                    }
                } else {
                    if (vehicle.optString("id").equals(cur.optString("vehicleId"))) { ensureRunning(ctx); return cur.optString("tripId"); }
                    stopNow(ctx); // a trip of another car is still open
                }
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
     * Activity Recognition says the phone is in a vehicle: records quietly until the speed proves it (see class comment).
     * Nothing is shown to the person and the web app is not told until then.
     */
    static String startProbe(Context ctx, long eventMs) {
        RideStore.init(ctx);
        JSONObject p = RideStore.profiles();
        JSONArray vs = p.optJSONArray("vehicles");
        if (!AutoDetect.enabled() || vs == null || vs.length() == 0) return null; // no vehicle: nothing to ask about
        String id;
        synchronized (LOCK) {
            JSONObject cur = RideStore.activeTrip();
            if (cur != null) {
                // a probe left behind (service refused or killed) must not block the next one
                boolean stale = cur.optBoolean("probing") && System.currentTimeMillis() - cur.optLong("probeAt") > 2 * PROBE_MAX_MS;
                if (!stale) return null;
                discardActive(ctx);
            }
            try {
                long now = System.currentTimeMillis(), ev = Math.min(eventMs, now);
                id = "a" + Long.toString(now, 36) + UUID.randomUUID().toString().substring(0, 4);
                JSONObject t = new JSONObject();
                t.put("tripId", id); t.put("vehicleId", ""); t.put("vehicleName", "Movimento detectado");
                t.put("trigger", "auto"); t.put("device", JSONObject.NULL);
                t.put("start", iso(ev)); t.put("eventAt", ev);
                t.put("accountId", p.optString("accountId"));
                t.put("probing", true); t.put("probeAt", now); t.put("confirmed", false);
                RideStore.setStopAt(0);
                RideStore.setActiveTrip(t);
                liveKm = 0; liveSpeed = 0;
            } catch (Exception e) { return null; }
        }
        ensureRunning(ctx);
        return id;
    }

    /** The phone stopped being "in a vehicle". A probe that did not prove anything yet is dropped; a confirmed trip ends on its own timer. */
    static void onVehicleExit(Context ctx) {
        JSONObject t = RideStore.activeTrip();
        if (t != null && "auto".equals(t.optString("trigger")) && t.optBoolean("probing")) discardActive(ctx);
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
            dropProbe();
            reportStartFailure();
            return false;
        }
    }

    /** The notification and the timers follow the trip meta again (after an answer changed it). */
    static void refresh(Context ctx) {
        TripService s = running;
        if (s != null) s.handler.post(s::sync);
    }

    /** A probe cannot be measured when Android does not let the service run: forget it instead of blocking the next one. */
    private static void dropProbe() {
        synchronized (LOCK) {
            JSONObject t = RideStore.activeTrip();
            if (t != null && "auto".equals(t.optString("trigger")) && t.optBoolean("probing")) {
                RideStore.deleteTrip(t.optString("tripId"));
                RideStore.setActiveTrip(null);
                RideStore.setStopAt(0);
            }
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
        closeActive(System.currentTimeMillis(), false);
        TripService s = running;
        if (s != null) s.handler.post(s::sync);
    }

    /** "Encerrar viagem" pressed on the notification with Ride possibly closed: an automatic trip nobody answered asks the question now. */
    static void stopByUser(Context ctx) {
        closeActive(System.currentTimeMillis(), true);
        TripService s = running;
        if (s != null) s.handler.post(s::sync);
    }

    /**
     * Throws the trip away: nothing is saved, the fixes are deleted. Used for "Não fui eu", a probe that never proved the
     * movement and unanswered automatic trips that were too short. The web app is told when it already knew the trip.
     */
    static void discardActive(Context ctx) {
        String id;
        boolean announced;
        synchronized (LOCK) {
            JSONObject t = RideStore.activeTrip();
            if (t == null) return;
            id = t.optString("tripId");
            announced = !t.optBoolean("probing");
            RideStore.deleteTrip(id);
            RideStore.setActiveTrip(null);
            RideStore.setStopAt(0);
            liveKm = 0; liveSpeed = 0;
        }
        Context c = ctx != null ? ctx : RideStore.context();
        if (c != null) AutoDetect.cancel(c, id);
        if (announced) { JSObject ev = new JSObject(); ev.put("tripId", id); RideNativePlugin.emit("tripDiscarded", ev, true); }
        TripService s = running;
        if (s != null) s.handler.post(s::sync);
    }

    /** The radio went away: end the trip at this time unless it comes back. */
    static void scheduleStop(Context ctx, long at) {
        if (RideStore.activeTrip() == null) return;
        RideStore.setStopAt(at); // persisted: still valid if the process is killed and the service restarts
        if (!ensureRunning(ctx)) {
            // no service to hold the timer: use a plain timer and hope the process lives; otherwise the trip is closed when Ride opens
            new Handler(Looper.getMainLooper()).postDelayed(() -> { if (RideStore.stopAt() == at) closeActive(System.currentTimeMillis(), false); }, Math.max(0, at - System.currentTimeMillis()));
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

    /**
     * Closes the stored trip (once, whoever asks first) and moves it to the pending list.
     * ask: an automatic trip nobody answered asks "was it you?" on a notification (the web app asks by itself when it is open and ended the trip).
     */
    private static boolean closeActive(long endMs, boolean ask) {
        JSONObject t;
        double km;
        boolean auto, discard = false;
        synchronized (LOCK) {
            t = RideStore.activeTrip();
            if (t == null) return false;
            auto = "auto".equals(t.optString("trigger"));
            km = liveKm;
            if (auto && t.optBoolean("probing")) discard = true; // never proved to be a trip
            else if (auto && ask && !t.optBoolean("confirmed") && km < MIN_AUTO_KM) discard = true; // moved a few metres only
            if (!discard) {
                try {
                    t.remove("probing"); t.remove("probeAt"); t.remove("eventAt");
                    t.put("end", iso(Math.max(endMs, parseIso(t.optString("start")))));
                    RideStore.finishTrip(t);
                    RideNativePlugin.emit("tripEnded", new JSObject(t.toString()), true);
                } catch (Exception ignored) {}
                liveKm = 0; liveSpeed = 0;
            }
        }
        if (discard) { discardActive(null); return true; }
        Context c = RideStore.context();
        if (auto && c != null) {
            if (ask) AutoDetect.notifyEnd(c, t, km);
            else AutoDetect.cancel(c, t.optString("tripId"));
        }
        return true;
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
            dropProbe();
            reportStartFailure();
            stopSelf();
            return START_NOT_STICKY;
        }
        String action = intent != null ? intent.getAction() : ACTION_START; // null intent: restarted after the process was killed
        if (ACTION_STOP.equals(action)) { stopByUser(this); return START_NOT_STICKY; }
        if (ACTION_CANCEL_STOP.equals(action)) cancelStopByUser(this);
        sync();
        return RideStore.activeTrip() != null ? START_STICKY : START_NOT_STICKY;
    }

    /** Main thread. Follows the stored trip: (re)binds GPS and timers when there is one, shuts the service down when there is none. */
    void sync() {
        JSONObject t = RideStore.activeTrip();
        if (t == null) { teardown(); return; }
        String id = t.optString("tripId");
        if (!id.equals(boundTrip)) { // first start, restart after a kill, or another trip took over
            boundTrip = id;
            seq = lastSeq(id);
            aboveSince = 0; lastMoveAt = System.currentTimeMillis(); prevLoc = null;
            rebuildLive(id);
        }
        isAuto = "auto".equals(t.optString("trigger"));
        probing = isAuto && t.optBoolean("probing");
        if (isAuto) readAutoConfig();
        handler.removeCallbacks(stopRunnable);
        long at = RideStore.stopAt();
        if (at > 0) handler.postDelayed(stopRunnable, Math.max(0, at - System.currentTimeMillis()));
        handler.removeCallbacks(autoTick);
        if (isAuto) handler.postDelayed(autoTick, TICK_MS);
        wake(isAuto); // the stopped-for-5-minutes timer must keep running with the screen off
        updateNotification(true);
        if (callback == null) beginLocation();
    }

    private void readAutoConfig() {
        thrKmh = AutoDetect.thrKmh();
        durMs = AutoDetect.durMs();
    }

    private void wake(boolean on) {
        try {
            if (on && wl == null) {
                PowerManager pm = (PowerManager) getSystemService(POWER_SERVICE);
                wl = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "ride:auto");
                wl.setReferenceCounted(false);
                wl.acquire(8 * 60 * 60 * 1000L);
            } else if (!on && wl != null) {
                if (wl.isHeld()) wl.release();
                wl = null;
            }
        } catch (Exception ignored) {}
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
        boolean auto = t != null && "auto".equals(t.optString("trigger"));
        boolean probe = auto && t.optBoolean("probing");
        boolean unanswered = auto && !t.optBoolean("confirmed");
        String car = t != null ? t.optString("vehicleName", "Ride") : "Ride";
        String title = probe ? "Verificando movimento" : unanswered ? "Viagem para confirmar" : "Viagem · " + car;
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
            .setContentTitle(title)
            .setContentText(text)
            .setOngoing(true)
            .setOnlyAlertOnce(true)
            .setCategory(NotificationCompat.CATEGORY_NAVIGATION)
            .addAction(0, probe ? "Cancelar" : "Encerrar viagem", stopPi);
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
            dropProbe(); // without location a probe can never prove anything
            return; // the trip stays open; fixes start when Ride is opened again (handleOnResume) after the permission is given
        }
        if (callback != null || starting) return;
        fused = LocationServices.getFusedLocationProviderClient(this);
        starting = true;
        if (probing && seq == 0) {
            // the last known position is where the person probably started from: keep it as the first point so the stretch already driven is counted
            try {
                fused.getLastLocation().addOnCompleteListener(task -> {
                    try { if (task.isSuccessful()) useOrigin(task.getResult()); } catch (Exception ignored) {}
                    startUpdates();
                });
                return;
            } catch (SecurityException ignored) {}
        }
        startUpdates();
    }

    /** Uses the last known position as the first point of the probe when it is recent and precise enough. */
    private void useOrigin(Location o) {
        if (o == null || boundTrip == null || seq != 0) return;
        long age = System.currentTimeMillis() - o.getTime();
        if (age < 0 || age > ORIGIN_MAX_MS) return;
        if (o.hasAccuracy() && o.getAccuracy() > minAcc) return;
        JSONObject t = RideStore.activeTrip();
        if (t == null || !t.optBoolean("probing")) return;
        try {
            long ev = t.optLong("eventAt", System.currentTimeMillis());
            t.put("start", iso(Math.max(o.getTime(), ev - 3 * 60_000L)));
            RideStore.setActiveTrip(t);
        } catch (Exception ignored) {}
        record(o, true);
    }

    private void startUpdates() {
        starting = false;
        if (boundTrip == null || callback != null) return;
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

    private void onFix(Location l) { record(l, false); }

    /** origin: the last known position used as a starting point (not a live reading: it never counts for the speed check). */
    private void record(Location l, boolean origin) {
        if (boundTrip == null) return;
        seq++;
        try {
            JSObject f = new JSObject();
            f.put("seq", seq);
            f.put("lat", l.getLatitude()); f.put("lng", l.getLongitude());
            f.put("acc", l.hasAccuracy() ? l.getAccuracy() : JSONObject.NULL);
            f.put("speed", !origin && l.hasSpeed() ? l.getSpeed() : JSONObject.NULL);
            f.put("t", l.getTime());
            RideStore.appendFix(boundTrip, f);
            RideNativePlugin.emit("fix", f, false);
        } catch (Exception ignored) {}
        if (seq % 20 == 1) { minAcc = RideStore.profiles().optDouble("minAcc", 35); if (isAuto) readAutoConfig(); }
        if (isAuto && !origin) autoTrack(l);
        if (measure(l)) { updateNotification(false); RideStore.changed(); }
    }

    /** Speed in km/h: the GPS reading when there is one, otherwise from the distance since the previous fix. */
    private double kmh(Location l) {
        if (l.hasSpeed()) return l.getSpeed() * 3.6;
        if (prevLoc != null) {
            double dt = (l.getTime() - prevLoc.getTime()) / 1000.0;
            if (dt > 0) return prevLoc.distanceTo(l) / dt * 3.6;
        }
        return 0;
    }

    /** Automatic trips: proves the movement (probe) and keeps track of the last time the vehicle was really moving. */
    private void autoTrack(Location l) {
        double v = kmh(l);
        prevLoc = l;
        long now = System.currentTimeMillis();
        if (v >= MOVE_KMH && (!l.hasAccuracy() || l.getAccuracy() <= 50)) lastMoveAt = now;
        if (!probing) return;
        if (l.hasAccuracy() && l.getAccuracy() > 50) return; // a bad fix proves nothing
        if (v >= thrKmh) {
            if (aboveSince == 0) aboveSince = now;
            if (now - aboveSince >= durMs) confirmProbe(v);
        } else if (v < thrKmh * 0.8) {
            aboveSince = 0; // a dip right below the limit (GPS noise) does not restart the count
        }
    }

    /** The speed stayed at or above the limit for long enough: this is a real trip. Tell the web app and ask question 1. */
    private void confirmProbe(double v) {
        JSONObject t = RideStore.activeTrip();
        if (t == null || !t.optBoolean("probing")) { probing = false; return; }
        try {
            long now = System.currentTimeMillis();
            t.remove("probing");
            t.put("detectedAt", iso(now));
            JSONObject radio = AutoDetect.radioVehicle();
            if (radio != null && t.optString("vehicleId").isEmpty()) { t.put("vehicleId", radio.optString("id")); t.put("vehicleName", radio.optString("name")); } // a guess, still asked
            String hint = AutoDetect.hint();
            if (!hint.isEmpty()) t.put("hint", hint);
            RideStore.setActiveTrip(t);
            probing = false;
            lastMoveAt = now;
            JSObject ev = new JSObject(t.toString());
            ev.put("fresh", true);
            RideNativePlugin.emit("tripStarted", ev, true);
            if (!t.optBoolean("confirmed")) AutoDetect.notifyStart(this, t, v);
            updateNotification(true);
        } catch (Exception ignored) {}
    }

    /** Every 15 s for automatic trips: drops a probe that proved nothing, ends a trip that stood still for 5 minutes. */
    private void autoCheck() {
        JSONObject t = RideStore.activeTrip();
        if (t == null || !"auto".equals(t.optString("trigger"))) return;
        long now = System.currentTimeMillis();
        if (t.optBoolean("probing")) {
            if (now - t.optLong("probeAt", now) > PROBE_MAX_MS) { discardActive(this); return; }
        } else {
            if (lastMoveAt == 0) lastMoveAt = now;
            if (now - lastMoveAt >= IDLE_MS) { finishAuto(lastMoveAt); return; }
        }
        handler.postDelayed(autoTick, TICK_MS);
    }

    /** Stopped for 5 minutes: the trip ended when the vehicle last moved. Question 2 comes here when nobody answered yet. */
    private void finishAuto(long endMs) {
        closeActive(endMs, true);
        sync(); // no trip left: shuts the service down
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

    /** The waiting time after the radio disconnected is over: close the trip. */
    void finish() {
        closeActive(System.currentTimeMillis(), false);
        sync(); // no trip left: shuts the service down
    }

    private void teardown() {
        handler.removeCallbacks(stopRunnable);
        handler.removeCallbacks(autoTick);
        wake(false);
        if (fused != null && callback != null) fused.removeLocationUpdates(callback);
        callback = null; last = null; prevLoc = null; boundTrip = null; starting = false; isAuto = false; probing = false;
        if (running == this) running = null;
        ServiceCompat.stopForeground(this, ServiceCompat.STOP_FOREGROUND_REMOVE);
        stopSelf();
    }

    @Override public void onDestroy() {
        if (fused != null && callback != null) fused.removeLocationUpdates(callback);
        handler.removeCallbacks(stopRunnable);
        handler.removeCallbacks(autoTick);
        wake(false);
        if (running == this) running = null;
        super.onDestroy();
    }
}
