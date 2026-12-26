# Plan: 0.26.0 (F-08 buttons, menus, sheets; F-10 reactive state and events). Applies on 0.25.0.
- [x] 1 F-08 button, menu, sheet components
- [x] 2 F-10 onPress/onClose handlers, host.ui.mount(state, view)
- [x] 3 tap on empty page space closes the keyboard
- [x] 4 Testing page, tests, types, docs, patch
Decisions:
- handlers stay in the guest; native only returns an opaque id. rejected: sending code to the host.
- ids never repeat; the previous render's ids still work, so a fast second tap is not lost.
- state is changed with set(patch); rejected: Proxy tracking (hidden behavior).
- sheets need onClose and can always be swiped away, so a broken handler cannot trap the user.
Changes: guest bridge, schema, render, runner, types, reference, Testing, tests. Next: F-09, F-11.
