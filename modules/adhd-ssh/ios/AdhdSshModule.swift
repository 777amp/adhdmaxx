// N-D03: the SSH work is in Rust (../rust). JSON in, JSON out.
import ExpoModulesCore

public class AdhdSshModule: Module {
  private let queue = DispatchQueue(label: "adhd.ssh", attributes: .concurrent)

  public func definition() -> ModuleDefinition {
    Name("AdhdSsh")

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
