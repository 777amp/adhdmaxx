## 0.74.0
- `host.ssh.exec` (russh). Needs a new IPA with a Rust build step.
## 0.73.2
- AGENTS.md: removed the isolation rules. Citadel declined for N-D03. No behaviour change.
## 0.73.1
- Fix: the editor called the removed `setHosts`, which failed the typecheck and would throw when the editor reloaded an app. JS only.
- Tooling: tests build missing ZIP fixtures. AGENTS.md: patches cover every unconfirmed version; one npm ci per session for real checks.
