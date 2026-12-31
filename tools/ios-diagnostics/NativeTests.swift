import XCTest
import UIKit
import PDFKit
import QuickLook
@testable import NativeDiagnostics

final class NativeTests: XCTestCase {
  private func scratch() throws -> URL {
    let dir = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString)
    try FileManager.default.createDirectory(at: dir, withIntermediateDirectories: false)
    addTeardownBlock { try? FileManager.default.removeItem(at: dir) }
    return dir
  }

  func testWorkspaceSnapshotAndTruncation() throws {
    let root = try scratch()
    let file = try inside(root, "main.js")
    let encoded = Data("one".utf8).base64EncodedString()
    _ = try writeChunk(file, base64: encoded, offset: 0)
    let before = try DocumentsWorkspace.snapshot(root, false)
    XCTAssertEqual(before["main.js"], encoded)
    _ = try writeChunk(file, base64: Data("x".utf8).base64EncodedString(), offset: 1)
    XCTAssertEqual(try String(contentsOf: file, encoding: .utf8), "ox")
    XCTAssertNotEqual(try DocumentsWorkspace.snapshot(root, false)[""], before[""])
    XCTAssertThrowsError(try inside(root, "../escape"))
  }

  func testPDFPageAndAnnotation() async throws {
    try await MainActor.run {
      let job = PaperJob()
      let page = try job.makeText("Native sample")
      let mark = PaperRequest.Mark(kind: "box", bounds: [20, 20, 50, 40], text: nil)
      try job.apply(.init(source: nil, page: nil, rotate: 90, text: nil, annotations: [mark]), to: page)
      let doc = PDFDocument()
      doc.insert(page, at: 0)
      let bytes = try XCTUnwrap(doc.dataRepresentation())
      let reopened = try XCTUnwrap(PDFDocument(data: bytes))
      let result = try job.page(reopened, 0)
      XCTAssertEqual(result.rotation, 90)
      XCTAssertEqual(result.annotations.count, 1)
      XCTAssertTrue(result.string?.contains("Native sample") == true)
      XCTAssertThrowsError(try job.page(reopened, 1))
    }
  }

  func testQuickLookDismissesOnce() async throws {
    let url = try scratch().appendingPathComponent("sample.pdf")
    try await MainActor.run {
      let doc = PDFDocument()
      doc.insert(try PaperJob().makeText("Preview"), at: 0)
      XCTAssertTrue(doc.write(to: url))
      XCTAssertThrowsError(try PaperPreview([url], 1))
      let preview = try PaperPreview([url], 0)
      XCTAssertEqual(preview.numberOfPreviewItems(in: preview.controller), 1)
      var calls = 0
      preview.done = { _ in calls += 1 }
      preview.previewControllerDidDismiss(preview.controller)
      preview.finish()
      XCTAssertEqual(calls, 1)
      XCTAssertNil(preview.done)
    }
  }

  func testImageRotationAndEncoding() async throws {
    let root = try scratch()
    let input = root.appendingPathComponent("input.png")
    let output = root.appendingPathComponent("output.png")
    try await MainActor.run {
      let format = UIGraphicsImageRendererFormat()
      format.scale = 1
      let renderer = UIGraphicsImageRenderer(size: CGSize(width: 32, height: 16), format: format)
      try renderer.pngData { ctx in
        UIColor.blue.setFill()
        ctx.fill(CGRect(x: 0, y: 0, width: 32, height: 16))
      }.write(to: input)
    }
    let steps = try JSONDecoder().decode([ImageStep].self, from: Data(#"[{"op":"rotate","degrees":90}]"#.utf8))
    _ = try ImagePipeline(input).write(output, urls: [input], steps: steps, quality: 1, metadata: "strip", check: {})
    let info = try ImagePipeline(output).info()
    XCTAssertEqual(info["width"] as? Int, 16)
    XCTAssertEqual(info["height"] as? Int, 32)
  }

  func testRichTextRestoration() async {
    await MainActor.run {
      let editor = RichEditor(frame: .zero, textContainer: nil)
      var runs: [InteractionData] = []
      editor.setup { event in runs = event["runs"] as? [InteractionData] ?? [] }
      editor.configure(["revision": 1, "runs": [["text": "Hello", "bold": true] as InteractionData]])
      editor.textViewDidEndEditing(editor)
      XCTAssertEqual(runs.first?["text"] as? String, "Hello")
      XCTAssertEqual(runs.first?["bold"] as? Bool, true)
      editor.configure(["revision": 2, "runs": [["text": "Updated"]]])
      XCTAssertEqual(editor.text, "Updated")
    }
  }

  func testDragDropAndInvalidation() async {
    await MainActor.run {
      let window = UIWindow(frame: CGRect(x: 0, y: 0, width: 300, height: 300))
      let source = TransferTile(frame: window.bounds)
      let target = TransferTile(frame: window.bounds)
      var drops = 0
      source.setup { _ in }
      target.setup { if $0["phase"] as? String == "drop" { drops += 1 } }
      window.addSubview(source)
      window.addSubview(target)
      let item: InteractionData = ["id":"a", "payload":["kind":"text", "value":"hello"]]
      source.configure(["scope":"run", "board":"A", "item":item])
      target.configure(["scope":"run", "board":"B", "accept":["text"]])
      XCTAssertTrue(source.interactions.contains { $0 is UIDragInteraction })
      XCTAssertTrue(target.interactions.contains { $0 is UIDropInteraction })
      XCTAssertTrue(source.accessibilityActivate())
      XCTAssertTrue(target.accessibilityActivate())
      XCTAssertEqual(drops, 1)
      XCTAssertTrue(source.accessibilityActivate())
      source.removeFromSuperview()
      XCTAssertFalse(target.accessibilityActivate())
      XCTAssertEqual(drops, 1)
    }
  }

  func testJobCancellationAndRestart() {
    let old = Job()
    old.cancel()
    old.finish(Result<Any, Error> { try old.check(); return true })
    XCTAssertEqual(old.status["state"] as? String, "cancelled")
    let next = Job()
    XCTAssertNoThrow(try next.advance(1))
    next.finish(.success("new"))
    XCTAssertEqual(next.status["state"] as? String, "done")
  }

  func testCancelledDocumentCleanup() throws {
    let files = PaperFiles()
    try FileManager.default.createDirectory(at: files.temp, withIntermediateDirectories: false)
    defer { files.cleanup() }
    try Data([1]).write(to: files.temp.appendingPathComponent("pending"))
    files.stop.cancel()
    XCTAssertThrowsError(try files.check())
    files.cleanup()
    files.cleanup()
    XCTAssertFalse(FileManager.default.fileExists(atPath: files.temp.path))
  }
}
