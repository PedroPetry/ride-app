package app.ride.nativebridge;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.Activity;
import android.bluetooth.BluetoothAdapter;
import android.bluetooth.BluetoothDevice;
import android.bluetooth.BluetoothManager;
import android.bluetooth.BluetoothProfile;
import android.content.Context;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Matrix;
import android.media.ExifInterface;
import android.net.Uri;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.os.PowerManager;
import android.provider.MediaStore;
import android.provider.Settings;
import android.util.Base64;
import androidx.activity.result.ActivityResult;
import androidx.core.content.FileProvider;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.util.HashSet;
import java.util.Set;
import org.json.JSONArray;
import org.json.JSONObject;

/** Bridge between the Ride web app and Android: car radio, background trips, Android Auto screen, Google Maps. */
@CapacitorPlugin(
    name = "RideNative",
    permissions = {
        @Permission(alias = "location", strings = { Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION }),
        @Permission(alias = "background", strings = { "android.permission.ACCESS_BACKGROUND_LOCATION" }),
        @Permission(alias = "bluetooth", strings = { "android.permission.BLUETOOTH_CONNECT" }),
        @Permission(alias = "notifications", strings = { "android.permission.POST_NOTIFICATIONS" }),
        @Permission(alias = "activity", strings = { "android.permission.ACTIVITY_RECOGNITION" }),
        @Permission(alias = "camera", strings = { Manifest.permission.CAMERA })
    }
)
public class RideNativePlugin extends Plugin {
    private static volatile RideNativePlugin instance;
    private File pendingPhotoFile;

    @Override
    public void load() {
        RideStore.init(getContext());
        instance = this;
    }

    @Override
    protected void handleOnDestroy() {
        if (instance == this) instance = null;
    }

    /** Ride is on screen again: if a trip is open (started by the radio or the car screen while Android refused the service), start the service now. */
    @Override
    protected void handleOnResume() {
        TripService.ensureRunning(getContext());
        AutoDetect.sync(getContext(), true); // Google Play services may have dropped the registration (update, reboot)
    }

    /** Sends an event to the web app if it is open (Ride closed: the receiver and the service work alone). */
    static void emit(String event, JSObject data, boolean retain) {
        RideNativePlugin p = instance;
        if (p == null) return;
        new Handler(Looper.getMainLooper()).post(() -> p.notifyListeners(event, data, retain));
    }

    @PluginMethod
    public void setProfiles(PluginCall call) {
        RideStore.setProfiles(call.getData());
        AutoDetect.sync(getContext(), false); // "Detectar viagem em movimento" turned on or off
        call.resolve();
    }

    @PluginMethod
    public void getState(PluginCall call) {
        JSObject r = new JSObject();
        JSONObject t = RideStore.activeTrip();
        if (t != null && !t.optBoolean("probing")) r.put("activeTrip", t); // a probe is not a trip until the speed proves it
        r.put("connected", RideStore.connected());
        r.put("platform", "android");
        call.resolve(r);
    }

    // ---------- car radio ----------
    private boolean needsBtPermission() {
        return Build.VERSION.SDK_INT >= 31 && getPermissionState("bluetooth") != PermissionState.GRANTED;
    }

    /** Opens the native Android camera directly and returns a resized JPEG dataUrl (fixes WebView opening gallery). */
    @PluginMethod
    public void takePhoto(PluginCall call) {
        if (getPermissionState("camera") != PermissionState.GRANTED) {
            requestPermissionForAlias("camera", call, "cameraPermCallback");
            return;
        }
        launchCamera(call);
    }

    @PermissionCallback
    private void cameraPermCallback(PluginCall call) {
        if (getPermissionState("camera") != PermissionState.GRANTED) {
            call.reject("Permissão de câmera negada", "denied");
            return;
        }
        launchCamera(call);
    }

