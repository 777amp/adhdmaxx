# Mini-app SDK (host API 1)
Types: `sdk/host.d.ts`, plus `sdk/globals.d.ts` for the global `host` in an editor project. In the app: Settings > SDK reference.

## Examples
These compile against the published types (`tests/sdk-refinement.test.ts`). The app strips types and does not check them.

Detect a capability before using it. A missing name means this build or this kind of run does not have it.

```ts
if (!host.capabilities.pdf) await host.ui.alert('This build cannot read PDFs.');
```

Branch on the error code. `get<T>` and `query<Row>` type a result without checking it.

```ts
try {
  const saved = await host.storage.get<{ count: number }>('counter');
  await host.storage.set('counter', { count: (saved?.count ?? 0) + 1 });
} catch (e) {
  if ((e as { code?: string }).code !== 'permission') throw e;
}
```

Cancel a stream with a signal. A read after the abort rejects `cancelled`, so a cut response is never mistaken for a whole one.

```ts
const stop = new AbortController();
const response = await host.stream('https://example.com', { signal: stop.signal });
for (let part = await response.read(); part !== null; part = await response.read()) {
  if (part.length > 1000) break;
}
await response.cancel();
```

Call a script. `status` narrows `result`.

```ts
const run = await host.run.call<number>('Count words', { input: 'one two' });
if (run.status === 'ok') await host.ui.alert(`${run.result} words`);
```

## Shortcuts
A script with Allow in Shortcuts on can be run by the Run Script action: its text Input is `host.run.input`, its return value is the result. See docs/SHORTCUTS.md.

The Run Script in Background action (0.79.0 IPA) runs such a script without opening the app. Only `host.run.input`, `host.fetch` (text and JSON, responses up to 2 MB), `host.version`, an empty `host.capabilities` and `host.files`, `host.notify.schedule` (notifications already allowed), `console` and `setTimeout` work. Other `host` calls reject with `unsupported`, and `require` is not available, so the script must be one file. The limit is 25 seconds. Passed on iPhone (0.83.0).

Background `fetch` differs from the app: `r.text()` is an async function, not a string (use `await r.text()`); `r.json()` works as in the app; `timeout` rejects `timeout` (the request itself may finish later); a `redirect` other than `'follow'` rejects `unsupported`.

## Links
With Allow links on (mini-app or script), `adhdmaxx://run/<id>?input=<percent-encoded text>` opens it after the user taps Open. `host.run.input` is the text (at most 2000 characters), else null. Any web page or app can send a link: treat the input as untrusted. The editor's Copy link gives the address. Every other URL is ignored.

## Basics
- `host.version`: API version number.
- `host.capabilities`: Available capabilities and their versions.
- `host.files[path]`: Text of a packaged file; bytes for .wasm and .glb.
- `await host.wasm(path, imports)`: Exports of a packaged .wasm module. `imports` needs `capabilities.wasm` 2.

## Modules
- A folder import resolves to its `index` file (0.55.14). TypeScript types are removed, not checked.
- `.js`, `.ts`, `.jsx`, `.tsx` and `.json` files load with `require`, `import` or `await import()`.
- Modules run as CommonJS: top-level `await` works in the main script, not in a required file.

## Errors
A rejected host call has `error.code`: `permission`, `invalid` (bad argument), `limit`, `unsupported`, `network` (no connection or bad redirect), `timeout`, `cancelled`, `conflict` (the data changed or diverged: `folders`, `sql.migrate`, `git`) or `failed` (anything else). Check the code, not the message. When `image.batch` or `pdf.split` fails partway, `error.completed` holds the results already written; those files stay.

## Limits on one call
- Data calls (`storage`, `fs`, `kv`, `sql`, `folders`, `crypto`, `clipboard`, `share`, `transfer`, `ssh`, `git`, `mcp`, `run.save`, fetch, stream and socket): 10 MB of message text. Each method's own limit may be lower.
- Every other call, including `job.save`, `job.done`, `pdf.create` text, `run.call` and `run.open` input: 100 KB. `ui.render`: 3 MB.
- Keys, names and URLs are at most 200 characters (2000 for fetch, stream and socket URLs).
- A run that sends more than 50 messages within one second is stopped with "Too many messages". This cannot be caught. Calls and console lines both count, so batch tight loops (`sql.batch`, `fs.append` with larger pieces).

## Resources and cleanup
Stop, Restart, leaving the screen and a finished script cancel what the run holds: requests, streams, sockets, folder watches and jobs, key derivation, Bluetooth connections and event subscriptions. `host.transfer` downloads, `host.job`, Live Activities and scheduled notifications outlive the run. A page reclaimed by iOS in the background is started again; continue from `host.run.saved`.

## storage (needs Allow storage)
- `await host.storage.get(key)`: Saved value or null.
- `await host.storage.set(key, value)`: Saves a JSON value.
- `await host.storage.remove(key)`: True if a value was removed (`capabilities.storage` 2).
- `await host.storage.keys()`: All saved keys (`capabilities.storage` 2).

## fs (needs Allow storage)
- `await host.fs.read(path)`: File text or null. Up to 10 MB.
- `await host.fs.read(path, { offset, length })`: One piece of a file of any size.
- `await host.fs.write(path, text)`: Creates or replaces a file.
- `await host.fs.append(path, text)`: Adds to the end; builds files past 10 MB.
- `await host.fs.size(path)`: Length in characters, or null.
- `await host.fs.list()`: All file paths.
- `await host.fs.remove(path)`: True if a file was removed.

## secrets (needs Allow secrets)
- `await host.secrets.get(name)`: Secret text or null.
- `await host.secrets.set(name, text)`: Saves to the iOS keychain.
- `await host.secrets.remove(name)`: True if a secret was removed (null before `capabilities.secrets` 2).
- `await host.secrets.list()`: Secret names, never values (`capabilities.secrets` 2).

