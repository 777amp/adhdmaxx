# Batch 007: .github/scripts/codebase-review.py

Review each reported issue against current source before fixing. Preserve unrelated behavior. Fix root causes, add regression tests, run checks, and update statuses.json. Return only changed files. Stop after this batch.

## F-4575f244954f4b88a843 — P3 — Timeout handling signals the process group with SIGTERM and then waits only on the direct child, so SIGKILL is only sent when that child itself ignore

Status: pending; origin: guru (model)
File: .github/scripts/codebase-review.py · line: 179-186
Original: [JSON](../../guru/52261773204-1/findings.json)

**Unverified finding:**
Timeout handling signals the process group with SIGTERM and then waits only on the direct child, so SIGKILL is only sent when that child itself ignores SIGTERM. If the child exits but grandchildren ignore SIGTERM, the group is never SIGKILLed and keeps the stdout/stderr pipes open; the reader threads block, join(timeout=10) gives up, and the finally block closes output_file/log while those threads are still writing, leaving orphan processes alive after the step. In addition, os.killpg is unguarded, so a child exiting between proc.poll() and the kill raises ProcessLookupError out of run_command.

**Suggested fix:**
Wrap the kill in try/except ProcessLookupError, and after the timed wait always escalate with `os.killpg(proc.pid, signal.SIGKILL)` (ignoring ProcessLookupError) before joining the reader threads so the whole group and its pipe handles are torn down.

## F-fc60cc1389dfb77f7462 — P3 — The env_without_keys() allowlist keeps TLS bundle variables but drops HTTP_PROXY, HTTPS_PROXY, NO_PROXY (and their lowercase forms). On runners that r

Status: pending; origin: guru (model)
File: .github/scripts/codebase-review.py · line: 49-56
Original: [JSON](../../guru/52261773204-1/findings.json)

**Unverified finding:**
The env_without_keys() allowlist keeps TLS bundle variables but drops HTTP_PROXY, HTTPS_PROXY, NO_PROXY (and their lowercase forms). On runners that require an egress proxy, pip install, git fetch and the review tools' gateway requests bypass the proxy and fail with connection errors even though the runner itself is configured correctly.

**Suggested fix:**
Add HTTP_PROXY, HTTPS_PROXY, NO_PROXY, http_proxy, https_proxy and no_proxy to the allowlist so proxied runners work while still excluding credentials/tokens.

## F-84829a114e241dab1359 — P3 — snapshot() spawns a separate `git cat-file blob` process for every eligible file, so snapshot creation costs one git process per file. In a large repo

Status: pending; origin: guru (model)
File: .github/scripts/codebase-review.py · line: 95-96
Original: [JSON](../../guru/52261773204-1/findings.json)

**Unverified finding:**
snapshot() spawns a separate `git cat-file blob` process for every eligible file, so snapshot creation costs one git process per file. In a large repository this dominates runtime (thousands of process spawns) and grows linearly with file count.

**Suggested fix:**
Read blobs through a single `git cat-file --batch` process fed the selected oids on stdin, or use `git archive` for the selected paths, instead of one subprocess per file.

