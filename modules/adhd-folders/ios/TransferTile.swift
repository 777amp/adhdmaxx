import UIKit
import UniformTypeIdentifiers

private final class LocalTransfer {
  let scope, board, source: String
  let generation:UUID
  let payload:InteractionData
  weak var origin:TransferTile?
  @MainActor
  init(_ origin:TransferTile,_ scope:String,_ board:String,_ source:String,_ payload:InteractionData) {
    self.generation = origin.token
    self.origin = origin
    self.scope = scope
    self.board = board
    self.source = source
    self.payload = payload
  }
}

final class TransferTile:UIView,UIDragInteractionDelegate,UIDropInteractionDelegate {
  private let label = UILabel()
  private var config:InteractionData = [:]
  private var emit:(InteractionData)->Void = {_ in}
  private var loading:Progress?
  private var importing:PaperFiles?
  private var exports = [UUID:Progress]()
  fileprivate private(set) var token = UUID()
  private static var picked:LocalTransfer?
  private static let worker = DispatchQueue(label:"adhdmaxx.drop",qos:.userInitiated)
  private var scope:String { config["scope"] as? String ?? "" }
  private var board:String { config["board"] as? String ?? "" }
  private var item:InteractionData? { config["item"] as? InteractionData }
  private var itemID:String? { item?["id"] as? String }
  private var accepted:[String] { config["accept"] as? [String] ?? [] }
  private var exporting:Bool { config["allowExport"] as? Bool == true }
  private var reorder:Bool { config["reorder"] as? Bool == true }
  private var owner:String? { config["owner"] as? String }
  private var local:LocalTransfer? {
    guard let id = itemID,let payload = item?["payload"] as? InteractionData else {return nil}
    return LocalTransfer(self,scope,board,id,payload)
  }
  func setup(_ send:@escaping (InteractionData)->Void) {
    emit = send
    isAccessibilityElement = true
    accessibilityTraits = .button
    label.textAlignment = .center
    label.numberOfLines = 2
    label.adjustsFontForContentSizeCategory = true
    label.font = .preferredFont(forTextStyle:.body)
    label.backgroundColor = .secondarySystemBackground
    label.layer.cornerRadius = 10
    label.clipsToBounds = true
    addSubview(label)
    let drag = UIDragInteraction(delegate:self)
    drag.isEnabled = true
    addInteraction(drag)
    addInteraction(UIDropInteraction(delegate:self))
  }
  override func layoutSubviews(){
    super.layoutSubviews()
    label.frame = bounds.insetBy(dx:3,dy:3)
  }
  override func didMoveToWindow(){
    super.didMoveToWindow()
    if window == nil { invalidate() }
  }
  private func invalidate(){
    token = UUID()
    loading?.cancel()
    importing?.stop.cancel()
    exports.values.forEach { $0.cancel() }
    exports.removeAll()
    loading = nil
    importing = nil
    if Self.picked?.origin === self { Self.picked = nil }
  }
  func configure(_ data:InteractionData){
    if !NSDictionary(dictionary:config).isEqual(to:data) { invalidate() }
    config = data
    label.text = data["label"] as? String
    accessibilityLabel = label.text
    accessibilityHint = "Double tap to pick up or drop. Drag to a compatible target."
    var actions = [UIAccessibilityCustomAction]()
    if reorder && item != nil {
      for (name,offset) in [("Move earlier",-1),("Move later",1)] {
        actions.append(UIAccessibilityCustomAction(name:name,image:nil) { [weak self] _ in
          self?.emit(["phase":"move","offset":offset])
          return true
        })
      }
    }
    actions.append(UIAccessibilityCustomAction(name:"Cancel transfer",image:nil) { [weak self] _ in
      guard let self else {return false}
      if Self.picked?.scope==self.scope {Self.picked = nil}
      self.invalidate()
      self.emit(["phase":"cancel"])
      return true
    })
    accessibilityCustomActions = actions
  }
  override func accessibilityActivate()->Bool {
    if let value = Self.picked,value.scope==scope,allows(value) {
      accept(value)
      value.origin?.emit(["phase":"end"])
      Self.picked = nil
      return true
    }
    guard let value = local else {return false}
    Self.picked = value
    emit(["phase":"begin","source":value.source])
    return true
  }
  private func allows(_ value:LocalTransfer)->Bool {
    guard value.scope==scope,let origin = value.origin,origin.window != nil,origin.itemID==value.source,
          origin.scope==scope,origin.token==value.generation,let kind = value.payload["kind"] as? String else {return false}
    return (value.board==board && reorder) || accepted.contains(kind)
  }
  private func accept(_ value:LocalTransfer){
    guard allows(value) else {return}
    var event:InteractionData = ["phase":"drop","source":value.source,"board":value.board,"payload":value.payload,"external":false]
    event["target"] = itemID
    emit(event)
  }
  private func provider(_ payload:InteractionData)->NSItemProvider? {
    if !exporting {
      let p = NSItemProvider()
      p.registerDataRepresentation(forTypeIdentifier:UTType.data.identifier,visibility:.ownProcess) { reply in
        reply(Data(),nil)
        return nil
      }
      return p
    }
    switch payload["kind"] as? String {
    case "text":
      guard let value = payload["value"] as? String else {return nil}
      return NSItemProvider(object:value as NSString)
    case "url":
      guard let value = payload["value"] as? String,let url = URL(string:value),["http","https"].contains(url.scheme?.lowercased() ?? ""),url.host != nil else {return nil}
      return NSItemProvider(object:url as NSURL)
    case "file","image":
      guard let raw = config["source"] as? InteractionData,let json = try? JSONSerialization.data(withJSONObject:raw),
            let ref = try? JSONDecoder().decode(PaperRequest.Ref.self,from:json) else {return nil}
      let image = payload["kind"] as? String == "image"
      let name = ref.path.isEmpty ? (raw["displayName"] as? String ?? "") : (ref.path as NSString).lastPathComponent
      let type = UTType(filenameExtension:(name as NSString).pathExtension) ?? (image ? .image : .data)
      if image && !type.conforms(to:.image) {return nil}
      let p = NSItemProvider()
      p.suggestedName = name.isEmpty ? label.text : name
      let active = token
      p.registerFileRepresentation(forTypeIdentifier:type.identifier,fileOptions:[],visibility:.all) { [weak self] reply in
        let access = PaperFiles()
        DispatchQueue.main.async {
          guard let self,self.token==active,self.window != nil,self.exporting else {reply(nil,false,fail("cancelled","Source closed"));return}
          let id = UUID()
          self.exports[id] = access.stop
          Self.worker.async { [weak self] in
            defer {
              access.cleanup()
              DispatchQueue.main.async { [weak self] in self?.exports[id] = nil }
            }
            do {
              try access.check()
              let source = try access.resolve(ref,output:false)
              try access.fm.createDirectory(at:access.temp,withIntermediateDirectories:false)
              let local = access.temp.appendingPathComponent(source.lastPathComponent)
              try coordinatedRead(source) { url in
                try Self.validFile(url)
                try access.fm.copyItem(at:url,to:local)
              }
              if image { _ = try ImagePipeline(local) }
              try access.check()
              reply(local,false,nil)
            } catch {reply(nil,false,error)}
          }
        }
        return access.stop
      }
      return p
    default:return nil
    }
  }
  nonisolated private static func validFile(_ url:URL)throws {
    guard url.isFileURL,try DocumentsWorkspace.type(url) == .typeRegular,
          let bytes = try FileManager.default.attributesOfItem(atPath:url.path)[.size] as? NSNumber,bytes.intValue<=128_000_000
    else {throw fail("limit","Drop one regular file up to 128 MB")}
  }
  func dragInteraction(_ interaction:UIDragInteraction,itemsForBeginning session:UIDragSession)->[UIDragItem] {
    guard let value = local,let p = provider(value.payload) else {return []}
    let dragged = UIDragItem(itemProvider:p)
    dragged.localObject = value
    return [dragged]
  }
  func dragInteraction(_ interaction:UIDragInteraction,sessionIsRestrictedToDraggingApplication session:UIDragSession)->Bool { !exporting }
  func dragInteraction(_ interaction:UIDragInteraction,sessionAllowsMoveOperation session:UIDragSession)->Bool { false }
  func dragInteraction(_ interaction:UIDragInteraction,previewForLifting item:UIDragItem,session:UIDragSession)->UITargetedDragPreview? {
    let params = UIDragPreviewParameters()
    params.visiblePath = UIBezierPath(roundedRect:label.bounds,cornerRadius:10)
    return UITargetedDragPreview(view:label,parameters:params)
  }
  func dragInteraction(_ interaction:UIDragInteraction,sessionWillBegin session:UIDragSession){
    emit(["phase":"begin","source":itemID ?? ""])
  }
  func dragInteraction(_ interaction:UIDragInteraction,session sessionID:UIDragSession,didEndWith operation:UIDropOperation){
    emit(["phase":operation == .cancel || operation == .forbidden ? "cancel":"end","source":itemID ?? ""])
  }
  private func external(_ provider:NSItemProvider)->(String,String)? {
    guard config["allowImport"] as? Bool == true else {return nil}
    let types = provider.registeredTypeIdentifiers.compactMap { UTType($0) }
    if accepted.contains("image"),owner != nil,let t = types.first(where:{$0.conforms(to:.image)}) {return ("image",t.identifier)}
    if accepted.contains("url"),provider.hasItemConformingToTypeIdentifier(UTType.url.identifier),!types.contains(.fileURL) {return ("url",UTType.url.identifier)}
    if provider.suggestedName == nil,accepted.contains("text"),provider.hasItemConformingToTypeIdentifier(UTType.plainText.identifier),!types.contains(.fileURL) {return ("text",UTType.plainText.identifier)}
    if accepted.contains("file"),owner != nil,let t = types.first(where:{ $0.conforms(to:.data) && !$0.conforms(to:.url) && !$0.conforms(to:.directory) }) {return ("file",t.identifier)}
    if accepted.contains("text"),provider.hasItemConformingToTypeIdentifier(UTType.plainText.identifier),!types.contains(.fileURL) {return ("text",UTType.plainText.identifier)}
    return nil
  }
  private func allows(_ session:UIDropSession)->Bool {
    guard loading==nil,session.items.count==1,let entry = session.items.first else {return false}
    if let value = entry.localObject as? LocalTransfer {return allows(value)}
    if session.localDragSession != nil {return false}
    return external(entry.itemProvider) != nil
  }
  func dropInteraction(_ interaction:UIDropInteraction,canHandle session:UIDropSession)->Bool {allows(session)}
  func dropInteraction(_ interaction:UIDropInteraction,sessionDidUpdate session:UIDropSession)->UIDropProposal {
    UIDropProposal(operation:allows(session) ? .copy : .forbidden)
  }
  func dropInteraction(_ interaction:UIDropInteraction,sessionDidEnter session:UIDropSession){
    guard allows(session) else {return}
    label.backgroundColor = .systemFill
    emit(["phase":"enter","target":itemID ?? ""])
  }
  func dropInteraction(_ interaction:UIDropInteraction,sessionDidExit session:UIDropSession){
    label.backgroundColor = .secondarySystemBackground
    emit(["phase":"leave","target":itemID ?? ""])
  }
  func dropInteraction(_ interaction:UIDropInteraction,sessionDidEnd session:UIDropSession){ label.backgroundColor = .secondarySystemBackground }
  func dropInteraction(_ interaction:UIDropInteraction,performDrop session:UIDropSession){
    guard allows(session),let entry = session.items.first else {return}
    if let value = entry.localObject as? LocalTransfer {accept(value);return}
    let provider = entry.itemProvider
    guard let (kind,type) = external(provider) else {return}
    let active = token
    let finish:(InteractionData?)->Void = { [weak self] payload in
      DispatchQueue.main.async {
        guard let self,self.token==active,self.window != nil else {return}
        self.loading = nil
        self.importing = nil
        guard let payload else {self.emit(["phase":"error","message":"Drop unavailable, unsafe or too large"]);return}
        var event:InteractionData = ["phase":"drop","external":true,"payload":payload]
        event["target"] = self.itemID
        self.emit(event)
      }
    }
    if kind=="text" {
      loading = provider.loadObject(ofClass:NSString.self) { obj,_ in
        guard let text = obj as? String,text.utf16.count<=10000 else {finish(nil);return}
        finish(["kind":"text","value":text])
      }
    } else if kind=="url" {
      loading = provider.loadObject(ofClass:NSURL.self) { obj,_ in
        guard let url = obj as? URL,url.absoluteString.utf16.count<=2048,url.host != nil,["http","https"].contains(url.scheme?.lowercased() ?? "") else {finish(nil);return}
        finish(["kind":"url","value":url.absoluteString])
      }
    } else if let owner {
      let access = PaperFiles()
      importing = access
      loading = provider.loadFileRepresentation(forTypeIdentifier:type) { url,_ in
        defer {access.cleanup()}
        do {
          try access.check()
          guard let url else {finish(nil);return}
          try Self.validFile(url)
          if kind=="image" { _ = try ImagePipeline(url) }
          try access.check()
          let ext = UTType(type)?.preferredFilenameExtension ?? "bin"
          let path = "Drops/" + UUID().uuidString + "." + ext
          try access.publish(url,PaperRequest.Ref(path:path,area:"documents",owner:owner,bookmark:nil))
          finish(["kind":kind,"file":["area":"documents","path":path]])
        } catch {finish(nil)}
      }
    }
  }
}
