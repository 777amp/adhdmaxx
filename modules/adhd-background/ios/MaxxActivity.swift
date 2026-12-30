// Shared by the app and the widget extension (the config plugin copies it). Keep it dependency-free.
import ActivityKit

@available(iOS 16.2, *)
struct MaxxActivity: ActivityAttributes {
  struct ContentState: Codable, Hashable {
    var title: String
    var text: String
    var progress: Double?
  }
  var app: String
}
