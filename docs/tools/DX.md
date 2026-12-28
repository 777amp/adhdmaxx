# DX issue management — agent runbook

Audience: coding agents. Mandatory when implementing a batch, investigating a failure, or preparing a patch. Execute the relevant commands yourself; do not present them to the user as routine setup or issue-management work.

## Workflow

1. Read `docs/ISSUES.md` for the compact index. Run `issues open` and search for terms relevant to the task. Read individual records by ID only when relevant.
2. Establish baseline validation results before changing code.
3. When a problem occurs, search by symptom or root cause first. Update the matching record; create a new ID only for a distinct issue. Do not log every harmless retry or duplicate.
4. For an investigation task, select the requested issue ID, mark it investigating, reproduce it, inspect the related code and environment, and implement a narrowly scoped fix. Record evidence and prevention. Do not change unrelated roadmap scope.
5. Mark the issue resolved only after actual verification. Otherwise use fix-proposed or blocked and record the next required action. Reopen verified issues on recurrence.
6. Before delivering a batch, update issue records, regenerate the index, validate it, and include changed records and index in the patch. Escalate only genuine blockers or decisions requiring the user's authority.

## CLI contract

From repository root use `npx --no-install tsx tools/dx.ts issues <command>`. The CLI outputs JSON to stdout; errors use stderr and a nonzero exit status. No interactive input or TUI. Where dependencies are missing, run `npm ci --ignore-scripts` if appropriate for the task; use the standard project setup for native builds. Do not modify the Expo module format.

| Command | Agent action |
|---|---|
| `open` | Retrieve all outstanding metadata |
| `list --json` | Retrieve all metadata |
| `search QUERY` | Search metadata and bodies; return matching metadata |
| `show ID` | Retrieve full record |
| `new --stdin` | Create a record from a JSON object |
| `update ID --stdin` | Update metadata or entire Markdown body from JSON |
| `resolve ID --evidence TEXT` | Record verified resolution and history |
| `reopen ID` | Reopen resolved record, increment occurrences and preserve previous evidence |
| `lessons` | Retrieve verified prevention lessons |
| `stats` | Count by status |
| `index` | Regenerate index |
| `validate` | Check record validity and index consistency |
| `migrate --dry-run` / `migrate` | Preview/import supported legacy logs; not a routine batch command |

For writes, pipe a valid JSON object to stdin. New records require title; category and severity default to dx and medium. Set additional metadata as appropriate: affected_versions, tags, related, resolved_in. Read the existing record before supplying body, because body replaces the entire Markdown body, not a section. ID and created date are maintained by the tool.

## Record contract

- `docs/issues/ISSUE-XXXX.md`: canonical record; YAML frontmatter plus Markdown. Required metadata: id, title, status, category, severity, created, updated, verification, occurrences. Resolved records require nonempty evidence and verification: verified; other statuses require verification: pending.
- Body sections: Problem, Root cause, Reproduction, Solution, Prevention, Verification, History. State unknowns explicitly; preserve dated history and previous evidence. Record precise commands, environment/version, observed output, scope and next steps. Never include secrets or personal information.
- Statuses: open, investigating, fix-proposed, resolved, blocked. Only verified fixes are resolved. Do not treat imported historical claims as independent verification.
- `docs/ISSUES.md`: generated, tracked index. Never append raw issue details or edit manually. CLI mutations regenerate it automatically. After direct file edits or patch application, run index and validate.
- If CLI cannot run in an agent sandbox, preserve the YAML schema, existing IDs and history using direct Markdown edits. Update the index on a host with dependencies and report validation pending if unavailable.
- Before handing off a patch, run tests and typecheck on the applied source tree, free of temporary patch files. Package apply.mjs and files/ at archive root; extract externally and retain ZIP until checks pass.

## Recovery

Migration is already complete in ADHDMaxx. The original log lives at `docs/archive/ISSUES-legacy.md`; preserve it unchanged. Migration refuses unrecognized lines or existing records, and is a no-op after success. `DX_ROOT` selects an isolated test directory; normal invocation detects Git root. Writes use atomic file replacement and a directory lock. If a stale lock remains after a crash, confirm no writer is active before removing it. If a record write succeeds but index regeneration fails, fix the filesystem problem, regenerate and validate. The CLI records supplied evidence but does not run verification commands itself.
