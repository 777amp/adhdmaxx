# Plan: 0.55.26 — S51 development client
Goal: native identity and dev client, Expo Go preserved.

1. [ ] S51 — bundle id com.777amp.adhdmaxx; `npx expo install expo-dev-client` (run by the patch command).
2. [ ] Expo service uses `--go` (user's service; not changed by this patch). Check: Testing > Expo Go still loads.

Next: S51a (build-ios.yml), S52. S54 dropped. S50a closes once 0.55.25 checks pass.
Rejected: io.github.* bundle id (user preference).
