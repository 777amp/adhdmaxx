# Plan: background work (S61–S63)
1. [x] T-1 (0.63.14) Run all on Testing; passed on iPhone.
2. [x] S61 (docs/BACKGROUND.md) Investigate BGContinuedProcessingTask, BGProcessingTask, background URLSession: limits, signing, Expo vs local Swift.
3. [~] S62 (0.63.15) `host.job`: identity, progress, checkpoint, result, recovery. Device check pending.
4. [~] S63 (0.65.1) `expo-background-task` task with run log, scene-less launch workaround. IPA build and device checks pending.
5. [~] S64 (0.66.0) Local Swift background downloads as `host.transfer`. Rejected: expo-file-system (no recovery). Uploads and resume left out. IPA build and device checks pending.
6. [~] S67/S67a (0.67.0) Spotlight for linkable apps; shared text to an app. Rejected: App Group for files (unproven under SideStore). Files and outgoing sheet left out.
7. [~] S67b (0.68.0) Own WidgetKit extension. Rejected: expo-widgets (needs App Groups). Widget takes a pasted app link; no live data.

## Acceptance
Run all finishes without taps per check; `npm test`, `npm run typecheck`.

Storage checkpoints (P-*) keep their pending device status in docs/STATUS.md.
