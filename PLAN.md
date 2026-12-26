# Plan: 0.19.0 (E-06 secrets, E-07 networking)
Goal: encrypted per-app secrets and HTTPS requests to hosts the user allows. Applies on 0.18.0.
- [x] 1 registry permissions (src/core.ts)
- [x] 2 E-06 host.secrets (src/secrets.ts, expo-secure-store)
- [x] 3 E-07 host.fetch (src/net.ts)
- [x] 4 settings, Testing checks, tests, docs, patch
Decisions:
- network is an exact per-app host list, empty by default; rejected: one on/off switch (too broad).
- the host app performs requests; the guest CSP stays closed.
- redirects are followed by iOS; a response from an unlisted host is discarded, but that request was already sent.
- expo-secure-store installed on the user's machine with `npx expo install` (no installs in sandbox).
- duplicate and import never carry permissions.
Changes: see docs/CHANGELOG.md; device checks pending.
Next: E-08, E-09.
