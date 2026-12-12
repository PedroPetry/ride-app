import UIKit
import CarPlay
import Capacitor

/// Phone window scene. Needed because the app declares scenes (CarPlay is a scene too).
/// Loads the same Capacitor screen (Main storyboard) and forwards ride:// links to the app.
@objc(RidePhoneSceneDelegate)
class RidePhoneSceneDelegate: UIResponder, UIWindowSceneDelegate {
    var window: UIWindow?

    func scene(_ scene: UIScene, willConnectTo session: UISceneSession, options connectionOptions: UIScene.ConnectionOptions) {
        guard let ws = scene as? UIWindowScene else { return }
        if window == nil {
            let w = UIWindow(windowScene: ws)
            w.rootViewController = UIStoryboard(name: "Main", bundle: nil).instantiateInitialViewController()
            window = w
            w.makeKeyAndVisible()
        }
        if let url = connectionOptions.urlContexts.first?.url {
            DispatchQueue.main.asyncAfter(deadline: .now() + 1.2) { _ = ApplicationDelegateProxy.shared.application(UIApplication.shared, open: url, options: [:]) }
        }
    }

    func scene(_ scene: UIScene, openURLContexts URLContexts: Set<UIOpenURLContext>) {
        guard let url = URLContexts.first?.url else { return }
        _ = ApplicationDelegateProxy.shared.application(UIApplication.shared, open: url, options: [:])
    }

    func scene(_ scene: UIScene, continue userActivity: NSUserActivity) {
        _ = ApplicationDelegateProxy.shared.application(UIApplication.shared, continue: userActivity, restorationHandler: { _ in })
    }
}

/// CarPlay: Ride on the car's screen (requires Apple's "CarPlay driving task" entitlement).
@objc(RideCarPlaySceneDelegate)
class RideCarPlaySceneDelegate: UIResponder, CPTemplateApplicationSceneDelegate {
    private var ic: CPInterfaceController?
    private weak var scene: CPTemplateApplicationScene?
    private var template: CPInformationTemplate?
    private var timer: Timer?
    private var lastRefresh = Date.distantPast
    private let store = RideStore.shared
    private let trips = TripManager.shared

    func templateApplicationScene(_ templateApplicationScene: CPTemplateApplicationScene, didConnect interfaceController: CPInterfaceController) {
        ic = interfaceController
        scene = templateApplicationScene
        trips.boot()
        trips.checkRoute(fromEvent: true) // CarPlay just connected: the car audio route may already be active
        let t = CPInformationTemplate(title: title(), layout: .leading, items: items(), actions: actions())
        template = t
        interfaceController.setRootTemplate(t, animated: false, completion: nil)
        NotificationCenter.default.addObserver(self, selector: #selector(changed), name: RideStore.changed, object: nil)
        timer = Timer.scheduledTimer(withTimeInterval: 5, repeats: true) { [weak self] _ in self?.refresh() }
    }

    func templateApplicationScene(_ templateApplicationScene: CPTemplateApplicationScene, didDisconnectInterfaceController interfaceController: CPInterfaceController) {
        NotificationCenter.default.removeObserver(self)
        timer?.invalidate(); timer = nil
        ic = nil; template = nil
    }

    @objc private func changed() { if Date().timeIntervalSince(lastRefresh) > 2 { refresh() } }

    private func refresh() {
        guard let t = template else { return }
        lastRefresh = Date()
        t.title = title()
        t.items = items()
        t.actions = actions()
    }

    private var vehicle: [String: Any]? {
        if let tr = store.visibleTrip { return store.vehicle(tr["vehicleId"] as? String) ?? store.activeVehicle }
        return store.activeVehicle
    }
    private func title() -> String { (vehicle?["name"] as? String) ?? (store.car["vehicle"] as? String) ?? "Ride" }
    private func km(_ v: Double) -> String { String(format: "%.1f km", v).replacingOccurrences(of: ".", with: ",") }

    private func items() -> [CPInformationItem] {
        let car = store.car
        var out: [CPInformationItem] = []
        if vehicle == nil { return [CPInformationItem(title: "Abra o Ride no iPhone", detail: "Cadastre seu carro para ver as informações aqui.")] }
        if store.visibleTrip != nil {
            let appOpen = ["tracking", "paused"].contains(car["tripState"] as? String ?? "")
            let dist = appOpen ? (car["distance"] as? String ?? km(trips.liveKm)) : km(trips.liveKm)
            let speed = appOpen ? (car["speed"] as? Double ?? 0) : trips.liveSpeed
            var detail = "\(dist) · \(Int(speed.rounded())) km/h"
            if trips.stopAt > 0 {
                let s = max(0, Int(trips.stopAt / 1000 - Date().timeIntervalSince1970))
                detail += String(format: " · encerra em %d:%02d", s / 60, s % 60)
            }
            out.append(CPInformationItem(title: "Viagem", detail: detail))
            if let d = car["destination"] as? String, !d.isEmpty { out.append(CPInformationItem(title: "Destino", detail: d)) }
        } else {
            out.append(CPInformationItem(title: "Viagem", detail: "Nenhuma viagem agora"))
        }
        out.append(CPInformationItem(title: "Odômetro", detail: car["odometer"] as? String ?? km((vehicle?["odometer"] as? Double) ?? 0)))
        if let m = car["monthSpent"] as? String { out.append(CPInformationItem(title: "Gasto em \(car["monthLabel"] as? String ?? "este mês")", detail: m)) }
        if let r = car["reminder"] as? String { out.append(CPInformationItem(title: "Manutenção", detail: r)) }
        return out
    }

    private func actions() -> [CPTextButton] {
        var out: [CPTextButton] = []
        if store.visibleTrip != nil {
            if trips.stopAt > 0 {
                out.append(CPTextButton(title: "Continuar viagem", textStyle: .confirm) { [weak self] _ in self?.trips.cancelStop(byUser: true); self?.refresh() })
            } else {
                out.append(CPTextButton(title: "Encerrar viagem", textStyle: .confirm) { [weak self] _ in self?.trips.stop(); self?.refresh() })
            }
            if let d = store.car["destination"] as? String, !d.isEmpty {
                out.append(CPTextButton(title: "Abrir Google Maps", textStyle: .normal) { [weak self] _ in self?.openMaps(d) })
            }
        } else if let v = vehicle {
            out.append(CPTextButton(title: "Iniciar viagem", textStyle: .confirm) { [weak self] _ in
                _ = self?.trips.startNew(vehicle: v, trigger: "car", device: nil); self?.refresh()
            })
        }
        return out
    }

    private func openMaps(_ dest: String) {
        let car = store.car
        var q = dest
        if let lat = car["destLat"] as? Double, let lng = car["destLng"] as? Double, lat != 0 || lng != 0 { q = "\(lat),\(lng)" }
        let safe = CharacterSet.alphanumerics.union(CharacterSet(charactersIn: "-._~"))
        let enc = q.addingPercentEncoding(withAllowedCharacters: safe) ?? ""
        if let url = URL(string: "https://www.google.com/maps/dir/?api=1&destination=\(enc)&travelmode=driving&dir_action=navigate") { scene?.open(url, options: nil, completionHandler: nil) }
    }
}
