# Batch 011: src/core.ts

Review each reported issue against current source before fixing. Preserve unrelated behavior. Fix root causes, add regression tests, run checks, and update statuses.json. Return only changed files. Stop after this batch.

## F-08dab8420fe807fe70a0 — P2 — The guest render path rolls the handler-table stack back to a snapshot captured before the render started: `before = tables` then, on failure, `tables

Status: pending; origin: guru (model)
File: src/core.ts · line: 386-394
Original: [JSON](../../guru/52261773204-1/findings.json)

**Unverified finding:**
The guest render path rolls the handler-table stack back to a snapshot captured before the render started: `before = tables` then, on failure, `tables = before`. Because `set()` clears `queued` before awaiting, a second `set()` can start render2 while render1 is still awaiting the host `ui.render` reply. If render1 later rejects (host error, size limit, etc.), its catch block writes back the pre-render1 array and discards render2's already-installed table. Subsequent taps/inputs that carry render2 handler ids then resolve no handler in `window.__ui` (`tables.find(t => t.has(id))`) and are silently dropped until some later render happens.

**Suggested fix:**
Remove only the failing table instead of restoring a stale snapshot, e.g. `catch (e) { tables = tables.filter((t) => t !== table); throw e; }`, or only restore when `tables[0] === table` so a newer in-flight render's table is never clobbered.

## F-ee90704fffe807317fcd — P3 — The ID suffix is taken as `Math.random().toString(36).slice(2, 6)`, but the base-36 representation of a random value is not fixed-width: values such a

Status: pending; origin: guru (model)
File: src/core.ts · line: 108
Original: [JSON](../../guru/52261773204-1/findings.json)

**Unverified finding:**
The ID suffix is taken as `Math.random().toString(36).slice(2, 6)`, but the base-36 representation of a random value is not fixed-width: values such as `0.5` produce `"0.i"`, so the suffix is a single character instead of four (`(0.5).toString(36).slice(2,6) === 'i'`). IDs are the storage key for app data, so a shorter-than-expected random part, combined with two apps created in the same millisecond, increases collision risk and can make one app read/write another's data.

**Suggested fix:**
Use a fixed-width random suffix, e.g. `crypto.getRandomValues(new Uint8Array(4))` hex/base36, or pad the random part (`.slice(2, 6).padEnd(4, '0')`) before appending.

## F-23158da969b0ebeebd81 — P3 — The guest bootstrap converts every packaged `.wasm` file with `atob(...)` at top level inside the single IIFE, with no try/catch. A malformed or non-b

Status: pending; origin: guru (model)
File: src/core.ts · line: 319
Original: [JSON](../../guru/52261773204-1/findings.json)

**Unverified finding:**
The guest bootstrap converts every packaged `.wasm` file with `atob(...)` at top level inside the single IIFE, with no try/catch. A malformed or non-base64 `.wasm` payload (untrusted package content) throws `InvalidCharacterError` and aborts the entire guest script before `call`, `window.__reply` and the SDK are installed, so the app never starts and no error is ever posted to the host.

**Suggested fix:**
Wrap the decode in a per-file try/catch (like the HTML/asset loop does with `broken`): on failure leave the entry as-is or push the error into `broken` and continue, so one bad asset does not kill the whole guest.

