# Shortcuts (S66, 0.61.0)

## Run Script in Background
Runs a script with Allow in Shortcuts on, without opening ADHDMaxx (0.79.0 IPA). Available: `host.run.input`, `host.fetch` (text and JSON), `host.notify.schedule` (notifications must already be allowed), `console`, `setTimeout`. Everything else rejects with `unsupported`, and `require` is not available. The result is the returned value, or the console lines. Limit 25 seconds; an endless loop cannot be stopped.

Passed on iPhone (iOS 27.2.1, 2026-12-28).

## What is happening
ADHDMaxx gets one Shortcuts and Siri action, **Run Script**. It runs a script you allowed and hands its result back.
This adds native code, so it needs a new IPA. It is built early, ahead of the Phase C gate, to prove iOS finds the action.

## What to do
1. Apply the patch and push.
2. In GitHub: Actions > Build iOS IPA > Run workflow.
3. Download the IPA from the run's Artifacts and install it over the current app with SideStore. Do not delete the app first.
4. Start Metro as usual, open ADHDMaxx, then Settings > What to test.
5. Export the report and send it back.

If the build fails, send `xcodebuild.log` from the `ios-build-logs` artifact.

## Use
- Edit a script and turn on **Allow in Shortcuts**.
- In Shortcuts add **Run Script**, pick the script and optionally type an Input. The script reads it as `host.run.input`.
- What the script returns is the action's result. An error or Stop fails the action.

## Limits
- ADHDMaxx opens to run the script; it cannot run in the background.
- The action gives up after 25 seconds and stops the script.
- Input and result are text. Mini-apps with screens are not offered.
- The switch is off for copies, templates and new installs.
