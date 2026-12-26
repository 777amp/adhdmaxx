# Batch 004: src/net.ts

Review each reported issue against current source before fixing. Preserve unrelated behavior. Fix root causes, add regression tests, run checks, and update statuses.json. Return only changed files. Stop after this batch.

## G-775a63541fbe — P1 — netFetch calls the fetcher before checking res.url. With fetch-style redirect following, the method, headers and body have already been sent to the re

Status: pending; origin: code-review (model)
File: src/net.ts · line: 32-33
Original: [JSON](../../code-review/51943923475-1/review.json)

**Unverified finding:**
netFetch calls the fetcher before checking res.url. With fetch-style redirect following, the method, headers and body have already been sent to the redirect target before allow(res.url) can reject a host that is not user-allowed or an http downgrade, so the allowlist does not prevent disallowed requests.

**Suggested fix:**
Extend the Fetcher init contract with redirect:'manual' or redirect:'error', validate every redirect Location with allow() before following it, and implement correct redirect method/body handling or reject redirects.

## G-e64a28dfb3fd — P2 — The response body is fully materialized by await res.text() before BODY_MAX is checked. A hostile or compromised allowed host can stream a very large 

Status: pending; origin: code-review (model)
File: src/net.ts · line: 34-35
Original: [JSON](../../code-review/51943923475-1/review.json)

**Unverified finding:**
The response body is fully materialized by await res.text() before BODY_MAX is checked. A hostile or compromised allowed host can stream a very large body within NET_TIMEOUT and exhaust memory before the 80 KB limit is applied.

**Suggested fix:**
Stream the response body, count bytes as chunks arrive, and abort/throw as soon as the limit is exceeded; a Content-Length pre-check can supplement but not replace streaming enforcement.

## R-bc718e74d5fd — P3 — Repeated literal 9

Status: pending; origin: repolens (heuristic)
File: src/net.ts · line: 8
Original: [JSON](../../repolens/51943941431-1/review/gate_review_report_review_2026-12-26_1154.json)

**Unverified finding:**
src/net.ts:8 uses the unnamed number 9 more than once in the same function. 0, 1, and -1 are ignored.

**Suggested fix:**
A repeated 9 is easier to change under one name, if each use means the same thing. Naming it is a suggestion.

