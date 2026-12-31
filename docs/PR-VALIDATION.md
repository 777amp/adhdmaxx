# PR validation

`.github/workflows/pr-validation.yml` runs one job, **PR validation**, when a PR is opened, reopened, marked ready or gets new commits. Drafts are validated too. It never builds an IPA, uses no secrets and has `contents: read` only.

## Change classes

| Class | Meaning | What runs |
| --- | --- | --- |
| `documentation-only` | Markdown, `References/`, `analysis/`, images outside native folders | Nothing is installed or tested |
| `js-ts-only` | No native input changed, including release version bumps | Required checks |
| `potential-native-rebuild` | `modules/`, `plugins/`, `assets/`, native build files, or runtime dependencies or Expo config changed | Required checks. No build is started |

The class is a path and manifest heuristic, not an Expo fingerprint: treat `js-ts-only` as advice, not proof. `docs/SDK.md`, `docs/ROADMAP.md`, `docs/Roadmaps/`, `docs/claude/`, `sdk/`, `examples/` and `tests/` are validated because tests or the SDK generator read them. If changes cannot be listed, everything runs.

## Checks

| Check | Runs when | Fails the PR |
| --- | --- | --- |
| `agent-check.py test typecheck` (includes SDK contract tests) | Any non-documentation change | Yes |
| Agent tool tests, CI script tests | Any non-documentation change | Yes |
| ESLint | Changed JS/TS files; the whole repo if lint config or manifests changed | Errors only |
| `npm run sdk` leaves `docs/claude/` unchanged | SDK sources changed | Yes |
| actionlint (pinned, checksum verified; ShellCheck off) | Workflow files changed | Yes |
| `tools/ios-diagnostics` tests | That folder changed | No |

Not included: `biome check .` (it already reports errors on `main`) and `expo install --check`. `npm run check` still runs both locally.

## Runner choice

`ubuntu-slim` (1 vCPU, 5 GB, 15-minute hard limit) is the default. The job limit is 12 minutes and the target is under 10. No check needs Docker or a privileged container.

Baseline on a 1-vCPU, 4 GB Linux x64 development container with Node 24, **not** a GitHub runner: `npm ci` 14 s (13 s with a warm cache), tests 17 s, typecheck 6 s, full ESLint 22 s, Python tests about 4 s. This shows the work fits one core; it does not predict hosted timings.

`ubuntu-24.04` and `ubuntu-24.04-arm` are manual options only. No speed or cost gain has been measured for either. While the repository is public, standard runners are not billed; the choice matters for cost only if it becomes private.

## Caching

Only npm downloads (`~/.npm`) are cached, never `node_modules`. The key is the lockfile hash with the app version removed, so a release bump keeps the cache. A PR can read caches saved by `main` or by itself, not by other PRs.

After merging, and after dependency changes reach `main`, run the workflow once by hand on `main` to seed the cache.

## Configuration

| Setting | Where |
| --- | --- |
| Runner for a manual run | **Actions > PR validation > Run workflow** |
| Default runner | Both `ubuntu-slim` fallbacks in the workflow |
| Check selection and paths | Constants at the top of `.github/scripts/pr-validate.py` |
| Timeouts, report retention (5 days) | The workflow |

Branch protection is not enabled by this change. To enforce validation, require the status check `PR validation` for `main`. Do not require AI review or diagnostic checks. Note that direct pushes to `main` would then be refused unless you allow yourself to bypass it.

A PR runs its own copy of the workflow and script, so review changes under `.github/` before trusting a green result.

## First-run verification

1. On the PR that adds this, confirm **PR validation** passes and its summary shows `ubuntu-slim`, a cache miss and each check's result.
2. Re-run the job: the cache should be an exact hit. Compare `npm ci` time and total duration with the first run.
3. Push two commits quickly and confirm the older run is cancelled.
4. Open a Markdown-only PR and confirm that install and checks are skipped.
5. After merging, run the workflow by hand on `main` once with `ubuntu-slim`. To compare runners, run the others too, at least three times each, and compare medians before changing the default.

Bark is not used here: a secret in a job that runs PR code could be read by that code. GitHub's own check notifications apply.
