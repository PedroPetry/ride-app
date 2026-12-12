import Foundation
import CoreLocation
import AVFoundation
import UserNotifications

/// Records trips with the GPS in background and watches the audio route to recognise the car radio.
/// iOS does not wake apps on Bluetooth connections. Ride keeps "significant location change" monitoring on:
/// when you start driving, iOS wakes Ride, which checks whether the phone is connected to a registered radio.
/// An iPhone Shortcuts automation (ride://bt?state=on&dev=...) is the instant alternative.
///
/// Automatic trips (trigger "auto", see AutoTrips): the same wake-up also asks Motion & Fitness whether the phone is in a
/// vehicle. If so the trip starts as a "probe" (meta.probing = true): recorded from the first second, but nobody is told
/// until the speed stays at or above the limit for the chosen time. A probe that never gets there is deleted after
/// 4 minutes. A confirmed automatic trip ends by itself after 5 minutes without moving.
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

    // automatic trips
    private var isAuto = false
    private var probing = false
    private var aboveSince: Date?
    private var lastMoveAt = Date()
    private var prevLoc: CLLocation?
    private var autoTimer: Timer?
    private var probeQueryBusy = false
    private var thrKmh: Double = 30
    private var durSec: Double = 15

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
        AutoTrips.shared.refresh()
        if let t = store.activeTrip, let id = t["tripId"] as? String {
            seq = store.lastSeq(id); beginUpdates()
            if (t["trigger"] as? String) == "auto" { isAuto = true; probing = (t["probing"] as? Bool) == true; lastMoveAt = Date(); readAutoConfig(); startAutoTimer() }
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
        // the list is updated first: connected() / disconnected() may start a trip that looks at it (hint, vehicle guess)
        store.connected = now
        // disconnects first: when the route moves from A2DP to hands-free (other port id, same radio) the "connected" that follows must cancel the stop
        for d in before where !nowIds.contains(d["id"] as? String ?? "") { disconnected(d) }
        for d in now where !beforeIds.contains(d["id"] as? String ?? "") { connected(d) }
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
            if (cur["trigger"] as? String) == "auto" {
                if (cur["probing"] as? Bool) == true { discardActive() } // not proven yet: the radio is better evidence, start over as a normal trip
                else { // the radio of a registered vehicle showed up in the middle of an automatic trip: that answers the question
                    let id = cur["tripId"] as? String ?? ""
                    AutoTrips.shared.answer(tripId: id, answer: vehicle["id"] as? String ?? "", fromWeb: false)
                    return id
                }
            } else {
                if (cur["vehicleId"] as? String) == (vehicle["id"] as? String) { return cur["tripId"] as? String ?? "" }
                stop()
            }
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
            resetAuto()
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

    /// Ends the trip. `end`: when it really ended (an automatic trip ends when the vehicle last moved, not 5 minutes later).
    /// `ask`: an automatic trip nobody answered asks "was it you?" on a notification (the web app asks by itself when it is open and ended the trip).
    func stop(at end: Date = Date(), ask: Bool = false) {
        stopTimer?.invalidate(); stopTimer = nil
        if tracking { lm.stopUpdatingLocation(); tracking = false }
        last = nil
        let km = liveKm
        guard var t = store.activeTrip else { store.stopAt = 0; resetAuto(); return }
        let auto = (t["trigger"] as? String) == "auto"
        let confirmed = (t["confirmed"] as? Bool) == true
        if auto && ((t["probing"] as? Bool) == true || (ask && !confirmed && km < AutoTrips.minKm)) { discardActive(); return } // never proved to be a trip, or a few metres only
        if let loc = lm.location { store.lastKnown = ["lat": loc.coordinate.latitude, "lng": loc.coordinate.longitude, "t": Int(loc.timestamp.timeIntervalSince1970 * 1000), "acc": loc.horizontalAccuracy] }
        t.removeValue(forKey: "probing"); t.removeValue(forKey: "probeAt")
        let startDate = RideStore.parseIso(t["start"] as? String) ?? end
        t["end"] = TripManager.iso(max(end, startDate))
        store.finishTrip(t)
        liveKm = 0; liveSpeed = 0
        resetAuto()
        emit?("tripEnded", t)
        if auto {
            let id = t["tripId"] as? String ?? ""
            if ask { AutoTrips.shared.notifyEnd(t, km: km) } else { AutoTrips.shared.cancel(id) }
        }
    }

    /// Throws the trip away: nothing is saved, the fixes are deleted. Used for "Não fui eu", a probe that never proved the
    /// movement and unanswered automatic trips that were too short. The web app is told when it already knew the trip.
    func discardActive() {
        stopTimer?.invalidate(); stopTimer = nil
        if tracking { lm.stopUpdatingLocation(); tracking = false }
        last = nil
        guard let t = store.activeTrip else { store.stopAt = 0; resetAuto(); return }
        let id = t["tripId"] as? String ?? ""
        let announced = (t["probing"] as? Bool) != true
        store.deleteTrip(id)
        store.activeTrip = nil
        store.stopAt = 0
        liveKm = 0; liveSpeed = 0
        resetAuto()
        AutoTrips.shared.cancel(id)
        if announced { emit?("tripDiscarded", ["tripId": id]) }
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

    // MARK: automatic trips
    private func readAutoConfig() { thrKmh = store.autoThrKmh; durSec = store.autoDurSec }

    private func resetAuto() {
        autoTimer?.invalidate(); autoTimer = nil
        isAuto = false; probing = false; aboveSince = nil; prevLoc = nil
    }

    private func startAutoTimer() {
        autoTimer?.invalidate()
        autoTimer = Timer.scheduledTimer(withTimeInterval: 15, repeats: true) { [weak self] _ in self?.autoCheck() }
    }

    /// Every 15 s for automatic trips: drops a probe that proved nothing, ends a trip that stood still for 5 minutes.
    private func autoCheck() {
        guard let t = store.activeTrip, (t["trigger"] as? String) == "auto" else { autoTimer?.invalidate(); autoTimer = nil; return }
        let now = Date()
        if (t["probing"] as? Bool) == true {
            let probeAt = (t["probeAt"] as? Double) ?? now.timeIntervalSince1970 * 1000
            if now.timeIntervalSince1970 * 1000 - probeAt > AutoTrips.probeMax * 1000 { discardActive() }
        } else if now.timeIntervalSince(lastMoveAt) >= AutoTrips.idleMax {
            stop(at: lastMoveAt, ask: true)
        }
    }

    /// iOS woke Ride with no trip open (significant location change). With automatic detection on, ask Motion & Fitness
    /// whether the phone is in a vehicle; if so, start a probe.
    private func autoWake(_ locs: [CLLocation]) {
        guard let wake = locs.last else { return }
        let origin = store.lastKnown   // read before it is replaced by the position of this wake-up
        store.lastKnown = ["lat": wake.coordinate.latitude, "lng": wake.coordinate.longitude, "t": Int(wake.timestamp.timeIntervalSince1970 * 1000), "acc": wake.horizontalAccuracy]
        guard store.autoOn, !store.vehicles.isEmpty, lm.authorizationStatus == .authorizedAlways, !probeQueryBusy else { return }
        probeQueryBusy = true
        AutoTrips.shared.inVehicle { [weak self] startedAt in
            guard let self = self else { return }
            self.probeQueryBusy = false
            guard let startedAt = startedAt, self.store.activeTrip == nil else { return }
            self.startProbe(startedAt: startedAt, origin: origin, wake: locs)
        }
    }

    private func startProbe(startedAt: Date, origin: [String: Any]?, wake: [CLLocation]) {
        guard let first = wake.last else { return }
        readAutoConfig()
        let now = Date(), nowMs = now.timeIntervalSince1970 * 1000
        let id = "ia" + String(Int(nowMs), radix: 36) + String(UUID().uuidString.prefix(4))
        var start = max(startedAt, now.addingTimeInterval(-600))
        seq = 0; last = nil; liveKm = 0; liveSpeed = 0; prevLoc = nil
        // the last known position is where the person probably started from: kept as the first point so the stretch already driven is counted
        if let o = origin, let lat = o["lat"] as? Double, let lng = o["lng"] as? Double, let ot = o["t"] as? Double {
            let dist = CLLocation(latitude: lat, longitude: lng).distance(from: first)
            let age = nowMs - ot
            if dist >= 50 && dist <= 3000 && age >= 0 && age <= 12 * 3600 * 1000 {
                let at = first.timestamp.addingTimeInterval(-max(60, dist / 15)) // implies at most ~54 km/h between the two points
                seq = 1
                store.appendFix(id, ["seq": 1, "lat": lat, "lng": lng, "acc": 30, "speed": NSNull(), "t": Int(at.timeIntervalSince1970 * 1000), "origin": true])
                start = min(start, at)
            }
        }
        let acc = (store.profiles["accountId"] as? String) ?? ""
        let t: [String: Any] = ["tripId": id, "vehicleId": "", "vehicleName": "Movimento detectado", "trigger": "auto", "device": NSNull(), "start": TripManager.iso(start),
                                "accountId": acc, "probing": true, "probeAt": nowMs, "confirmed": false]
        stopTimer?.invalidate(); stopTimer = nil; store.stopAt = 0
        store.activeTrip = t
        isAuto = true; probing = true; aboveSince = nil; lastMoveAt = now
        beginUpdates()
        startAutoTimer()
        ingest(wake, tripId: id)
    }

    /// Speed in km/h: the GPS reading when there is one, otherwise from the distance since the previous fix.
    private func autoTrack(_ l: CLLocation) {
        guard l.horizontalAccuracy >= 0 else { return }
        var v = 0.0
        if l.speed >= 0 { v = l.speed * 3.6 }
        else if let p = prevLoc, l.timestamp > p.timestamp { v = l.distance(from: p) / l.timestamp.timeIntervalSince(p.timestamp) * 3.6 }
        prevLoc = l
        let precise = l.horizontalAccuracy <= 50
        if v >= AutoTrips.moveKmh && precise { lastMoveAt = Date() }
        guard probing, precise else { return } // a bad fix proves nothing
        if v >= thrKmh {
            if aboveSince == nil { aboveSince = Date() }
            if let s = aboveSince, Date().timeIntervalSince(s) >= durSec { confirmProbe(speed: v) }
        } else if v < thrKmh * 0.8 {
            aboveSince = nil // a dip right below the limit (GPS noise) does not restart the count
        }
    }

    /// The speed stayed at or above the limit for long enough: this is a real trip. Tell the web app and ask question 1.
    private func confirmProbe(speed: Double) {
        guard var t = store.activeTrip, (t["probing"] as? Bool) == true else { probing = false; return }
        t.removeValue(forKey: "probing")
        t["detectedAt"] = TripManager.iso()
        if ((t["vehicleId"] as? String) ?? "").isEmpty, let v = AutoTrips.shared.radioVehicle() { t["vehicleId"] = v["id"] ?? ""; t["vehicleName"] = v["name"] ?? "Ride" } // a guess, still asked
        let h = AutoTrips.shared.hint()
        if !h.isEmpty { t["hint"] = h }
        store.activeTrip = t
        probing = false; aboveSince = nil; lastMoveAt = Date()
        var ev = t; ev["fresh"] = true
        emit?("tripStarted", ev)
        if (t["confirmed"] as? Bool) != true { AutoTrips.shared.notifyStart(t, kmh: speed) }
    }

    // MARK: CLLocationManagerDelegate
    func locationManagerDidChangeAuthorization(_ m: CLLocationManager) {
        if m.authorizationStatus == .authorizedAlways && CLLocationManager.significantLocationChangeMonitoringAvailable() { m.startMonitoringSignificantLocationChanges() }
        if m.authorizationStatus == .denied || m.authorizationStatus == .restricted { emit?("fixError", ["code": 1, "message": "Permissão de localização negada"]) }
    }

    func locationManager(_ m: CLLocationManager, didUpdateLocations locs: [CLLocation]) {
        // woken by a significant change with no trip: are we in a registered car? Or, with automatic detection on, in any vehicle?
        if store.activeTrip == nil {
            checkRoute(fromEvent: true)
            if store.activeTrip == nil { autoWake(locs); return }
        }
        guard let t = store.activeTrip, let id = t["tripId"] as? String else { return }
        if store.stopAt > 0 && store.stopAt <= Date().timeIntervalSince1970 * 1000 { stop(); return } // the timer may not fire while the app was suspended
        if probing || isAuto { autoCheck(); if store.activeTrip == nil { return } } // the timer may not fire while the app was suspended
        ingest(locs, tripId: id)
    }

    /// Stores the fixes of the open trip and feeds the automatic detection.
    private func ingest(_ locs: [CLLocation], tripId id: String) {
        for l in locs where l.horizontalAccuracy >= 0 {
            seq += 1
            let fix: [String: Any] = ["seq": seq, "lat": l.coordinate.latitude, "lng": l.coordinate.longitude, "acc": l.horizontalAccuracy,
                                      "speed": l.speed >= 0 ? l.speed : NSNull(), "t": Int(l.timestamp.timeIntervalSince1970 * 1000)]
            store.appendFix(id, fix)
            emit?("fix", fix)
            rough(l)
            if isAuto { autoTrack(l) }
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
        DispatchQueue.main.async {
            // notification buttons pressed while the web view is not there: Capacitor takes the delegate over when its bridge starts
            if UNUserNotificationCenter.current().delegate == nil { UNUserNotificationCenter.current().delegate = RideNotificationDelegate.shared }
            TripManager.shared.boot()
        }
    }
}
