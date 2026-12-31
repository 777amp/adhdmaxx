# Manifest v1, Packaging & Limits

## Manifest v1 (`manifest.json` or single `.json` package)
Required: `manifest: 1`, `name`.
Optional:
- `id`: `^[\w.-]{1,64}$` (same id with new code triggers an update on import)
- `version`: semver `X.Y.Z`
- `type`: `"app"` (default) or `"script"`
- `code`: inline JS string (for single `.json` packages)
- `entry`: entry file path (for `.zip` packages)
- `sdk`: minimum Host API integer version (e.g. `1`)
- `requires`: capability minimums, e.g. `{ "ui": 4, "run": 2 }`
- `needs`: permission names shown at install with Allow toggles:
  `storage`, `secrets`, `clipboard`, `photos`, `notify`, `location`, `launcher`, `scripts`, `folders`, `bluetooth`, `lan`.
  `net:<host>` is still accepted but not enforced; new packages do not need it.
- `icon`, `color`, `folder`, `tags`, `changelog` (max 2000 chars)
- `integrity`: `{ [path]: sha256 }` over every file except `manifest.json` (delete after manual edits)

## Shortcuts & Deep Links
- **Shortcuts**: Enable *Allow in Shortcuts* (scripts only). Text input arrives in `host.run.input`; return value is the output.
- **Run Script in Background** (0.79.0 IPA): runs without opening the app. Available: `host.run.input`, `host.run.saved` (always `null`), `host.run.progress` (writes the value to the log), `host.fetch` (`await r.text()`, `r.json()`, 2 MB response), `host.version`, empty `host.capabilities`/`host.files`, `host.notify.schedule`, `console`, `setTimeout`. No `require`, one file only, 25 s limit. Open ADHDMaxx once after changing the script so the new copy is published.
- **Deep links**: Enable *Allow links*. URL format: `adhdmaxx://run/<id>?input=<percent-encoded text>` (max 2000 chars). User taps *Open* to confirm. Treat `host.run.input` as untrusted.

## Package & Data Limits (`src/limits.ts`)
- ZIP package: 20 MB
- Unpacked package: 50 MB, 1,000 files
- Single added file: 10 MB
- Script import / editor main source: 5 MB chars
- npm package cache: 30 MB, 500 files
- `host.storage`: 200 MB/app, 100,000 entries, 10 MB/call (1 MB Expo Go)
- `host.fs`: 500 MB/app, 100,000 entries, 10 MB/call (1 MB Expo Go)
- `host.kv` / `host.sql`: 10 MB per call; SQL query max 100,000 rows, 10 MB of message text and 100 parameters

- One call: 10 MB of message text for data calls (including `ssh`, `git`, `mcp`), otherwise 100 KB; `ui.render` 3 MB
- More than 50 messages in one second stops the run

## Versioning & Deprecation
- Host API 1 only adds calls and options; each addition raises that capability's version.
- Deprecations are marked `@deprecated` in `host.d.ts`, warn in the console, and are kept for one host API version.
