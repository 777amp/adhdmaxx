## 0.9.0 (pending)
- Code on two lines: `console.warn("hi")` then `null.x`. Run: orange "hi", red "Line 2: ...". Errors only hides "hi".

## 0.8.0 (pending)
- Hold the last app, Pin: it moves to the top with a star; force-quit, reopen: still there. Unpin: it moves back.

## 0.7.0 (pending)
- Run Counter, tap Stop: app disappears, "Stopped"; tap Restart: it returns with the same count.

## 0.6.0 (pending)\n- Save hi.js (console.log(1)) to Files. Add, Import file, pick it: editor opens "hi"; Run logs 1.\n- Import a .png: "Import failed".\n- Add replaces New in earlier checks (Add, New script).\n\n## 0.5.0 (pending)
- Home, pull down, type "cou": only Counter apps show; "zzz": "No matches".
- Settings, Sort by name on: list is alphabetical.
- Hold an app, Share code: share sheet holds the source.
- Edit, type at the end of long code: caret stays above the keyboard.

## 0.4.0 (pending)
- Hold Counter, Duplicate: "Counter copy" appears; running it fails with storage not granted.
- Hold the copy, Delete, confirm: it disappears.
- Settings, turn Grid on, go back: grid. Force-quit and reopen: still grid (replaces the old Grid button in check 6).

## 0.3.0 (pending)
- Home, editor, runner look right in light and dark mode.
- iOS Larger Text: rows grow, nothing clips.
- Hold an app, edit name and code, go back: changes persist.

## 0.2.3
Device checks, additionally:
7. Code `for (let i = 0; i < 100; i++) console.log(i)`, Run: "Stopped", "Too many messages".
8. Code `for (let i = 0; i < 11; i++) await host.storage.set("k" + i, "x".repeat(99000))` with Allow storage on: "Storage quota exceeded".

## 0.2.2
User report: app runs on device (0.2.1). Header overlap fix and checks below not yet verified.

## 0.2.0
Automated: `npm test` (result in CHANGELOG). Typecheck: not run (no node_modules/network in build sandbox).
Device (pending):
1. Open in Expo Go: "ADHDMaxx" lists Counter.
2. Tap Counter, tap the button 3 times, go back, reopen: "Count: 3".
3. Hold Counter, turn Allow storage off, tap Run: "Failed", "Storage permission not granted".
4. New, set code to `while (true) {}`, Run: "Stopped" after 10 s, Back still works.
5. Code `await fetch('https://example.com')`: "Failed".
6. Grid, force-quit, reopen: grid persists. Check dark mode.
