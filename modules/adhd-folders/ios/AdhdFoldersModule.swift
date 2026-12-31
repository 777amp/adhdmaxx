#if !ADHD_DIAGNOSTICS
import ExpoModulesCore
#endif
import UIKit
import UniformTypeIdentifiers

private let maxRead = 500_000
private let maxEntries = 1000

#if ADHD_DIAGNOSTICS
// The simulator package exercises the domain code without Expo's exception transport.
struct FolderError: Error {
  let code: String
  let reason: String
  init(_ pair: (String, String)) { code = pair.0; reason = pair.1 }
}
#else
/// `param` is (code, message).
final class FolderError: GenericException<(String, String)> {
  override var code: String { param.0 }
  override var reason: String { param.1 }
}
#endif
func fail(_ code: String, _ message: String) -> FolderError { FolderError((code, message)) }

#if !ADHD_DIAGNOSTICS
private final class Picker: NSObject, UIDocumentPickerDelegate, UIAdaptivePresentationControllerDelegate {
  private var completion: ((URL?) -> Void)?
  init(_ done: @escaping (URL?) -> Void) { completion = done }
  func done(_ url: URL?) {
    let callback = completion
    completion = nil
    callback?(url)
  }
  func documentPicker(_ controller: UIDocumentPickerViewController, didPickDocumentsAt urls: [URL]) { done(urls.first) }
  func documentPickerWasCancelled(_ controller: UIDocumentPickerViewController) { done(nil) }
  func presentationControllerDidDismiss(_ controller: UIPresentationController) { done(nil) }
}

public class AdhdFoldersModule: Module {
  private var picker: Picker?
  private let jobs = Jobs()
  private let paper = PaperService()
  private let watchers = Watchers()

