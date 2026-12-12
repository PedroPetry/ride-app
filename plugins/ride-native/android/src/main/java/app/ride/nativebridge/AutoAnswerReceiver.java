package app.ride.nativebridge;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** A button of the "was it your vehicle?" notification was pressed ("Sim, <veículo>" or "Não fui eu"). */
public class AutoAnswerReceiver extends BroadcastReceiver {
    static final String ACTION = "app.ride.AUTO_ANSWER";

    @Override
    public void onReceive(Context ctx, Intent intent) {
        if (intent == null || !ACTION.equals(intent.getAction())) return;
        String tripId = intent.getStringExtra("tripId"), answer = intent.getStringExtra("answer");
        if (tripId == null || answer == null) return;
        RideStore.init(ctx);
        AutoDetect.answer(ctx, tripId, answer, false);
    }
}
