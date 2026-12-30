// S67b: launcher widget and Live Activity. No App Group, so the widget is set up by pasting an app's link.
import ActivityKit
import AppIntents
import SwiftUI
import WidgetKit

struct LaunchIntent: WidgetConfigurationIntent {
  static var title: LocalizedStringResource = "Open a mini-app"
  @Parameter(title: "Title") var name: String?
  @Parameter(title: "App link") var link: String?
}

struct LaunchEntry: TimelineEntry {
  let date: Date
  let intent: LaunchIntent
}

struct LaunchProvider: AppIntentTimelineProvider {
  func placeholder(in context: Context) -> LaunchEntry { LaunchEntry(date: .now, intent: LaunchIntent()) }
  func snapshot(for configuration: LaunchIntent, in context: Context) async -> LaunchEntry { LaunchEntry(date: .now, intent: configuration) }
  func timeline(for configuration: LaunchIntent, in context: Context) async -> Timeline<LaunchEntry> {
    Timeline(entries: [LaunchEntry(date: .now, intent: configuration)], policy: .never)
  }
}

struct LaunchWidget: Widget {
  var body: some WidgetConfiguration {
    AppIntentConfiguration(kind: "launch", intent: LaunchIntent.self, provider: LaunchProvider()) { entry in
      VStack(spacing: 6) {
        Image(systemName: "bolt.fill").font(.title)
        Text(entry.intent.name ?? "ADHDMaxx").font(.headline).lineLimit(2)
      }
      .containerBackground(.fill.tertiary, for: .widget)
      .widgetURL(entry.intent.link.flatMap { URL(string: $0) })
    }
    .configurationDisplayName("Mini-app")
    .description("Opens a mini-app. Paste its link in the widget's settings.")
    .supportedFamilies([.systemSmall, .accessoryCircular, .accessoryRectangular])
  }
}

struct ActivityBody: View {
  let state: MaxxActivity.ContentState
  var body: some View {
    VStack(alignment: .leading, spacing: 6) {
      Text(state.title).font(.headline).lineLimit(1)
      Text(state.text).font(.subheadline).lineLimit(2)
      if let progress = state.progress { ProgressView(value: progress) }
    }
  }
}

struct MaxxLiveActivity: Widget {
  var body: some WidgetConfiguration {
    ActivityConfiguration(for: MaxxActivity.self) { context in
      ActivityBody(state: context.state).padding()
    } dynamicIsland: { context in
      DynamicIsland {
        DynamicIslandExpandedRegion(.bottom) { ActivityBody(state: context.state) }
      } compactLeading: {
        Image(systemName: "bolt.fill")
      } compactTrailing: {
        Text(context.state.progress.map { "\(Int($0 * 100))%" } ?? "")
      } minimal: {
        Image(systemName: "bolt.fill")
      }
    }
  }
}

@main
struct MaxxWidgets: WidgetBundle {
  var body: some Widget {
    LaunchWidget()
    MaxxLiveActivity()
  }
}
