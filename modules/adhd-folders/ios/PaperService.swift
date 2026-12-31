#if !ADHD_DIAGNOSTICS
import ExpoModulesCore
#endif
import Foundation
import UIKit
import PDFKit
import QuickLook

struct PaperRequest: Decodable {
  struct Ref: Decodable {
    let path: String
    let area, owner, bookmark: String?
  }
  struct Mark: Decodable {
    let kind: String
    let bounds: [Double]
    let text: String?
  }
  struct Page: Decodable {
    let source, page, rotate: Int?
    let text: String?
    let annotations: [Mark]?
  }
  let steps: [ImageStep]?
  let quality: Double?
  let metadata: String?
  let op: String
  let files: [Ref]
  let dest: Ref?
  let pages: [Page]?
  let passwords: [String?]?
  let page, index, maxPixels: Int?
}

class PaperFiles {
  let stop = Progress(totalUnitCount: 1)
  let temp = FileManager.default.temporaryDirectory.appendingPathComponent("adhd-paper-" + UUID().uuidString)
  let fm = FileManager.default
  var scopes = [Scope]()
  var total = 0
  func check() throws {
    if stop.isCancelled { throw fail("cancelled", "Document operation cancelled") }
  }
  func cleanup() {
    scopes.forEach { $0.close() }
    scopes.removeAll()
    try? fm.removeItem(at: temp)
  }
  func resolve(_ ref: PaperRequest.Ref, output: Bool) throws -> URL {
    let base: URL
    var parts = ref.path.isEmpty ? [] : ref.path.components(separatedBy: "/")
    if let bookmark = ref.bookmark {
      let scope = try Scope(bookmark)
      scopes.append(scope)
      base = scope.root
      if parts.isEmpty {
        guard !output, try DocumentsWorkspace.type(base) == .typeRegular else { throw fail("invalid","Expected a picked file") }
        return base
      }
    } else {
      guard let area = ref.area, ["assets","documents","exports","user-data"].contains(area),
            let owner = ref.owner, DocumentsWorkspace.valid(owner), !parts.isEmpty, !(output && area == "user-data")
      else { throw fail("permission","Invalid workspace reference") }
      base = fm.urls(for: .documentDirectory, in: .userDomainMask)[0]
      parts = [area, owner] + parts
    }
    guard parts.allSatisfy(DocumentsWorkspace.valid) else { throw fail("invalid","Invalid document path") }
    var parent = base
    for part in parts.dropLast() {
      parent.appendPathComponent(part)
      if try DocumentsWorkspace.type(parent) == nil, ref.bookmark == nil {
        try fm.createDirectory(at: parent, withIntermediateDirectories: false)
      }
      guard try DocumentsWorkspace.type(parent) == .typeDirectory else { throw fail("permission","Missing folder or unsafe path") }
    }
    let url = try inside(base, parts.joined(separator: "/"))
    if output {
      guard try DocumentsWorkspace.type(url) == nil else { throw fail("conflict","Choose a new destination name") }
    }
    return url
  }
  // Snapshot under coordination. PDFKit defers reads and Quick Look may keep files open until dismissal.
  func inputs(_ request: PaperRequest) throws -> [URL] {
    try fm.createDirectory(at: temp, withIntermediateDirectories: false)
    return try request.files.enumerated().map { i, ref in
      try check()
      let url = try resolve(ref, output:false)
      let dir = temp.appendingPathComponent(String(i))
      try fm.createDirectory(at: dir, withIntermediateDirectories: false)
      let local = dir.appendingPathComponent(url.lastPathComponent)
      try coordinatedRead(url) { source in
        guard try DocumentsWorkspace.type(source) == .typeRegular,
              let size = try fm.attributesOfItem(atPath: source.path)[.size] as? NSNumber,
              size.intValue <= (request.op.hasPrefix("image.") ? 128_000_000 : 512_000_000) - total else { throw fail("limit","Expected regular files within the input byte limit") }
        total += size.intValue
        try fm.copyItem(at: source, to: local)
      }
      return local
    }
  }
  func publish(_ local: URL, _ ref: PaperRequest.Ref) throws {
    try check()
    let url = try resolve(ref, output:true)
    var error: NSError?
    var result: Result<Void,Error>?
    NSFileCoordinator().coordinate(writingItemAt:url, options:[], error:&error) { dest in
      result = Result {
        try self.check()
        if try DocumentsWorkspace.type(dest) != nil { throw fail("conflict","Destination exists") }
        let stage = dest.deletingLastPathComponent().appendingPathComponent(".adhd-" + UUID().uuidString)
        defer { try? self.fm.removeItem(at:stage) }
        try self.fm.copyItem(at:local, to:stage)
        try self.check()
        try self.fm.moveItem(at:stage, to:dest)
      }
    }
    if let error { throw error }
    guard let result else { throw fail("failed","Could not coordinate destination") }
    try result.get()
  }
}

