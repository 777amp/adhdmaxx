0.83.2
- Device (screenshots): image and PDF previews showed a name and icon, no content. Which IPA was installed is not known.
- Automated: npm test, typecheck.
- Not run: Swift compile, IPA build, any device check of 0.83.2.

0.83.1
- Device, 0.83.0 report (iOS 27.2.1): passed drag and drop, rich text, charts and reorder, menus and slider, app icon, background script, MCP, git clone/commit, git push, SFTP, SSH, stream, WebSocket, open network. Failed image processing, PDFKit and Quick Look (no error recorded). Drag and drop runs also logged "Preview presentation failed" and one "app not responding".
- Automated: npm test, typecheck.
- Not run: Swift compile, IPA build, any device check of 0.83.1.

## 0.75.0

## 0.79.0
- Automated: npm test (program run in Node), typecheck.
- Not run: Swift compile, JavaScriptCore on iOS, any Shortcuts run.

## 0.78.0
- Automated: npm test, typecheck, iOS bundle export.
- Not run: any device check of chart, reorder or MCP.
