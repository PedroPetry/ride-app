import Foundation
import Capacitor
import CoreLocation
import UIKit
import Vision
import UserNotifications

/// Bridge between the Ride web app and iOS: car radio (audio route), background trips, CarPlay screen, Google Maps.
@objc(RideNativePlugin)
public class RideNativePlugin: CAPPlugin, CAPBridgedPlugin, NotificationHandlerProtocol {
    public let identifier = "RideNativePlugin"
    public let jsName = "RideNative"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "setProfiles", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "getState", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "listCarDevices", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "scanText", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "requestSetup", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "getSetup", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "startTrip", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "stopTrip", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "getTripFixes", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "getPendingTrips", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "clearPendingTrips", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "cancelAutoStop", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "answerAutoTrip", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "getAutoAnswers", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "clearAutoAnswers", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "updateCarScreen", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "openUrl", returnType: CAPPluginReturnPromise)
    ]
    private let store = RideStore.shared
    private let trips = TripManager.shared

    override public func load() {
        // keep the scene classes linked (Info.plist refers to them by name)
        _ = RidePhoneSceneDelegate.self; _ = RideCarPlaySceneDelegate.self; _ = RideBoot.self
        trips.emit = { [weak self] event, data in
            DispatchQueue.main.async { self?.notifyListeners(event, data: data, retainUntilConsumed: event != "fix") }
        }
        // buttons of the "was it your vehicle?" notifications come through Capacitor's notification router
        bridge?.notificationRouter.localNotificationHandler = self
        DispatchQueue.main.async { self.trips.boot() }
    }

    // MARK: notifications (NotificationHandlerProtocol)
    /// With Ride open the question is on screen already: no banner on top of it.
    public func willPresent(notification: UNNotification) -> UNNotificationPresentationOptions { [] }
    public func didReceive(response: UNNotificationResponse) {
        DispatchQueue.main.async { AutoTrips.shared.handle(response) }
    }

    @objc func setProfiles(_ call: CAPPluginCall) {
        store.profiles = call.options as? [String: Any] ?? [:]
        DispatchQueue.main.async { AutoTrips.shared.refresh() } // categories (one button per vehicle) and old pending trips
        call.resolve()
    }

    @objc func getState(_ call: CAPPluginCall) {
        var r: [String: Any] = ["connected": store.connected, "platform": "ios"]
        if let t = store.visibleTrip { r["activeTrip"] = t } // a probe is not a trip until the speed proves it
        call.resolve(r)
    }

    /// Reads the text of a photo (service order) on the device with Apple's Vision framework. No network.
    @objc func scanText(_ call: CAPPluginCall) {
        guard let b64 = call.getString("image"), let data = Data(base64Encoded: b64),
              let cg = UIImage(data: data)?.cgImage else { call.reject("Imagem inválida"); return }
        let request = VNRecognizeTextRequest { req, err in
            if let err = err { call.reject("Falha ao ler a imagem: \(err.localizedDescription)"); return }
            let lines = (req.results as? [VNRecognizedTextObservation] ?? []).compactMap { $0.topCandidates(1).first?.string }
            call.resolve(["text": lines.joined(separator: "\n")])
        }
        request.recognitionLevel = .accurate
        request.recognitionLanguages = ["pt-BR"]
        request.usesLanguageCorrection = true
        DispatchQueue.global(qos: .userInitiated).async {
            do { try VNImageRequestHandler(cgImage: cg, options: [:]).perform([request]) }
            catch { call.reject("Falha ao ler a imagem: \(error.localizedDescription)") }
        }
    }

    @objc func listCarDevices(_ call: CAPPluginCall) {
        DispatchQueue.main.async { call.resolve(["devices": self.trips.listCarDevices(), "platform": "ios"]) }
    }

    @objc func requestSetup(_ call: CAPPluginCall) {
        let auto = call.getBool("auto") ?? false
        DispatchQueue.main.async {
            self.trips.requestAlways()
            if auto { AutoTrips.shared.requestNotifications(); AutoTrips.shared.requestMotion() } // automatic trips: notifications and "Movimento e Fitness"
            call.resolve(self.setupStatus())
        }
    }
    @objc func getSetup(_ call: CAPPluginCall) { call.resolve(setupStatus()) }
    private func setupStatus() -> [String: Any] {
        let a = trips.authorization
        return ["location": a == .authorizedAlways || a == .authorizedWhenInUse, "background": a == .authorizedAlways, "bluetooth": true, "battery": true, "activity": AutoTrips.shared.motionAllowed]
    }

    @objc func startTrip(_ call: CAPPluginCall) {
        guard let id = call.getString("tripId") else { call.reject("tripId"); return }
        DispatchQueue.main.async {
            if let cur = self.store.activeTrip, (cur["tripId"] as? String) != id { self.trips.stop() }
            self.trips.start(tripId: id, vehicleId: call.getString("vehicleId") ?? "", vehicleName: call.getString("vehicleName") ?? "Ride",
                             trigger: call.getString("trigger") ?? "manual", device: nil, startISO: call.getString("start") ?? TripManager.iso(),
                             accountId: call.getString("accountId"), fresh: false)
            call.resolve(["tripId": id, "fixes": self.store.fixes(id, after: call.getInt("afterSeq") ?? 0)])
        }
    }

    @objc func stopTrip(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            let id = call.getString("tripId")
            if let cur = self.store.activeTrip, id == nil || (cur["tripId"] as? String) == id { self.trips.stop() }
            call.resolve()
        }
    }

    @objc func getTripFixes(_ call: CAPPluginCall) {
        call.resolve(["fixes": store.fixes(call.getString("tripId") ?? "", after: call.getInt("afterSeq") ?? 0)])
    }

    @objc func getPendingTrips(_ call: CAPPluginCall) {
        let acc = call.getString("accountId") ?? ""
        // trips of another account stay here until that account logs in (JS clears whatever it receives)
        let mine = store.pending.filter { m in
            let owner = (m["accountId"] as? String) ?? ""
            return acc.isEmpty || owner.isEmpty || owner == acc
        }
        let list: [[String: Any]] = mine.map { m in var t = m; t["fixes"] = store.fixes(m["tripId"] as? String ?? ""); return t }
        call.resolve(["trips": list])
    }

    @objc func clearPendingTrips(_ call: CAPPluginCall) {
        store.clearPending((call.getArray("tripIds") as? [String]) ?? [])
        call.resolve()
    }

    // MARK: automatic trips
    /// The person answered inside the app ("yes, this vehicle" / "no"): update the trip and remove the notifications.
    @objc func answerAutoTrip(_ call: CAPPluginCall) {
        guard let id = call.getString("tripId"), let a = call.getString("answer") else { call.reject("tripId e answer são obrigatórios"); return }
        DispatchQueue.main.async { AutoTrips.shared.answer(tripId: id, answer: a, fromWeb: true); call.resolve() }
    }
    /// Answers given on notifications while Ride was closed: { answers: { tripId: vehicleId | "no" } }.
    @objc func getAutoAnswers(_ call: CAPPluginCall) {
        call.resolve(["answers": store.answers()])
    }
    @objc func clearAutoAnswers(_ call: CAPPluginCall) {
        store.clearAnswers((call.getArray("tripIds") as? [String]) ?? [])
        call.resolve()
    }

    @objc func cancelAutoStop(_ call: CAPPluginCall) {
        DispatchQueue.main.async { self.trips.cancelStop(); call.resolve() }
    }

    @objc func updateCarScreen(_ call: CAPPluginCall) {
        store.car = call.options as? [String: Any] ?? [:]
        call.resolve()
    }

    @objc func openUrl(_ call: CAPPluginCall) {
        guard let raw = call.getString("url") else { call.reject("url"); return }
        DispatchQueue.main.async {
            // https links to Google Maps open in the Google Maps app when it is installed (universal link), in Safari otherwise
            guard let url = URL(string: raw) else { call.reject("url"); return }
            UIApplication.shared.open(url) { ok in if ok { call.resolve() } else { call.reject("Não foi possível abrir o link") } }
        }
    }
}
