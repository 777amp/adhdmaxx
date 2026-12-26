# Code Review

Complete: True

Findings: 49

## P2 — src/core.ts:125-146
Only ui.render and launcher calls are pre-sized in the guest. A storage.set, fs.write, secrets.set, or net.fetch call whose serialized message exceeds 100000 characters, or whose key exceeds 200 characters (2000 for net.fetch), is dropped by parseEvent without a reply. Because guest call() registers the promise with no preflight rejection or timeout, awaiting guest code hangs indefinitely and leaks the pending entry.

In guest call(), serialize before registering pending and enforce the same limits parseEvent applies (100000 characters total, key <= 200 or <= 2000 for net.fetch), rejecting locally when exceeded. Also wrap posting in try/catch and delete the pending entry before rejecting if serialization or postMessage throws.

## P3 — src/core.ts:282
say() sends every non-string log argument through JSON.stringify. Logging a circular object or BigInt therefore throws a TypeError synchronously instead of producing a log line; when this happens inside a handler or catch block, the secondary throw can mask the original error and abort the handler.

Move the existing safe text() helper above say() (or add an equivalent local helper) and use it for each log argument, with a String(value) fallback, handling for undefined/function/symbol values, and truncation of the joined result to 2000 characters before posting.

## P3 — src/core.ts:302-309
The npm-module branch inserts the built module into cache before execution (for cycles) but never removes it if the module throws, unlike the packaged-file branch. A caught load failure followed by another require returns the partial exports object instead of retrying the module or rethrowing the failure, leading to confusing downstream errors.

Wrap the npm module Function invocation in try/catch, delete the cache entry for url on error, and rethrow; keep the pre-execution cache insertion so circular requires during execution still see the partial module.

## P3 — src/core.ts:67-80
groups() returns folder names verbatim, while visibleApps() interprets any group beginning with # as a tag group. A folder named #x and a tag named x therefore both produce the group #x (listed twice when both exist), and selecting it filters by tag x rather than by folder #x, making that folder unselectable.

Return namespaced group keys from groups() and parse those namespaces in visibleApps() (e.g. folder:<name> and tag:<name>, with the caller responsible for display labels), or escape/reject folder names beginning with # consistently in both functions.

## P2 — app/run/[id].tsx:128-134
If load() rejects, app stays undefined and status stays Running. The screen then renders neither the not-found State (which requires app === null), a WebView (which requires built html), nor, for a normal launch, the console (which requires broken or dev); the header is also forced off for app === undefined, leaving a blank screen with the error hidden. The rejection callback also ignores left, so an abandoned load can log after blur/refocus.

Guard the rejection handler with left and set a dedicated failed-load state that renders the error and an exit affordance, set status to Failed so the console is visible, and log only while this focus is current.

## P2 — app/run/[id].tsx:135-142
The background handler sets paused only for Running/Done but calls stop() unconditionally. Backgrounding a Failed or already Stopped app therefore overwrites its status with Stopped and adds a misleading Stopped in background error; repeated background cycles can repeat the log. On foreground paused is false, so it does not auto-restart and the original Failed state is lost.

Compute whether the previous status was Running or Done first and call stop() only in that case; do not log or overwrite status when already Failed or Stopped.

## P2 — app/run/[id].tsx:149-154
The 10s timer starts when the app object is set, before built.html exists or the WebView mounts, so a compile/collect lasting over 10s stops the run before guest code starts and the later html is suppressed while Stopped. It is also cleared and rearmed for a full 10s whenever waiting returns to zero, so sequential or periodic host calls during startup can indefinitely defer the supposed total-startup deadline.

Start an absolute deadline only when built html/WebView is mounted, reset it in restart, and when a host call opens pause only by subtracting elapsed waiting time or scheduling remaining time rather than granting a fresh 10s after each call.

## P2 — app/index.tsx:74-90
Both import paths treat a missing DocumentPicker size as 0, then read the entire picked file into memory before passing it to decodeText or inspect. A picked file whose asset has no size therefore bypasses the FILE_MAX ZIP_MAX pre-read checks in this file and can cause excessive memory allocation or a crash. The workspace import has the same pattern at line 74.

Capture the bytes, reject when bytes.byteLength exceeds the relevant limit instead of defaulting an unknown size to 0, and only then call decodeText or inspect. Apply the same actual-length check at lines 74 and 90.

