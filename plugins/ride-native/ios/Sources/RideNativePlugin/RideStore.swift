import Foundation

/// Persistent store shared by the plugin, the trip manager and the CarPlay screen.
/// Car profiles come from the web app (setProfiles). Fixes are appended to one file per trip (JSON lines).
final class RideStore {
    static let shared = RideStore()
    static let changed = Notification.Name("RideStoreChanged")
    private let d = UserDefaults.standard
    private let q = DispatchQueue(label: "app.ride.store")

    private func dict(_ k: String) -> [String: Any]? {
        guard let data = d.data(forKey: "ride." + k) else { return nil }
        return (try? JSONSerialization.jsonObject(with: data)) as? [String: Any]
    }
    private func arr(_ k: String) -> [[String: Any]] {
        guard let data = d.data(forKey: "ride." + k) else { return [] }
        return ((try? JSONSerialization.jsonObject(with: data)) as? [[String: Any]]) ?? []
    }
    private func put(_ k: String, _ v: Any?) {
        // isValidJSONObject first: data(withJSONObject:) raises an Objective-C exception (not a Swift error) on invalid input
        if let v = v, JSONSerialization.isValidJSONObject(v), let data = try? JSONSerialization.data(withJSONObject: v) { d.set(data, forKey: "ride." + k) } else { d.removeObject(forKey: "ride." + k) }
    }
    func notify() { DispatchQueue.main.async { NotificationCenter.default.post(name: RideStore.changed, object: nil) } }

    // profiles
    var profiles: [String: Any] {
        get { dict("profiles") ?? [:] }
        set { put("profiles", newValue); notify() }
    }
    var vehicles: [[String: Any]] { profiles["vehicles"] as? [[String: Any]] ?? [] }
    func vehicle(_ id: String?) -> [String: Any]? { vehicles.first { ($0["id"] as? String) == id } }
    var activeVehicle: [String: Any]? { vehicle(profiles["activeVehicleId"] as? String) ?? vehicles.first }

    static func norm(_ s: String?) -> String {
        guard let s = s else { return "" }
        return s.folding(options: [.diacriticInsensitive, .caseInsensitive], locale: .current).lowercased().filter { $0.isLetter || $0.isNumber }
    }
    /// The car whose registered radio matches this audio output (by id, then by name).
    func matchVehicle(id: String?, name: String?) -> [String: Any]? {
        if let id = id, !id.isEmpty, let v = vehicles.first(where: { ($0["btId"] as? String) == id }) { return v }
        let n = RideStore.norm(name)
        if n.isEmpty { return nil }
        return vehicles.first { let b = RideStore.norm($0["btName"] as? String); return !b.isEmpty && b == n }
    }

    // connected right now
    var connected: [[String: Any]] {
        get { arr("connected") }
        set { put("connected", newValue); notify() }
    }

    // active trip
    var activeTrip: [String: Any]? {
        get { dict("activeTrip") }
        set { put("activeTrip", newValue); notify() }
    }

    /// When the trip will be closed after the radio went away (epoch ms, 0 = none). Persisted: survives the app being killed.
    var stopAt: Double {
        get { d.double(forKey: "ride.stopAt") }
        set { d.set(newValue, forKey: "ride.stopAt"); notify() }
    }

