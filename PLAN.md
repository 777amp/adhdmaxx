# Plan: 0.55.25 — review findings (P0/P1, qualifying P2, IPA blockers)
Goal: fix verified defects only. Per-finding verdicts: analysis/consolidated/statuses.json.

1. [x] CI: no writes through symlinks; non-object JSON no longer crashes. `.github/scripts/`
2. [x] Run screen: late grant and stale saved state stay with their own app. `app/run/[id].tsx`
3. [x] Launcher/editor: failed update keeps notifications; drafts reset on reload; error jump follows its file. `app/`
4. [x] A failed render keeps newer handlers; workspace import keeps emoji icons. `src/`
5. [x] IPA: `ios.bundleIdentifier` added (assumed io.github.777amp.adhdmaxx; change before the first install if unwanted).

Out of scope: IPA workflow (S51, needs approval); Android; References/ mockups.
Accept: npm test and typecheck pass; the Testing check passes on the phone.

Active roadmap: 6.
