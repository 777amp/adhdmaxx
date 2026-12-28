# Plan: background work (S61–S63)
1. [~] T-1 (0.63.14) Run all on Testing: runs checks, opens the report. Device check pending.
2. [ ] S61 Investigate BGContinuedProcessingTask, BGProcessingTask, background URLSession: limits, signing, Expo vs local Swift.
3. [ ] S62 Background job identity, progress, cancellation, checkpoints, results.
4. [ ] S63 Native background processing. Needs a new IPA: approve dependencies first.

## Acceptance
Run all finishes without taps per check; `npm test`, `npm run typecheck`.

Storage checkpoints (P-*) keep their pending device status in docs/STATUS.md.
