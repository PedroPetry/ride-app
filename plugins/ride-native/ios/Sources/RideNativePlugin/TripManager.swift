import Foundation
import CoreLocation
import AVFoundation

/// Records trips with the GPS in background and watches the audio route to recognise the car radio.
/// iOS does not wake apps on Bluetooth connections. Ride keeps "significant location change" monitoring on:
/// when you start driving, iOS wakes Ride, which checks whether the phone is connected to a registered radio.
/// An iPhone Shortcuts automation (ride://bt?state=on&dev=...) is the instant alternative.
final class TripManager: NSObject, CLLocationManagerDelegate {
    static let shared = TripManager()
    private let lm = CLLocationManager()
    private let store = RideStore.shared
    private var booted = false
    private var tracking = false
    private var seq = 0
    private var last: CLLocation?
    private var stopTimer: Timer?
    /// When the trip ends after the radio went away (epoch ms, 0 = none). Kept in the store so it survives the app being killed.
    var stopAt: Double { store.stopAt }
    private(set) var liveKm: Double = 0
    private(set) var liveSpeed: Double = 0
    var emit: ((String, [String: Any]) -> Void)?

    func boot() {
        if booted { return }
        booted = true
        lm.delegate = self
        lm.activityType = .automotiveNavigation
        lm.desiredAccuracy = kCLLocationAccuracyBestForNavigation
        lm.distanceFilter = 3
        lm.pausesLocationUpdatesAutomatically = false
        NotificationCenter.default.addObserver(self, selector: #selector(routeChanged(_:)), name: AVAudioSession.routeChangeNotification, object: nil)
        if CLLocationManager.significantLocationChangeMonitoringAvailable() && lm.authorizationStatus == .authorizedAlways {
            lm.startMonitoringSignificantLocationChanges()
        }
        if let t = store.activeTrip, let id = t["tripId"] as? String {
            seq = store.lastSeq(id); beginUpdates()
            // the end-of-trip timer died with the previous process: pick it up again (or close the trip if the time is over)
            if store.stopAt > 0 { scheduleStop(at: store.stopAt) }
        }
        checkRoute(fromEvent: false)
    }

    static func iso(_ d: Date = Date()) -> String {
        let f = ISO8601DateFormatter(); f.formatOptions = [.withInternetDateTime, .withFractionalSeconds]; return f.string(from: d)
    }

    // MARK: car radio (audio route)
    private func carOutputs() -> [[String: Any]] {
        let car: Set<AVAudioSession.Port> = [.bluetoothA2DP, .bluetoothHFP, .bluetoothLE, .carAudio]
        return AVAudioSession.sharedInstance().currentRoute.outputs.filter { car.contains($0.portType) }.map {
            ["id": $0.uid, "name": $0.portName, "isCar": $0.portType == .carAudio || $0.portType == .bluetoothHFP || $0.portType == .bluetoothA2DP, "connected": true]
        }
    }
    func listCarDevices() -> [[String: Any]] { carOutputs() }

    @objc private func routeChanged(_ n: Notification) { DispatchQueue.main.async { self.checkRoute(fromEvent: true) } }

    func checkRoute(fromEvent: Bool) {
        let now = carOutputs()
        let before = store.connected
        let nowIds = Set(now.compactMap { $0["id"] as? String })
        let beforeIds = Set(before.compactMap { $0["id"] as? String })
        // disconnects first: when the route moves from A2DP to hands-free (other port id, same radio) the "connected" that follows must cancel the stop
        for d in before where !nowIds.contains(d["id"] as? String ?? "") { disconnected(d) }
        for d in now where !beforeIds.contains(d["id"] as? String ?? "") { connected(d) }
        store.connected = now
    }

    func connected(_ dev: [String: Any]) {
        var ev = dev
        guard let v = store.matchVehicle(id: dev["id"] as? String, name: dev["name"] as? String) else { emit?("btConnected", ev); return }
        ev["vehicleId"] = v["id"]
        if let t = store.activeTrip, (t["vehicleId"] as? String) == (v["id"] as? String) { cancelStop() }
        else if (v["autoStart"] as? Bool) == true { _ = startNew(vehicle: v, trigger: "bt", device: dev["name"] as? String) }
        emit?("btConnected", ev)
    }
    func disconnected(_ dev: [String: Any]) {
        var ev = dev
        if let v = store.matchVehicle(id: dev["id"] as? String, name: dev["name"] as? String) {
            ev["vehicleId"] = v["id"]
            if (v["autoStop"] as? Bool) == true, let t = store.activeTrip, (t["vehicleId"] as? String) == (v["id"] as? String) {
                let nowMs = Date().timeIntervalSince1970 * 1000
                let delay = (v["stopDelaySec"] as? Double) ?? 120
                // a second disconnect must not push the end of the trip further away
                scheduleStop(at: store.stopAt > nowMs ? store.stopAt : nowMs + delay * 1000)
                ev["stopAt"] = stopAt
            }
        }
        emit?("btDisconnected", ev)
    }

    // MARK: trips
    func startNew(vehicle: [String: Any], trigger: String, device: String?) -> String {
        if let cur = store.activeTrip {
            if (cur["vehicleId"] as? String) == (vehicle["id"] as? String) { return cur["tripId"] as? String ?? "" }
            stop()
        }
        let id = "i" + String(Int(Date().timeIntervalSince1970 * 1000), radix: 36) + String(UUID().uuidString.prefix(4))
        start(tripId: id, vehicleId: vehicle["id"] as? String ?? "", vehicleName: vehicle["name"] as? String ?? "Ride", trigger: trigger, device: device, startISO: TripManager.iso(), fresh: true)
        return id
    }

    func start(tripId: String, vehicleId: String, vehicleName: String, trigger: String, device: String?, startISO: String, accountId: String? = nil, fresh: Bool) {
        if (store.activeTrip?["tripId"] as? String) != tripId {
            var acc = accountId ?? ""
            if acc.isEmpty { acc = (store.profiles["accountId"] as? String) ?? "" }
            let t: [String: Any] = ["tripId": tripId, "vehicleId": vehicleId, "vehicleName": vehicleName, "trigger": trigger, "device": device ?? NSNull(), "start": startISO, "accountId": acc]
            stopTimer?.invalidate(); stopTimer = nil; store.stopAt = 0
            store.activeTrip = t
            liveKm = 0; liveSpeed = 0; seq = 0; last = nil
            var ev = t; ev["fresh"] = fresh
            emit?("tripStarted", ev)
        }
        beginUpdates()
    }

    private func beginUpdates() {
        if tracking { return }
        tracking = true
        if lm.authorizationStatus == .notDetermined { lm.requestWhenInUseAuthorization() }
        lm.allowsBackgroundLocationUpdates = true
        lm.showsBackgroundLocationIndicator = true
        lm.startUpdatingLocation()
    }

    func stop() {
        stopTimer?.invalidate(); stopTimer = nil
        if tracking { lm.stopUpdatingLocation(); tracking = false }
        last = nil
        guard var t = store.activeTrip else { store.stopAt = 0; return }
        t["end"] = TripManager.iso()
        store.finishTrip(t)
        liveKm = 0; liveSpeed = 0
        emit?("tripEnded", t)
    }

    func scheduleStop(at ms: Double) {
        store.stopAt = ms
        stopTimer?.invalidate()
        let wait = max(0, ms / 1000 - Date().timeIntervalSince1970)
        stopTimer = Timer.scheduledTimer(withTimeInterval: wait, repeats: false) { [weak self] _ in self?.stop() }
    }
    /// `byUser`: "Continuar" pressed on the car screen. The web app also has a timer, so it is told to stop it (carAction keep).
    func cancelStop(byUser: Bool = false) {
        stopTimer?.invalidate(); stopTimer = nil
        let had = store.stopAt > 0
        store.stopAt = 0
        if byUser && had { emit?("carAction", ["action": "keep"]) }
    }

    func requestAlways() {
        if lm.authorizationStatus == .notDetermined { lm.requestWhenInUseAuthorization() }
        else { lm.requestAlwaysAuthorization() }
    }
    var authorization: CLAuthorizationStatus { lm.authorizationStatus }

    // MARK: CLLocationManagerDelegate
    func locationManagerDidChangeAuthorization(_ m: CLLocationManager) {
        if m.authorizationStatus == .authorizedAlways && CLLocationManager.significantLocationChangeMonitoringAvailable() { m.startMonitoringSignificantLocationChanges() }
        if m.authorizationStatus == .denied || m.authorizationStatus == .restricted { emit?("fixError", ["code": 1, "message": "Permissão de localização negada"]) }
    }

    func locationManager(_ m: CLLocationManager, didUpdateLocations locs: [CLLocation]) {
        // woken by a significant change with no trip: are we in a registered car?
        if store.activeTrip == nil { checkRoute(fromEvent: true); if store.activeTrip == nil { return } }
        guard let t = store.activeTrip, let id = t["tripId"] as? String else { return }
        if store.stopAt > 0 && store.stopAt <= Date().timeIntervalSince1970 * 1000 { stop(); return } // the timer may not fire while the app was suspended
        for l in locs where l.horizontalAccuracy >= 0 {
            seq += 1
            let fix: [String: Any] = ["seq": seq, "lat": l.coordinate.latitude, "lng": l.coordinate.longitude, "acc": l.horizontalAccuracy,
                                      "speed": l.speed >= 0 ? l.speed : NSNull(), "t": Int(l.timestamp.timeIntervalSince1970 * 1000)]
            store.appendFix(id, fix)
            emit?("fix", fix)
            rough(l)
        }
        store.notify()
    }

    func locationManager(_ m: CLLocationManager, didFailWithError error: Error) {
        if (error as? CLError)?.code == .denied { emit?("fixError", ["code": 1, "message": "Permissão de localização negada"]) }
    }

    /// Rough distance for the CarPlay screen (the app measures the final distance with its own filter).
    private func rough(_ l: CLLocation) {
        let minAcc = (store.profiles["minAcc"] as? Double) ?? 35
        if l.horizontalAccuracy > minAcc { return }
        guard let p = last else { last = l; return }
        let d = l.distance(from: p), dt = l.timestamp.timeIntervalSince(p.timestamp)
        if dt <= 0 || d / dt > 70 { return }
        liveSpeed = l.speed >= 0 ? l.speed * 3.6 : d / dt * 3.6
        if d < max(4, (l.horizontalAccuracy + p.horizontalAccuracy) / 4) { return }
        liveKm += d / 1000
        last = l
    }
}

/// Called from AppDelegate (see scripts/setup-native.mjs) so the watcher starts when iOS relaunches the app in the
/// background for a location event, when no window scene and no web view exist yet.
@objc(RideBoot)
public class RideBoot: NSObject {
    @objc public static func boot() {
        DispatchQueue.main.async { TripManager.shared.boot() }
    }
}