    private void launchCamera(PluginCall call) {
        try {
            Intent intent = new Intent(MediaStore.ACTION_IMAGE_CAPTURE);
            if (intent.resolveActivity(getContext().getPackageManager()) == null) {
                call.reject("Nenhuma câmera disponível neste aparelho", "unavailable");
                return;
            }
            File f = File.createTempFile("ride_os_", ".jpg", getContext().getCacheDir());
            Uri uri = FileProvider.getUriForFile(getContext(), getContext().getPackageName() + ".fileprovider", f);
            intent.putExtra(MediaStore.EXTRA_OUTPUT, uri);
            intent.addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION | Intent.FLAG_GRANT_READ_URI_PERMISSION);
            pendingPhotoFile = f;
            startActivityForResult(call, intent, "cameraResult");
        } catch (Exception e) {
            call.reject("Não foi possível abrir a câmera: " + e.getMessage());
        }
    }

    @ActivityCallback
    private void cameraResult(PluginCall call, ActivityResult result) {
        File f = pendingPhotoFile;
        pendingPhotoFile = null;
        if (result == null || result.getResultCode() != Activity.RESULT_OK || f == null || !f.exists() || f.length() == 0) {
            if (f != null) f.delete();
            call.reject("cancelado", "canceled");
            return;
        }
        try {
            BitmapFactory.Options bounds = new BitmapFactory.Options();
            bounds.inJustDecodeBounds = true;
            BitmapFactory.decodeFile(f.getAbsolutePath(), bounds);
            int maxDim = 1800;
            int sample = 1;
            int largest = Math.max(bounds.outWidth, bounds.outHeight);
            while (largest / sample > maxDim * 2) sample *= 2;

            BitmapFactory.Options opts = new BitmapFactory.Options();
            opts.inSampleSize = sample;
            Bitmap bmp = BitmapFactory.decodeFile(f.getAbsolutePath(), opts);
            if (bmp == null) { call.reject("Não foi possível ler a foto"); return; }

            // Apply EXIF rotation so OCR reads upright text
            int rot = 0;
            try {
                ExifInterface exif = new ExifInterface(f.getAbsolutePath());
                int ori = exif.getAttributeInt(ExifInterface.TAG_ORIENTATION, ExifInterface.ORIENTATION_NORMAL);
                if (ori == ExifInterface.ORIENTATION_ROTATE_90) rot = 90;
                else if (ori == ExifInterface.ORIENTATION_ROTATE_180) rot = 180;
                else if (ori == ExifInterface.ORIENTATION_ROTATE_270) rot = 270;
            } catch (Exception ignored) {}

            int w = bmp.getWidth(), h = bmp.getHeight();
            float scale = Math.min(1f, (float) maxDim / Math.max(w, h));
            if (rot != 0 || scale < 1f) {
                Matrix mx = new Matrix();
                if (scale < 1f) mx.postScale(scale, scale);
                if (rot != 0) mx.postRotate(rot);
                Bitmap next = Bitmap.createBitmap(bmp, 0, 0, w, h, mx, true);
                if (next != bmp) { bmp.recycle(); bmp = next; }
            }

            ByteArrayOutputStream baos = new ByteArrayOutputStream();
            bmp.compress(Bitmap.CompressFormat.JPEG, 86, baos);
            bmp.recycle();
            String dataUrl = "data:image/jpeg;base64," + Base64.encodeToString(baos.toByteArray(), Base64.NO_WRAP);
            JSObject out = new JSObject();
            out.put("dataUrl", dataUrl);
            call.resolve(out);
        } catch (Exception e) {
            call.reject("Erro ao processar a foto: " + e.getMessage());
        } finally {
            f.delete();
        }
    }

    /** Reads the text of a photo (service order) on the device with ML Kit (bundled model, works offline). */
    @PluginMethod
    public void scanText(final PluginCall call) {
        String b64 = call.getString("image");
        if (b64 == null || b64.isEmpty()) { call.reject("Imagem inválida"); return; }
        try {
            byte[] raw = android.util.Base64.decode(b64, android.util.Base64.DEFAULT);
            android.graphics.Bitmap bmp = android.graphics.BitmapFactory.decodeByteArray(raw, 0, raw.length);
            if (bmp == null) { call.reject("Imagem inválida"); return; }
            final com.google.mlkit.vision.text.TextRecognizer rec = com.google.mlkit.vision.text.TextRecognition.getClient(
                com.google.mlkit.vision.text.latin.TextRecognizerOptions.DEFAULT_OPTIONS);
            rec.process(com.google.mlkit.vision.common.InputImage.fromBitmap(bmp, 0))
                .addOnSuccessListener(t -> { JSObject o = new JSObject(); o.put("text", t.getText()); call.resolve(o); rec.close(); })
                .addOnFailureListener(e -> { call.reject("Falha ao ler a imagem: " + e.getMessage()); rec.close(); });
        } catch (Exception e) {
            call.reject("Falha ao ler a imagem: " + e.getMessage());
        }
    }

    @PluginMethod
    public void listCarDevices(PluginCall call) {
        if (needsBtPermission()) { requestPermissionForAlias("bluetooth", call, "btPermCallback"); return; }
        listDevices(call);
    }

    @PermissionCallback
    private void btPermCallback(PluginCall call) {
        if (needsBtPermission()) { call.reject("Permissão de Bluetooth negada", "denied"); return; }
        listDevices(call);
    }

    @SuppressLint("MissingPermission")
    private void listDevices(PluginCall call) {
        BluetoothManager bm = (BluetoothManager) getContext().getSystemService(Context.BLUETOOTH_SERVICE);
        BluetoothAdapter ad = bm != null ? bm.getAdapter() : null;
        if (ad == null) { call.reject("Este aparelho não tem Bluetooth", "unavailable"); return; }
        if (!ad.isEnabled()) { call.reject("Ligue o Bluetooth do celular", "off"); return; }
        Set<String> connected = new HashSet<>();
        JSONArray c = RideStore.connected();
        for (int i = 0; i < c.length(); i++) { JSONObject cd = c.optJSONObject(i); if (cd != null) connected.add(cd.optString("id").toUpperCase()); }
        // ask the audio profiles which devices are connected right now (car radios use A2DP / hands-free)
        final int[] pending = { 2 };
        final Runnable done = () -> {
            try {
                JSArray list = new JSArray();
                for (BluetoothDevice d : ad.getBondedDevices()) {
                    JSObject o = BtReceiver.describe(d);
                    o.put("connected", connected.contains(d.getAddress().toUpperCase()));
                    list.put(o);
                }
                JSObject r = new JSObject(); r.put("devices", list); r.put("platform", "android");
                call.resolve(r);
            } catch (SecurityException e) {
                call.reject("Permissão de Bluetooth negada", "denied");
            }
        };
        BluetoothProfile.ServiceListener l = new BluetoothProfile.ServiceListener() {
            @Override public void onServiceConnected(int profile, BluetoothProfile proxy) {
                try { for (BluetoothDevice d : proxy.getConnectedDevices()) connected.add(d.getAddress().toUpperCase()); } catch (Exception ignored) {}
                ad.closeProfileProxy(profile, proxy);
                synchronized (pending) { if (--pending[0] == 0) done.run(); }
            }
            @Override public void onServiceDisconnected(int profile) {}
        };
        boolean a = ad.getProfileProxy(getContext(), l, BluetoothProfile.A2DP);
        boolean h = ad.getProfileProxy(getContext(), l, BluetoothProfile.HEADSET);
        synchronized (pending) { pending[0] -= (a ? 0 : 1) + (h ? 0 : 1); if (pending[0] <= 0) done.run(); }
    }

    /**
     * Permissions for automatic trips with Ride closed: location, notifications (Android 13+), Bluetooth (Android 12+),
     * location "all the time" (Android 10+) and no battery optimisation. Each step is asked once per call, so a denial
     * ends the sequence instead of asking again. Resolves with the same object as getSetup.
     */
    @PluginMethod
    public void requestSetup(PluginCall call) {
        JSObject d = call.getData();
        if (!d.has("askedLocation") && getPermissionState("location") != PermissionState.GRANTED) { d.put("askedLocation", true); requestPermissionForAlias("location", call, "setupCallback"); return; }
        if (!d.has("askedNotif") && Build.VERSION.SDK_INT >= 33 && getPermissionState("notifications") != PermissionState.GRANTED) { d.put("askedNotif", true); requestPermissionForAlias("notifications", call, "setupCallback"); return; }
        if (!d.has("askedBt") && needsBtPermission()) { d.put("askedBt", true); requestPermissionForAlias("bluetooth", call, "setupCallback"); return; }
        if (!d.has("askedActivity") && d.optBoolean("auto", false) && needsActivityPermission()) { d.put("askedActivity", true); requestPermissionForAlias("activity", call, "setupCallback"); return; }
        if (!d.has("askedBackground") && Build.VERSION.SDK_INT >= 29 && getPermissionState("location") == PermissionState.GRANTED && getPermissionState("background") != PermissionState.GRANTED) {
            d.put("askedBackground", true);
            requestPermissionForAlias("background", call, "setupCallback"); // Android opens the settings page: choose "Permitir o tempo todo"
            return;
        }
        PowerManager pm = (PowerManager) getContext().getSystemService(Context.POWER_SERVICE);
        boolean batteryOk = pm == null || pm.isIgnoringBatteryOptimizations(getContext().getPackageName());
        if (!batteryOk && !d.has("askedBattery")) {
            d.put("askedBattery", true);
            try {
                @SuppressLint("BatteryLife")
                Intent i = new Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS, Uri.parse("package:" + getContext().getPackageName()));
                i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                getContext().startActivity(i);
            } catch (Exception ignored) {}
        }
        AutoDetect.sync(getContext(), true); // the activity permission may have just been granted
        call.resolve(setupStatus());
    }

    @PermissionCallback
    private void setupCallback(PluginCall call) { requestSetup(call); }

    /** Movement detection (Google Activity Recognition) needs this runtime permission from Android 10. */
    private boolean needsActivityPermission() {
        return Build.VERSION.SDK_INT >= 29 && getPermissionState("activity") != PermissionState.GRANTED;
    }

    private JSObject setupStatus() {
        PowerManager pm = (PowerManager) getContext().getSystemService(Context.POWER_SERVICE);
        JSObject r = new JSObject();
        r.put("location", getPermissionState("location") == PermissionState.GRANTED);
        r.put("background", Build.VERSION.SDK_INT < 29 || getPermissionState("background") == PermissionState.GRANTED);
        r.put("bluetooth", !needsBtPermission());
        r.put("activity", !needsActivityPermission());
        r.put("battery", pm == null || pm.isIgnoringBatteryOptimizations(getContext().getPackageName()));
        return r;
    }

    @PluginMethod
    public void getSetup(PluginCall call) { call.resolve(setupStatus()); }

    // ---------- trips ----------
    @PluginMethod
    public void startTrip(PluginCall call) {
        if (getPermissionState("location") != PermissionState.GRANTED) { requestPermissionForAlias("location", call, "startTripCallback"); return; }
        doStartTrip(call);
    }

    @PermissionCallback
    private void startTripCallback(PluginCall call) {
        if (getPermissionState("location") != PermissionState.GRANTED) { call.reject("Permissão de localização negada", "1"); return; }
        doStartTrip(call);
    }

    private void doStartTrip(PluginCall call) {
        String tripId = call.getString("tripId");
        if (tripId == null) { call.reject("tripId"); return; }
        JSONObject cur = RideStore.activeTrip();
        if (cur != null && !tripId.equals(cur.optString("tripId"))) TripService.stopNow(getContext());
        TripService.start(getContext(), tripId, call.getString("vehicleId"), call.getString("vehicleName", "Ride"),
            call.getString("trigger", "manual"), null, call.getString("start", TripService.iso(System.currentTimeMillis())), call.getString("accountId"), false);
        JSObject r = new JSObject();
        r.put("tripId", tripId);
        r.put("fixes", RideStore.fixes(tripId, call.getLong("afterSeq", 0L)));
        call.resolve(r);
    }

    @PluginMethod
    public void stopTrip(PluginCall call) {
        JSONObject cur = RideStore.activeTrip();
        String id = call.getString("tripId");
        if (cur != null && (id == null || id.equals(cur.optString("tripId")))) TripService.stopNow(getContext());
        call.resolve();
    }

    @PluginMethod
    public void getTripFixes(PluginCall call) {
        JSObject r = new JSObject();
        r.put("fixes", RideStore.fixes(call.getString("tripId", ""), call.getLong("afterSeq", 0L)));
        call.resolve(r);
    }

    @PluginMethod
    public void getPendingTrips(PluginCall call) {
        String acc = call.getString("accountId", "");
        JSONArray metas = RideStore.pendingMeta();
        JSArray out = new JSArray();
        for (int i = 0; i < metas.length(); i++) {
            JSONObject m = metas.optJSONObject(i);
            if (m == null) continue;
            // trips of another account stay here until that account logs in (JS clears whatever it receives)
            String owner = m.optString("accountId");
            if (!acc.isEmpty() && !owner.isEmpty() && !owner.equals(acc)) continue;
            try {
                JSObject t = new JSObject(m.toString());
                t.put("fixes", RideStore.fixes(m.optString("tripId"), 0));
                out.put(t);
            } catch (Exception ignored) {}
        }
        JSObject r = new JSObject(); r.put("trips", out);
        call.resolve(r);
    }

    @PluginMethod
    public void clearPendingTrips(PluginCall call) {
        RideStore.clearPending(RideStore.toList(call.getArray("tripIds", new JSArray())));
        call.resolve();
    }

    // ---------- automatic trips ----------
    /** The person answered inside the app ("yes, this vehicle" / "no"): update the trip and remove the notifications. */
    @PluginMethod
    public void answerAutoTrip(PluginCall call) {
        String id = call.getString("tripId"), answer = call.getString("answer");
        if (id == null || answer == null) { call.reject("tripId e answer são obrigatórios"); return; }
        AutoDetect.answer(getContext(), id, answer, true);
        call.resolve();
    }

    /** Answers given on notifications while Ride was closed: { answers: { tripId: vehicleId | "no" } }. */
    @PluginMethod
    public void getAutoAnswers(PluginCall call) {
        JSObject r = new JSObject();
        r.put("answers", RideStore.answers());
        call.resolve(r);
    }

    @PluginMethod
    public void clearAutoAnswers(PluginCall call) {
        RideStore.clearAnswers(RideStore.toList(call.getArray("tripIds", new JSArray())));
        call.resolve();
    }

    @PluginMethod
    public void cancelAutoStop(PluginCall call) {
        TripService.cancelStop(getContext());
        call.resolve();
    }

    // ---------- car screen and Google Maps ----------
    @PluginMethod
    public void updateCarScreen(PluginCall call) {
        RideStore.setCarPayload(call.getData());
        call.resolve();
    }

    @PluginMethod
    public void openUrl(PluginCall call) {
        String url = call.getString("url");
        if (url == null) { call.reject("url"); return; }
        try {
            Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            if (url.contains("google.com/maps")) { // use the Google Maps app when it is installed, the browser otherwise
                Intent g = new Intent(i).setPackage("com.google.android.apps.maps");
                if (g.resolveActivity(getContext().getPackageManager()) != null) i = g;
            }
            getContext().startActivity(i);
            call.resolve();
        } catch (Exception e) {
            call.reject("Não foi possível abrir o link", e);
        }
    }
}
