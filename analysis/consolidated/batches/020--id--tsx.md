# Batch 020: app/run/[id].tsx

Review each reported issue against current source before fixing. Preserve unrelated behavior. Fix root causes, add regression tests, run checks, and update statuses.json. Return only changed files. Stop after this batch.

## F-3ebc7f4a18953ce4bb5a — P2 — The component mutates refs directly in the render body (`statusRef.current = status; devRef.current = dev;`). With React's concurrent renderer, a rend

Status: pending; origin: guru (model)
File: app/run/[id].tsx · line: 113-115
Original: [JSON](../../guru/52261773204-1/findings.json)

**Unverified finding:**
The component mutates refs directly in the render body (`statusRef.current = status; devRef.current = dev;`). With React's concurrent renderer, a render that is discarded or replayed (StrictMode double render, interrupted transition, Suspense retry) still overwrites these refs, so async callbacks and effects that read them (compile completion handler, log handler, back/stop handling) can observe `status`/`dev` values from a render that was never committed. The `react-hooks/refs` rule treats this as an error (part of the 9 errorCount for this file), so `eslint` also fails the lint gate.

**Suggested fix:**
Do not assign refs during render. Sync them in an effect instead: `useEffect(() => { statusRef.current = status; devRef.current = dev; }, [status, dev]);` (or extract a shared `useLatest` helper and use it for both refs).

## F-4214c57c42b428693da5 — P2 — `statusRef` and `devRef` are written in the component body, so `.current` is mutated during render. With concurrent rendering or an abandoned render, 

Status: pending; origin: guru (model)
File: app/run/[id].tsx · line: 115
Original: [JSON](../../guru/52261773204-1/findings.json)

**Unverified finding:**
`statusRef` and `devRef` are written in the component body, so `.current` is mutated during render. With concurrent rendering or an abandoned render, these refs can retain values from a render that never committed, and event/effect handlers can observe stale or mismatched `status`/`dev` values. This violates React's ref rules and is reported by `react-hooks/refs`.

**Suggested fix:**
Move the ref updates into `useEffect`/`useLayoutEffect` keyed on `status` and `dev` (or use a latest-value hook that updates in an effect), and do not assign `.current` during render.

## F-a7f39379025bdb0db89e — P2 — `keyboard.inset` is read during render (flagged as 'Cannot access ref value during render' at 243:16, 244:67 and 276:8) and is used to compute `paddin

Status: pending; origin: guru (model)
File: app/run/[id].tsx · line: 243-244
Original: [JSON](../../guru/52261773204-1/findings.json)

**Unverified finding:**
`keyboard.inset` is read during render (flagged as 'Cannot access ref value during render' at 243:16, 244:67 and 276:8) and is used to compute `paddingBottom` and, at line 276, to decide whether the console panel is rendered. A ref-backed value read during render does not schedule a re-render, so when the soft keyboard opens or closes the padding and console-visibility decision can keep the stale inset, leaving content obscured by the keyboard.

**Suggested fix:**
Expose the keyboard inset as React state from the keyboard hook (subscribe to keyboard show/hide and `setInset`), read that state during render, and keep the ref only for the native view handle passed to `ref`. If the hook must stay ref-based internally, have the component subscribe to the value and store it in `useState`.

## F-8776545624e01dfbd269 — P3 — The focus effect calls restart() even when the app is not found or is disabled. restart() sets status to 'Running' while app is null, so the header sh

Status: pending; origin: guru (model)
File: eslint-report.json · line: 322
Original: [JSON](../../guru/52261773204-1/findings.json)

**Unverified finding:**
The focus effect calls restart() even when the app is not found or is disabled. restart() sets status to 'Running' while app is null, so the header shows the dev tools and a Stop (then Restart) control for a mini-app that never loaded, and the status state misrepresents the 'Mini-app not found'/'Deactivated' state.

**Suggested fix:**
Only call restart() when `found && !found.disabled`; otherwise set status to a non-running terminal state (e.g. 'Stopped') and clear ui/logs so the header does not offer Stop/Restart for a missing app.

