import CryptoKit
#if !ADHD_DIAGNOSTICS
import ExpoModulesCore
#endif
import Foundation

private let maxChunk = 1 << 18
private let maxWatchers = 8

/// Up to `length` bytes from `offset`, as base64.
func readChunk(_ url: URL, offset: UInt64, length: Int) throws -> Any {
  let input = try FileHandle(forReadingFrom: url)
  defer { try? input.close() }
  let size = try input.seekToEnd()
  try input.seek(toOffset: min(offset, size))
  let data = try input.read(upToCount: min(max(length, 1), maxChunk)) ?? Data()
  return ["data": data.base64EncodedString(), "size": Int64(size), "eof": min(offset, size) + UInt64(data.count) >= size]
}

/// Writes at `offset` and drops what followed; offset 0 starts the file over. Not atomic.
func writeChunk(_ url: URL, base64: String, offset: UInt64) throws -> Any {
  guard let data = Data(base64Encoded: base64) else { throw fail("invalid", "Bad base64") }
  if !FileManager.default.fileExists(atPath: url.path) {
    if offset != 0 || !FileManager.default.createFile(atPath: url.path, contents: nil) { throw fail("invalid", "Start at offset 0") }
  }
  let out = try FileHandle(forWritingTo: url)
  defer { try? out.close() }
  if offset > (try out.seekToEnd()) { throw fail("invalid", "Offset is past the end of the file") }
  try out.truncate(atOffset: offset)
  try out.seek(toOffset: offset)
  try out.write(contentsOf: data)
  return fileVersion(url)
}

func hashFile(_ url: URL, job: Job) throws -> Any {
  let input = try FileHandle(forReadingFrom: url)
  defer { try? input.close() }
  job.expect(Int64(try input.seekToEnd()))
  try input.seek(toOffset: 0)
  var hash = SHA256()
  var bytes: Int64 = 0
  var more = true
  while more {
    try autoreleasepool {
      let data = try input.read(upToCount: maxChunk) ?? Data()
      more = !data.isEmpty
      hash.update(data: data)
      bytes += Int64(data.count)
      try job.advance(data.count)
    }
  }
  return ["sha256": hash.finalize().map { String(format: "%02x", $0) }.joined(), "bytes": bytes]
}

/// Holds the grant open while watching. Providers that send no events are caught by comparing versions.
final class Watcher: NSObject, NSFilePresenter {
  let presentedItemURL: URL?
  let presentedItemOperationQueue = OperationQueue()
  private let grant: Scope?
  private let lock = NSLock()
  private var dirty = false
  private var last: String

  init(_ url: URL, _ grant: Scope?) {
    presentedItemURL = url
    self.grant = grant
    last = fileVersion(url)
    super.init()
    presentedItemOperationQueue.maxConcurrentOperationCount = 1
  }

  private func mark() {
    lock.lock()
    dirty = true
    lock.unlock()
  }
  func presentedSubitemDidAppear(at url: URL) { mark() }
  func presentedSubitem(at oldURL: URL, didMoveTo newURL: URL) { mark() }
  func presentedItemDidChange() { mark() }
  func presentedSubitemDidChange(at url: URL) { mark() }

  func take() -> [String: Any] {
    let now = presentedItemURL.map(fileVersion) ?? ""
    lock.lock()
    defer { lock.unlock() }
    let changed = dirty || now != last
    dirty = false
    last = now
    return ["changed": changed, "version": now]
  }

  func close() {
    NSFileCoordinator.removeFilePresenter(self)
    grant?.close()
  }
}

final class Watchers {
  private let lock = NSLock()
  private var all: [String: Watcher] = [:]

  func add(_ url: URL, _ grant: Scope) throws -> String {
    lock.lock()
    defer { lock.unlock() }
    if all.count >= maxWatchers { throw fail("limit", "Too many watchers") }
    let id = UUID().uuidString
    let watcher = Watcher(url, grant)
    NSFileCoordinator.addFilePresenter(watcher)
    all[id] = watcher
    return id
  }

  func changes(_ id: String) throws -> [String: Any] {
    lock.lock()
    defer { lock.unlock() }
    guard let watcher = all[id] else { throw fail("invalid", "No such watcher") }
    return watcher.take()
  }

  func remove(_ id: String) {
    lock.lock()
    defer { lock.unlock() }
    all.removeValue(forKey: id)?.close()
  }

  func removeAll() {
    lock.lock()
    defer { lock.unlock() }
    all.values.forEach { $0.close() }
    all = [:]
  }
}
