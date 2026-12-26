# Plan: batch 10 (0.10.0)
Goal: finish section B. Spec: SF Symbols; System/Light/Dark setting; titled native stack; keyboard and safe areas; VoiceOver and large text; grouped layouts.
- [x] 1 B-05 B-06 B-07
- [x] 2 B-08 B-09 B-10
Decisions:
- expo-symbols (in Expo Go); rejected: vector-icons.
- Appearance.setColorScheme; rejected: own palettes.
- RN views with PlatformColor; rejected: rewriting screens in @expo/ui.
- Applies on top of 0.9.0 as a diff (ui.patch).
- Roadmap: docs/ROADMAP.md (A-J).

Done:
- src/ui.tsx: icons, rows, sections, theme helper (B-05, B-06, B-09, B-10)
- app/_layout.tsx: titled stack, minimal back button, saved theme (B-06, B-07)
- app/index.tsx, settings.tsx, edit/[id].tsx, run/[id].tsx: layouts, keyboard Done, safe areas, VoiceOver options action (B-07..B-10)
- src/store.ts: theme field
Next: batch 11, C-08 ZIP import and validation, C-09 multi-file apps.
