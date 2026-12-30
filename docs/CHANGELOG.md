## 0.73.0
- Mini apps have open network access: no allow list, `http`/`ws` accepted, and the page's own `fetch`, `WebSocket`, `EventSource` and WebRTC work.
- JS applies on the 0.71.0 IPA. Plain `http`/`ws`, and background transfers redirected to another host, need the next IPA.

## 0.72.0
- `host.stream(url, init)` reads a response as it arrives; `host.socket(url)` opens a `wss://` WebSocket (`capabilities.net` 3).
- `fetch` takes `redirect: 'follow' | 'manual' | 'error'`; timeout up to 120 s. JS only; the 0.71.0 IPA still applies.

## 0.71.3
- Tooling: fixed and improved the agent tools and patch installer; added their tests; updated AGENTS.md; removed the guide for the missing dx tool. No app behavior change.
