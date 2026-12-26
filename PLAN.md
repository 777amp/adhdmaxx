# Plan: 0.20.0 (E-08 clipboard and sharing, E-09 device info and haptics)
Goal: E-08, E-09. Applies on 0.19.1.
- [x] 1 registry, src/device.ts
- [x] 2 runner adapters, "Allow clipboard"
- [x] 3 Testing checks, tests, docs, patch
Decisions:
- only clipboard needs a switch; share is confirmed by the user in the sheet; rejected: switches for haptics/device.
- text only; no files or images until needed.
- device info has no identifiers or device name.
- startup timeout pauses while a host call is open (share sheet, paste prompt).
Changes: see docs/CHANGELOG.md; device checks pending.
Next: E-10, E-11.
