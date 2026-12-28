# Full codebase audits

Run Guru or RepoLens manually from Actions. Preview is offline by default. Live scans require an exact gateway model ID and the selected provider secret. No automatic triggers. Live manual scans use the optional `BARK_DEVICE_KEY` secret for passive start and two-minute progress notifications; previews stay silent. Bark failures do not affect the review. Consolidation sends its own final result notification.

Guru allows up to 80 HTTP attempts per segment (default 80) and 1–4 segments (default 2). It uses the pinned upstream `--resume ID` only after an incomplete budget-exhausted result with increased completed-part coverage. A single 75-minute time limit covers all segments. Raw checkpoints remain private on the current runner; cross-run resume is not supported. Narrow the folder if the plan exceeds the selected total budget. No automatic retry on stalls, rate limits or invalid responses without evidence of progress.

RepoLens can enable available deterministic scanners (default on); no extra scanners are explicitly installed. Lockfiles up to 512 KiB are eligible only for RepoLens. Native reviewer selection may further exclude files. The runner excludes analysis output and dependencies.

Live reports publish to `analysis/guru/<run>-<attempt>/` or `analysis/repolens/<run>-<attempt>/`, with normalized findings and original reports. Partial findings remain marked incomplete. Artifacts retain diagnostic logs for 14 days. Selected source and findings go to the configured gateway; never commit secrets. Review subprocess environment filtering is not an OS sandbox.
