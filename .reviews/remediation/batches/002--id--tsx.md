# Batch 002: app/edit/[id].tsx

Review each reported issue against current source before fixing. Preserve unrelated behavior. Fix root causes, add regression tests, run checks, and update statuses.json. Return only changed files. Stop after this batch.

## G-01e066da0512 — P2 — The 1 MB guard treats an unknown picker size as 0. If file.size is undefined or null, execution reaches new File(file.uri).bytes() and loads the whole

Status: pending; origin: code-review (model)
File: app/edit/[id].tsx · line: 83-88
Original: [JSON](../../code-review/51943923475-1/review.json)

**Unverified finding:**
The 1 MB guard treats an unknown picker size as 0. If file.size is undefined or null, execution reaches new File(file.uri).bytes() and loads the whole picked file before any length check in this flow, defeating ZIP_MAX and risking memory pressure or an out-of-memory crash on a large selection.

**Suggested fix:**
Reject when file.size is null or undefined or greater than ZIP_MAX before reading the file, and defensively throw if bytes.length exceeds ZIP_MAX before readAsset or inspect.

## G-4c666af5539d — P2 — When an imported package updates this same app, done.app is installed and the version buffer is cleared, but the tags and hosts local buffers are not.

Status: pending; origin: code-review (model)
File: app/edit/[id].tsx · line: 90-96
Original: [JSON](../../code-review/51943923475-1/review.json)

**Unverified finding:**
When an imported package updates this same app, done.app is installed and the version buffer is cleared, but the tags and hosts local buffers are not. Those buffers take precedence over app.tags and app.hosts in the fields, so Settings shows pre-import values; typing in either field then saves the parsed stale buffer over the imported tags or hosts.

**Suggested fix:**
Add setTags(undefined) and setHosts(undefined) alongside setVersion(undefined) in this branch, and reset the same buffers whenever the edited app is replaced.

## R-c40f79e58285 — P2 — Stale tags and hosts buffers shadow imported app settings after same-app update

Status: pending; origin: repolens (llm)
File: app/edit/[id].tsx · line: 96
Original: [JSON](../../repolens/51943941431-1/review/gate_review_report_review_2026-12-26_1154.json)

**Unverified finding:**
The tags and hosts fields display local buffers first via tags ?? app.tags and hosts ?? app.hosts. In the same-app import path the code calls setApp(done.app) and clears only the version buffer with setVersion(undefined), leaving any tags or hosts text typed before import in place. Those buffers continue to shadow the imported values. The next keystroke then saves text derived from the stale buffer, using split and trim for tags or parseHosts for hosts, so imported organisation and network settings can be overwritten.

**Suggested fix:**
Reset the tags and hosts buffers alongside version whenever setApp(done.app) is used for an imported update, and clear them when the edited id changes; this KISS approach keeps the persisted app as the single source of truth for field display. The project can decline the resets if preserving in-progress text is preferred, but imported values should then be merged explicitly rather than shadowed.

## G-a1f5b3a626da — P3 — removeFile unconditionally resets open to ENTRY after deleting any file, even when the deleted path was not open. If the user was editing lib/a.ts and

Status: pending; origin: code-review (model)
File: app/edit/[id].tsx · line: 115-122
Original: [JSON](../../code-review/51943923475-1/review.json)

**Unverified finding:**
removeFile unconditionally resets open to ENTRY after deleting any file, even when the deleted path was not open. If the user was editing lib/a.ts and deletes lib/b.ts from Files, switching to Code silently changes context to the entry file instead of retaining lib/a.ts.

**Suggested fix:**
Only reset when the deleted file is the open one, using if (open === path) setOpen(ENTRY); using open rather than current also covers a binary file opened through showBinary.

