# Plan: 0.55.11 — Roadmap 3 batch 7 (closes it)
Goal: permissions, manifest schema, compatibility.
Accept: scripts can read and ask for grants; too-new packages are refused; old packages unchanged.
1. [x] S27 — host.permissions.list/request; a manifest with `needs` can only ask for those.
2. [x] S28 — sdk/manifest.schema.json, manifest `requires`, compatibility policy.
3. [x] S29, S20 — legacy package regression tests; close Roadmap 3.
- Rejected adapters: host API 1 has removed or renamed nothing.
- Rejected a runtime deprecation system: nothing is deprecated yet; the policy covers it.
Next: Roadmap 2.
