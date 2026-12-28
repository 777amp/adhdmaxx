# ADHDMaxx Host API v1 Reference

Every method lives on the global `host` object inside the guest sandbox.

## Basics

- `host.version`: `1`
- `host.capabilities`: `Readonly<Record<string, number>>` — map of available capabilities and their versions.
- `host.files[path]`: Packaged file text; `Uint8Array` for `.wasm` files.
- `await host.wasm(path, imports?)`: Exports of a packaged `.wasm` module. Passing `imports` requires `capabilities.wasm >= 2`.
- `host.worker(path)`: Creates a Web Worker from a packaged `.js` file (`capabilities.worker >= 1`, experimental). Inside the worker there is **no** `host`, `require`, or network. Ends when the app stops.
- `console.log / info / debug / warn / error`: Written to the run console.

## Storage & Data

### `host.storage` (needs `storage`, cap v2)
200 MB per app, 100,000 entries, 10 MB per call (1 MB in Expo Go).
- `await host.storage.get(key)` → JSON value or `null`
- `await host.storage.set(key, value)` → `null`
- `await host.storage.remove(key)` → `boolean` (cap v2)
- `await host.storage.keys()` → `string[]` (cap v2)

### `host.fs` (needs `storage`, cap v1)
500 MB per app, 100,000 entries, 10 MB per call (1 MB in Expo Go). Text files only.
- `await host.fs.read(path)` → `string | null`
- `await host.fs.write(path, text)` → `null`
- `await host.fs.list()` → `string[]`
- `await host.fs.remove(path)` → `boolean`

### `host.kv` (needs `storage`, cap v1, experimental)
Works in Expo Go and 0.60.0+ dev builds. Separate from `host.storage` (no auto-migration). Stored in `_kv` table of SQLite.
- `await host.kv.get(key)` → JSON value or `null`
- `await host.kv.set(key, value)` → `null` (up to 10 MB of characters)
- `await host.kv.remove(key)` → `boolean`
- `await host.kv.keys()` → first 1000 keys

### `host.sql` (needs `storage`, cap v1, experimental)
Works in Expo Go and 0.60.0+ dev builds. One SQLite DB per mini-app (~1 GB), deleted with the app, not copied with it.
- `await host.sql.query(sql, params?)` → `{ rows, changes, lastId }` (single statement, max 100,000 rows or 25 MB, no blobs)
- `await host.sql.batch(statements)` → `{ changes }` (up to 100 statements in one transaction)
- `await host.sql.migrate(steps)` → `number` (new schema version; rejects `conflict` if DB version is newer)
- **Forbidden**: `ATTACH`, `DETACH`, `VACUUM`, `PRAGMA`, extensions, triggers. Do not touch `_kv`.

### `host.secrets` (needs `secrets`, cap v2)
Stored in iOS keychain (Expo Go shares its keychain).
- `await host.secrets.get(name)` → `string | null`
- `await host.secrets.set(name, text)` → `null`
- `await host.secrets.remove(name)` → `boolean` (null before cap v2)
- `await host.secrets.list()` → `string[]` (names only, cap v2)

## Network

### `host.fetch(url, init?)` (needs `net:<host>`, cap v2)
HTTPS only. Send auth in `headers`.
- `init`: `{ method?, headers?, body?, timeout?, signal? }`
  - `method`: `'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE' | 'HEAD'`
  - `timeout`: 1000–30000 ms (default 8000)
  - `signal`: `AbortSignal` from `AbortController` (cap v2)
- Returns `{ status, ok, headers, text, json() }`.

## Files & Folders (`host.folders`, needs `folders`, cap v3, dev build only)
Elsewhere `capabilities.folders` is absent and calls reject `unsupported`. Max 10 granted folders/files per mini-app.
- `pick()` → `{ id, name } | null`
- `pickFile()` → `{ id, name, file: true } | null` (use path `''` with `read`, `write`, `stat`)
- `list()` → `{ id, name, file? }[]`
- `remove(id)` → `boolean` (forgets grant; files untouched)
- `entries(id, path?)` → `{ name, dir, size }[]` (max 1000)
- `read(id, path)` → UTF-8 text up to 500 KB, or `null`
- `write(id, path, text, { ifVersion? })` → new version string (up to 10 MB; rejects `conflict` on mismatch)
- `stat(id, path?)` → `{ dir, size, modified, version, conflicts } | null`
- `mkdir(id, path)`, `move(id, path, to)` (never overwrites), `delete(id, path, { recursive? })`
- `zip(id, path, to)`, `unzip(id, path, to)` → job id (1 GB / 10,000 entries; no ZIP64/encryption/links)
- `hash(id, path)` → job id (result `{ sha256, bytes }`)
- `job(job)` → `{ state, done, total, result?, code?, error? }`, `cancel(job)`
- `readChunk(id, path, { offset?, length? })` → `{ data, size, eof }` (base64, max 262,144 bytes)
- `writeChunk(id, path, data, { offset? })` → new version string (base64, max 10 MB chars, non-atomic)
- `watch(id, path?)` → watch id (max 4, stopped on close), `changes(watch)` → `{ changed, version }`, `unwatch(watch)`

