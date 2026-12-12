import Foundation
import CoreLocation
import CoreMotion
import UserNotifications

/// Automatic trips on iPhone: Ride notices movement even when the person forgot to start the trip (motorbike without
/// Bluetooth, a car whose radio is not registered) and asks whether it was their vehicle before anything reaches the odometer.
///
/// How it works on iOS:
///  1. "Significant location change" (needs location "Sempre") wakes Ride after roughly 500 m of movement, even with the app closed.
///  2. Motion & Fitness (CMMotionActivityManager) is asked, looking back a few minutes, whether the phone is in a vehicle
///     (and since when). Without that permission automatic detection does nothing.
///  3. TripManager starts a "probe": GPS recording that only counts as a trip when the speed stays at or above the limit
///     (default 30 km/h) for the chosen time (default 15 s). Bikes and walking never reach it.
///  4. Question 1 (silent banner), question 2 after 5 minutes stopped (if nobody answered). Buttons: one per vehicle and "Não fui eu".
///  5. Unanswered trips wait in the app as "viagem pendente" for the chosen number of days.
/// What iOS does not allow: the stretch driven before the wake-up is only approximated (straight line from the last known
/// position), and nothing runs if the person force-quits Ride from the app switcher.
final class AutoTrips: NSObject {
    static let shared = AutoTrips()
    static let probeMax: TimeInterval = 240      // a probe that proves nothing is dropped after 4 minutes
    static let idleMax: TimeInterval = 300       // an automatic trip ends after 5 minutes without moving
    static let moveKmh: Double = 8               // from this speed the vehicle counts as moving for the "stopped" timer
    static let minKm: Double = 0.3               // an unanswered automatic trip shorter than this is thrown away

    private let store = RideStore.shared
    private let motion = CMMotionActivityManager()
    private var trips: TripManager { TripManager.shared }

    // MARK: permissions
    /// Asks for "Movimento e Fitness" (the system prompt appears the first time a query is made).
    func requestMotion() {
        guard CMMotionActivityManager.isActivityAvailable() else { return }
        motion.queryActivityStarting(from: Date().addingTimeInterval(-60), to: Date(), to: .main) { _, _ in }
    }
    func requestNotifications() {
        UNUserNotificationCenter.current().requestAuthorization(options: [.alert, .sound]) { _, _ in }
    }
    var motionAllowed: Bool {
        guard CMMotionActivityManager.isActivityAvailable() else { return false }
        let s = CMMotionActivityManager.authorizationStatus()
        return s == .authorized || s == .notDetermined
    }

    /// Is the phone in a vehicle right now? Looks back 10 minutes; answers with the moment the movement began (or nil).
    func inVehicle(_ done: @escaping (Date?) -> Void) {
        guard motionAllowed else { done(nil); return }
        let now = Date()
        motion.queryActivityStarting(from: now.addingTimeInterval(-600), to: now, to: .main) { acts, _ in
            guard let acts = acts, let lastAct = acts.last, lastAct.automotive, lastAct.confidence != .low else { done(nil); return }
            // walk back over the vehicle segments to find when this drive started (a pause of more than 2 minutes ends it)
            var start = lastAct.startDate
            var i = acts.count - 2
            while i >= 0 {
                let a = acts[i], len = acts[i + 1].startDate.timeIntervalSince(a.startDate)
                if a.automotive && a.confidence != .low { start = a.startDate }
                else if len > 120 { break }
                i -= 1
            }
            done(start)
        }
    }

    // MARK: clues about whose vehicle it is
    /// A vehicle whose registered radio is connected right now (without "start by Bluetooth" on): a good guess, still asked.
    func radioVehicle() -> [String: Any]? {
        for d in store.connected {
            if let v = store.matchVehicle(id: d["id"] as? String, name: d["name"] as? String) { return v }
        }
        return nil
    }
    /// "unknown-radio": the phone is linked to a car-type audio output that is nobody's registered radio. Possibly a ride with someone else.
    func hint() -> String {
        for d in store.connected where (d["isCar"] as? Bool) == true {
            if store.matchVehicle(id: d["id"] as? String, name: d["name"] as? String) == nil { return "unknown-radio" }
        }
        return ""
    }

