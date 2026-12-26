# Plan: 0.22.0 (E-11 notifications/location, E-12 events). Applies on 0.21.0.
Goal: local notifications, foreground location, host.on subscriptions. Expo Go, iOS.
Scope: E-11, E-12. Not E-13 (central permission management).
- [x] 1 E-11 host.notify.schedule/cancel/list, host.location
- [x] 2 E-12 host.on(appstate|theme|location|notification)
- [x] 3 types, reference, Testing page, tests, docs, patch
Acceptance: per-app switches; nothing outlives Stop/leave except scheduled notifications; typecheck, tests, iOS bundle.
Decisions:
- notification ids are `<appId>:<name>`, 20 pending per app; rejected: guest-chosen global ids (cross-app cancel).
- switching notifications off or deleting the app cancels its pending ones.
- no remote push, background location or notification-tap events; rejected: needs a custom build or a live guest.
Changes: src/{events,notify,system}.ts new; core/device/runner bridge, editor switches, delete cleanup, types, reference, Testing, tests. See docs/CHANGELOG.md; device checks pending. Next: E-13.
