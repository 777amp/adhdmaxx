# SDK audit (0.83.6)

Scope: the guest object, host dispatch and TypeScript handlers against `sdk/host.d.ts`, the capability registry and the documents. Swift was not audited in depth, and nothing ran on a device.

## Checked
- Member names in `sdk/host.d.ts` and the guest `host` object match in both directions (compared by script on 0.83.5). The existing contract test covers that every registry method is reachable and gated.

## Fixed
See the 0.83.6 changelog entry. Each runtime fix has a test in `tests/sdk-refinement.test.ts`.

## Open
- More than 50 guest messages in a second stops a run, including a fast loop of awaited calls (for example `folders.readChunk`). Documented, not changed: it is also the runaway-loop guard.
- Background `r.text()` is a function while the app gives a string. Changing it would break background scripts that call it.
- `ssh`, `git` and `mcp` payloads are fixed without a capability version change, so `requires` cannot ask for the fix.
- UI children are keyed by position. Inserting or removing a sibling can move local control state (an open sheet, a focused field) to its neighbour. A `key` prop would be a `ui` addition.
- `image.batch` and `pdf.split` keep files already written when a later item fails (reported in `error.completed` since 0.83.7).
- Document and image calls have no cap on how many may queue.
- `launcher`, `job`, `run.call` and `pdf.create` input stay at 100 KB or less.

## Not audited
Native Swift modules, renderer accessibility, Dynamic Type, gestures and safe areas, ZIP import beyond manifest checks, and the SSH Rust core.

## Isolation
AGENTS.md rules out new isolation or permission restrictions between the host and its single user's apps, so none were added. `git` repositories stay shared by all apps, as documented.
