package app.ride.nativebridge;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/**
 * Google Play services calls this when the phone starts or stops being "in a vehicle", even with Ride closed.
 * Starting the GPS service from here is allowed on Android 12+ (activity recognition transitions are an exemption),
 * as long as location "all the time" was granted.
 */
public class ActivityTransitionReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context ctx, Intent intent) {
        AutoDetect.onTransition(ctx, intent);
    }
}
