// S64: background URLSession downloads. Records are keyed by taskDescription, so they survive relaunch.
import Expo
import ExpoModulesCore

private let sessionId = "com.777amp.adhdmaxx.transfer"
private let storeKey = "adhd.transfers"
private let maxBytes: Int64 = 100_000_000
private let readMax = 7_000_000

final class Transfers: NSObject, URLSessionDownloadDelegate {
  static let shared = Transfers()
  private let lock = NSRecursiveLock()
  private var progress: [String: Int64] = [:]
  var completion: (() -> Void)?

  lazy var session: URLSession = {
    let config = URLSessionConfiguration.background(withIdentifier: sessionId)
    config.sessionSendsLaunchEvents = true
    config.httpShouldSetCookies = false
    config.urlCredentialStorage = nil
    return URLSession(configuration: config, delegate: self, delegateQueue: nil)
  }()

  private var records: [String: [String: Any]] {
    get { UserDefaults.standard.dictionary(forKey: storeKey) as? [String: [String: Any]] ?? [:] }
    set { UserDefaults.standard.set(newValue, forKey: storeKey) }
  }

  private func locked<T>(_ body: () -> T) -> T {
    lock.lock()
    defer { lock.unlock() }
    return body()
  }

  private func file(_ id: String) -> URL {
    let dir = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0].appendingPathComponent("transfers")
    try? FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)
    return dir.appendingPathComponent(id)
  }

  private func update(_ id: String, _ patch: [String: Any]) {
    locked { () -> Void in
      guard let old = records[id] else { return }
      records[id] = old.merging(patch) { _, new in new }
    }
  }

  func start(_ app: String, _ url: URL, _ hosts: [String]) -> String? {
    locked { () -> String? in
      let running = records.values.filter { $0["app"] as? String == app && $0["status"] as? String == "running" }
      if running.count >= 5 { return nil }
      let id = UUID().uuidString
      records[id] = ["id": id, "app": app, "url": url.absoluteString, "hosts": hosts, "status": "running", "received": 0, "total": 0]
      let task = session.downloadTask(with: url)
      task.taskDescription = id
      task.resume()
      return id
    }
  }

  func list(_ app: String) -> [[String: Any]] {
    locked { () -> [[String: Any]] in
      records.values.filter { $0["app"] as? String == app }.map { record -> [String: Any] in
        var out = record
        out["hosts"] = nil
        out["app"] = nil
        if let id = record["id"] as? String, let bytes = progress[id] { out["received"] = bytes }
        return out
      }
    }
  }

  func read(_ app: String, _ id: String) -> String? {
    locked { () -> String? in
      guard records[id]?["app"] as? String == app, records[id]?["status"] as? String == "done",
        let size = try? file(id).resourceValues(forKeys: [.fileSizeKey]).fileSize, size <= readMax
      else { return nil }
      return try? Data(contentsOf: file(id)).base64EncodedString()
    }
  }

  /// id nil removes everything the app has.
  func remove(_ app: String, _ id: String?) {
    let gone: [String] = locked { () -> [String] in
      let ids = records.filter { $0.value["app"] as? String == app && (id == nil || $0.key == id) }.map(\.key)
      for key in ids {
        records[key] = nil
        progress[key] = nil
        try? FileManager.default.removeItem(at: file(key))
      }
      return ids
    }
    session.getAllTasks { tasks in
      tasks.filter { gone.contains($0.taskDescription ?? "") }.forEach { $0.cancel() }
    }
  }

  func urlSession(_ session: URLSession, downloadTask: URLSessionDownloadTask, didWriteData bytesWritten: Int64, totalBytesWritten: Int64, totalBytesExpectedToWrite: Int64) {
    guard let id = downloadTask.taskDescription else { return }
    if totalBytesWritten > maxBytes || totalBytesExpectedToWrite > maxBytes {
      update(id, ["status": "failed", "error": "Larger than 100 MB"])
      downloadTask.cancel()
      return
    }
    locked { progress[id] = totalBytesWritten }
    update(id, ["total": max(totalBytesExpectedToWrite, 0)])
  }

  func urlSession(_ session: URLSession, downloadTask: URLSessionDownloadTask, didFinishDownloadingTo location: URL) {
    locked { () -> Void in
      guard let id = downloadTask.taskDescription, let record = records[id] else { return }
      // Background sessions follow redirects themselves, so the final host is checked here.
      let host = downloadTask.response?.url?.host?.lowercased() ?? ""
      let code = (downloadTask.response as? HTTPURLResponse)?.statusCode ?? 0
      guard (record["hosts"] as? [String])?.contains(host) == true, (200..<300).contains(code) else {
        update(id, ["status": "failed", "error": "HTTP \(code) from \(host)"])
        return
      }
      do {
        try? FileManager.default.removeItem(at: file(id))
        try FileManager.default.moveItem(at: location, to: file(id))
        let size = (try? file(id).resourceValues(forKeys: [.fileSizeKey]).fileSize) ?? 0
        update(id, ["status": "done", "received": size, "total": size])
      } catch {
        update(id, ["status": "failed", "error": error.localizedDescription])
      }
    }
  }

  func urlSession(_ session: URLSession, task: URLSessionTask, didCompleteWithError error: Error?) {
    guard let id = task.taskDescription, let error else { return }
    locked { () -> Void in
      if records[id]?["status"] as? String == "running" { update(id, ["status": "failed", "error": error.localizedDescription]) }
    }
  }

  func urlSessionDidFinishEvents(forBackgroundURLSession session: URLSession) {
    DispatchQueue.main.async {
      self.completion?()
      self.completion = nil
    }
  }
}

public class AdhdTransferModule: Module {
  public func definition() -> ModuleDefinition {
    Name("AdhdTransfer")
    AsyncFunction("start") { (app: String, url: String, hosts: [String]) -> String? in
      guard let target = URL(string: url), target.scheme == "https" else { return nil }
      return Transfers.shared.start(app, target, hosts)
    }
    AsyncFunction("list") { (app: String) -> [[String: Any]] in Transfers.shared.list(app) }
    AsyncFunction("read") { (app: String, id: String) -> String? in Transfers.shared.read(app, id) }
    AsyncFunction("remove") { (app: String, id: String?) in Transfers.shared.remove(app, id) }
  }
}

public class TransferAppDelegateSubscriber: ExpoAppDelegateSubscriber {
  public func application(_ application: UIApplication, didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]? = nil) -> Bool {
    _ = Transfers.shared.session
    return true
  }

  public func application(_ application: UIApplication, handleEventsForBackgroundURLSession identifier: String, completionHandler: @escaping () -> Void) {
    // Other sessions are not ours; answer at once so Expo's combined handler can finish.
    guard identifier == sessionId else { return completionHandler() }
    Transfers.shared.completion = completionHandler
    _ = Transfers.shared.session
  }
}
