# Plan: 0.28.0 (F-12 renderer diagnostics; G-04 syntax highlighting). Applies on 0.27.0.
- [x] 1 name suggestions, warnings, Inspect UI, draw error boundary, oversized tree error
- [x] 2 colored editor
- [x] 3 Testing page, tests, docs, patch
Decisions:
- G-01 was already done, so "G1" was read as G-04.
- prismjs tokenizer; rejected: hand-written regexes, a WebView editor.
- files over 20,000 characters stay plain, to keep typing fast.
Next: G-05.
