## 0.2.0
Automated: `npm test` (result in CHANGELOG). Typecheck: not run (no node_modules/network in build sandbox).
Device (pending):
1. Open in Expo Go: "ADHDMaxx" lists Counter.
2. Tap Counter, tap the button 3 times, go back, reopen: "Count: 3".
3. Hold Counter, turn Allow storage off, tap Run: "Failed", "Storage permission not granted".
4. New, set code to `while (true) {}`, Run: "Stopped" after 10 s, Back still works.
5. Code `await fetch('https://example.com')`: "Failed".
6. Grid, force-quit, reopen: grid persists. Check dark mode.
