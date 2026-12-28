# Batch 040: app/_layout.tsx

Review each reported issue against current source before fixing. Preserve unrelated behavior. Fix root causes, add regression tests, run checks, and update statuses.json. Return only changed files. Stop after this batch.

## F-3e702bae65b41c5889e8 — P1 — DarkTheme, DefaultTheme, and ThemeProvider are imported from expo-router, which does not export these React Navigation values. The root layout fails t

Status: rejected; origin: guru (model)
File: app/_layout.tsx · line: 1
Original: [JSON](../../guru/52261773204-1/findings.json)

**Unverified finding:**
DarkTheme, DefaultTheme, and ThemeProvider are imported from expo-router, which does not export these React Navigation values. The root layout fails to resolve/build, preventing the app from starting.

**Suggested fix:**
Import Stack from 'expo-router' and import DarkTheme, DefaultTheme, and ThemeProvider from '@react-navigation/native'.

## F-e544b2c9508510d8b3e9 — P2 — The app uses expo-image-picker in src/pick-image.ts but the config plugin is absent and no iOS photo-library usage description is configured. Prebuilt

Status: rejected; origin: guru (model)
File: app.json · line: 12
Original: [JSON](../../guru/52261773204-1/findings.json)

**Unverified finding:**
The app uses expo-image-picker in src/pick-image.ts but the config plugin is absent and no iOS photo-library usage description is configured. Prebuilt iOS binaries may lack NSPhotoLibraryUsageDescription, causing the picker to fail or terminate when launched.

**Suggested fix:**
Add the expo-image-picker config plugin with an explicit photosPermission message, or configure ios.infoPlist.NSPhotoLibraryUsageDescription directly.

