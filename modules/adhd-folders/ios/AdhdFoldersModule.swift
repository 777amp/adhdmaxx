import ExpoModulesCore
import UIKit
import UniformTypeIdentifiers

private let maxRead = 500_000
private let maxEntries = 1000

/// `param` is (code, message).
internal final class FolderError: GenericException<(String, String)> {
  override var code: String { param.0 }
  override var reason: String { param.1 }
}
private func fail(_ code: String, _ message: String) -> FolderError { FolderError((code, message)) }

private final class Picker: NSObject, UIDocumentPickerDelegate, UIAdaptivePresentationControllerDelegate {
  let done: (URL?) -> Void
  init(_ done: @escaping (URL?) -> Void) { self.done = done }
  func documentPicker(_ controller: UIDocumentPickerViewController, didPickDocumentsAt urls: [URL]) { done(urls.first) }
  func documentPickerWasCancelled(_ controller: UIDocumentPickerViewController) { done(nil) }
  func presentationControllerDidDismiss(_ controller: UIPresentationController) { done(nil) }
}

public class AdhdFoldersModule: Module {
  private var picker: Picker?

  public func definition() -> ModuleDefinition {
    Name("AdhdFolders")

    AsyncFunction("pick") { (promise: Promise) in
      guard self.picker == nil else { return promise.reject(fail("limit", "A folder picker is already open")) }
      guard let presenter = self.appContext?.utilities?.currentViewController() else {
        return promise.reject(fail("failed", "No screen to show the picker on"))
      }
      let delegate = Picker { url in
        self.picker = nil
        guard let url = url else { return promise.resolve(nil) }
        let scoped = url.startAccessingSecurityScopedResource()
        defer { if scoped { url.stopAccessingSecurityScopedResource() } }
        do {
          let data = try url.bookmarkData(options: [], includingResourceValuesForKeys: nil, relativeTo: nil)
          promise.resolve(["bookmark": data.base64EncodedString(), "name": url.lastPathComponent])
        } catch {
          promise.reject(fail("failed", "This provider does not allow keeping access to the folder"))
        }
      }
      self.picker = delegate
      let controller = UIDocumentPickerViewController(forOpeningContentTypes: [UTType.folder])
      controller.delegate = delegate
      controller.presentationController?.delegate = delegate
      presenter.present(controller, animated: true)
    }.runOnQueue(.main)

    AsyncFunction("run") { (bookmark: String, op: String, path: String, text: String?) throws -> [String: Any] in
      var stale = false
      guard let data = Data(base64Encoded: bookmark),
        let root = try? URL(resolvingBookmarkData: data, options: [], relativeTo: nil, bookmarkDataIsStale: &stale),
        root.startAccessingSecurityScopedResource()
      else { throw fail("permission", "Access to this folder was lost. Remove it and pick it again.") }
      defer { root.stopAccessingSecurityScopedResource() }

      var out: [String: Any] = [:]
      if stale, let fresh = try? root.bookmarkData(options: [], includingResourceValuesForKeys: nil, relativeTo: nil) {
        out["bookmark"] = fresh.base64EncodedString()
      }
      let target = try inside(root, path)
      var coordination: NSError?
      var result: Result<Any?, Error> = .success(nil)
      let coordinator = NSFileCoordinator()
      if op == "write" {
        coordinator.coordinate(writingItemAt: target, options: .forReplacing, error: &coordination) { url in
          result = Result { try Data((text ?? "").utf8).write(to: url, options: .atomic); return nil }
        }
      } else {
        coordinator.coordinate(readingItemAt: target, options: [], error: &coordination) { url in
          result = Result { try op == "entries" ? entries(url) : read(url) }
        }
      }
      if let coordination = coordination { throw coordination }
      if let value = try result.get() { out["value"] = value }
      return out
    }
  }
}

/// The URL for `path` under `root`, refusing anything that leaves it, symlinks included.
private func inside(_ root: URL, _ path: String) throws -> URL {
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
