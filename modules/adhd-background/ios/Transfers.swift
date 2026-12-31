// S64: background URLSession downloads. Records are keyed by taskDescription, so they survive relaunch.
import UIKit
import Expo
import ExpoModulesCore

private let sessionId = "com.777amp.adhdmaxx.transfer"
private let storeKey = "adhd.transfers"
private let maxBytes: Int64 = 100_000_000
private let readMax = 7_000_000

final class Transfers: NSObject, URLSessionDownloadDelegate, URLSessionDataDelegate {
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

  private func side(_ id: String, _ ext: String) -> URL { file(id).appendingPathExtension(ext) }

  private func full(_ app: String) -> Bool {
    records.values.filter { $0["app"] as? String == app && $0["status"] as? String == "running" }.count >= 5
  }

  /// Sends a copy of the body from disk, so it survives the app being suspended. The reply is read like a download.
  func upload(_ app: String, _ url: URL, _ hosts: [String], _ method: String, _ body: String) -> String? {
    locked { () -> String? in
      if full(app) { return nil }
      let id = UUID().uuidString
      do { try Data(body.utf8).write(to: side(id, "up")) } catch { return nil }
      records[id] = ["id": id, "app": app, "url": url.absoluteString, "hosts": hosts, "status": "running", "received": 0, "total": 0]
      var request = URLRequest(url: url)
      request.httpMethod = method
      request.setValue("text/plain; charset=utf-8", forHTTPHeaderField: "Content-Type")
      let task = session.uploadTask(with: request, fromFile: side(id, "up"))
      task.taskDescription = id
      task.resume()
      return id
    }
  }

  /// Continues a failed download from the data iOS kept for it.
  func resume(_ app: String, _ id: String) -> Bool {
    locked { () -> Bool in
      guard var record = records[id], record["app"] as? String == app, record["status"] as? String == "failed", !full(app),
        let data = try? Data(contentsOf: side(id, "resume"))
      else { return false }
      try? FileManager.default.removeItem(at: side(id, "resume"))
      record["status"] = "running"
      record["error"] = nil
      records[id] = record
      let task = session.downloadTask(withResumeData: data)
      task.taskDescription = id
      task.resume()
      return true
    }
  }

  func urlSession(_ session: URLSession, dataTask: URLSessionDataTask, didReceive data: Data) {
    guard let id = dataTask.taskDescription else { return }
    locked { () -> Void in
      guard records[id]?["status"] as? String == "running" else { return }
      let part = side(id, "part")
      if !FileManager.default.fileExists(atPath: part.path) { FileManager.default.createFile(atPath: part.path, contents: nil) }
      guard let handle = try? FileHandle(forWritingTo: part) else { return }
      defer { try? handle.close() }
      let size = (try? handle.seekToEnd()) ?? 0
      if size + UInt64(data.count) > UInt64(readMax) {
        update(id, ["status": "failed", "error": "Reply larger than 7 MB"])
        dataTask.cancel()
        return
      }
      try? handle.write(contentsOf: data)
    }
  }

  private func finishUpload(_ task: URLSessionTask, _ id: String) {
    defer {
      try? FileManager.default.removeItem(at: side(id, "up"))
      try? FileManager.default.removeItem(at: side(id, "part"))
    }
    guard let record = records[id], record["status"] as? String == "running" else { return }
    let host = task.response?.url?.host?.lowercased() ?? ""
    let code = (task.response as? HTTPURLResponse)?.statusCode ?? 0
    guard (200..<300).contains(code) else {
      update(id, ["status": "failed", "error": "HTTP \(code) from \(host)"])
      return
    }
    try? FileManager.default.removeItem(at: file(id))
    if (try? FileManager.default.moveItem(at: side(id, "part"), to: file(id))) == nil {
      FileManager.default.createFile(atPath: file(id).path, contents: nil)
    }
    let size = (try? file(id).resourceValues(forKeys: [.fileSizeKey]).fileSize) ?? 0
    update(id, ["status": "done", "received": size, "total": size])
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
        for ext in ["up", "part", "resume"] { try? FileManager.default.removeItem(at: side(key, ext)) }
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
    locked { () -> Void in
      guard let record = records[id], record["status"] as? String == "running" else { return }
      progress[id] = totalBytesWritten
      let total = max(totalBytesExpectedToWrite, 0)
      if (record["total"] as? NSNumber)?.int64Value != total { update(id, ["total": total]) }
    }
  }

  func urlSession(_ session: URLSession, downloadTask: URLSessionDownloadTask, didFinishDownloadingTo location: URL) {
    locked { () -> Void in
      guard let id = downloadTask.taskDescription, records[id]?["status"] as? String == "running" else { return }
      guard let size = try? location.resourceValues(forKeys: [.fileSizeKey]).fileSize, Int64(size) <= maxBytes else {
        update(id, ["status": "failed", "error": "Missing or oversized download"])
        return
      }
      // Background sessions follow redirects themselves, so the final host is checked here.
      let host = downloadTask.response?.url?.host?.lowercased() ?? ""
      let code = (downloadTask.response as? HTTPURLResponse)?.statusCode ?? 0
      guard (200..<300).contains(code) else {
        update(id, ["status": "failed", "error": "HTTP \(code) from \(host)"])
        return
      }
      do {
        try? FileManager.default.removeItem(at: file(id))
        try FileManager.default.moveItem(at: location, to: file(id))
        update(id, ["status": "done", "received": size, "total": size])
      } catch {
        update(id, ["status": "failed", "error": error.localizedDescription])
      }
    }
  }

  func urlSession(_ session: URLSession, task: URLSessionTask, didCompleteWithError error: Error?) {
    guard let id = task.taskDescription else { return }
    locked { () -> Void in
      if let received = progress.removeValue(forKey: id), records[id]?["status"] as? String != "done" {
        update(id, ["received": received])
      }
      guard let error else {
        if task is URLSessionUploadTask { finishUpload(task, id) }
        return
      }
      if task is URLSessionUploadTask {
        try? FileManager.default.removeItem(at: side(id, "up"))
        try? FileManager.default.removeItem(at: side(id, "part"))
      }
      guard records[id]?["status"] as? String == "running" else { return }
      var patch: [String: Any] = ["status": "failed", "error": error.localizedDescription]
      if let data = (error as NSError).userInfo[NSURLSessionDownloadTaskResumeData] as? Data, (try? data.write(to: side(id, "resume"))) != nil {
        patch["error"] = "\(error.localizedDescription) (can resume)"
      }
      update(id, patch)
    }
  }

  func urlSessionDidFinishEvents(forBackgroundURLSession session: URLSession) {
    DispatchQueue.main.async {
      let callback = self.completion
      self.completion = nil
      callback?()
    }
  }
}

public class AdhdTransferModule: Module {
  public func definition() -> ModuleDefinition {
    Name("AdhdTransfer")
    AsyncFunction("start") { (app: String, url: String, hosts: [String]) -> String? in
      guard let target = URL(string: url), target.scheme == "https" || target.scheme == "http" else { return nil }
      return Transfers.shared.start(app, target, hosts)
    }
    AsyncFunction("upload") { (app: String, url: String, hosts: [String], method: String, body: String) -> String? in
      guard let target = URL(string: url), target.scheme == "https" || target.scheme == "http" else { return nil }
      return Transfers.shared.upload(app, target, hosts, method, body)
    }
    AsyncFunction("resume") { (app: String, id: String) -> Bool in Transfers.shared.resume(app, id) }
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
