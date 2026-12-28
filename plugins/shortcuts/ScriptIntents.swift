import AppIntents
import Foundation

// Compiled into the app target by plugins/withShortcuts.js, where iOS looks for intents.
// The keys and notification names are shared with modules/adhd-shortcuts.
private let prefix = "adhdmaxx.shortcuts."
private let limit: TimeInterval = 25

struct ScriptEntity: AppEntity {
  static let typeDisplayRepresentation: TypeDisplayRepresentation = "Script"
  static let defaultQuery = ScriptQuery()
  let id: String
  let name: String
  var displayRepresentation: DisplayRepresentation { DisplayRepresentation(title: "\(name)") }
}

/// Only scripts with Allow in Shortcuts on are published by the app.
struct ScriptQuery: EntityQuery {
  private func all() -> [ScriptEntity] {
    let saved = UserDefaults.standard.array(forKey: prefix + "scripts") as? [[String: String]] ?? []
    return saved.compactMap { item in
      guard let id = item["id"], let name = item["name"] else { return nil }
      return ScriptEntity(id: id, name: name)
    }
  }
  func entities(for identifiers: [String]) async throws -> [ScriptEntity] { all().filter { identifiers.contains($0.id) } }
  func suggestedEntities() async throws -> [ScriptEntity] { all() }
}

struct ScriptFailure: Error, CustomLocalizedStringResourceConvertible {
  let message: String
  var localizedStringResource: LocalizedStringResource { "\(message)" }
}

struct RunScriptIntent: AppIntent {
  static let title: LocalizedStringResource = "Run Script"
  static let description = IntentDescription("Runs an ADHDMaxx script and returns its result.")

  @Parameter(title: "Script") var script: ScriptEntity
  @Parameter(title: "Input") var input: String?

  static var parameterSummary: some ParameterSummary {
    Summary("Run \(\.$script)") { \.$input }
  }

  @MainActor
  func perform() async throws -> some IntentResult & ReturnsValue<String> {
    let store = UserDefaults.standard
    let token = UUID().uuidString
    var request = ["token": token, "id": script.id]
    if let input { request["input"] = input }
    store.set(token, forKey: prefix + "active")
    store.set(request, forKey: prefix + "pending")
    var answered = false
    defer {
      store.removeObject(forKey: prefix + "result." + token)
      if store.string(forKey: prefix + "active") == token {
        store.removeObject(forKey: prefix + "active")
        store.removeObject(forKey: prefix + "pending")
      }
      // Timed out or cancelled: tell the app to stop the script.
      if !answered { NotificationCenter.default.post(name: Notification.Name(prefix + "cancelled"), object: token) }
    }
    NotificationCenter.default.post(name: Notification.Name(prefix + "requested"), object: token)
    let deadline = Date().addingTimeInterval(limit)
    while Date() < deadline {
      if let result = store.dictionary(forKey: prefix + "result." + token) as? [String: String] {
        answered = true
        if let error = result["error"] { throw ScriptFailure(message: error) }
        return .result(value: result["output"] ?? "")
      }
      try await Task.sleep(nanoseconds: 100_000_000)
    }
    throw ScriptFailure(message: "The script did not finish within \(Int(limit)) seconds")
  }
}

// The script runs in a web view, so the app has to be on screen.
@available(iOS 26.0, *)
extension RunScriptIntent {
  static var supportedModes: IntentModes { .foreground(.immediate) }
}

@available(*, deprecated)
extension RunScriptIntent {
  static var openAppWhenRun: Bool { true }
}

struct ScriptShortcuts: AppShortcutsProvider {
  static var appShortcuts: [AppShortcut] {
    AppShortcut(intent: RunScriptIntent(), phrases: ["Run a script in \(.applicationName)"], shortTitle: "Run Script", systemImageName: "curlybraces")
  }
}
