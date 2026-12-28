# Plan: storage (Roadmap-7 priority)
0.63.4 also adds the missing Run button to the 0.63.3 data check.
1. [x] P-D1 Saved data in SQLite with much larger limits.
2. [~] P-D2 (0.63.6: lazy load; device check pending) Each app stored on its own.
   - `src/library.ts`, `src/store.ts`: one `app:<id>` record each; only changed apps are written. Device checks pending.
   - 0.63.6: `src:<id>` holds code, files, previous; lists are light; `loadApp(id)` and `update(change, ids)` load them. Rejected: throwing getters (spread drops them).

3. [~] P-L03 Browse, export and delete an app's saved data (moved ahead of P-D3 by Jericho).
   - `app/data/[id].tsx`, `src/data-browse.ts`: host-only screen from the app's long-press menu; secrets by name only. No new dependency. Device checks pending.
   - 0.63.9: select multiple files, download one or a ZIP, and copy full contents to the clipboard. Device checks pending.
   - 0.63.10: download controls above the file list; select folders for ZIP downloads and add folder download. Device checks pending.
   - Rejected: export-all as one JSON (can reach hundreds of MB).

4. [~] P-D3 Past 10 MB and small caps.
   - 0.63.7: network body, folder, device, crypto, run.save and script result up to 10 MB (`src/core.ts`, `net.ts`, `device.ts`, `crypto.ts`, `folders.ts`). Device check pending.
   - 0.63.11: `fs.append`, `fs.size`, ranged `fs.read`; appended files are stored in parts. Binary stays base64 text. Device checks pending.

5. [~] P-L05 Web Workers (0.63.8, moved ahead by Jericho).
   - `src/core.ts`: `host.worker(path)`, CSP `worker-src blob:`; Stop already unmounts the WebView. Device check pending.
   - Rejected: host calls from workers (would bypass the message and permission path).

6. [~] P-L01 (again), 0.63.11: ZIP 20 MB, 50 MB unpacked (`src/limits.ts`). Device checks pending.

7. [~] P-L04 (0.63.13): `.glb` package files, validated, exported and imported; textures load offline. Device checks pending.

## Acceptance
Existing data survives the move; large values persist across restart; one app cannot reach another's data. `npm test`, `npm run typecheck`, device checks.
