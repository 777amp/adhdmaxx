import Compression
import Foundation
import zlib

private let chunk = 1 << 18
private let maxZipEntries = 10_000
private let maxTotal: Int64 = 1 << 30

/// Plain ZIP (store and deflate). No ZIP64, encryption or symlinks. Data is streamed, never held whole.
enum Zip {
  static func create(from source: URL, to target: URL, job: Job) throws -> Any {
    let fm = FileManager.default
    if fm.fileExists(atPath: target.path) { throw fail("conflict", "The destination already exists") }
    let files = try list(source)
    let total = files.reduce(Int64(0)) { $0 + $1.size }
    if total > maxTotal { throw fail("limit", "More than 1 GB to compress") }
    job.expect(total)

    let temp = fm.temporaryDirectory.appendingPathComponent(UUID().uuidString)
    fm.createFile(atPath: temp.path, contents: nil)
    defer { try? fm.removeItem(at: temp) }
    let out = try FileHandle(forUpdating: temp)
    defer { try? out.close() }

    var central = Data()
    for file in files {
      try job.check()
      let name = Data(file.name.utf8)
      let offset = try out.offset()
      var local = Data()
      local.le32(0x0403_4b50); local.le16(20); local.le16(0x0800); local.le16(8); local.le32(0x0021_0000)
      local.le32(0); local.le32(0); local.le32(0); local.le16(name.count); local.le16(0)
      local.append(name)
      try out.write(contentsOf: local)

      let input = try FileHandle(forReadingFrom: file.url)
      defer { try? input.close() }
      var crc: uLong = 0
      var size: Int64 = 0
      var packed: Int64 = 0
      try pipe(COMPRESSION_STREAM_ENCODE, read: {
        let data = try input.read(upToCount: chunk) ?? Data()
        crc = checksum(crc, data)
        size += Int64(data.count)
        if size > maxTotal { throw fail("limit", "A file grew past 1 GB") }
        try job.advance(data.count)
        return data
      }, write: { data in
        packed += Int64(data.count)
        try out.write(contentsOf: data)
      })
      let end = try out.offset()
      if end > UInt64(UInt32.max - 1) { throw fail("limit", "The archive is too large") }
      var sizes = Data()
      sizes.le32(UInt32(truncatingIfNeeded: crc)); sizes.le32(UInt32(packed)); sizes.le32(UInt32(size))
      try out.seek(toOffset: offset + 14)
      try out.write(contentsOf: sizes)
      try out.seek(toOffset: end)

      central.le32(0x0201_4b50); central.le16(20); central.le16(20); central.le16(0x0800); central.le16(8); central.le32(0x0021_0000)
      central.append(sizes); central.le16(name.count); central.le16(0); central.le16(0); central.le16(0); central.le16(0)
      central.le32(0); central.le32(UInt32(offset)); central.append(name)
    }
    let start = try out.offset()
    var end = Data()
    end.le32(0x0605_4b50); end.le32(0); end.le16(files.count); end.le16(files.count)
    end.le32(UInt32(central.count)); end.le32(UInt32(start)); end.le16(0)
    try out.write(contentsOf: central)
    try out.write(contentsOf: end)
    try out.close()

    // Read the finished archive back before it replaces anything.
    _ = try walk(temp, job: nil) { _, _ in nil }

    var coordination: NSError?
    var result: Result<Void, Error> = .success(())
    NSFileCoordinator().coordinate(writingItemAt: target, options: [], error: &coordination) { url in
      result = Result { try fm.copyItem(at: temp, to: url) }
    }
    if let coordination = coordination { throw coordination }
    try result.get()
    return ["files": files.count, "bytes": total]
  }

  static func extract(_ archive: URL, to target: URL, job: Job) throws -> Any {
    let fm = FileManager.default
    if fm.fileExists(atPath: target.path) { throw fail("conflict", "The destination already exists") }
    // Unpacked next to the destination, then renamed, so a failure leaves nothing behind.
    let staging = target.deletingLastPathComponent().appendingPathComponent(".unzip-\(UUID().uuidString)")
    try fm.createDirectory(at: staging, withIntermediateDirectories: false)
    defer { try? fm.removeItem(at: staging) }
    let done = try walk(archive, job: job) { name, directory in
      let url = staging.appendingPathComponent(name)
      try fm.createDirectory(at: directory ? url : url.deletingLastPathComponent(), withIntermediateDirectories: true)
      if directory { return nil }
      if fm.fileExists(atPath: url.path) || !fm.createFile(atPath: url.path, contents: nil) {
        throw fail("invalid", "Two entries share the name \(name)")
      }
      return try FileHandle(forWritingTo: url)
    }
    var coordination: NSError?
    var result: Result<Void, Error> = .success(())
    NSFileCoordinator().coordinate(writingItemAt: target, options: [], error: &coordination) { url in
      result = Result { try fm.moveItem(at: staging, to: url) }
    }
    if let coordination = coordination { throw coordination }
    try result.get()
    return ["files": done.files, "bytes": done.bytes]
  }

