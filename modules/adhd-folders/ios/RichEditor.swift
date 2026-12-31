import UIKit

private typealias Attributes = [NSAttributedString.Key:Any]

private func rgb(_ hex:String)->UIColor? {
  guard hex.hasPrefix("#"),hex.count == 7,let value = Int(hex.dropFirst(),radix:16) else { return nil }
  return UIColor(red:CGFloat(value >> 16)/255,green:CGFloat(value >> 8 & 255)/255,blue:CGFloat(value & 255)/255,alpha:1)
}
private func hexColor(_ color:UIColor)->String? {
  var r:CGFloat = 0,g:CGFloat = 0,b:CGFloat = 0,a:CGFloat = 0
  guard color.getRed(&r,green:&g,blue:&b,alpha:&a),a>0 else { return nil }
  return String(format:"#%02X%02X%02X",Int(round(r*255)),Int(round(g*255)),Int(round(b*255)))
}
private let headingKey = NSAttributedString.Key("ADHDMaxxHeading")
private let alignments:[String:NSTextAlignment] = ["left":.left,"center":.center,"right":.right,"justified":.justified]
private func attrs(_ run:InteractionData)->Attributes {
  let level = run["heading"] as? Int ?? 0
  let standard:[CGFloat] = [17,30,24,20]
  let size = (run["size"] as? NSNumber).map { CGFloat($0.doubleValue) } ?? standard[min(3,max(0,level))]
  let base = UIFont.systemFont(ofSize:min(96,max(8,size)))
  var traits = UIFontDescriptor.SymbolicTraits()
  if run["bold"] as? Bool == true { traits.insert(.traitBold) }
  if run["italic"] as? Bool == true { traits.insert(.traitItalic) }
  let font = base.fontDescriptor.withSymbolicTraits(traits).map { UIFont(descriptor:$0,size:base.pointSize) } ?? base
  let p = NSMutableParagraphStyle()
  p.alignment = alignments[run["align"] as? String ?? "left"] ?? .left
  var out:Attributes = [.font:font,.foregroundColor:UIColor.label,.paragraphStyle:p]
  if level>0 { out[headingKey] = level }
  if run["underline"] as? Bool == true { out[.underlineStyle] = 1 }
  if run["strike"] as? Bool == true { out[.strikethroughStyle] = 1 }
  if let color = run["color"] as? String,let ink = rgb(color) { out[.foregroundColor] = ink }
  if let bg = run["background"] as? String,let ink = rgb(bg) { out[.backgroundColor] = ink }
  if let link = run["link"] as? String, let url = URL(string:link),["https","http"].contains(url.scheme?.lowercased() ?? "") { out[.link] = url }
  return out
}
private func style(_ a:Attributes)->InteractionData {
  var r:InteractionData = [:]
  if let f = a[.font] as? UIFont {
    r["size"] = f.pointSize
    if f.fontDescriptor.symbolicTraits.contains(.traitBold) { r["bold"] = true }
    if f.fontDescriptor.symbolicTraits.contains(.traitItalic) { r["italic"] = true }
  }
  if let p = a[.paragraphStyle] as? NSParagraphStyle { r["align"] = alignments.first(where:{$0.value==p.alignment})?.key ?? "left" }
  if (a[.underlineStyle] as? Int ?? 0) != 0 { r["underline"] = true }
  if (a[.strikethroughStyle] as? Int ?? 0) != 0 { r["strike"] = true }
  if let level = a[headingKey] as? Int { r["heading"] = level }
  if let ink = a[.foregroundColor] as? UIColor,!ink.isEqual(UIColor.label) { r["color"] = hexColor(ink) }
  if let ink = a[.backgroundColor] as? UIColor { r["background"] = hexColor(ink) }
  if let url = a[.link] as? URL { r["link"] = url.absoluteString }
  return r
}

