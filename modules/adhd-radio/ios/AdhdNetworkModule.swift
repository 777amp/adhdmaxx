// N-D02: connectivity now, and Bonjour discovery on the local network. Types must also be in NSBonjourServices.
import Foundation
import ExpoModulesCore
import Network

public class AdhdNetworkModule: Module {
  private var searches: [UUID: Discovery] = [:]

  public func definition() -> ModuleDefinition {
    Name("AdhdNetwork")

    AsyncFunction("status") { (promise: Promise) in
      let monitor = NWPathMonitor()
      var answered = false
      monitor.pathUpdateHandler = { path in
        if answered { return }
        answered = true
        let online = path.status == .satisfied
        var type = "none"
        if online {
          if path.usesInterfaceType(.wifi) {
            type = "wifi"
          } else if path.usesInterfaceType(.cellular) {
            type = "cellular"
          } else if path.usesInterfaceType(.wiredEthernet) {
            type = "wired"
          } else {
            type = "other"
          }
        }
        promise.resolve(["online": online, "type": type, "expensive": path.isExpensive, "constrained": path.isConstrained] as [String: Any])
        monitor.cancel()
      }
      monitor.start(queue: DispatchQueue(label: "adhd.network"))
    }

    // NetService needs a run loop: everything here stays on the main queue.
    AsyncFunction("discover") { (type: String, seconds: Double, promise: Promise) in
      let id = UUID()
      let search = Discovery(promise) { self.searches[id] = nil }
      self.searches[id] = search
      search.start(type, seconds)
    }.runOnQueue(.main)
  }
}

private final class Discovery: NSObject, NetServiceBrowserDelegate, NetServiceDelegate {
  private let browser = NetServiceBrowser()
  private var services: [NetService] = []
  private var promise: Promise?
  private let done: () -> Void

  init(_ promise: Promise, _ done: @escaping () -> Void) {
    self.promise = promise
    self.done = done
  }

  func start(_ type: String, _ seconds: Double) {
    browser.delegate = self
    browser.searchForServices(ofType: type + ".", inDomain: "local.")
    DispatchQueue.main.asyncAfter(deadline: .now() + seconds) { self.finish() }
  }

  private func finish() {
    guard let promise else { return }
    self.promise = nil
    let found: [[String: Any]] = services.prefix(100).map { service in
      var item: [String: Any] = ["name": service.name]
      if let host = service.hostName, service.port > 0 {
        item["host"] = host.hasSuffix(".") ? String(host.dropLast()) : host
        item["port"] = service.port
      }
      return item
    }
    stop()
    promise.resolve(found)
  }

  private func stop() {
    browser.stop()
    services.forEach { $0.stop() }
    done()
  }

  func netServiceBrowser(_ browser: NetServiceBrowser, didFind service: NetService, moreComing: Bool) {
    if services.count >= 100 { return }
    services.append(service)
    service.delegate = self
    service.resolve(withTimeout: 3)
  }

  func netServiceBrowser(_ browser: NetServiceBrowser, didNotSearch errorDict: [String: NSNumber]) {
    guard let promise else { return }
    self.promise = nil
    let code = errorDict[NetService.errorCode]?.intValue ?? 0
    stop()
    // -72008 is the policy refusal iOS gives when Local Network is off.
    if code == -72008 {
      promise.reject("permission", "Local network access is off. Allow it for ADHDMaxx in iOS Settings.")
    } else {
      promise.reject("network", "Search failed (\(code))")
    }
  }
}
