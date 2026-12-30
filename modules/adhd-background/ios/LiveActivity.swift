import ActivityKit
import ExpoModulesCore

public class AdhdActivityModule: Module {
  public func definition() -> ModuleDefinition {
    Name("AdhdActivity")
    // One activity per mini-app: show starts it or updates it.
    AsyncFunction("show") { (app: String, title: String, text: String, progress: Double?) async throws in
      guard #available(iOS 16.2, *) else { throw NSError(domain: "AdhdActivity", code: 1) }
      let content = ActivityContent(state: MaxxActivity.ContentState(title: title, text: text, progress: progress), staleDate: nil)
      if let current = Activity<MaxxActivity>.activities.first(where: { $0.attributes.app == app && $0.activityState == .active }) {
        await current.update(content)
      } else {
        _ = try Activity.request(attributes: MaxxActivity(app: app), content: content, pushType: nil)
      }
    }
    AsyncFunction("end") { (app: String) async in
      guard #available(iOS 16.2, *) else { return }
      for activity in Activity<MaxxActivity>.activities where activity.attributes.app == app {
        await activity.end(nil, dismissalPolicy: .immediate)
      }
    }
  }
}
