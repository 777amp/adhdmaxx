# Plan: Roadmap 7 Phase B (S65a–S65e). IPA deferred to S68-B.
Goal: external file editing, ZIP, watching/streaming/hashing, crypto/SQLite/KV, off-thread compute. Base: 0.57.0.

## Tasks
1. [x] 0.58.0 S65a: pickFile, stat, mkdir/move/delete, conflict-checked writes.
2. [x] 0.58.0 S65b: native ZIP zip/unzip as cancellable jobs with progress.
3. [x] 0.59.0 S65c: watch/changes, chunked read/write, streamed file hashing.
4. [x] 0.60.0 S65d: CryptoKit ops, per-app SQLite + KV (expo-sqlite).
5. [x] 0.60.0 S65e: compute jobs (PBKDF2), job limits/cleanup, device benchmark.

6. [x] 0.60.3 S65f: plain-word results; check 2 treats lost access as pass; SQL migrate error names step/version (root cause open).
7. [x] 0.60.3 S65g: numbered steps, `after` link note. src/testing.ts, app/testing.tsx.
8. [ ] S65h: bubble hints. src/hint*.ts(x): targets register their frame (ref + measureInWindow); bubble sits beside it, falls back to bottom.
9. [ ] S65i: move What’s New, What to test, Version to top of app/settings.tsx.

## Acceptance
Automated checks pass per batch; native items stay [~] until S68-B device test.

## Decisions (rejected alternative)
- Extend modules/adhd-folders (separate modules per feature).
- Swift ZIP on Compression + zlib crc32 (ZIPFoundation dependency). No ZIP64/encryption.
- Poll jobs with folders.job(id) (native event bridge).
- NSFilePresenter watching; silent providers rely on stat (FSEvents, not on iOS).
- expo-sqlite for SQL and KV (MMKV dependency).

## Files
- modules/adhd-folders/ios/Stream.swift — chunks, SHA-256 job, NSFilePresenter watchers (uncompiled).
- modules/adhd-folders/ios/{AdhdFoldersModule,Jobs,Zip}.swift — new file ops; streamed ZIP jobs (uncompiled).
- src/folders.ts, src/core.ts, sdk/host.d.ts, src/reference.ts, docs/SDK.md — folders v2 API.
- app/run/[id].tsx — cancel jobs on leave; a called script's jobs are not cancelled with the screen.
- src/errors.ts — `conflict` code. tests/core.test.ts, src/testing.ts — tests, device checks.
- 0.60.0: src/{crypto,db}.ts (+ -native loaders), ios/Crypto.swift — S65d/e in one patch; next is S68-B IPA.
- PBKDF2 on CryptoKit HMAC for progress/cancel (CommonCrypto: neither). No worker pool beyond Jobs.
