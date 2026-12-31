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

  func run(_ program: String, input: String?) async throws -> String {
    try await withCheckedThrowingContinuation { continuation in
      queue.async {
        self.continuation = continuation
        self.queue.asyncAfter(deadline: .now() + 25) { self.finish(nil, "The script did not finish within 25 seconds") }
        self.start(program, input)
      }
    }
  }

  private func finish(_ output: String?, _ error: String?) {
    guard let waiting = continuation else { return }
    continuation = nil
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
      self.logs.append(line)
    }
    let done: @convention(block) (String, String) -> Void = { [weak self] output, error in
      self?.finish(output, error.isEmpty ? nil : error)
    }
    let timer: @convention(block) (Double, JSValue) -> Void = { [weak self] ms, callback in
      self?.queue.asyncAfter(deadline: .now() + max(0, ms) / 1000) {
        if self?.context != nil { callback.call(withArguments: []) }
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

  private func answer(_ callback: JSValue, _ reply: [String: Any]) {
    queue.async {
      guard self.context != nil, let data = try? JSONSerialization.data(withJSONObject: reply) else { return }
      callback.call(withArguments: [String(decoding: data, as: UTF8.self)])
    }
  }

  private func fetch(_ json: String, _ callback: JSValue) {
    let options = (try? JSONSerialization.jsonObject(with: Data(json.utf8))) as? [String: Any] ?? [:]
    guard let url = URL(string: options["url"] as? String ?? ""), ["http", "https"].contains(url.scheme) else {
      return answer(callback, ["error": "url must be http or https", "code": "invalid"])
    }
    var request = URLRequest(url: url, timeoutInterval: 20)
    request.httpMethod = options["method"] as? String ?? "GET"
    for (name, value) in options["headers"] as? [String: String] ?? [:] { request.setValue(value, forHTTPHeaderField: name) }
    if let body = options["body"] as? String { request.httpBody = Data(body.utf8) }
    URLSession.shared.dataTask(with: request) { data, response, error in
      guard let http = response as? HTTPURLResponse else {
        return self.answer(callback, ["error": error?.localizedDescription ?? "No response"])
      }
      if (data?.count ?? 0) > 2_000_000 { return self.answer(callback, ["error": "Response is larger than 2 MB", "code": "limit"]) }
      var headers: [String: String] = [:]
      for (name, value) in http.allHeaderFields { headers["\(name)".lowercased()] = "\(value)" }
      self.answer(callback, ["status": http.statusCode, "headers": headers, "body": String(decoding: data ?? Data(), as: UTF8.self)])
    }.resume()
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
