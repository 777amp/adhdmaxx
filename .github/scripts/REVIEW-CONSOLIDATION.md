# Consolidate code reviews

The **Consolidate code reviews** workflow reads the latest saved RepoLens and Code Review JSON reports and creates a Claude-ready backlog in `.reviews/remediation/`.

- **Default provider:** Vercel AI Gateway. **Default model:** `meta/muse-ember-1.1`. **Secret:** `VERCEL_AI_API_KEY`.
- **Default mode:** AI-assisted grouping (at most one model request per changed report set). Select **offline** to disable AI calls. A missing or failing model response falls back to deterministic grouping without switching providers.
- **Triggers:** Manual run, completion of either review workflow, and an offline smoke run when consolidation files change. The `workflow_run` trigger is necessary because commits made by GitHub's built-in token do not trigger ordinary push workflows.
- **Outputs:** `BACKLOG.md`, `STATUS.md`, `statuses.json`, `meta.json`, and `batches/*.md`. All original entries, including heuristic notes, retain traceable stable IDs. Model groups are suggestions, not verification.
- **Progress:** Edit the canonical `statuses.json` fields `state` and `note` per finding. Allowed states: pending, in_progress, fixed, rejected, needs_device_test, blocked. Existing state/notes survive regeneration.
- **Efficiency:** ubuntu-slim, 12-minute timeout, one job, shallow checkout, Python standard library only, no dependency installation, and a model request capped at 105 seconds. Unchanged source reports are skipped.
- **Safety:** The AI receives finding excerpts, not all repository source. No application code is edited. The Python verifier ensures no finding is dropped from the generated batches.
- **Publishing:** Commit changed remediation outputs to main, and upload a 14-day artifact even if publishing fails. Manual runs send a single best-effort Bark result when BARK_DEVICE_KEY exists.

Other supported secrets: `OPENROUTER_API_KEY`, `KILO_API_KEY`, `OPENAI_API_KEY`.

To run: Actions -> Consolidate code reviews -> Run workflow. Keep the defaults for Vercel/Meta Muse, or select offline for deterministic processing.