# Batch 003: app/edit/[id].tsx

Review each reported issue against current source before fixing. Preserve unrelated behavior. Fix root causes, add regression tests, run checks, and update statuses.json. Return only changed files. Stop after this batch.

## R-3fb8cdd11feb — P3 — Permission toggles duplicate the PERMISSIONS catalogue by hand

Status: pending; origin: repolens (llm)
File: app/edit/[id].tsx · line: 173
Original: [JSON](../../repolens/51943941431-1/review/gate_review_report_review_2026-12-26_1154.json)

**Unverified finding:**
src/permissions.ts defines the PERMISSIONS keys and labels and derives granted and revoke from that catalogue, but Edit hand-writes individual rows for storage, secrets, clipboard, photos, notify, location and launcher, plus a separate hosts field. Notify also has a clearNotifications side effect embedded in its row handler.

**Suggested fix:**
Consider driving the Edit toggles from the PERMISSIONS catalogue, keeping any per-key side effect explicit. This is DRY because the catalogue is the single source of truth that the screen currently restates; you can decline it if the current ordering is a deliberate product choice.

## R-fb640ed27486 — P3 — Repeated literal 5

Status: pending; origin: repolens (heuristic)
File: app/edit/[id].tsx · line: 189
Original: [JSON](../../repolens/51943941431-1/review/gate_review_report_review_2026-12-26_1154.json)

**Unverified finding:**
app/edit/[id].tsx:189 uses the unnamed number 5 more than once in the same function. 0, 1, and -1 are ignored.

**Suggested fix:**
A repeated 5 is easier to change under one name, if each use means the same thing. Naming it is a suggestion.

## R-04c0e7273bcb — P3 — Edit screen mixes editor state, file operations and permission editing

Status: pending; origin: repolens (llm)
File: app/edit/[id].tsx · line: 22
Original: [JSON](../../repolens/51943941431-1/review/gate_review_report_review_2026-12-26_1154.json)

**Unverified finding:**
Edit holds nine pieces of state including app, open file, tags, hosts, version and editor preferences. The same component also handles binary, app-package and main-source imports, rename, duplicate and delete for files and folders, WASM insertion, keyboard behaviour, settings and every permission switch.

**Suggested fix:**
Consider delegating file operations to the pack and install seams already used by the screen, leaving Edit to coordinate local presentation state. You can decline a broad frontend restructure and move one operation at a time when it next changes.

## R-636959c3b604 — P3 — Every keystroke triggers whole-library persistence with no coalescing

Status: pending; origin: repolens (llm)
File: app/edit/[id].tsx · line: 58
Original: [JSON](../../repolens/51943941431-1/review/gate_review_report_review_2026-12-26_1154.json)

**Unverified finding:**
save calls update on every invocation, and the name, folder, tags, and hosts fields call save from onChangeText while the editor text callback also saves on change. No debounce or coalescing is visible in the editor screen. The update functions used elsewhere transform and return a whole Library object, so persistence cost grows with all stored mini-app code rather than only the character just typed, adding typing latency, storage churn, and more overlapping writes.

**Suggested fix:**
Coalesce autosaves with a short debounce and flush pending changes on blur or unmount while keeping the immediate in-memory setApp update for responsiveness; this KISS change separates keystroke handling from persistence timing. The project can decline this if libraries remain tiny and device profiling shows no typing jank.

