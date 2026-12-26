# Batch 032: src/npm.ts

Review each reported issue against current source before fixing. Preserve unrelated behavior. Fix root causes, add regression tests, run checks, and update statuses.json. Return only changed files. Stop after this batch.

## G-785cb1ac2c10 — P3 — alias is a plain object and bare checks alias[spec] by truthiness. Inherited Object.prototype members such as constructor, toString, and valueOf are t

Status: pending; origin: code-review (model)
File: src/npm.ts · line: 21-25
Original: [JSON](../../code-review/51943923475-1/review.json)

**Unverified finding:**
alias is a plain object and bare checks alias[spec] by truthiness. Inherited Object.prototype members such as constructor, toString, and valueOf are truthy, so collect skips fetching a legitimately required package with one of those names and returns no alias for it.

**Suggested fix:**
Use a null-prototype alias object via Object.create(null) and/or Object.hasOwn(alias, spec), so inherited names are not mistaken for collected aliases and __proto__ can be stored as an own key.

## G-a3f197c60c96 — P3 — REQUIRE is a shared global regex. In add's replace callback, new URL(spec, url) can throw for a malformed spec; String.replace then leaves REQUIRE.las

Status: pending; origin: code-review (model)
File: src/npm.ts · line: 6-6
Original: [JSON](../../code-review/51943923475-1/review.json)

**Unverified finding:**
REQUIRE is a shared global regex. In add's replace callback, new URL(spec, url) can throw for a malformed spec; String.replace then leaves REQUIRE.lastIndex at the end of the match instead of resetting it. A later collect call in the same JS runtime starts matchAll at that stale offset and can silently miss earlier requires.

**Suggested fix:**
Avoid shared stateful regexes: create a fresh regex for matchAll/replace operations, or reset REQUIRE.lastIndex to 0 before matchAll and in a finally path around replace.

