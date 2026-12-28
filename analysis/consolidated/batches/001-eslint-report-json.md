# Batch 001: eslint-report.json

Review each reported issue against current source before fixing. Preserve unrelated behavior. Fix root causes, add regression tests, run checks, and update statuses.json. Return only changed files. Stop after this batch.

## F-a35868f6200f424149c9 — P2 — The test 'a running app has no chrome unless chosen, revealed or broken' asserts that a broken app with dev tools enabled has exit:false, while two li

Status: rejected; origin: guru (model)
File: eslint-report.json · line: 1443-1449
Original: [JSON](../../guru/52261773204-1/findings.json)

**Unverified finding:**
The test 'a running app has no chrome unless chosen, revealed or broken' asserts that a broken app with dev tools enabled has exit:false, while two lines later it asserts that a broken app alone has exit:true. Since `dev` only adds the tools bar in the other cases, the expected result for { dev: true, broken: true } contradicts the stated rule that a broken app shows chrome (including the exit control). Either the assertion at line 1446 will fail against an implementation that keys `exit` off `broken`, or the host really suppresses the exit affordance for a crashed app whenever developer tools are open, leaving the user with no way out of a broken app in dev mode.

**Suggested fix:**
Make the expectation consistent with the rule and the `runChrome({ broken: true }).exit` assertion: expect `{ header: true, tools: true, exit: true }` for `{ dev: true, broken: true }`. If dev tools are deliberately supposed to take over the exit affordance, then document that rule in the test title and assert it explicitly (e.g. add a `{ dev: true, broken: true }` case next to a header-only case) instead of contradicting the broken-app-only expectation.

## F-8ce194cc39826008d66b — P3 — In the runPage VM harness, window is created as a separate property of the VM global context instead of being the global object, despite the comment s

Status: pending; origin: guru (model)
File: eslint-report.json · line: 1039
Original: [JSON](../../guru/52261773204-1/findings.json)

**Unverified finding:**
In the runPage VM harness, window is created as a separate property of the VM global context instead of being the global object, despite the comment stating that a browser window is the global object. Only setInterval is copied onto window, so page scripts that access window.document/window.setTimeout or rely on global var/function bindings becoming window properties behave differently from a browser.

**Suggested fix:**
Make the VM context itself the window object, e.g. build a single context with ReactNativeWebView, document, setInterval and then set context.window = context, or run the script with vm.createContext(window) after attaching document/setInterval to window.

## F-ce2db08669d897f5b614 — P3 — This test asserts that a TypeError thrown inside required module x.js has line undefined, while the suite separately requires runtime errors to report

Status: pending; origin: guru (model)
File: eslint-report.json · line: 1039
Original: [JSON](../../guru/52261773204-1/findings.json)

**Unverified finding:**
This test asserts that a TypeError thrown inside required module x.js has line undefined, while the suite separately requires runtime errors to report the mini-app source line. The assertion enforces loss of line information for imported modules and would fail if the loader were fixed to report the correct line.

**Suggested fix:**
Have the module loader preserve line numbers for required modules and assert the actual line number (line 1 for null.y in x.js), e.g. ['TypeError', 'x.js', 1].