## net (no permission)
Mini apps reach any host. `host.fetch` has no CORS limit; the page's own `fetch`, `WebSocket` and `EventSource` work too, under the usual browser CORS rules. Plain `http` and `ws` work in the development and release IPAs.
- `await host.fetch(url, init)`: Any http or https URL. Gives status, ok, headers, text and `json()`. `init.timeout`: 1000–120000 ms, default 8000. `init.redirect`: `'follow'` (default, up to 5, every target checked), `'manual'` or `'error'`. `init.signal`: from an `AbortController`, to cancel (`capabilities.net` 2). Send auth in `headers`. Methods are GET, POST, PUT, PATCH, DELETE and HEAD; the body must be text.
- `await host.stream(url, init)` (`capabilities.net` 3): status, ok, headers, `read()` and `cancel()`. `read()` gives the text that has arrived, or null at the end; `read({ timeout })` rejects `timeout` and leaves the stream open. There is no total size limit.
- `await host.socket(url, { timeout, signal })`: `ws://` or `wss://`, text only. `send(text)`, `receive()` (array of messages, or null once closed), `close()`. Unread messages past 5 MB close it. Streams, sockets and requests share the limit of 8, and all close when the run ends.

## folders (needs Allow folders)
Needs the development build. Elsewhere `capabilities.folders` is absent and calls reject `unsupported`.
- `await host.folders.pick()`: `{ id, name }` of a folder chosen in Files, or null. Access survives restarts. 10 per mini-app.
- `await host.folders.list()`: This mini-app's folders.
- `await host.folders.remove(id)`: Forgets the folder; files are untouched.
- `await host.folders.entries(id, path)`: `{ name, dir, size }` items, up to 1000.
- `await host.folders.read(id, path)`: UTF-8 text up to 500 KB, or null if missing.
- `await host.folders.write(id, path, text, { ifVersion })`: Up to 10 MB of characters; gives the new version. A changed file rejects `conflict`.
- `await host.folders.pickFile()`: `{ id, name, file: true }`, edited in place; use path `''` with read, write and stat.
- `await host.folders.stat(id, path)`: `{ dir, size, modified, version, conflicts }` or null. `conflicts` counts unresolved provider versions.
- `await host.folders.mkdir(id, path)`, `move(id, path, to)`, `delete(id, path, { recursive })`: never overwrite; the granted item cannot be deleted.
- `await host.folders.zip(id, path, to)`, `unzip(id, path, to)`: a job id. Destination must be new. 1 GB, 10000 entries; no ZIP64, encryption or links. Up to 4 folder jobs per mini-app.
- `await host.folders.job(job)`, `cancel(job)`: `{ state, done, total, result, code, error }`. Closing the mini-app cancels its jobs.
- `await host.folders.readChunk(id, path, { offset, length })`: `{ data, size, eof }`; base64, up to 262144 bytes per call.
- `await host.folders.writeChunk(id, path, data, { offset })`: base64 up to 10 MB of characters at `offset`, dropping what followed; offset 0 starts over. Not atomic.
- `await host.folders.hash(id, path)`: a job; its result is `{ sha256, bytes }`.
- `await host.folders.watch(id, path)`, `changes(watch)`, `unwatch(watch)`: `changes` gives `{ changed, version }` since the last poll. 4 per mini-app, stopped on close. Providers that send no events are detected by size and time.
- A moved, deleted or revoked folder rejects with `permission`: remove it and pick again.

## mcp (no permission)
Remote MCP servers over Streamable HTTP, both the 2026-07-28 and the older session protocol. A token goes in `Authorization: Bearer`. No OAuth, follow-up questions, resources, prompts or custom parameter headers.

- `await host.mcp.tools({ url, token, headers, timeout })`: Tools on a remote MCP server: { name, description, inputSchema }.
- `await host.mcp.call({ url, token, name, arguments })`: Runs a tool: { content, structuredContent, isError }. Replies are at most 2 MB; `timeout` is 1000–120000 ms (default 30000). Requests past the 8-open limit reject `limit`.

## git (no permission)
Needs the 0.76.0 IPA. Git over http or https. Repositories are shared by all apps, apart from `host.fs`. Keep tokens in `host.secrets`. Stopping a run does not stop a git operation; `timeout` (default 60000 ms, up to 300000) does. No SSH remotes, submodules, LFS, force push or conflict editing.

- `await host.git.repos(path?)`: Local repository names, those in `path` if given.
- `await host.git.clone({ repo, url, token, username, branch, timeout })`: { branch }. http or https only; token for private repositories.
- `await host.git.status({ repo })`: { branch, changes: [{ path, state }] }.
- `await host.git.pull({ repo, token, name, email })`: Fast-forward or merge. A conflict changes nothing.
- `await host.git.commit({ repo, message, name, email })`: Commits every change. { id }, or null if nothing changed.
- `await host.git.push({ repo, token })`: Pushes the current branch. Never forces.
- `await host.git.checkout({ repo, branch, create })`: Switches branch. Needs a clean tree.
- `await host.git.log({ repo, limit })`: Newest commits, 20 by default.
- `await host.git.list({ repo, path })`: Folder entries without .git.
- `await host.git.read({ repo, path, encoding })`: File text, or base64. Up to 5 MB.
- `await host.git.write({ repo, path, data, encoding })`: Creates or replaces a file. Up to 10 MB.
- `await host.git.remove({ repo, path })`: Removes one file or empty folder.
- `await host.git.delete({ repo })`: Deletes the local repository.

