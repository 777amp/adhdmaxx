0.83.2: previews keep their files; image and document checks install their own samples into Files and ask whether content showed. The claude.ai mini-app skill is in skills/adhdmaxx-miniapp.zip. Needs a new IPA.

0.83.1: Quick Look no longer rejects before the preview has had time to open. Image and PDF checks run by themselves and report why they failed. Passed checks removed. Needs a new IPA.

0.83.0 adds UI 7 rich text editing and native transfer tiles. New IPA and physical device checks pending.

0.82.0 adds native image processing and Image diagnostics. IPA and device validation pending.

0.81.0 adds PDFKit, Quick Look and Document diagnostics. Requires a new IPA. Device checks pending.

0.80.2 adds the iOS Files workspace. Native build and device checks pending. See sdk/Files.md.

## 0.80.1
- `reorder` shows drag handles, so a drag moves the row instead of scrolling the screen.

## 0.80.0
- Settings > App icon: Original, Paper, Terminal, Amber and Indigo (`expo-alternate-app-icons`). Needs a new IPA.

## 0.79.4
- Checks that need native code are blocked on an older IPA. The Delete item in the charts check now changes a visible line.

## 0.79.3
- The background Shortcuts check adds its finished script. What’s New is current, and a test fails if a release does not update it.

## 0.79.2
- Tests are split by area (`tests/<area>.test.ts`, shared fakes in `tests/support/`); `npm test` picks up new files by itself. Same 199 tests.

## 0.79.1
- SDK types include the `conflict` error code. SDK docs and skill cover background runs, newer UI nodes, git and MCP, and correct the package and `choose` limits.

## 0.75.0

## 0.79.0
- Shortcuts action "Run Script in Background": runs an allowed script without opening the app. Has `host.run.input`, `host.fetch`, `host.notify.schedule`, `console` and `setTimeout`. One file only; 25 s limit.

## 0.78.0
- `host.mcp`: list and call tools on remote MCP servers (2026-07-28 and older session protocol).
- `capabilities.ui` 6: `chart` and `reorder` nodes; `menu` takes `style: 'sheet'`, which `confirm` in `sdk/ui` now uses.
- Git conflicts report `conflict`.
