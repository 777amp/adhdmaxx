# Batch 007: src/secrets.ts

Review each reported issue against current source before fixing. Preserve unrelated behavior. Fix root causes, add regression tests, run checks, and update statuses.json. Return only changed files. Stop after this batch.

## R-0e04a694d301 — P1 — Concurrent secret writes can lose index entries and orphan vault values

Status: pending; origin: repolens (llm)
File: src/secrets.ts · line: 14
Original: [JSON](../../repolens/51943941431-1/review/gate_review_report_review_2026-12-26_1154.json)

**Unverified finding:**
secretCall reads the name index with `vault.names(app)`, filters it, then later writes it back with `vault.saveNames(app, [...others, name])`, with awaits in between. Two concurrent calls for different names can therefore act on the same snapshot: each writes its own value under `secret.<app>.<name>`, but the later index save overwrites the earlier name's addition. clearSecrets enumerates only the index, so an orphaned value is invisible to cleanup even though the delete confirmations tell the user stored data is deleted too.

**Suggested fix:**
Serialise secretCall operations per app inside the module so the read-modify-write of the index cannot interleave. Single responsibility applies because secretCall owns index consistency; placing serialisation in the one mutating component protects every current and future caller, whereas relying on each caller to avoid concurrency spreads an invariant the callers do not own. The project can decline this and guarantee serial bridge dispatch in the host instead, provided that guarantee is documented in the SDK contract and covered by a concurrent-calls test.

## R-d0bcb885d5dd — P1 — Unknown secrets methods fall through to the write path

Status: pending; origin: repolens (llm)
File: src/secrets.ts · line: 20
Original: [JSON](../../repolens/51943941431-1/review/gate_review_report_review_2026-12-26_1154.json)

**Unverified finding:**
`secretCall` in src/secrets.ts handles `secrets.get` and `secrets.remove` explicitly, but every other method string continues into the write logic below. There is no explicit check for `secrets.set`, so a mistyped or crafted `secrets.*` name performs set behaviour provided the value is text of at most 1000 characters and the count cap allows it. The mutating component therefore depends entirely on its caller never passing an unrecognised method.

**Suggested fix:**
Handle `secrets.set` explicitly and throw for any other method after the get and remove branches. This follows single responsibility because secretCall is the component that mutates the vault, so it should enforce its own operation contract rather than trusting every caller to do so. The project can decline this guard and instead document and test a strict bridge allowlist as the sole enforcement point, accepting the duplicated-contract risk if callers change.

## R-bcfb42d24113 — P2 — Concurrent secret writes can lose names-index entries and orphan secrets

Status: pending; origin: repolens (llm)
File: src/secrets.ts · line: 23
Original: [JSON](../../repolens/51943941431-1/review/gate_review_report_review_2026-12-26_1154.json)

**Unverified finding:**
secretCall reads the names index at line 14, derives others, then writes saveNames([...others, name]) at line 23 before vault.set at line 24. That read-modify-write is not serialised per app. If the guest issues parallel secrets.set calls, both can snapshot the same others list and the later saveNames overwrites the earlier name. The names index is the only enumeration mechanism because the keychain cannot list keys, and clearSecrets relies on it, so the overwritten secret value can remain in the vault after cleanup and the 20-secret limit can also be bypassed.

**Suggested fix:**
Serialise per-app secret mutations through a single per-app queue owned by secretCall and clearSecrets so names read-modify-write operations are atomic within the host; this is single responsibility because the vault layer owns index consistency rather than each caller. The project can decline the queue only if the bridge is proven and documented to dispatch host calls strictly serially.

