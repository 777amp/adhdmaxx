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
- Limits: **max depth 10**, **max 500 components**. Unknown components or props reject with their path.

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
