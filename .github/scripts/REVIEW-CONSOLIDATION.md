# Consolidate analysis

Manual workflow only. Reads schema-version-1 findings from any `analysis/<tool>/findings.json` or numbered run directory. Excludes consolidated output and archives. Exact duplicate evidence retains all origins; findings are unverified and must be revalidated against current code. Old runs remain visible with source commit and completeness. Statuses remain keyed by finding ID.

Output is `analysis/consolidated/`. No findings or unchanged inputs skip without model calls. AI grouping is optional and bounded; deterministic grouping is used if grouping fails or exceeds 150 findings. The workflow sends one Bark notification at completion if configured.

See analysis/README.md for the input format.
