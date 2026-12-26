# Plan: 0.29.0 (G-05 line numbers and indent; G-06 undo/redo; G-07 search and replace). Applies on 0.28.0.
- [x] 1 editor rules and tests
- [x] 2 editor view, bottom bar, screen wiring
- [x] 3 Testing page, docs, patch
Decisions:
- lines scroll sideways so numbers stay aligned; rejected: measuring wrapped lines.
- own undo history per file, kept while the editor is open; rejected: relying on iOS undo (lost when colors redraw).
- search is literal and ignores case; rejected: regular expressions.
Next: G-08.
