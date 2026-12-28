# Batch 006: .github/scripts/codebase-review.py

Review each reported issue against current source before fixing. Preserve unrelated behavior. Fix root causes, add regression tests, run checks, and update statuses.json. Return only changed files. Stop after this batch.

## F-00692b00941d14cde13f — P2 — guru_markdown() assumes result["parsed"] is a dict and calls .get() on it, while guru_partial() explicitly guards the same field with isinstance(parse

Status: pending; origin: guru (model)
File: .github/scripts/codebase-review.py · line: 266-271
Original: [JSON](../../guru/52261773204-1/findings.json)

**Unverified finding:**
guru_markdown() assumes result["parsed"] is a dict and calls .get() on it, while guru_partial() explicitly guards the same field with isinstance(parsed, dict). If the tool's JSON contains a non-dict `parsed` value (e.g. a list or string), guru_markdown raises AttributeError inside main()'s finally block. That aborts status.json writing and skips scrub_reports(), so the job exits via a traceback and the report files may remain in the report directory without secret scrubbing.

**Suggested fix:**
Guard the field the same way as guru_partial: `parsed = result.get("parsed"); rows = (parsed.get("findings") if isinstance(parsed, dict) else None) or recovered.get("findings") or []`, and wrap the finalization body so status.json and scrub_reports() always run even if markdown generation fails.

## F-3fbcbdb2531b68affe45 — P3 — integer_input() only falls back to the default when the env var is unset. When the variable is set to an empty string (as occurs when an optional work

Status: pending; origin: guru (model)
File: .github/scripts/codebase-review.py · line: 291-296
Original: [JSON](../../guru/52261773204-1/findings.json)

**Unverified finding:**
integer_input() only falls back to the default when the env var is unset. When the variable is set to an empty string (as occurs when an optional workflow_dispatch input is passed through to the environment without a value), os.getenv returns "", the regex rejects it, and the run fails with "REVIEW_... must be a whole number" instead of using the documented default.

**Suggested fix:**
Treat an empty value as unset, for example: `raw = (os.getenv(name) or "").strip() or str(default)`.

## F-214c414ccfd9d4379299 — P3 — REVIEW_MODEL is stripped before use, but REVIEW_API_KEY is not, even though the live-mode check uses key.strip(). A secret with an accidental trailing

Status: pending; origin: guru (model)
File: .github/scripts/codebase-review.py · line: 318-331
Original: [JSON](../../guru/52261773204-1/findings.json)

**Unverified finding:**
REVIEW_MODEL is stripped before use, but REVIEW_API_KEY is not, even though the live-mode check uses key.strip(). A secret with an accidental trailing newline or space passes validation and is then sent verbatim in the Authorization header and exported to the children as REPOLENS_API_KEY/CODE_REVIEW_API_KEY, causing header-validation or 401 failures that are reported only as a generic gateway preflight error.

**Suggested fix:**
Normalise the key at load time: `key = os.getenv("REVIEW_API_KEY", "").strip()` so the validation and all downstream uses agree.