## crypto
Needs a 0.60.0+ build with the native crypto module. Elsewhere `capabilities.crypto` is absent and calls reject `unsupported`. Data and keys are base64, at most 10 MB of characters.
- `await host.crypto.hash(data, algorithm)`, `hmac(key, data, algorithm)`: hex; sha256 (default), sha384, sha512.
- `await host.crypto.encrypt(key, data)`, `decrypt(key, data)`: AES-256-GCM, 32-byte key; output is nonce, ciphertext, tag.
- `await host.crypto.random(length)`: up to 1024 secure random bytes.
- `await host.crypto.derive(password, salt, { iterations, length })`: a PBKDF2-SHA256 job. The password is 1 to 1000 characters; default 600000 iterations (max 2000000), 32 bytes (max 64).
- `await host.crypto.job(job)`, `cancel(job)`: `{ state, done, total, result: { key } }`. 4 running per mini-app, cancelled on close.

Keep keys and passwords in `host.secrets`, not in kv or sql.

## kv (needs Allow storage)
Works in Expo Go and 0.60.0+ builds. Separate from `host.storage`; nothing is migrated automatically.
- `await host.kv.get(key)`, `set(key, value)`, `remove(key)`, `keys()`: JSON values up to 10 MB of characters; `keys` gives up to 100,000. Keys and values are at most 200 characters.

## sql (needs Allow storage)
Works in Expo Go and 0.60.0+ builds. One database per mini-app (about 1 GB), deleted with it and not copied with it.
- `await host.sql.query(sql, params)`: `{ rows, changes, lastId }`. One statement; up to 100,000 rows, 10 MB of message text and 100 parameters; no blobs.
- `await host.sql.batch(statements)`: up to 100 `[sql, params]` in one transaction.
- `await host.sql.migrate(steps)`: runs the steps after the stored version; a newer database rejects `conflict`.

`ATTACH`, `DETACH`, `VACUUM`, `PRAGMA` and extensions are refused. Triggers are not supported. The `_kv` table belongs to kv.

## clipboard (needs Allow clipboard)
- `await host.clipboard.read()`: Clipboard text.
- `await host.clipboard.write(text)`: Copies text, at most 200 characters.

## share
- `await host.share(text)`: Share sheet. False if dismissed.
- `await host.share({ file })`: Shares a `host.fs` file, for example to Files. Needs Allow storage; `share` 2.

## device
- `await host.device()`: os, version, width, height, fontScale, theme, locale, app. app: { id, name, kind }.

## haptics
- `await host.haptics(type)`: light, medium, heavy, success, warning, error or selection.

## photos (needs Allow camera and photos)
- `await host.photos.pick()`: JPEG { uri, width, height }, or null if cancelled. The URI is at most 2000 characters.
- `await host.photos.take()`: Same, from the camera.

## notify (needs Allow notifications)
- `await host.notify.schedule(name, { title, body, seconds })`: Local notification; the same name replaces it. The title is 1–200 characters, the body at most 1000, `seconds` 1–31536000 (default 60).
- `await host.notify.cancel(name)`: Removes a pending one.
- `await host.notify.list()`: Pending names (20 at most).

## location (needs Allow location)
- `await host.location()`: { latitude, longitude, accuracy }.

## run
- `await host.run.progress(value, label)`: Bar from 0 to 1; null hides it.
- `await host.run.open(name, input)`: After the user confirms, replaces this run with that mini-app. False if declined.
- `host.run.input`: What the opener passed, else null. Treat it as untrusted.
- `console.log / info / debug / warn / error`: Written to the run console.
- Needs `capabilities.run`. The mini-app is found by name.

## events
- `const off = await host.on(name, fn)`: appstate, theme, location, notification.
- `await off()`: Unsubscribes. Stop and leaving do this for you.
- Events arrive only while the mini-app is on screen. There is no remote push or tap event.

## Pages
- `<link rel="stylesheet" href="style.css">`: In a packaged .html file: loads a packaged stylesheet.
- `<script src="app.js"></script>`: Runs before main, sharing host and require. Module scripts are not supported.
- Paths are relative to the .html file. Remote URLs in `<script src>` and stylesheet tags of packaged .html files are still refused.

## Permissions
- `await host.permissions.list()`: Granted names, such as storage or bluetooth.
- `await host.permissions.request(name)`: Asks the user; true if granted. With manifest needs, only listed names.
Settings > Permissions revokes access per app. Saved data and secrets are kept; pending notifications are cancelled.

## Page styling
- `var(--host-bg)`, `--host-fill`, `--host-text`, `--host-dim`, `--host-line`, `--host-tint`, `--host-danger`, `--host-warn`: iOS colors that follow light and dark.
- `var(--host-safe-bottom)`: Home indicator space, for fixed bottom bars. The body already allows for it.
- The screen shrinks above the keyboard; the console hides while typing.

