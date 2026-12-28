# Batch 038: src/device.ts

Review each reported issue against current source before fixing. Preserve unrelated behavior. Fix root causes, add regression tests, run checks, and update statuses.json. Return only changed files. Stop after this batch.

## F-29be332861fdef75f8fa — P2 — deviceCall has no method whitelist: any method not matching the earlier branches is treated as a haptic request keyed by `key`. An unknown or misspell

Status: rejected; origin: guru (model)
File: src/device.ts · line: 37-39
Original: [JSON](../../guru/52261773204-1/findings.json)

**Unverified finding:**
deviceCall has no method whitelist: any method not matching the earlier branches is treated as a haptic request keyed by `key`. An unknown or misspelled host method that happens to pass a haptic name (e.g. host.call('device.vibrate', 'light')) silently succeeds and fires a haptic instead of failing, while an unknown method with any other key fails with the misleading 'Haptic types: ...' message rather than an 'unsupported' error (the 'unsupported' ErrorCode is never produced).

**Suggested fix:**
Guard the haptic branch with an explicit method check (e.g. if (method !== 'haptic') throw new HostError('unsupported', `Unknown device method: ${method}`);) before validating `key` against HAPTICS.

## F-fb33a0c9c90c2bf895c9 — P2 — On Android, React Native's Share.share resolves with Share.sharedAction even when the user dismisses the sheet (Share.dismissedAction is iOS-only). Th

Status: pending; origin: guru (model)
File: src/native.ts · line: 16-16
Original: [JSON](../../guru/52261773204-1/findings.json)

**Unverified finding:**
On Android, React Native's Share.share resolves with Share.sharedAction even when the user dismisses the sheet (Share.dismissedAction is iOS-only). This contradicts the declared contract in src/device.ts ('Resolves false when the sheet is dismissed'), so host share calls report success for cancelled shares and mini-apps show a 'shared' confirmation that did not happen.

**Suggested fix:**
Change the contract to Promise<boolean | null> (null = unknown) and return null on Android, e.g. Platform.OS === 'ios' ? action === Share.sharedAction : null; update device.ts and mini-app docs accordingly.

## F-89829bb79ac6f1f8758e — P2 — The appstate listener drops the 'background' value. On Android, AppState only reports 'active' and 'background' ('inactive' is iOS-only), so a mini-ap

Status: pending; origin: guru (model)
File: src/system.ts · line: 39-43
Original: [JSON](../../guru/52261773204-1/findings.json)

**Unverified finding:**
The appstate listener drops the 'background' value. On Android, AppState only reports 'active' and 'background' ('inactive' is iOS-only), so a mini-app subscribed to 'appstate' never receives any event when it is sent to the background on Android; state cannot be flushed or timers paused. On iOS the same state only arrives indirectly as 'inactive'.

**Suggested fix:**
Emit every change, e.g. AppState.addEventListener('change', (state) => emit(state)), or explicitly map and emit 'background' as well; if background emissions must be deferred, queue the latest state and emit it on 'active'.

## F-97d821380c47739ae46e — P3 — clipboard.read silently truncates the clipboard to 80000 characters, whereas clipboard.write and share.text reject any string longer than 80000 charac

Status: pending; origin: guru (model)
File: src/device.ts · line: 24-24
Original: [JSON](../../guru/52261773204-1/findings.json)

**Unverified finding:**
clipboard.read silently truncates the clipboard to 80000 characters, whereas clipboard.write and share.text reject any string longer than 80000 characters with an error. Reading a large clipboard therefore returns silently corrupted, prefix-only text with no signal to the mini-app.

**Suggested fix:**
Make the read path consistent with text(): throw new HostError('limit', 'Expected text of 1 to 80000 characters') when the clipboard exceeds MAX, or return a length/truncated flag so the mini-app can detect truncation.

