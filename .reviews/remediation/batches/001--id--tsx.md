# Batch 001: app/edit/[id].tsx

Review each reported issue against current source before fixing. Preserve unrelated behavior. Fix root causes, add regression tests, run checks, and update statuses.json. Return only changed files. Stop after this batch.

## R-aa0dd212d7e4 — P1 — Import gate trusts picker metadata, treating a missing size as zero

Status: pending; origin: repolens (llm)
File: app/edit/[id].tsx · line: 86
Original: [JSON](../../repolens/51943941431-1/review/gate_review_report_review_2026-12-26_1154.json)

**Unverified finding:**
importAsset in app/edit/[id].tsx rejects picked files only when `(file.size ?? 0) > ZIP_MAX`, then reads the whole file with `new File(file.uri).bytes()` before readAsset or inspect apply their content limits. When the picker reports no size, the gate therefore passes regardless of the real length, and the full bytes are loaded into memory first. The same `?? 0` pattern appears in the import flows in app/index.tsx.

**Suggested fix:**
Keep the picker check as an early hint, but also check `bytes.length` against ZIP_MAX immediately after reading and before calling readAsset or inspect. KISS applies because checking the authoritative length at the point of use is simpler than maintaining two gates that can disagree, and it puts the enforcement where the bytes actually exist. The project can decline this if it treats picker-reported sizes as reliable on its target iOS versions and documents that assumption beside the check.

## G-415c527c3ee8 — P2 — The same app.code is passed to the editor as main.js or main.ts depending only on app.ts, while editor histories are keyed by that path. Toggling Type

Status: pending; origin: code-review (model)
File: app/edit/[id].tsx · line: 39-44
Original: [JSON](../../code-review/51943923475-1/review.json)

**Unverified finding:**
The same app.code is passed to the editor as main.js or main.ts depending only on app.ts, while editor histories are keyed by that path. Toggling TypeScript therefore abandons the undo stack for the just-edited entry code, and toggling back resurrects the old stack, so Undo can act on a snapshot from the other mode instead of the latest edits to the same app.code.

**Suggested fix:**
Keep one canonical history key for app.code separate from the syntax-highlighting filename, or call editor.move(oldEntryName, newEntryName) in the TypeScript switch handler before save({ ts }) so the existing stack follows the code.

## R-cd91797f87ca — P2 — Editor save overwrites the persisted app with a stale render-time snapshot

Status: pending; origin: repolens (llm)
File: app/edit/[id].tsx · line: 58
Original: [JSON](../../repolens/51943941431-1/review/gate_review_report_review_2026-12-26_1154.json)

**Unverified finding:**
save builds next from the app captured during render and the store update mapper discards the latest persisted app a, substituting the whole next object. The screen loads app only when id changes, while permissions, rollback, install updates, or an earlier in-flight save can change the persisted app afterwards. Other call sites such as pin and revoke derive the new app from the mapper argument a, but the editor does not, so a later keystroke can silently resurrect revoked values or revert updated code and settings.

**Suggested fix:**
Apply patches inside the store update against the latest persisted app by spreading the current mapper value a with the patch, mirroring the revoke and pin patterns elsewhere; this is single responsibility because the store update owns the current snapshot. The project can decline a broader store redesign, but keeping the local setApp optimistic update while changing the mapper is the smallest safe option.

## G-2f310deb7cea — P2 — showBinary builds a const declaration by sanitizing only non-word characters. The path 2024.wasm yields the invalid identifier 2024_wasm; distinct pat

Status: pending; origin: code-review (model)
File: app/edit/[id].tsx · line: 69-75
Original: [JSON](../../code-review/51943923475-1/review.json)

**Unverified finding:**
showBinary builds a const declaration by sanitizing only non-word characters. The path 2024.wasm yields the invalid identifier 2024_wasm; distinct paths a-b.wasm and a_b.wasm both yield a_b_wasm and collide as duplicate declarations; an apostrophe also breaks the single-quoted host.wasm literal built on line 70. That invalid code is written and saved as the app code, so the mini-app can fail to parse or run.

**Suggested fix:**
Build the call with JSON.stringify(path), generate the identifier with a letter or underscore prefix such as wasm_<sanitized>, and choose a suffix until that declaration is absent from app.code before calling editor.write and save.

