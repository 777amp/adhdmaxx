# Plan: 0.55.0 — Date and time control
1. [x] datetime node in schema, renderer, types, reference.  2. [x] Fix test app escaping, add parse test.
- Chose @react-native-community/datetimepicker (in Expo Go); rejected typed text and a custom picker.
- src/{ui-schema.ts,render.tsx,reference.ts,core.ts}, sdk/host.d.ts — the control.
- src/testing.ts, tests/core.test.ts — checks. docs/*, versions — 0.55.0.
