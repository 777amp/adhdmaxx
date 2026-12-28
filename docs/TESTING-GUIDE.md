# Device testing and feedback contract

- Update Settings > Testing with relevant numbered device tests, expected results and buttons that generate required test resources.
- Device tests must not require hand-typed code or a computer.
- Test packages must have unique versioned names and stable identifiers.
- Never request a test without exact execution steps and expected results.
- Runnable checks have a `judge`: results are recorded from Run and need no manual marking.
- Add automated regression tests for changed behavior.
- Record automated and physical-device validation separately.
- Settings > Testing shows only the current patch's checks. A patch with nothing to test ships `CHECKS = []`; never carry old checks over.
- What’s New is its own sheet without boilerplate footer text; it links to Tests only when a check is `vital`.
- Device behavior is assumed fine unless the user reports it broken. Ask for the exact information needed instead of holding work back.
