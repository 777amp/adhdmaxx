## 0.72.0
- `host.stream(url, init)` reads a response as it arrives; `host.socket(url)` opens a `wss://` WebSocket (`capabilities.net` 3).
- `fetch` takes `redirect: 'follow' | 'manual' | 'error'`; timeout up to 120 s. JS only; the 0.71.0 IPA still applies.

## 0.71.3
- Tooling: fixed and improved the agent tools and patch installer; added their tests; updated AGENTS.md; removed the guide for the missing dx tool. No app behavior change.

## 0.71.2
- Fix: the Bluetooth connect test failed with `device.id` undefined after picking a device. JS only.