  /// Decodes every entry, checking paths, limits, sizes and CRCs. `open` gives where to write, or nil to only verify.
  private static func walk(_ archive: URL, job: Job?, open: (String, Bool) throws -> FileHandle?) throws -> (files: Int, bytes: Int64) {
    let input = try FileHandle(forReadingFrom: archive)
    defer { try? input.close() }
    let length = try input.seekToEnd()
    let bad = fail("invalid", "Not a supported ZIP archive")
    let tailSize = min(length, 65_557)
    if tailSize < 22 { throw bad }
    try input.seek(toOffset: length - tailSize)
    let tail = [UInt8](try input.read(upToCount: Int(tailSize)) ?? Data())
    var at = tail.count - 22
    while at >= 0, le32(tail, at) != 0x0605_4b50 { at -= 1 }
    if at < 0 { throw bad }
    let count = le16(tail, at + 10)
    let dirSize = le32(tail, at + 12)
    let dirStart = le32(tail, at + 16)
    if count > maxZipEntries { throw fail("limit", "More than \(maxZipEntries) entries") }
    if UInt64(dirStart) + UInt64(dirSize) > length || dirSize > 8_000_000 { throw bad }
    try input.seek(toOffset: UInt64(dirStart))
    let dir = [UInt8](try input.read(upToCount: dirSize) ?? Data())

    var entries: [(name: String, directory: Bool, method: Int, crc: Int, packed: Int, size: Int, offset: Int)] = []
    var p = 0
    var total: Int64 = 0
    for _ in 0..<count {
      if p + 46 > dir.count || le32(dir, p) != 0x0201_4b50 { throw bad }
      let nameLength = le16(dir, p + 28)
      let next = p + 46 + nameLength + le16(dir, p + 30) + le16(dir, p + 32)
      if next > dir.count { throw bad }
      guard var name = String(bytes: dir[(p + 46)..<(p + 46 + nameLength)], encoding: .utf8) else { throw bad }
      let directory = name.hasSuffix("/")
      if directory { name.removeLast() }
      let parts = name.split(separator: "/", omittingEmptySubsequences: false)
      if name.utf8.contains(0) || parts.contains(where: { $0.isEmpty || $0 == "." || $0 == ".." }) {
        throw fail("permission", "The archive has an unsafe path")
      }
      let method = le16(dir, p + 10)
      if le16(dir, p + 8) & 1 != 0 || (method != 0 && method != 8) { throw fail("invalid", "Encrypted or unsupported entry: \(name)") }
      if (le32(dir, p + 38) >> 16) & 0xF000 == 0xA000 { throw fail("permission", "The archive contains a symbolic link") }
      let packed = le32(dir, p + 20), size = le32(dir, p + 24), offset = le32(dir, p + 42)
      if packed == 0xFFFF_FFFF || size == 0xFFFF_FFFF || offset == 0xFFFF_FFFF { throw fail("invalid", "ZIP64 is not supported") }
      total += Int64(size)
      if total > maxTotal { throw fail("limit", "Unpacks to more than 1 GB") }
      entries.append((name, directory, method, le32(dir, p + 16), packed, size, offset))
      p = next
    }
    job?.expect(total)

    var files = 0
    for entry in entries {
      try job?.check()
      let out = try open(entry.name, entry.directory)
      defer { try? out?.close() }
      if entry.directory { continue }
      try input.seek(toOffset: UInt64(entry.offset))
      let header = [UInt8](try input.read(upToCount: 30) ?? Data())
      if header.count < 30 || le32(header, 0) != 0x0403_4b50 { throw bad }
      try input.seek(toOffset: UInt64(entry.offset + 30 + le16(header, 26) + le16(header, 28)))
      var left = entry.packed
      var crc: uLong = 0
      var size = 0
      let source = { () throws -> Data in
        if left == 0 { return Data() }
        let data = try input.read(upToCount: min(left, chunk)) ?? Data()
        if data.isEmpty { throw bad }
        left -= data.count
        return data
      }
      let sink = { (data: Data) throws -> Void in
        size += data.count
        if size > entry.size { throw fail("limit", "An entry is larger than it declares") }
        crc = checksum(crc, data)
        try out?.write(contentsOf: data)
        try job?.advance(data.count)
      }
      if entry.method == 0 {
        while true {
          let data = try source()
          if data.isEmpty { break }
          try sink(data)
        }
      } else {
        try pipe(COMPRESSION_STREAM_DECODE, read: source, write: sink)
      }
      if size != entry.size || Int(crc) != entry.crc { throw fail("invalid", "Damaged entry: \(entry.name)") }
      files += 1
    }
    return (files, total)
  }