    // MARK: answers
    /// The person answered ("yes, this vehicle" / "no") on a notification or inside the app. fromWeb: the app already applied it.
    func answer(tripId: String, answer: String, fromWeb: Bool) {
        let no = answer == "no"
        let veh = no ? nil : store.vehicle(answer)
        if !no && veh == nil { cancel(tripId); return }
        let live = (store.activeTrip?["tripId"] as? String) == tripId
        if live {
            if no { trips.discardActive() }
            else if var t = store.activeTrip, let v = veh {
                t["vehicleId"] = v["id"] ?? ""; t["vehicleName"] = v["name"] ?? "Ride"; t["confirmed"] = true
                store.activeTrip = t
            }
        } else if no {
            store.clearPending([tripId])
        } else if let v = veh {
            store.confirmPending(tripId, vehicleId: v["id"] as? String ?? "", vehicleName: v["name"] as? String ?? "Ride")
        }
        cancel(tripId)
        if !fromWeb && !(live && no) { // a trip thrown away while the app follows it is reported by tripDiscarded
            store.putAnswer(tripId, answer)
            trips.emit?("autoAnswer", ["tripId": tripId, "answer": answer])
        }
    }

    /// A button of a notification was pressed (with Ride open or closed).
    func handle(_ response: UNNotificationResponse) {
        let info = response.notification.request.content.userInfo
        guard (info["ride"] as? String) == "auto", let tripId = info["tripId"] as? String else { return }
        let a = response.actionIdentifier
        if a == "no" { answer(tripId: tripId, answer: "no", fromWeb: false) }
        else if a.hasPrefix("v:") { answer(tripId: tripId, answer: String(a.dropFirst(2)), fromWeb: false) }
        // a plain tap just opens Ride, where the question is waiting
    }

    // MARK: notifications
    private func firstVehicleId(_ trip: [String: Any]) -> String {
        if let id = trip["vehicleId"] as? String, !id.isEmpty, store.vehicle(id) != nil { return id }
        if let id = store.profiles["activeVehicleId"] as? String, store.vehicle(id) != nil { return id }
        return (store.vehicles.first?["id"] as? String) ?? ""
    }

    /// One category per "first vehicle": buttons "Sim, <vehicle>" (up to three) and "Não fui eu". Registered again whenever the vehicles change.
    func registerCategories() {
        let vs = store.vehicles
        let center = UNUserNotificationCenter.current()
        center.getNotificationCategories { existing in
            var cats = existing.filter { !$0.identifier.hasPrefix("ride.auto.") }
            for first in vs {
                let fid = first["id"] as? String ?? ""
                let ordered = [first] + vs.filter { ($0["id"] as? String) != fid }
                var actions: [UNNotificationAction] = ordered.prefix(3).map { v in
                    UNNotificationAction(identifier: "v:" + (v["id"] as? String ?? ""), title: "Sim, " + (v["name"] as? String ?? "este"), options: [])
                }
                actions.append(UNNotificationAction(identifier: "no", title: "Não fui eu", options: [.destructive]))
                cats.append(UNNotificationCategory(identifier: "ride.auto." + fid, actions: actions, intentIdentifiers: [], options: []))
            }
            center.setNotificationCategories(Set(cats))
        }
    }

    private func hintText(_ trip: [String: Any]) -> String {
        (trip["hint"] as? String) == "unknown-radio" ? " Seu iPhone está ligado a um rádio Bluetooth que não é de nenhum dos seus veículos: pode ser carona." : ""
    }

