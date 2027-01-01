Unreleased host UI
- Linux against 58d6ab5. Installed dependencies, passed 261 tests including SDK contracts, TypeScript, changed-file ESLint and Biome (eight existing informational suggestions), Expo dependency and whitespace checks.
- Full check stops at repository Biome. Final standalone Biome found 27 errors compared with 30 on main. Full ESLint reported five existing warnings. npm reported four dependency vulnerabilities. No dependency changes.
- Review follow-up: four focused Node tests passed (scoped selection, transition reset, folder-target boundary and duplicate import); the launcher reset and stale batch guards still need physical-device verification. Full host checks must be rerun on the updated branch.
- Further review follow-up: seven focused Node tests passed in a partial fixture, including partial-view import inheritance, explicit clears, secure random same-tick IDs and the legacy-host fallback. Full dependency-backed checks remain pending.
- No simulator or physical iPhone execution, screenshots or performance measurements. Follow DESIGN.md and Settings → What to test → Workspace.

0.83.7
- Host tests and TypeScript passed on Linux. Patch applied to clean 0.83.5 and 0.83.6 checkouts. No Apple SDK build or device run.

0.83.6
- Host tests and TypeScript passed on Linux, including new regression and type contract tests. No Apple SDK build, simulator or device run.
- Device: run Settings > Testing > SDK diagnostics. Retain the Images, Documents and 0.83.4 gates.
- Not changed: background `r.text()` stays an async function for compatibility. UI children are keyed by index. The 50 messages per second stop remains.

0.83.6
- Linux with Node 22.22 (not the Node 24 used for earlier releases). Baseline 0.83.5: 239 host tests and TypeScript passed before changes.
- After changes: see the counts in the delivery note. New tests cover payload limits for every method, stream and socket abort, call ids, PDF argument checks, `requires`, document request accounting, background scripts, a strict compile of the public types and of the `ts` examples in docs/SDK.md.
- Not run: Apple SDK compilation, IPA build, simulator or device. Swift is unchanged.
- Device check: Settings → Testing → SDK. Also open ADHDMaxx once, then run a background Shortcut that calls `await r.text()`. Retain the 0.83.4 gates.
