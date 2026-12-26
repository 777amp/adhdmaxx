# Plan: 0.27.0 (F-09 forms and inputs; F-11 mini-app navigation). Applies on 0.26.0.
- [x] 1 input, toggle, stepper, picker
- [x] 2 navigation and screen on the native stack
- [x] 3 Testing page, tests, types, docs, patch
Decisions:
- controls show the user's value at once; rejected: waiting for the guest round trip (cursor jumps).
- the app owns the screen list and pops in onBack, like sheets; rejected: a second navigation state in the host.
- react-native-screens stack inside the run screen; rejected: one router route per screen (would end the guest).
- no date picker or slider; rejected: new dependencies for this batch.
Next: F-12.
