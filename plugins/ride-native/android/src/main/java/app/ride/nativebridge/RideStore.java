package app.ride.nativebridge;

import android.content.Context;
import android.content.SharedPreferences;
import android.os.Build;
import android.provider.Settings;
import java.io.BufferedReader;
import java.io.File;
import java.io.FileReader;
import java.io.FileWriter;
import java.text.Normalizer;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.CopyOnWriteArrayList;
import org.json.JSONArray;
import org.json.JSONObject;

/**
 * Small persistent store shared by the plugin, the Bluetooth receiver, the trip service and the Android Auto screen.
 * Car profiles come from the web app (setProfiles). Fixes are appended to one file per trip (JSON lines).
 */
public final class RideStore {
    public interface Listener { void onRideChanged(); }

    private static volatile Context app;
    private static volatile SharedPreferences prefs;
    private static final List<Listener> listeners = new CopyOnWriteArrayList<>();

    public static synchronized void init(Context ctx) {
        if (prefs != null) return;
        app = ctx.getApplicationContext();
        prefs = app.getSharedPreferences("ride_native", Context.MODE_PRIVATE);
    }

    public static Context context() { return app; }

    public static void addListener(Listener l) { listeners.add(l); }
    public static void removeListener(Listener l) { listeners.remove(l); }
    public static void changed() { for (Listener l : listeners) { try { l.onRideChanged(); } catch (Exception ignored) {} } }

    private static JSONObject obj(String key) {
        try { String s = prefs.getString(key, null); return s == null ? null : new JSONObject(s); } catch (Exception e) { return null; }
    }
    private static void put(String key, JSONObject o) { prefs.edit().putString(key, o == null ? null : o.toString()).apply(); }

    // ---- profiles (cars, radios, automatic start/stop) ----
    public static void setProfiles(JSONObject p) { put("profiles", p); changed(); }
    public static JSONObject profiles() { JSONObject p = obj("profiles"); return p == null ? new JSONObject() : p; }

    public static String norm(String s) {
        if (s == null) return "";
        String n = Normalizer.normalize(s.toLowerCase(), Normalizer.Form.NFD).replaceAll("\\p{M}", "");
        return n.replaceAll("[^a-z0-9]", "");
    }

    /** Finds the car whose registered radio matches this Bluetooth device (by address, then by name). */
    public static JSONObject matchVehicle(String address, String name) {
        JSONArray vs = profiles().optJSONArray("vehicles");
        if (vs == null) return null;
        String n = norm(name);
        for (int i = 0; i < vs.length(); i++) {
            JSONObject v = vs.optJSONObject(i);
            if (v != null && address != null && address.equalsIgnoreCase(v.optString("btId"))) return v;
        }
        if (n.isEmpty()) return null;
        for (int i = 0; i < vs.length(); i++) {
            JSONObject v = vs.optJSONObject(i);
            if (v != null && !v.optString("btName").isEmpty() && n.equals(norm(v.optString("btName")))) return v;
        }
        return null;
    }

    public static JSONObject vehicle(String id) {
        JSONArray vs = profiles().optJSONArray("vehicles");
        if (vs == null || id == null) return null;
        for (int i = 0; i < vs.length(); i++) { JSONObject v = vs.optJSONObject(i); if (v != null && id.equals(v.optString("id"))) return v; }
        return null;
    }
    public static JSONObject activeVehicle() {
        JSONObject p = profiles();
        JSONObject v = vehicle(p.optString("activeVehicleId", null));
        if (v != null) return v;
        JSONArray vs = p.optJSONArray("vehicles");
        return vs != null && vs.length() > 0 ? vs.optJSONObject(0) : null;
    }