  private static func list(_ source: URL) throws -> [(url: URL, name: String, size: Int64)] {
    let keys: Set<URLResourceKey> = [.isDirectoryKey, .isSymbolicLinkKey, .fileSizeKey]
    let first = try source.resourceValues(forKeys: keys)
    if first.isDirectory != true { return [(source, source.lastPathComponent, Int64(first.fileSize ?? 0))] }
    guard let walker = FileManager.default.enumerator(atPath: source.path) else { throw fail("failed", "Cannot list the folder") }
    var files: [(url: URL, name: String, size: Int64)] = []
    while let name = walker.nextObject() as? String {
      let url = source.appendingPathComponent(name)
      let values = try url.resourceValues(forKeys: keys)
      if values.isDirectory == true || values.isSymbolicLink == true { continue }
      if files.count >= maxZipEntries { throw fail("limit", "More than \(maxZipEntries) files") }
      files.append((url, name, Int64(values.fileSize ?? 0)))
    }
    return files
  }
}

/// Raw deflate, which is what Compression calls ZLIB.
private func pipe(_ operation: compression_stream_operation, read: () throws -> Data, write: (Data) throws -> Void) throws {
  let stream = UnsafeMutablePointer<compression_stream>.allocate(capacity: 1)
  defer { stream.deallocate() }
  guard compression_stream_init(stream, operation, COMPRESSION_ZLIB) == COMPRESSION_STATUS_OK else { throw fail("failed", "Compression unavailable") }
  defer { compression_stream_destroy(stream) }
  let source = UnsafeMutablePointer<UInt8>.allocate(capacity: chunk)
  let target = UnsafeMutablePointer<UInt8>.allocate(capacity: chunk)
  defer { source.deallocate(); target.deallocate() }
  stream.pointee.src_size = 0
  var ended = false
  while true {
    if stream.pointee.src_size == 0, !ended {
      let data = try read()
      ended = data.isEmpty
      data.copyBytes(to: source, count: data.count)
      stream.pointee.src_ptr = UnsafePointer(source)
      stream.pointee.src_size = data.count
    }
    stream.pointee.dst_ptr = target
    stream.pointee.dst_size = chunk
    let status = compression_stream_process(stream, ended ? Int32(COMPRESSION_STREAM_FINALIZE.rawValue) : 0)
    let produced = chunk - stream.pointee.dst_size
    if produced > 0 { try write(Data(bytes: target, count: produced)) }
    if status == COMPRESSION_STATUS_END { return }
    if status != COMPRESSION_STATUS_OK || (ended && produced == 0 && stream.pointee.src_size == 0) {
      throw fail("invalid", "Damaged compressed data")
    }
  }
}

private func checksum(_ crc: uLong, _ data: Data) -> uLong {
  data.withUnsafeBytes { crc32(crc, $0.bindMemory(to: Bytef.self).baseAddress, uInt(data.count)) }
}
private func le16(_ b: [UInt8], _ at: Int) -> Int { Int(b[at]) | Int(b[at + 1]) << 8 }
private func le32(_ b: [UInt8], _ at: Int) -> Int { le16(b, at) | le16(b, at + 2) << 16 }
private extension Data {
  mutating func le16(_ v: Int) { append(contentsOf: [UInt8(v & 0xFF), UInt8((v >> 8) & 0xFF)]) }
  mutating func le32(_ v: UInt32) { le16(Int(v & 0xFFFF)); le16(Int(v >> 16)) }
}
