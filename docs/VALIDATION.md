0.83.3
- Base is the supplied 0.83.2 export of 7d71f34. Five new regressions failed before fixes. An initial editor ZIP test read a result after a fixed 20 ms. The helper now awaits completion with a timeout.
- Node 24, locked dependencies (npm ci with lifecycle scripts disabled). 229 tests passed, TypeScript passed, Expo dependency check passed. ESLint has five existing dynamic require warnings. Full host check stops at Biome with 25 existing errors (30 on baseline), 10 warnings and 15 informational diagnostics. Node also warns about module type and npm proxy configuration.
- Swift 6.1 on Linux parsed all 24 module and plugin files in Swift 5 mode. Extracted ImageStep and PaperRequest declarations typechecked and decoded sample image, PDF and preview requests. No Apple SDK semantic check.
- Expo iOS prebuild without pod installation. Apple autolinking resolves eight classes from five local pods. Host and share target iOS 16.4, widget 17.0. Both CI definitions build the Rust archive before pod install. Xcode 27.2 runner availability, Rust cross-build, pods, linking, signing and physical-device behavior remain unverified.
- External staging validated all 31 operations and applied cleanly to a disposable 0.83.2 checkout. A changed paper.ts was rejected before writes. Patched checkout passed tests, typecheck, iOS prebuild, Expo fingerprint and Hermes bundle export. All 13 affected TypeScript files pass Biome without errors.
- On the rebuilt IPA run Settings → Testing → Images and Documents. Verify content on every swipe, dismiss, cancel and reopen. Check Files rename with identical copies, grant clipboard and storage during a run, and retry rich editing, local reorder and external file drops after previews. No device pass inferred.

0.83.2
- Device (screenshots): image and PDF previews showed a name and icon, no content. Which IPA was installed is not known.
- Automated: npm test, typecheck.
- Not run: Swift compile, IPA build, any device check of 0.83.2.

0.83.1
- Device, 0.83.0 report (iOS 27.2.1): passed drag and drop, rich text, charts and reorder, menus and slider, app icon, background script, MCP, git clone/commit, git push, SFTP, SSH, stream, WebSocket, open network. Failed image processing, PDFKit and Quick Look (no error recorded). Drag and drop runs also logged "Preview presentation failed" and one "app not responding".
- Automated: npm test, typecheck.
- Not run: Swift compile, IPA build, any device check of 0.83.1.
