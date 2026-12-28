# Batch 013: References/Workspace/classicappgriddark.html

Review each reported issue against current source before fixing. Preserve unrelated behavior. Fix root causes, add regression tests, run checks, and update statuses.json. Return only changed files. Stop after this batch.

## F-ee9a0bc23a3e22a0316a — P2 — All styling is generated at runtime by the Tailwind Play CDN script. The page ships no compiled CSS, so it renders completely unstyled until the CDN s

Status: pending; origin: guru (model)
File: References/Workspace/classicappgriddark.html · line: 8
Original: [JSON](../../guru/52261773204-1/findings.json)

**Unverified finding:**
All styling is generated at runtime by the Tailwind Play CDN script. The page ships no compiled CSS, so it renders completely unstyled until the CDN script downloads and JIT-compiles the config, and it renders unstyled permanently if the CDN is blocked, offline, or slow. The script is also loaded without an integrity hash or crossorigin attribute, so a compromise of that CDN injects arbitrary script into every page load.

**Suggested fix:**
Build the Tailwind CSS ahead of time (or inline a static stylesheet generated from this config) and serve it from the app bundle; if the CDN must stay, add an integrity and crossorigin attribute on the script tag.

## F-febfb07b02869c454f63 — P2 — The page loads the Tailwind Play CDN and compiles utility classes in the browser at runtime. The Play CDN is documented as not for production: every p

Status: pending; origin: guru (model)
File: References/Workspace/compactappgriddark.html · line: 8
Original: [JSON](../../guru/52261773204-1/findings.json)

**Unverified finding:**
The page loads the Tailwind Play CDN and compiles utility classes in the browser at runtime. The Play CDN is documented as not for production: every page load downloads a large script, generates CSS after first paint (visible FOUC/unstyled flash), and adds a hard third-party runtime dependency that will break the whole layout if cdn.tailwindcss.com is blocked or unavailable.

**Suggested fix:**
Precompile the Tailwind build (CLI/PostCSS) against this config and link the generated static CSS file from the document head, removing the CDN script and the runtime config script.

## F-d8319dadb096263a8779 — P2 — The page loads an unpinned third-party Tailwind Play CDN script at runtime and performs client-side CSS generation. In production this adds a supply-c

Status: pending; origin: guru (model)
File: References/Workspace/compactapplistdark.html · line: 8
Original: [JSON](../../guru/52261773204-1/findings.json)

**Unverified finding:**
The page loads an unpinned third-party Tailwind Play CDN script at runtime and performs client-side CSS generation. In production this adds a supply-chain dependency without integrity checking, blocking network/JIT overhead, and causes the entire UI to be unstyled if the CDN is unavailable.

**Suggested fix:**
Build the Tailwind stylesheet at build time and ship a local hashed CSS asset; if an external script is unavoidable, pin a version and add integrity and crossorigin attributes.

## F-3e591fcef23d65c53f51 — P2 — The page depends on the Tailwind Play CDN, which is a browser-side JIT compiler explicitly documented as not for production. Every load must first fet

Status: pending; origin: guru (model)
File: References/Workspace/groupedapplistdark.html · line: 8
Original: [JSON](../../guru/52261773204-1/findings.json)

**Unverified finding:**
The page depends on the Tailwind Play CDN, which is a browser-side JIT compiler explicitly documented as not for production. Every load must first fetch and execute this third-party script and then generate CSS at runtime, causing a flash of unstyled content and a much slower first paint; because it is loaded without an integrity hash or versioned lock, a compromise of the CDN (or an outage of it) directly affects this page, which renders unstyled/broken when the script is blocked.

**Suggested fix:**
Compile the stylesheet at build time with the Tailwind CLI (using the same config already inlined here) and ship a static, hashed CSS file referenced via <link rel="stylesheet">, removing the CDN script entirely.

