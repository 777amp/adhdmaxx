# Batch 026: src/net.ts

Review each reported issue against current source before fixing. Preserve unrelated behavior. Fix root causes, add regression tests, run checks, and update statuses.json. Return only changed files. Stop after this batch.

## F-61d40aac41f89c899689 — P2 — When the Reply has no streaming body, bodyOf calls res.text() with no size cap. The size check happens only after the entire body has been buffered, s

Status: pending; origin: guru (model)
File: src/net.ts · line: 49-51
Original: [JSON](../../guru/52261773204-1/findings.json)

**Unverified finding:**
When the Reply has no streaming body, bodyOf calls res.text() with no size cap. The size check happens only after the entire body has been buffered, so an allowed server that omits or understates Content-Length can force the host to allocate an arbitrarily large response before the 80 KB check runs.

**Suggested fix:**
Require a streaming body for responses with unknown or large Content-Length, or reject the fallback path when the response lacks a usable stream so the byte cap can be enforced before buffering.

## F-4cb85ffca79451ac7511 — P2 — When the picked file reports no size (`size` is null, which the file's own comment says pickers may do), `(file.size ?? 0)` evaluates to 0, so the pre

Status: pending; origin: guru (model)
File: src/read-capped.ts · line: 3-5
Original: [JSON](../../guru/52261773204-1/findings.json)

**Unverified finding:**
When the picked file reports no size (`size` is null, which the file's own comment says pickers may do), `(file.size ?? 0)` evaluates to 0, so the pre-load cap check always passes and `file.bytes()` loads the entire file into memory before the post-read length check runs. Picking a very large file can therefore exhaust memory / crash the app instead of being rejected with the message.

**Suggested fix:**
Do not treat an unknown size as 0. When `file.size` is null, either reject outright or read in bounded chunks (e.g. stream/slice up to `max + 1` bytes) and throw as soon as the accumulated length exceeds `max`, so the whole file is never materialized.

## F-918801ed4f380a305284 — P2 — parseUi enforces only a node-count limit and a per-image length limit, with no aggregate payload budget. A guest can submit 500 image nodes, each just

Status: rejected; origin: guru (model)
File: src/ui-schema.ts · line: 4
Original: [JSON](../../guru/52261773204-1/findings.json)

**Unverified finding:**
parseUi enforces only a node-count limit and a per-image length limit, with no aggregate payload budget. A guest can submit 500 image nodes, each just under 2,000,000 characters, and the tree passes validation while requiring roughly 1 GB of data URLs to be cloned, regex-scanned, and retained by the host, enabling memory or CPU exhaustion.

**Suggested fix:**
Track cumulative text/image characters or bytes while visiting nodes and reject the tree once an aggregate budget is exceeded, in addition to applying the per-node limits.

## F-5baf5986e6d12ea30096 — P3 — Redirect responses are followed without consuming or cancelling res.body. Repeated redirects can keep response streams and underlying connections open

Status: pending; origin: guru (model)
File: src/net.ts · line: 98-110
Original: [JSON](../../guru/52261773204-1/findings.json)

**Unverified finding:**
Redirect responses are followed without consuming or cancelling res.body. Repeated redirects can keep response streams and underlying connections open until garbage collection, leaking resources and potentially stalling later requests.

**Suggested fix:**
Before continuing to the next redirect hop, cancel or drain the redirect response body, for example with res.body?.cancel().catch(() => {}).