final class PaperJob: PaperFiles {
  #if !ADHD_DIAGNOSTICS
  let promise: Promise
  var preview: PaperPreview?
  init(_ promise: Promise) { self.promise = promise; super.init() }
  #endif
  func page(_ doc: PDFDocument, _ index: Int) throws -> PDFPage {
    guard index >= 0, index < doc.pageCount, let page = doc.page(at:index) else { throw fail("invalid","Page index out of range") }
    return page
  }
  func makeText(_ string: String) throws -> PDFPage {
    let rect = CGRect(x:0,y:0,width:612,height:792)
    let body = rect.insetBy(dx:36,dy:36)
    let attrs: [NSAttributedString.Key:Any] = [.font:UIFont.systemFont(ofSize:14),.foregroundColor:UIColor.black]
    let bounds = (string as NSString).boundingRect(with:CGSize(width:body.width,height:CGFloat.greatestFiniteMagnitude),options:[.usesLineFragmentOrigin,.usesFontLeading],attributes:attrs,context:nil)
    guard bounds.height <= body.height else { throw fail("limit","Text exceeds one page. Supply more pages.") }
    let data = UIGraphicsPDFRenderer(bounds:rect).pdfData { ctx in
      ctx.beginPage()
      (string as NSString).draw(in:body,withAttributes:attrs)
    }
    guard let p = PDFDocument(data:data)?.page(at:0)?.copy() as? PDFPage else { throw fail("failed","Could not create text page") }
    return p
  }
  func apply(_ spec: PaperRequest.Page, to p: PDFPage) throws {
    let angle = spec.rotate ?? 0
    guard angle % 90 == 0 else { throw fail("invalid","Rotation must be a multiple of 90") }
    p.rotation = (p.rotation + angle % 360 + 360) % 360
    for mark in spec.annotations ?? [] {
      try check()
      let b = mark.bounds
      guard b.count == 4, b.allSatisfy({ $0.isFinite && abs($0) < 100000 }), b[2] > 0, b[3] > 0 else { throw fail("invalid","Invalid annotation bounds") }
      let rect = CGRect(x:b[0],y:b[1],width:b[2],height:b[3])
      guard p.bounds(for:.mediaBox).contains(rect) else { throw fail("invalid","Annotation outside page") }
      let kind: PDFAnnotationSubtype
      switch mark.kind {
      case "note": kind = .text
      case "highlight": kind = .highlight
      case "box": kind = .square
      case "freeText": kind = .freeText
      default: throw fail("unsupported","Unsupported annotation")
      }
      let a = PDFAnnotation(bounds:rect,forType:kind,withProperties:nil)
      a.contents = mark.text
      a.color = kind == .highlight ? UIColor.yellow.withAlphaComponent(0.45) : .systemRed
      if kind == .freeText { a.font = UIFont.systemFont(ofSize:14); a.fontColor = .black; a.color = .clear }
      p.addAnnotation(a)
    }
  }
  func run(_ r: PaperRequest, _ urls:[URL]) throws -> Any {
    if r.op == "image.filters" { return ImagePipeline.capabilities() }
    if r.op == "image.inspect" || r.op == "image.process" {
      guard let url = urls.first else { throw fail("invalid","Missing image") }
      let image = try ImagePipeline(url)
      if r.op == "image.inspect" { return image.info() }
      guard let dest = r.dest else { throw fail("invalid","Missing image destination") }
      let local = temp.appendingPathComponent("output").appendingPathExtension((dest.path as NSString).pathExtension)
      let result = try image.write(local, urls:urls, steps:r.steps ?? [], quality:r.quality ?? 0.9, metadata:r.metadata ?? "strip", check:check)
      try publish(local,dest)
      return result
    }
    let docs = try urls.enumerated().map { i,url -> PDFDocument in
      try check()
      guard let doc = PDFDocument(url:url) else { throw fail("invalid","Cannot open PDF") }
      if doc.isEncrypted, let credentials = r.passwords, credentials.indices.contains(i), let password = credentials[i] {
        guard doc.unlock(withPassword:password) else { throw fail("permission","Incorrect PDF password") }
      }
      if doc.isLocked && r.op != "pdf.inspect" { throw fail("permission","PDF password required") }
      return doc
    }
    if r.op == "pdf.compose" {
      guard let dest = r.dest else { throw fail("invalid","Missing output") }
      guard docs.allSatisfy({ !$0.isEncrypted || $0.permissionsStatus == .owner }) else { throw fail("permission","Owner authorization required for a new unencrypted copy") }
      let out = PDFDocument()
      if let specs = r.pages {
        guard specs.count <= 2000 else { throw fail("limit","Too many pages") }
        for spec in specs {
          try check()
          let p: PDFPage
          if let text = spec.text { p = try makeText(text) }
          else {
            let index = spec.source ?? 0
            guard docs.indices.contains(index), let n = spec.page, let copy = try page(docs[index],n).copy() as? PDFPage else { throw fail("invalid","Invalid source or page") }
            p = copy
          }
          try apply(spec,to:p)
          out.insert(p,at:out.pageCount)
        }
      } else {
        for doc in docs {
          guard doc.pageCount <= 2000 - out.pageCount else { throw fail("limit","Too many pages") }
          for n in 0..<doc.pageCount {
            try check()
            guard let p = try page(doc,n).copy() as? PDFPage else { throw fail("failed","Cannot copy page") }
            out.insert(p,at:out.pageCount)
          }
        }
      }
      guard out.pageCount > 0 else { throw fail("invalid","No pages selected") }
      let local = temp.appendingPathComponent("output.pdf")
      try check()
      guard out.write(to:local), PDFDocument(url:local)?.pageCount == out.pageCount else { throw fail("failed","PDF write failed") }
      try publish(local,dest)
      return ["pages":out.pageCount]
    }
    guard let doc = docs.first else { throw fail("invalid","Missing PDF") }
    if r.op == "pdf.inspect" {
      var info: [String:Any] = ["encrypted":doc.isEncrypted,"locked":doc.isLocked]
      if !doc.isLocked {
        info["pages"] = doc.pageCount
        info["allowsCopying"] = doc.allowsCopying
        var metadata = [String:String]()
        for (k,v) in doc.documentAttributes ?? [:] {
          let key = (k as? PDFDocumentAttribute)?.rawValue ?? String(describing:k)
          metadata[key] = String(String(describing:v).prefix(4096))
        }
        info["metadata"] = metadata
      }
      return info
    }
    guard doc.allowsCopying else { throw fail("permission","PDF disallows copying") }
    if r.op == "pdf.text" {
      let indices: Range<Int>
      if let n = r.page { _ = try page(doc,n); indices = n..<(n+1) }
      else { indices = 0..<doc.pageCount }
      var body = ""
      for i in indices {
        try check()
        if i != indices.lowerBound { body += "\n" }
        let text = try page(doc,i).string ?? ""
        guard text.utf8.count <= 2_000_000 - body.utf8.count else { throw fail("limit","Extract one page at a time") }
        body += text
      }
      return body
    }
    guard r.op == "pdf.render", let dest = r.dest, let n = r.page else { throw fail("invalid","Expected page and destination") }
    let p = try page(doc,n)
    let limit = r.maxPixels ?? 1600
    guard (64...4096).contains(limit) else { throw fail("limit","Use 64 to 4096 pixels") }
    guard let cgPage = p.pageRef else { throw fail("failed","No page backing") }
    let crop = cgPage.getBoxRect(.cropBox).standardized
    let size = cgPage.rotationAngle % 180 == 0 ? crop.size : CGSize(width:crop.height,height:crop.width)
    guard size.width > 0, size.height > 0, size.width.isFinite, size.height.isFinite else { throw fail("invalid","Invalid page dimensions") }
    let scale = CGFloat(limit) / max(size.width,size.height)
    guard scale.isFinite else { throw fail("invalid","Invalid page scale") }
    try check()
    let format = UIGraphicsImageRendererFormat()
    format.scale = 1
    format.opaque = true
    let target = CGSize(width:max(1,round(size.width*scale)),height:max(1,round(size.height*scale)))
    let data = UIGraphicsImageRenderer(size:target,format:format).pngData { ctx in
      UIColor.white.setFill()
      ctx.fill(CGRect(origin:.zero,size:target))
      ctx.cgContext.translateBy(x:0,y:target.height)
      ctx.cgContext.scaleBy(x:1,y: -1)
      ctx.cgContext.concatenate(cgPage.getDrawingTransform(.cropBox,rect:CGRect(origin:.zero,size:target),rotate:0,preserveAspectRatio:true))
      ctx.cgContext.drawPDFPage(cgPage)
      for annotation in p.annotations where annotation.shouldDisplay {
        if self.stop.isCancelled { break }
        annotation.draw(with:.cropBox,in:ctx.cgContext)
      }
    }
    try check()
    let local = temp.appendingPathComponent("page.png")
    try data.write(to:local)
    try publish(local,dest)
    return ["width":Int(target.width),"height":Int(target.height)]
  }
}