## ui
- `await host.ui.alert(message, { title })`: Native alert. (`capabilities.ui` 4).
- `await host.ui.confirm(message, { title, ok, destructive })`: True if confirmed. (`capabilities.ui` 4).
- `await host.ui.choose(title, options)`: Action sheet of up to 100 texts. The chosen text, or null. (`capabilities.ui` 4).
- `await host.ui.prompt(title, { message, value, secure })`: Text input dialog. The text, or null. (`capabilities.ui` 4).
- `await host.ui.announce(text)`: VoiceOver reads it. (`capabilities.ui` 4).
- One dialog at a time, 5 back to back at most; more rejects with `limit`.
- Valid but broken trees log a warning. The list button on the run screen prints the drawn tree.
- `await host.ui.render(node)`: Native screen. Call again to update it.
- Components: column, row (gap, padding, align), section (title), text (value, style, color, align), icon (name, size, color, label), image (PNG or JPEG data: URL, height, label), spacer (size), divider.
- Unknown components or props are rejected with their path. Limits: depth 10, 500 components, text nodes 10,000 characters and 2 MB of image data URLs.
- `await host.ui.mount(state, (state, set) => node)`: Draws again after set(patch). Returns { state, set }.
- `{ type: 'button', title, onPress, style, icon, disabled, label }`: style: filled, plain, danger. label: VoiceOver text.
- `{ type: 'menu', title, items }`: items: { title, onPress, icon, destructive }. icon: SF Symbol name.
- `{ type: 'contextMenu', items, children }`: Long press the children for the menu.
- `{ type: 'chart', kind, data, height, title }`: kind: bar, line, area, point, pie. data: up to 100 { x, y }.
- `{ type: 'reorder', items, onChange }`: Drag to reorder up to 50 different texts. onChange gets the new order.
- `{ type: 'menu', title, items, style: 'sheet' }`: Slides up from the bottom. Use it for confirmations.
- `{ type: 'slider', title, value, min, max, step, onChange }`: onChange gets the number when the finger lifts. 0 to 1 by default.
- `{ type: 'progress', title, value }`: value from 0 to 1. Without it, a spinner.
- `{ type: 'sheet', title, open, onClose, children }`: Set open to false in onClose.
- `{ type: 'input', value, label, placeholder, keyboard, secure, multiline, onChange, onSubmit }`: onChange and onSubmit get the text. keyboard: default, number, decimal, email, url.
- `{ type: 'toggle', title, value, onChange }`: onChange gets true or false. Store it with set().
- `{ type: 'stepper', title, value, min, max, step, onChange }`: onChange gets the number.
- `{ type: 'picker', title, value, options, onChange }`: options: up to 50 texts. onChange gets the choice.
- `{ type: 'datetime', title, value, min, onChange }`: Native date and time. Values are milliseconds since 1970. Needs host.capabilities.ui 3.
- `{ type: 'navigation', onBack, children }`: Root only. 1 to 10 screens, last one shows. Remove the last in onBack.
- `{ type: 'screen', title, children }`: One page of a navigation.
- `{ type: 'richText', runs, label, height, revision, command, onEvent }`: Native text editor with a formatting bar. `runs` is a list of styled runs; `revision` replaces the content and resets undo when it changes; `command` sends an editing command; `onEvent` gets change, selection and focus events. (`capabilities.ui` 7).
- `{ type: 'transfer', items, columns, label, accept, external, onChange, onEvent }`: Drag-and-drop tiles. `items` are { id, label, payload } with payload kinds text, url, image or file; `columns` 1–6; `accept` lists allowed payload kinds; `external` enables import, export or both. (`capabilities.ui` 7).
- `host.ui.importRich(text, 'markdown' | 'html')` / `host.ui.exportRich(runs, 'html' | 'markdown')`: Converts between runs and limited text (no DOM, CSS, scripts, images or remote loads). (`capabilities.ui` 7).