## P2 — sdk/host.d.ts:65-67
launcher.get() exposes stable app ids, but launcher.app() addresses apps by mutable, non-unique name. Names can duplicate, including repeated Untitled apps created by the launcher, and can change when an app is renamed, so a mini-app cannot reliably target a specific app.

Change launcher.app to address apps by the id already returned by get(), e.g. app(id: string, patch: ...). Keep any name-based overload only if it rejects ambiguous or missing names.

## P3 — app/index.tsx:65-68
createWorkspace accepts an empty or whitespace-only Alert.prompt result, trims it to an empty string, creates and activates that workspace, and opens its settings. This leaves a blank workspace name in the header and workspace picker and an empty accessibility label. newFolder already guards its trimmed prompt input.

Trim the prompt result first and return without creating, activating, or navigating when it is empty, optionally showing a Name required alert.

## P3 — app/index.tsx:43-45
close() discards the setTimeout handle and flush() never cancels that timer. If onDismiss flushes a job first, the timer remains armed and can later flush a subsequently queued job before the newly closing Sheet has finished dismissing. The shared pending ref can also be overwritten before an earlier job runs.

Store the timeout handle in a ref, clear it in flush() and before scheduling another timeout, and flush or preserve any existing pending job before overwriting pending.current.

## P1 — src/pack.ts:65-83
The 500 KB unpacked limit is enforced from f.originalSize, the uncompressed size declared in the ZIP central directory, and the actual-vs-declared length check runs only after unzipSync returns. A crafted archive can declare a small size while its deflate stream expands far beyond TOTAL, so inflated output is allocated before this code can reject it, exhausting memory on a phone.

Do not treat declared sizes as the security boundary: inflate through a streaming API, count actual output bytes per entry and in total, and abort as soon as TOTAL is exceeded; retain declared-size checks only as an early filter.

## P2 — src/pack.ts:96-100
The manifest selector takes the first manifest.json in ZIP entry order. A package may legitimately contain an ordinary sub/manifest.json file, and zipApp writes user files before the root manifest, so the selector picks the nested file, sets root to sub/, and then the root manifest and entry fail the startsWith(root) check. A package the app itself exported can become unimportable.

Prefer an exact root manifest first (Object.hasOwn(raw, 'manifest.json') ? 'manifest.json' : nested match), and only fall back to a one-folder manifest when no root manifest exists.

## P2 — src/pack.ts:39-42
checkFiles counts text size with t.length, which is UTF-16 code units, not UTF-8 bytes. For example, 200,000 three-byte characters count as 200,000 but encode to 600,000 bytes, passing checkFiles while zipApp produces an archive whose unpacked size exceeds TOTAL and readPackage then rejects.

Measure non-binary entries by encoded byte length, e.g. use strToU8(t).length instead of t.length in the TOTAL calculation.

## P2 — src/pack.ts:52-58
zipApp never runs checkFiles or aggregate count/size validation, while readPackage enforces file-count, total-size, and reserved-name rules. A Pack with 51 files, code plus files over the limit, or a stale opposite reserved entry (main.js when ts is true, or main.ts when false) produces a ZIP that this app itself rejects on re-import.

Before zipSync, validate files with checkFiles, reject reserved entry names in files, and verify the total entry count and encoded byte total including code and manifest against the same limits readPackage enforces.

## P3 — src/pack.ts:91
parseZip returns only .pack and readAsset uses it for picked .zip files, discarding readPackage's verified flag. A package whose contents fail manifest integrity verification is therefore indistinguishable from a verified package to editor import callers, losing the corruption/tampering signal.

Propagate verified alongside the pack through parseZip/readAsset and warn or reject on mismatch, or make parseZip throw when an integrity block is present but verification fails.

## P3 — src/pack.ts:32-35
Wasm validation checks only the four magic bytes. A file containing just the magic, or magic followed by invalid version bytes, is accepted as a .wasm module and stored; failure is deferred until a runtime loader or guest code tries to use it instead of being reported at import.

Require at least 8 bytes and check the version bytes 4-7 are 01 00 00 00 in addition to the magic.

## P3 — src/render.tsx:210
flex(node) always returns an alignItems key, set to undefined when node.align is absent. In the row style array that later undefined entry overrides the intended alignItems: 'center', so rows without an explicit align stretch their children by default instead of centering them.

Include alignItems in flex(node) only when node.align is set, e.g. spread ...(node.align ? { alignItems: ALIGN[node.align] } : {}), so it cannot override the row default with undefined.

