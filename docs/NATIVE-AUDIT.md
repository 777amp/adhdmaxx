# ADHDMaxx: native development build audit (S50)

Read-only audit of 0.55.23, 28 December 2026. No code, config or dependency changed. Nothing was built.

## Where the project stands
- Expo SDK 58, React Native 0.88, run in Expo Go. No `ios/` folder, `eas.json` or `expo-dev-client`.
- `app.json` has no `ios.bundleIdentifier`. A native build needs one.
- Config plugins: expo-router, expo-secure-store, datetimepicker.
- Minimum iOS 16.4 (your phone: 27.2.1).

## What a build would contain
| Item | Finding | Action at S51 |
|---|---|---|
| Push entitlement `aps-environment` | Added by config (expo-notifications). Free Apple accounts cannot use push. The app's notifications are meant to be local. | Test signing; remove the entitlement if it blocks install. |
| Permission texts | Camera, photos and location are used. Motion, microphone, Face ID and "always" location texts are also generated. | Trim the unused ones. |
| Network security | Arbitrary HTTP loads are allowed. | Decide whether to keep. |

## Build and install route without a paid account
1. A GitHub Actions macOS runner runs `expo prebuild` and `xcodebuild` with signing off, producing an unsigned IPA. SDK 58 needs Xcode 26.4 or newer, so use a `macos-26` runner. Standard runners are reported free for public repositories.
2. SideStore signs and installs it with your Apple ID.
3. The app loads JavaScript from your existing Metro server over Tailscale.

A native rebuild is needed only when native dependencies or app config change.

## Free Apple ID limits
- Apps expire after 7 days unless refreshed.
- 3 sideloaded apps at once, SideStore included.
- 10 App IDs per 7 days.

## Risks to settle first
1. **Your Expo service.** Once `expo-dev-client` is installed, plain `expo start` targets the development build. The service would need `--go` to keep serving Expo Go.
2. **Data does not move.** The new app has its own storage. App and workspace export carry code and layout, not saved data, files or secrets. Keep Expo Go until you have checked what you need.
3. **App slot.** Check that you have a free SideStore slot.
4. **Public build files.** The repository is public, so treat build artifacts as public. Put no secrets in the build.

## To decide with your adviser
- Bundle identifier (permanent in practice: changing it creates a separate app).
- Build route: GitHub Actions as above, a Mac you can borrow, or a paid account.
- Whether a full data backup/restore must exist before migrating (recommended if the data matters).
- Whether to change the existing Expo service.

## S38 phone timings (iOS 27.2.1, small TypeScript script)
| Run | Build | Total |
|---|---|---|
| First | 10 ms | 349 ms |
| Second | 12 ms | 119 ms |
| Third | 10 ms | 93 ms |

No optimisation is justified by these. What could not be measured is noted under S38 in Roadmap-4.

## Sources
- SideStore FAQ: https://docs.sidestore.io/docs/faq
- Expo SDK 58: https://expo.dev/changelog/sdk-58
- Xcode 26.4 minimum (third-party report): https://github.com/alex-soldatkin/payload-expo-tauri/issues/91
- Unsigned IPA on GitHub Actions (third-party example): https://github.com/anazhd/ipa-builder
