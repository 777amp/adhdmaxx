#if !ADHD_DIAGNOSTICS
import ExpoModulesCore
#endif
import UIKit

typealias InteractionData = [String:Any]

#if !ADHD_DIAGNOSTICS
final class InteractionView: ExpoView {
  let onInteraction = EventDispatcher()
  private var content: UIView?
  private var identity = ""
  func update(_ config:String) {
    guard let data = try? JSONSerialization.jsonObject(with:Data(config.utf8)) as? InteractionData,
          let scope = data["scope"] as? String,let mode = data["mode"] as? String else { return }
    let key = scope + ":" + mode
    if key != identity {
      content?.removeFromSuperview()
      identity = key
      let send: (InteractionData)->Void = { [weak self] event in
        guard let self, self.identity == key, self.window != nil,
              let bytes = try? JSONSerialization.data(withJSONObject:event),
              let json = String(data:bytes,encoding:.utf8) else { return }
        self.onInteraction(["json":json])
      }
      let child:UIView
      if mode == "rich" {
        let text = RichEditor(frame:.zero,textContainer:nil)
        text.setup(send)
        child = text
      } else {
        let tile = TransferTile(frame:.zero)
        tile.setup(send)
        child = tile
      }
      child.frame = bounds
      child.autoresizingMask = [.flexibleWidth,.flexibleHeight]
      addSubview(child)
      content = child
    }
    (content as? RichEditor)?.configure(data)
    (content as? TransferTile)?.configure(data)
  }
  override func layoutSubviews() {
    super.layoutSubviews()
    content?.frame = bounds
  }
}
#endif
