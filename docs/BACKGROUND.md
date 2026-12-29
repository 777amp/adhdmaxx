# Background work (S61, 2026-12-28)

| Route | Use | Needs | Limits |
|---|---|---|---|
| `expo-background-task` + `expo-task-manager` (BGProcessingTask) | Deferred maintenance | New IPA | iOS chooses when; 15 min minimum delay; no Expo Go background execution |
| Local Swift module (BGContinuedProcessingTask) | Continue user-started work | New IPA, iOS 26+ | Can be expired or cancelled; unverified here |
| Background URLSession | Large transfers (S64) | New IPA | Library not chosen |

- Open SDK 58 bug: a terminated app relaunched in the background never starts React Native (https://github.com/expo/expo/issues/52878), so JS tasks would not run. S63 needs a workaround or a fix.
- Mini-app code runs in a WebView; do not rely on it running in the background.

## S63 (0.64.0)
- `src/background.ts` registers one task (15 min minimum) that only logs when it ran. Mini-app code is not run in the background.
- `modules/adhd-background` starts React Native when a launch has no scene (issue 52878). Adapted from the reporter's MIT repro; untested on a device.
- The IPA is a Debug dev client that loads JS from Metro, so a run after the app is closed probably also needs Metro reachable (untested).

- SideStore signing with background modes is untested.
