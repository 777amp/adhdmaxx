# Plan: 0.23.0 (E-13 permissions, F-02 local page assets). Applies on 0.22.0.
Goal: review and revoke permissions in one place; index.html with its own CSS and JS files.
- [x] 1 E-13 Settings > Permissions, revoke one or all
- [x] 2 F-02 local <link> and <script> in packaged HTML
- [x] 3 Testing page, tests, docs, patch
Acceptance: revoked access is refused on the next run; only packaged files load; typecheck, tests, iOS bundle.
Decisions:
- revoking keeps saved data and secrets, cancels pending notifications; rejected: deleting data (destructive).
- granting stays in the editor; this screen only removes.
- page scripts run after the HTML is inserted, in order, before main; rejected: parsing HTML on the host.
- existing auto-append of .css and .html is kept for older apps.
Changes: src/permissions.ts, app/permissions.tsx new; page loader in src/core.ts; settings, testing, reference, tests. See docs/CHANGELOG.md. Next: F-03, F-04.