## P3 — src/render.tsx:225-227
The image minWidth is tied to node.height. A tall image with height 600 gets minWidth 600, wider than a phone's content area; alignSelf: 'stretch' cannot shrink it below minWidth, causing horizontal overflow or clipping.

Remove the height-derived minWidth (or cap the image with maxWidth: '100%') and let the stretched width determine the image width.

## P2 — app/edit/[id].tsx:39-44
The same app.code is passed to the editor as main.js or main.ts depending only on app.ts, while editor histories are keyed by that path. Toggling TypeScript therefore abandons the undo stack for the just-edited entry code, and toggling back resurrects the old stack, so Undo can act on a snapshot from the other mode instead of the latest edits to the same app.code.

Keep one canonical history key for app.code separate from the syntax-highlighting filename, or call editor.move(oldEntryName, newEntryName) in the TypeScript switch handler before save({ ts }) so the existing stack follows the code.

## P2 — app/edit/[id].tsx:90-96
When an imported package updates this same app, done.app is installed and the version buffer is cleared, but the tags and hosts local buffers are not. Those buffers take precedence over app.tags and app.hosts in the fields, so Settings shows pre-import values; typing in either field then saves the parsed stale buffer over the imported tags or hosts.

Add setTags(undefined) and setHosts(undefined) alongside setVersion(undefined) in this branch, and reset the same buffers whenever the edited app is replaced.

## P2 — app/edit/[id].tsx:69-75
showBinary builds a const declaration by sanitizing only non-word characters. The path 2024.wasm yields the invalid identifier 2024_wasm; distinct paths a-b.wasm and a_b.wasm both yield a_b_wasm and collide as duplicate declarations; an apostrophe also breaks the single-quoted host.wasm literal built on line 70. That invalid code is written and saved as the app code, so the mini-app can fail to parse or run.

Build the call with JSON.stringify(path), generate the identifier with a letter or underscore prefix such as wasm_<sanitized>, and choose a suffix until that declaration is absent from app.code before calling editor.write and save.

## P2 — app/edit/[id].tsx:83-88
The 1 MB guard treats an unknown picker size as 0. If file.size is undefined or null, execution reaches new File(file.uri).bytes() and loads the whole picked file before any length check in this flow, defeating ZIP_MAX and risking memory pressure or an out-of-memory crash on a large selection.

Reject when file.size is null or undefined or greater than ZIP_MAX before reading the file, and defensively throw if bytes.length exceeds ZIP_MAX before readAsset or inspect.

## P3 — app/edit/[id].tsx:115-122
removeFile unconditionally resets open to ENTRY after deleting any file, even when the deleted path was not open. If the user was editing lib/a.ts and deletes lib/b.ts from Files, switching to Code silently changes context to the entry file instead of retaining lib/a.ts.

Only reset when the deleted file is the open one, using if (open === path) setOpen(ENTRY); using open rather than current also covers a binary file opened through showBinary.

## P3 — src/code-editor.tsx:73-83
Only type() clears the jump flash. Mutations through apply(), such as indent/outdent and find-replace, and through step(), such as undo/redo, leave the flash selection with offsets from before the text shifted, so the highlight is drawn over the wrong characters in the new code until the path changes or typing occurs.

Call setFlash(null) centrally in apply() and in step() before onChange(text), rather than only in type().

## P3 — src/code-editor.tsx:51-57
The jump uses an untracked 300 ms timeout and marks the jump consumed before it fires. If the user switches file or code changes during that window, the callback still runs with a stale range and code closure and calls setSelection on whichever TextInput is current when it fires, misplacing the cursor and scroll position in the new file; it also does not restore sel.current with the native selection.

Store the timeout id, clear it from the effect cleanup and on path changes, and only mark the jump consumed after verifying the same jump and path at callback time; reschedule with current code if code changed, and set sel.current together with the native selection.

## P3 — src/launcher.tsx:11-11
The automatic tint index is computed modulo KEYS.length - 1, so the last accent can never be assigned to an app without an explicit tint, even though that accent is presented as a selectable color elsewhere.

Change `% (KEYS.length - 1)` to `% KEYS.length` so every accent is reachable.

## P2 — src/ui-schema.ts:109-109
Array.prototype.map skips holes in sparse arrays, so a sparse children array is copied without visiting or counting the missing entries; for example a navigation with Array(1) passes the 1-to-10 screens check while containing no screen. The same hole-skipping applies to the picker options and menu items validators.

