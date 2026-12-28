# Batch 008: eslint-report.json

Review each reported issue against current source before fixing. Preserve unrelated behavior. Fix root causes, add regression tests, run checks, and update statuses.json. Return only changed files. Stop after this batch.

## F-12e3746e300eb9a383a7 — P2 — In src/code-editor.tsx, jump suppression compares only jumped.current === jump.at, and the path reset effect never clears jumped.current. Switching fr

Status: pending; origin: guru (model)
File: eslint-report.json · line: 469
Original: [JSON](../../guru/52261773204-1/findings.json)

**Unverified finding:**
In src/code-editor.tsx, jump suppression compares only jumped.current === jump.at, and the path reset effect never clears jumped.current. Switching from a file that consumed jump at value 'x' to another file whose jump also has at 'x' returns early, so the second jump is never selected or revealed. The effect also omits jump and reveal from its dependency array, so a changed jump.line/path with the same at is ignored.

**Suggested fix:**
Reset jumped.current on path changes or key the consumed marker by `${path}:${jump.at}`; include jump and reveal in the dependency list or stabilize reveal.

## F-25c85a5d47f0c60aaae2 — P2 — In the embedded src/code-editor.tsx, the search-reveal effect depends only on [current, query, finding] while reading matches (derived from code) and 

Status: pending; origin: guru (model)
File: eslint-report.json · line: 469
Original: [JSON](../../guru/52261773204-1/findings.json)

**Unverified finding:**
In the embedded src/code-editor.tsx, the search-reveal effect depends only on [current, query, finding] while reading matches (derived from code) and reveal. When code changes with Find open and the normalized current index stays the same, matches can move or appear without the effect rerunning, so the active match is highlighted but the editor does not scroll to it.

**Suggested fix:**
Depend on the active match position (or matches) and a stable reveal callback so the effect reruns whenever the current match changes location.

## F-40e6324f46024b7819c6 — P2 — The path-reset effect clears selection and pending state but does not reset `jumped.current`. If an error jump to file A uses `jump.at`, then the user

Status: pending; origin: guru (model)
File: src/code-editor.tsx · line: 114-124
Original: [JSON](../../guru/52261773204-1/findings.json)

**Unverified finding:**
The path-reset effect clears selection and pending state but does not reset `jumped.current`. If an error jump to file A uses `jump.at`, then the user navigates to another file and back to A with the same jump object, the jump effect returns early because `jumped.current === jumpAt`; the error line is no longer selected, flashed, or scrolled into view.

**Suggested fix:**
Reset `jumped.current = ''` in the `[path]` reset effect, or key the recorded jump by both path and `at` so returning to a previously jumped file jumps again.

## F-138a12e2ebd0a3822f02 — P3 — The [path] effect synchronously calls setIndex(0) and setFlash(null) after every path change, causing an extra cascading render on each file switch; t

Status: pending; origin: guru (model)
File: eslint-report.json · line: 469
Original: [JSON](../../guru/52261773204-1/findings.json)

**Unverified finding:**
The [path] effect synchronously calls setIndex(0) and setFlash(null) after every path change, causing an extra cascading render on each file switch; this is also flagged by react-hooks/set-state-in-effect.

**Suggested fix:**
Key the editor state by path or reset index/flash in the navigation handler before changing path so the state is correct on the first render.

