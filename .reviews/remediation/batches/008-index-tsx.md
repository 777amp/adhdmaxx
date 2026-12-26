# Batch 008: app/index.tsx

Review each reported issue against current source before fixing. Preserve unrelated behavior. Fix root causes, add regression tests, run checks, and update statuses.json. Return only changed files. Stop after this batch.

## G-6af986f3ca57 — P2 — Both import paths treat a missing DocumentPicker size as 0, then read the entire picked file into memory before passing it to decodeText or inspect. A

Status: pending; origin: code-review (model)
File: app/index.tsx · line: 74-90
Original: [JSON](../../code-review/51943923475-1/review.json)

**Unverified finding:**
Both import paths treat a missing DocumentPicker size as 0, then read the entire picked file into memory before passing it to decodeText or inspect. A picked file whose asset has no size therefore bypasses the FILE_MAX ZIP_MAX pre-read checks in this file and can cause excessive memory allocation or a crash. The workspace import has the same pattern at line 74.

**Suggested fix:**
Capture the bytes, reject when bytes.byteLength exceeds the relevant limit instead of defaulting an unknown size to 0, and only then call decodeText or inspect. Apply the same actual-length check at lines 74 and 90.

## R-ea0c2d077704 — P3 — App menu is assembled by successive conditional mutations

Status: pending; origin: repolens (llm)
File: app/index.tsx · line: 116
Original: [JSON](../../repolens/51943941431-1/review/gate_review_report_review_2026-12-26_1154.json)

**Unverified finding:**
The actions helper in Home creates a choices array and then successively pushes folder actions, dashboard sizing, workspace removal, rollback, template, activation and uninstall entries based on app, layout and workspace state. The final menu order and availability are consequences of that mutation sequence and its captured values.

**Suggested fix:**
Consider presenting the conditional choices in one declarative construction over the existing choices array. This supports KISS because the final menu becomes visible in one place; you can decline the change if the imperative order is intentional and well understood.

## R-f30545e4229a — P3 — Repeated unnamed numbers (2)

Status: pending; origin: repolens (heuristic)
File: app/index.tsx · line: 148
Original: [JSON](../../repolens/51943941431-1/review/gate_review_report_review_2026-12-26_1154.json)

**Unverified finding:**
app/index.tsx:148 repeats 2 unnamed numbers (30, 32). 0, 1, and -1 are ignored.

**Suggested fix:**
Repeated unnamed numbers are easier to change under one name each, when the uses mean the same thing. Naming those is a suggestion.

## R-fd5976c4360d — P3 — Home screen is a god component for launcher, workspaces and imports

Status: pending; origin: repolens (llm)
File: app/index.tsx · line: 22
Original: [JSON](../../repolens/51943941431-1/review/gate_review_report_review_2026-12-26_1154.json)

**Unverified finding:**
Home owns search and grouping state, workspace switching and panels, create, import, duplicate, delete, pin and disable actions, folder sync, export and share, rollback, templates and dashboard arrangement, while calling store, install, pack, folder and launcher helpers directly.

**Suggested fix:**
Consider delegating cohesive behaviours to the existing workspace, install-flow and folder boundaries so Home retains presentation and navigation. This is single responsibility because Home currently decides, persists and presents in one place; you can decline a wholesale move and isolate only the next behaviour that needs to change.