Reject sparse arrays by checking every index is present (e.g. an index loop requiring Object.hasOwn(arr, i)) for children, picker options, and menu items before mapping or validating them.

## P2 — src/ui-schema.ts:107-107
Despite the clean-copy contract, leaf props are only shallow-copied: menu items arrays/objects and picker options arrays are retained by reference from the untrusted input, so mutating the original after parseUi changes the parsed tree's titles, actions, or options without revalidation.

When building the clean node, clone nested prop arrays and objects for menu and picker nodes (copy the options array and create new item objects containing only the validated fields) instead of retaining them by reference.

## P2 — src/workspaces.ts:10-18
Stored includes the legacy grid boolean, but synthesized Home always uses layout grid. A legacy library with grid:false therefore gets a grid Home instead of a list Home until Home is explicitly edited.

Derive the synthesized layout from the legacy setting: layout: lib.grid === false ? 'list' : 'grid'.

## P2 — src/workspaces.ts:68-79
repair spreads the stored workspace and only overrides apps, order, wide, layout, and accent. Legacy or corrupt non-string icon/background values therefore survive. Later optional-chain calls such as w.icon?.startsWith and w.background?.startsWith throw TypeError for numbers, booleans, arrays, and objects, repeatedly crashing export or workspace settings.

Explicitly validate remaining fields in repair: keep icon/background only when typeof string, shape only when circle, and byName/hideNames only when boolean; otherwise replace them with undefined or false.

## P2 — app/workspace.tsx:60-64
The membership patch is computed from render-time w.apps before the async update and setLib complete. Toggling two app switches before re-render makes the second patch omit the first toggle, so the first change is overwritten even though save merges the patch into the latest stored workspace.

Compute the new apps array inside the update callback from the latest stored workspace, or provide a dedicated toggleMembership update that derives apps from current state instead of capturing w.apps.

## P3 — src/workspaces.ts:25-30
saveWorkspace persists all from workspaces(lib), which includes a synthesized Home when no explicit Home is stored. Saving any non-Home workspace therefore materializes Home and freezes that snapshot, so Home stops following later legacy grid/byName changes even though Home itself was not edited.

Persist from the raw stored list lib.workspaces ?? [] plus an explicit Home only when present or when saving Home; apply the same raw-list approach in removeWorkspace.

## P3 — src/workspaces.ts:72-79
If stored data has 12 non-Home workspaces and no explicit Home, slice(0, LIMIT) keeps all 12 and workspaces() then prepends synthesized Home, producing 13 workspaces and violating LIMIT.

Slice the canonical list including synthesized Home, or slice saved non-Home entries to LIMIT - 1 when no explicit Home is present.

## P3 — src/workspaces.ts:86-89
exportWorkspace emits layout, accent, byName, icon, shape, and hideNames but omits background, and importWorkspace creates the new workspace without background. An accent background, which is a small string unlike photo data, is lost on export/import roundtrip.

Export non-data background analogously to icon, validate it against ACCENTS on import, and set background on the imported workspace.

## P3 — app/workspace.tsx:15-23
setError is only called by fail and is never cleared. After a transient load or save failure, later successful operations update lib but the stale error banner remains visible for the life of the screen.

Clear the error before each load/save attempt and on success, for example setError('') in the then handlers before setLib.

## P3 — src/npm.ts:21-25
alias is a plain object and bare checks alias[spec] by truthiness. Inherited Object.prototype members such as constructor, toString, and valueOf are truthy, so collect skips fetching a legitimately required package with one of those names and returns no alias for it.

Use a null-prototype alias object via Object.create(null) and/or Object.hasOwn(alias, spec), so inherited names are not mistaken for collected aliases and __proto__ can be stored as an own key.

## P3 — src/npm.ts:6-6
REQUIRE is a shared global regex. In add's replace callback, new URL(spec, url) can throw for a malformed spec; String.replace then leaves REQUIRE.lastIndex at the end of the match instead of resetting it. A later collect call in the same JS runtime starts matchAll at that stale offset and can silently miss earlier requires.

Avoid shared stateful regexes: create a fresh regex for matchAll/replace operations, or reset REQUIRE.lastIndex to 0 before matchAll and in a finally path around replace.

## P1 — src/net.ts:32-33
netFetch calls the fetcher before checking res.url. With fetch-style redirect following, the method, headers and body have already been sent to the redirect target before allow(res.url) can reject a host that is not user-allowed or an http downgrade, so the allowlist does not prevent disallowed requests.

