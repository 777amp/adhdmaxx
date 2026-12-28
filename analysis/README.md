# Codebase analysis

Guru and RepoLens publish normalized findings in their run folders. Other tools may add `analysis/<tool>/findings.json` with this format:

```json
{
  "schema_version": 1,
  "tool": "example",
  "commit": "reviewed Git commit",
  "complete": true,
  "findings": [
    {
      "file": "src/example.ts",
      "line": "12",
      "severity": "HIGH",
      "title": "Example finding",
      "description": "Evidence and potential impact",
      "fix": "Suggested correction",
      "kind": "model"
    }
  ]
}
```

Run **Consolidate analysis** manually to generate prioritized batches and preserve remediation statuses. All findings require verification; historical results may be stale. Do not include credentials or raw model state. No review runs automatically.
