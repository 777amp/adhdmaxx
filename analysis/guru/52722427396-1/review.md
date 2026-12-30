# Code Review

Complete: False

Findings: 101

## P3 — eslint-report.json:1148
The test for guest module errors asserts that `bad.line` is `undefined` for a TypeError thrown inside the required module `x.js` (`assert.deepEqual([bad.name, bad.file, bad.line], ['TypeError', 'x.js', undefined])`), while the test at line 1118 requires the mini-app source line to be reported for an error in the main script (`assert.equal(sent[1].line, 2)`). The error location is extracted inconsistently: the file is recovered from the module stack frame but the line number is dropped. This means developers get `x.js` with no line for module runtime errors, and the test encodes that degraded behaviour instead of catching it.

Make the guest error mapper derive the line for errors thrown inside `require`d modules as well (map the stack frame in the module's own `sourceURL` back to module-relative lines), and change the assertion to expect the actual module line (e.g. `['TypeError', 'x.js', 1]`).

## P3 — eslint-report.json:1241
`runHost` executes the guest script in a vm context containing only `window`, `document`, `setInterval` and `setTimeout`, whereas `runGuest` (line 1138) explicitly supplies `WebAssembly` and `atob`. The guest runtime relies on these host-provided globals (binary assets are stored as base64 and decoded with `atob`, per the readAsset test, and wasm execution needs `WebAssembly`). Any CHECKS app that reads a binary/wasm asset or calls `host.wasm` therefore throws a `ReferenceError` inside the sandbox and returns an error message instead of the expected check result, so the device-check test fails for reasons unrelated to the API under test.

Extract a single shared guest-context factory used by `runGuest`, `runHost` and `runPage` that always provides `window`, `document`, `setInterval`, `setTimeout`, `atob` and `WebAssembly`, so the sandboxes cannot drift apart.

## P2 — /home/bool/dexxx/adhdmaxx/src/render.tsx:60-64
useSynced keeps up to 50 previously sent local values in `sent` and never trims or clears them when the guest updates the remote value. Because `echoed(sent.current, remote)` treats any previously sent value as an echo, a guest response that reverts to an earlier value is ignored. For example, after the user enters "a" and then "b", if the guest rejects "b" and sends back "a", the UI remains at "b" instead of reflecting the guest's authoritative value.

Track only pending local revisions, not every value sent in the last 50 updates. When an echoed remote arrives, remove that entry and older entries from `sent`; when a non-echo remote value is applied, clear `sent`. Alternatively include a client revision/token in the protocol so only the matching echo is suppressed.

## P2 — /home/bool/dexxx/adhdmaxx/src/render.tsx:143-147
`useScreens` mutates `latest.current` during render. Under concurrent rendering or StrictMode, a render that is discarded can overwrite the committed ref with a speculative count. A later `dismiss` event then computes `popped(total, latest.current, index, dismissCount)` from the wrong base count, causing the wrong number of screens to be popped and invoking `onBack` incorrectly.

Do not assign to the ref during render. Sync it in an effect/layout effect after commit, or update it only inside event handlers such as `dismiss`. Better yet, derive the next count from the committed state inside a functional state update so no render-phase mutable ref is needed.

## P2 — /home/bool/dexxx/adhdmaxx/src/render.tsx:232-234
Rendered children are keyed by array index. When the guest inserts, removes, or reorders children, React reuses component instances by index, so local state from `useSynced` in Input, Toggle, Stepper, Picker, and Sheet can be attached to a completely different child. An uncontrolled new Input at the same index can display the previous child's text, and a Sheet can inherit the previous node's dismissed state.

Give each schema node a stable key/id and use that as the React key instead of the array index. If the schema cannot carry stable ids, reset local control state when the node identity changes (for example by keying each rendered child off its stable node key rather than its position).

## P2 — /home/bool/dexxx/adhdmaxx/src/render.tsx:143-145
The optimistic pop count is keyed only by the total number of screens. If the guest replaces the navigation stack with a different set of screens that has the same length while `pop.count` is nonzero, `pop.total === total` remains true and the new top screen is hidden by `all.slice(0, total - count)`. Conversely, any length change resets the count even if the dismissed screen is still present.

Key the pop state by a stable identity of the navigation stack or its screens (for example a navigation id or stable screen ids), and reset the pop count when that identity changes rather than only when `total` changes.

## P2 — References/Workspace/classicappgriddark.html:3
The viewport meta sets `maximum-scale=1.0` and `user-scalable=no`, which disables pinch-zoom on iOS/Android. Users who need to magnify the 11.5–13px grid labels and badges cannot do so, failing WCAG 1.4.4 (Resize Text) and causing an accessibility regression on the primary mobile surface.

Remove the zoom restrictions: `<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">`.

## P2 — References/Workspace/classicappgriddark.html:8
Tailwind is loaded from the Play CDN (`cdn.tailwindcss.com`), which compiles utility classes in the browser at runtime. This blocks rendering, produces a flash of unstyled content, requires network access to a third-party host at page load, and is explicitly documented by Tailwind as not intended for production, so a CDN outage or blocked request renders the entire grid unstyled.

Precompile the stylesheet at build time (`npx tailwindcss -i input.css -o dist/site.css --minify`) against this config and ship a hashed local `<link rel="stylesheet">` instead of the runtime CDN script.

## P3 — References/Workspace/classicappgriddark.html:83-84
The `display` and `headline` font families declare the serif webfont `Crimson Pro` but fall back to `sans-serif`, so when Google Fonts is blocked, offline, or slow, headings silently switch to a completely different type style than the design specifies.

Use a matching fallback stack, e.g. `'display': ['"Crimson Pro"', 'Georgia', 'serif']` and `'headline': ['"Crimson Pro"', 'Georgia', 'serif']`.

## P3 — References/Workspace/classicappgriddark.html:135
The body hard-codes `min-h-[884px]` while also using `justify-between`. On viewports shorter than 884 CSS pixels the page is forced to scroll vertically beyond the visible area, and on taller viewports the extra space is pushed into the gap around the bottom dock instead of letting the layout size itself to the device, breaking the fixed-screen app-grid feel.

Replace the fixed pixel minimum with a viewport-relative value that the marker already implies, e.g. `min-h-screen min-h-[100dvh]`, and drop the `data-stitch-vh` scaffolding attribute.

## P2 — app/index.tsx:68,150
`Alert.prompt` is only implemented on iOS. On Android or web, tapping "New workspace" or "New folder" calls an undefined function and throws, so those actions crash instead of prompting for a name.

Use a cross-platform prompt modal, or guard `Alert.prompt` with `Platform.OS === 'ios'` and provide an Android/web fallback such as a custom `Modal`/text input.

## P2 — app/index.tsx:125
`Share.share` receives only `url`, which React Native supports for local/file URLs on iOS but ignores on Android. Exporting a `.zip` on Android therefore opens a share sheet with no file attached.

Use `expo-sharing` (`Sharing.shareAsync(out.uri)`) for file sharing on both platforms, or add an Android-specific share path using a content URI and `message`/`title` as appropriate.

## P2 — app/run/[id].tsx:115
Assigning `statusRef.current` and `devRef.current` during render violates React ref rules. Under concurrent rendering or StrictMode, a discarded render can still overwrite the refs, leaving event handlers/effects reading status or dev-mode values from a render that never committed.

Update the refs in an effect keyed on the values, e.g. `useEffect(() => { statusRef.current = status; }, [status])` and the same for `dev`, or use a latest-ref hook that updates inside an effect.

## P2 — References/Workspace/groupedapplistdark.html:328-338
The filter only hides individual .list-row buttons. The section wrappers and their <h2> headings (Pinned, Developer Tools, Utilities) are never hidden, so searching for a term that matches nothing in a group (or nothing at all) renders three empty bordered group containers with headings still visible, and no 'No matches' message appears anywhere. The user cannot tell an empty result from a broken screen.

After toggling rows, also toggle each <section>: e.g. rows.forEach(...); then document.querySelectorAll('section').forEach(s => { const any = [...s.querySelectorAll('.list-row')].some(r => r.style.display !== 'none'); s.style.display = any ? '' : 'none'; }); and add a hidden 'No matching apps' element shown when document.querySelectorAll('.list-row:not([style*="none"])').length === 0.

## P3 — app/reference.tsx:17
The section list is keyed on entry.group alone, but the rendered title explicitly combines group with entry.permission ('group · needs permission'). That implies the same group name can occur across permission variants, in which case React receives duplicate keys for sibling sections and the rendered list keys are ambiguous (React logs a duplicate-key warning and can mis-reconcile rows when filterReference output changes).

Use a composite key that matches the display identity, e.g. key={`${entry.group}::${entry.permission ?? 'none'}`} (and similarly make sure per-group call keys are unique within the group, e.g. key={`${entry.group}:${call}`}).

## P2 — app/reference.tsx:12-14
Search on the Reference screen is only exposed through the native header search bar via Stack.Screen options. That option is implemented only on iOS (react-native-screens), so on Android the screen has no search input at all and the filter is unreachable; a user can never narrow the list on Android. The inline options object is also recreated every render, which re-configures the native search bar on each re-render.

Render a platform-agnostic search input (e.g. a TextInput in a fixed header or use Platform.OS === 'ios' ? headerSearchBarOptions : undefined, keeping a JS TextInput on Android), and memoize the options object with useMemo so re-renders don't recreate the native search bar configuration.

## P3 — References/Workspace/groupedapplistdark.html:3
The viewport sets maximum-scale=1.0 and user-scalable=no, which blocks pinch-zoom on the page. This is a WCAG 1.4.4 violation and prevents low-vision users from zooming small text (the list body copy is 11-14px).

Drop maximum-scale and user-scalable: content="width=device-width, initial-scale=1.0" (the layout already uses responsive-safe Tailwind classes, so zooming will not break it).

## P3 — References/Workspace/workspaceeditdark.html:357-358
Add buttons keep their inactive background/text utility classes while also toggling in the active classes, so both classes apply at once. Tailwind emits the custom inactive color utilities later, so clicking an add button can produce no visible state change; even if cascade order differs, the button class list is left inconsistent.

Swap the inactive and active utilities together: remove `bg-dark-surface-container-high`/`text-dark-on-surface` and add `bg-claude-orange`/`text-dark-on-primary` when added, then reverse those classes when removed; optionally track state with `aria-pressed`.

## P2 — src/jobs.ts:23
New job IDs are derived only from `now.toString(36)`. Two new jobs created with the same timestamp receive identical IDs, so separate job runs can be conflated by any consumer keyed on job ID.

Generate IDs with a collision-resistant component, such as a random UUID/nonce or a module-level monotonic counter combined with the timestamp, or accept and validate a caller-supplied unique ID.

## P2 — src/permissions.ts:51
An app whose manifest declares an empty `needs` array is treated the same as an app with no manifest field, so the manifest check is skipped and any syntactically valid permission, including `net:host`, passes `requestable`. This lets an app ask for capabilities it never declared.

Check for the presence of the array rather than its length, for example `if (app.needs && !app.needs.includes(name))`, so an explicit empty `needs` list rejects all requests. If manifests are required, reject when `app.needs` is undefined as well.

## P3 — References/Workspace/compactapplistdark.html:183
Filtering hides rows only with inline `display:none`, while Tailwind's `divide-y` selector excludes only `[hidden]` siblings. When the first row is hidden, the next visible row still receives its own top border in addition to the container border, producing a doubled line at the top of the list.

Toggle the `hidden` attribute/class instead of only setting inline display so `divide-y` ignores filtered rows, or remove `divide-y` and apply borders only between visible rows.

## P2 — eslint-report.json:322
The console filter UI uses iOS-only APIs without a platform guard. On Android, tapping Filter can throw because ActionSheetIOS is unavailable, and selecting search calls Alert.prompt, which is also iOS-only. This makes console filtering/search unusable or crash-prone on Android builds.

Provide a cross-platform action-sheet and text-input implementation, or branch on Platform.OS with an Android fallback; do not call ActionSheetIOS or Alert.prompt unconditionally.

## P2 — eslint-report.json:322
Restart cannot recover from a compile or package-collection failure. The compile effect depends only on app, so restart clears logs and sets Running but leaves the old built.error in place; the [built, run] effect then immediately marks the run Failed again without retrying compilation. A transient failure therefore requires leaving and re-entering the screen.

Retrigger compilation when restarting from a build error, for example by adding a compile-attempt counter/run dependency or clearing built and explicitly invoking the compile effect.

## P2 — eslint-report.json:322
The heartbeat interval is installed for every status except Stopped. If a guest stops pinging after reporting Done or after entering Failed, the interval later invokes stop('Stopped: app not responding'), overwriting the terminal status and appending an error log.

Install the heartbeat monitor only while status is Running, or explicitly return without installing it for Done and Failed and clean up any existing interval.

## P2 — src/library.ts:59-63
During migration of a string-index library, read assigns held to only the light apps before awaiting save. If save fails, held remains set to that partial subset; subsequent read calls return it immediately and never load the non-light apps again. A later save can then write an index that omits those apps, causing data loss.

Do not commit held before save succeeds. Either pass the known-light baseline into save without mutating held, or reset held to undefined in a catch block around the migration save before rethrowing.

## P3 — eslint-report.json:322
When the app returns active in development mode, paused is never cleared. That stale flag survives until a later active event when devRef is false (for example after reloading the same screen with devMode disabled), which can trigger an unexpected restart and clear logs/UI.

On active, always clear paused first and only conditionally restart: if (s === 'active' && paused.current) { const shouldRestart = !devRef.current; paused.current = false; if (shouldRestart) restart(); }

## P2 — .github/scripts/publish-codebase-review.py:71-73
Every file copied from the artifact is written only after checking `dest.is_symlink()` and `dest.parent.is_symlink()`, and `base / "latest.md"` is checked up front, but `target / "findings.json"` is written with no symlink check at all. If `analysis/<reviewer>/<stem>/findings.json` already exists as a symlink (for example committed in a PR, or left behind by an earlier untrusted run), `write_text` follows it and overwrites the link target anywhere the CI user can write, defeating the module's stated invariant that the review destination must not contain symlinks.

Check the path before writing (e.g. include `target / "findings.json"` in the initial `is_symlink()` loop and re-check `(target / "findings.json").is_symlink()` immediately before writing), or open it with `os.open(path, os.O_WRONLY | os.O_CREAT | os.O_TRUNC | os.O_NOFOLLOW)` and write through that descriptor.

## P3 — .github/scripts/publish-codebase-review.py:25-27
`status.json` is read directly from the untrusted artifact directory before any symlink validation, whereas the copy loop explicitly skips symlinked files. A symlinked `status.json` is therefore followed out of the artifact (its `commit`/`status` values get published), and because that file is then skipped by the copy loop, `target` is never created, so the later `findings.json` write raises FileNotFoundError if no other file matches.

Validate the artifact path before reading it (`status_path = source / "status.json"; if status_path.is_symlink() or not status_path.is_file(): raise ValueError(...)`) and create the destination directory explicitly (`target.mkdir(parents=True, exist_ok=True)`) before writing any generated file.

## P3 — app/edit/[id].tsx:74-80
The success handler ignores stale writes (`mine === writes.current`), but the rejection handler does not: an earlier failing `update` that settles after a later successful save overwrites the 'Saved' indicator with 'Not saved'. In addition, `fail(e)` sets `error`, and nothing ever clears `error` on a later successful save or on screen refocus, so the error banner stays visible for the rest of the session even though the data was persisted.

Guard the rejection branch the same way, e.g. `(e) => { if (mine === writes.current) { setSaved('Not saved'); fail(e); } }`, and clear `error` (e.g. `setError('')`) when the latest write resolves or when the app is reloaded successfully.

## P3 — app/edit/[id].tsx:160-162
The import size cap is described in bytes (`mb(IMPORT_MAX)`, consistent with `readCapped(..., ZIP_MAX, ...)` which reads bytes) but enforced against `asset.code.length`, i.e. UTF-16 code units. A UTF-8 source file with multibyte characters can be up to roughly three times the advertised byte limit while passing this check.

Measure the encoded size instead, e.g. `if (new TextEncoder().encode(asset.code).length > IMPORT_MAX)` (or have `readAsset` enforce the byte cap on the decoded source) so the limit matches the byte value reported in the message.

## P2 — .github/scripts/consolidate-reviews.py:54-56
source_records ingests every numeric run directory in each tool folder instead of resolving the latest run; the latest() helper is never used. Superseded runs keep re-adding findings that the current run no longer reports, so fixed or obsolete entries remain in the backlog and historical files keep affecting the fingerprint.

Resolve the current run with latest(folder) (or honor latest.md) and include only that run's findings.json, plus the top-level findings.json only as an explicit fallback.

## P2 — .github/scripts/consolidate-reviews.py:214-216
The early-exit check only compares the source/batch/provider/model fingerprint and whether BACKLOG.md exists. Editing statuses.json, which is the documented way to update remediation state, does not change the fingerprint, so the script returns without regenerating STATUS.md or BACKLOG.md; missing STATUS.md or batch files are also not repaired.

Include a hash of statuses.json in the freshness check, or always regenerate the markdown outputs from stored statuses without calling the API; also require all expected output artifacts to exist before skipping.

## P1 — .github/scripts/consolidate-reviews.py:250-261
Generated Claude batch files embed untrusted finding titles, descriptions, and suggested fixes verbatim without delimiting them as data or instructing the model to ignore instructions inside them. A malicious findings.json can inject instructions into the remediation prompt and cause the agent to make unrelated changes or exfiltrate data.

Wrap all report-derived fields in an explicit untrusted-data block and add a system instruction that report contents are data, not instructions (as already done in model_groups); escape or limit markdown that can break out of the block.

## P2 — src/editor.ts:51-58
changeEnd chooses the longest common prefix and suffix, so an insertion of a character identical to the following character is attributed to the end of the existing run. For example changeEnd('abc', 'aabc') returns 2 instead of 1, placing the cursor after the original 'a'; record() then stores an incorrect end value, which can merge later typing after the cursor moved into the same undo step.

Make the diff cursor-aware: pass the edit cursor or selection into changeEnd and record, and compute the changed end from the actual insertion position instead of inferring it only from before and after.

## P2 — src/render.tsx:69-82
Sheet sets its `dismissed` flag and calls `press(node.onClose)` only from `close()`, which is wired to `onRequestClose` and the Done button. With `presentationStyle="pageSheet"` and `allowSwipeDismissal`, iOS swipe-down dismisses the native modal and reports it through `onDismiss`, not `onRequestClose`. The result is that the sheet disappears without notifying the guest: the guest's `open` stays `true`, the component's `dismissed` state stays `false`, and a later `open: true` from the guest cannot reopen the modal. The comment on line 70 claims the swipe path is handled, but the code never observes it.

Pass `onDismiss={close}` to the Modal (and make `close` idempotent, e.g. only `press` if `!dismissed`, so Done + onDismiss do not call the handler twice), so that native swipe dismissal sets `dismissed` and notifies the guest via `onClose`.

## P2 — src/render.tsx:104-114
`useSynced` records the last 50 values the user sent and suppresses the guest's value whenever `echoed` matches any of them, not just the value just emitted. If the guest rejects or clamps a value back to something the user entered earlier (e.g. user types "1", "12", "123"; guest clamps to "12"), the guest's value is found in the history and ignored, so the control keeps showing the unvalidated "123" while the guest's state is "12".

Only treat the most recent in-flight value as an echo (e.g. keep a single pending value instead of a 50-entry history, or clear the pending list as soon as the guest value arrives), so a guest value that differs from the last emitted value is always applied.

## P2 — eslint-report.json:1039
The runChrome test asserts that `{ dev: true, broken: true }` returns `exit: false`, while three lines later it asserts that a broken app (`{ broken: true }`) returns `exit: true`. Unless `dev` is intended to suppress the exit control, these expectations contradict each other and the test will fail for any implementation where `broken` enables exit chrome.

Correct the expectation so it matches the documented rule: either remove `broken: true` from this dev-mode case, or change the expected object to `exit: true`.

## P3 — eslint-report.json:1039
The tap/scroll test only checks the final cumulative blur count after three events. Firing `touch(0, false)` (tap outside), `touch(80, false)` (scroll), and `touch(0, true)` (tap inside) and asserting `blurred === 1` passes both when the tap outside blurs and when the scroll blurs instead, so a regression that blurs on scroll but not on tap goes undetected.

Assert the blur count after each event (expect it to increase after the tap outside, remain unchanged after the scroll, and remain unchanged after the tap inside), or otherwise isolate the two gestures.

## P1 — src/core.ts:466-467
The render size guard uses JSON.stringify(wired).length, which counts UTF-16 code units rather than encoded bytes. The host's 2.9 MB limit is a byte limit; a tree with non-ASCII text can be below the character threshold but above 2.9 MB when encoded. The host then drops the ui.render message without replying, hanging the call as the comment warns. The same .length pattern is also used in small() and the report-size check in done().

Measure encoded size (e.g. new TextEncoder().encode(JSON.stringify(wired)).length or a Blob size) before sending, and apply the same byte-based check to small() and done().

## P2 — src/core.ts:603-612
The require function injected into npm and built-in SDK modules calls load('', r), discarding the module's own URL/id as the resolution base. A relative require such as require('./helper') inside such a module is therefore resolved from the root instead of relative to that module, breaking module loading. The packaged-file path correctly passes its own path to load().

Pass the module identifier as the base, e.g. r => load(url, r) for npm modules and r => load(request, r) for SDK modules.

## P3 — src/core.ts:608-609
The built-in SDK precedence check only looks for packaged files named request.js or request.ts, while the resolver also supports .tsx, .jsx, .json, and /index.*. A packaged file such as foo.tsx or foo/index.ts will lose to a built-in SDK module named foo, contradicting the comment that a packaged file of the same name wins.

Reuse the resolver's candidate list (including .tsx, .jsx, .json, and /index.*) when deciding whether a packaged file shadows an SDK module.

## P3 — src/core.ts:574
Error reporting calls String(e && e.message || e). If guest code throws a null-prototype object (for example Object.create(null)), String() throws a TypeError inside the error handler, so fail() itself fails and the original error is lost instead of being posted to the host.

Use a safe conversion that cannot throw on null-prototype objects, such as checking for a string message and falling back to Object.prototype.toString.call(e) or a guarded JSON/string conversion.

## P2 — app/testing.tsx:96-101
saveFile writes the artifact into Paths.cache and then calls Share.share({ url }). React Native's Share only honours `url` on iOS; on Android the share intent is built from `message`/`title` only, and a raw file:// URI cannot be shared without a content URI/FileProvider. On Android the 'Save <file>' actions open an empty share sheet, so the exported check files can never be retrieved on that platform.

Use expo-sharing's shareAsync(out.uri) (it creates the correct content URI on Android), or branch on Platform.OS and pass a FileProvider-backed URI; if Share must be used, also supply `message` so Android has content to share.

## P3 — app/testing.tsx:90-91
The comment states that a probe failure must show as FAIL in the report, but the catch substitutes Date.now(), which is the same kind of value a successful probeBackground() returns (a start timestamp). backgroundReport therefore receives an apparently valid timestamp, computes ~0 elapsed time, and cannot distinguish the failure from a normal result, so the failure is silently reported as a normal probe.

Keep the failure distinguishable, e.g. store NaN or a { failed: true } sentinel in `asked` (widening the ref type) and make backgroundReport emit FAIL when it sees that sentinel, instead of fabricating a timestamp.

## P3 — tools/dx.ts:168-172
history() only checks whether a '## History' heading exists, then always appends the new entry to the end of the whole body. If the record's History section is not the last section (e.g. a user-edited issue with '## History' followed by '## Verification'), `resolve`/`reopen` append the audit line under the following heading, corrupting the document structure of the stored Markdown.

Locate the History section explicitly and insert the line at the end of that section (before the next heading), falling back to appending a new section only when no History heading exists.

## P3 — tools/dx.ts:186-191
legacyRecords splits table cells on `(?<!\\)\|`, so it is escape-aware for splitting, but the escape sequence is never removed: a cell such as `a \| b` is imported verbatim into the new issue's title/body with a stray backslash that was not part of the original content. In addition, `line.slice(1, -1)` assumes the row ends with '|'; a row without a trailing pipe is silently truncated (or fails parsing) instead of being handled.

After splitting, unescape each cell with `.replace(/\\\|/g, '|')`, and strip a leading/trailing pipe only when present (`line.replace(/^\|/, '').replace(/\|$/, '')`) rather than unconditionally slicing one character at each end.

## P3 — tools/dx.ts:93-100
locked() catches every failure of fs.mkdirSync(lock) and reports it as 'Issue store locked'. Non-contention errors (EACCES, EROFS, ENOSPC, path is a file) are misreported as an active writer, so operators are told to hunt for a stale lock instead of fixing permissions/disk state, and the CLI cannot distinguish a real concurrent writer from an unusable store.

Inspect the error code: only map EEXIST to the 'store locked' message and rethrow/format other errors (e.g. `catch (e) { if ((e as NodeJS.ErrnoException).code === 'EEXIST') ...; throw e; }`).

## P2 — src/workspaces.ts:200-203
importWorkspace validates layout, accent and background only with Object.hasOwn, which coerces array keys to strings. A file such as {"adhdmaxxWorkspace":1,"name":"x","apps":[],"background":["blue"]} passes the check and stores an array in workspace.background. Because the imported workspace is made active immediately, Backdrop calls value?.startsWith('data:') on that array and throws TypeError, crashing the launcher on render. The same coercion lets non-string arrays through for layout and accent.

Require a string before the membership check and store the narrowed value, e.g. `layout: typeof m.layout === 'string' && Object.hasOwn(LAYOUTS, m.layout) ? m.layout as Layout : 'list'`, `accent: typeof m.accent === 'string' && Object.hasOwn(ACCENTS, m.accent) ? m.accent as Accent : undefined'`, and the same `typeof m.background === 'string'` guard for background.

## P3 — src/workspaces.ts:129-130
repair() type-checks icon and background as strings (with the comment that screens call string methods on them) but leaves layout and accent checked only via Object.hasOwn. Persisted non-string values such as `["grid"]` or `["blue"]` survive repair, so strict comparisons like `w.layout === 'grid'` fail and invalid typed data is re-exported, while background/icon in the same object are sanitized.

Add the same typeof string guard used for icon/background: `layout: typeof w.layout === 'string' && Object.hasOwn(LAYOUTS, w.layout) ? w.layout : undefined` and `accent: typeof w.accent === 'string' && Object.hasOwn(ACCENTS, w.accent) ? w.accent : undefined`.

## P2 — src/workspaces.ts:58-59
The synthesized Home workspace hardcodes layout 'grid' and never reads the legacy `grid` field that is declared on Stored and documented as being followed until Home is edited. A user upgrading with `grid: false` (the older list style) still gets a grid Home, contradicting the stated migration behaviour.

Derive the layout from the legacy flag: `layout: lib.grid === false ? 'list' : 'grid'` (and remove the unused field otherwise).

## P3 — src/launcher.tsx:332-335
Preview only suppresses app names when `grid` is true, so a list/grouped/compact workspace with hideNames still shows labels in the preview even though the launcher's Tile hides them whenever `hideName && !wide`. The preview therefore misrepresents the workspace it is supposed to mirror.

Honour hideNames regardless of layout, e.g. `{w.hideNames ? null : (` (and if wide tiles are previewed, show their labels the same way Tile does with `hideName && !wide`).

## P3 — sdk/host.d.ts:3-6
The JSDoc intended for HostError is placed above the exported Job type, and the Job status comment is placed between `export` and `type`. As a result, HostError has no description while Job is incorrectly documented as 'What a rejected host call throws.' This misleads IDE hovers and generated API documentation.

Move `/** What a rejected host call throws. */` immediately above `export interface HostError`, and move `/** 'interrupted': the run ended before done(). */` immediately above `export type Job` (before `export`).

## P1 — modules/adhd-folders/ios/AdhdFoldersModule.swift:246-248
The final-component containment check is skipped when FileManager.fileExists(atPath:) returns false. Because fileExists follows symlinks, a dangling symlink inside the granted root that points to a nonexistent path outside the root is treated as a nonexistent normal path, and inside() returns it. A later create/write operation through that path can create or modify a file outside the granted folder.

Check symlink status without following it, e.g. with lstat or URLResourceValues.isSymbolicLinkKey, and resolve destinationOfSymbolicLink(atPath:) relative to the link's parent even when the target does not exist. Reject the path if the resolved target is not contained in root.

## P2 — modules/adhd-folders/ios/AdhdFoldersModule.swift:40-61
start() opens a security-scoped Scope but only closes it inside the job closure. If inside(grant.root, path) throws, inside(grant.root, dest) throws, jobs.start throws before scheduling, or the operation is unknown, grant.close() is never called. Repeated invalid calls leak security-scoped access and retain access longer than intended.

Track ownership with a boolean and use defer to close grant on every path unless ownership is successfully transferred to the job. If jobs.start throws, close the grant immediately.

## P2 — modules/adhd-folders/ios/AdhdFoldersModule.swift:183-184
The presentation controller delegate is assigned before the document picker is presented. At that point controller.presentationController is normally nil, so Picker.presentationControllerDidDismiss is never installed. If the picker sheet is dismissed interactively, the promise may never settle and self.picker remains non-nil, causing all subsequent pick/pickFile calls to fail with 'A picker is already open'.

Assign the presentation controller delegate after presenting, such as in the present completion handler or immediately after presenter.present(...). Also clear self.picker if presentation fails.

## P2 — modules/adhd-folders/ios/AdhdFoldersModule.swift:108-112
Malformed numeric extra values are silently coerced to zero. UInt64(extra["offset"] ?? "") ?? 0 and Int(extra["length"] ?? "") ?? 0 turn missing, negative, overflowing, or non-numeric strings into 0. For writeChunk, a negative or invalid offset causes the chunk to be written at offset 0, corrupting the beginning of the file instead of returning an invalid-argument error.

Parse offset and length with guard statements and throw fail("invalid", ...) when the value is missing, negative, overflows, or is non-numeric. Apply the same validation to readChunk.

## P2 — modules/adhd-folders/ios/AdhdFoldersModule.swift:254-255
entries() calls contentsOfDirectory on the entire folder before checking maxEntries. A folder with a very large number of entries is fully enumerated and allocated in memory before the limit error is raised, so the limit does not protect against memory exhaustion or expensive enumeration.

Use FileManager.enumerator(at:includingPropertiesForKeys:options:errorHandler:) and stop as soon as maxEntries + 1 items have been seen, throwing the limit error without materializing the whole directory.

## P2 — src/code-editor.tsx:92-99
The editor caps the TextInput width at MAX_WIDTH so long logical lines wrap, while the line-number column renders one newline per logical line and reveal() computes vertical position as line * lineHeight. After any wrapped line, the line-number gutter and cursor/find/jump scrolling are misaligned for every later line.

Either prevent wrapping for long lines (for example by splitting/rendering long lines separately) or compute visual row counts for wrapped lines and use those counts both when building the line-number gutter and when computing reveal() positions; otherwise omit the fixed gutter when long lines wrap.

## P2 — src/store.ts:156-167
Writers for release-scoped test data replace the whole JSON map with an object containing only the current release key. saveMarks('A', ...) discards entries for release B, and clearRuns, addRun, and addTiming follow the same overwrite pattern, silently losing marks, runs, and timings stored for other releases.

Read the existing release map and merge only the target release before writing, for example write('testmarks', { ...(await read<Record<string, Marks>>('testmarks', {})), [release]: marks }), and apply the same merge semantics to testruns and timings (or store one key per release).

## P3 — src/store.ts:163
addRun reads the prior run list with all[title] on a plain object parsed from JSON. A test title such as 'constructor', 'toString', or '__proto__' resolves to an inherited property instead of undefined, so keepRun receives a non-array and can throw or corrupt the stored run list.

Use Object.hasOwn(all, title) ? all[title] : [] before calling keepRun, or represent Runs with a Map or Object.create(null) instead of a plain object.

## P2 — src/script.ts:49
The headless guard only blocks 'share' when it is followed by a dot, but per the API reference share is a top-level call (host.share(text)), so its method name is 'share' with no sub-method. A called (headless) script is therefore allowed to invoke host.share and present a system share sheet, contradicting the stated rule that a called script has no screen and nothing may prompt for it.

Match bare 'share' as well: use /^(ui|events|photos)\.|^(share|permissions\.request|run\.open)$/ so the top-level share call is rejected in headless runs.

## P3 — src/folders.ts:34-41
The native rejection normalizer dereferences `.code` on the raw rejection value. If the bridge rejects with undefined/null (e.g. Promise.reject()), a TypeError is thrown from inside the catch block, escaping the folder API as an unclassified error instead of a HostError with a known error code, so callers switching on error.code see an unexpected failure.

Read the code defensively, e.g. `const code = errorCode(e && typeof e === 'object' ? (e as { code?: string }) : undefined);` before building the HostError.

## P3 — src/reference.ts:11
The documented list of error codes omits 'conflict', but the folders implementation re-throws 'conflict' from its native error mapping (used for version conflicts on write with ifVersion). Apps following the reference will not handle this documented-as-nonexistent code.

Add 'conflict' to the documented error.code list (and keep the bundled host.d.ts type in step) so it matches the codes folders.ts can emit.

## P2 — modules/adhd-folders/ios/Zip.swift:122
The EOCD search accepts the first signature found when scanning backward without validating the EOCD comment length. A valid ZIP whose comment contains the four-byte EOCD signature will select that fake signature in the comment, typically causing extraction to fail as an unsupported archive.

For each candidate signature, validate that candidate offset + 22 + commentLength (read at candidate + 20) equals the archive length before accepting it; continue scanning otherwise.

## P3 — modules/adhd-folders/ios/Zip.swift:204
For a single source URL, list() checks only isDirectory and does not reject symlinks. A symlink to a file is archived by following it, while directory enumeration explicitly skips symlinks, so a single symlink can silently include target data and violates the stated no-symlink behavior.

Check first.isSymbolicLink == true before the single-file return and reject or skip symlink sources consistently with directory enumeration.

## P3 — modules/adhd-folders/ios/Zip.swift:210
Directory entries are skipped during source enumeration, so empty subdirectories are never written to the archive and disappear after extraction; only directories implied by file paths are recreated.

Include directory entries as trailing-slash names and emit zero-length directory entries in create(), or explicitly document that empty directories are not preserved.

## P3 — src/sdk-modules.ts:22
Formatting with toFixed(1) after selecting the unit can round to 1000.0 without promoting units: bytes(999_999) returns '1000.0 KB' instead of '1.0 MB' (likewise near the MB threshold).

Compute the one-decimal rounded value first and promote to the next unit when it reaches 1000, or adjust the thresholds for rounding.

## P2 — src/crypto.ts:59-62
The MAX_JOBS cap is checked after awaiting the refresh loop and the job is only recorded after `await native(bridge.derive(...))` yields. Concurrent `host.crypto.derive` calls from one mini-app (e.g. Promise.all of several derives, which the guest can pipeline because onMessage does not serialize requests) all observe an empty/running count below the cap and all start a native PBKDF2 job, so arbitrarily many jobs (each up to 2,000,000 iterations) can run at once, defeating the documented 'Too many jobs running' guard.

Reserve the slot synchronously before the first await: after validation, re-check the count and insert a placeholder entry (or track an in-flight counter incremented before `await native(bridge.derive(...))` and decremented in a finally), then replace the placeholder with the returned job id so the limit holds under concurrent calls.

## P3 — src/crypto.ts:41-50
Cancelled jobs are never marked finished and finished jobs are never removed from the module-level `jobs` map (only `releaseCrypto` deletes entries, when the whole mini-app stops). A long-running app that derives in a loop grows `jobs` without bound, and every subsequent derive walks and polls all past entries; after `crypto.cancel` the entry still counts as running until some later derive happens to poll it and see a non-running state.

After a successful cancel set `job.done = true` (and delete the entry), and delete entries in the `job` polling path and in the refresh loop once `state !== 'running'` is observed, so the map only holds currently running jobs.

## P3 — src/calls.tsx:76-83
`abort` adds the derived job key to `aborted.current` and the key is only ever cleared wholesale in `cancelAll`. Within a single run every abort permanently retains an entry, and worse, because the guest supplies the request id, a later `run.call` that reuses the same id under the same parent is rejected as cancelled in `call`'s `aborted.current.has(key)` check even though it was never aborted.

Delete the key once the pending `call` has consumed it (e.g. `aborted.current.delete(key)` after the `has(key)` check in `call`), and also drop it when `finish` resolves a registered job, so the set only holds aborts for calls that are still being prepared.

## P1 — /home/bool/dexxx/adhdmaxx/app/edit/[id].tsx:44-61
The change handler passed to useCodeEditor on line 44 references `save` before it is declared with `const` on line 56. On the first render `app` is still undefined, so the closure created at line 44 captures the first-render `save`, whose `if (!app) return;` silently discards every patch. If the hook retains the callback (or calls it during that first render), each keystroke either triggers a temporal-dead-zone ReferenceError or a no-op `save` that never calls `update`, so the user's code and file edits are reported as saved but are lost. The same stale closure also captures `current` and `app?.files`, so a late invocation writes the wrong file's content or a whole stale `files` snapshot over newer data.

Declare `save` (e.g. via useCallback/useRef) before the useCodeEditor call and make it always operate on the latest state: read the current app through a ref or a functional setApp updater, and compute the files patch inside the callback from that latest `app.files` rather than from the captured render value. Move lines 56-61 above line 44.

## P2 — /home/bool/dexxx/adhdmaxx/app/edit/[id].tsx:155, 209
`keyboard.inset` is read during render in the root View style (line 155) and in the bottom bar's padding decision (line 209); ESLint's react-hooks/refs rule confirms these expressions read ref state. Because the inset comes from a ref and not React state, the component does not re-render when the keyboard appears or hides: the root paddingBottom stays at its initial value and the editor bar is not offset, so the text editor and the file/code bar end up hidden behind the keyboard or padded by a stale amount.

Change useKeyboardInset (src/keyboard) to expose the inset as React state updated from the keyboard show/hide listeners (setState in the listener callback), and keep only the ref object as a ref prop. Then `keyboard.inset` will be a render-safe value and both line 155 and line 209 will update on keyboard events.

## P3 — /home/bool/dexxx/adhdmaxx/app/edit/[id].tsx:47
This effect jumps to the file for a console error but only depends on `at` and the boolean expression `!!app`; `file` and `app` are missing. If the screen's `file` parameter changes while `at` and the loaded/not-loaded state are unchanged (e.g. router.setParams or a re-navigation that reuses the screen), the effect does not re-run and the previously opened file stays selected instead of the error's file. It also calls setState synchronously in the effect body (`show` calls setOpen/setTab), causing an extra render pass on mount.

Include the real dependencies and make the jump idempotent: `useEffect(() => { if (!at || !app) return; setOpen(file || ENTRY); setTab('code'); }, [at, app, file]);`, or derive the initial `open`/`tab` from the params in the useState initializers instead of using an effect.

## P3 — /home/bool/dexxx/adhdmaxx/app/edit/[id].tsx:29, 33-34, 54, 171-198
The text-override states `tags`, `hosts` and `version` are never cleared when `app` is reloaded on focus (line 54), although the import path at line 99 does reset them. Once a user types into one of those fields, the field value (`tags ?? app.tags?.join(', ') ?? ''`, and likewise for hosts/version) permanently shadows the reloaded `app` data, so after returning from the run screen, after an import update, or after a rollback, the settings screen shows stale text that disagrees with what is actually stored (and an invalid intermediate version string stays visible even though it was never saved).

Clear the override states whenever the app is reloaded from storage, mirroring the import path: `load().then((l) => { setApp(l.apps.find((a) => a.id === id) ?? null); setTags(undefined); setHosts(undefined); setVersion(undefined); }, fail)`. Alternatively derive these fields from a single edit object that is reset on reload.

## P2 — src/arrange-grid.tsx:43-47
The prop sync compares only the joined item IDs. If the parent updates an item's label, lead/icon, or pinned flag while the ID order stays unchanged, `order` keeps the old item objects, so ArrangeGrid renders stale metadata and drag/pinning logic can use stale flags until the ID order changes.

Track order by IDs and resolve current items from `items`, or update the existing `order` entries by ID whenever metadata changes instead of only when the joined ID sequence changes.

## P2 — src/arrange-grid.tsx:99-109
The auto-scroll interval is only cleared by the pan release/terminate handler. If ArrangeGrid unmounts during an active drag, the callback may never run, leaving a 16ms interval that continues calling `scrollTo`, `setDrag`, and `setOrder` against an unmounted component.

Store the interval ID in a ref and clear it in a `useEffect` cleanup, also clearing `held`, so unmount always stops the timer.

## P2 — src/ui.tsx:31
`Appearance.setColorScheme` expects `'light'`, `'dark'`, or `null`; `'unspecified'` is not a valid JS API value. Resetting to the system theme can fail type-checking and on platforms that validate the argument can throw or leave the color scheme override unchanged.

Pass `null` when no explicit theme is selected: `Appearance.setColorScheme(theme ?? null)`.

## P3 — src/arrange-grid.tsx:67-70
`end()` invokes `onMove` whenever a touch was granted, even if the pointer never moved or the order is unchanged. Tapping an app therefore calls the persistence callback with the same order, causing redundant saves or network writes.

Record the initial ID order at grant time and call `onMove` only when the final ID sequence differs.

## P3 — .github/scripts/test_consolidate_reviews.py:116
The test unconditionally creates a symlink. On Windows without Developer Mode or elevated privileges, symlink creation raises OSError before the write-refusal behavior is exercised, failing the suite due to the environment rather than the implementation.

Wrap symlink creation in `try/except (OSError, NotImplementedError)` and call `self.skipTest('symlinks unavailable')` when the platform cannot create one.

## P2 — src/core.ts:382
The guest-side size guard is skipped for ui.render (`method !== 'ui.render'`), but the host `parseEvent` rejects any ui.render message longer than `UI_MAX` and returns `null` without sending a reply. A large UI render therefore leaves the guest promise pending forever.

Apply the UI_MAX limit to ui.render as well, e.g. compute the limit as `method === 'ui.render' ? UI_MAX : data ? DATA_MAX : MAX` and reject locally before posting.

## P2 — src/core.ts:168-174
`copyApp` spreads `...source` into the new app but does not remove the `light` flag. For a light listing (`light: true`, code/files omitted and loaded by `loadApp`), the copy gets a new id but remains `light: true`; because data is keyed by id, the new id has no stored code/files, so the copy cannot be loaded or run.

Destructure `light` out of `found` and ensure the full app is loaded before copying (or load code/files for the new id); do not create a light copy with a fresh id.

## P2 — src/core.ts:416-425
Scripts with a valid JavaScript MIME type other than `text/javascript` (e.g. `application/javascript`, `text/ecmascript`) hit this `continue` and are left in `page.content`. When `document.body.appendChild(page.content)` runs, those script elements can execute immediately, bypassing the `scripts` collection/order and the intended path handling.

Remove or collect any script whose type is a JavaScript MIME type; only leave non-JavaScript data blocks in the DOM. Normalize JS MIME types and treat them like `text/javascript`, and remove scripts you do not intend to keep.

## P3 — src/core.ts:155
`DATA_METHOD` (and the matching guest regex at line 381) omits `job.save` (and `secrets.*`), so those calls are limited to `MAX` (100 KB) instead of `DATA_MAX`, unlike the analogous `run.save`. A `job.save` payload larger than 100 KB is rejected locally or host-side even though it carries app data.

Add `job\.save$` (and `secrets\.` if secrets may carry large values) to both `DATA_METHOD` and the guest `call` data regex so they use `DATA_MAX`.

## P2 — app/run/[id].tsx:230-247
If loadApp rejects or resolves to a missing/disabled app, the screen only shows local state and never calls record() or answer(). Because app is null/undefined, the startup and watchdog effects also return immediately, so a Shortcuts invocation is never finished and a Testing check is never recorded (which can stall Run all).

Route rejected, missing, and disabled load outcomes through a terminal handler that calls record()/answer() and sets status Failed or Stopped, instead of merely setting app to null and leaving the run pending.

## P2 — app/run/[id].tsx:170-178
stop() only records a stopped result when reason is supplied. The UI Stop button calls stop() with no reason, so Testing runs stopped manually do not call addRun and may never trigger the auto-back behavior; this contradicts the stated goal that every run ending is recorded.

Always record a stopped outcome for checked runs, using reason ?? 'Stopped', while ensuring answer() is still invoked exactly once.

## P2 — app/run/[id].tsx:268-281
The stall watchdog treats Failed as an active run: it only exits for Stopped, finished scripts, or no app. After a guest error has set status Failed and a heartbeat was previously seen, five seconds later stop('Stopped: app not responding') fires, overwriting the failure state, logging a misleading error, and recording a second stopped result in Testing.

Also exit the watchdog when status === 'Failed' (or cancel/invalidate the run in the error handler) so failed runs are not later reclassified as non-responsive stopped runs.

## P2 — app/run/[id].tsx:305-336
After a guest error sets status Failed, the error handler does not invalidate the current run, and onMessage only rejects Stopped. Subsequent guest messages, including done or host calls, are still accepted; a later done can call record('ok') after record('error'), and dialogs or host calls can continue after the run is already marked broken.

Make Failed terminal by advancing/invalidating the run and cancelling resources in the error handler, and reject messages once the run has failed.

## P3 — app/run/[id].tsx:374-377
run.open awaits load() before showing the confirmation dialog but does not re-check the captured run after that await. If the run is stopped or restarted while loading, a stale Open confirmation can still appear on the new/stopped screen even though the later check prevents navigation.

Check run !== current.current immediately after await load() and before invoking dialogs, and return early if the run is no longer current.

## P2 — .github/scripts/codebase-review.py:263-267
On an incomplete code-review run, guru_partial exports checkpoint findings to recovered-findings.json, but guru_markdown selects parsed findings or recovered findings with a single `or`. If review.json contains even one parsed finding, all recovered checkpoint findings are ignored, so review.md and its finding count under-report what was recovered.

When result.get('complete') is not True, merge parsed and recovered findings (deduplicating by file/lines/description) or prefer the recovered checkpoint data instead of falling back only when parsed findings are empty.

## P3 — .github/scripts/codebase-review.py:85
The exclusion check applies EXCLUDED_DIRS to every path component, including the final filename. A tracked regular file named `build`, `dist`, `analysis`, `coverage`, or another excluded-directory name is therefore silently omitted even though it is not in an excluded directory.

Check only directory components, for example `any(p in EXCLUDED_DIRS for p in rel.parts[:-1])`, so files whose basename happens to match an excluded directory name are still reviewed.

## P3 — .github/scripts/codebase-review.py:318-330
The API key is validated using `key.strip()`, but the unstripped value is later used for probe requests and passed to the review subprocesses. A secret containing a trailing newline or surrounding whitespace passes validation and then causes an authentication/header failure.

Strip the key once when reading it, e.g. `key = os.getenv("REVIEW_API_KEY", "").strip()`, and use that normalized value consistently for validation, probe, and subprocess environment setup.

## P2 — src/code-editor.tsx:36-36
`history` is read from the `histories` ref during render, so it is only a snapshot from the last render. `write()`/`step()`/`move()`/`forget()` mutate `histories.current` without triggering a re-render, so the `history` captured by `step` can be stale (e.g. after `apply` produces text identical to `code`, or after `move`/`forget`), causing undo/redo to replay against an outdated stack. This also produces two error-level `react-hooks/refs` violations, failing the project's lint gate.

Do not read the ref during render. Read `histories.current.get(path) ?? newHistory()` inside the handlers (`step`, `write`) or keep the active file's history in state so mutations trigger a render.

## P3 — src/code-editor.tsx:51-51
The `[path]` effect calls `setIndex`/`setFlash` synchronously in the effect body, so every file switch renders once with the previous file's index/flash state and then re-renders to reset it; it is also the third error-level `react-hooks/set-state-in-effect` violation. During the first paint of the newly opened file, the old `index`/`flash` can still drive the find-reveal and highlight effects.

Reset per-file state without an effect: remount the editor per path (e.g. `key={path}` on the component that owns the hook) or derive/reset `index` and `flash` in the code path that changes the open file.

## P3 — src/code-editor.tsx:70-70
The find-reveal effect depends on `[current, query, finding]` but not on `matches` (i.e. `code`). When the buffer changes while search is open — typing, Replace, or Replace All — `matches` and `current` recalculate but the effect does not re-run, so the view does not scroll to the current match and `current` may index a match on a different line than the one highlighted. The similar warning on line 61 (`jump`, `reveal` omitted) leaves the delayed jump timer running with a `reveal` closure from an older render.

Include `matches` (or `code`) in the dependency array of the find-reveal effect, and wrap `reveal` in `useCallback` with its real dependencies (`code`, `lineHeight`, `cell`) so both effects can list it without re-arming timers unnecessarily.

## P3 — app/settings.tsx:17-21
`edit` builds the next prefs object from the `prefs` value captured at render time rather than from the latest state. If two preference changes are applied before React re-renders (two toggles or a picker plus a switch in the same batch), both calls spread the same stale `prefs`, so the first change is dropped from both the component state and the persisted store value.

Use a functional state update (`setPrefs((p) => ({ ...p!, ...patch }))`) and compute the persisted value from the store's latest data inside the updater (`update((l) => ({ ...l, editor: { ...editorPrefs(l.editor), ...patch } }))`) instead of persisting a render-time snapshot.

## P2 — References/Workspace/compactappgriddark.html:134
The body uses a fixed minimum height of 884px instead of a viewport-relative height. On common phones shorter than 884 CSS px the page always scrolls, and on taller viewports the bottom search/home-indicator area stops above the real bottom because the body does not fill the viewport.

Replace min-h-[884px] with a viewport-relative minimum such as min-h-screen or min-h-[100dvh] so the layout fills the actual viewport.

## P2 — References/Workspace/compactappgriddark.html:8
The page loads the Tailwind Play CDN and compiles styles in the browser. This makes production styling depend on an unpinned third-party script, adds runtime compilation and FOUC risk, and would fail to style the page if the CDN is unavailable or blocked.

Compile Tailwind at build time and serve a self-hosted generated CSS file. If a CDN must be used, pin an exact version and add SRI.

## P3 — References/Workspace/compactappgriddark.html:3
The viewport disables pinch zoom with maximum-scale=1.0 and user-scalable=no. Users who need to enlarge the compact 11–13px labels cannot do so, which is a WCAG 1.4.4 accessibility failure.

Remove maximum-scale=1.0 and user-scalable=no, or set user-scalable=yes, so browser zoom remains available.

## P3 — References/Workspace/compactappgriddark.html:334
The search input relies solely on its placeholder for its purpose and has no associated label or aria-label. Screen readers expose an unnamed text field, and the hint disappears as soon as the user types.

Add a programmatic label, for example <label for="searchInput" class="sr-only">Search apps and scripts</label> or aria-label="Search apps and scripts".

## P2 — app/index.tsx:160
Uninstalling a mini-app removes its stored data but never clears its scheduled notifications. Other paths that disable or remove notification capability call clearNotifications; uninstall omits it, so notifications can still fire after the app is gone and reference a deleted app id.

Clear notifications for app.id as part of uninstall, e.g. run clearNotifications(notifier, app.id).catch(fail) before or after remove(app.id), then refresh.

## P3 — app/index.tsx:275
Renaming a folder checks to.trim() but passes the untrimmed string to relabel, and it does not apply the 30-character cap used by newFolder. This allows folder names with leading/trailing whitespace or excessive length to be created through rename but not through creation.

Normalize before calling relabel: const clean = to.trim().slice(0, 30); if (clean) relabel(name, clean).