@MainActor
final class PaperPreview: NSObject, QLPreviewControllerDataSource, QLPreviewControllerDelegate {
  let urls: [NSURL]
  let controller = QLPreviewController()
  var done: ((Int)->Void)?
  var presented = false
  var closing = false
  init(_ files:[URL], _ index:Int) throws {
    urls = files.map { $0 as NSURL }
    super.init()
    guard urls.indices.contains(index) else { throw fail("invalid","Invalid initial preview index") }
    guard urls.allSatisfy({ QLPreviewController.canPreview($0) }) else { throw fail("unsupported","Quick Look cannot display this file") }
    controller.modalPresentationStyle = .fullScreen
    controller.dataSource = self
    controller.delegate = self
    controller.currentPreviewItemIndex = index
  }
  func numberOfPreviewItems(in controller: QLPreviewController) -> Int { urls.count }
  func previewController(_ controller: QLPreviewController, previewItemAt index: Int) -> QLPreviewItem { urls[index] }
  func previewController(_ controller: QLPreviewController, editingModeFor previewItem: QLPreviewItem) -> QLPreviewItemEditingMode { .disabled }
  func previewControllerDidDismiss(_ controller: QLPreviewController) { finish() }
  func finish() {
    let callback = done
    done = nil
    callback?(controller.currentPreviewItemIndex)
  }
  func dismiss() {
    guard !closing else { return }
    closing = true
    if controller.isBeingPresented, let transition = controller.transitionCoordinator {
      if transition.animate(alongsideTransition:nil, completion:{ [weak self] _ in self?.closeNow() }) { return }
    }
    closeNow()
  }
  private func closeNow() {
    if controller.isBeingDismissed { return }
    if controller.presentingViewController == nil && controller.viewIfLoaded?.window == nil { finish(); return }
    controller.dismiss(animated:true) { [weak self] in self?.finish() }
  }
}

