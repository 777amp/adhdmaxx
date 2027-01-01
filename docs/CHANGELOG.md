Unreleased host UI
- Independent Apps and Scripts views, favorites, recent launches, grouping, folder drops and bulk organization.
- Search in project files, permissions and tests. Virtualized SDK reference and lighter preference writes.
- New installation IDs prefer Web Crypto and include a sequence to avoid same-tick collisions; older hosts retain the non-secret local ID fallback. Existing IDs remain unchanged. No native build changes.
- Partial imported section preferences inherit workspace defaults, while explicitly configured views preserve cleared settings.
- Preserve workspace-wide launcher SDK appearance updates when Apps and Scripts have independent preferences.
- Clear selection and editing on section changes without render-phase updates; guard delayed batch actions and use premeasured folder drop bounds and final release positions.

0.83.7
- ZIP import refuses a nested entry whose relative imports would fail at run time, and names the right path.
- `image.batch` and `pdf.split` errors carry `completed`.
- JavaScript only.

0.83.6
- Fix SSH, git and MCP calls over 100 KB being refused in the guest.
- An aborted stream or socket read rejects `cancelled` instead of reading as a clean end.
- Document work no longer uses network request slots. `requires` refuses capabilities this build lacks. `pdf.create`, `extract` and `split` reject bad lists with `invalid`.
- Background scripts: empty capability detection, synchronous `json()`, `timeout` honoured, unsupported redirect modes refused.
- Types: named request and response types, `Outcome` narrowing, generics for storage, kv, sql and run.call, `sdk/globals.d.ts`. `Outcome` is now a type alias, so it cannot be extended with `interface`.
- JavaScript only. No new IPA beyond the pending 0.83.4 rebuild.

0.83.6
- SSH, git and MCP calls over 100 KB no longer reject `limit` in the guest. The guest and host now share one list of large-payload methods.
- A stream or socket read after its signal aborts rejects `cancelled` instead of returning a clean end. A call refused in the guest still takes its id, so an abort cannot reach another request.
- PDF, image and Quick Look work no longer counts against the limit of 8 network requests.
- `pdf.create`, `extract` and `split` reject `invalid` for a non-list. `split` checks every part before writing.
- `requires` is refused at import when the build lacks that capability.
- Background Shortcuts: `host.capabilities` and `host.files` are empty instead of truthy placeholders, `host.version` is 1, `r.json()` reads like the app, `timeout` applies and other redirect modes reject `unsupported`.
- Types: global `host` (`sdk/globals.d.ts`), generics for `storage.get`, `kv.get`, `sql.query`, `run.call` and `json()`, named request and response types, `Outcome` narrows on `status`.
- Permission messages no longer name only Expo Go. SDK documents corrected. Findings: [SDK audit](SDK-AUDIT.md). JavaScript and TypeScript only.
