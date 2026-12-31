0.83.5
- Run host diagnostics and an isolated eight-case XCTest suite after device compilation on both providers. Share timeout handling and reports. Keep diagnostics advisory and preserve mandatory IPA checks.
- Include summaries in Bark and release notes. Retain reports, logs and available Xcode result bundles with the build. See [diagnostic options](IOS-DIAGNOSTICS.md).

0.83.4
- Discard stale replies, child calls and timeouts across restarts. Release failed scripts, retained page state, late folder watches and jobs. Keep background transfers independent of guest lifetime.
- Detach stream and socket handlers, release discarded responses and enforce response bounds while reading. Avoid temporary number arrays when decoding WebAssembly and workspace bytes. Revoke worker blob URLs.
- Cancel headless Shortcuts downloads on completion and release timers by ID. Bound in-flight fetches to eight, pending callbacks to 4096 and retained log text to 2 MB per invocation. Keep the existing 25-second deadline and 2 MB response limit.
- Clear Bluetooth waits on release and bound the peripheral cache. Drop late progress updates and verify the final download size before publishing.
- Guard picker completion, Quick Look dismissal, document and image cancellation, stale editor actions and in-flight drag exports.
- Ten regression tests added. Existing HTTP test now requires early cancellation at the character limit. Public SDK signatures, storage layout and dependencies unchanged. Requires a new IPA.

0.83.3
- Files only associates a rename when both sides are unique. Ignore entries that disappear during discovery. Preserve user-data filenames such as __proto__ and release folder access if setup throws.
- Keep the Quick Look timeout from racing an accepted presentation or dismissal. Isolate preview UI on the main actor. Resolve implicit output areas consistently for later reads and enforce the advertised image bridge version.
- Refresh rich text and transfer permissions after in-run approval. Reject invalidated local drags. Preserve HTML line-break styles and validate links after entity decoding.
- Reset data view state on route changes, synchronize slider values after commit and wait for guest completion in ZIP and WebAssembly tests.
- No dependency, public SDK or storage layout changes. Native changes require an IPA rebuild.
