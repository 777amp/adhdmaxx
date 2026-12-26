# Plan: 0.25.0 (F-05 UI schema, F-06 component registry, F-07 layouts/text/icons/images). Applies on 0.24.0.
Goal: `await host.ui.render(tree)` draws real native views.
- [x] 1 F-05 versioned schema and validation (src/ui-schema.ts)
- [x] 2 F-06/F-07 registry: column, row, section, spacer, divider, text, icon, image (src/render.tsx)
- [x] 3 runner integration, no keyboard accessory bar, Testing page, types, docs, patch
Acceptance: bad trees are refused with their path; only registry components render; typecheck, tests, iOS bundle.
Decisions:
- schema version 1 is added by the guest bridge; unknown props are errors, not ignored.
- the WebView stays mounted under the native view so guest code keeps running.
- images are data: URLs only; rejected: remote URLs (bypasses the host allow-list).
- no buttons or inputs yet (F-08, F-09, with events in F-10).
Changes: src/ui-schema.ts, src/render.tsx new; core bridge, runner, types, reference, Testing, tests. Next: F-08, F-10.
