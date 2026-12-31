import ExpoModulesCore
import Foundation

// The keys and notification names are shared with plugins/shortcuts/ScriptIntents.swift.
private let prefix = "adhdmaxx.shortcuts."

public class AdhdShortcutsModule: Module {
  private var observers: [NSObjectProtocol] = []

  public func definition() -> ModuleDefinition {
    Name("AdhdShortcuts")
    Events("onRequest", "onCancel")

    Function("setScripts") { (scripts: [[String: String]]) in
      UserDefaults.standard.set(scripts, forKey: prefix + "scripts")
    }

    Function("setHeadless") { (scripts: [[String: String]]) in
      UserDefaults.standard.set(scripts, forKey: prefix + "headless")
    }

    // The waiting request, handed out once.
    Function("take") { () -> [String: String]? in
      let store = UserDefaults.standard
      let request = store.dictionary(forKey: prefix + "pending") as? [String: String]
      store.removeObject(forKey: prefix + "pending")
      return request
    }

    Function("finish") { (token: String, output: String?, error: String?) in
      let store = UserDefaults.standard
      // An answer nobody is waiting for is dropped.
      guard store.string(forKey: prefix + "active") == token else { return }
      var result: [String: String] = [:]
      if let error { result["error"] = error } else { result["output"] = output ?? "" }
      store.set(result, forKey: prefix + "result." + token)
    }

    OnStartObserving {
      self.observers = [("requested", "onRequest"), ("cancelled", "onCancel")].map { name, event in
        NotificationCenter.default.addObserver(forName: Notification.Name(prefix + name), object: nil, queue: .main) { [weak self] note in
          self?.sendEvent(event, ["token": note.object as? String ?? ""])
        }
      }
    }

    OnStopObserving {
      self.observers.forEach { NotificationCenter.default.removeObserver($0) }
      self.observers = []
    }
  }
}
