# Native UI, Built-in Modules & HTML Pages

## `host.ui` Dialogs (`capabilities.ui` 4)
Available in apps and standalone scripts (NOT in scripts invoked via `host.run.call`). One dialog at a time; max 5 back-to-back (else `limit`).
- `await host.ui.alert(message, { title? })` → `null`
- `await host.ui.confirm(message, { title?, ok?, destructive? })` → `boolean`
- `await host.ui.choose(title, options)` → `string | null` (up to 100 options)
- `await host.ui.prompt(title, { message?, value?, secure? })` → `string | null`
- `await host.ui.announce(text)` → `null` (VoiceOver announcement)

## `host.ui` Native Screens (apps only)
- `await host.ui.render(node)` — draws a native screen replacing the WebView page.
- `await host.ui.mount(initialState, (state, set) => node)` — returns `{ state, set }`. Calling `set(patch)` or `set(s => patch)` re-renders.
- Limits: **max depth 10**, **max 500 components**, text nodes 10,000 characters, image data URLs 2 MB. Unknown components or props reject with their path.
- `host.ui.importRich(text, 'markdown' | 'html')` / `host.ui.exportRich(runs, 'html' | 'markdown')` (`capabilities.ui` 7) — converts between runs and limited text. Supported: simple headings, emphasis, strike, bullets and web links (Markdown); `strong`, `em`, `u`, `s`, `a`, `h1–h3`, `br` and simple blocks (HTML). No DOM, CSS, scripts, images or remote loads.

### `UiNode` Types
- **Layout**: `column`, `row` (`gap`, `padding`, `align`: `'start'|'center'|'end'|'stretch'`, `children`), `section` (`title`, `children`), `spacer` (`size`), `divider`
- **Navigation** (root only): `navigation` (`onBack`, `children`: 1–10 `screen` nodes; last shows, remove last in `onBack`), `screen` (`title`, `children`)
- **Display**:
  - `text` (`value`, `style`: `'title'|'headline'|'body'|'caption'|'code'`, `color`: `'text'|'dim'|'tint'|'danger'|'warn'`, `align`: `'left'|'center'|'right'`)
  - `icon` (`name`: SF Symbol, `size`, `color`, `label`)
  - `image` (`src`: PNG/JPEG `data:` URL, `height`, `label`)
- **Actions & Overlays**:
  - `button` (`title`, `onPress`, `style`: `'filled'|'plain'|'danger'`, `icon`, `disabled`, `label`)
  - `menu` (`title`, `items`, `style`: `'menu'|'sheet'`; `'sheet'` slides up from the bottom, use it for confirmations)
  - `contextMenu` (`items`, `children` — long press the children)
  - `items` is 1–20 of `{ title, onPress, icon?, destructive? }`
  - `sheet` (`title`, `open`, `onClose`, `children` — set `open: false` in `onClose`)
- **Data** (`chart` and `reorder` need `capabilities.ui >= 6`):
  - `chart` (`data`: 1–100 `{ x: string, y: number }`, `kind`: `'bar'|'line'|'area'|'point'|'pie'`, `height`, `title`)
  - `reorder` (`items`: 1–50 different strings, `onChange` gets the new order)
  - `progress` (`title`, `value` 0–1; omit `value` for a spinner)
- **Inputs**:
  - `slider` (`value`, `onChange`, `title`, `min`, `max`, `step`; `onChange` fires when the finger lifts)
  - `input` (`value`, `label`, `placeholder`, `keyboard`: `'default'|'number'|'decimal'|'email'|'url'`, `secure`, `multiline`, `onChange`, `onSubmit`)
  - `toggle` (`title`, `value`, `onChange`)
  - `stepper` (`title`, `value`, `min`, `max`, `step`, `onChange`)
  - `picker` (`title`, `value`, `options` up to 50, `onChange`)
  - `datetime` (`title`, `value`, `min`, `onChange` — ms since 1970, requires `capabilities.ui >= 3`)
- **Native editing and drag and drop** (`capabilities.ui` 7):
  - `richText` (`runs`, `label`, `height` 100–800, `revision`, `command`, `onEvent`): native editor with a formatting bar. Keep JSON `runs` from change events as the authoritative draft. Each run stores text plus optional `bold`, `italic`, `underline`, `strike`, `heading` (1–3), `link` (HTTP/S), `size` (8–96), `color` and `background` (`#RRGGBB`), `align`. Limit 50,000 UTF-16 units and 2,048 runs. Selection events use UTF-16 `start` and `length`; changes coalesce briefly. Pass a command with a fresh integer `id` per action (`select`, `color`, `bold`, `italic`, `underline`, `strike`, `undo`, `redo`, `clear`, `unlink`, `focus`, `blur`, `bullet`, `number`; `value` carries the setting). Copy, cut and plain-text paste need `clipboard`.
  - `transfer` (`items`, `columns` 1–6, `label`, `accept`, `external`, `onChange`, `onEvent`): drag-and-drop tiles. `items` are `{ id, label, payload }` with payload kinds `text`, `url`, `image` or `file`. `onChange` gets reordered IDs; without it, set `accept` to the allowed kinds. `external` is `'import' | 'export' | 'both'` (opt-in); the default permits same-run transfers only. A drag copies data; external file drops need `storage` (copies one file up to 128 MB into `documents/<installation ID>/Drops`). Events: `begin`, `enter`, `leave`, `drop`, `move`, `cancel`, `end`, `error`; only `drop` confirms receipt.
  - Run the `rich-diagnostics.json` and `drag-diagnostics.json` examples (Settings → Testing) on device to check the native editor, accessory bar, undo/redo, external drops and grants.

## Built-in SDK Modules

### `require('sdk/store')` (needs `storage`)
Serializes writes so rapid taps never overwrite each other.
- `value(key, initial)` → `{ get(), set(next) }`
- `collection(key)` → `{ all(), add(item), update(id, patch), remove(id) }`

### `require('sdk/format')`
- `plural(n, word, many?)` → e.g. `"3 tasks"`
- `bytes(n)` → e.g. `"1.2 KB"`
- `ago(time, now?)` → e.g. `"just now"`, `"5 minutes ago"`

### `require('sdk/ui')`
Concise builders that flatten nested arrays and filter falsy children:
- `text(value, props?)`, `title(value)`, `caption(value)`
- `column(...children)`, `row(...children)`, `section(title, ...children)`
- `button(title, onPress, props?)`, `field(label, value, onChange, props?)`
- `stat(label, value)`, `list(items, render, empty?)`, `confirm(title, action, onPress)`

## HTML Pages & Styling
- Use `<link rel="stylesheet" href="style.css">` for packaged CSS.
- Use `<script src="app.js"></script>` (runs before `main`, shares `host` and `require`; module scripts not supported).
- Paths are relative to the `.html` file. Nothing loads from the network.
- CSS variables that follow iOS light/dark mode:
  `--host-bg`, `--host-fill`, `--host-text`, `--host-dim`, `--host-line`, `--host-tint`, `--host-danger`, `--host-warn`, `--host-safe-bottom`.
