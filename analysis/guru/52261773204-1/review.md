# Code Review

Complete: False

Findings: 117

## P3 — eslint-report.json:1039
In the runPage VM harness, window is created as a separate property of the VM global context instead of being the global object, despite the comment stating that a browser window is the global object. Only setInterval is copied onto window, so page scripts that access window.document/window.setTimeout or rely on global var/function bindings becoming window properties behave differently from a browser.

Make the VM context itself the window object, e.g. build a single context with ReactNativeWebView, document, setInterval and then set context.window = context, or run the script with vm.createContext(window) after attaching document/setInterval to window.

## P3 — eslint-report.json:1039
This test asserts that a TypeError thrown inside required module x.js has line undefined, while the suite separately requires runtime errors to report the mini-app source line. The assertion enforces loss of line information for imported modules and would fail if the loader were fixed to report the correct line.

Have the module loader preserve line numbers for required modules and assert the actual line number (line 1 for null.y in x.js), e.g. ['TypeError', 'x.js', 1].

## P2 — eslint-report.json:1443-1449
The test 'a running app has no chrome unless chosen, revealed or broken' asserts that a broken app with dev tools enabled has exit:false, while two lines later it asserts that a broken app alone has exit:true. Since `dev` only adds the tools bar in the other cases, the expected result for { dev: true, broken: true } contradicts the stated rule that a broken app shows chrome (including the exit control). Either the assertion at line 1446 will fail against an implementation that keys `exit` off `broken`, or the host really suppresses the exit affordance for a crashed app whenever developer tools are open, leaving the user with no way out of a broken app in dev mode.

Make the expectation consistent with the rule and the `runChrome({ broken: true }).exit` assertion: expect `{ header: true, tools: true, exit: true }` for `{ dev: true, broken: true }`. If dev tools are deliberately supposed to take over the exit affordance, then document that rule in the test title and assert it explicitly (e.g. add a `{ dev: true, broken: true }` case next to a header-only case) instead of contradicting the broken-app-only expectation.

## P2 — app/index.tsx:156-160
Uninstalling an app never clears its scheduled local notifications. The update/rollback and deactivation paths call clearNotifications, but the destructive uninstall handler only removes the stored app and refreshes. Notifications scheduled by the removed app can still fire.

After remove(app.id) succeeds, clear notifications for app.id when app.notify is set, then refresh; handle notification-clear failure without leaving the app installed.

## P2 — app/index.tsx:162-168
replace() consumes update failures with fail and resolves, so setActive clears scheduled notifications immediately even if the disable update fails; swap() has the same issue because its .then runs after a failed replace. This can delete notifications while the app remains active. swap also invokes next(app) a second time.

Make replace return success or rethrow on failure, compute the updated app once, and call clearNotifications only after the store update has succeeded.

## P3 — app/index.tsx:352-358
The empty-list state checks only query, not active. When a tag chip is selected and no apps match, query is empty so the screen reports 'No mini-apps' or the workspace hint and shows Add/Choose actions instead of 'No matches'.

Treat query || active as an active filter when choosing the empty-state icon, message, and action visibility.

## P3 — app/index.tsx:259
The rename action verifies to.trim() but passes the original to to relabel, and it does not apply the 30-character cap used by newFolder. Surrounding whitespace and overly long folder names can be stored, producing folder names inconsistent with newly created ones.

Normalize once before relabeling, for example: const next = to.trim().slice(0, 30); if (next) relabel(name, next);

## P3 — app/index.tsx:161
After any update failure sets error, a later successful mutation updates lib via setLib but never clears error. The error banner can remain visible even though the retried or successful action has completed, until a focus refresh occurs.

Clear error in a shared setLib success path or in each mutation success callback.

## P2 — eslint-report.json:116
Embedded app/edit/[id].tsx:44 passes a callback that closes over `save`, but `save` is declared later at line 56. The identifier is in the temporal dead zone while `useCodeEditor` is invoked; if the hook calls the callback during initialization or an effect flush it throws a ReferenceError, and the React hook linter rejects this as a severity-2 error.

Move the `const save = ...` declaration above the `useCodeEditor` call, or pass a stable callback ref that is initialized before the hook is invoked.

## P2 — eslint-report.json:116
Embedded app/edit/[id].tsx:47 reads `file` and `app` inside the effect but depends only on `[at, !!app]`. If the route's `file` parameter changes while `at` is truthy and the app remains loaded, the effect does not rerun and the editor stays on the previous file. The `!!app` expression also makes the dependency non-static.

Extract a boolean such as `const hasApp = Boolean(app);` and depend on `[at, file, hasApp]`, or initialize `open` directly from `at`/`file` so changes are handled without an incomplete effect.

## P2 — eslint-report.json:116
Embedded app/edit/[id].tsx reloads `app` on focus but does not clear the local `tags`, `hosts`, or `version` state. Because the fields render `tags ?? app.tags...`, `hosts ?? app.hosts...`, and `version ?? app.version...`, after a rollback or external update the UI can continue showing stale local values instead of the newly loaded stored values.

When the focus reload completes, reset `setTags(undefined)`, `setHosts(undefined)`, and `setVersion(undefined)` before or alongside `setApp` so the fields reflect the reloaded persisted app.

## P3 — eslint-report.json:3
The committed ESLint report contains absolute developer home paths and embedded source. This leaks local environment information (`/home/bool/dexxx/adhdmaxx`) and makes the generated artifact non-portable across machines and CI.

Remove the generated report from the repository or generate it in CI with relative paths and without embedded `source`; add the report file to `.gitignore`.

## P2 — .github/scripts/codebase-review.py:266-271
guru_markdown() assumes result["parsed"] is a dict and calls .get() on it, while guru_partial() explicitly guards the same field with isinstance(parsed, dict). If the tool's JSON contains a non-dict `parsed` value (e.g. a list or string), guru_markdown raises AttributeError inside main()'s finally block. That aborts status.json writing and skips scrub_reports(), so the job exits via a traceback and the report files may remain in the report directory without secret scrubbing.

Guard the field the same way as guru_partial: `parsed = result.get("parsed"); rows = (parsed.get("findings") if isinstance(parsed, dict) else None) or recovered.get("findings") or []`, and wrap the finalization body so status.json and scrub_reports() always run even if markdown generation fails.

## P3 — .github/scripts/codebase-review.py:291-296
integer_input() only falls back to the default when the env var is unset. When the variable is set to an empty string (as occurs when an optional workflow_dispatch input is passed through to the environment without a value), os.getenv returns "", the regex rejects it, and the run fails with "REVIEW_... must be a whole number" instead of using the documented default.

Treat an empty value as unset, for example: `raw = (os.getenv(name) or "").strip() or str(default)`.

## P3 — .github/scripts/codebase-review.py:318-331
REVIEW_MODEL is stripped before use, but REVIEW_API_KEY is not, even though the live-mode check uses key.strip(). A secret with an accidental trailing newline or space passes validation and is then sent verbatim in the Authorization header and exported to the children as REPOLENS_API_KEY/CODE_REVIEW_API_KEY, causing header-validation or 401 failures that are reported only as a generic gateway preflight error.

Normalise the key at load time: `key = os.getenv("REVIEW_API_KEY", "").strip()` so the validation and all downstream uses agree.

