import Foundation
import CryptoKit
import Darwin

enum DocumentsWorkspace {
  static let fm = FileManager.default
  static let roots = ["mini-apps", "scripts", "libraries", "user-data", "assets", "documents", "exports"]
  static var watcher: Watcher?
  static let lock = NSLock()
  static func valid(_ name: String) -> Bool {
    !name.isEmpty && name != "." && name != ".." && !name.contains("/") && !name.contains("\\") && !name.contains("\0")
  }
  static func type(_ url: URL) throws -> FileAttributeType? {
    var info = stat()
    if lstat(url.path, &info) != 0 {
      if errno == ENOENT { return nil }
      throw fail("io", "Cannot inspect " + url.lastPathComponent)
    }
    switch info.st_mode & S_IFMT {
    case S_IFDIR: return .typeDirectory
    case S_IFREG where info.st_nlink == 1: return .typeRegular
    default: throw fail("invalid", "Links and special files are unsupported")
    }
  }
  static func snapshot(_ root: URL, _ data: Bool) throws -> [String:String] {
    var result = [String:String]()
    var remaining = data ? 100_000_000 : 50_000_000
    var hash = SHA256()
    func visit(_ url: URL, _ key: String) throws {
      guard key.count < 1024, result.count <= (data ? 100000 : 1002) else { throw fail("limit", "Workspace too large") }
      if try type(url) == .typeDirectory {
        for name in try fm.contentsOfDirectory(atPath: url.path).sorted() {
          guard valid(name) else { throw fail("invalid", "Invalid name") }
          try visit(url.appendingPathComponent(name), key.isEmpty ? name : key + "/" + name)
        }
      } else {
        guard !key.isEmpty, try type(url) == .typeRegular,
          let size = try fm.attributesOfItem(atPath: url.path)[.size] as? NSNumber, size.intValue <= remaining
        else { throw fail("limit", "Invalid or oversized workspace file") }
        let bytes = try Data(contentsOf: url, options: .mappedIfSafe)
        guard bytes.count <= remaining else { throw fail("limit", "Workspace file grew during read") }
        remaining -= bytes.count
        hash.update(data: Data(key.utf8))
        hash.update(data: Data([0]))
        hash.update(data: Data(SHA256.hash(data: bytes)))
        result[key] = bytes.base64EncodedString()
      }
    }
    if try type(root) != nil {
      if try type(root) == .typeRegular {
        guard root.deletingLastPathComponent().lastPathComponent == "scripts", ["ts","js"].contains(root.pathExtension) else { throw fail("invalid", "Expected a project folder") }
        try visit(root, "main." + root.pathExtension)
      } else { try visit(root, "") }
      result[""] = Data(hash.finalize()).base64EncodedString()
    }
    return result
  }
  static func perform(_ op: String, _ path: String, _ expected: String, _ files: [String:String]) throws -> [String:String] {
    lock.lock()
    defer { lock.unlock() }
    let docs = fm.urls(for: .documentDirectory, in: .userDomainMask)[0]
    if op == "poll" {
      if watcher == nil {
        let observer = Watcher(docs, nil)
        NSFileCoordinator.addFilePresenter(observer)
        watcher = observer
        return ["changed":"1"]
      }
      return watcher?.take()["changed"] as? Bool == true ? ["changed":"1"] : [:]
    }
    let support = try fm.url(for: .applicationSupportDirectory, in: .userDomainMask, appropriateFor: nil, create: true)
    var error: NSError?
    var result: Result<[String:String], Error>?
    let access: (URL) -> Void = { base in
      result = Result {
        let db = support.appendingPathComponent("ADHDMaxxSQL")
        let old = base.appendingPathComponent("SQLite")
        if try type(db) == nil {
          if try type(old) == .typeDirectory {
            for name in try fm.contentsOfDirectory(atPath: old.path) {
              guard try type(old.appendingPathComponent(name)) == .typeRegular else { throw fail("invalid", "Unexpected SQLite directory") }
            }
            try fm.moveItem(at: old, to: db)
          } else { try fm.createDirectory(at: db, withIntermediateDirectories: false) }
        }
        if op == "db" { return ["path": db.path] }
        for name in roots {
          let dir = base.appendingPathComponent(name)
          if try type(dir) == nil { try fm.createDirectory(at: dir, withIntermediateDirectories: false) }
          guard try type(dir) == .typeDirectory else { throw fail("invalid", "Expected directory " + name) }
        }
        if op == "export" {
          guard valid(path), let encoded = files["body"], let payload = Data(base64Encoded: encoded) else { throw fail("invalid", "Invalid export") }
          let dest = base.appendingPathComponent("exports").appendingPathComponent(UUID().uuidString + "-" + path)
          let temp = support.appendingPathComponent(UUID().uuidString)
          defer { try? fm.removeItem(at: temp) }
          try payload.write(to: temp, options: .withoutOverwriting)
          try fm.moveItem(at: temp, to: dest)
          return ["uri":dest.absoluteString]
        }
        if op == "list" {
          var found = [String:String]()
          for name in ["mini-apps","scripts"] {
            let dir = base.appendingPathComponent(name)
            for child in try fm.contentsOfDirectory(atPath: dir.path) where valid(child) && !child.hasPrefix(".") {
              if let kind = try? type(dir.appendingPathComponent(child)), kind == .typeDirectory || (name == "scripts" && (child.hasSuffix(".js") || child.hasSuffix(".ts"))) {
                found[name + "/" + child] = "project"
              }
            }
          }
          return found
        }
        let parts = path.components(separatedBy: "/")
        guard parts.count == 2, ["mini-apps","scripts","user-data"].contains(parts[0]), valid(parts[1]) else { throw fail("invalid", "Invalid project path") }
        let url = base.appendingPathComponent(parts[0]).appendingPathComponent(parts[1])
        let data = parts[0] == "user-data"
        let current = try snapshot(url, data)
        if op == "read" { return current }
        if op == "archive" {
          if current[""] != nil {
            let target = base.appendingPathComponent("exports").appendingPathComponent(UUID().uuidString + "-" + parts[1])
            try fm.moveItem(at: url, to: target)
          }
          return [:]
        }
        guard op == "write", (current[""] ?? "") == expected else { throw fail("conflict", "Files changed. Reopen " + path) }
        if try type(url) == .typeRegular {
          guard files.count == 1, let encoded = files["main." + url.pathExtension], let bytes = Data(base64Encoded: encoded), bytes.count <= 50_000_000 else { throw fail("invalid", "Single scripts only support their original entry") }
          try bytes.write(to: url, options: .atomic)
          guard let revision = try snapshot(url, false)[""] else { throw fail("conflict", "Script disappeared during save") }
          return ["": revision]
        }
        let stage = support.appendingPathComponent(UUID().uuidString)
        try fm.createDirectory(at: stage, withIntermediateDirectories: false)
        defer { try? fm.removeItem(at: stage) }
        for (key, value) in files {
          guard key.components(separatedBy: "/").allSatisfy(valid), let bytes = Data(base64Encoded: value) else { throw fail("invalid", "Invalid file") }
          let target = stage.appendingPathComponent(key)
          try fm.createDirectory(at: target.deletingLastPathComponent(), withIntermediateDirectories: true)
          try bytes.write(to: target, options: .withoutOverwriting)
        }
        let next = try snapshot(stage, data)
        guard next.filter({ !$0.key.isEmpty }) == files else { throw fail("conflict", "File names collide") }
        if expected.isEmpty { try fm.moveItem(at: stage, to: url) }
        else if renamex_np(stage.path, url.path, UInt32(RENAME_SWAP)) != 0 { throw fail("io", "Workspace replacement failed") }
        return ["": next[""]!]
      }
    }
    let coordinator = NSFileCoordinator()
    if (op == "read" || op == "list"), fm.fileExists(atPath: support.appendingPathComponent("ADHDMaxxSQL").path),
       roots.allSatisfy({ fm.fileExists(atPath: docs.appendingPathComponent($0).path) }) {
      coordinator.coordinate(readingItemAt: docs, options: [], error: &error, byAccessor: access)
    } else {
      coordinator.coordinate(writingItemAt: docs, options: [], error: &error, byAccessor: access)
    }
    if let error { throw error }
    guard let result else { throw fail("io", "Coordination failed") }
    return try result.get()
  }
}
