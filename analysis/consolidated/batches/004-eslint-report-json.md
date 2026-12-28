# Batch 004: eslint-report.json

Review each reported issue against current source before fixing. Preserve unrelated behavior. Fix root causes, add regression tests, run checks, and update statuses.json. Return only changed files. Stop after this batch.

## F-609aee7c445d6b8c57ce — P2 — Embedded app/edit/[id].tsx:47 reads `file` and `app` inside the effect but depends only on `[at, !!app]`. If the route's `file` parameter changes whil

Status: needs_device_test; origin: guru (model)
File: eslint-report.json · line: 116
Original: [JSON](../../guru/52261773204-1/findings.json)

**Unverified finding:**
Embedded app/edit/[id].tsx:47 reads `file` and `app` inside the effect but depends only on `[at, !!app]`. If the route's `file` parameter changes while `at` is truthy and the app remains loaded, the effect does not rerun and the editor stays on the previous file. The `!!app` expression also makes the dependency non-static.

**Suggested fix:**
Extract a boolean such as `const hasApp = Boolean(app);` and depend on `[at, file, hasApp]`, or initialize `open` directly from `at`/`file` so changes are handled without an incomplete effect.

## F-c223f0da72c73a803398 — P2 — Embedded app/edit/[id].tsx:44 passes a callback that closes over `save`, but `save` is declared later at line 56. The identifier is in the temporal de

Status: rejected; origin: guru (model)
File: eslint-report.json · line: 116
Original: [JSON](../../guru/52261773204-1/findings.json)

**Unverified finding:**
Embedded app/edit/[id].tsx:44 passes a callback that closes over `save`, but `save` is declared later at line 56. The identifier is in the temporal dead zone while `useCodeEditor` is invoked; if the hook calls the callback during initialization or an effect flush it throws a ReferenceError, and the React hook linter rejects this as a severity-2 error.

**Suggested fix:**
Move the `const save = ...` declaration above the `useCodeEditor` call, or pass a stable callback ref that is initialized before the hook is invoked.

## F-fa4a0ccf94d7bed248b6 — P2 — Embedded app/edit/[id].tsx reloads `app` on focus but does not clear the local `tags`, `hosts`, or `version` state. Because the fields render `tags ??

Status: fixed; origin: guru (model)
File: eslint-report.json · line: 116
Original: [JSON](../../guru/52261773204-1/findings.json)

**Unverified finding:**
Embedded app/edit/[id].tsx reloads `app` on focus but does not clear the local `tags`, `hosts`, or `version` state. Because the fields render `tags ?? app.tags...`, `hosts ?? app.hosts...`, and `version ?? app.version...`, after a rollback or external update the UI can continue showing stale local values instead of the newly loaded stored values.

**Suggested fix:**
When the focus reload completes, reset `setTags(undefined)`, `setHosts(undefined)`, and `setVersion(undefined)` before or alongside `setApp` so the fields reflect the reloaded persisted app.

## F-b7dc101f4edbf14a771a — P3 — The success handler of `save` only reports 'Saved' if it is still the newest write (`mine === writes.current`), but the rejection handler has no such 

Status: pending; origin: guru (model)
File: app/edit/[id].tsx · line: 60-66
Original: [JSON](../../guru/52261773204-1/findings.json)

**Unverified finding:**
The success handler of `save` only reports 'Saved' if it is still the newest write (`mine === writes.current`), but the rejection handler has no such guard. If an older write fails after a newer save has succeeded or is still in flight, the status is overwritten with 'Not saved' and `fail` sets the `error` state, which is never cleared anywhere, so the error banner stays on screen for the rest of the editing session. The optimistic `setApp` update is also never rolled back on failure.

**Suggested fix:**
Guard the rejection branch with the same generation check (`if (mine !== writes.current) return;`), roll back or reload `app` from storage when the newest write fails, and clear `error` on a subsequent successful load/save.

## F-927738e0138c5ef9cdaf — P3 — The focus effect reloads `app` from storage (for permissions or a rollback, as the comment states), but the local input-override states `tags`, `hosts

Status: pending; origin: guru (model)
File: app/edit/[id].tsx · line: 84-88
Original: [JSON](../../guru/52261773204-1/findings.json)

**Unverified finding:**
The focus effect reloads `app` from storage (for permissions or a rollback, as the comment states), but the local input-override states `tags`, `hosts` and `version` (declared at lines 30, 37-38 and used as `value={tags ?? app.tags?.join(', ') ?? ''}` etc.) are never reset. If the user typed in those fields earlier in the session, then the app changed externally (rollback or in-place update from another screen return), the fields keep showing the old typed text instead of the persisted values, hiding the restored state. The in-app import path explicitly resets them (lines 133-135), showing the reload path is inconsistent.

**Suggested fix:**
Clear the local override states whenever a fresh app is loaded in the focus effect, e.g. call `setTags(undefined); setHosts(undefined); setVersion(undefined);` together with `setApp(...)` (or key those overrides to the reloaded app/version).

