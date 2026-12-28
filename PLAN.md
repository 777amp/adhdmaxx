# Plan: package limits (Roadmap-7 priority)
1. [~] P-L01 Mini-app ZIP, unpacked size and file count.
2. [~] P-L02 Runtime npm download limit.

Then P-L03, P-L04 and P-L05. No other checkpoint starts until all five pass on device.

## Acceptance
Larger packages and npm dependencies import, run and export again; over-limit input is still refused with a clear message. `npm test`, `npm run typecheck`, device checks.