final class RichEditor:UITextView,UITextViewDelegate {
  private var emit: (InteractionData)->Void = {_ in}
  private var version:Int?
  private var lastCommand:Int?
  private var clipboard = false
  private var internalEdit = false
  private var pending:DispatchWorkItem?
  private var selectionQueued = false
  private var selection:InteractionData { ["start":selectedRange.location,"length":selectedRange.length] }
  func setup(_ send:@escaping (InteractionData)->Void) {
    emit = send
    delegate = self
    backgroundColor = .secondarySystemBackground
    layer.cornerRadius = 12
    textContainerInset = UIEdgeInsets(top:12,left:10,bottom:12,right:10)
    keyboardDismissMode = .interactive
    allowsEditingTextAttributes = false
    // Only the explicit transfer nodes accept providers.
    textDragInteraction?.isEnabled = false
    for item in interactions where item is UIDropInteraction { removeInteraction(item) }
    let bar = UIScrollView(frame:CGRect(x:0,y:0,width:350,height:46))
    bar.backgroundColor = .secondarySystemBackground
    let controls:[(String,String,Any?)] = [
      ("Bold","bold",nil),("Italic","italic",nil),("Underline","underline",nil),("Strike","strike",nil),
      ("H1","heading",1),("H2","heading",2),("H3","heading",3),("Bullet","bullet",nil),("Number","number",nil),
      ("Left","align","left"),("Center","align","center"),("Right","align","right"),("Justify","align","justified"),
      ("Small","size",13),("Body","size",17),("Large","size",24),("Blue","color","#3579E6"),("Highlight","background","#FFE483"),
      ("Link","linkPrompt",nil),("Unlink","unlink",nil),("Clear","clear",nil),("Undo","undo",nil),("Redo","redo",nil),("Done","blur",nil)
    ]
    var x:CGFloat = 4
    for (label,action,value) in controls {
      let button = UIButton(type:.system)
      button.setTitle(label,for:.normal)
      button.accessibilityLabel = label
      button.sizeToFit()
      button.frame = CGRect(x:x,y:1,width:max(44,button.bounds.width+22),height:44)
      button.addAction(UIAction { [weak self] _ in self?.performEdit(action,value) },for:.touchUpInside)
      bar.addSubview(button)
      x = button.frame.maxX
    }
    bar.contentSize = CGSize(width:x+4,height:46)
    inputAccessoryView = bar
  }
  override func canPerformAction(_ action:Selector,withSender sender:Any?) -> Bool {
    if !clipboard && [#selector(copy(_:)),#selector(cut(_:)),#selector(paste(_:))].contains(action) { return false }
    return super.canPerformAction(action,withSender:sender)
  }
  override func copy(_ sender:Any?) { if clipboard { super.copy(sender) } }
  override func cut(_ sender:Any?) { if clipboard { super.cut(sender) } }
  override func paste(_ sender:Any?) {
    guard clipboard,let value = UIPasteboard.general.string else { return }
    if textStorage.length-selectedRange.length+value.utf16.count <= 50000 { insertText(value) }
    else { error("Paste exceeds editor limit") }
  }
  func configure(_ data:InteractionData) {
    clipboard = data["clipboard"] as? Bool ?? false
    accessibilityLabel = data["label"] as? String ?? "Rich text"
    let revision = data["revision"] as? Int ?? 0
    if version != revision {
      version = revision
      pending?.cancel()
      internalEdit = true
      let out = NSMutableAttributedString(string:"")
      for run in data["runs"] as? [InteractionData] ?? [] {
        out.append(NSAttributedString(string:run["text"] as? String ?? "",attributes:attrs(run)))
      }
      attributedText = out
      selectedRange = NSRange(location:0,length:0)
      if out.length == 0 { typingAttributes = attrs([:]) }
      undoManager?.removeAllActions(withTarget:self)
      internalEdit = false
    }
    if let command = data["command"] as? InteractionData,let id = command["id"] as? Int,id != lastCommand,
       let action = command["action"] as? String {
      lastCommand = id
      DispatchQueue.main.async { [weak self] in
        guard self?.lastCommand == id,self?.version == revision,self?.window != nil else { return }
        self?.performEdit(action,command["selection"] ?? command["value"])
      }
    }
  }
  private func error(_ message:String){ emit(["phase":"error","message":message]) }
  private func publish(){
    pending?.cancel()
    guard markedTextRange == nil else { return }
    var runs = [InteractionData]()
    let string = textStorage.string as NSString
    textStorage.enumerateAttributes(in:NSRange(location:0,length:string.length),options:[]) { a,range,stop in
      var run = style(a)
      run["text"] = string.substring(with:range)
      runs.append(run)
      if runs.count>2048 { stop.pointee = true }
    }
    if runs.count>2048 { error("Too many style runs. Undo or clear formatting."); return }
    emit(["phase":"change","runs":runs,"selection":selection])
  }
  override func didMoveToWindow() {
    super.didMoveToWindow()
    if window == nil {
      pending?.cancel()
      pending = nil
    }
  }
  func textViewDidChange(_ textView:UITextView) {
    guard !internalEdit else { return }
    pending?.cancel()
    let work = DispatchWorkItem { [weak self] in self?.publish() }
    pending = work
    DispatchQueue.main.asyncAfter(deadline:.now()+0.075,execute:work)
  }
  func textViewDidEndEditing(_ textView:UITextView){ publish() }
  func textViewDidChangeSelection(_ textView:UITextView) {
    guard !internalEdit,!selectionQueued,markedTextRange == nil else {return}
    selectionQueued = true
    let revision = version
    DispatchQueue.main.asyncAfter(deadline:.now()+0.065) { [weak self] in
      guard let self else {return}
      self.selectionQueued = false
      if self.version == revision && self.window != nil && self.markedTextRange == nil && self.selectedRange.location <= self.textStorage.length {
        self.emit(["phase":"selection","selection":self.selection])
      }
    }
  }
  func textView(_ textView:UITextView,shouldChangeTextIn range:NSRange,replacementText text:String)->Bool {
    textStorage.length-range.length+text.utf16.count <= 50000
  }
  private func swap(_ range:NSRange,_ replacement:NSAttributedString,_ after:NSRange){
    guard range.location <= textStorage.length,range.length <= textStorage.length-range.location else {return}
    let before = selectedRange
    let saved = textStorage.attributedSubstring(from:range)
    let inverse = NSRange(location:range.location,length:replacement.length)
    undoManager?.registerUndo(withTarget:self) { target in target.swap(inverse,saved,before) }
    internalEdit = true
    textStorage.replaceCharacters(in:range,with:replacement)
    selectedRange = after
    internalEdit = false
    publish()
  }
  private func linkPrompt(){
    var responder:UIResponder? = self
    while let current = responder, !(current is UIViewController) { responder = current.next }
    guard let vc = responder as? UIViewController,vc.presentedViewController == nil else { return }
    let alert = UIAlertController(title:"Link",message:"Enter an HTTP or HTTPS URL",preferredStyle:.alert)
    alert.addTextField { $0.keyboardType = .URL; $0.placeholder = "https://" }
    alert.addAction(UIAlertAction(title:"Cancel",style:.cancel))
    let revision = version
    alert.addAction(UIAlertAction(title:"Apply",style:.default) { [weak self,weak alert] _ in
      guard let self, self.window != nil, self.version == revision else { return }
      self.performEdit("link",alert?.textFields?.first?.text)
    })
    vc.present(alert,animated:true)
  }
  private func performEdit(_ action:String,_ value:Any?){
    guard markedTextRange == nil else { return }
    let selected = selectedRange
    let string = textStorage.string as NSString
    guard selected.location <= string.length,selected.length <= string.length-selected.location else { return }
    switch action {
    case "focus": becomeFirstResponder(); return
    case "blur": resignFirstResponder(); return
    case "undo": undoManager?.undo(); publish(); return
    case "redo": undoManager?.redo(); publish(); return
    case "copy","cut","paste":
      guard clipboard else { error("Allow clipboard first");return }
      if action=="copy" {copy(nil)} else if action=="cut" {cut(nil)} else {paste(nil)}
      return
    case "select":
      guard let v = value as? [String:Int],let start = v["start"],let length = v["length"],
            start>=0,length>=0,start<=string.length,length<=string.length-start else {error("Selection outside text");return}
      let range = NSRange(location:start,length:length)
      guard Range(range,in:textStorage.string) != nil else { error("Selection splits a character");return }
      selectedRange = range
      scrollRangeToVisible(range)
      return
    case "linkPrompt": linkPrompt();return
    case "link":
      guard let input = value as? String,input.utf16.count<=2048,let url = URL(string:input),url.absoluteString.utf16.count<=2048,url.host != nil,["http","https"].contains(url.scheme?.lowercased() ?? "") else {error("Invalid web link");return}
    default:break
    }
    let paragraph = string.paragraphRange(for:selected)
    if action=="bullet" || action=="number" {
      let replacement = NSMutableAttributedString(attributedString:textStorage.attributedSubstring(from:paragraph))
      let text = replacement.string as NSString
      var starts = [0]
      for i in 0..<text.length where text.character(at:i)==10 && i+1<text.length { starts.append(i+1) }
      guard starts.count<=500 else {error("Select fewer paragraphs");return}
      let pattern = action=="bullet" ? "^• " : "^[0-9]+[.] "
      for (i,start) in starts.enumerated().reversed() {
        let match = text.range(of:pattern,options:.regularExpression,range:NSRange(location:start,length:text.length-start))
        if match.location==start { replacement.deleteCharacters(in:match) }
        else {
          let a = start<replacement.length ? replacement.attributes(at:start,effectiveRange:nil) : typingAttributes
          replacement.insert(NSAttributedString(string:action=="bullet" ? "• " : "\(i+1). ",attributes:a),at:start)
        }
      }
      guard string.length-paragraph.length+replacement.length<=50000 else {error("List too long");return}
      swap(paragraph,replacement,NSRange(location:paragraph.location,length:replacement.length))
      return
    }
    let range = ["align","heading"].contains(action) ? paragraph : selected
    let initial = range.length>0 ? textStorage.attributes(at:range.location,effectiveRange:nil) : typingAttributes
    let enabled = !(style(initial)[action] as? Bool ?? false)
    func changed(_ old:Attributes)->Attributes {
      var run = style(old)
      switch action {
      case "clear":run = [:]
      case "bold","italic","underline","strike":run[action] = enabled
      case "unlink":run.removeValue(forKey:"link")
      case "heading":run["heading"] = value;run["bold"] = true;run["size"] = nil
      case "size":run["size"] = value;run["heading"] = nil
      default:run[action] = value
      }
      return attrs(run)
    }
    if range.length==0 {typingAttributes = changed(initial);return}
    let source = textStorage.attributedSubstring(from:range)
    let updated = NSMutableAttributedString(attributedString:source)
    source.enumerateAttributes(in:NSRange(location:0,length:source.length),options:[]) { a,r,_ in updated.setAttributes(changed(a),range:r) }
    swap(range,updated,selected)
  }
}
