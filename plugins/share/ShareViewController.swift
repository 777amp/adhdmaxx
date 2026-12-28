import UIKit
import UniformTypeIdentifiers

/// S67 test: takes one text or web address and opens the app with it in the URL. No App Group.
final class ShareViewController: UIViewController {
  private let label = UILabel()
  private var started = false

  override func viewDidLoad() {
    super.viewDidLoad()
    view.backgroundColor = .systemBackground
    label.numberOfLines = 0
    label.textAlignment = .center
    label.text = "Sending to ADHDMaxx…"
    let close = UIButton(type: .system, primaryAction: UIAction(title: "Close") { [weak self] _ in self?.finish() })
    let stack = UIStackView(arrangedSubviews: [label, close])
    stack.axis = .vertical
    stack.spacing = 24
    stack.translatesAutoresizingMaskIntoConstraints = false
    view.addSubview(stack)
    NSLayoutConstraint.activate([
      stack.centerYAnchor.constraint(equalTo: view.centerYAnchor),
      stack.leadingAnchor.constraint(equalTo: view.layoutMarginsGuide.leadingAnchor),
      stack.trailingAnchor.constraint(equalTo: view.layoutMarginsGuide.trailingAnchor),
    ])
  }

  override func viewDidAppear(_ animated: Bool) {
    super.viewDidAppear(animated)
    guard !started else { return }
    started = true
    let providers = (extensionContext?.inputItems as? [NSExtensionItem])?.flatMap { $0.attachments ?? [] } ?? []
    for type in [UTType.url.identifier, UTType.plainText.identifier] {
      guard let provider = providers.first(where: { $0.hasItemConformingToTypeIdentifier(type) }) else { continue }
      provider.loadItem(forTypeIdentifier: type, options: nil) { [weak self] value, _ in
        let text = (value as? String) ?? (value as? URL)?.absoluteString
        DispatchQueue.main.async { self?.send(text) }
      }
      return
    }
    send(nil)
  }

  private func send(_ text: String?) {
    guard let text, !text.isEmpty else {
      label.text = "No text was received."
      return
    }
    var link = URLComponents()
    link.scheme = "adhdmaxx"
    link.host = "share"
    // Same cap as LINK_INPUT_MAX in src/links.ts, counted the way JavaScript counts.
    link.queryItems = [URLQueryItem(name: "text", value: String(decoding: text.utf16.prefix(2000), as: UTF16.self))]
    // UIApplication.open is closed to extensions at compile time, so it is called by name.
    // Fine when sideloaded, not for the App Store.
    let selector = NSSelectorFromString("openURL:options:completionHandler:")
    var responder: UIResponder? = self
    while let current = responder, !(current is UIApplication) { responder = current.next }
    guard let url = link.url, let application = responder, application.responds(to: selector) else {
      label.text = "Text received, but ADHDMaxx cannot be opened from here."
      return
    }
    typealias Completion = @convention(block) (Bool) -> Void
    typealias Open = @convention(c) (AnyObject, Selector, NSURL, NSDictionary, Completion) -> Void
    let completion: Completion = { [weak self] opened in
      if opened { self?.finish() } else { self?.label.text = "Text received, but ADHDMaxx did not open." }
    }
    unsafeBitCast(application.method(for: selector), to: Open.self)(application, selector, url as NSURL, NSDictionary(), completion)
  }

  private func finish() {
    extensionContext?.completeRequest(returningItems: nil)
  }
}