    // ---- devices connected right now ----
    public static synchronized void setConnected(JSONObject dev, boolean on) {
        try {
            JSONArray arr = connected(), out = new JSONArray();
            String id = dev.optString("id");
            for (int i = 0; i < arr.length(); i++) { JSONObject d = arr.optJSONObject(i); if (d != null && !id.equalsIgnoreCase(d.optString("id"))) out.put(d); }
            if (on) out.put(dev);
            prefs.edit().putString("connected", out.toString()).putInt("connBoot", bootCount()).apply();
        } catch (Exception ignored) {}
        changed();
    }
    /** Devices that were connected the last time we heard from Android (the list is dropped after a reboot, when the links are gone). */
    public static JSONArray connected() {
        try {
            if (prefs.getInt("connBoot", bootCount()) != bootCount()) return new JSONArray();
            return new JSONArray(prefs.getString("connected", "[]"));
        } catch (Exception e) { return new JSONArray(); }
    }
    /** Changes at every reboot (0 when Android does not say). */
    public static int bootId() { return bootCount(); }

    private static int bootCount() {
        try { if (Build.VERSION.SDK_INT >= 24) return Settings.Global.getInt(app.getContentResolver(), Settings.Global.BOOT_COUNT, 0); }
        catch (Exception ignored) {}
        return 0;
    }

    // ---- the trip being recorded ----
    public static JSONObject activeTrip() { return obj("activeTrip"); }
    public static void setActiveTrip(JSONObject t) { put("activeTrip", t); changed(); }

    /** When the trip will be closed after the radio went away (epoch ms, 0 = none). Persisted so it survives the process being killed. */
    public static long stopAt() { return prefs.getLong("stopAt", 0L); }
    public static void setStopAt(long at) { prefs.edit().putLong("stopAt", at).apply(); changed(); }

    private static File tripFile(String tripId) {
        File dir = new File(app.getFilesDir(), "ride_trips");
        if (!dir.exists()) dir.mkdirs();
        return new File(dir, tripId.replaceAll("[^A-Za-z0-9_-]", "_") + ".jsonl");
    }
    public static synchronized void appendFix(String tripId, JSONObject fix) {
        try (FileWriter w = new FileWriter(tripFile(tripId), true)) { w.write(fix.toString()); w.write('\n'); } catch (Exception ignored) {}
    }
    public static synchronized JSONArray fixes(String tripId, long afterSeq) {
        JSONArray out = new JSONArray();
        File f = tripFile(tripId);
        if (!f.exists()) return out;
        try (BufferedReader r = new BufferedReader(new FileReader(f))) {
            String line;
            while ((line = r.readLine()) != null) {
                try { JSONObject o = new JSONObject(line); if (o.optLong("seq") > afterSeq) out.put(o); } catch (Exception ignored) {}
            }
        } catch (Exception ignored) {}
        return out;
    }

    /** The trip ended: keep it in the pending list until the web app imports it. */
    public static synchronized void finishTrip(JSONObject meta) {
        try {
            JSONArray p = pendingMeta();
            p.put(meta);
            prefs.edit().putString("pending", p.toString()).remove("activeTrip").putLong("stopAt", 0L).apply();
        } catch (Exception ignored) {}
        changed();
    }
    public static JSONArray pendingMeta() {
        try { return new JSONArray(prefs.getString("pending", "[]")); } catch (Exception e) { return new JSONArray(); }
    }
    public static synchronized void clearPending(List<String> ids) {
        JSONArray p = pendingMeta(), keep = new JSONArray();
        for (int i = 0; i < p.length(); i++) {
            JSONObject m = p.optJSONObject(i);
            if (m == null) continue;
            String id = m.optString("tripId");
            if (ids.contains(id)) { tripFile(id).delete(); } else keep.put(m);
        }
        prefs.edit().putString("pending", keep.toString()).apply();
    }
    public static List<String> toList(JSONArray a) {
        List<String> l = new ArrayList<>();
        if (a != null) for (int i = 0; i < a.length(); i++) l.add(a.optString(i));
        return l;
    }

