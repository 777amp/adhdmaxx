# Batch 018: eslint-report.json

Review each reported issue against current source before fixing. Preserve unrelated behavior. Fix root causes, add regression tests, run checks, and update statuses.json. Return only changed files. Stop after this batch.

## F-9e8114d5b4c85727a73a — P2 — src/render.tsx:43 (Sheet) resets its local `dismissed` flag inside a useEffect that calls setDismissed. This triggers the react-hooks/set-state-in-eff

Status: pending; origin: guru (model)
File: eslint-report.json · line: 750-759
Original: [JSON](../../guru/52261773204-1/findings.json)

**Unverified finding:**
src/render.tsx:43 (Sheet) resets its local `dismissed` flag inside a useEffect that calls setDismissed. This triggers the react-hooks/set-state-in-effect error reported in the run (errorCount: 2 for this file), so the lint gate fails, and it causes a cascading extra render every time a sheet is closed by the guest. The reset is needed (without it a swipe-dismissed sheet whose `open` later flips false->true would never show again), but it does not belong in an effect.

**Suggested fix:**
Drop the effect and use React's render-phase state adjustment, which is re-run automatically when `node.open` changes: `if (!node.open && dismissed) setDismissed(false);` right after the useState call. This keeps the reset semantics, removes the extra render pass, and clears the lint error.

## F-e809e7946a0ee612e503 — P2 — src/render.tsx:146-147 (useScreens) writes `latest.current = count` during render. This is flagged as react-hooks/refs and fails lint, and mutating a 

Status: pending; origin: guru (model)
File: eslint-report.json · line: 760-769
Original: [JSON](../../guru/52261773204-1/findings.json)

**Unverified finding:**
src/render.tsx:146-147 (useScreens) writes `latest.current = count` during render. This is flagged as react-hooks/refs and fails lint, and mutating a ref during render is unsafe under concurrent rendering/StrictMode (a discarded render still leaves the ref mutated). The ref is also unnecessary because `dismiss` is recreated on every render and could simply close over `count`.

**Suggested fix:**
Remove the render-time ref write. Either read `count` directly in `dismiss` (`const next = popped(total, count, index, dismissCount); if (next === count || root?.type !== 'navigation') return; setPop({ total, count: next }); press(root.onBack);`) or, if the same-tick guard is required, keep the ref in sync inside `useEffect(() => { latest.current = count; }, [count]);` and never assign it in the render body.

## F-5c8f361ecadca05e13d9 — P2 — src/render.tsx:60-65 (useSynced) detects guest echoes by keeping the last 50 values ever sent and skipping any remote value that appears anywhere in t

Status: rejected; origin: guru (model)
File: eslint-report.json · line: 777
Original: [JSON](../../guru/52261773204-1/findings.json)

**Unverified finding:**
src/render.tsx:60-65 (useSynced) detects guest echoes by keeping the last 50 values ever sent and skipping any remote value that appears anywhere in that window (`!echoed(sent.current, remote)`). Once the user has produced a value once, any later legitimate guest-driven update equal to any value in that window is silently discarded and the control keeps showing stale local state. This is easy to hit with small domains: for a Toggle, after the user flips it off and on, both `true` and `false` are in `sent`, so the guest can never programmatically change that toggle again until the component remounts; the same applies to a Stepper over a small range or a Picker with few options, and to an Input whose value the guest resets to a previously typed string.

**Suggested fix:**
Track only the most recent locally sent value instead of a 50-entry history and clear the pending marker once it is echoed, e.g. `const sent = useRef<{ pending: boolean; value: T }>({ pending: false, value: initial });` with the setter doing `sent.current = { pending: true, value: next }; setLocal(next);` and the effect applying `remote` unless `sent.current.pending && Object.is(sent.current.value, remote)` (in which case it just clears `pending`). That way a later guest value that happens to equal an older local entry is still applied.

