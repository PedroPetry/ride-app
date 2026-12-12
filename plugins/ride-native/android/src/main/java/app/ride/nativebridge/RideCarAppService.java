package app.ride.nativebridge;

import android.content.Intent;
import android.net.Uri;
import android.os.Handler;
import android.os.Looper;
import androidx.annotation.NonNull;
import androidx.car.app.CarAppService;
import androidx.car.app.CarContext;
import androidx.car.app.CarToast;
import androidx.car.app.Screen;
import androidx.car.app.Session;
import androidx.car.app.model.Action;
import androidx.car.app.model.CarColor;
import androidx.car.app.model.Pane;
import androidx.car.app.model.PaneTemplate;
import androidx.car.app.model.Row;
import androidx.car.app.model.Template;
import androidx.car.app.validation.HostValidator;
import androidx.lifecycle.DefaultLifecycleObserver;
import androidx.lifecycle.LifecycleOwner;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import org.json.JSONObject;

/**
 * Android Auto: Ride on the car's screen. Shows the car, the trip being measured, the destination,
 * the month's spending and the next maintenance, with buttons to start/stop the trip and to navigate.
 */
public class RideCarAppService extends CarAppService {

    @NonNull
    @Override
    public HostValidator createHostValidator() {
        // Accepts any Android Auto host. For a Play Store release, replace with a HostValidator.Builder allow-list.
        return HostValidator.ALLOW_ALL_HOSTS_VALIDATOR;
    }

    @NonNull
    @Override
    public Session onCreateSession() {
        return new Session() {
            @NonNull
            @Override
            public Screen onCreateScreen(@NonNull Intent intent) {
                RideStore.init(getCarContext());
                return new RideScreen(getCarContext());
            }
        };
    }

    static class RideScreen extends Screen implements RideStore.Listener, DefaultLifecycleObserver {
        private final Handler handler = new Handler(Looper.getMainLooper());
        private long lastInvalidate = 0;
        private boolean scheduled = false;
        private final Runnable tick = new Runnable() {
            @Override public void run() {
                if (RideStore.stopAt() > 0) refresh();
                handler.postDelayed(this, 5000);
            }
        };

        RideScreen(@NonNull CarContext ctx) {
            super(ctx);
            getLifecycle().addObserver(this);
        }

        @Override public void onStart(@NonNull LifecycleOwner owner) { RideStore.addListener(this); handler.postDelayed(tick, 5000); }
        @Override public void onStop(@NonNull LifecycleOwner owner) { RideStore.removeListener(this); handler.removeCallbacksAndMessages(null); scheduled = false; }

        /** May be called from any thread (plugin thread, location callbacks): the work always happens on the main thread. */
        @Override
        public void onRideChanged() { refresh(); }

        private void refresh() { handler.post(this::refreshOnMain); }

        /** At most one redraw every 3 s (the car host limits how often a screen may change). */
        private void refreshOnMain() {
            long wait = 3000 - (System.currentTimeMillis() - lastInvalidate);
            if (wait <= 0) { lastInvalidate = System.currentTimeMillis(); invalidate(); return; }
            if (scheduled) return;
            scheduled = true;
            handler.postDelayed(() -> { scheduled = false; lastInvalidate = System.currentTimeMillis(); invalidate(); }, wait);
        }

        private static String km(double v) { return String.format(new Locale("pt", "BR"), "%.1f km", v); }

        /** Rows a PaneTemplate may hold (documented limit of the Car App Library). */
        private static final int PANE_ROWS = 4;

