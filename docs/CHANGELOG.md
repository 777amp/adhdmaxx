## 0.73.1
- Fix: the editor called the removed `setHosts`, which failed the typecheck and would throw when the editor reloaded an app. JS only.
- Tooling: tests build missing ZIP fixtures. AGENTS.md: patches cover every unconfirmed version; one npm ci per session for real checks.

## 0.73.0
- Mini apps have open network access: no allow list, `http`/`ws` accepted, and the page's own `fetch`, `WebSocket`, `EventSource` and WebRTC work.
- JS applies on the 0.71.0 IPA. Plain `http`/`ws`, and background transfers redirected to another host, need the next IPA.

## 0.72.0
- `host.stream(url, init)` reads a response as it arrives; `host.socket(url)` opens a `wss://` WebSocket (`capabilities.net` 3).
- `fetch` takes `redirect: 'follow' | 'manual' | 'error'`; timeout up to 120 s. JS only; the 0.71.0 IPA still applies.
