# 0.83.4 runtime reliability

1. [x] F-1 Quick Look displayed the content and dismissed in the 0.83.3 iOS 27.2.1 report.
2. [x] F-2 Both generated and picked image checks passed on 0.83.3.
3. [x] F-3 PDFKit and the second DOCX preview passed on 0.83.3.
4. [ ] F-4 Repeat drag and drop after previews on the new IPA. No stalled guest, duplicate drops or stale callbacks.
5. [~] Runtime cleanup. Check restart with a pending request, suspend and resume, aborted previews and background Shortcuts cancellation on the rebuilt IPA. See docs/VALIDATION.md.

## Passed on 0.83.0, removed from Testing
Drag and drop, rich text, charts and reorder, menus and slider, app icon, background Shortcuts script, MCP tool list, git clone/commit/push, SFTP, SSH command, streamed response, WebSocket, open network.

## Still unverified (not in this report)
- `host.share({ file })`, open a text file in ADHDMaxx, download resume.
- Bluetooth write and subscribe, `host.mcp.call`, `git.pull`, redirect modes, request cancellation.
- Scheduled background runs: every run in the report was `active`.

## Watch
Longest host stall was 7.0 s (MCP) and 6.1 s (git push). Both checks wait on typed input, so app switching may explain it; not investigated.

## Acceptance
`npm test`, `npm run typecheck`; a 0.83.2 IPA and a report with PASS for both checks, or with their error text.