#if !ADHD_DIAGNOSTICS
// Job ownership, presentation and settlement stay on main. PDFKit work runs serially off main.
final class PaperService {
  private let queue = DispatchQueue(label:"adhdmaxx.paper",qos:.userInitiated)
  private var jobs = [String:PaperJob]()
  func start(_ token:String,_ json:String,_ promise:Promise,_ presenter:@escaping ()->UIViewController?) {
    guard jobs.count < 4, jobs[token] == nil else { promise.reject(fail("limit","Too many document requests")); return }
    guard let request = try? JSONDecoder().decode(PaperRequest.self,from:Data(json.utf8)), request.files.count <= 32 else {
      promise.reject(fail("invalid","Invalid document options")); return
    }
    let job = PaperJob(promise)
    jobs[token] = job
    queue.async {
      do {
        try job.check()
        let urls = try job.inputs(request)
        try job.check()
        if request.op == "quickLook.show" {
          DispatchQueue.main.async {
            do {
              try job.check()
              guard !self.jobs.values.contains(where: { $0.preview != nil }), let vc = presenter(), vc.viewIfLoaded?.window != nil,
                    vc.presentedViewController == nil, !vc.isBeingDismissed, !vc.isBeingPresented,
                    UIApplication.shared.applicationState == .active else { throw fail("conflict","No active screen available for preview") }
              let view = try PaperPreview(urls, request.index ?? 0)
              job.preview = view
              view.done = { [weak self, weak job] index in
                guard let self, let job, self.jobs[token] === job else { return }
                if job.stop.isCancelled { self.finish(token,.failure(fail("cancelled","Preview cancelled"))) }
                else { self.finish(token,.success(["dismissed":true,"index":index] as [String:Any])) }
              }
              vc.present(view.controller,animated:true) { [weak view] in
                view?.presented = true
              }
              // UIKit can attach a presentation after present() returns, so judge it later, not on this turn.
              DispatchQueue.main.asyncAfter(deadline: .now() + 2) {
                // Failing deletes the previewed files, so fail only when nothing is on screen.
                guard self.jobs[token]?.preview === view, !view.presented, !view.closing,
                      !view.controller.isBeingPresented, !view.controller.isBeingDismissed,
                      view.controller.presentingViewController == nil,
                      view.controller.viewIfLoaded?.window == nil else { return }
                view.controller.dismiss(animated:false)
                self.finish(token,.failure(fail("failed","Preview presentation failed from \(type(of: vc))")))
              }
            } catch { self.finish(token,.failure(error)) }
          }
        } else {
          let output = try autoreleasepool { try job.run(request,urls) }
          if request.dest == nil { try job.check() }
          DispatchQueue.main.async { self.finish(token,.success(output)) }
        }
      } catch { DispatchQueue.main.async { self.finish(token,.failure(error)) } }
    }
  }
  @MainActor
  private func finish(_ token:String,_ result:Result<Any,Error>) {
    guard let job = jobs.removeValue(forKey:token) else { return }
    job.preview?.done = nil
    job.preview = nil
    DispatchQueue.global(qos:.utility).async { job.cleanup() }
    switch result {
    case .success(let value): job.promise.resolve(value)
    case .failure(let error): job.promise.reject((error as? FolderError) ?? fail("failed","Document unavailable or provider operation failed"))
    }
  }
  @MainActor
  func cancel(_ token:String) {
    guard let job = jobs[token] else { return }
    job.stop.cancel()
    job.preview?.dismiss()
  }
  @MainActor
  func close() { for id in Array(jobs.keys) { cancel(id) } }
}
#endif
