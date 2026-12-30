# Plan: finish phase C, consolidate SDK (approved 2026-12-30)
1. [x] T-1 (0.69.0) Record the 0.68.0 report in Roadmap-7.
2. [x] S67 (0.69.0) `host.share({ file })`. JS only; device check pending.
3. [x] S70 part (0.69.0) Generated SDK distribution with a drift test.
4. [~] S64 (0.70.0) Background uploads and download resume. Upload passed on iPhone (0.70.0); resume unverified.
5. [~] S67 (0.70.0) Open a text file in ADHDMaxx (document types, no App Group). IPA build and device check pending.
6. [~] S67 (0.70.1) Shared text file sends its contents. IPA build and device check pending.


## Phase D start (Jericho, 2026-12-30, before gate C is confirmed)
7. [~] N-D06 (0.71.0) `host.bluetooth`, LE central. IPA build and device check pending.
8. [~] N-D02 (0.71.0) `host.network` status and Bonjour discovery. IPA build and device check pending.

## Acceptance
`npm test`, `npm run typecheck`; one 0.71.0 IPA covers the device checks for 4 to 8.
