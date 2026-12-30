# Claude optimization experiment

Scope: Claude coding efficiency on ADHDMaxx, using the single full Claude export supplied in the conversation establishing this experiment. This directory is an analysis archive, not agent startup context.

## Index

| ID | Evidence | Grade | State |
| --- | --- | --- | --- |
| [PRE-01](PRE-OPTIMIZE/PRE-01.md) | 2026-12-30; 0.68.0 → 0.70.1; 0.71.0 attempted | 65/100 (C) | Baseline assessed; incomplete evidence noted |
| [T-01](TESTS/T-01.md) | 2026-12-30 Bluetooth/local-network session; full transcript received | 56/100 (D) | Complete; tools only partly working |
| [T-02](TESTS/T-02.md) | 2026-12-30 networking session; 0.72.0 and 0.73.0 | 64/100 (D, provisional) | Export ends without a final reply |

- [Grading method](GRADING.md)
- [Optimization register and tool mapping](OPTIMIZATIONS.md)
- [T-01 agent tooling failures and regression evidence](FAILURES/T-01-AGENT-TOOLS.md)

## Objective

Increase validated implementation progress per Claude usage window without weakening regression, packaging, or device-validation gates. Reduce repeated context retrieval, deterministic script generation, and noisy tool responses rather than legitimate engineering work.

## Experimental rules

- Use comparable models and usage windows where possible; record task complexity, native versus JS work, and user redirection.
- Continue normal development. Count delivered patches separately from verified host/device results and unfinished work.
- Export the full transcript, including requests, responses, errors, and attachments. Record missing evidence explicitly.
- Change one variable in later rounds where practical. T-01 is a bundled intervention, so it cannot isolate the effects of individual tools.
- Measure actual response/request characters as proxies for context volume, never equate them directly to tokens or quota. Record provider usage only when supplied.
- Keep this archive out of normal agent exports unless requested; avoid publishing raw transcripts, credentials or private infrastructure identifiers.

Last updated: 2026-12-30. Only the baseline supplied for this conversation is in scope.
