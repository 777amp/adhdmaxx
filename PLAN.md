# Plan: 0.56.0 — S51a unsigned IPA workflow
1. [x] `.github/workflows/build-ios.yml`: manual, xcode-27, Debug, unsigned, IPA + build.txt, Bark on completion.
2. [ ] First successful run (`npm run check` first). Then S52: SideStore install, Metro over Tailscale.

Decisions: no Pods cache until build time is measured (rejected: caching blind).
Risk for S52: expo-notifications adds aps-environment, which a free Apple ID cannot sign.