    private func tripURL(_ id: String) -> URL {
        let dir = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0].appendingPathComponent("ride_trips", isDirectory: true)
        try? FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)
        return dir.appendingPathComponent(id.replacingOccurrences(of: "/", with: "_") + ".jsonl")
    }
    func appendFix(_ tripId: String, _ fix: [String: Any]) {
        q.sync {
            guard JSONSerialization.isValidJSONObject(fix), var data = try? JSONSerialization.data(withJSONObject: fix) else { return }
            data.append(0x0A)
            let url = tripURL(tripId)
            if let h = try? FileHandle(forWritingTo: url) { h.seekToEndOfFile(); h.write(data); try? h.close() } else { try? data.write(to: url) }
        }
    }
    func fixes(_ tripId: String, after: Int = 0) -> [[String: Any]] {
        q.sync {
            guard let text = try? String(contentsOf: tripURL(tripId), encoding: .utf8) else { return [] }
            return text.split(separator: "\n").compactMap { line in
                guard let o = (try? JSONSerialization.jsonObject(with: Data(line.utf8))) as? [String: Any] else { return nil }
                return ((o["seq"] as? Int) ?? 0) > after ? o : nil
            }
        }
    }
    func lastSeq(_ tripId: String) -> Int { (fixes(tripId).last?["seq"] as? Int) ?? 0 }

    // finished trips waiting for the web app
    var pending: [[String: Any]] { arr("pending") }
    func finishTrip(_ meta: [String: Any]) {
        var p = pending; p.append(meta)
        put("pending", p); put("activeTrip", nil); d.set(0.0, forKey: "ride.stopAt"); notify()
    }
    func clearPending(_ ids: [String]) {
        let keep = pending.filter { !ids.contains(($0["tripId"] as? String) ?? "") }
        for id in ids { try? FileManager.default.removeItem(at: tripURL(id)) }
        put("pending", keep)
    }

    // MARK: automatic trips
    /// The trip shown on the CarPlay screen: a probe (automatic detection still checking the speed) is not a trip yet.
    var visibleTrip: [String: Any]? { let t = activeTrip; return (t?["probing"] as? Bool) == true ? nil : t }

    /// "Detectar viagem em movimento" settings, sent by the web app inside the profiles.
    var autoCfg: [String: Any] { profiles["autoDetect"] as? [String: Any] ?? [:] }
    var autoOn: Bool { (autoCfg["on"] as? Bool) == true }
    var autoThrKmh: Double { max(10, (autoCfg["thrKmh"] as? Double) ?? 30) }
    var autoDurSec: Double { max(5, (autoCfg["durSec"] as? Double) ?? 15) }
    var autoPendingDays: Double { max(1, (autoCfg["pendingDays"] as? Double) ?? 7) }

    static func parseIso(_ s: String?) -> Date? {
        guard let s = s, !s.isEmpty else { return nil }
        let f = ISO8601DateFormatter(); f.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
        return f.date(from: s)
    }

    /// Last position seen while no trip was open: the place the person probably started from.
    var lastKnown: [String: Any]? {
        get { dict("lastKnown") }
        set { put("lastKnown", newValue) }
    }

    func deleteTrip(_ id: String) { try? FileManager.default.removeItem(at: tripURL(id)) }

    /// "Yes, it was this vehicle" for a trip that is closed but not yet imported by the web app.
    @discardableResult
    func confirmPending(_ id: String, vehicleId: String, vehicleName: String) -> Bool {
        var hit = false
        let p: [[String: Any]] = pending.map { m in
            guard (m["tripId"] as? String) == id else { return m }
            var n = m; n["vehicleId"] = vehicleId; n["vehicleName"] = vehicleName; n["confirmed"] = true; hit = true; return n
        }
        if hit { put("pending", p) }
        return hit
    }

    /// Trips nobody answered within the chosen number of days are forgotten here too (the web app does the same with its list).
    func purgeStaleAuto(maxAge: TimeInterval) {
        let now = Date()
        var drop: [String] = []
        for m in pending where (m["trigger"] as? String) == "auto" && (m["confirmed"] as? Bool) != true {
            if let at = RideStore.parseIso((m["end"] as? String) ?? (m["start"] as? String)), now.timeIntervalSince(at) > maxAge, let id = m["tripId"] as? String { drop.append(id) }
        }
        if !drop.isEmpty { clearPending(drop) }
    }

    /// What the person answered on the notifications: tripId -> vehicleId or "no". The web app picks these up and clears them.
    func putAnswer(_ id: String, _ answer: String) {
        var all = dict("answers") ?? [:]
        all[id] = ["a": answer, "t": Date().timeIntervalSince1970 * 1000]
        put("answers", all)
    }
    func answers() -> [String: String] {
        let all = dict("answers") ?? [:]
        var out: [String: String] = [:], keep: [String: Any] = [:]
        let now = Date().timeIntervalSince1970 * 1000
        for (id, v) in all {
            guard let e = v as? [String: Any], let a = e["a"] as? String, let t = e["t"] as? Double, now - t <= 30 * 86400000 else { continue } // answers nobody collected for a month are dropped
            out[id] = a; keep[id] = e
        }
        if keep.count != all.count { put("answers", keep) }
        return out
    }
    func clearAnswers(_ ids: [String]) {
        var all = dict("answers") ?? [:]
        for id in ids { all.removeValue(forKey: id) }
        put("answers", all)
    }

    // car screen payload
    var car: [String: Any] {
        get { dict("car") ?? [:] }
        set { put("car", newValue); notify() }
    }
}
