---
name: adhdmaxx-sdk
description: >-
  Build, edit, debug, review, and package ADHDMaxx mini-apps and headless
  scripts targeting Host API v1. Use whenever working with the global `host`
  object (`host.ui`, `host.storage`, `host.fs`, `host.kv`, `host.sql`,
  `host.secrets`, `host.fetch`, `host.folders`, `host.crypto`, `host.run`,
  `host.on`, `host.wasm`, `host.worker`, `host.launcher`, `host.notify`,
  `host.photos`, `host.location`, `host.clipboard`, `host.permissions`, `host.share`,
  `host.device`, `host.haptics`,
  `host.job`, `host.activity`, `host.transfer`, `host.stream`, `host.socket`,
  `host.bluetooth`, `host.network`, `host.ssh`, `host.git`, `host.mcp`), the
  built-in modules (`sdk/store`, `sdk/format`, `sdk/ui`), ADHDMaxx `manifest.json`
  v1 packages (`.json` or `.zip`), `adhdmaxx://run/` deep links, or Shortcuts
  scripts, including background Shortcuts runs. Do not use for modifying the Expo/React Native host app itself.
---

# ADHDMaxx Mini-App SDK (Host API v1)

This skill covers building and packaging **ADHDMaxx** mini-apps (`"type": "app"`, default) and scripts (`"type": "script"`) that run inside the Host API v1 guest WebView.

## Progressive Disclosure — Read Only What You Need

| Task | Read |
|---|---|
| Calling any `host.*` API, checking Expo Go vs. dev build support, or capability versions | `references/host-api.md` |
| Building native `host.ui` screens/dialogs, using `sdk/ui`, `sdk/store`, `sdk/format`, or styling HTML pages (`--host-*`) | `references/ui-and-modules.md` |
| Writing `manifest.json`, declaring `needs`/`requires`, packaging `.json`/`.zip`, integrity hashes, Shortcuts, deep links, or limits | `references/manifest-and-packaging.md` |
| Exact TypeScript signatures for `host.*` or `UiNode` | `references/host.d.ts` (add `references/globals.d.ts` for the global `host`) |
| Exact TypeScript signatures for `sdk/store`, `sdk/format`, `sdk/ui` | `references/modules.d.ts` |
| Exact JSON Schema for manifest v1 | `references/manifest.schema.json` |
| Capability versions and permissions | `references/compatibility.json` |
| Working example packages | `references/examples/` |

## Essential Rules

1. **Runtime**: Guest WebView exposing global `host` (`host.version === 1`).
2. **Modules**: CommonJS (`require`, `import`, `await import()`). Supports `.js`, `.ts`, `.jsx`, `.tsx`, `.json`. TypeScript types are **stripped, not checked**. Folder imports resolve to `index.*`. **Top-level `await` works only in the main entry script**, not in `require()`d files.
3. **npm packages**: `require('pkg@1.2.3')` downloads from `esm.sh` on first run and caches offline. Always pin versions (only `react`, `react-dom`, `three` are pinned automatically). Limits: 500 files, 30 MB.
4. **Errors**: Always check `error.code`, never `error.message`.
   Codes: `'permission' | 'invalid' | 'limit' | 'unsupported' | 'network' | 'timeout' | 'cancelled' | 'conflict' | 'failed'`.
   `'conflict'` means the data changed or diverged (`folders.write` with `ifVersion`, `folders.move`, `sql.migrate`, `git`).
5. **Capabilities**: Check `host.capabilities` before calling experimental, dev-build-only (`folders`, `crypto`), or versioned APIs (`wasm` imports v2, `net` AbortSignal v2, `ui` v3/v4/v6/v7, `run` v2, `worker`).
6. **Apps vs. Scripts**:
   - **App**: stays open until Stop/leave; supports `host.ui.render`/`mount` and `host.on(...)`.
   - **Script**: exits when main code returns — **await all async work**. Dialogs work, `ui.render`/`mount` and `host.on` reject `unsupported`.
   - **Called script** (`host.run.call`): **no screen** — `ui.*`, `events.*`, `photos.*`, `share`, `permissions.request`, and `run.open` all reject `unsupported`.
7. **Recovery & Security**: iOS can terminate suspended JS with no callback — checkpoint with `await host.run.save(value)` and resume from `host.run.saved`. Treat `host.run.input` as untrusted. Keep secrets in `host.secrets`, never in `storage`, `kv`, or `sql`.

## What works on the device (iOS 27.2.1 reports)

- **Passed on 0.83.0**: native menus, context menu, slider, progress, charts, reorder, rich text, drag and drop, `host.stream`, `host.socket`, open network, `host.mcp.tools`, `host.git` clone/commit/push, `host.ssh` exec and SFTP, background Shortcuts scripts.
- **Passed on 0.83.3**: `host.quickLook.show`, `host.image`, `host.pdf`.
- **Unconfirmed**: `host.share({ file })`, download resume, Bluetooth write and subscribe, `host.mcp.call`, `git.pull`, redirect modes, request cancellation, scheduled background runs, `host.worker`, `host.folders`, `host.crypto`, `host.transfer.start`.
- Anything not listed: check the capability matrix in `references/host-api.md` and label it untested.

## Networking and devices

- Network access is open: no allow list and no network permission. `fetch`, `WebSocket` and `EventSource` work in the page, and so do `host.fetch`, `host.stream` (read a response as it arrives) and `host.socket` (text WebSocket).
- `host.ssh.exec` runs one command; `host.ssh.list/read/write/mkdir/rename/remove` do SFTP (0.75.0 IPA).
- `host.git` clones, pulls, commits and pushes over http(s) (0.76.0 IPA). Keep tokens in `host.secrets`.
- `host.mcp.tools` / `host.mcp.call` use remote MCP servers over Streamable HTTP (token auth, no OAuth).
- `host.network` gives status and local discovery; discovery needs `lan`.
- `host.bluetooth` (LE, app open) needs `bluetooth`.

## Background Shortcuts runs

The Run Script in Background action has only a small part of `host`. Before writing a script meant for it, read the Shortcuts section of `references/manifest-and-packaging.md`; most APIs reject with `unsupported` there.

## Minimal Templates

**Native UI app (`.json` package):**
```json
{
  "manifest": 1,
  "id": "my-mini-app",
  "name": "My Mini-App",
  "version": "1.0.0",
  "needs": ["storage"],
  "code": "const ui = require('sdk/ui');\nconst saved = require('sdk/store').value('count', 0);\nawait host.ui.mount({ count: await saved.get() }, (s, set) => ui.column(ui.stat('Count', s.count), ui.button('Add one', async () => set({ count: await saved.set(s.count + 1) }), { style: 'filled' })));"
}
```

**Recoverable script (`.json` package):**
```json
{
  "manifest": 1,
  "id": "my-script",
  "name": "My Script",
  "version": "1.0.0",
  "type": "script",
  "needs": ["storage"],
  "code": "const step = ((host.run.saved && host.run.saved.step) || 0) + 1;\nawait host.run.save({ step });\nawait host.run.progress(1, 'Done');\nreturn { ok: true, step, input: host.run.input };"
}
```
