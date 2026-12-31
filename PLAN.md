# Plan: fix what the 0.83.0 report failed (2026-12-30)

Source: 0.83.0 device report, iOS 27.2.1. No new features until F-1 to F-3 are confirmed.

1. [~] F-1 (0.83.1) Quick Look reports "Preview presentation failed". The result is now judged 2 s after `present`, not at once. Cause is inferred from the code.
   - Screenshots (2026-12-30) show previews with only a name and icon; a false failure deletes the previewed files. (0.83.2) fails only when nothing is on screen, and the checks are blocked on an older IPA. Needs the 0.83.2 IPA and device check.
2. [~] F-2 (0.83.1) Image processing failed, reason not recorded. The check now runs by itself and reports the error. Fix the reported cause next (may be F-1).
3. [~] F-3 (0.83.1) PDFKit and Quick Look failed, reason not recorded. Same treatment as F-2.
4. [ ] F-4 Drag and drop: "Stopped: app not responding" after the failed previews (passed otherwise). Likely a preview opening after it was reported failed. Reopen if it recurs after F-1.

## Passed in this report, removed from Testing
Drag and drop, rich text, charts and reorder, menus and slider, app icon, background Shortcuts script, MCP tool list, git clone/commit/push, SFTP, SSH command, streamed response, WebSocket, open network.

## Still unverified (not in this report)
- `host.share({ file })`, open a text file in ADHDMaxx, download resume.
- Bluetooth write and subscribe, `host.mcp.call`, `git.pull`, redirect modes, request cancellation.
- Scheduled background runs: every run in the report was `active`.

## Watch
Longest host stall was 7.0 s (MCP) and 6.1 s (git push). Both checks wait on typed input, so app switching may explain it; not investigated.

## Acceptance
`npm test`, `npm run typecheck`; a 0.83.2 IPA and a report with PASS for both checks, or with their error text.
