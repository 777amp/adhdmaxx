# DX Issue Manager

Location: `tools/dx.ts`. Run commands from the repository root.

## Setup

```bash
npm install -D ink react yaml tsx
```

## Human interface (TUI)

```bash
npx tsx tools/dx.ts
```

| Key | Action |
|---|---|
| Up / Down | Select issue |
| Enter | Toggle issue details |
| Esc | Close details or cancel input |
| N | Create issue |
| R | Resolve with verification evidence |
| O | Reopen issue |
| F | Toggle unresolved filter |
| I | Regenerate index |
| V | Validate records |
| Q | Quit |

## AI interface (CLI)

```bash
npx tsx tools/dx.ts issues list --json
npx tsx tools/dx.ts issues open
npx tsx tools/dx.ts issues show ISSUE-0001
npx tsx tools/dx.ts issues search typescript
npx tsx tools/dx.ts issues stats
npx tsx tools/dx.ts issues lessons
npx tsx tools/dx.ts issues validate
npx tsx tools/dx.ts issues index
```

CLI results are JSON; errors go to stderr with a nonzero exit code.

### Create

```bash
printf '%s\n' '{"title":"Patch validation failure","category":"dx","severity":"medium"}' | npx tsx tools/dx.ts issues new --stdin
```

### Update

```bash
printf '%s\n' '{"status":"investigating"}' | npx tsx tools/dx.ts issues update ISSUE-0001 --stdin
```

The optional `body` field replaces the entire Markdown body. Read the existing issue first to preserve its history.

### Resolve or reopen

```bash
npx tsx tools/dx.ts issues resolve ISSUE-0001 --evidence "npm test and npm run typecheck passed"
npx tsx tools/dx.ts issues reopen ISSUE-0001
```

Only supply evidence for checks actually performed. Reopening increments the occurrence count.

## Storage

- `docs/issues/ISSUE-XXXX.md`: individual records with YAML frontmatter and Markdown body.
- `docs/ISSUES.md`: generated index; regenerate explicitly after changes.
- `DX_ROOT`: optional environment variable overriding the Git repository root.

Statuses: `open`, `investigating`, `fix-proposed`, `resolved`, `blocked`.

## Existing issue log

Automatic migration is not implemented. Preserve the existing `docs/ISSUES.md`, transfer its entries into individual records, verify that no information was lost, and archive the original before running `issues index`. The tool refuses to overwrite a nonempty index without its generated marker.

## Agent workflow

1. List unresolved issues and search for relevant historical failures before editing.
2. Update an existing issue rather than duplicating it; create a record for genuinely new failures.
3. Document the problem, root cause, reproduction, solution, prevention, verification and history.
4. Resolve only after verification; leave unverified fixes as `fix-proposed`.
5. Validate records and regenerate the index before committing.

## Current limitations

The TUI does not implement full editing or text search; use CLI update/search or edit Markdown directly. The tool records supplied verification evidence but does not run tests itself. Runtime integration has not been verified. If a stale `docs/issues/.dx-lock` remains after a crash, remove it only after confirming no writer is active.
