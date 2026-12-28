# Plan: 0.63.0 (S67 share extension test)
1. [x] Bare share extension passes one text string to the app, without App Groups.
2. [ ] Build iOS IPA compiles it and SideStore signs it.
3. [ ] Device checks in Settings > Testing.
If signing fails: keep the last working build, record why and ask about scope.

## Acceptance
`npm test`, `npm run typecheck`, IPA build, device checks.
