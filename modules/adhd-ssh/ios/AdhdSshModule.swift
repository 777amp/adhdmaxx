// N-D03: the SSH work is in Rust (../rust). JSON in, JSON out.
import Foundation
import ExpoModulesCore

public class AdhdSshModule: Module {
  private let queue = DispatchQueue(label: "adhd.ssh", attributes: .concurrent)

  // Serial: two git operations never touch one repository at once.
  private let gitQueue = DispatchQueue(label: "adhd.git")

  public func definition() -> ModuleDefinition {
    Name("AdhdSsh")

    AsyncFunction("git") { (request: String, promise: Promise) in
      self.gitQueue.async {
        do {
          let support = try FileManager.default.url(for: .applicationSupportDirectory, in: .userDomainMask, appropriateFor: nil, create: true)
          let base = support.appendingPathComponent("adhd-git", isDirectory: true).path
          guard let reply = base.withCString({ b in request.withCString({ adhd_git_run(b, $0) }) }) else {
            promise.reject("failed", "Git returned nothing")
            return
          }
          defer { adhd_ssh_free(reply) }
          promise.resolve(String(cString: reply))
        } catch {
          promise.reject("failed", error.localizedDescription)
        }
      }
    }

    AsyncFunction("run") { (request: String, promise: Promise) in
      self.queue.async {
        guard let reply = request.withCString({ adhd_ssh_run($0) }) else {
          promise.reject("failed", "SSH returned nothing")
          return
        }
        defer { adhd_ssh_free(reply) }
        promise.resolve(String(cString: reply))
      }
    }
  }
}