    // ---- automatic trips ----
    /** Boot the movement detection was registered in, plus one (0 = not registered). Activity updates are lost at reboot. */
    public static int autoReg() { return prefs.getInt("autoReg", 0); }
    public static void setAutoReg(int v) { prefs.edit().putInt("autoReg", v).apply(); }

    /** Deletes the fixes of a trip that was thrown away. */
    public static synchronized void deleteTrip(String tripId) { try { tripFile(tripId).delete(); } catch (Exception ignored) {} }

    /** The person said "yes, it was this vehicle" for a trip that is already closed but not yet imported by the web app. */
    public static synchronized boolean confirmPending(String tripId, String vehicleId, String vehicleName) {
        JSONArray p = pendingMeta();
        boolean hit = false;
        for (int i = 0; i < p.length(); i++) {
            JSONObject m = p.optJSONObject(i);
            if (m != null && tripId.equals(m.optString("tripId"))) {
                try { m.put("vehicleId", vehicleId); m.put("vehicleName", vehicleName); m.put("confirmed", true); hit = true; } catch (Exception ignored) {}
            }
        }
        if (hit) prefs.edit().putString("pending", p.toString()).apply();
        return hit;
    }

    /** "Not me" for a trip that is closed but not yet imported: nothing is kept. */
    public static synchronized void dropPending(String tripId) {
        List<String> one = new ArrayList<>();
        one.add(tripId);
        clearPending(one);
    }

    /** Trips nobody answered within the chosen number of days are forgotten here too (the web app does the same with its list). */
    public static synchronized void purgeStaleAuto(long maxAgeMs) {
        JSONArray p = pendingMeta(), keep = new JSONArray();
        long now = System.currentTimeMillis();
        boolean drop = false;
        for (int i = 0; i < p.length(); i++) {
            JSONObject m = p.optJSONObject(i);
            if (m == null) continue;
            long at = TripService.parseIso(m.optString("end", m.optString("start")));
            if ("auto".equals(m.optString("trigger")) && !m.optBoolean("confirmed") && at > 0 && now - at > maxAgeMs) { tripFile(m.optString("tripId")).delete(); drop = true; }
            else keep.put(m);
        }
        if (drop) prefs.edit().putString("pending", keep.toString()).apply();
    }

    /** What the person answered on the notifications: tripId -> vehicleId or "no". The web app picks these up and clears them. */
    public static synchronized void putAnswer(String tripId, String answer) {
        try {
            JSONObject all = rawAnswers();
            JSONObject e = new JSONObject();
            e.put("a", answer); e.put("t", System.currentTimeMillis());
            all.put(tripId, e);
            prefs.edit().putString("answers", all.toString()).apply();
        } catch (Exception ignored) {}
    }
    private static JSONObject rawAnswers() {
        try { return new JSONObject(prefs.getString("answers", "{}")); } catch (Exception e) { return new JSONObject(); }
    }
    public static synchronized JSONObject answers() {
        JSONObject all = rawAnswers(), out = new JSONObject(), keep = new JSONObject();
        long now = System.currentTimeMillis();
        java.util.Iterator<String> it = all.keys();
        boolean pruned = false;
        while (it.hasNext()) {
            String id = it.next();
            JSONObject e = all.optJSONObject(id);
            if (e == null || now - e.optLong("t") > 30L * 86400000L) { pruned = true; continue; } // answers nobody collected for a month
            try { out.put(id, e.optString("a")); keep.put(id, e); } catch (Exception ignored) {}
        }
        if (pruned) prefs.edit().putString("answers", keep.toString()).apply();
        return out;
    }
    public static synchronized void clearAnswers(List<String> ids) {
        JSONObject all = rawAnswers();
        for (String id : ids) all.remove(id);
        prefs.edit().putString("answers", all.toString()).apply();
    }

    // ---- what the car screen shows (sent by the web app) ----
    public static void setCarPayload(JSONObject p) { put("car", p); changed(); }
    public static JSONObject carPayload() { JSONObject p = obj("car"); return p == null ? new JSONObject() : p; }
}
