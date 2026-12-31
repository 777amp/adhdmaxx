# Optional iOS diagnostics

Both build providers run `python3 tools/ios-diagnostics/run.py` after unsigned device compilation and before IPA packaging. A failed test, crashed tool, missing simulator or timeout leaves packaging enabled. Compilation, IPA verification and required release uploads still fail the build on error. A green build alone says nothing about test success.

## Configure

Use GitHub repository Actions **variables** for Build iOS IPA, or Codemagic environment variables in the existing workflow group. No new credentials are required. Empty values use defaults.

| Variable | Default | Effect |
| --- | --- | --- |
| IOS_DIAGNOSTICS | all | Use `host` for Node only, `native` for XCTest only, `off` to skip both, or `all` to enable both. |
| IOS_DIAGNOSTICS_TIMEOUT | 180 | Shared test budget in seconds, clamped to 5–480. Host checks get at most 60 seconds. |
| IOS_SIMULATOR | automatic | Exact installed iPhone name or UDID. Auto prefers booted devices then the newest available iOS runtime from 16.4 onward. No runtime downloads. |

For example, set `IOS_DIAGNOSTICS=host` to conserve macOS minutes. On a Mac with Xcode selected, Node 24 and locked dependencies installed, reproduce with `IOS_DIAGNOSTICS_TIMEOUT=120 python3 tools/ios-diagnostics/run.py`. The runner replaces its previous reports. Run its own tests with `python3 -m unittest discover -s tools/ios-diagnostics`.

Both jobs reserve the last ten minutes of their 75-minute limit for packaging and publication, measured approximately from initialization. The runner skips checks if fewer than five seconds remain before that reserve. Process groups receive termination then forced kill on timeout. Simulator shutdown and result compression have separate six and twelve second limits. The runner leaves previously booted devices running. GitHub also limits the diagnostic step to nine minutes and its optional artifact upload to two. Provider-wide cancellation, hard job limits, runner loss and disk exhaustion can still interrupt a build.

## Read a run

Open the Codemagic test report and artifacts or GitHub build summary and ios-diagnostics artifact (seven days). Bark and new GitHub prereleases include the status and counts. GitHub's publisher accepts only the matching attempt's numeric counts and known status from the artifact name. It never runs diagnostic output. Missing upload or summary means unavailable.

- `results.json` gives phase reasons and individual outcomes. `junit.xml` combines both suites. The raw Node report, stderr and Xcode log contain failure details. Unzip Native.xcresult.zip and open the bundle in Xcode when produced.
- Passed applies to the selected suites. Disabled suites contribute no cases. Partial means one suite ran successfully and another was unavailable. Skipped includes unavailable simulators, an exhausted reserve or disabled checks. Failed includes infrastructure errors or an incomplete successful Xcode log.
- A timed-out phase can have zero timed-out cases, for example when compilation stalls. Only started XCTest cases without a terminal event at timeout count as timed out. Unstarted native cases count as skipped. The parser uses standard serial XCTest log lines. Node counts only complete JUnit case records, so interrupted runs can contain fewer host tests. Consult phase reasons even when failure counts are zero.

## Coverage and device gates

The host subset runs existing workspace, image, document, interaction, network, storage, runtime and reporting tests, including restart, cancellation and cleanup. XCTest stages production Swift sources in a temporary package with separate DerivedData. Only the Expo bindings and exception transport are excluded from this target. The device build retains them. No second React Native, CocoaPods or Rust build is needed.

XCTest checks Files snapshots and writes, PDFKit edits, Quick Look data source and dismissal callbacks, image rotation and PNG encoding, attributed text restoration, local accessible drag transfers and invalidation, job cancellation and temporary file cleanup. It does not launch the full host. Use Testing on the rebuilt iPhone for Expo bridge behavior, visible previews and dismissal, security-scoped providers, actual gestures and external apps, keyboard and clipboard, memory pressure, suspension and scheduled background execution. Keep unresolved PLAN.md checks open.
