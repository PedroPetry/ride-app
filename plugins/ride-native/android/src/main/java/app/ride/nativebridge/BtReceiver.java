package app.ride.nativebridge;

import android.annotation.SuppressLint;
import android.bluetooth.BluetoothClass;
import android.bluetooth.BluetoothDevice;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import com.getcapacitor.JSObject;
import org.json.JSONObject;

/**
 * Called by Android when the phone connects to / disconnects from any Bluetooth device, even with Ride closed.
 * If the device is the registered radio of a car: picks that car and starts (or schedules the end of) the trip.
 */
public class BtReceiver extends BroadcastReceiver {

    @Override
    public void onReceive(Context ctx, Intent intent) {
        RideStore.init(ctx);
        String action = intent.getAction();
        BluetoothDevice dev = extraDevice(intent);
        if (dev == null || action == null) return;

        JSObject ev = describe(dev);
        String address = ev.getString("id");
        String name = ev.getString("name");
        JSONObject vehicle = RideStore.matchVehicle(address, name);
        if (vehicle != null) ev.put("vehicleId", vehicle.optString("id"));

        if (BluetoothDevice.ACTION_ACL_CONNECTED.equals(action)) {
            RideStore.setConnected(ev, true);
            if (vehicle != null) {
                JSONObject trip = RideStore.activeTrip();
                if (trip != null && vehicle.optString("id").equals(trip.optString("vehicleId"))) {
                    TripService.cancelStop(ctx); // reconnected before the end of the waiting time
                    TripService.ensureRunning(ctx); // and the service may have been killed meanwhile
                } else if (vehicle.optBoolean("autoStart")) {
                    TripService.startNew(ctx, vehicle, "bt", name);
                }
            }
            RideNativePlugin.emit("btConnected", ev, true);
        } else if (BluetoothDevice.ACTION_ACL_DISCONNECTED.equals(action)) {
            RideStore.setConnected(ev, false);
            if (vehicle != null && vehicle.optBoolean("autoStop")) {
                JSONObject trip = RideStore.activeTrip();
                if (trip != null && vehicle.optString("id").equals(trip.optString("vehicleId"))) {
                    long now = System.currentTimeMillis(), pending = RideStore.stopAt();
                    // a second disconnect event must not push the end of the trip further away
                    long stopAt = pending > now ? pending : now + vehicle.optLong("stopDelaySec", 120) * 1000L;
                    TripService.scheduleStop(ctx, stopAt);
                    ev.put("stopAt", stopAt);
                }
            }
            RideNativePlugin.emit("btDisconnected", ev, true);
        }
    }

    @SuppressWarnings("deprecation")
    private static BluetoothDevice extraDevice(Intent intent) {
        return Build.VERSION.SDK_INT >= 33
            ? intent.getParcelableExtra(BluetoothDevice.EXTRA_DEVICE, BluetoothDevice.class)
            : intent.getParcelableExtra(BluetoothDevice.EXTRA_DEVICE);
    }

    @SuppressLint("MissingPermission")
    static JSObject describe(BluetoothDevice dev) {
        JSObject o = new JSObject();
        o.put("id", dev.getAddress());
        String name = null;
        boolean isCar = false, known = false;
        try { name = dev.getName(); } catch (SecurityException ignored) {}
        try {
            BluetoothClass c = dev.getBluetoothClass();
            if (c != null) {
                known = true;
                int d = c.getDeviceClass();
                isCar = d == BluetoothClass.Device.AUDIO_VIDEO_CAR_AUDIO || d == BluetoothClass.Device.AUDIO_VIDEO_HANDSFREE;
            } else if (dev.getType() == BluetoothDevice.DEVICE_TYPE_LE) {
                known = true; // BLE only (watches, trackers): never a car radio, so the app does not ask about it
            }
        } catch (SecurityException ignored) {}
        o.put("name", name != null ? name : dev.getAddress());
        if (known) o.put("isCar", isCar);
        return o;
    }
}