  public func definition() -> ModuleDefinition {
    Name("AdhdFolders")
    Function("interactionVersion") { 1 }
    View(InteractionView.self) {
      Events("onInteraction")
      Prop("config") { (view: InteractionView, config: String) in view.update(config) }
    }
    Function("imageVersion") { 1 }
    // 2: Quick Look keeps its files until it is really gone (0.83.2).
    Function("previewVersion") { 2 }
    AsyncFunction("processDocument") { (token: String, json: String, promise: Promise) in
      self.paper.start(token, json, promise) { [weak self] in
        self?.appContext?.utilities?.currentViewController()
      }
    }.runOnQueue(.main)
    AsyncFunction("cancelDocument") { (token: String) in
      MainActor.assumeIsolated { self.paper.cancel(token) }
    }.runOnQueue(.main)
    AsyncFunction("workspace") { (operation: String, path: String, expected: String, files: [String: String]) -> [String: String] in
      try DocumentsWorkspace.perform(operation, path, expected, files)
    }

    AsyncFunction("pick") { (promise: Promise) in
      self.present(UTType.folder, promise)
    }.runOnQueue(.main)

    AsyncFunction("pickFile") { (promise: Promise) in
      self.present(UTType.item, promise)
    }.runOnQueue(.main)

    AsyncFunction("start") { (bookmark: String, op: String, path: String, dest: String) throws -> String in
      let grant = try Scope(bookmark)
      let source = try inside(grant.root, path)
      switch op {
      case "zip":
        let target = try inside(grant.root, dest)
        return try self.jobs.start { job in
          defer { grant.close() }
          return try coordinatedRead(source) { try Zip.create(from: $0, to: target, job: job) }
        }
      case "unzip":
        let target = try inside(grant.root, dest)
        return try self.jobs.start { job in
          defer { grant.close() }
          return try coordinatedRead(source) { try Zip.extract($0, to: target, job: job) }
        }
      case "hash":
        return try self.jobs.start { job in
          defer { grant.close() }
          return try coordinatedRead(source) { try hashFile($0, job: job) }
        }
      default:
        throw fail("invalid", "Unknown job")
      }
    }

    AsyncFunction("crypto") { (op: String, args: [String: String]) throws -> String in try cryptoOp(op, args) }
    AsyncFunction("derive") { (password: String, salt: String, iterations: Int, length: Int) throws -> String in
      guard let salt = Data(base64Encoded: salt), (1...2_000_000).contains(iterations), (1...64).contains(length) else {
        throw fail("invalid", "Bad key derivation arguments")
      }
      return try self.jobs.start { job in try pbkdf2(password: password, salt: salt, iterations: iterations, length: length, job: job) }
    }

    AsyncFunction("job") { (id: String) throws -> [String: Any] in try self.jobs.status(id) }
    AsyncFunction("cancel") { (id: String) in self.jobs.cancel(id) }

    AsyncFunction("watch") { (bookmark: String, path: String) throws -> String in
      let grant = try Scope(bookmark)
      do {
        let url = try inside(grant.root, path)
        if !FileManager.default.fileExists(atPath: url.path) { throw fail("invalid", "Nothing to watch at that path") }
        return try self.watchers.add(url, grant)
      } catch {
        grant.close()
        throw error
      }
    }
    AsyncFunction("changes") { (id: String) throws -> [String: Any] in try self.watchers.changes(id) }
    AsyncFunction("unwatch") { (id: String) in self.watchers.remove(id) }
    OnDestroy {
      self.watchers.removeAll()
      let service = self.paper
      DispatchQueue.main.async { [weak self] in
        service.close()
        self?.picker?.done(nil)
      }
    }

    AsyncFunction("run") { (bookmark: String, op: String, path: String, text: String?, extra: [String: String]) throws -> [String: Any] in
      let grant = try Scope(bookmark)
      defer { grant.close() }

      var out: [String: Any] = [:]
      if let fresh = grant.fresh { out["bookmark"] = fresh }
      let target = try inside(grant.root, path)
      var coordination: NSError?
      var result: Result<Any?, Error> = .success(nil)
      let coordinator = NSFileCoordinator()
      switch op {
      case "entries", "read", "stat":
        coordinator.coordinate(readingItemAt: target, options: [], error: &coordination) { url in
          result = Result { try op == "entries" ? entries(url) : op == "stat" ? stat(url) : read(url) }
        }
      case "readChunk":
        coordinator.coordinate(readingItemAt: target, options: [], error: &coordination) { url in
          result = Result { try readChunk(url, offset: UInt64(extra["offset"] ?? "") ?? 0, length: Int(extra["length"] ?? "") ?? 0) }
        }
      case "writeChunk":
        coordinator.coordinate(writingItemAt: target, options: .forMerging, error: &coordination) { url in
          result = Result { try writeChunk(url, base64: text ?? "", offset: UInt64(extra["offset"] ?? "") ?? 0) }
        }
      case "write":
        coordinator.coordinate(writingItemAt: target, options: .forReplacing, error: &coordination) { url in
          result = Result {
            // Checked inside the coordination block, so no coordinated writer can slip in between.
            if let expected = extra["ifVersion"], fileVersion(url) != expected {
              throw fail("conflict", "The file changed since it was read")
            }
            try Data((text ?? "").utf8).write(to: url, options: .atomic)
            return fileVersion(url)
          }
        }
      case "mkdir":
        coordinator.coordinate(writingItemAt: target, options: [], error: &coordination) { url in
          result = Result { try FileManager.default.createDirectory(at: url, withIntermediateDirectories: false); return nil }
        }
      case "delete":
        guard !path.isEmpty else { throw fail("permission", "The granted item itself cannot be deleted") }
        coordinator.coordinate(writingItemAt: target, options: .forDeleting, error: &coordination) { url in
          result = Result {
            var directory: ObjCBool = false
            if !FileManager.default.fileExists(atPath: url.path, isDirectory: &directory) { return false }
            if directory.boolValue, extra["recursive"] != "1", try !FileManager.default.contentsOfDirectory(atPath: url.path).isEmpty {
              throw fail("invalid", "Folder is not empty; pass recursive")
            }
            try FileManager.default.removeItem(at: url)
            return true
          }
        }
      case "move":
        guard !path.isEmpty, let to = extra["to"], !to.isEmpty else { throw fail("invalid", "Bad path") }
        let destination = try inside(grant.root, to)
        coordinator.coordinate(writingItemAt: target, options: .forMoving, writingItemAt: destination, options: [], error: &coordination) { from, dest in
          result = Result {
            if FileManager.default.fileExists(atPath: dest.path) { throw fail("conflict", "The destination already exists") }
            try FileManager.default.moveItem(at: from, to: dest)
            coordinator.item(at: from, didMoveTo: dest)
            return nil
          }
        }
      default:
        throw fail("invalid", "Unknown operation")
      }
      if let coordination = coordination { throw coordination }
      if let value = try result.get() { out["value"] = value }
      return out
    }
  }

  private func present(_ type: UTType, _ promise: Promise) {
    guard picker == nil else { return promise.reject(fail("limit", "A picker is already open")) }
    guard let presenter = appContext?.utilities?.currentViewController(), presenter.viewIfLoaded?.window != nil, !presenter.isBeingDismissed, presenter.presentedViewController == nil else {
      return promise.reject(fail("failed", "No screen to show the picker on"))
    }
    let delegate = Picker { [weak self] url in
      self?.picker = nil
      guard let url = url else { return promise.resolve(nil) }
      let scoped = url.startAccessingSecurityScopedResource()
      defer { if scoped { url.stopAccessingSecurityScopedResource() } }
      do {
        let data = try url.bookmarkData(options: [], includingResourceValuesForKeys: nil, relativeTo: nil)
        promise.resolve(["bookmark": data.base64EncodedString(), "name": url.lastPathComponent])
      } catch {
        promise.reject(fail("failed", "This provider does not allow keeping access"))
      }
    }
    picker = delegate
    let controller = UIDocumentPickerViewController(forOpeningContentTypes: [type])
    controller.delegate = delegate
    controller.presentationController?.delegate = delegate
    presenter.present(controller, animated: true)
    DispatchQueue.main.asyncAfter(deadline: .now() + 2) { [weak delegate, weak controller] in
      guard controller?.presentingViewController == nil, controller?.viewIfLoaded?.window == nil,
            controller?.isBeingPresented != true else { return }
      delegate?.done(nil)
    }
  }
}