Extend the Fetcher init contract with redirect:'manual' or redirect:'error', validate every redirect Location with allow() before following it, and implement correct redirect method/body handling or reject redirects.

## P2 — src/net.ts:34-35
The response body is fully materialized by await res.text() before BODY_MAX is checked. A hostile or compromised allowed host can stream a very large body within NET_TIMEOUT and exhaust memory before the 80 KB limit is applied.

Stream the response body, count bytes as chunks arrive, and abort/throw as soon as the limit is exceeded; a Content-Length pre-check can supplement but not replace streaming enforcement.

## P2 — src/install.ts:34-44
For a standalone JSON package, verified is derived solely from JSON.parse(text).integrity !== undefined and is then rendered as 'Checksums verified'. Presence of an integrity field is not a successful comparison against the code/files, so an arbitrary or mismatched integrity value can be presented as verified.

Make the JSON parser/pack reader return an actual verification result: compute the expected checksum over the canonical code/files, throw on mismatch, and set verified only when a present checksum matches.

## P3 — src/store.ts:48-55
packageSource uses a non-atomic check-fetch-store sequence with no in-flight deduplication. Concurrent calls for the same uncached URL can all miss the cache, download the package multiple times, receive different texts if the origin changes, and race on setItem so an older slower response can overwrite a newer cached value.

Keep an in-flight Promise map keyed by URL, share a single fetch/cache-store operation for concurrent callers, and delete the map entry in a finally block.

## P3 — src/store.ts:85-90
remove() deletes the library entry first and then sequentially awaits data, fs, secrets and notification cleanup. If any cleanup step rejects, the remaining steps are skipped and the deleted app no longer appears in the library for a UI retry, leaving orphaned data/secrets/notifications.

Attempt every cleanup step independently with per-step try/catch or Promise.allSettled over the queued jobs, collecting the first error and throwing only after all cleanup steps have been attempted.

## P2 — src/folder.ts:25-26
The cumulative size guard is checked only after item.bytes() loads the entire file. A picked folder containing a single file well above the 1 MB limit therefore has that file fully read into memory before 'Folder is too large' is thrown, defeating the limit and risking jank or OOM instead of a fast rejection.

Check the File object's size metadata before reading: reject when total + item.size > 1_000_000, keep the post-read length check as a backstop, and only call bytes() for files within budget.

## P3 — app/permissions.tsx:15-20
fail is the only code that sets error, and neither the successful load() handler nor a successful take() clears it. After any failure, a later successful reload or revoke leaves the old error banner displayed alongside current data for the life of the mounted screen.

Clear error on retry and success: call setError('') at the start of load/revoke attempts and in their success paths, including the load().then handler before setApps and after update/clearNotifications in take.

## P2 — src/fs.ts:7-16
fsApply explicitly handles fs.list, fs.read, and fs.remove, but every other method falls through to the write path. An unsupported or misspelled method such as fs.delete therefore creates or overwrites a file when supplied with a string instead of being rejected.

After the fs.remove branch, require method === 'fs.write'; throw an unknown-method error for any other method before treating value as file content.

## P2 — src/compile.ts:4-9
MODULE only detects import or export declarations at the start of a line. Valid JavaScript such as `function id(x) { return x; } export { id };` therefore takes the early return unchanged, leaving ESM export syntax in output that is supposed to be plain CommonJS and causing a syntax/load failure.

Replace the line-start-only heuristic with token-aware detection of import/export declarations at any statement boundary, or run the Sucrase imports transform for all JavaScript inputs instead of bypassing it.

## P3 — src/logs.ts:14-15
compilePlace recognizes only .ts and .js extensions, so errors from .tsx and .jsx files handled elsewhere return undefined and lose their source location. It also suppresses the filename only for main.ts, although compile() uses the synthetic main.js name for the JavaScript entry point.

Extend the extension alternation to ts, tsx, js, and jsx, preferably case-insensitively, and suppress the filename for synthetic main.ts and main.js entry points alike.

## P2 — src/keyboard.ts:10-13
keyboardWillChangeFrame is iOS-only in React Native. On Android it never fires, so inset remains at its initial value of 0 and content at the bottom of the view can remain hidden behind the keyboard.

On Android, listen to keyboardDidShow to compute the overlap and keyboardDidHide to reset the inset to 0; retain keyboardWillChangeFrame on iOS, and remove all subscriptions during cleanup.
