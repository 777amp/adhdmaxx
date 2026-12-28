## 0.63.12
Automated: npm test and typecheck passed in a scratch copy. Device: checks pending.

## 0.63.11
Automated: focused chunked-storage script passed on Node 22 (SQLite, with `@noble/hashes` stubbed); full npm test/typecheck not run (no dependencies in the sandbox). Device: checks pending.

## 0.63.10
Automated: changed TS/TSX parsed and folder-selection regression added; full npm test/typecheck not run because sandbox dependencies are incomplete. Device: checks pending.

## Device reports, iPhone on iOS 27.2.1
- 0.63.0: PASS share text from Notes; PASS share while closed.
- 0.63.2: PASS 6 MB app with 150 data files; PASS survives restart and export; PASS import and edit a 1 MB script. Jericho reported nothing notable about speed.
