// swift-tools-version: 5.9
import PackageDescription

let package = Package(
  name: "NativeDiagnostics",
  platforms: [.iOS("16.4")],
  products: [.library(name: "NativeDiagnostics", targets: ["NativeDiagnostics"])],
  targets: [
    .target(name: "NativeDiagnostics", path: "Sources", swiftSettings: [.define("ADHD_DIAGNOSTICS")]),
    .testTarget(name: "NativeDiagnosticsTests", dependencies: ["NativeDiagnostics"], path: "Tests")
  ]
)
