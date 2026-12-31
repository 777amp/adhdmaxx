# Plan: finish phase C, consolidate SDK (approved 2026-12-30)
1. [x] T-1 (0.69.0) Record the 0.68.0 report in Roadmap-7.
2. [x] S67 (0.69.0) `host.share({ file })`. JS only; device check pending.
3. [x] S70 part (0.69.0) Generated SDK distribution with a drift test.
4. [~] S64 (0.70.0) Background uploads and download resume. Upload passed on iPhone (0.70.0); resume unverified.
5. [~] S67 (0.70.0) Open a text file in ADHDMaxx (document types, no App Group). IPA build and device check pending.
6. [x] S67 (0.70.1) Shared text file sends its contents. Passed on iPhone (0.71.2 report).


## Phase D start (Jericho, 2026-12-30, before gate C is confirmed)
7. [~] N-D06 (0.71.0) `host.bluetooth`, LE central. Scan, connect and read passed (0.71.2 report); write and subscribe unverified.
8. [~] N-D02 (0.71.0) `host.network` status and Bonjour discovery. Passed (0.71.2 report); no change events yet.
9. [~] N-D01 (0.72.0) `host.stream`, `host.socket`, redirect modes. JS only; device checks pending.
10. [~] N-D03 SSH and SFTP. (0.74.0) russh approved (2026-12-30). `host.ssh.exec` passed on iPhone (0.74.1). (0.75.0) SFTP passed on iPhone.
11. [~] N-D04 (0.76.0) `host.git`, native patch batch (Jericho, 2026-12-30). IPA build and device check pending.
12. [~] N-E05 (0.77.0) Native menus, context menu, slider, progress (pulled forward from phase E, Jericho 2026-12-30). Device check pending.
13. [~] N-D05 (0.78.0) `host.mcp`; N-E06 charts; reorder. Device checks pending.
14. [~] (0.79.0) Headless script engine for Shortcuts (Jericho, 2026-12-30). Device check pending.

## Acceptance
`npm test`, `npm run typecheck`; one 0.71.0 IPA covers the device checks for 4 to 8.
