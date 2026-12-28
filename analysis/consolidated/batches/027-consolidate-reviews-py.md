# Batch 027: .github/scripts/consolidate-reviews.py

Review each reported issue against current source before fixing. Preserve unrelated behavior. Fix root causes, add regression tests, run checks, and update statuses.json. Return only changed files. Stop after this batch.

## F-c7f3405cf8c8af9974e3 — P1 — `write()` follows an existing symlink because it uses `Path.exists()`/`read_text()` and then `Path.write_text()` without checking `is_symlink()` (unli

Status: pending; origin: guru (model)
File: .github/scripts/consolidate-reviews.py · line: 14-15
Original: [JSON](../../guru/52261773204-1/findings.json)

**Unverified finding:**
`write()` follows an existing symlink because it uses `Path.exists()`/`read_text()` and then `Path.write_text()` without checking `is_symlink()` (unlike `read()`). A committed or locally created symlink at any output path such as `analysis/consolidated/statuses.json` causes consolidation to overwrite the symlink target, or create it for a dangling link, enabling arbitrary file writes outside the output directory.

**Suggested fix:**
Reject or unlink output paths when `path.is_symlink()` before reading/writing, and ensure parent components resolve inside the intended output root.

## F-463b7f9cec34d2dc97d8 — P2 — `read()` returns whatever JSON type is stored, but callers assume an object and call `.get()` directly (for example `previous.get("fingerprint")` and 

Status: pending; origin: guru (model)
File: .github/scripts/consolidate-reviews.py · line: 18-24
Original: [JSON](../../guru/52261773204-1/findings.json)

**Unverified finding:**
`read()` returns whatever JSON type is stored, but callers assume an object and call `.get()` directly (for example `previous.get("fingerprint")` and `read(statuses.json).get("records", {})`). A valid non-object file such as `[]`, `null`, or a JSON string raises an uncaught `AttributeError` because `main` only catches `OSError`, `ValueError`, and `TypeError`, aborting consolidation.

**Suggested fix:**
Return `{}` unless the parsed value is a `dict` in `read()`, or validate the parsed value before calling `.get()` in both callers.

## F-55d3c1f7deb9841406d0 — P2 — The early-return check keys only on the source fingerprint and existence of `BACKLOG.md`, and returns before reading `statuses.json`. After a user edi

Status: pending; origin: guru (model)
File: .github/scripts/consolidate-reviews.py · line: 207-214
Original: [JSON](../../guru/52261773204-1/findings.json)

**Unverified finding:**
The early-return check keys only on the source fingerprint and existence of `BACKLOG.md`, and returns before reading `statuses.json`. After a user edits statuses, rerunning without `REVIEW_REFRESH=true` prints that the backlog is current and leaves `BACKLOG.md`, `STATUS.md`, batch files, and `statuses.json` stale, so marked fixes are not reflected in generated output.

**Suggested fix:**
Include the `statuses.json` content or hash and the other expected outputs in the freshness check, or limit the early return to skipping the AI request while still regenerating local files from statuses.

