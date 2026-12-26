# Plan: 0.24.0 (F-03 theme and safe areas, F-04 keyboard and layout). Applies on 0.23.0.
- [x] 1 F-03 --host-* colors, safe-area padding, Dynamic Type, no overflow
- [x] 2 F-04 run screen shrinks above the keyboard, console hides while typing
- [x] 3 Testing page, tests, docs, patch
Acceptance: pages readable in light and dark; nothing under the home indicator or keyboard; typecheck, tests, iOS bundle.
Decisions:
- CSS variables follow prefers-color-scheme; rejected: a bridge call (flash of wrong color).
- pinch zoom stays for accessibility; only double-tap zoom is off.
- keyboard overlap is measured from the view; rejected: header-height offset (breaks with console/large titles).
Changes: PAGE_CSS in src/core.ts; src/layout.ts, src/keyboard.ts new; run screen, testing, reference, tests. Next: F-05, F-06.
