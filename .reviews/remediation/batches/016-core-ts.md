# Batch 016: src/core.ts

Review each reported issue against current source before fixing. Preserve unrelated behavior. Fix root causes, add regression tests, run checks, and update statuses.json. Return only changed files. Stop after this batch.

## G-b1405c100129 — P2 — Only ui.render and launcher calls are pre-sized in the guest. A storage.set, fs.write, secrets.set, or net.fetch call whose serialized message exceeds

Status: pending; origin: code-review (model)
File: src/core.ts · line: 125-146
Original: [JSON](../../code-review/51943923475-1/review.json)

**Unverified finding:**
Only ui.render and launcher calls are pre-sized in the guest. A storage.set, fs.write, secrets.set, or net.fetch call whose serialized message exceeds 100000 characters, or whose key exceeds 200 characters (2000 for net.fetch), is dropped by parseEvent without a reply. Because guest call() registers the promise with no preflight rejection or timeout, awaiting guest code hangs indefinitely and leaks the pending entry.

**Suggested fix:**
In guest call(), serialize before registering pending and enforce the same limits parseEvent applies (100000 characters total, key <= 200 or <= 2000 for net.fetch), rejecting locally when exceeded. Also wrap posting in try/catch and delete the pending entry before rejecting if serialization or postMessage throws.

## R-1475f498133e — P2 — Swallowed exception without a traceback

Status: pending; origin: repolens (heuristic)
File: src/core.ts · line: 144
Original: [JSON](../../repolens/51943941431-1/review/gate_review_report_review_2026-12-26_1154.json)

**Unverified finding:**
src/core.ts:144 catches an exception and neither re-raises it nor logs it with logger.exception or exc_info=True.

**Suggested fix:**
Call logger.exception(...) or log with exc_info=True, or re-raise.

## G-bc7cb952e71b — P3 — say() sends every non-string log argument through JSON.stringify. Logging a circular object or BigInt therefore throws a TypeError synchronously inste

Status: pending; origin: code-review (model)
File: src/core.ts · line: 282
Original: [JSON](../../code-review/51943923475-1/review.json)

**Unverified finding:**
say() sends every non-string log argument through JSON.stringify. Logging a circular object or BigInt therefore throws a TypeError synchronously instead of producing a log line; when this happens inside a handler or catch block, the secondary throw can mask the original error and abort the handler.

**Suggested fix:**
Move the existing safe text() helper above say() (or add an equivalent local helper) and use it for each log argument, with a String(value) fallback, handling for undefined/function/symbol values, and truncation of the joined result to 2000 characters before posting.

## G-cbc7bc57221f — P3 — The npm-module branch inserts the built module into cache before execution (for cycles) but never removes it if the module throws, unlike the packaged

Status: pending; origin: code-review (model)
File: src/core.ts · line: 302-309
Original: [JSON](../../code-review/51943923475-1/review.json)

**Unverified finding:**
The npm-module branch inserts the built module into cache before execution (for cycles) but never removes it if the module throws, unlike the packaged-file branch. A caught load failure followed by another require returns the partial exports object instead of retrying the module or rethrowing the failure, leading to confusing downstream errors.

**Suggested fix:**
Wrap the npm module Function invocation in try/catch, delete the cache entry for url on error, and rethrow; keep the pre-execution cache insertion so circular requires during execution still see the partial module.

