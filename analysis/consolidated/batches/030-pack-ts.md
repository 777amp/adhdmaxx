# Batch 030: src/pack.ts

Review each reported issue against current source before fixing. Preserve unrelated behavior. Fix root causes, add regression tests, run checks, and update statuses.json. Return only changed files. Stop after this batch.

## F-39cc1f8704ce37ea35a0 — P2 — zipApp validates only the file names and sizes in `files`; it decodes `.wasm` strings with `fromBase64` but never checks that the decoded bytes are a 

Status: pending; origin: guru (model)
File: src/pack.ts · line: 75-82
Original: [JSON](../../guru/52261773204-1/findings.json)

**Unverified finding:**
zipApp validates only the file names and sizes in `files`; it decodes `.wasm` strings with `fromBase64` but never checks that the decoded bytes are a valid WebAssembly module. An app containing arbitrary base64 in a `.wasm` file exports successfully, while `readPackage`/`encodeAsset` rejects the generated archive with `Not a WebAssembly module`, breaking the export/import round trip.

**Suggested fix:**
Validate decoded `.wasm` bytes in `zipApp` (or in `checkFiles`) with the same magic-header check used by `encodeAsset`, and reject invalid base64 before writing the archive.

## F-7890c642c45b1b69923b — P3 — `checkFiles` validates each path independently and does not reject a file whose path is also a directory prefix of another file, such as accepting bot

Status: pending; origin: guru (model)
File: src/pack.ts · line: 58-64
Original: [JSON](../../guru/52261773204-1/findings.json)

**Unverified finding:**
`checkFiles` validates each path independently and does not reject a file whose path is also a directory prefix of another file, such as accepting both `a.js` and `a.js/b.js`. `fileTree` then renders a file and folder with the same prefix, and extracting the exported archive on a normal filesystem fails because a path cannot be both a file and a directory.

**Suggested fix:**
After collecting paths, reject any path that is a directory prefix of another path: for every path `p`, ensure no other path starts with `${p}/`.

## F-985c14f4c1606ee19d27 — P3 — `zipApp` writes `name` into the manifest without checking that it is a non-blank string, but `readPackage` rejects packages where `!m.name.trim()`. Ex

Status: pending; origin: guru (model)
File: src/pack.ts · line: 72-80
Original: [JSON](../../guru/52261773204-1/findings.json)

**Unverified finding:**
`zipApp` writes `name` into the manifest without checking that it is a non-blank string, but `readPackage` rejects packages where `!m.name.trim()`. Exporting an app with an empty or whitespace-only name therefore produces an archive that cannot be imported.

**Suggested fix:**
Validate `typeof name === 'string' && name.trim()` at the start of `zipApp`, matching the check in `readPackage`, before constructing the manifest.