## P3 — .github/scripts/codebase-review.py:179-186
Timeout handling signals the process group with SIGTERM and then waits only on the direct child, so SIGKILL is only sent when that child itself ignores SIGTERM. If the child exits but grandchildren ignore SIGTERM, the group is never SIGKILLed and keeps the stdout/stderr pipes open; the reader threads block, join(timeout=10) gives up, and the finally block closes output_file/log while those threads are still writing, leaving orphan processes alive after the step. In addition, os.killpg is unguarded, so a child exiting between proc.poll() and the kill raises ProcessLookupError out of run_command.

Wrap the kill in try/except ProcessLookupError, and after the timed wait always escalate with `os.killpg(proc.pid, signal.SIGKILL)` (ignoring ProcessLookupError) before joining the reader threads so the whole group and its pipe handles are torn down.

## P3 — .github/scripts/codebase-review.py:49-56
The env_without_keys() allowlist keeps TLS bundle variables but drops HTTP_PROXY, HTTPS_PROXY, NO_PROXY (and their lowercase forms). On runners that require an egress proxy, pip install, git fetch and the review tools' gateway requests bypass the proxy and fail with connection errors even though the runner itself is configured correctly.

Add HTTP_PROXY, HTTPS_PROXY, NO_PROXY, http_proxy, https_proxy and no_proxy to the allowlist so proxied runners work while still excluding credentials/tokens.

## P3 — .github/scripts/codebase-review.py:95-96
snapshot() spawns a separate `git cat-file blob` process for every eligible file, so snapshot creation costs one git process per file. In a large repository this dominates runtime (thousands of process spawns) and grows linearly with file count.

Read blobs through a single `git cat-file --batch` process fed the selected oids on stdin, or use `git archive` for the selected paths, instead of one subprocess per file.

## P2 — eslint-report.json:469
In the embedded src/code-editor.tsx, the search-reveal effect depends only on [current, query, finding] while reading matches (derived from code) and reveal. When code changes with Find open and the normalized current index stays the same, matches can move or appear without the effect rerunning, so the active match is highlighted but the editor does not scroll to it.

Depend on the active match position (or matches) and a stable reveal callback so the effect reruns whenever the current match changes location.

## P2 — eslint-report.json:469
In src/code-editor.tsx, jump suppression compares only jumped.current === jump.at, and the path reset effect never clears jumped.current. Switching from a file that consumed jump at value 'x' to another file whose jump also has at 'x' returns early, so the second jump is never selected or revealed. The effect also omits jump and reveal from its dependency array, so a changed jump.line/path with the same at is ignored.

Reset jumped.current on path changes or key the consumed marker by `${path}:${jump.at}`; include jump and reveal in the dependency list or stabilize reveal.

## P2 — eslint-report.json:469
src/code-editor.tsx reads histories.current during render and captures that history value for the undo/redo handler. Mutations of histories.current that do not coincide with a re-render (for example a no-op write, move, or forget) leave step using a stale history, which can produce incorrect undo/redo behavior; this also violates React's ref-during-render rule.

Read histories.current.get(path) inside the write and step event handlers at event time, or keep history in React state instead of reading the ref during render.

## P3 — eslint-report.json:469
The [path] effect synchronously calls setIndex(0) and setFlash(null) after every path change, causing an extra cascading render on each file switch; this is also flagged by react-hooks/set-state-in-effect.

Key the editor state by path or reset index/flash in the navigation handler before changing path so the state is correct on the first render.

## P3 — eslint-report.json:347
In the embedded app/settings.tsx, preference changes update local state optimistically before persistence. If update() rejects, fail only sets the error banner while prefs/theme remain changed, so the UI shows an unsaved value that will revert on reload; the stale error is also not cleared by later successful updates.

Await update() and revert prefs (and reapply the previous theme) in the catch path, and clear the error after successful persistence.

## P2 — src/core.ts:386-394
The guest render path rolls the handler-table stack back to a snapshot captured before the render started: `before = tables` then, on failure, `tables = before`. Because `set()` clears `queued` before awaiting, a second `set()` can start render2 while render1 is still awaiting the host `ui.render` reply. If render1 later rejects (host error, size limit, etc.), its catch block writes back the pre-render1 array and discards render2's already-installed table. Subsequent taps/inputs that carry render2 handler ids then resolve no handler in `window.__ui` (`tables.find(t => t.has(id))`) and are silently dropped until some later render happens.

Remove only the failing table instead of restoring a stale snapshot, e.g. `catch (e) { tables = tables.filter((t) => t !== table); throw e; }`, or only restore when `tables[0] === table` so a newer in-flight render's table is never clobbered.

## P3 — src/core.ts:319
The guest bootstrap converts every packaged `.wasm` file with `atob(...)` at top level inside the single IIFE, with no try/catch. A malformed or non-base64 `.wasm` payload (untrusted package content) throws `InvalidCharacterError` and aborts the entire guest script before `call`, `window.__reply` and the SDK are installed, so the app never starts and no error is ever posted to the host.

Wrap the decode in a per-file try/catch (like the HTML/asset loop does with `broken`): on failure leave the entry as-is or push the error into `broken` and continue, so one bad asset does not kill the whole guest.

## P3 — src/core.ts:108
The ID suffix is taken as `Math.random().toString(36).slice(2, 6)`, but the base-36 representation of a random value is not fixed-width: values such as `0.5` produce `"0.i"`, so the suffix is a single character instead of four (`(0.5).toString(36).slice(2,6) === 'i'`). IDs are the storage key for app data, so a shorter-than-expected random part, combined with two apps created in the same millisecond, increases collision risk and can make one app read/write another's data.

Use a fixed-width random suffix, e.g. `crypto.getRandomValues(new Uint8Array(4))` hex/base36, or pad the random part (`.slice(2, 6).padEnd(4, '0')`) before appending.

## P2 — References/Workspace/compactappgriddark.html:8
The page loads the Tailwind Play CDN and compiles utility classes in the browser at runtime. The Play CDN is documented as not for production: every page load downloads a large script, generates CSS after first paint (visible FOUC/unstyled flash), and adds a hard third-party runtime dependency that will break the whole layout if cdn.tailwindcss.com is blocked or unavailable.

Precompile the Tailwind build (CLI/PostCSS) against this config and link the generated static CSS file from the document head, removing the CDN script and the runtime config script.

## P3 — References/Workspace/compactappgriddark.html:3
The viewport meta sets maximum-scale=1.0 together with user-scalable=no, which prevents users from pinch-zooming. On mobile this breaks the standard accessibility requirement (WCAG 1.4.4) and makes the 10-11px grid labels unreadable for low-vision users.

Use "width=device-width, initial-scale=1.0" and drop maximum-scale/user-scalable so browser zoom remains available.

## P3 — References/Workspace/compactappgriddark.html:134
The body applies the `select-none` utility (user-select: none), which is inherited by the search input at the bottom of the page. On WebKit/iOS this prevents placing the caret or selecting typed text in the search field, so the search box behaves incorrectly even though it is meant to be editable.

