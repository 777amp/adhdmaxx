# Batch 024: src/compile.ts

Review each reported issue against current source before fixing. Preserve unrelated behavior. Fix root causes, add regression tests, run checks, and update statuses.json. Return only changed files. Stop after this batch.

## F-e3b426c9bf74facd537d — P2 — JSX is sniffed only for files whose basename is main.js/main.ts. A packaged .js dependency that contains JSX is compiled without the JSX transform, so

Status: pending; origin: guru (model)
File: src/compile.ts · line: 12
Original: [JSON](../../guru/52261773204-1/findings.json)

**Unverified finding:**
JSX is sniffed only for files whose basename is main.js/main.ts. A packaged .js dependency that contains JSX is compiled without the JSX transform, so Sucrase throws on JSX syntax; if that file has no import/export, it is returned untransformed and fails at runtime.

**Suggested fix:**
Detect JSX for every .js/.ts source, not only a main.* basename, or retry the transform with the jsx transform enabled on parse failure for all JS/TS files.

## F-4f25d265bf7fd9514a5c — P2 — The JSX tag-name pattern rejects hyphens, colons, and dollar signs. Valid JSX using custom elements such as <my-element></my-element> or namespaced ta

Status: pending; origin: guru (model)
File: src/compile.ts · line: 3
Original: [JSON](../../guru/52261773204-1/findings.json)

**Unverified finding:**
The JSX tag-name pattern rejects hyphens, colons, and dollar signs. Valid JSX using custom elements such as <my-element></my-element> or namespaced tags is not detected for main.js/main.ts entries, so compilation is attempted without the JSX transform and fails on valid input.

**Suggested fix:**
Allow '-', ':', and '$' in JSX tag names (for example [A-Za-z][\w.$:-]*) or make JSX compilation fall back to enabling the JSX transform on parse errors.

## F-98311bd06bc70cb0d9a1 — P2 — Packaged JavaScript files that compile.ts returns unchanged are never syntax-validated, unlike the entry file. For example compile('', {'bad.js': 'con

Status: pending; origin: guru (model)
File: src/compile.ts · line: 52
Original: [JSON](../../guru/52261773204-1/findings.json)

**Unverified finding:**
Packaged JavaScript files that compile.ts returns unchanged are never syntax-validated, unlike the entry file. For example compile('', {'bad.js': 'const = ;'}) succeeds and emits invalid CJS; the error only appears when the module is loaded.

**Suggested fix:**
When strip returns a JS/TS file unchanged, run the same check validation used for the main entry and include the file path in the thrown error.

