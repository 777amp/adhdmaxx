// S67a: indexes mini-apps that have Allow links on. A tap is handed to JS as an app id.
import CoreSpotlight
import UIKit
import Expo
import ExpoModulesCore
import UniformTypeIdentifiers

private let domain = "apps"
private let opened = Notification.Name("adhd.spotlight.opened")
private var waiting: String?

public class AdhdSpotlightModule: Module {
  private var observer: NSObjectProtocol?

  public func definition() -> ModuleDefinition {
    Name("AdhdSpotlight")
    Events("onOpen")
    OnStartObserving {
      self.observer = NotificationCenter.default.addObserver(forName: opened, object: nil, queue: .main) { [weak self] _ in
        self?.sendEvent("onOpen", [:])
      }
    }
    OnStopObserving {
      if let observer = self.observer { NotificationCenter.default.removeObserver(observer) }
    }
    Function("take") { () -> String? in
      defer { waiting = nil }
      return waiting
    }
    AsyncFunction("index") { (apps: [[String: String]], promise: Promise) in
      let items = apps.compactMap { app -> CSSearchableItem? in
        guard let id = app["id"], let name = app["name"] else { return nil }
        let attributes = CSSearchableItemAttributeSet(contentType: .item)
        attributes.title = name
        attributes.contentDescription = "ADHDMaxx mini-app"
        return CSSearchableItem(uniqueIdentifier: id, domainIdentifier: domain, attributeSet: attributes)
      }
      let index = CSSearchableIndex.default()
      // Replace everything, so removed or switched-off apps disappear.
      index.deleteSearchableItems(withDomainIdentifiers: [domain]) { error in
        if let error { return promise.reject("spotlight", error.localizedDescription) }
        index.indexSearchableItems(items) { error in
          if let error { return promise.reject("spotlight", error.localizedDescription) }
          promise.resolve(nil)
        }
      }
    }
  }
}

public class SpotlightAppDelegateSubscriber: ExpoAppDelegateSubscriber {
  public func application(_ application: UIApplication, continue userActivity: NSUserActivity, restorationHandler: @escaping ([UIUserActivityRestoring]?) -> Void) -> Bool {
    guard userActivity.activityType == CSSearchableItemActionType,
      let id = userActivity.userInfo?[CSSearchableItemActivityIdentifier] as? String
    else { return false }
    waiting = id
    NotificationCenter.default.post(name: opened, object: nil)
    return true
  }
}
