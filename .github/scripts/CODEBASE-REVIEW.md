# Full codebase audits

Run **RepoLens full codebase review** or **Code Review full codebase audit** from the Actions tab. These do not require a pull request.

- Leave `preview` enabled for a free inventory/setup check. Uncheck it for a real AI scan. Enter the exact model ID for the chosen gateway.
- The gateway secrets are `OPENROUTER_API_KEY`, `VERCEL_AI_API_KEY`, `KILO_API_KEY`, and `OPENAI_API_KEY`. Only the selected key is passed to the reviewer on a live run.
- Leave folder as `.` for all eligible tracked files. Use a relative directory to narrow the audit.
- Optional `BARK_DEVICE_KEY` sends manual-run start, progress every two minutes during AI review, and artifact status. Console and progress history record one-minute updates. Counts measure saved batches/passes, not a percentage or an ETA.
- A live run performs one small gateway test before submitting source. There is no automatic switch to other paid providers.
- Artifacts are retained for 14 days; reports, inventory, status, logs and available parsed checkpoints are uploaded even on ordinary scan failures. A force-cancelled or terminated runner may not finish uploading. Recovered findings are explicitly incomplete; no cross-run resume state is uploaded.
- Each AI review has a 75-minute limit, and the job has a 90-minute limit. Code Review has a maximum of 80 model requests within the reviewer, plus the preflight. RepoLens external scanners are disabled; the native review still runs.
- The snapshot reads immutable Git blobs from the checked-out commit and rejects a mismatch with `GITHUB_SHA`; staged, uncommitted, and untracked changes are not reviewed. `selection.json` records the commit and eligible files. First-party GitHub workflows/scripts and small text fixtures are included. Dependencies, generated output, binary/large files, previous reviews, lockfiles, environment files, and vendored `.github/actions` copies are excluded by default (select `.github/actions` explicitly to audit those copies). Native reviewer filtering may narrow coverage further. Audit lockfiles and dependency vulnerabilities separately.
- Review subprocesses receive an allowlisted environment; only the selected provider key is injected for live inference, and reviewer home/config/cache are isolated. This reduces accidental credential exposure; it is not an OS sandbox. RepoLens scanners stay off to avoid extending execution scope. Guru rejects a live run if the offline plan already exceeds its request budget.
- Offline regression tests: `python3 .github/scripts/test_codebase_review.py`.
- Public repository artifacts and logs can be accessed by people with repository read access. Never commit secrets to source; review tools send selected source to the chosen model provider.
- Changes to workflow/runner files trigger offline smoke tests only; manual runs can opt into paid scans. Existing Open Code Review remains separate.

- Live manual runs also commit review files, status, inventory and progress into `.reviews/repolens/<run>-<attempt>/` or `.reviews/code-review/<run>-<attempt>/` on the scanned branch. Each reviewer has a `latest.md` index. Raw logs remain in the artifact; preview-only runs never publish to the repository. Publishing is a separate job that runs even after ordinary scan failures, with bounded push retries.