## Package manifest
A package needs a `main.js` (or `main.ts`) file as its entry point. `manifest.json` lists its details.
Optional `"changelog": "text"` (release notes, up to 2000 characters) is shown before install or update.
Optional `"version": "1.0.0"` (the mini-app's own) and `"sdk": 1` (oldest host API it runs on). A higher `sdk` than the app's is refused at import.
Optional `"entry": "main.js"` names the entry file, default `main.js`. A `main.ts` file is used automatically and exported as TypeScript.
Optional `"folder"` groups the mini-app in the workspace launcher; `"tags": ["text"]` shows under it on the launcher screen (one line, up to 60 characters).
Exports add `"integrity": {path: sha256}` over every file except manifest.json. Packages without it are not checked. Delete it after editing a package by hand.
Optional `"id"` identifies the package: importing the same id with new code offers an update. Exports set it.

## Built-in modules
`require('sdk/store' | 'sdk/format' | 'sdk/ui')`, or `import` in TypeScript. Types: `sdk/modules.d.ts`.
- `sdk/store`: `value(key, initial)` returns `{ get(), set(next) }` for one value, and `collection(key)` returns `{ all(), add(item), update(id, patch), remove(id) }` for a list of records (each gets a number id). Needs Allow storage.
- `sdk/format`: `plural(n, word, many?)`, `bytes(n)`, `ago(time, now?)` formatting helpers.
- `sdk/ui`: `text`, `title`, `caption`, `column`, `row`, `section`, `button`, `field`, `stat`, `list` and `confirm` builders used by `host.ui.mount`.

## Manifest `needs`
Optional list shown at install with an Allow switch for each: `storage`, `secrets`, `clipboard`, `photos`, `notify`, `location`, `launcher`, `scripts`, `folders`, `bluetooth`, `lan`. `lan` also covers the local-network permission for `network` discovery. `net:<host>` is accepted but not enforced. Only what the user switches on is granted. An update removes grants it no longer lists.

## More calls and UI nodes
- `await host.launcher.get()`: The open workspace and its apps.
- `await host.launcher.set({ layout, color, icon, shape, names, background })`: Changes the workspace. background: color name, small image data URI or null.
- `await host.launcher.app(name, { icon, color, folder })`: Changes an app icon or folder.
- `{ type: 'column' | 'row', gap, padding, align, children }`: Layouts.
- `{ type: 'section', title, children }`: Grouped block.
- `{ type: 'text', value, style, color, align }`: style: title, headline, body, caption, code.
- `{ type: 'icon', name, size, color, label }`: SF Symbol.
- `{ type: 'image', src, height, label }`: PNG or JPEG data: URL.
- `{ type: 'spacer', size } and { type: 'divider' }`: Space and line.

## npm packages
`require('name')` or `require('name@1.2.3')` downloads from esm.sh on first run, then works offline. Pin a version; only react, react-dom and three are pinned for you. Limits: 500 files, 30 MB.

## 3D models
Add a self-contained `.glb` (glTF 2.0) with Import file; it exports and imports with the app. Load it with three's loader, which is downloaded on first run and then works offline:

```js
const { GLTFLoader } = require('three/examples/jsm/loaders/GLTFLoader.js');
new GLTFLoader().parse(host.files['model.glb'].slice().buffer, '', (gltf) => scene.add(gltf.scene));
```

In an app that packages a `.glb`, `createImageBitmap` is off so that embedded textures load.

## Package limits
ZIP 20 MB, 50 MB unpacked, 1000 files, 10 MB per added file, 5 MB per script import (`src/limits.ts`). 

## Data limits
`host.storage`: 200 MB per app. `host.fs`: 500 MB per app. 100,000 entries each. One storage, file, key-value or SQL call: 10 MB. In Expo Go, storage and files stay at 1 MB.

## Large files
`host.fs.append(path, text)` builds a file past 10 MB, `host.fs.size(path)` gives its length and `host.fs.read(path, { offset, length })` returns one piece. Lengths and offsets are characters. Store binary data as base64; append pieces whose byte length is a multiple of 3 so the result stays one valid base64 text.

## Manifest schema and compatibility
- Schema: `sdk/manifest.schema.json`.
- `"requires": {"ui": 4}` refuses import where a capability is older.
- Host API 1 only gains calls and options; each addition raises that capability's version.
- Deprecation: mark `@deprecated` in `sdk/host.d.ts`, warn in the console, keep for one host API version.

## Scripts and apps
- `"type": "script" | "app"`: manifest field, default app. Local mini-apps: gear > Run as script.
- A script ends when its main code returns: pending requests are cancelled and the page is closed. Await what you need.
- Scripts have dialogs, but `ui.render` and `host.on` reject with `unsupported`.

## Script calls (`capabilities.run` 2)
- `await host.run.call(name, { input, timeout, signal })` resolves to `{ status: 'ok' | 'error' | 'cancelled' | 'timeout', result, error, logs, ms }`. It rejects only when the call cannot start: `permission`, `invalid` (no such name), `unsupported` (not a script), `limit`.
- Needs `needs: ["scripts"]` / Allow running scripts. The script uses its own grants, so this grant lets the caller use whatever the scripts here can do.
- Limits: 3 deep, no cycles, 4 at once, 20 per run, timeout 100-30000 ms (default 10000), result 10 MB, last 100 log lines. Calling a script that is not open and not installed rejects `invalid`.
- A called script has no screen: `ui.*`, `events.*`, `photos.*`, `share`, `permissions.request` and `run.open` are `unsupported`.
- `await host.run.save(value)` and `host.run.saved`: see below.
- Arguments are `host.run.input`; the result is the returned value (JSON). Progress from a called script is checked but not shown.

## Lifecycle and recovery
| Moment | Script | App |
|---|---|---|
| Start | runs once; `run.input`, `run.saved` set | same, stays open |
| Suspend / resume | iOS pauses it; time away does not count against limits | `host.on('appstate', fn)` |
| End | returns (`ok`), throws (`error`), Stop or leaving (`cancelled`), limit (`timeout`) | Stop or leaving |
| Persisted | `run.save` until it succeeds | `run.save` until `save(null)` or uninstall |

There is no termination callback and no resume of suspended JavaScript after iOS kills the process: save as you go, and continue from `host.run.saved`.

## Jobs
`host.job` (capability `job` 1, no permission) keeps one job per app: `{ id, status, progress, checkpoint, result, session, updated }`. A run that ends before `done` leaves it `interrupted`.
- `await host.job.save({ progress, checkpoint })`: progress must be a number from 0 to 1.
- `await host.job.get()`
- `await host.job.done(result)`
- `await host.job.clear()`

`host.activity` (capability `activity` 1):
- `await host.activity.show({ title, text, progress })`: Starts or updates this app’s Live Activity. The title is at most 80 characters and the text at most 200; progress is 0 to 1, or leave it out. Start it while the app is open.
- `await host.activity.end()`: Removes it.

`host.transfer` (capability `transfer` 2) downloads in the background. Redirects are followed by iOS (to another host: needs an IPA built from 0.73.0 or later). A force-quit cancels running downloads. URLs are at most 2000 characters.
- `const id = await host.transfer.start(url)`: Downloads in the background, up to 100 MB; 5 at once.
- `await host.transfer.upload(url, path, { method })`: Sends a host.fs text file in the background (POST or PUT). Needs storage; transfer 2. iOS follows redirects, so the body can reach the redirect target.
- `await host.transfer.resume(id)`: Continues a failed download. False when there is nothing to resume.
- `await host.transfer.list()`: { id, url, status, received, total, error }; status is running, done or failed.
- `await host.transfer.read(id)`: A finished file as base64, up to 7 MB.
- `await host.transfer.remove(id)`: Cancels it and deletes the file.

It stores state only; it does not run code in the background.

## bluetooth (needs Allow Bluetooth)
Capability `bluetooth` 1, from the 0.71.0 IPA. LE only, while ADHDMaxx is open. One operation per device at a time; an operation that takes over 15 s ends the connection. UUIDs must be uppercase or lowercase hex with optional `-`.
- `await host.bluetooth.state()`: Needs Allow Bluetooth. 'on', 'off', 'denied', 'unsupported' or 'unknown'.
- `await host.bluetooth.scan({ seconds, services })`: Nearby LE devices, strongest first: { id, name, rssi, services }. `seconds` 1–30, `services` up to 20 UUIDs.
- `await host.bluetooth.connect(id)`: Connects and returns services and characteristics. At most 4; connections end with the run.
- `await host.bluetooth.read(id, service, characteristic)`: The value as base64.
- `await host.bluetooth.write(id, service, characteristic, data, { response })`: Up to 512 bytes as base64.
- `await host.bluetooth.subscribe(id, service, characteristic)`: Starts collecting changes.
- `await host.bluetooth.changes(id, service, characteristic)`: Values since the last call, the newest 100.
- `await host.bluetooth.disconnect(id)`: Ends the connection.

## ssh

`port` defaults to 22 (1–65535) and is reused on every call of one connection. The server key is remembered on first use (`acceptNewHostKey`).
- `await host.ssh.exec({ host, username, command, password, privateKey, passphrase, port, timeout, acceptNewHostKey })`: { stdout, stderr, code, hostKey }. Output up to 1 MB.
- `await host.ssh.list({ ...login, path })`: SFTP folder entries: { name, type, size, modified }. login is the exec options without command.
- `await host.ssh.read({ ...login, path, encoding })`: File text, or base64. Up to 5 MB.
- `await host.ssh.write({ ...login, path, data, encoding })`: Creates or replaces a file. Up to 10 MB.
- `await host.ssh.mkdir({ ...login, path })`: Makes a folder.
- `await host.ssh.rename({ ...login, path, to })`: Renames or moves.
- `await host.ssh.remove({ ...login, path })`: Removes one file or empty folder.

## network
Capability `network` 1, from the 0.71.0 IPA. The first search shows the iOS Local Network prompt and may return nothing; run it again.
- `await host.network.status()`: { online, type, expensive, constrained }.
- `await host.network.discover(type, { seconds })`: Needs Allow local network. { name, host, port } for each service. Types: _http._tcp, _https._tcp, _ssh._tcp, _sftp-ssh._tcp, _smb._tcp, _ipp._tcp, _ipps._tcp, _printer._tcp, _airplay._tcp, _raop._tcp, _googlecast._tcp, _hap._tcp, _companion-link._tcp, _workstation._tcp.

## Verified on iPhone
From the device reports up to 0.83.3 (iOS 27.2.1, 2026-12-30). Build on these freely.

- Native UI: menus, context menu, slider and progress; bar and pie charts; drag to reorder; rich text editing with saved drafts; drag and drop between transfer tiles.
- Documents: `host.image`, `host.pdf` and `host.quickLook.show` passed the Settings → Testing diagnostics on 0.83.3.
- Network: `host.fetch` and the page's `fetch` with no allow list, `host.stream`, `host.socket`, `host.mcp.tools`, `host.git` clone, commit and push, `host.ssh.exec` and SFTP.
- Background Shortcuts: a finished script returns its input without opening the app.

Unconfirmed or still pending:

- `host.image`, `host.pdf` and `host.quickLook.show` failed the diagnostics on 0.83.0, then passed on 0.83.3; keep the 0.83.3 re-check in mind when judging older builds. Catch `failed` errors and keep the screen usable.
- `host.transfer.start` and `.resume`, `host.bluetooth.write` and `.subscribe`, `host.run.call`, `host.folders`, `host.crypto` and `host.worker` are not device-checked on the newest build.

## Capability matrix
All run in Expo Go. Status is from code and automated tests; device results are in docs/VALIDATION.md.

| Capability | Version | Status | Limit |
|---|---|---|---|
| storage | 2 | implemented | 200 MB per app, 10 MB per call |
| fs | 2 | implemented | text files only; 10 MB per call |
| secrets | 2 | implemented | Expo Go shares its keychain |
| net | 3 | partial | stream, WebSocket and open network passed on iPhone (0.83.0); cancellation, redirect modes and limits unverified |
| clipboard | 1 | implemented |  |
| share | 2 | implemented | text, or one host.fs file |
| device | 1 | implemented |  |
| haptics | 1 | implemented |  |
| photos | 1 | implemented | resized JPEG |
| notify | 1 | implemented | local only |
| location | 1 | implemented | foreground only |
| folders | 3 | experimental | native module (0.57.0+); not device-tested |
| image | 1 | experimental | native IPA 0.82 or later; passed on iPhone (0.83.3) |
| pdf | 1 | experimental | native IPA 0.81 or later; passed on iPhone (0.83.3) |
| quickLook | 1 | experimental | passed on iPhone (0.83.3); failed on 0.83.0 |
| crypto | 1 | experimental | native module (0.60.0+); not device-tested |
| kv | 1 | experimental | Expo Go or 0.60.0+ build; not device-tested |
| sql | 1 | experimental | Expo Go or 0.60.0+ build; not device-tested |
| launcher | 1 | implemented |  |
| events | 1 | implemented | apps only |
| ui | 7 | partial | menus, slider, charts, reorder, rich text and drag and drop passed on iPhone (0.83.0); Quick Look of a dropped item failed. Rich text and drag and drop need IPA 0.83 |
| permissions | 1 | implemented |  |
| wasm | 2 | partial | memory uncapped |
| worker | 1 | experimental | `host.worker(path)`; not device-tested |
| run | 2 | experimental | script calls not device-tested |
| job | 1 | implemented | passed on iPhone, iOS 27.2.1 (0.68.0) |
| activity | 1 | implemented | passed on iPhone, iOS 27.2.1 (0.68.0) |
| transfer | 2 | experimental | upload passed on iPhone (0.70.0); resume not device-tested |
| bluetooth | 1 | experimental | scan, connect, read passed (0.71.2); write, subscribe unverified |
| network | 1 | experimental | status and discovery passed (0.71.2) |
| ssh | 2 | implemented | exec and SFTP passed on iPhone (0.83.0) |
| mcp | 1 | partial | tool listing passed on iPhone (0.83.0); tool calls unverified |
| git | 1 | partial | clone, commit and push passed on iPhone (0.83.0); pull unverified |

Unsupported in Expo Go (needs a native build, Roadmap 6): background execution, custom native modules, remote push. Unsupported by design: Python, downloaded native code.

## PDFKit and Quick Look

Check host.capabilities.pdf and host.capabilities.quickLook for version 1. Use the Document diagnostics example in the SDK examples. The new IPA includes both modules.

String input references resolve under documents/<installation ID>/ and string destinations under exports/<installation ID>/ in On My iPhone → ADHDMaxx, and need Allow storage. Reuse the returned file reference to read an output. Explicit references use {area:'assets',path:'logo.png'} with the same installation namespace. Areas include documents, assets, exports and read-only user-data for host.fs text. Keep binaries out of user-data. With Allow folders, pass {id: grant.id} for a picked file, or {id: folder.id,path:'reports/x.pdf'} for a relative path inside a granted folder. Existing provider folders must exist. This also supports shared workspace files. Never pass a raw URL or bookmark. Outputs require a new filename. All references are at most 200 characters and paths at most 500.

Task input is checked before the first file is opened, but the guest runs on a 10 s wire budget, so split a large job into steps.

```js
const task = new AbortController();
const options = { signal: task.signal };
const source = await host.pdf.create(['One', 'Two'], 'original.pdf', options);
const info = await host.pdf.inspect(source.file, options);
const text = await host.pdf.text(source.file, {page: 0, ...options});
const edited = await host.pdf.compose([source.file], [
  {page: 1, rotate: 90},
  {page: 0, annotations: [{kind:'note', bounds:[50,600,24,24], text:'Review'}]}
], 'review.pdf', options);
const png = await host.pdf.render(edited.file, 0, 'cover.png', {maxPixels:1200,...options});
const closed = await host.quickLook.show([edited.file,png.file], {index:0,...options});
console.log(closed.dismissed, closed.index);
```

- inspect returns encrypted and locked. An unlocked PDF also reports pages, metadata and allowsCopying. Supply password per operation or passwords in input order, using null for unprotected inputs. Use host.secrets rather than embedding passwords. A new composition is unencrypted and requires owner authorization for protected inputs. Signed originals stay untouched. New PDFs do not preserve signatures or document-level forms, outlines and metadata.
- text reads embedded text without OCR. Omit page for the whole document. The return limit is 2 MB UTF-8. render writes PNG, 64–4096 pixels on the long side. All page, source and preview indexes start at zero.
- create fits each string on one letter-size page. merge(files,to) concatenates. extract(file,[2,0],to) reorders pages. split(file,[{pages:[0],to:'first.pdf'},{pages:[1],to:'second.pdf'}]) publishes sequentially. Completed outputs survive later failures. compose supports source indexes, repeated pages, text pages, rotation in multiples of 90, and note, freeText, box and highlight annotations in PDF points [x,y,width,height] from the bottom left.
- Quick Look uses read-only temporary snapshots for native preview of supported PDFs, text, images and Office documents. Swipe to navigate. The promise resolves on dismissal. Only one preview is active. Abort with task.abort() or stop the run. Cancellation is cooperative between file and page operations. A committed output remains in Files.
- Up to 32 inputs, 512 MB combined, 2000 output pages per composition. Standard host error codes include invalid, permission, cancelled, conflict, limit, unsupported and failed. Workspace paths are per installation. Use Files grants to share documents between mini-apps.

For example, `await host.pdf.extract(source.file, [1,0], 'reverse.pdf')` creates a reversed copy. Run Settings → Testing → PDFKit and Quick Look on device. Also test an incorrect password followed by the correct password, provider access revocation, duplicate destinations, background/foreground dismissal and cancellation during a long merge.

## Image processing

Check host.capabilities.image >= 1. Image calls share the PDF and Quick Look file references. String inputs read documents/<installation ID>/ and string destinations write exports/<installation ID>/ in On My iPhone → ADHDMaxx. Reuse result.file or pass {area:'assets',path:'logo.png'}. Use {id:grant.id} for a picked file and {id:grant.id,path:'output.png'} for a folder. Each reference requires its corresponding storage or folders permission. Use unique destinations. Existing files produce a conflict.

```js
const controller = new AbortController();
const signal = controller.signal;
const catalog = await host.image.filters();
const source = await host.image.inspect('photo.heic', {signal});
const edited = await host.image.process('photo.heic', 'edited.jpg', {
  signal, quality:0.85, metadata:'strip',
  steps:[
    {op:'thumbnail',maxPixels:1800},
    {op:'adjust',contrast:1.1,saturation:0.9,exposure:0.2,sharpen:0.3},
    {op:'watermark',text:'Proof',x:16,y:16,fontSize:30,opacity:0.7}
  ]
});
const outputs = await host.image.batch([
  {input:edited.file,to:'square.png',steps:[{op:'resize',width:320,height:320}]},
  {input:edited.file,to:'small.jpg',quality:0.75,steps:[{op:'thumbnail',maxPixels:160}]}
], {signal,onProgress:({completed,total})=>console.log(completed,total)});
await host.quickLook.show(outputs.map(item=>item.file),{signal});
```

- inspect returns rawWidth, rawHeight, width, height, upright dimensions, EXIF orientation, frame count, UTI, hasAlpha, and bounded exif, gps, tiff and iptc fields. No image bytes cross the guest bridge. Only the first frame is processed.
- Output extension selects JPEG, PNG, HEIC, TIFF or single-frame GIF when available. filters returns device-supported extensions and a curated list of Core Image names and safe numeric parameter ranges. For example use {op:'filter',name:'CISepiaTone',parameters:{inputIntensity:0.5}} when listed. JPEG and HEIC quality ranges from 0 to 1. JPEG flattens onto white. GIF supports at most binary transparency. Choose PNG for reliable transparency. Output is 8-bit sRGB.
- Orientation is applied once. Coordinates start at the upper left of the current canvas in pixels. Steps execute in order. Resize accepts width or height to preserve aspect, both to stretch. Thumbnail never enlarges. Crop requires width and height, with optional x and y. Rotate uses clockwise degrees and expands the canvas. Flip axis is horizontal or vertical.
- Adjust supports brightness (−1 to 1), contrast (0–4), saturation (0–2), exposure (−8 to 8 EV), blur (0–60 radius) and sharpen (0–2). Overlay accepts input, optional width and height, x, y and opacity. Watermarks use white text with a shadow and 6–256 pixel font size.
- Strip is the default. It removes source metadata. Encoders may add structural tags. preserve copies supported scalar and numeric-list tags, including GPS when supported. removeGPS copies selected EXIF and TIFF fields while dropping GPS and IPTC. This cannot redact visible locations or identifying text. Original files remain intact.
- The worker accepts up to 128 MB of input per operation and 100 MP source dimensions with sides up to 65535. Decoded and output canvases are limited to 12.6 MP and 8192 pixels per side. Start with thumbnail or resize to downsample larger inputs. Use up to 24 steps and four overlays (2048 max side, 4 MP combined with watermarks). Batch runs up to 100 operations serially. Progress follows each committed output. Abort with controller.abort(). Native codecs finish the current call before cancellation takes effect. Earlier outputs remain on failure or cancellation.
- Error codes include unsupported, permission, invalid, conflict, limit, cancelled and failed. Test on device via Settings → Testing → Image processing. Also check mirrored EXIF orientations, GPS removal, transparent edges, oversized inputs, unavailable encoders, permission denial, cancellation and repeated runs under memory pressure.

## Native editing and drag and drop

Check host.capabilities.ui >= 7. The wire schema stays at version 1. The new nodes work in host.ui.mount and host.ui.render, including navigation and sheets. The standalone examples rich-diagnostics.json and drag-diagnostics.json also appear in Settings → Testing.

### Attributed editing

```js
await host.ui.mount({runs:host.ui.importRich('Hello **world**','markdown')},(s,set)=>({
  type:'richText', label:'Draft', runs:s.runs, height:240,
  onEvent:e=>{ if(e.phase==='change')return set({runs:e.runs}); }
}));
```

Keep the JSON runs from change events as the authoritative draft. Each run stores text plus optional bold, italic, underline, strike, heading (1–3), link (HTTP/S), size (8–96), color and background (#RRGGBB), and align (left, center, right, justified). Save with host.storage if granted. Limit 50,000 UTF-16 units and 2,048 runs. Increment revision to intentionally replace content and reset undo history. Ordinary renders preserve the native cursor, keyboard and typing state. Selection events use UTF-16 start and length. Changes coalesce briefly during typing.

Pass a command with a fresh integer id per action, e.g. {id:1,action:'select',selection:{start:0,length:5}} or {id:2,action:'color',value:'#4570CE'}. Zero length moves the cursor. Use bold, italic, underline, strike, undo, redo, clear, unlink, focus, blur, bullet or number. Use value for size, heading, link, align, color and background. Lists insert literal paragraph prefixes. Copy, cut and plain-text paste require Allow clipboard. Native edits run in the visible editor. The formatting bar scrolls horizontally.

host.ui.exportRich(runs,'html') and host.ui.importRich(text,'html') use a limited text-only subset. Supported elements include strong, em, u, s, a, h1–h3, br and simple blocks. No DOM, CSS, scripts, images or remote loads. Markdown supports simple headings, emphasis, strike, bullets and web links. Escaping, nested markup, list semantics, colors, size and alignment may be lost or normalized. Use runs for restoration.

### Transfer controls

```js
const items = [{id:'a',label:'Message',payload:{kind:'text',value:'Hello'}}];
await host.ui.render({type:'column',children:[
  {type:'transfer',items,external:'export',onEvent:e=>console.log(e.phase)},
  {type:'transfer',items:[],label:'Drop here',accept:['text','url'],external:'import',
   onEvent:e=>{if(e.phase==='drop')console.log(e.payload.value)}}
]});
```

Use 1–6 columns, up to 50 unique IDs per board. Set onChange to receive reordered IDs and render the new order. The original reorder component stays available. Transfer tiles support native long press, label previews and VoiceOver actions. A board accepts its own items when onChange is present. Otherwise set accept to an array of allowed kinds. External import and export are opt-in per node with external set to import, export or both. The default permits same-run transfers only. A drag copies data. Source files are never moved.

Payloads are {kind:'text',value}, {kind:'url',value} for HTTP/S, or {kind:'image'|'file',file:ref} using the existing document references and grants. A local drop returns the reference. An external file drop requires storage and copies one regular file up to 128 MB to documents/<installation ID>/Drops with a unique name. Use the resulting reference with host.quickLook.show, host.pdf or host.image. Picker grants remain until removed via host.folders.remove. Events include begin, enter, leave, drop, move, cancel, end and error. Dropping outside the app may finish after the drag ends. Only a drop event confirms a received item.

On device, check the accessory bar, undo/redo, emoji selection, draft restore, revoked clipboard, scrolling and swipe-back. Verify external text, image and Office file drops, type rejection, cancellation, denied grants, VoiceOver reorder and isolation after changing runs. Check the existing reorder list still scrolls and moves normally.
still scrolls and moves normally.
olation after changing runs. Check the existing reorder list still scrolls and moves normally.