        @NonNull
        @Override
        public Template onGetTemplate() {
            JSONObject car = RideStore.carPayload();
            JSONObject trip = RideStore.activeTrip();
            if (trip != null && trip.optBoolean("probing")) trip = null; // automatic detection still checking: not a trip yet
            JSONObject veh = trip != null ? RideStore.vehicle(trip.optString("vehicleId")) : RideStore.activeVehicle();
            String title = veh != null ? veh.optString("name", "Ride") : car.optString("vehicle", "Ride");
            Pane.Builder pane = new Pane.Builder();

            if (veh == null && car.optBoolean("empty", true) && car.optString("vehicle").isEmpty()) {
                pane.addRow(new Row.Builder().setTitle("Abra o Ride no celular").addText("Cadastre seu carro para ver as informações aqui.").build());
                return new PaneTemplate.Builder(pane.build()).setHeaderAction(Action.APP_ICON).setTitle("Ride").build();
            }

            // trip: live numbers from the trip service; the app's numbers when it is open
            long stopAt = RideStore.stopAt();
            String tripText;
            if (trip != null) {
                boolean appOpen = car.optString("tripState").equals("tracking") || car.optString("tripState").equals("paused");
                String dist = appOpen && !car.optString("distance").isEmpty() ? car.optString("distance") : km(TripService.liveKm);
                tripText = dist + (appOpen && !car.optString("duration").isEmpty() ? " · " + car.optString("duration") : "") + " · " + Math.round(appOpen ? car.optDouble("speed", 0) : TripService.liveSpeed) + " km/h";
                if (stopAt > 0) {
                    long s = Math.max(0, (stopAt - System.currentTimeMillis()) / 1000);
                    tripText += String.format(Locale.US, " · encerra em %d:%02d", s / 60, s % 60);
                }
            } else tripText = "Nenhuma viagem agora";

            // a pane holds at most 4 rows; the most useful come first
            List<Row> rows = new ArrayList<>();
            rows.add(new Row.Builder().setTitle("Viagem").addText(tripText).build());
            String dest = car.optString("destination");
            if (trip != null && !dest.isEmpty()) rows.add(new Row.Builder().setTitle("Destino").addText(dest).build());
            else rows.add(new Row.Builder().setTitle("Odômetro").addText(car.optString("odometer", veh != null ? km(veh.optDouble("odometer", 0)) : "—")).build());
            if (!car.optString("reminder").isEmpty())
                rows.add(new Row.Builder().setTitle("Manutenção").addText(car.optString("reminder")).build());
            if (!car.optString("monthSpent").isEmpty())
                rows.add(new Row.Builder().setTitle("Gasto em " + car.optString("monthLabel", "este mês")).addText(car.optString("monthSpent")).build());
            for (int i = 0; i < Math.min(rows.size(), PANE_ROWS); i++) pane.addRow(rows.get(i));

            final JSONObject vehicle = veh;
            if (trip != null) {
                if (stopAt > 0) {
                    pane.addAction(new Action.Builder().setTitle("Continuar viagem").setBackgroundColor(CarColor.PRIMARY)
                        .setOnClickListener(() -> { TripService.cancelStopByUser(getCarContext()); refresh(); }).build());
                } else {
                    pane.addAction(new Action.Builder().setTitle("Encerrar viagem").setBackgroundColor(CarColor.PRIMARY)
                        .setOnClickListener(() -> {
                            TripService.stopNow(getCarContext());
                            CarToast.makeText(getCarContext(), "Viagem salva", CarToast.LENGTH_SHORT).show();
                            refresh();
                        }).build());
                }
            } else if (vehicle != null) {
                pane.addAction(new Action.Builder().setTitle("Iniciar viagem").setBackgroundColor(CarColor.PRIMARY)
                    .setOnClickListener(() -> {
                        TripService.startNew(getCarContext(), vehicle, "car", null);
                        // Android may refuse to start the GPS service while the phone app is in the background
                        CarToast.makeText(getCarContext(), TripService.lastStartFailed ? "Abra o Ride no celular para medir a viagem" : "Viagem iniciada", CarToast.LENGTH_LONG).show();
                        refresh();
                    }).build());
            }
            if (!dest.isEmpty() && trip != null) {
                final double lat = car.optDouble("destLat", 0), lng = car.optDouble("destLng", 0);
                pane.addAction(new Action.Builder().setTitle("Navegar")
                    .setOnClickListener(() -> {
                        // opens the car's navigation app (Google Maps, or whichever one is chosen in Android Auto)
                        String q = lat != 0 || lng != 0 ? String.format(Locale.US, "%.6f,%.6f", lat, lng) : Uri.encode(dest);
                        try { getCarContext().startCarApp(new Intent(CarContext.ACTION_NAVIGATE, Uri.parse("geo:0,0?q=" + q))); }
                        catch (Exception e) { CarToast.makeText(getCarContext(), "Abra o Google Maps na tela do carro", CarToast.LENGTH_LONG).show(); }
                    }).build());
            }
            return new PaneTemplate.Builder(pane.build()).setHeaderAction(Action.APP_ICON).setTitle(title).build();
        }
    }
}
