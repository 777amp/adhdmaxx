# Batch 025: eslint-report.json

Review each reported issue against current source before fixing. Preserve unrelated behavior. Fix root causes, add regression tests, run checks, and update statuses.json. Return only changed files. Stop after this batch.

## F-65611787ba716347f64e — P2 — chooseFilter unconditionally calls ActionSheetIOS.showActionSheetWithOptions and Alert.prompt. On Android ActionSheetIOS throws ('ActionSheetIOS is no

Status: pending; origin: guru (model)
File: eslint-report.json · line: 322
Original: [JSON](../../guru/52261773204-1/findings.json)

**Unverified finding:**
chooseFilter unconditionally calls ActionSheetIOS.showActionSheetWithOptions and Alert.prompt. On Android ActionSheetIOS throws ('ActionSheetIOS is not supported on Android') and Alert.prompt is undefined, so tapping the console's Filter action on Android crashes the run screen.

**Suggested fix:**
Branch on Platform.OS: keep ActionSheetIOS/Alert.prompt for iOS and use Alert.alert (or a cross-platform sheet/modal) with explicit buttons plus a text input for the search option on Android.

## F-599adc774b912a296722 — P2 — The native choose() contract documented at the top of the file says it returns -1 when the dialog is cancelled, but the result is used directly as an 

Status: rejected; origin: guru (model)
File: src/dialogs.ts · line: 59-65
Original: [JSON](../../guru/52261773204-1/findings.json)

**Unverified finding:**
The native choose() contract documented at the top of the file says it returns -1 when the dialog is cancelled, but the result is used directly as an array index. In JavaScript list[-1] evaluates to the LAST element of the array, so a cancelled chooser resolves to the final option instead of null. Any mini app using host.ui.choose (e.g. picking 'Delete' as the last choice) will act as if the user selected that option when they merely dismissed the dialog.

**Suggested fix:**
Check the index before indexing, e.g. `return show(async () => { const i = await native.choose(title, list); return i >= 0 && i < list.length ? list[i] : null; });` so -1 (cancel) and out-of-range indices map to null.

