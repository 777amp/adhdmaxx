# Batch 035: .github/workflows/repolens.yml

Review each reported issue against current source before fixing. Preserve unrelated behavior. Fix root causes, add regression tests, run checks, and update statuses.json. Return only changed files. Stop after this batch.

## F-c23e26c4317bef4f8d80 — P1 — Both checkout steps and the artifact upload step reference major tags that are not published (actions/checkout@v7 and actions/upload-artifact@v7). Git

Status: rejected; origin: guru (model)
File: .github/workflows/repolens.yml · line: 41-79
Original: [JSON](../../guru/52261773204-1/findings.json)

**Unverified finding:**
Both checkout steps and the artifact upload step reference major tags that are not published (actions/checkout@v7 and actions/upload-artifact@v7). GitHub Actions cannot resolve these actions, so the review and publish jobs fail before performing any work.

**Suggested fix:**
Pin checkout to a published major such as actions/checkout@v4 or v5 and upload-artifact to a supported major (for example actions/upload-artifact@v4, consistent with download-artifact@v4).

## F-c7ed5781e22faab5203d — P2 — The Bark notification sends a form-urlencoded POST to https://api.day.app/<device_key>. Bark's POST API is https://api.day.app/push and expects JSON i

Status: rejected; origin: guru (model)
File: .github/workflows/consolidate-reviews.yml · line: 122-129
Original: [JSON](../../guru/52261773204-1/findings.json)

**Unverified finding:**
The Bark notification sends a form-urlencoded POST to https://api.day.app/<device_key>. Bark's POST API is https://api.day.app/push and expects JSON including device_key; the request fails and the error is swallowed, so manual-run notifications are never delivered even though they are reported as unconfirmed.

**Suggested fix:**
POST a JSON body containing device_key, title, body, url, group, and ttl to https://api.day.app/push with Content-Type: application/json, or use the supported GET endpoint with the key and parameters in the path/query.

## F-77e87bb2c42c750b852e — P2 — The noArrayIndexKey rule is configured with the invalid severity value "[REDACTED]". Biome expects off, warn, error/info, or a rule options object, so

Status: rejected; origin: guru (model)
File: biome.json · line: 34
Original: [JSON](../../guru/52261773204-1/findings.json)

**Unverified finding:**
The noArrayIndexKey rule is configured with the invalid severity value "[REDACTED]". Biome expects off, warn, error/info, or a rule options object, so configuration validation or linting fails.

**Suggested fix:**
Replace the value with a valid Biome rule level such as "off", "warn", or "error", or an object containing a valid level.