Remove `select-none` from body (or add `select-text` to the #searchInput element) so text selection and caret placement work inside inputs.

## P3 — References/Workspace/compactappgriddark.html:134
The body has a hardcoded minimum height of 884px combined with `flex flex-col justify-between`. On devices whose layout viewport is shorter (e.g. 375x667 iPhone SE), the page becomes taller than the screen and introduces ~217px of forced scrolling/empty space below the bottom bar, instead of fitting the viewport as the `justify-between` layout intends.

Replace `min-h-[884px]` with a viewport-relative height such as `min-h-screen` / `min-h-[100dvh]` so the layout adapts to every device height.

## P3 — References/Workspace/compactappgriddark.html:327-334
The only text input on the page is labelled solely by its placeholder attribute. Screen readers have no durable accessible name for the control, and the name disappears as soon as the user types, so assistive-technology users cannot identify the field.

Add an explicit name, e.g. `<label class="sr-only" for="searchInput">Search apps and scripts</label>` or `aria-label="Search apps and scripts"` on the input.

## P2 — eslint-report.json:750-759
src/render.tsx:43 (Sheet) resets its local `dismissed` flag inside a useEffect that calls setDismissed. This triggers the react-hooks/set-state-in-effect error reported in the run (errorCount: 2 for this file), so the lint gate fails, and it causes a cascading extra render every time a sheet is closed by the guest. The reset is needed (without it a swipe-dismissed sheet whose `open` later flips false->true would never show again), but it does not belong in an effect.

Drop the effect and use React's render-phase state adjustment, which is re-run automatically when `node.open` changes: `if (!node.open && dismissed) setDismissed(false);` right after the useState call. This keeps the reset semantics, removes the extra render pass, and clears the lint error.

## P2 — eslint-report.json:760-769
src/render.tsx:146-147 (useScreens) writes `latest.current = count` during render. This is flagged as react-hooks/refs and fails lint, and mutating a ref during render is unsafe under concurrent rendering/StrictMode (a discarded render still leaves the ref mutated). The ref is also unnecessary because `dismiss` is recreated on every render and could simply close over `count`.

Remove the render-time ref write. Either read `count` directly in `dismiss` (`const next = popped(total, count, index, dismissCount); if (next === count || root?.type !== 'navigation') return; setPop({ total, count: next }); press(root.onBack);`) or, if the same-tick guard is required, keep the ref in sync inside `useEffect(() => { latest.current = count; }, [count]);` and never assign it in the render body.

## P2 — eslint-report.json:777
src/render.tsx:60-65 (useSynced) detects guest echoes by keeping the last 50 values ever sent and skipping any remote value that appears anywhere in that window (`!echoed(sent.current, remote)`). Once the user has produced a value once, any later legitimate guest-driven update equal to any value in that window is silently discarded and the control keeps showing stale local state. This is easy to hit with small domains: for a Toggle, after the user flips it off and on, both `true` and `false` are in `sent`, so the guest can never programmatically change that toggle again until the component remounts; the same applies to a Stepper over a small range or a Picker with few options, and to an Input whose value the guest resets to a previously typed string.

Track only the most recent locally sent value instead of a 50-entry history and clear the pending marker once it is echoed, e.g. `const sent = useRef<{ pending: boolean; value: T }>({ pending: false, value: initial });` with the setter doing `sent.current = { pending: true, value: next }; setLocal(next);` and the effect applying `remote` unless `sent.current.pending && Object.is(sent.current.value, remote)` (in which case it just clears `pending`). That way a later guest value that happens to equal an older local entry is still applied.

## P2 — References/Workspace/classicappgriddark.html:8
All styling is generated at runtime by the Tailwind Play CDN script. The page ships no compiled CSS, so it renders completely unstyled until the CDN script downloads and JIT-compiles the config, and it renders unstyled permanently if the CDN is blocked, offline, or slow. The script is also loaded without an integrity hash or crossorigin attribute, so a compromise of that CDN injects arbitrary script into every page load.

Build the Tailwind CSS ahead of time (or inline a static stylesheet generated from this config) and serve it from the app bundle; if the CDN must stay, add an integrity and crossorigin attribute on the script tag.

## P3 — References/Workspace/classicappgriddark.html:3
The viewport meta disables user scaling with maximum-scale=1.0 and user-scalable=no, preventing users from pinch-zooming the 11.5px app labels and other small text on mobile. This fails the standard text-resize accessibility requirement.

Drop maximum-scale and user-scalable=no and keep only width=device-width, initial-scale=1.0, relying on the touch-action/select-none styling for gesture control.

## P3 — References/Workspace/classicappgriddark.html:63-71
The theme overrides Tailwind's `borderRadius` scale so `DEFAULT` is 12px (instead of 4px). The folder thumbnails use bare `rounded` on the 2x2 mini-icon cells (about 19x19px inside a w-14/h-14 folder with p-1.5 and gap-1), so the 12px radius is clamped to half the box size and those cells render as circles rather than subtly rounded squares.

Do not redefine `DEFAULT` in the borderRadius scale for this purpose; introduce a named token (e.g. 'tile': '12px') for the large surfaces and set the folder mini-cells to a small explicit radius such as `rounded-[6px]` or `rounded-sm` so they stay square-ish.

## P2 — app/run/[id].tsx:115
`statusRef` and `devRef` are written in the component body, so `.current` is mutated during render. With concurrent rendering or an abandoned render, these refs can retain values from a render that never committed, and event/effect handlers can observe stale or mismatched `status`/`dev` values. This violates React's ref rules and is reported by `react-hooks/refs`.

Move the ref updates into `useEffect`/`useLayoutEffect` keyed on `status` and `dev` (or use a latest-value hook that updates in an effect), and do not assign `.current` during render.

## P3 — app/index.tsx:19
`HOME` is imported but never referenced, producing an ESLint warning and leaving a dead binding in the module import list.

Remove `HOME` from the import list, or use it where the default workspace constant was intended.

## P2 — app/run/[id].tsx:174-180
The compile effect's success path commits shared refs after awaits without rechecking the cleanup flag. If the app or screen changes while collect/loadState is pending, the stale effect still overwrites saved.current (and buildMs.current), potentially replacing the newer app's saved state; a later restart then injects the wrong saved data via setKeep(saved.current).

Capture the loaded value locally and check `if (left) return;` immediately after every await before mutating `saved.current` or `buildMs.current`; only commit when the effect still represents the current app.

## P2 — app/run/[id].tsx:316-323
After waiting for `update(...)`, the permission handler unconditionally pushes the granted key into the shared `grants` ref without rechecking the current run/app. If focus moves to another app during the pending write, the key can be appended after the next app has reset grants, allowing that app to satisfy permission checks without prompting.

Capture the run/app identity before awaiting `update` and re-check it afterward before mutating `grants`; avoid a mutable grants ref shared across apps or key pending grants by app id and discard them when the id changes.

## P2 — app/run/[id].tsx:262-263
Only `Stopped` is treated as terminal. An error message sets status to `Failed` but does not cancel active calls/requests/events, and the WebView remains mounted; subsequent messages still pass this guard and can continue dispatching host methods. Busy calls during failure also suppress the stall watchdog.

Make failure terminal: call `cancel()` and clear pending work when handling an error, reject or ignore further guest messages for failed runs, and unmount/disable the failed guest while preserving the error UI.

## P2 — app/run/[id].tsx:234-243
The stall watchdog returns only for `Stopped` and finished scripts, not for `Failed`. After a runtime error with a prior ping, it later calls `stop('Stopped: app not responding')`, overwriting the real `Failed` status and adding a misleading second error; compile failures retain the interval even though no guest exists.

Exclude `Failed` (and other terminal states where appropriate) from the watchdog effect, or explicitly stop/clear the interval when transitioning to `Failed`.

## P2 — sdk/manifest.schema.json:11
The id pattern accepts path-special values such as `.` and `..` because `.` is allowed anywhere. IDs are interpolated into route paths like `/run/${target.id}` and `/edit/${id}`, so such IDs normalize to current/parent routes; if IDs are also used as storage or package filenames, dot-segment traversal is possible.

Require an alphanumeric first character and reject `.`/`..` and trailing dots, for example by switching to a pattern like `^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$` plus validation that disallows trailing dots.

## P2 — sdk/manifest.schema.json:5-10
The schema only requires `manifest` and `name`; neither `code` nor `entry` is required, both can appear together, and empty strings pass. A manifest with no package payload or with both package forms validates even though it cannot be loaded consistently.

Enforce exactly one package form using `oneOf` with `code` or `entry` required, and add `minLength: 1` to both string schemas.

## P2 — References/Workspace/groupedapplistdark.html:8
The page depends on the Tailwind Play CDN, which is a browser-side JIT compiler explicitly documented as not for production. Every load must first fetch and execute this third-party script and then generate CSS at runtime, causing a flash of unstyled content and a much slower first paint; because it is loaded without an integrity hash or versioned lock, a compromise of the CDN (or an outage of it) directly affects this page, which renders unstyled/broken when the script is blocked.

Compile the stylesheet at build time with the Tailwind CLI (using the same config already inlined here) and ship a static, hashed CSS file referenced via <link rel="stylesheet">, removing the CDN script entirely.

## P3 — References/Workspace/groupedapplistdark.html:3
The viewport meta disables pinch-zoom (maximum-scale=1.0 and user-scalable=no). On iOS/Android this removes the only way for low-vision users to enlarge the search field, app names and descriptions, which are rendered at 12-14px.

Use <meta name="viewport" content="width=device-width, initial-scale=1.0"> and drop maximum-scale/user-scalable; keep the layout usable at zoomed sizes instead of blocking zoom.

## P3 — References/Workspace/groupedapplistdark.html:365-372
The search handler only toggles each row's display style, so group containers and dividers are not updated. When a query matches nothing in a group, the section heading still shows and its rounded, bordered container renders as an empty card (only its 1px borders remain). When the first row of a group is filtered out, the newly first visible row still gets Tailwind's divide-y top border (the selector is `:not([hidden]) ~ :not([hidden])`, and display:none does not match `[hidden]`), so the line doubles up against the card's own border.

After hiding rows, walk each `<section>`, hide it (e.g. `section.hidden = !section.querySelector('.list-row:not([hidden])')`) when no row matches, and hide filtered rows with the `hidden` attribute (or a CSS class) instead of inline display so divide-y's `:not([hidden])` selector skips them.

## P2 — src/install-flow.ts:28-31
The module-level `job` is never cleared when its `done` callback settles. After an install review completes or is cancelled, `pendingInstall()` continues returning the completed job and retaining its closures, so re-entering the install route can reopen a stale review and invoke an already-settled callback.

Wrap the resolver so settling clears the current job, e.g. `const finish = (result) => { if (job?.done === finish) job = undefined; done(result); }; job = { ...inspection, installed, join, done: finish };`.

## P2 — src/install-flow.ts:24-27
The early-return path for a non-promoted plain script commits without cancelling any existing pending review. If another install review is already pending, its Promise remains unresolved and its stale job stays in `job`, allowing an outdated install screen to complete later.

Cancel and clear any pending job before the early return, e.g. call `job?.done(null); job = undefined;` near the start of `installPicked`, before loading or committing.

## P2 — References/Workspace/workspaceeditdark.html:347-351
The Remove button does not remove the item from the active workspace or move it to Suggested; it only toggles the row opacity between `0.4` and `1`. Workspace membership therefore cannot be changed through this control.

Remove the row from the active list (and update workspace state/counts) on remove, optionally moving the entry into the Suggested list; do not represent removal solely with opacity.

## P2 — References/Workspace/workspaceeditdark.html:354-358
The Add button adds `bg-claude-orange` and `text-dark-on-primary` while retaining the existing `bg-dark-surface-container-high` and `text-dark-on-surface` classes. These are conflicting Tailwind utilities, so the computed color depends on generated stylesheet order and the active-state toggle may not visibly change the button.

Use mutually exclusive state classes (remove the old background/text classes when enabling the active state, or drive styling from `aria-pressed`/`data-state`), so only one background and text color utility applies at a time.

## P2 — References/Workspace/workspaceeditdark.html:171-173
The Done button has no id/class hook and no click handler in the page script. Clicking it does nothing, so the user cannot dismiss the edit sheet or apply workspace changes.

Give the Done button an identifier or class and attach a click handler that persists the workspace edits and closes/dismisses the editing sheet.

## P2 — src/compile.ts:12
JSX is sniffed only for files whose basename is main.js/main.ts. A packaged .js dependency that contains JSX is compiled without the JSX transform, so Sucrase throws on JSX syntax; if that file has no import/export, it is returned untransformed and fails at runtime.

Detect JSX for every .js/.ts source, not only a main.* basename, or retry the transform with the jsx transform enabled on parse failure for all JS/TS files.

## P2 — src/compile.ts:3
The JSX tag-name pattern rejects hyphens, colons, and dollar signs. Valid JSX using custom elements such as <my-element></my-element> or namespaced tags is not detected for main.js/main.ts entries, so compilation is attempted without the JSX transform and fails on valid input.

Allow '-', ':', and '$' in JSX tag names (for example [A-Za-z][\w.$:-]*) or make JSX compilation fall back to enabling the JSX transform on parse errors.

## P2 — src/compile.ts:52
Packaged JavaScript files that compile.ts returns unchanged are never syntax-validated, unlike the entry file. For example compile('', {'bad.js': 'const = ;'}) succeeds and emits invalid CJS; the error only appears when the module is loaded.

When strip returns a JS/TS file unchanged, run the same check validation used for the main entry and include the file path in the thrown error.

## P2 — References/Workspace/compactapplistdark.html:133
The body is forced to at least 884px instead of the viewport height. On devices shorter than 884px the bottom search/home-indicator block is pushed below the fold and the page scrolls; on taller devices the flex footer is no longer pinned to the bottom.

Replace min-h-[884px] with min-h-screen or min-h-[100dvh] and remove the stitch metadata; add safe-area padding if the bottom controls should remain pinned on notched devices.

## P2 — References/Workspace/compactapplistdark.html:8
The page loads an unpinned third-party Tailwind Play CDN script at runtime and performs client-side CSS generation. In production this adds a supply-chain dependency without integrity checking, blocking network/JIT overhead, and causes the entire UI to be unstyled if the CDN is unavailable.

Build the Tailwind stylesheet at build time and ship a local hashed CSS asset; if an external script is unavoidable, pin a version and add integrity and crossorigin attributes.

## P3 — References/Workspace/compactapplistdark.html:3
The viewport setting disables pinch zoom (maximum-scale=1.0, user-scalable=no), preventing low-vision users from enlarging the interface.

Remove maximum-scale and user-scalable=no, or set user-scalable=yes, and keep the layout responsive.

## P1 — eslint-report.json:322
The 10-second startup guard is armed as soon as built?.html exists and is only cleared/recomputed when status/run/app/built?.html/waiting change. Pings do not re-run the effect (beat is a ref), the timeout callback never inspects beat, and guest 'ui.render' calls only pause the countdown without disarming it. Consequently every mini-app that stays in the 'Running' state longer than ~10 s of wall time (excluding host-call time) is forcibly killed with 'Stopped: startup took over 10 s', even when it is responsive and pinging (e.g. a clock, timer, game or any interactive app left open).

Disarm the startup timer once the guest proves it is alive, e.g. track the first ping in state (setReady(true) in the 'ping' branch, include it in the effect deps and return early when ready), or at minimum guard the callback: `if (!beat.current) stop('Stopped: startup took over 10 s')`, and clear the timer when the first ping/heartbeat arrives.

## P2 — eslint-report.json:322
chooseFilter unconditionally calls ActionSheetIOS.showActionSheetWithOptions and Alert.prompt. On Android ActionSheetIOS throws ('ActionSheetIOS is not supported on Android') and Alert.prompt is undefined, so tapping the console's Filter action on Android crashes the run screen.

Branch on Platform.OS: keep ActionSheetIOS/Alert.prompt for iOS and use Alert.alert (or a cross-platform sheet/modal) with explicit buttons plus a text input for the search option on Android.

## P3 — eslint-report.json:322
The focus effect calls restart() even when the app is not found or is disabled. restart() sets status to 'Running' while app is null, so the header shows the dev tools and a Stop (then Restart) control for a mini-app that never loaded, and the status state misrepresents the 'Mini-app not found'/'Deactivated' state.

Only call restart() when `found && !found.disabled`; otherwise set status to a non-running terminal state (e.g. 'Stopped') and clear ui/logs so the header does not offer Stop/Restart for a missing app.

## P3 — eslint-report.json:326-332
The checked-in lint report records that app/settings.tsx imports `Stack` from expo-router without ever using it, leaving dead code and a persistent warning in the committed report.

Remove the unused `Stack` import from app/settings.tsx (or use it if a header configuration was intended).

## P2 — src/read-capped.ts:3-5
When the picked file reports no size (`size` is null, which the file's own comment says pickers may do), `(file.size ?? 0)` evaluates to 0, so the pre-load cap check always passes and `file.bytes()` loads the entire file into memory before the post-read length check runs. Picking a very large file can therefore exhaust memory / crash the app instead of being rejected with the message.

Do not treat an unknown size as 0. When `file.size` is null, either reject outright or read in bounded chunks (e.g. stream/slice up to `max + 1` bytes) and throw as soon as the accumulated length exceeds `max`, so the whole file is never materialized.

## P3 — app/edit/[id].tsx:84-88
The focus effect reloads `app` from storage (for permissions or a rollback, as the comment states), but the local input-override states `tags`, `hosts` and `version` (declared at lines 30, 37-38 and used as `value={tags ?? app.tags?.join(', ') ?? ''}` etc.) are never reset. If the user typed in those fields earlier in the session, then the app changed externally (rollback or in-place update from another screen return), the fields keep showing the old typed text instead of the persisted values, hiding the restored state. The in-app import path explicitly resets them (lines 133-135), showing the reload path is inconsistent.

Clear the local override states whenever a fresh app is loaded in the focus effect, e.g. call `setTags(undefined); setHosts(undefined); setVersion(undefined);` together with `setApp(...)` (or key those overrides to the reloaded app/version).

## P3 — app/edit/[id].tsx:60-66
The success handler of `save` only reports 'Saved' if it is still the newest write (`mine === writes.current`), but the rejection handler has no such guard. If an older write fails after a newer save has succeeded or is still in flight, the status is overwritten with 'Not saved' and `fail` sets the `error` state, which is never cleared anywhere, so the error banner stays on screen for the rest of the editing session. The optimistic `setApp` update is also never rolled back on failure.

Guard the rejection branch with the same generation check (`if (mine !== writes.current) return;`), roll back or reload `app` from storage when the newest write fails, and clear `error` on a subsequent successful load/save.

## P1 — .github/scripts/consolidate-reviews.py:14-15
`write()` follows an existing symlink because it uses `Path.exists()`/`read_text()` and then `Path.write_text()` without checking `is_symlink()` (unlike `read()`). A committed or locally created symlink at any output path such as `analysis/consolidated/statuses.json` causes consolidation to overwrite the symlink target, or create it for a dangling link, enabling arbitrary file writes outside the output directory.

Reject or unlink output paths when `path.is_symlink()` before reading/writing, and ensure parent components resolve inside the intended output root.

## P2 — .github/scripts/consolidate-reviews.py:207-214
The early-return check keys only on the source fingerprint and existence of `BACKLOG.md`, and returns before reading `statuses.json`. After a user edits statuses, rerunning without `REVIEW_REFRESH=true` prints that the backlog is current and leaves `BACKLOG.md`, `STATUS.md`, batch files, and `statuses.json` stale, so marked fixes are not reflected in generated output.

Include the `statuses.json` content or hash and the other expected outputs in the freshness check, or limit the early return to skipping the AI request while still regenerating local files from statuses.

## P2 — .github/scripts/consolidate-reviews.py:18-24
`read()` returns whatever JSON type is stored, but callers assume an object and call `.get()` directly (for example `previous.get("fingerprint")` and `read(statuses.json).get("records", {})`). A valid non-object file such as `[]`, `null`, or a JSON string raises an uncaught `AttributeError` because `main` only catches `OSError`, `ValueError`, and `TypeError`, aborting consolidation.

Return `{}` unless the parsed value is a `dict` in `read()`, or validate the parsed value before calling `.get()` in both callers.

## P2 — app/workspace.tsx:82-86
The background picker passes the literal `'photo'` asserted as `'none'`, which is an invalid TypeScript literal assertion (TS2352). At runtime `'photo'` is also not a key in the supplied `Chips` options (`none` plus `ACCENTS`), so a workspace with a photo background never matches a chip value and the value is typed incorrectly.

Add an explicit `photo` option/value and handle it in `onPick`, or pass a correctly typed value supported by `Chips` instead of asserting `'photo'` to the unrelated literal `'none'`.

## P2 — src/render.tsx:248-251
DateTimePicker is given `onValueChange`, but @react-native-community/datetimepicker uses `onChange`; the current prop is not part of the native component API, so date changes are never reported (or typechecking fails). The callback also dereferences `date` without handling the optional undefined date that dismiss/cancel events can provide.

Use `onChange={(event, date) => { if (!date) return; setValue(date.getTime()); press(node.onChange, date.getTime()); }}` and guard against an undefined date.

## P2 — src/render.tsx:269-274
`dismiss` computes the new hidden count using `dismissCount`, but notifies the guest with only one `press(root.onBack)`. The navigation schema exposes `onBack` without a count and says to remove the last screen, so when `onDismissed` reports `dismissCount > 1` the guest removes one screen while the native stack hides several; the next render resets `pop.count` because `total` changed, causing dismissed screens to reappear or leaving the guest/native stacks inconsistent.

Notify the guest once per dismissed screen (or extend `onBack` to accept `dismissCount`) so the guest removes the same number of screens that the native stack dismissed, and avoid resetting the hidden count until the guest stack has synchronized.

## P3 — src/render.tsx:187
Stepper arithmetic is hard-rounded to six decimal places. Any `step` smaller than 1e-6, or a current value with more than six fractional digits, computes `next === value` and permanently disables both controls; existing values are also rounded on each step despite the schema placing no precision limit on `step` or `value`.

Round only to the precision required by `step`/`value` (or avoid the fixed 1e6 rounding and use an epsilon comparison) instead of truncating all values to six decimal places.

## P2 — src/workspaces.ts:56-60
workspaces() synthesizes Home with a hard-coded 'grid' layout and reads only lib.byName; it never uses lib.grid even though Stored.grid exists and the comment says Home should follow the older grid setting. A stored library with grid: false therefore shows Home as a grid instead of a list until the user edits Home.

Derive the synthesized Home layout from lib.grid (for example, lib.grid === false ? 'list' : 'grid') while keeping the lib.byName fallback.

## P2 — src/workspaces.ts:157,202
exportWorkspace keeps any non-data icon, including emoji or typed text that IconPicker accepts, but importWorkspace restores an icon only when it is one of SYMBOLS. Exporting and re-importing a workspace with an emoji/custom icon silently drops that icon.

Accept the same bounded icon forms on import as the picker/export use, or exclude non-SYMBOLS icons in export as well so both directions agree.

## P2 — src/workspaces.ts:84,126
members() treats a missing apps field as 'all apps' (w.apps ? ... : apps), but repair() rewrites a missing or non-array apps field on a non-Home workspace to []. A type-valid or legacy non-Home workspace without apps therefore loses all of its apps after repair.

Make repair() and members() agree: preserve undefined for missing apps if it means all apps, or populate it with all current app ids; only convert explicit invalid arrays to an empty list.

## P3 — src/launcher.tsx:13,43
appTint computes a stable accent for apps without a chosen tint, but AppIcon passes neutral={!app.tint}. Squircle ignores tint when neutral is true, so uncolored apps render neutral and the computed fallback color is never displayed.

Pass neutral={false} when the appTint fallback should be used, or remove the appTint fallback/comment if neutral is the intended default.

## P2 — src/pack.ts:75-82
zipApp validates only the file names and sizes in `files`; it decodes `.wasm` strings with `fromBase64` but never checks that the decoded bytes are a valid WebAssembly module. An app containing arbitrary base64 in a `.wasm` file exports successfully, while `readPackage`/`encodeAsset` rejects the generated archive with `Not a WebAssembly module`, breaking the export/import round trip.

Validate decoded `.wasm` bytes in `zipApp` (or in `checkFiles`) with the same magic-header check used by `encodeAsset`, and reject invalid base64 before writing the archive.

## P3 — src/pack.ts:72-80
`zipApp` writes `name` into the manifest without checking that it is a non-blank string, but `readPackage` rejects packages where `!m.name.trim()`. Exporting an app with an empty or whitespace-only name therefore produces an archive that cannot be imported.

Validate `typeof name === 'string' && name.trim()` at the start of `zipApp`, matching the check in `readPackage`, before constructing the manifest.

## P3 — src/pack.ts:58-64
`checkFiles` validates each path independently and does not reject a file whose path is also a directory prefix of another file, such as accepting both `a.js` and `a.js/b.js`. `fileTree` then renders a file and folder with the same prefix, and extracting the exported archive on a normal filesystem fails because a path cannot be both a file and a directory.

After collecting paths, reject any path that is a directory prefix of another path: for every path `p`, ensure no other path starts with `${p}/`.

## P2 — src/code-editor.tsx:114-124
The path-reset effect clears selection and pending state but does not reset `jumped.current`. If an error jump to file A uses `jump.at`, then the user navigates to another file and back to A with the same jump object, the jump effect returns early because `jumped.current === jumpAt`; the error line is no longer selected, flashed, or scrolled into view.

Reset `jumped.current = ''` in the `[path]` reset effect, or key the recorded jump by both path and `at` so returning to a previously jumped file jumps again.

## P3 — src/code-editor.tsx:50-51,92-100
Line width is capped at `MAX_WIDTH`, so long logical lines wrap into multiple visual lines, but line numbers and `reveal` still assume one visual line per logical line (`line * lineHeight`). In files with long lines, subsequent line numbers become misaligned and scroll-to-line/jump positioning lands at the wrong vertical offset.

Account for soft-wrapped visual rows when rendering line numbers and computing `reveal` offsets, or avoid line wrapping by using a rendering approach that does not cap the text width.

## P2 — app/run/[id].tsx:113-115
The component mutates refs directly in the render body (`statusRef.current = status; devRef.current = dev;`). With React's concurrent renderer, a render that is discarded or replayed (StrictMode double render, interrupted transition, Suspense retry) still overwrites these refs, so async callbacks and effects that read them (compile completion handler, log handler, back/stop handling) can observe `status`/`dev` values from a render that was never committed. The `react-hooks/refs` rule treats this as an error (part of the 9 errorCount for this file), so `eslint` also fails the lint gate.

Do not assign refs during render. Sync them in an effect instead: `useEffect(() => { statusRef.current = status; devRef.current = dev; }, [status, dev]);` (or extract a shared `useLatest` helper and use it for both refs).

## P2 — app/run/[id].tsx:243-244
`keyboard.inset` is read during render (flagged as 'Cannot access ref value during render' at 243:16, 244:67 and 276:8) and is used to compute `paddingBottom` and, at line 276, to decide whether the console panel is rendered. A ref-backed value read during render does not schedule a re-render, so when the soft keyboard opens or closes the padding and console-visibility decision can keep the stale inset, leaving content obscured by the keyboard.

Expose the keyboard inset as React state from the keyboard hook (subscribe to keyboard show/hide and `setInset`), read that state during render, and keep the ref only for the native view handle passed to `ref`. If the hook must stay ref-based internally, have the component subscribe to the value and store it in `useState`.

## P2 — src/ui-schema.ts:4
parseUi enforces only a node-count limit and a per-image length limit, with no aggregate payload budget. A guest can submit 500 image nodes, each just under 2,000,000 characters, and the tree passes validation while requiring roughly 1 GB of data URLs to be cloned, regex-scanned, and retained by the host, enabling memory or CPU exhaustion.

Track cumulative text/image characters or bytes while visiting nodes and reject the tree once an aggregate budget is exceeded, in addition to applying the per-node limits.

## P2 — src/net.ts:49-51
When the Reply has no streaming body, bodyOf calls res.text() with no size cap. The size check happens only after the entire body has been buffered, so an allowed server that omits or understates Content-Length can force the host to allocate an arbitrarily large response before the 80 KB check runs.

Require a streaming body for responses with unknown or large Content-Length, or reject the fallback path when the response lacks a usable stream so the byte cap can be enforced before buffering.

## P3 — src/net.ts:98-110
Redirect responses are followed without consuming or cancelling res.body. Repeated redirects can keep response streams and underlying connections open until garbage collection, leaking resources and potentially stalling later requests.

Before continuing to the next redirect hop, cancel or drain the redirect response body, for example with res.body?.cancel().catch(() => {}).

## P2 — src/install.ts:72-93
`release()` normalizes a missing `needs` field to `[]`. When a pre-0.54 legacy app with `needs === undefined` is updated, `previous: release(app)` stores `needs: []`. On rollback, `app.previous.needs` is truthy, so the guard takes the `dropped(app.needs, app.previous.needs)` branch and revokes every permission the current release requested, instead of taking nothing from the legacy release as intended.

Preserve the absence of `needs` when storing a previous release, e.g. keep `needs` undefined in `release()` or store `previous` with `app.needs` unnormalized, and treat only a genuinely present array (including `[]`) as a recorded `needs` list in rollback.

## P2 — src/core.ts:484-493
Report mode serializes with plain `JSON.stringify(v)` instead of the `plain` replacer used for console/result text. Returning a `Map`, `Set`, or `Error` sends `{}` in `message.json`, losing the data, and returning a `BigInt` throws, turning a successful result into an error. This contradicts the comment above `plain()` noting that JSON alone prints errors/maps/sets as `{}`.

Use the same replacer as `text()`, e.g. `JSON.stringify(v, plain)`, and apply the size limit to that serialized value so report-mode results match the documented handling.

## P2 — src/core.ts:504
NPM modules are executed with `require` bound to an empty base path (`load('', r)`), unlike packaged modules which pass their own path. A relative `require('./dep')` inside an npm module therefore resolves against the app root, potentially loading an unrelated packaged file or failing with `Module not found` instead of resolving against the module's own URL/key.

Pass the module identity as the `from` argument (`r => load(url, r)`) and ensure `resolve` handles URL-style bases, or guarantee that collection rewrites every relative specifier to an absolute module URL before execution.

## P3 — src/core.ts:510
The built-in override check only considers `request + '.js'` and `request + '.ts'`, while the normal resolver also supports `.tsx`, `.jsx`, and `/index` files. A packaged module such as `ui.tsx` or `ui/index.js` therefore fails to shadow a built-in `ui` module even though the resolution comment says packaged files win.

Check all candidate paths the normal resolver accepts (`.ts`, `.js`, `.tsx`, `.jsx`, `.json` and their `/index` variants), or resolve the packaged path first and only load the built-in SDK module when no packaged candidate exists.

## P2 — src/ui.tsx:28
Appearance.setColorScheme does not accept the string 'unspecified'; React Native expects 'light', 'dark', or null. When theme is undefined (follow system), the call will either fail type checking or leave the previous override in place instead of resetting to the system appearance.

Pass null to reset to the system scheme: Appearance.setColorScheme(theme ?? null).

## P2 — src/calls.tsx:66-70
abort always records the key in aborted.current, even when it is aborting an already-running job. The key is never removed after the job finishes, so any later call with the same parent/id is immediately treated as cancelled at the preparation guard. The set also grows without bound until cancelAll.

Only add the key when no job exists, and consume/remove it when the prepared call checks cancellation (for example aborted.current.delete(key)), or clean it up when the job is inserted/finished.

## P2 — src/calls.tsx:84-96
started is incremented before the epoch/aborted/orphaned cancellation check. If cancelAll resets started while a call is awaiting load/collect, that stale call resumes and increments started after the reset, then returns cancelled. The new run is left with a nonzero start count, which can make admit reject later calls based on a call that never started.

Do not increment started for a call that is rejected by the cancellation/orphan guard; check the epoch before incrementing or roll back the increment on cancellation, and reserve the count only for calls that will actually be inserted.

## P2 — src/arrange-grid.tsx:79-82
slotAt is called with l.order.length, so out-of-range positions are clamped to the last item. The guard only rejects positions below the final row. In a multi-column grid, tapping an empty cell in the last row has y below that limit, so slotAt returns the last item and empty space starts dragging the last app.

For the grant path, compute the raw row/column cell index without clamping to the item count, or explicitly reject when the raw cell index is >= l.order.length before using the clamped slot.

## P3 — src/arrange-grid.tsx:123
Accessibility reordering calls onMove but, unlike drag reordering, never updates local order or live.order. If persistence is asynchronous, the reorder is not reflected immediately, and multiple accessibility actions can compute from the same stale order and lose moves.

Compute the moved order, update local order/live.order optimistically, and then call onMove with the new ids, matching the drag release path.

## P3 — src/calls.tsx:110
Capping the active elapsed delta at 1000 ms undercounts runtime whenever the JS timer is delayed beyond one second while the app is active. A job can therefore run past its configured timeout after a long JS stall, such as a slow compile or busy service callback.

Track active time via AppState transitions and reset the last timestamp on resume instead of capping every active interval; then count the full active delta on each tick.

## P2 — src/editor.ts:27-31
Undo coalescing only checks whether the current edit is a one-character non-whitespace insertion within 800 ms of the previous edit; it never verifies that the previous edit was part of the same typing run. A paste, indent, deletion, or caret move followed within 800 ms by one character is therefore merged into the previous undo snapshot. For example, pasting text and then typing one character causes Undo to revert both the paste and the typed character.

Track whether the last edit was an eligible single-character insertion and its change position in History. Coalesce only when the previous edit was also such an insertion continuing from the same caret position; reset that marker on all other edits, undo, and redo.

## P3 — src/editor.ts:74-83
Outdent adjusts the selection end with the total length delta of all touched lines, including characters removed after the selection end. If a selection ends inside the last line's removed indentation, the endpoint becomes incorrect. For two lines '  abc' and '  x', selecting from 0 to 7 and outdenting produces 'abc\nx' but selection end 3, before the newline, instead of 4 at the start of the second line.

Compute the selection endpoint shift only from changes located before the original end position, or map start/end through per-line indentation changes. When an endpoint lies inside removed indentation, clamp it to the new line start rather than subtracting removals that occurred after it.

## P2 — app/install.tsx:24-50
While phase is 'working', only the swipe gesture is disabled. Android hardware back or a header back action can still unmount the screen; cleanup then calls job.done(result.current) with null while commit() is still running. The commit is not cancelled and can complete after the caller has been told the install was cancelled, while its success callback tries to update the unmounted screen and the result is lost.

Block all navigation while working, for example with usePreventRemove/beforeRemove plus Android BackHandler and disabling the header back button. Alternatively, do not report cancellation on unmount while commit is pending and arrange for the pending commit result to be reported safely.

## P2 — .github/workflows/consolidate-reviews.yml:122-129
The Bark notification sends a form-urlencoded POST to https://api.day.app/<device_key>. Bark's POST API is https://api.day.app/push and expects JSON including device_key; the request fails and the error is swallowed, so manual-run notifications are never delivered even though they are reported as unconfirmed.

POST a JSON body containing device_key, title, body, url, group, and ttl to https://api.day.app/push with Content-Type: application/json, or use the supported GET endpoint with the key and parameters in the path/query.

## P2 — src/dialogs.ts:59-65
The native choose() contract documented at the top of the file says it returns -1 when the dialog is cancelled, but the result is used directly as an array index. In JavaScript list[-1] evaluates to the LAST element of the array, so a cancelled chooser resolves to the final option instead of null. Any mini app using host.ui.choose (e.g. picking 'Delete' as the last choice) will act as if the user selected that option when they merely dismissed the dialog.

Check the index before indexing, e.g. `return show(async () => { const i = await native.choose(title, list); return i >= 0 && i < list.length ? list[i] : null; });` so -1 (cancel) and out-of-range indices map to null.

## P3 — src/console.tsx:63-67
The ScrollView scrolls to the end unconditionally whenever its content size changes. Because content size changes on every new log entry (and when the filter chips / search row appear), a user who scrolls up to inspect earlier output during a running mini app is immediately yanked back to the bottom, making console history effectively unreadable until the run stops.

Track whether the user is near the bottom (e.g. record contentSize.height, layoutMeasurement.height and contentOffset.y in onScroll, resetting the flag when the user scrolls up) and only call scrollToEnd in onContentSizeChange when that flag is set, so auto-follow stops once the user scrolls back through history.

## P1 — .github/workflows/repolens.yml:41-79
Both checkout steps and the artifact upload step reference major tags that are not published (actions/checkout@v7 and actions/upload-artifact@v7). GitHub Actions cannot resolve these actions, so the review and publish jobs fail before performing any work.

Pin checkout to a published major such as actions/checkout@v4 or v5 and upload-artifact to a supported major (for example actions/upload-artifact@v4, consistent with download-artifact@v4).

## P2 — src/examples.ts:76-80
The VAULT example declares only 'storage' and 'secrets' permissions, but its script calls host.fs.write/read/list and never uses host.storage. Under the host permission model, the example lacks the required filesystem permission and will fail when accessing host.fs.

Declare the filesystem permission required by host.fs (e.g. 'fs' or 'files' as supported by the host) alongside 'secrets', and remove 'storage' unless it is actually used.

## P3 — app/settings.tsx:15-38
Once any load or update failure sets error, no success path clears it. A transient write failure therefore leaves the error banner visible even after subsequent preference changes are saved successfully.

Clear the error on successful load/update (for example by handling the update promise with a success callback that calls setError('')) so recovered failures do not leave stale UI state.

## P2 — src/system.ts:39-43
The appstate listener drops the 'background' value. On Android, AppState only reports 'active' and 'background' ('inactive' is iOS-only), so a mini-app subscribed to 'appstate' never receives any event when it is sent to the background on Android; state cannot be flushed or timers paused. On iOS the same state only arrives indirectly as 'inactive'.

Emit every change, e.g. AppState.addEventListener('change', (state) => emit(state)), or explicitly map and emit 'background' as well; if background emissions must be deferred, queue the latest state and emit it on 'active'.

## P2 — src/native.ts:16-16
On Android, React Native's Share.share resolves with Share.sharedAction even when the user dismisses the sheet (Share.dismissedAction is iOS-only). This contradicts the declared contract in src/device.ts ('Resolves false when the sheet is dismissed'), so host share calls report success for cancelled shares and mini-apps show a 'shared' confirmation that did not happen.

Change the contract to Promise<boolean | null> (null = unknown) and return null on Android, e.g. Platform.OS === 'ios' ? action === Share.sharedAction : null; update device.ts and mini-app docs accordingly.

## P2 — src/device.ts:37-39
deviceCall has no method whitelist: any method not matching the earlier branches is treated as a haptic request keyed by `key`. An unknown or misspelled host method that happens to pass a haptic name (e.g. host.call('device.vibrate', 'light')) silently succeeds and fires a haptic instead of failing, while an unknown method with any other key fails with the misleading 'Haptic types: ...' message rather than an 'unsupported' error (the 'unsupported' ErrorCode is never produced).

Guard the haptic branch with an explicit method check (e.g. if (method !== 'haptic') throw new HostError('unsupported', `Unknown device method: ${method}`);) before validating `key` against HAPTICS.

## P3 — src/device.ts:24-24
clipboard.read silently truncates the clipboard to 80000 characters, whereas clipboard.write and share.text reject any string longer than 80000 characters with an error. Reading a large clipboard therefore returns silently corrupted, prefix-only text with no signal to the mini-app.

Make the read path consistent with text(): throw new HostError('limit', 'Expected text of 1 to 80000 characters') when the clipboard exceeds MAX, or return a length/truncated flag so the mini-app can detect truncation.

## P3 — src/layout.ts:26-26
Movement is only tracked while exactly one finger is down (tap.fingers === 1 && touches.length === 1). Once two fingers are on the screen no displacement is ever recorded, so a fast two-finger drag released within 500ms leaves moved=false and isRevealTap reports a reveal, contradicting the documented rule that scrolls do not count.

Track movement per active touch (store start coordinates per touch identifier and compare each finger against its own start, or check displacement of any finger by more than 30px) so multi-finger movement also sets moved.

## P1 — app/_layout.tsx:1
DarkTheme, DefaultTheme, and ThemeProvider are imported from expo-router, which does not export these React Navigation values. The root layout fails to resolve/build, preventing the app from starting.

Import Stack from 'expo-router' and import DarkTheme, DefaultTheme, and ThemeProvider from '@react-navigation/native'.

## P2 — app.json:12
The app uses expo-image-picker in src/pick-image.ts but the config plugin is absent and no iOS photo-library usage description is configured. Prebuilt iOS binaries may lack NSPhotoLibraryUsageDescription, causing the picker to fail or terminate when launched.

Add the expo-image-picker config plugin with an explicit photosPermission message, or configure ios.infoPlist.NSPhotoLibraryUsageDescription directly.

## P2 — src/keyboard.ts:10
The hook only subscribes to keyboardWillChangeFrame, which is an iOS-only Keyboard event. Android never emits it, so the returned inset remains 0 and focused content can be covered by the keyboard.

Use keyboardWillChangeFrame on iOS and keyboardDidShow/keyboardDidHide (or platform-appropriate frame events) on Android, computing the inset from endCoordinates and resetting it to 0 when the keyboard hides.

## P2 — src/guest.ts:3
Setting injectedJavaScriptBeforeContentLoadedForMainFrameOnly to false injects the host script into every subframe, not just the top-level guest document. An untrusted guest can create iframes whose content receives the host bridge/injected script, expanding the privileged attack surface.

Set this option to true (or omit it to use the safer default) so injected host code only runs in the main frame, unless subframe injection is explicitly required and origin-restricted.

## P2 — biome.json:34
The noArrayIndexKey rule is configured with the invalid severity value "[REDACTED]". Biome expects off, warn, error/info, or a rule options object, so configuration validation or linting fails.

Replace the value with a valid Biome rule level such as "off", "warn", or "error", or an object containing a valid level.

## P3 — src/ui-diagnostics.ts:17
The picker warning condition uses a truthiness check on n.value, so falsy values such as an empty string or 0 are not checked against options even when they are invalid selections.

Check for presence explicitly, for example: if (n.type === 'picker' && n.value !== undefined && !n.options.includes(n.value)) ...
