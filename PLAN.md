# Plan: 0.18.0 (E-04, E-05, edit button on run screen)
Goal: capability registry, app-scoped files, one tap from a running app to its editor. Applies on 0.17.0.
- [x] 1 gear on run screen
- [x] 2 E-04 registry (src/core.ts)
- [x] 3 E-05 host.fs (src/fs.ts, store, runner)
- [x] 4 Testing checks, tests, docs, patch
Decisions:
- host.fs is text files in one AsyncStorage entry per app; rejected: real directories (traversal surface, not testable in Node). Binary files later.
- host.fs uses the existing Allow storage switch; rejected: a second permission before E-13.
Changes: see docs/CHANGELOG.md; device checks pending.
Next: E-06, E-07.
