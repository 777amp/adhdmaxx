import AppIntents
import Foundation
import JavaScriptCore
import UserNotifications

// Runs a script in JavaScriptCore with no UI. The program is built by src/headless.ts.
// One queue owns the context; every call into JavaScript happens on it.
final class HeadlessRun: @unchecked Sendable {
  private let queue = DispatchQueue(label: "adhd.headless")
  private var context: JSContext?
  private var continuation: CheckedContinuation<String, Error>?
  private var logs: [String] = []

  // Only the serial queue touches JavaScriptCore values. Delayed work holds an ID.
  private var callbacks: [UUID: JSValue] = [:]
  private var downloads: [UUID: Task<Void, Never>] = [:]
  private var cancelled = false
  private var logBytes = 0

  func run(_ program: String, input: String?) async throws -> String {
    defer { withExtendedLifetime(self) {} }
    return try await withTaskCancellationHandler(operation: {
      try await withCheckedThrowingContinuation { (waiting: CheckedContinuation<String, Error>) in
        self.queue.async {
          self.continuation = waiting
          if self.cancelled { return self.finish(nil, "Script cancelled") }
          self.queue.asyncAfter(deadline: .now() + 25) { [weak self] in
            self?.finish(nil, "The script did not finish within 25 seconds")
          }
          self.start(program, input)
        }
      }
    }, onCancel: {
      self.queue.async {
        self.cancelled = true
        self.finish(nil, "Script cancelled")
      }
    })
  }

  private func finish(_ output: String?, _ error: String?) {
    guard let waiting = continuation else { return }
    continuation = nil
    downloads.values.forEach { $0.cancel() }
    downloads.removeAll()
    callbacks.removeAll()
    context = nil
    if let error { waiting.resume(throwing: ScriptFailure(message: error)) }
    else { waiting.resume(returning: output?.isEmpty == false ? output! : logs.joined(separator: "\n")) }
  }

  private func start(_ program: String, _ input: String?) {
    guard let context = JSContext(), let native = JSValue(newObjectIn: context) else { return finish(nil, "No JavaScript engine") }
    self.context = context
    context.exceptionHandler = { [weak self] _, error in self?.finish(nil, error?.toString() ?? "Script failed") }

    let log: @convention(block) (String) -> Void = { [weak self] line in
      guard let self, self.logs.count < 500 else { return }
      guard line.utf8.count <= 2_000_000 - self.logBytes else { return }
      self.logBytes += line.utf8.count
      self.logs.append(line)
    }
    let done: @convention(block) (String, String) -> Void = { [weak self] output, error in
      self?.finish(output, error.isEmpty ? nil : error)
    }
    let timer: @convention(block) (Double, JSValue) -> Void = { [weak self] ms, callback in
      guard let self, self.context != nil, ms.isFinite, ms < 25_000 else { return }
      guard self.callbacks.count < 4096 else { return self.finish(nil, "Too many pending callbacks") }
      let id = UUID()
      self.callbacks[id] = callback
      self.queue.asyncAfter(deadline: .now() + max(0, ms) / 1000) { [weak self] in
        _ = self?.callbacks.removeValue(forKey: id)?.call(withArguments: [])
      }
    }
    let fetch: @convention(block) (String, JSValue) -> Void = { [weak self] request, callback in
      self?.fetch(request, callback)
    }
    let notify: @convention(block) (String, String, String, Double) -> Void = { name, title, body, seconds in
      let content = UNMutableNotificationContent()
      content.title = title
      content.body = body
      let trigger = UNTimeIntervalNotificationTrigger(timeInterval: max(1, seconds), repeats: false)
      UNUserNotificationCenter.current().add(UNNotificationRequest(identifier: "headless." + name, content: content, trigger: trigger))
    }
    native.setObject(log, forKeyedSubscript: "log" as NSString)
    native.setObject(done, forKeyedSubscript: "done" as NSString)
    native.setObject(timer, forKeyedSubscript: "timer" as NSString)
    native.setObject(fetch, forKeyedSubscript: "fetch" as NSString)
    native.setObject(notify, forKeyedSubscript: "notify" as NSString)

    guard let main = context.evaluateScript(program), continuation != nil else { return finish(nil, "Script failed") }
    main.call(withArguments: [native, input ?? NSNull()])
  }

  private func answer(_ id: UUID, _ reply: [String: Any]) {
    queue.async { [weak self] in
      guard let self else { return }
      self.downloads[id] = nil
      guard let callback = self.callbacks.removeValue(forKey: id),
            let data = try? JSONSerialization.data(withJSONObject: reply) else { return }
      callback.call(withArguments: [String(decoding: data, as: UTF8.self)])
    }
  }

  private func fetch(_ json: String, _ callback: JSValue) {
    guard context != nil else { return }
    guard callbacks.count < 4096 else { return finish(nil, "Too many pending callbacks") }
    let id = UUID()
    callbacks[id] = callback
    guard downloads.count < 8 else { return answer(id, ["error":"Too many requests", "code":"limit"]) }
    let options = (try? JSONSerialization.jsonObject(with: Data(json.utf8))) as? [String: Any] ?? [:]
    guard let url = URL(string: options["url"] as? String ?? ""), ["http", "https"].contains(url.scheme) else {
      return answer(id, ["error": "url must be http or https", "code": "invalid"])
    }
    var request = URLRequest(url: url, timeoutInterval: 20)
    request.httpMethod = options["method"] as? String ?? "GET"
    for (name, value) in options["headers"] as? [String: String] ?? [:] { request.setValue(value, forHTTPHeaderField: name) }
    if let body = options["body"] as? String { request.httpBody = Data(body.utf8) }
    downloads[id] = Task { [weak self, request] in
      do {
        let (bytes, response) = try await URLSession.shared.bytes(for: request)
        defer { bytes.task.cancel() }
        guard let http = response as? HTTPURLResponse else {
          self?.answer(id, ["error": "No HTTP response"])
          return
        }
        var data = Data()
        for try await byte in bytes {
          if data.count >= 2_000_000 {
            self?.answer(id, ["error": "Response is larger than 2 MB", "code": "limit"])
            return
          }
          data.append(byte)
        }
        var headers: [String: String] = [:]
        for (name, value) in http.allHeaderFields { headers["\(name)".lowercased()] = "\(value)" }
        self?.answer(id, ["status": http.statusCode, "headers": headers, "body": String(decoding: data, as: UTF8.self)])
      } catch {
        self?.answer(id, ["error": error.localizedDescription])
      }
    }
  }
}

struct RunScriptInBackgroundIntent: AppIntent {
  static let title: LocalizedStringResource = "Run Script in Background"
  static let description = IntentDescription("Runs an ADHDMaxx script without opening the app.")
  static let openAppWhenRun = false

  @Parameter(title: "Script") var script: ScriptEntity
  @Parameter(title: "Input") var input: String?

  static var parameterSummary: some ParameterSummary {
    Summary("Run \(\.$script) in background") { \.$input }
  }

  func perform() async throws -> some IntentResult & ReturnsValue<String> {
    let saved = UserDefaults.standard.array(forKey: "adhdmaxx.shortcuts.headless") as? [[String: String]] ?? []
    guard let program = saved.first(where: { $0["id"] == script.id })?["program"] else {
      throw ScriptFailure(message: "Open ADHDMaxx once, with Allow in Shortcuts on for this script")
    }
    return .result(value: try await HeadlessRun().run(program, input: input))
  }
}
