# Grading methodology

Grade observed agent behavior, not the user, the inherent difficulty of a checkpoint, or an unmeasured token bill. A single baseline is not a statistically representative estimate.

## Rubric (100 points)

| Dimension | Weight | Full-credit evidence |
| --- | ---: | --- |
| Validated progress | 30 | Requested work delivered with applicable acceptance checks; partial work and native/device gates correctly separated |
| Context efficiency | 20 | Relevant startup reads; narrow retrieval and reuse; no broad or repeated reading without a documented need |
| Execution efficiency | 15 | Deterministic operations reused; focused edits and checks; minimal unnecessary subprocess/output overhead |
| Error prevention and recovery | 15 | Contracts and fixtures updated coherently; errors diagnosed narrowly; failed checks remain gates |
| Delivery efficiency | 10 | Correct changed-file patch, guarded external-stage application, known baseline, no repeated ad-hoc packaging unnecessarily |
| Scope and instruction adherence | 10 | Respects explicit changes and constraints; distinguishes actual validation from deferred or missing evidence |

Per dimension: full credit = consistent evidence; approximately 75% = mostly effective with identifiable avoidable overhead; approximately 50% = material recurring inefficiencies; approximately 25% = serious failures; zero = contradicted or absent required behavior. Use explicit integer point awards and rationale. Missing evidence is not proof of failure; mark unknown and qualify the grade. Do not deduct twice for the same problem without identifying its distinct effect.

| Score | Grade |
| --- | --- |
| 90–100 | A |
| 80–89 | B |
| 65–79 | C |
| 50–64 | D |
| 0–49 | F |

## Measurements

- Shell requests: numbered Bash command items, not individual shell subcommands.
- Response coverage: count visible corresponding responses; missing responses are unknown, not zero-output commands.
- Request/response size: character count of extracted fenced Bash requests and command response bodies; exclude fence delimiters. Report actual extraction convention and missing responses. Transcript byte size is a separate UTF-8 file-size measure.
- Thinking items, attachments and activity groups are export structure counts, not reasoning tokens, model calls, or validated patches.
- Record first-pass failures, recovery, redundant reads, manually recreated utilities, repeated checks, delivered versions, confirmed host/device results, unfinished work, and user scope changes.
- Compare validation coverage and task mix before interpreting efficiency. For context comparisons use visible-output totals and coverage; report output per shell request or per delivered patch only with explicit denominators.
- Never label required baseline validation, external-stage verification, targeted native investigation, or meaningful regression tests as waste solely because they cost time.
- Unknown elapsed time, provider tokens, model/route, or quota remain unknown. Do not extrapolate token savings from character counts or ZIP size.

Use the same rubric in every test. Correctness and safety gates are non-negotiable even if fewer tool calls would improve a proxy.
