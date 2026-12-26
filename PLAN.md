# Plan: 0.21.0 (E-10 camera/photos, E-14 SDK types and reference, Testing page)
Goal: E-10, E-14, nicer Testing page that opens once after each update. Applies on 0.20.0.
- [x] 1 E-10 host.photos (src/device.ts, runner, permission)
- [x] 2 E-14 sdk/host.d.ts, docs/SDK.md, Reference screen
- [x] 3 Testing page redesign and auto-open
- [x] 4 tests, docs, patch
Decisions:
- "e 10 and 14" read as E-10 and E-14 (two items, per the 2-3 item batch); E-11 to E-13 not started.
- photos are returned as a JPEG data URL, longest side 1024; rejected: file URIs (guest cannot read them).
- one "camera and photos" switch.
- heartbeat ignored while a host call is open: the camera can suspend the WebView.
- auto-open keys on RELEASE in src/testing.ts, not app.json (which changes after the patch loads).
Changes: see docs/CHANGELOG.md; device checks pending. Next: E-11, E-12.
