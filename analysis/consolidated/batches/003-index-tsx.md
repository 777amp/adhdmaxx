# Batch 003: app/index.tsx

Review each reported issue against current source before fixing. Preserve unrelated behavior. Fix root causes, add regression tests, run checks, and update statuses.json. Return only changed files. Stop after this batch.

## F-f904fc1ddefbf9f00ad6 — P3 — After any update failure sets error, a later successful mutation updates lib via setLib but never clears error. The error banner can remain visible ev

Status: pending; origin: guru (model)
File: app/index.tsx · line: 161
Original: [JSON](../../guru/52261773204-1/findings.json)

**Unverified finding:**
After any update failure sets error, a later successful mutation updates lib via setLib but never clears error. The error banner can remain visible even though the retried or successful action has completed, until a focus refresh occurs.

**Suggested fix:**
Clear error in a shared setLib success path or in each mutation success callback.

## F-dbf0373384fbe9d24e1c — P3 — `HOME` is imported but never referenced, producing an ESLint warning and leaving a dead binding in the module import list.

Status: pending; origin: guru (model)
File: app/index.tsx · line: 19
Original: [JSON](../../guru/52261773204-1/findings.json)

**Unverified finding:**
`HOME` is imported but never referenced, producing an ESLint warning and leaving a dead binding in the module import list.

**Suggested fix:**
Remove `HOME` from the import list, or use it where the default workspace constant was intended.

## F-5bb04ba93a9407f68023 — P3 — The rename action verifies to.trim() but passes the original to to relabel, and it does not apply the 30-character cap used by newFolder. Surrounding 

Status: pending; origin: guru (model)
File: app/index.tsx · line: 259
Original: [JSON](../../guru/52261773204-1/findings.json)

**Unverified finding:**
The rename action verifies to.trim() but passes the original to to relabel, and it does not apply the 30-character cap used by newFolder. Surrounding whitespace and overly long folder names can be stored, producing folder names inconsistent with newly created ones.

**Suggested fix:**
Normalize once before relabeling, for example: const next = to.trim().slice(0, 30); if (next) relabel(name, next);

## F-fcf4bb6458ca2775d990 — P3 — The empty-list state checks only query, not active. When a tag chip is selected and no apps match, query is empty so the screen reports 'No mini-apps'

Status: pending; origin: guru (model)
File: app/index.tsx · line: 352-358
Original: [JSON](../../guru/52261773204-1/findings.json)

**Unverified finding:**
The empty-list state checks only query, not active. When a tag chip is selected and no apps match, query is empty so the screen reports 'No mini-apps' or the workspace hint and shows Add/Choose actions instead of 'No matches'.

**Suggested fix:**
Treat query || active as an active filter when choosing the empty-state icon, message, and action visibility.