#endif

/// A resolved bookmark with security-scoped access held until close().
final class Scope {
  let root: URL
  private(set) var fresh: String?

  init(_ bookmark: String) throws {
    var stale = false
    guard let data = Data(base64Encoded: bookmark),
      let url = try? URL(resolvingBookmarkData: data, options: [], relativeTo: nil, bookmarkDataIsStale: &stale),
      url.startAccessingSecurityScopedResource()
    else { throw fail("permission", "Access was lost. Remove the grant and pick it again.") }
    root = url
    if stale { fresh = (try? url.bookmarkData(options: [], includingResourceValuesForKeys: nil, relativeTo: nil))?.base64EncodedString() }
  }

  // A path check or full job queue can throw before the worker owns the grant.
  private var closed = false
  func close() {
    guard !closed else { return }
    closed = true
    root.stopAccessingSecurityScopedResource()
  }
  deinit { close() }
}

func coordinatedRead<T>(_ url: URL, _ body: (URL) throws -> T) throws -> T {
  var coordination: NSError?
  var result: Result<T, Error>?
  NSFileCoordinator().coordinate(readingItemAt: url, options: [], error: &coordination) { url in result = Result { try body(url) } }
  if let coordination = coordination { throw coordination }
  guard let done = result else { throw fail("failed", "The file could not be read") }
  return try done.get()
}

/// Changes when size or modification time does.
func fileVersion(_ url: URL) -> String {
  guard let a = try? FileManager.default.attributesOfItem(atPath: url.path) else { return "" }
  let time = (a[.modificationDate] as? Date)?.timeIntervalSince1970 ?? 0
  return "\(Int64(time * 1000))-\((a[.size] as? NSNumber)?.int64Value ?? 0)"
}

private func stat(_ url: URL) throws -> Any? {
  var directory: ObjCBool = false
  if !FileManager.default.fileExists(atPath: url.path, isDirectory: &directory) { return nil }
  let a = try FileManager.default.attributesOfItem(atPath: url.path)
  return [
    "dir": directory.boolValue,
    "size": (a[.size] as? NSNumber)?.int64Value ?? 0,
    "modified": Int64(((a[.modificationDate] as? Date)?.timeIntervalSince1970 ?? 0) * 1000),
    "version": fileVersion(url),
    "conflicts": NSFileVersion.unresolvedConflictVersionsOfItem(at: url)?.count ?? 0,
  ] as [String: Any]
}

/// The URL for `path` under `root`, refusing anything that leaves it, symlinks included.
func inside(_ root: URL, _ path: String) throws -> URL {
  if path.isEmpty { return root }
  let parts = path.split(separator: "/", omittingEmptySubsequences: false).map(String.init)
  if parts.contains(where: { $0.isEmpty || $0 == "." || $0 == ".." }) { throw fail("invalid", "Bad path") }
  let base = root.resolvingSymlinksInPath().path
  let contained = { (url: URL) -> Bool in url.path == base || url.path.hasPrefix(base + "/") }
  let target = parts.reduce(root) { $0.appendingPathComponent($1) }
  let parent = target.deletingLastPathComponent().resolvingSymlinksInPath()
  guard contained(parent) else { throw fail("permission", "Path leaves the granted folder") }
  let last = parent.appendingPathComponent(target.lastPathComponent)
  if FileManager.default.fileExists(atPath: last.path), !contained(last.resolvingSymlinksInPath()) {
    throw fail("permission", "Path leaves the granted folder")
  }
  return target
}

private func entries(_ url: URL) throws -> Any? {
  let keys: [URLResourceKey] = [.isDirectoryKey, .fileSizeKey]
  let items = try FileManager.default.contentsOfDirectory(at: url, includingPropertiesForKeys: keys)
  if items.count > maxEntries { throw fail("limit", "Folder has more than \(maxEntries) items") }
  return try items.map { item -> [String: Any] in
    let values = try item.resourceValues(forKeys: Set(keys))
    return ["name": item.lastPathComponent, "dir": values.isDirectory ?? false, "size": values.fileSize ?? 0]
  }
}

private func read(_ url: URL) throws -> Any? {
  if !FileManager.default.fileExists(atPath: url.path) { return nil }
  if (try url.resourceValues(forKeys: [.fileSizeKey]).fileSize ?? 0) > maxRead { throw fail("limit", "File is larger than 500 KB") }
  guard let text = String(data: try Data(contentsOf: url), encoding: .utf8) else { throw fail("invalid", "Not a UTF-8 text file") }
  return text
}
