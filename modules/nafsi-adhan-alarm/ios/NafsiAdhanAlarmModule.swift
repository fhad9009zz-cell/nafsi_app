import ExpoModulesCore
import Foundation
import UserNotifications
#if canImport(AlarmKit)
import AlarmKit
import ActivityKit
import SwiftUI
#endif

#if canImport(AlarmKit)
@available(iOS 26.0, *)
struct NafsiAlarmMetadata: AlarmMetadata { init() {} }
#endif

public final class NafsiAdhanAlarmModule: Module {
  private let savedIdsKey = "nafsi.alarmkit.scheduled.ids.v1"

  public func definition() -> ModuleDefinition {
    Name("NafsiAdhanAlarm")
    AsyncFunction("scheduleAlarms") { (itemsJson: String, promise: Promise) in
      Task { promise.resolve(await self.scheduleIosAlarms(itemsJson: itemsJson)) }
    }
    AsyncFunction("cancelAllAlarms") { (promise: Promise) in
      Task { await self.cancelAllIosAlarms(); promise.resolve(nil) }
    }
    AsyncFunction("stopActiveAdhan") { (promise: Promise) in
      Task { await self.cancelAllIosAlarms(); promise.resolve(nil) }
    }
    AsyncFunction("triggerTestAlarm") { (delaySec: Int, title: String, _: String, _: String, iosSound: String?, promise: Promise) in
      let item: [String: Any] = ["triggerAtMs": Date().timeIntervalSince1970 * 1000.0 + Double(max(3, delaySec)) * 1000.0, "title": title, "iosSoundName": iosSound ?? "nafsi_adhan_chime.wav"]
      if let data = try? JSONSerialization.data(withJSONObject: [item]), let str = String(data: data, encoding: .utf8) {
        Task { promise.resolve(await self.scheduleIosAlarms(itemsJson: str) > 0) }
      } else { promise.resolve(false) }
    }
    AsyncFunction("requestNativeAlarmPermissions") { (promise: Promise) in
      Task {
        #if canImport(AlarmKit)
        if #available(iOS 26.0, *) {
          let state = try? await AlarmManager.shared.requestAuthorization()
          promise.resolve(state == .authorized); return
        }
        #endif
        promise.resolve(false)
      }
    }
    AsyncFunction("getDiagnostics") { (promise: Promise) in
      UNUserNotificationCenter.current().getNotificationSettings { settings in
        let notifOk = settings.authorizationStatus == .authorized || settings.authorizationStatus == .provisional
        var akSupported = false; var akAuth = false
        #if canImport(AlarmKit)
        if #available(iOS 26.0, *) { akSupported = true; akAuth = AlarmManager.shared.authorizationState == .authorized }
        #endif
        promise.resolve(["platform": "ios", "notificationsEnabled": notifOk, "alarmKitSupported": akSupported, "alarmKitAuthorized": akAuth, "exactAlarmGranted": true, "batteryOptimizationIgnored": true, "fullScreenIntentGranted": true])
      }
    }
    AsyncFunction("showCountdownBanner") { (_: String, _: String, _: Int) -> Bool in false }
    AsyncFunction("showTaskCountdownBanner") { (_: String, _: String, _: Int, _: String, _: String) -> Bool in false }
    AsyncFunction("setDefaultAdhanVolume") { (volume: Double) -> Bool in
      UserDefaults.standard.set(max(0.05, min(1.0, volume)), forKey: "nafsi.adhan.volume.v1")
      return true
    }
    AsyncFunction("consumeCompletedTaskIds") { () -> [String] in [] }
    AsyncFunction("openBatterySettings") { false }
    AsyncFunction("openFullScreenSettings") { false }
  }

  private func cancelAllIosAlarms() async {
    #if canImport(AlarmKit)
    if #available(iOS 26.0, *) {
      let raw = UserDefaults.standard.stringArray(forKey: savedIdsKey) ?? []
      for str in raw { if let uuid = UUID(uuidString: str) { try? AlarmManager.shared.cancel(id: uuid) } }
      UserDefaults.standard.removeObject(forKey: savedIdsKey)
    }
    #endif
  }

  private func scheduleIosAlarms(itemsJson: String) async -> Int {
    #if canImport(AlarmKit)
    if #available(iOS 26.0, *) {
      guard AlarmManager.shared.authorizationState == .authorized else { return 0 }
      await cancelAllIosAlarms()
      guard let data = itemsJson.data(using: .utf8), let list = try? JSONSerialization.jsonObject(with: data) as? [[String: Any]] else { return 0 }
      var count = 0; var ids: [String] = []
      let nowMs = Date().timeIntervalSince1970 * 1000.0
      for item in list.prefix(15) {
        guard let ms = item["triggerAtMs"] as? Double, ms > nowMs + 2000.0 else { continue }
        let title = (item["title"] as? String) ?? "حان وقت الصلاة"
        let soundFile = (item["iosSoundName"] as? String) ?? "nafsi_adhan_chime.wav"
        let base = (soundFile as NSString).deletingPathExtension; let ext = (soundFile as NSString).pathExtension
        let hasBundleSound = Bundle.main.url(forResource: base, withExtension: ext) != nil
        let alert = AlarmPresentation.Alert(title: LocalizedStringResource(stringLiteral: title))
        let attrs = AlarmAttributes<NafsiAlarmMetadata>(presentation: AlarmPresentation(alert: alert), metadata: nil, tintColor: .green)
        let cfg = AlarmManager.AlarmConfiguration<NafsiAlarmMetadata>.alarm(schedule: .fixed(Date(timeIntervalSince1970: ms / 1000.0)), attributes: attrs, sound: hasBundleSound ? .named(soundFile) : .default)
        let uuid = UUID()
        if (try? await AlarmManager.shared.schedule(id: uuid, configuration: cfg)) != nil { ids.append(uuid.uuidString); count += 1 }
      }
      UserDefaults.standard.set(ids, forKey: savedIdsKey)
      return count
    }
    #endif
    return 0
  }
}