    private func post(id: String, title: String, body: String, trip: [String: Any], sound: Bool, withButtons: Bool) {
        let c = UNMutableNotificationContent()
        c.title = title; c.body = body
        if sound { c.sound = .default }                      // question 1 stays silent: it must not distract anyone who is riding
        if withButtons { c.categoryIdentifier = "ride.auto." + firstVehicleId(trip) }
        c.userInfo = ["ride": "auto", "tripId": trip["tripId"] as? String ?? ""]
        UNUserNotificationCenter.current().add(UNNotificationRequest(identifier: id, content: c, trigger: nil)) { _ in }
    }

    /// Question 1: the movement was confirmed. Silent banner with the answer buttons.
    func notifyStart(_ trip: [String: Any], kmh: Double) {
        let id = trip["tripId"] as? String ?? ""
        post(id: "ride.auto.s." + id, title: "Movimento detectado · \(Int(kmh.rounded())) km/h",
             body: "Era o seu veículo? A viagem já está sendo gravada." + hintText(trip), trip: trip, sound: false, withButtons: true)
    }

    /// Question 2 (or a summary when it was already answered): the trip ended after 5 minutes stopped.
    func notifyEnd(_ trip: [String: Any], km: Double) {
        let id = trip["tripId"] as? String ?? ""
        UNUserNotificationCenter.current().removeDeliveredNotifications(withIdentifiers: ["ride.auto.s." + id])
        let dist = String(format: "%.1f km", km).replacingOccurrences(of: ".", with: ",")
        var when = ""
        if let s = RideStore.parseIso(trip["start"] as? String), let e = RideStore.parseIso(trip["end"] as? String) {
            let f = DateFormatter(); f.dateFormat = "HH:mm"
            when = " · \(f.string(from: s)) às \(f.string(from: e)) · \(max(1, Int((e.timeIntervalSince(s) / 60).rounded()))) min"
        }
        if (trip["confirmed"] as? Bool) == true, !((trip["vehicleId"] as? String) ?? "").isEmpty {
            post(id: "ride.auto.q." + id, title: "Viagem gravada · " + (trip["vehicleName"] as? String ?? "Ride"), body: "\(dist)\(when). Somada ao odômetro.", trip: trip, sound: false, withButtons: false)
            return
        }
        let days = Int(store.autoPendingDays.rounded())
        post(id: "ride.auto.q." + id, title: "Você fez uma viagem de \(dist)?",
             body: "Só soma ao odômetro se você confirmar.\(hintText(trip)) Fica pendente no Ride por \(days) \(days == 1 ? "dia" : "dias").", trip: trip, sound: true, withButtons: true)
    }

    func cancel(_ tripId: String) {
        let c = UNUserNotificationCenter.current()
        let ids = ["ride.auto.s." + tripId, "ride.auto.q." + tripId]
        c.removeDeliveredNotifications(withIdentifiers: ids)
        c.removePendingNotificationRequests(withIdentifiers: ids)
    }

    /// Called when the settings change and at launch.
    func refresh() {
        registerCategories()
        if store.autoOn { store.purgeStaleAuto(maxAge: store.autoPendingDays * 86400) }
    }
}

/// Receives the notification buttons when the Capacitor web view is not (yet) there, for example when iOS starts Ride in the
/// background just to deliver a button press. Capacitor takes the delegate over when its bridge starts and forwards to the plugin.
final class RideNotificationDelegate: NSObject, UNUserNotificationCenterDelegate {
    static let shared = RideNotificationDelegate()
    func userNotificationCenter(_ center: UNUserNotificationCenter, didReceive response: UNNotificationResponse, withCompletionHandler completionHandler: @escaping () -> Void) {
        DispatchQueue.main.async { AutoTrips.shared.handle(response); completionHandler() }
    }
    func userNotificationCenter(_ center: UNUserNotificationCenter, willPresent notification: UNNotification, withCompletionHandler completionHandler: @escaping (UNNotificationPresentationOptions) -> Void) {
        completionHandler([])
    }
}
