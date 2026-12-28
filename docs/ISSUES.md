# Issues log

## 2026-12-28, Roadmap 7 Phase B, 0.58.0 (S65a, S65b)
| Issue | Cause | Fix | Lesson |
|---|---|---|---|
| `biome check .` fails on the untouched 0.57.0 tree | `biome.json` is not formatted to Biome's own rules | Left as is (out of scope); checked `app src sdk tests modules` instead | Run a baseline before editing, so old failures aren't blamed on the patch |
| No `node_modules` in the upload | Source-only ZIP | `npm ci --ignore-scripts` | Install before the baseline run |
| Folders test failed (1 of 153) | It asserted capability version `"folders":1`; S65a raised it to 2 | Updated the assertion | Search tests for the version when bumping a capability |
| Biome format error in `src/core.ts` | Long method list written on two lines | `biome format --write` | Format edited files before checking |
| Patch ZIP send was interrupted | The send call was stopped mid-run | Sent again | Confirm delivery after an interruption |
| Long silence during the first batch | No progress note while reading code | Posted a short status | Say what is in progress at each batch start |

## Open risks
- Swift is not compiled (no Swift toolchain here); first compile is the S68-B IPA build or an earlier check.
- Jobs started by a called script are not cancelled when the screen closes.
