# Batch 012: src/core.ts

Review each reported issue against current source before fixing. Preserve unrelated behavior. Fix root causes, add regression tests, run checks, and update statuses.json. Return only changed files. Stop after this batch.

## F-df16765ab6ff99479488 — P2 — Report mode serializes with plain `JSON.stringify(v)` instead of the `plain` replacer used for console/result text. Returning a `Map`, `Set`, or `Erro

Status: pending; origin: guru (model)
File: src/core.ts · line: 484-493
Original: [JSON](../../guru/52261773204-1/findings.json)

**Unverified finding:**
Report mode serializes with plain `JSON.stringify(v)` instead of the `plain` replacer used for console/result text. Returning a `Map`, `Set`, or `Error` sends `{}` in `message.json`, losing the data, and returning a `BigInt` throws, turning a successful result into an error. This contradicts the comment above `plain()` noting that JSON alone prints errors/maps/sets as `{}`.

**Suggested fix:**
Use the same replacer as `text()`, e.g. `JSON.stringify(v, plain)`, and apply the size limit to that serialized value so report-mode results match the documented handling.

## F-5b094ee5651dcd2f12d5 — P2 — NPM modules are executed with `require` bound to an empty base path (`load('', r)`), unlike packaged modules which pass their own path. A relative `re

Status: rejected; origin: guru (model)
File: src/core.ts · line: 504
Original: [JSON](../../guru/52261773204-1/findings.json)

**Unverified finding:**
NPM modules are executed with `require` bound to an empty base path (`load('', r)`), unlike packaged modules which pass their own path. A relative `require('./dep')` inside an npm module therefore resolves against the app root, potentially loading an unrelated packaged file or failing with `Module not found` instead of resolving against the module's own URL/key.

**Suggested fix:**
Pass the module identity as the `from` argument (`r => load(url, r)`) and ensure `resolve` handles URL-style bases, or guarantee that collection rewrites every relative specifier to an absolute module URL before execution.

## F-1a96ae573b7ea7fbd768 — P3 — The built-in override check only considers `request + '.js'` and `request + '.ts'`, while the normal resolver also supports `.tsx`, `.jsx`, and `/inde

Status: pending; origin: guru (model)
File: src/core.ts · line: 510
Original: [JSON](../../guru/52261773204-1/findings.json)

**Unverified finding:**
The built-in override check only considers `request + '.js'` and `request + '.ts'`, while the normal resolver also supports `.tsx`, `.jsx`, and `/index` files. A packaged module such as `ui.tsx` or `ui/index.js` therefore fails to shadow a built-in `ui` module even though the resolution comment says packaged files win.

**Suggested fix:**
Check all candidate paths the normal resolver accepts (`.ts`, `.js`, `.tsx`, `.jsx`, `.json` and their `/index` variants), or resolve the packaged path first and only load the built-in SDK module when no packaged candidate exists.