## Crypto (`host.crypto`, cap v1, 0.60.0+ dev build only)
Data and keys are **base64** (max 10 MB chars). Hashes/HMACs are **hex**.
- `hash(data, algorithm?)` / `hmac(key, data, algorithm?)` — `sha256` (default), `sha384`, `sha512`
- `encrypt(key, data)` / `decrypt(key, data)` — AES-256-GCM, 32-byte key (output: nonce + ciphertext + tag)
- `random(length?)` — up to 1024 secure random bytes (base64)
- `derive(password, salt, { iterations?, length? })` — PBKDF2-SHA256 job (default 600,000 iterations, max 2,000,000; default 32 bytes, max 64; result `{ key }`)
- `job(job)` / `cancel(job)` (max 4 running per mini-app, cancelled on close)

## Device & System

- `host.clipboard` (needs `clipboard`): `read()` → `string`, `write(text)` → `null`
- `host.share(text)` → `boolean` (false if dismissed)
- `host.device()` → `{ os, version, width, height, fontScale, theme, locale, app }`
- `host.haptics(type)` — `'light' | 'medium' | 'heavy' | 'success' | 'warning' | 'error' | 'selection'`
- `host.photos` (needs `photos`): `pick()` / `take()` → `{ uri, width, height } | null` (resized JPEG)
- `host.notify` (needs `notify`): `schedule(name, { title, body?, seconds })`, `cancel(name)`, `list()` (max 20 pending, local only)
- `host.location()` (needs `location`): `{ latitude, longitude, accuracy }` (foreground only)
- `host.launcher` (needs `launcher`):
  - `get()` → `{ workspace, apps }`
  - `set({ layout?, color?, icon?, shape?, names?, background? })`
  - `app(name, { icon?, color?, folder? })`
- `host.permissions` (cap v1):
  - `list()` → granted names (`"storage"`, `"net:example.com"`, etc.)
  - `request(name)` → `boolean` (with manifest `needs`, only listed names are allowed)

## Run & Events

### `host.run` (cap v2)
- `host.run.input`: value passed by opener, deep link, or Shortcut, else `null` (**untrusted**).
- `host.run.saved`: value saved by last unfinished run, else `null`.
- `await host.run.save(value)`: persist up to 10 MB for recovery (`null` clears; successful script clears automatically).
- `await host.run.progress(value, label?)`: `0..1` shows progress bar; `null` hides it.
- `await host.run.open(name, input?)`: asks user, replaces current run with named mini-app.
- `await host.run.call(name, { input?, timeout?, signal? })` (cap v2, needs `scripts`):
  - Resolves to `{ status: 'ok' | 'error' | 'cancelled' | 'timeout', result, error, logs, ms }`.
  - Rejects only if call cannot start (`permission`, `invalid`, `unsupported`, `limit`).
  - Limits: depth 3, no cycles, 4 concurrent, 20 per run, timeout 100–30,000 ms (default 10,000), result 10 MB, last 100 log lines.

### `host.on(name, handler)` (apps only, cap v1)
Resolves to `async () => void` unsubscribe function. Events only arrive while on screen:
- `'appstate'`: `'active' | 'inactive'`
- `'theme'`: `'light' | 'dark'`
- `'location'`: `{ latitude, longitude, accuracy }`
- `'notification'`: `{ name, title, body }`

## Capability Matrix

| Capability | Version | Status | Notes |
|---|---|---|---|
| `storage` | 2 | implemented | 200 MB/app, 10 MB/call (1 MB Expo Go) |
| `fs` | 1 | implemented | 500 MB/app, text files only |
| `secrets` | 2 | implemented | Expo Go shares keychain |
| `net` | 2 | partial | HTTPS only; AbortSignal in v2 |
| `clipboard` | 1 | implemented | |
| `share` | 1 | implemented | |
| `device` | 1 | implemented | |
| `haptics` | 1 | implemented | |
| `photos` | 1 | implemented | resized JPEG |
| `notify` | 1 | implemented | local only, max 20 |
| `location` | 1 | implemented | foreground only |
| `folders` | 3 | experimental | dev build only |
| `crypto` | 1 | experimental | 0.60.0+ dev build only |
| `kv` | 1 | experimental | Expo Go or 0.60.0+ |
| `sql` | 1 | experimental | Expo Go or 0.60.0+ |
| `launcher` | 1 | implemented | |
| `events` | 1 | implemented | apps only |
| `ui` | 4 | implemented | apps only for render/mount |
| `permissions` | 1 | implemented | |
| `wasm` | 2 | partial | imports in v2; memory uncapped |
| `worker` | 1 | experimental | no host/require/net inside |
| `run` | 2 | experimental | script `call()` in v2 |
