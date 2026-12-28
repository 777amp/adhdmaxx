import CryptoKit
import Foundation

private func bytes(_ args: [String: String], _ name: String) throws -> Data {
  guard let data = Data(base64Encoded: args[name] ?? "") else { throw fail("invalid", "Bad base64 in \(name)") }
  return data
}

private func hex<S: Sequence>(_ digest: S) -> String where S.Element == UInt8 {
  digest.map { String(format: "%02x", $0) }.joined()
}

private func digest<H: HashFunction>(_: H.Type, _ data: Data, key: Data?) -> String {
  guard let key = key else { return hex(H.hash(data: data)) }
  return hex(HMAC<H>.authenticationCode(for: data, using: SymmetricKey(data: key)))
}

private func aesKey(_ args: [String: String]) throws -> SymmetricKey {
  let key = try bytes(args, "key")
  if key.count != 32 { throw fail("invalid", "The key is 32 bytes, as base64") }
  return SymmetricKey(data: key)
}

/// Short CryptoKit operations. Hashes come back as hex, everything else as base64.
func cryptoOp(_ op: String, _ args: [String: String]) throws -> String {
  switch op {
  case "hash", "hmac":
    let data = try bytes(args, "data")
    let key = op == "hmac" ? try bytes(args, "key") : nil
    switch args["algorithm"] {
    case "sha256": return digest(SHA256.self, data, key: key)
    case "sha384": return digest(SHA384.self, data, key: key)
    case "sha512": return digest(SHA512.self, data, key: key)
    default: throw fail("invalid", "Unknown algorithm")
    }
  case "encrypt":
    let sealed = try AES.GCM.seal(try bytes(args, "data"), using: try aesKey(args))
    guard let combined = sealed.combined else { throw fail("failed", "Encryption failed") }
    return combined.base64EncodedString()
  case "decrypt":
    let key = try aesKey(args)
    let data = try bytes(args, "data")
    do {
      return try AES.GCM.open(try AES.GCM.SealedBox(combined: data), using: key).base64EncodedString()
    } catch {
      throw fail("invalid", "Wrong key or damaged data")
    }
  case "random":
    var random = SystemRandomNumberGenerator()
    let count = min(max(Int(args["length"] ?? "") ?? 0, 1), 1024)
    return Data((0..<count).map { _ in UInt8.random(in: .min ... .max, using: &random) }).base64EncodedString()
  default:
    throw fail("invalid", "Unknown operation")
  }
}

/// PBKDF2-HMAC-SHA256, written out so it can report progress and be cancelled.
func pbkdf2(password: String, salt: Data, iterations: Int, length: Int, job: Job) throws -> Any {
  let key = SymmetricKey(data: Data(password.utf8))
  let blocks = (length + 31) / 32
  job.expect(Int64(iterations * blocks))
  var out = Data()
  for block in 1...blocks {
    var first = salt
    withUnsafeBytes(of: UInt32(block).bigEndian) { first.append(contentsOf: $0) }
    var u = Array(HMAC<SHA256>.authenticationCode(for: first, using: key))
    var t = u
    var pending = 1
    for _ in 1..<max(iterations, 1) {
      u = Array(HMAC<SHA256>.authenticationCode(for: u, using: key))
      for i in 0..<32 { t[i] ^= u[i] }
      pending += 1
      if pending == 1000 {
        try job.advance(pending)
        pending = 0
      }
    }
    try job.advance(pending)
    out.append(contentsOf: t)
  }
  return ["key": out.prefix(length).base64EncodedString()]
}
