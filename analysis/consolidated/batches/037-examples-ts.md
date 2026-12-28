# Batch 037: src/examples.ts

Review each reported issue against current source before fixing. Preserve unrelated behavior. Fix root causes, add regression tests, run checks, and update statuses.json. Return only changed files. Stop after this batch.

## F-14b288c6ffe0b6e405f1 — P2 — The VAULT example declares only 'storage' and 'secrets' permissions, but its script calls host.fs.write/read/list and never uses host.storage. Under t

Status: rejected; origin: guru (model)
File: src/examples.ts · line: 76-80
Original: [JSON](../../guru/52261773204-1/findings.json)

**Unverified finding:**
The VAULT example declares only 'storage' and 'secrets' permissions, but its script calls host.fs.write/read/list and never uses host.storage. Under the host permission model, the example lacks the required filesystem permission and will fail when accessing host.fs.

**Suggested fix:**
Declare the filesystem permission required by host.fs (e.g. 'fs' or 'files' as supported by the host) alongside 'secrets', and remove 'storage' unless it is actually used.

## F-32c6e0de3fd75771b7a7 — P2 — Setting injectedJavaScriptBeforeContentLoadedForMainFrameOnly to false injects the host script into every subframe, not just the top-level guest docum

Status: rejected; origin: guru (model)
File: src/guest.ts · line: 3
Original: [JSON](../../guru/52261773204-1/findings.json)

**Unverified finding:**
Setting injectedJavaScriptBeforeContentLoadedForMainFrameOnly to false injects the host script into every subframe, not just the top-level guest document. An untrusted guest can create iframes whose content receives the host bridge/injected script, expanding the privileged attack surface.

**Suggested fix:**
Set this option to true (or omit it to use the safer default) so injected host code only runs in the main frame, unless subframe injection is explicitly required and origin-restricted.

