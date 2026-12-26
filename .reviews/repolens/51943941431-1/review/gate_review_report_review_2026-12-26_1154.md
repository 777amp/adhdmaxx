# Gate review report — source — 2026-12-26 11:54 UTC

**Mode:** `review`
**Project:** `source`
**Path:** `/home/runner/work/_temp/codebase-repolens-51943941431-1/source`
**Source:** `Local git · master 50ab5312508c (dirty)`
**RepoLens:** `1.3.1`
**Generated:** 2026-12-26 11:54 UTC
**Duration:** 3m 22s (202s)
**Deterministic gate:** passed (0 critical or high items).
**Checklist coverage:** 100%. 52/52 answered or out of scope (0 not answered). This is the share of checklist items answered or out of scope. It is not a safety score and it is not a decision to commit or push.

**Two-Lane:** Fast Brain: 71 file(s) in 0.1s · Slow Brain: 71 file(s) in 202.3s · 3m 22s (202s) · Release gate passed


## Gate verdict

**Gate passed — 0 blockers (23 confirmed items, 14 AI review notes).**

### For everyone

**Has issues. Confirmed items need a fix before calling this code good. The notes are a reading list. They do not hold the release.**

### For leadership

Scanners and Fast Brain confirmed 2 items in P2 Reliability and 21 in P3 Architecture. The model wrote 3 review notes on P1 Security, 4 review notes on P2 Reliability, and 7 review notes on P3 Architecture for a person to read. Scanners and Fast Brain confirmed no critical or high item. Review completeness is 100%. That number is the share of checklist items answered or out of scope.

### For product

| Area | Confirmed | Review notes | Next step |
|------|----------:|-------------:|-----------|
| P1 Security | 0 | 3 | Read the notes. They do not hold the release. |
| P2 Reliability | 2 | 4 | Fix the confirmed items and read the notes |
| P3 Architecture | 21 | 7 | Fix the confirmed items and read the notes |

### For architects

Security, Reliability, and Architecture below are the P1, P2, and P3 sections.

### For developers

Each item below names the file, the line, how serious it is, whether it is confirmed or a review note, and the recommended change.

Confirmed: 2 Medium · 21 Low. Review notes, ranked by the model: 2 High · 5 Medium · 7 Low.


## Gate and AI audit

**Scanner gate: no critical or high**

- Fast Brain Critical/High 0

**AI DEEP AUDIT: 68%**

- Security 68% · Reliability 72% · Architecture 74%

_The gate uses scanners and Fast Brain only. The AI audit is scored separately and never changes the gate verdict._

## Metrics

**Gate confidence** is the lowest band score. Each band already drops for its own unanswered checklist items and for a critical or high finding in that band. It is not a safety score and it is not a decision to commit or push. Band audits score checklist honesty per P1/`sec.*`, P2/`rel.*`, and P3/`arch.*`.

| Metric | Value | Meaning |
|--------|-------|---------|
| Gate confidence | 68% | Lowest band. A missed checklist id lowers that band once. [Why](#why-a-score-is-low) · [Checklist](#checklist) |
| Duration | 3m 22s | Wall-clock time for this review |
| Fast Brain files | 71 | Inventory used for whole-tree heuristics (Phase 6.11 Two-Lane) |
| LLM pack files | 71 | Files sent to the model, capped at 200 by default, not the whole tree. 0 if bypassed or scanners-only |
| Fast Brain time | 0.1s | Wall time for whole-tree heuristics |
| Slow Brain time | 3m 22s | Wall time for LLM / deep analysis. The pass rows below are the split. |
| P1 Security time | 1m 24s before the first word · 3.8s writing | This activity on its own. Do not add it into another row. |
| P2 Reliability time | 43.1s before the first word · 4.2s writing | This activity on its own. Do not add it into another row. |
| P3 Architecture time | 1m 1s before the first word · 6.7s writing | This activity on its own. Do not add it into another row. |
| Security audit confidence | 68% | Security checklist plus Critical/High security findings. [Why](#why-a-score-is-low) |
| Reliability audit confidence | 72% | Reliability checklist plus Critical/High reliability findings. [Why](#why-a-score-is-low) |
| Architecture audit confidence | 74% | Architecture checklist plus Critical/High architecture findings. [Why](#why-a-score-is-low) |
| Checklist | (below) | [Checklist](#checklist): answered, does not apply, or not answered |

### How these % are calculated

- **Gate** is the lowest band. A missed checklist id lowers that band once.
- **Security, reliability, and architecture** drop when that band has a missed checklist id or a Critical/High finding.
- Medium and Low findings do not change these percentages.
- Each unanswered question is explained under [Checklist](#checklist).
- Full arithmetic: RepoLens `docs/faq.md` → *What do report metrics mean?*

### Why a score is low

Shown when a band or the gate is under 70%. Medium and Low findings do not change these percentages. Each unanswered question is explained under [Checklist](#checklist).

- Security audit 68%: no missed checklist ids and no Critical/High findings in this band, so the pass base was already under 70%.
- Gate 68% matches the lowest band, security.

## Finding fields

- **Priority:** Security (P1) · Reliability (P2) · Architecture (P3).
- **Kind:** Confirmed, measured by a scanner or Fast Brain. Review note, written by the model until a person checks it.
- **Fingerprint:** identity of the issue across runs — **prefer this** for `repolens explain` and for ignore / `feedback down`.
- **Occurrence:** this appearance in *this* report only (also accepted by `explain`; changes every run).
- **Source:** `scanner` · `heuristic` (Fast Brain) · `llm`.
- **Location:** verified → SARIF-eligible; unverified → Markdown/JSON only.

Full glossary: RepoLens `docs/faq.md` → *What do finding fields mean?*

## P1 — Security

Security is what can fail the release gate. A confirmed item was measured by a scanner or Fast Brain. A review note was written by the model.

### [P1] [LOW] Unknown secrets methods fall through to the write path
- **Kind:** Review note
- **Priority:** P1 (Security)
- **File:** `src/secrets.ts`
- **Line:** 20
- **Category:** sec.input_validation
- **Fingerprint:** `d0bcb885-d5dd-58f1-99c5-47beda303105` (prefer for `explain` / ignore)
- **Occurrence:** `3c52f6f0-c74b-448a-aaaf-70bb046256e2` (this report only; also works with `explain`)
- **Source:** llm
- **Location:** unverified — omitted from SARIF (provide a resolvable `anchorQuote` or use scanner evidence)
- **Explanation:** `secretCall` in src/secrets.ts handles `secrets.get` and `secrets.remove` explicitly, but every other method string continues into the write logic below. There is no explicit check for `secrets.set`, so a mistyped or crafted `secrets.*` name performs set behaviour provided the value is text of at most 1000 characters and the count cap allows it. The mutating component therefore depends entirely on its caller never passing an unrecognised method.
- **Impact:** If dispatch is prefix-based (the test host mirror routes any method starting with `secrets.` into secretCall) or a future caller forwards guest-supplied method names without an allowlist, a guest can trigger writes under names the SDK never promised. Writes remain scoped to the calling app's own vault and the caps still apply, so this is a hardening defect rather than a proven cross-app escape.
- **Recommended fix:** Handle `secrets.set` explicitly and throw for any other method after the get and remove branches. This follows single responsibility because secretCall is the component that mutates the vault, so it should enforce its own operation contract rather than trusting every caller to do so. The project can decline this guard and instead document and test a strict bridge allowlist as the sole enforcement point, accepting the duplicated-contract risk if callers change.
- **Fix timing:** before launch
- **CWE:** CWE-20
- **Code example:**

```
if (method === 'secrets.set') {
  if (typeof value !== 'string' || value.length > 1000) throw new Error('A secret is text of at most 1000 characters');
  if (others.length >= 20) throw new Error('Too many secrets (limit 20)');
  await vault.saveNames(app, [...others, name]);
  await vault.set(key(app, name), value);
  return null;
}
throw new Error('Unknown secrets method');
```

### [P1] [LOW] Concurrent secret writes can lose index entries and orphan vault values
- **Kind:** Review note
- **Priority:** P1 (Security)
- **File:** `src/secrets.ts`
- **Line:** 14
- **Category:** sec.data_exposure
- **Fingerprint:** `0e04a694-d301-541c-b934-e61b9fe134d1` (prefer for `explain` / ignore)
- **Occurrence:** `488247b4-3717-47a9-ae5b-86a9b9fd0ea6` (this report only; also works with `explain`)
- **Source:** llm
- **Location:** unverified — omitted from SARIF (provide a resolvable `anchorQuote` or use scanner evidence)
- **Explanation:** secretCall reads the name index with `vault.names(app)`, filters it, then later writes it back with `vault.saveNames(app, [...others, name])`, with awaits in between. Two concurrent calls for different names can therefore act on the same snapshot: each writes its own value under `secret.<app>.<name>`, but the later index save overwrites the earlier name's addition. clearSecrets enumerates only the index, so an orphaned value is invisible to cleanup even though the delete confirmations tell the user stored data is deleted too.
- **Impact:** A credential that survived in the keychain after app deletion could become readable again if an app with the same id is reinstalled and the user re-grants the secrets permission. The index loss is silent, so normal use gives no sign that cleanup will miss a value.
- **Recommended fix:** Serialise secretCall operations per app inside the module so the read-modify-write of the index cannot interleave. Single responsibility applies because secretCall owns index consistency; placing serialisation in the one mutating component protects every current and future caller, whereas relying on each caller to avoid concurrency spreads an invariant the callers do not own. The project can decline this and guarantee serial bridge dispatch in the host instead, provided that guarantee is documented in the SDK contract and covered by a concurrent-calls test.
- **Fix timing:** if time permits
- **CWE:** CWE-362

### [P1] [LOW] Import gate trusts picker metadata, treating a missing size as zero
- **Kind:** Review note
- **Priority:** P1 (Security)
- **File:** `app/edit/[id].tsx`
- **Line:** 86
- **Category:** sec.upload_path
- **Fingerprint:** `aa0dd212-d7e4-5627-a33b-ff56416f356f` (prefer for `explain` / ignore)
- **Occurrence:** `58b9339e-fd41-485e-a1af-0309d657b7ad` (this report only; also works with `explain`)
- **Source:** llm
- **Location:** unverified — omitted from SARIF (provide a resolvable `anchorQuote` or use scanner evidence)
- **Explanation:** importAsset in app/edit/[id].tsx rejects picked files only when `(file.size ?? 0) > ZIP_MAX`, then reads the whole file with `new File(file.uri).bytes()` before readAsset or inspect apply their content limits. When the picker reports no size, the gate therefore passes regardless of the real length, and the full bytes are loaded into memory first. The same `?? 0` pattern appears in the import flows in app/index.tsx.
- **Impact:** A very large file presented as a mini-app package can be loaded entirely into memory and crash the host before a limit error is shown to the user. Downstream parsing limits still apply, so the realistic outcome is a local denial of service on import rather than data access.
- **Recommended fix:** Keep the picker check as an early hint, but also check `bytes.length` against ZIP_MAX immediately after reading and before calling readAsset or inspect. KISS applies because checking the authoritative length at the point of use is simpler than maintaining two gates that can disagree, and it puts the enforcement where the bytes actually exist. The project can decline this if it treats picker-reported sizes as reliable on its target iOS versions and documents that assumption beside the check.
- **Fix timing:** before launch
- **CWE:** CWE-400
- **Code example:**

```
const bytes = await new File(file.uri).bytes();
if (bytes.length > ZIP_MAX) throw new Error('File is too large (limit 1 MB)');
const asset = readAsset(file.name, bytes);
```

## P2 — Bugs, reliability, performance

Reliability is bugs, failures, and performance. On a review note, Critical, High, Medium, and Low are the model's ranking until a person checks it.

### [P2] [MEDIUM] Mega-file: tests/core.test.ts has 852 lines
- **Kind:** Confirmed
- **Priority:** P2 (Reliability)
- **File:** `tests/core.test.ts`
- **Line:** 1
- **Category:** heuristic.mega_file
- **Fingerprint:** `f6a9672e-b883-59f2-b267-6580997f366d` (prefer for `explain` / ignore)
- **Occurrence:** `8afab0a2-3baf-47cf-90a4-c1708cb41203` (this report only; also works with `explain`)
- **Source:** heuristic
- **Location:** unverified — omitted from SARIF (provide a resolvable `anchorQuote` or use scanner evidence)
- **Explanation:** This file is 852 lines (threshold 500). Large files are harder to review, test, and refactor safely.
- **Impact:** _n/a_
- **Recommended fix:** Single responsibility: a file this long is often more than one job. Separating those jobs is one option, if it matches how this package is organized.
- **Fix timing:** before launch
- **Clustered:** 2 near-duplicate finding(s) collapsed

### [P2] [MEDIUM] Swallowed exception without a traceback
- **Kind:** Confirmed
- **Priority:** P2 (Reliability)
- **File:** `src/core.ts`
- **Line:** 144
- **Category:** heuristic.swallowed_exception
- **Fingerprint:** `1475f498-133e-5b28-9308-4650bf193e07` (prefer for `explain` / ignore)
- **Occurrence:** `1ed04faa-6f68-45ec-857a-002e14e90daf` (this report only; also works with `explain`)
- **Source:** heuristic
- **Location:** unverified — omitted from SARIF (provide a resolvable `anchorQuote` or use scanner evidence)
- **Explanation:** src/core.ts:144 catches an exception and neither re-raises it nor logs it with logger.exception or exc_info=True.
- **Impact:** _n/a_
- **Recommended fix:** Call logger.exception(...) or log with exc_info=True, or re-raise.
- **Fix timing:** before launch

### [P2] [HIGH] Concurrent secret writes can lose names-index entries and orphan secrets
- **Kind:** Review note
- **Priority:** P2 (Reliability)
- **File:** `src/secrets.ts`
- **Line:** 23
- **Category:** rel.concurrency
- **Fingerprint:** `bcfb42d2-4113-59f4-a739-00a01b33e160` (prefer for `explain` / ignore)
- **Occurrence:** `0018afeb-f193-4807-82cb-198327b5d578` (this report only; also works with `explain`)
- **Source:** llm
- **Location:** unverified — omitted from SARIF (provide a resolvable `anchorQuote` or use scanner evidence)
- **Explanation:** secretCall reads the names index at line 14, derives others, then writes saveNames([...others, name]) at line 23 before vault.set at line 24. That read-modify-write is not serialised per app. If the guest issues parallel secrets.set calls, both can snapshot the same others list and the later saveNames overwrites the earlier name. The names index is the only enumeration mechanism because the keychain cannot list keys, and clearSecrets relies on it, so the overwritten secret value can remain in the vault after cleanup and the 20-secret limit can also be bypassed.
- **Impact:** Secrets can be orphaned in the keychain after app deletion or clearSecrets, secret counts become unreliable, and the vault can exceed its intended limit without any error being reported.
- **Recommended fix:** Serialise per-app secret mutations through a single per-app queue owned by secretCall and clearSecrets so names read-modify-write operations are atomic within the host; this is single responsibility because the vault layer owns index consistency rather than each caller. The project can decline the queue only if the bridge is proven and documented to dispatch host calls strictly serially.
- **Fix timing:** immediately
- **Code example:**

```
await Promise.all([
  host.secrets.set('a', '1'),
  host.secrets.set('b', '2'),
]);
// Both calls read names=[] above; the second saveNames overwrites the first name.
```

### [P2] [HIGH] Editor save overwrites the persisted app with a stale render-time snapshot
- **Kind:** Review note
- **Priority:** P2 (Reliability)
- **File:** `app/edit/[id].tsx`
- **Line:** 58
- **Category:** rel.concurrency
- **Fingerprint:** `cd91797f-87ca-5efe-b56b-1a90b4eb76aa` (prefer for `explain` / ignore)
- **Occurrence:** `5d5e043e-37be-4b55-b8fd-de12ff8710c3` (this report only; also works with `explain`)
- **Source:** llm
- **Location:** unverified — omitted from SARIF (provide a resolvable `anchorQuote` or use scanner evidence)
- **Explanation:** save builds next from the app captured during render and the store update mapper discards the latest persisted app a, substituting the whole next object. The screen loads app only when id changes, while permissions, rollback, install updates, or an earlier in-flight save can change the persisted app afterwards. Other call sites such as pin and revoke derive the new app from the mapper argument a, but the editor does not, so a later keystroke can silently resurrect revoked values or revert updated code and settings.
- **Impact:** User edits can cause silent data loss, resurrect revoked permissions, or undo a package update or rollback, with no error shown because the stale overwrite is treated as a successful save.
- **Recommended fix:** Apply patches inside the store update against the latest persisted app by spreading the current mapper value a with the patch, mirroring the revoke and pin patterns elsewhere; this is single responsibility because the store update owns the current snapshot. The project can decline a broader store redesign, but keeping the local setApp optimistic update while changing the mapper is the smallest safe option.
- **Fix timing:** before launch
- **Code example:**

```
const next = { ...app, ...patch };
update((l) => ({ ...l, apps: l.apps.map((a) => (a.id === id ? next : a)) }));
// The latest persisted a is discarded in favour of the render-time snapshot next.
```

### [P2] [MEDIUM] Failed notification cancellation after revoke has no retry path
- **Kind:** Review note
- **Priority:** P2 (Reliability)
- **File:** `app/permissions.tsx`
- **Line:** 19
- **Category:** rel.error_recovery
- **Fingerprint:** `89572411-dbc6-568e-bb87-7144f349161a` (prefer for `explain` / ignore)
- **Occurrence:** `56876863-b4db-474e-8e28-ff3d8646667f` (this report only; also works with `explain`)
- **Source:** llm
- **Location:** unverified — omitted from SARIF (provide a resolvable `anchorQuote` or use scanner evidence)
- **Explanation:** take persists the revocation and calls setApps(next.apps) before awaiting clearNotifications. If cancellation fails, the catch in the button handler only shows an error. The permission is already revoked, so granted(app) no longer renders the notify row or Revoke all action for that app, removing the only visible way to retry cancellation from this screen. The error also reads as though the revoke failed when it actually succeeded.
- **Impact:** Already scheduled notifications may still fire after the user revoked notification permission, and the user has no in-app retry for clearing them from the Permissions screen.
- **Recommended fix:** Treat revocation and notification cancellation as a two-step operation with a recoverable failure state and a retry that re-runs clearNotifications for the app id even after notify has been revoked; this keeps recovery in take, the single-responsibility owner of revocation side effects. The project can decline the extra retry UI if stale scheduled notifications are an accepted trade-off, but that acceptance should be explicit.
- **Fix timing:** before launch
- **Code example:**

```
const next = await update((l) => ({ ...l, apps: l.apps.map((a) => (a.id === id ? revoke(a, keys) : a)) }));
setApps(next.apps);
if (keys.includes('notify')) await clearNotifications(notifier, id); // throws here
// Revoke already persisted and the notify row is gone, so there is no retry.
```

### [P2] [MEDIUM] Stale tags and hosts buffers shadow imported app settings after same-app update
- **Kind:** Review note
- **Priority:** P2 (Reliability)
- **File:** `app/edit/[id].tsx`
- **Line:** 96
- **Category:** rel.edge_cases
- **Fingerprint:** `c40f79e5-8285-557e-817e-304154898dd4` (prefer for `explain` / ignore)
- **Occurrence:** `ab590c28-8b28-49f4-95cd-53f459b0e25b` (this report only; also works with `explain`)
- **Source:** llm
- **Location:** unverified — omitted from SARIF (provide a resolvable `anchorQuote` or use scanner evidence)
- **Explanation:** The tags and hosts fields display local buffers first via tags ?? app.tags and hosts ?? app.hosts. In the same-app import path the code calls setApp(done.app) and clears only the version buffer with setVersion(undefined), leaving any tags or hosts text typed before import in place. Those buffers continue to shadow the imported values. The next keystroke then saves text derived from the stale buffer, using split and trim for tags or parseHosts for hosts, so imported organisation and network settings can be overwritten.
- **Impact:** After importing an updated package, the editor can display pre-import tags and hosts as if they were current and the next edit can silently revert the update to those older values.
- **Recommended fix:** Reset the tags and hosts buffers alongside version whenever setApp(done.app) is used for an imported update, and clear them when the edited id changes; this KISS approach keeps the persisted app as the single source of truth for field display. The project can decline the resets if preserving in-progress text is preferred, but imported values should then be merged explicitly rather than shadowed.
- **Fix timing:** before launch
- **Code example:**

```
setApp(done.app); setVersion(undefined); setOpen(ENTRY);
// tags and hosts buffers are not cleared and still shadow done.app.tags / done.app.hosts via ??
```

## P3 — Architecture & quality

Architecture is structure and quality. A long function or a similar Fast Brain measurement is a confirmed item.

### [P3] [LOW] Missing Dependabot / CodeQL for dependency ecosystem
- **Kind:** Confirmed
- **Priority:** P3 (Architecture)
- **File:** `package.json`
- **Line:** 1
- **Category:** heuristic.ci_gaps
- **Fingerprint:** `897c84b3-dfe1-5ee4-a533-229f9cb5827a` (prefer for `explain` / ignore)
- **Occurrence:** `b04e6ac0-f984-4088-aee1-fc77aacafd8e` (this report only; also works with `explain`)
- **Source:** heuristic
- **Location:** unverified — omitted from SARIF (provide a resolvable `anchorQuote` or use scanner evidence)
- **Explanation:** Package manifest(s) present (e.g. package.json) but Dependabot and CodeQL automation was not found under .github/.
- **Impact:** _n/a_
- **Recommended fix:** Add `.github/dependabot.yml` and a CodeQL (or equivalent SCA/SAST) workflow so dependency and code alerts run continuously.
- **Fix timing:** if time permits

### [P3] [LOW] Missing code standards or linter configuration for Javascript/typescript
- **Kind:** Confirmed
- **Priority:** P3 (Architecture)
- **File:** `app/permissions.tsx`
- **Line:** 1
- **Category:** heuristic.standards_gaps
- **Fingerprint:** `5cc93151-6cb9-5058-a13b-dc14a9a14df7` (prefer for `explain` / ignore)
- **Occurrence:** `45984768-2d1b-48f6-8776-b2cec0baa70c` (this report only; also works with `explain`)
- **Source:** heuristic
- **Location:** unverified — omitted from SARIF (provide a resolvable `anchorQuote` or use scanner evidence)
- **Explanation:** 48 javascript/typescript files found (e.g. app/permissions.tsx) but no automated linter/formatter configuration (ESLint / Biome / Prettier) was detected.
- **Impact:** _n/a_
- **Recommended fix:** Add automated standards configuration (e.g. ESLint / Biome / Prettier) to maintain consistent formatting and prevent styling debates in code reviews.
- **Fix timing:** if time permits

### [P3] [LOW] Eager string formatting in log call
- **Kind:** Confirmed
- **Priority:** P3 (Architecture)
- **File:** `src/store.ts`
- **Line:** 21
- **Category:** heuristic.logging_eager
- **Fingerprint:** `22d21d13-2b75-526b-aa38-c078955f982a` (prefer for `explain` / ignore)
- **Occurrence:** `6734812a-c575-43ed-b818-fa6957cc0818` (this report only; also works with `explain`)
- **Source:** heuristic
- **Location:** unverified — omitted from SARIF (provide a resolvable `anchorQuote` or use scanner evidence)
- **Explanation:** src/store.ts:21 builds the log message before the call. Pass a format string and arguments so a disabled level does no work.
- **Impact:** _n/a_
- **Recommended fix:** Use the logger's format string and arguments.
- **Fix timing:** if time permits

### [P3] [LOW] Eager string formatting in log call
- **Kind:** Confirmed
- **Priority:** P3 (Architecture)
- **File:** `tests/core.test.ts`
- **Line:** 800
- **Category:** heuristic.logging_eager
- **Fingerprint:** `7f1b1d68-b74f-5601-8a78-fde449eb6c13` (prefer for `explain` / ignore)
- **Occurrence:** `b6114f55-0d65-46ca-9781-b2bd38ae425f` (this report only; also works with `explain`)
- **Source:** heuristic
- **Location:** unverified — omitted from SARIF (provide a resolvable `anchorQuote` or use scanner evidence)
- **Explanation:** tests/core.test.ts:800 builds the log message before the call. Pass a format string and arguments so a disabled level does no work.
- **Impact:** _n/a_
- **Recommended fix:** Use the logger's format string and arguments.
- **Fix timing:** if time permits

### [P3] [LOW] Function 'function' has 7 parameters
- **Kind:** Confirmed
- **Priority:** P3 (Architecture)
- **File:** `app/run/[id].tsx`
- **Line:** 99
- **Category:** heuristic.long_parameter_list
- **Fingerprint:** `5ea21090-4ba8-5b7e-8be9-77b938a8215a` (prefer for `explain` / ignore)
- **Occurrence:** `d1f1cd60-f3b1-4a6f-b0e1-73569ec65f6d` (this report only; also works with `explain`)
- **Source:** heuristic
- **Location:** unverified — omitted from SARIF (provide a resolvable `anchorQuote` or use scanner evidence)
- **Explanation:** app/run/[id].tsx:99 function 'function' defines 7 parameters. A function is flagged at 7 or more, not counting self, cls, *args, or **kwargs.
- **Impact:** _n/a_
- **Recommended fix:** Interface segregation: a long parameter list passes several ideas in one call. Grouping the ones that travel together is an option, when they are one concept.
- **Fix timing:** if time permits

### [P3] [LOW] Function 'function' has 7 parameters
- **Kind:** Confirmed
- **Priority:** P3 (Architecture)
- **File:** `app/settings.tsx`
- **Line:** 26
- **Category:** heuristic.long_parameter_list
- **Fingerprint:** `832181f6-37cc-5b87-a5ee-6ae2b12ff060` (prefer for `explain` / ignore)
- **Occurrence:** `b2512325-e6ab-4629-afe4-29911395806a` (this report only; also works with `explain`)
- **Source:** heuristic
- **Location:** unverified — omitted from SARIF (provide a resolvable `anchorQuote` or use scanner evidence)
- **Explanation:** app/settings.tsx:26 function 'function' defines 7 parameters. A function is flagged at 7 or more, not counting self, cls, *args, or **kwargs.
- **Impact:** _n/a_
- **Recommended fix:** Interface segregation: a long parameter list passes several ideas in one call. Grouping the ones that travel together is an option, when they are one concept.
- **Fix timing:** if time permits

### [P3] [LOW] Function 'FileExplorer' has 9 parameters
- **Kind:** Confirmed
- **Priority:** P3 (Architecture)
- **File:** `src/file-explorer.tsx`
- **Line:** 13
- **Category:** heuristic.long_parameter_list
- **Fingerprint:** `77f9fe59-4d5c-5af1-942b-87bfd62f9198` (prefer for `explain` / ignore)
- **Occurrence:** `c525a4fc-191c-4e3b-9370-02c6b5f3b711` (this report only; also works with `explain`)
- **Source:** heuristic
- **Location:** unverified — omitted from SARIF (provide a resolvable `anchorQuote` or use scanner evidence)
- **Explanation:** src/file-explorer.tsx:13 function 'FileExplorer' defines 9 parameters. A function is flagged at 7 or more, not counting self, cls, *args, or **kwargs.
- **Impact:** _n/a_
- **Recommended fix:** Interface segregation: a long parameter list passes several ideas in one call. Grouping the ones that travel together is an option, when they are one concept.
- **Fix timing:** if time permits

### [P3] [LOW] Function 'function' has 8 parameters
- **Kind:** Confirmed
- **Priority:** P3 (Architecture)
- **File:** `src/file-explorer.tsx`
- **Line:** 15
- **Category:** heuristic.long_parameter_list
- **Fingerprint:** `0289b6c1-2c9d-5c1d-8b9c-6940adc8f22d` (prefer for `explain` / ignore)
- **Occurrence:** `0e2a5d73-cbe6-41a9-9a84-396048c0bd78` (this report only; also works with `explain`)
- **Source:** heuristic
- **Location:** unverified — omitted from SARIF (provide a resolvable `anchorQuote` or use scanner evidence)
- **Explanation:** src/file-explorer.tsx:15 function 'function' defines 8 parameters. A function is flagged at 7 or more, not counting self, cls, *args, or **kwargs.
- **Impact:** _n/a_
- **Recommended fix:** Interface segregation: a long parameter list passes several ideas in one call. Grouping the ones that travel together is an option, when they are one concept.
- **Fix timing:** if time permits

### [P3] [LOW] Function 'Tile' has 7 parameters
- **Kind:** Confirmed
- **Priority:** P3 (Architecture)
- **File:** `src/launcher.tsx`
- **Line:** 37
- **Category:** heuristic.long_parameter_list
- **Fingerprint:** `b2c5b0cd-1d70-5e93-85c4-bc812b1406ee` (prefer for `explain` / ignore)
- **Occurrence:** `60baa676-f823-49a4-a414-1656eac46bb8` (this report only; also works with `explain`)
- **Source:** heuristic
- **Location:** unverified — omitted from SARIF (provide a resolvable `anchorQuote` or use scanner evidence)
- **Explanation:** src/launcher.tsx:37 function 'Tile' defines 7 parameters. A function is flagged at 7 or more, not counting self, cls, *args, or **kwargs.
- **Impact:** _n/a_
- **Recommended fix:** Interface segregation: a long parameter list passes several ideas in one call. Grouping the ones that travel together is an option, when they are one concept.
- **Fix timing:** if time permits

### [P3] [LOW] Function 'zipApp' has 12 parameters
- **Kind:** Confirmed
- **Priority:** P3 (Architecture)
- **File:** `src/pack.ts`
- **Line:** 52
- **Category:** heuristic.long_parameter_list
- **Fingerprint:** `4a730002-c777-5135-864e-692475060b8c` (prefer for `explain` / ignore)
- **Occurrence:** `845bf149-beff-4089-a691-fc751bd2e98e` (this report only; also works with `explain`)
- **Source:** heuristic
- **Location:** unverified — omitted from SARIF (provide a resolvable `anchorQuote` or use scanner evidence)
- **Explanation:** src/pack.ts:52 function 'zipApp' defines 12 parameters. A function is flagged at 7 or more, not counting self, cls, *args, or **kwargs.
- **Impact:** _n/a_
- **Recommended fix:** Interface segregation: a long parameter list passes several ideas in one call. Grouping the ones that travel together is an option, when they are one concept.
- **Fix timing:** if time permits

### [P3] [LOW] Repeated literal 5
- **Kind:** Confirmed
- **Priority:** P3 (Architecture)
- **File:** `app/edit/[id].tsx`
- **Line:** 189
- **Category:** heuristic.magic_number
- **Fingerprint:** `fb640ed2-7486-5b5f-989e-ad7866bb85f6` (prefer for `explain` / ignore)
- **Occurrence:** `1a04c1a3-f981-4f49-8776-b8274fdf7d73` (this report only; also works with `explain`)
- **Source:** heuristic
- **Location:** unverified — omitted from SARIF (provide a resolvable `anchorQuote` or use scanner evidence)
- **Explanation:** app/edit/[id].tsx:189 uses the unnamed number 5 more than once in the same function. 0, 1, and -1 are ignored.
- **Impact:** _n/a_
- **Recommended fix:** A repeated 5 is easier to change under one name, if each use means the same thing. Naming it is a suggestion.
- **Fix timing:** if time permits

### [P3] [LOW] Repeated unnamed numbers (2)
- **Kind:** Confirmed
- **Priority:** P3 (Architecture)
- **File:** `app/index.tsx`
- **Line:** 148
- **Category:** heuristic.magic_number
- **Fingerprint:** `f30545e4-229a-5877-a4a3-02a78372b7eb` (prefer for `explain` / ignore)
- **Occurrence:** `3ecf697d-2178-49e2-839e-4e455c1cbda9` (this report only; also works with `explain`)
- **Source:** heuristic
- **Location:** unverified — omitted from SARIF (provide a resolvable `anchorQuote` or use scanner evidence)
- **Explanation:** app/index.tsx:148 repeats 2 unnamed numbers (30, 32). 0, 1, and -1 are ignored.
- **Impact:** _n/a_
- **Recommended fix:** Repeated unnamed numbers are easier to change under one name each, when the uses mean the same thing. Naming those is a suggestion.
- **Fix timing:** if time permits

### [P3] [LOW] Repeated literal 1024
- **Kind:** Confirmed
- **Priority:** P3 (Architecture)
- **File:** `app/run/[id].tsx`
- **Line:** 61
- **Category:** heuristic.magic_number
- **Fingerprint:** `7e009a5c-ec88-5c7e-92ae-674a6c4fff16` (prefer for `explain` / ignore)
- **Occurrence:** `e466bc33-a65b-427c-b117-a6a4d51023d2` (this report only; also works with `explain`)
- **Source:** heuristic
- **Location:** unverified — omitted from SARIF (provide a resolvable `anchorQuote` or use scanner evidence)
- **Explanation:** app/run/[id].tsx:61 uses the unnamed number 1024 more than once in the same function. 0, 1, and -1 are ignored.
- **Impact:** _n/a_
- **Recommended fix:** A repeated 1024 is easier to change under one name, if each use means the same thing. Naming it is a suggestion.
- **Fix timing:** if time permits

### [P3] [LOW] Repeated unnamed numbers (2)
- **Kind:** Confirmed
- **Priority:** P3 (Architecture)
- **File:** `src/code-editor.tsx`
- **Line:** 39
- **Category:** heuristic.magic_number
- **Fingerprint:** `c589c965-a6d8-5f7e-8e4b-22c49360beb5` (prefer for `explain` / ignore)
- **Occurrence:** `cf59a4d7-d8ce-4f0b-8854-ac28d80c8cef` (this report only; also works with `explain`)
- **Source:** heuristic
- **Location:** unverified — omitted from SARIF (provide a resolvable `anchorQuote` or use scanner evidence)
- **Explanation:** src/code-editor.tsx:39 repeats 2 unnamed numbers (2, 32). 0, 1, and -1 are ignored.
- **Impact:** _n/a_
- **Recommended fix:** Repeated unnamed numbers are easier to change under one name each, when the uses mean the same thing. Naming those is a suggestion.
- **Fix timing:** if time permits

### [P3] [LOW] Repeated unnamed numbers (3)
- **Kind:** Confirmed
- **Priority:** P3 (Architecture)
- **File:** `src/core.ts`
- **Line:** 92
- **Category:** heuristic.magic_number
- **Fingerprint:** `38c57198-7862-5037-9a48-6e1889bf8c35` (prefer for `explain` / ignore)
- **Occurrence:** `d97ab728-59dd-4b7f-8f26-2f5e85cf67d3` (this report only; also works with `explain`)
- **Source:** heuristic
- **Location:** unverified — omitted from SARIF (provide a resolvable `anchorQuote` or use scanner evidence)
- **Explanation:** src/core.ts:92 repeats 3 unnamed numbers (5, 2000, 200). 0, 1, and -1 are ignored.
- **Impact:** _n/a_
- **Recommended fix:** Repeated unnamed numbers are easier to change under one name each, when the uses mean the same thing. Naming those is a suggestion.
- **Fix timing:** if time permits

### [P3] [LOW] Repeated literal 3
- **Kind:** Confirmed
- **Priority:** P3 (Architecture)
- **File:** `src/file-explorer.tsx`
- **Line:** 15
- **Category:** heuristic.magic_number
- **Fingerprint:** `9c8e9990-0160-5649-a960-ac9581e96773` (prefer for `explain` / ignore)
- **Occurrence:** `12f90b4d-c52b-4d44-856f-71baed6c3536` (this report only; also works with `explain`)
- **Source:** heuristic
- **Location:** unverified — omitted from SARIF (provide a resolvable `anchorQuote` or use scanner evidence)
- **Explanation:** src/file-explorer.tsx:15 uses the unnamed number 3 more than once in the same function. 0, 1, and -1 are ignored.
- **Impact:** _n/a_
- **Recommended fix:** A repeated 3 is easier to change under one name, if each use means the same thing. Naming it is a suggestion.
- **Fix timing:** if time permits

### [P3] [LOW] Repeated unnamed numbers (3)
- **Kind:** Confirmed
- **Priority:** P3 (Architecture)
- **File:** `src/launcher.tsx`
- **Line:** 15
- **Category:** heuristic.magic_number
- **Fingerprint:** `7c3117db-4778-5da0-a8aa-3f453f5717f7` (prefer for `explain` / ignore)
- **Occurrence:** `c3db34e5-5e16-4b5a-a9f6-a9a85b05492b` (this report only; also works with `explain`)
- **Source:** heuristic
- **Location:** unverified — omitted from SARIF (provide a resolvable `anchorQuote` or use scanner evidence)
- **Explanation:** src/launcher.tsx:15 repeats 3 unnamed numbers (0.23, 2, 28). 0, 1, and -1 are ignored.
- **Impact:** _n/a_
- **Recommended fix:** Repeated unnamed numbers are easier to change under one name each, when the uses mean the same thing. Naming those is a suggestion.
- **Fix timing:** if time permits

### [P3] [LOW] Repeated literal 9
- **Kind:** Confirmed
- **Priority:** P3 (Architecture)
- **File:** `src/net.ts`
- **Line:** 8
- **Category:** heuristic.magic_number
- **Fingerprint:** `bc718e74-d5fd-528a-a5f9-54e49b9b91b3` (prefer for `explain` / ignore)
- **Occurrence:** `196504a5-c486-40e4-b6cc-922488e33a43` (this report only; also works with `explain`)
- **Source:** heuristic
- **Location:** unverified — omitted from SARIF (provide a resolvable `anchorQuote` or use scanner evidence)
- **Explanation:** src/net.ts:8 uses the unnamed number 9 more than once in the same function. 0, 1, and -1 are ignored.
- **Impact:** _n/a_
- **Recommended fix:** A repeated 9 is easier to change under one name, if each use means the same thing. Naming it is a suggestion.
- **Fix timing:** if time permits

### [P3] [LOW] Repeated unnamed numbers (2)
- **Kind:** Confirmed
- **Priority:** P3 (Architecture)
- **File:** `src/pack.ts`
- **Line:** 19
- **Category:** heuristic.magic_number
- **Fingerprint:** `ca1c3a1d-5ca3-54f0-a58d-d423745588f6` (prefer for `explain` / ignore)
- **Occurrence:** `80e71e1f-9407-47d1-b039-c9ae3d805f6e` (this report only; also works with `explain`)
- **Source:** heuristic
- **Location:** unverified — omitted from SARIF (provide a resolvable `anchorQuote` or use scanner evidence)
- **Explanation:** src/pack.ts:19 repeats 2 unnamed numbers (2, 3). 0, 1, and -1 are ignored.
- **Impact:** _n/a_
- **Recommended fix:** Repeated unnamed numbers are easier to change under one name each, when the uses mean the same thing. Naming those is a suggestion.
- **Fix timing:** if time permits

### [P3] [LOW] Repeated unnamed numbers (4)
- **Kind:** Confirmed
- **Priority:** P3 (Architecture)
- **File:** `src/sdk-modules.ts`
- **Line:** 22
- **Category:** heuristic.magic_number
- **Fingerprint:** `cbc6ee4e-8865-5ecd-8de5-306167872433` (prefer for `explain` / ignore)
- **Occurrence:** `3d48d0fd-f184-4fc5-b1ef-07bd5c2d5be6` (this report only; also works with `explain`)
- **Source:** heuristic
- **Location:** unverified — omitted from SARIF (provide a resolvable `anchorQuote` or use scanner evidence)
- **Explanation:** src/sdk-modules.ts:22 repeats 4 unnamed numbers (1000, 60, 3600, 86400). 0, 1, and -1 are ignored.
- **Impact:** _n/a_
- **Recommended fix:** Repeated unnamed numbers are easier to change under one name each, when the uses mean the same thing. Naming those is a suggestion.
- **Fix timing:** if time permits

### [P3] [LOW] Boolean flag 'byName' selects a second behavior
- **Kind:** Confirmed
- **Priority:** P3 (Architecture)
- **File:** `src/core.ts`
- **Line:** 67
- **Category:** heuristic.boolean_flag
- **Fingerprint:** `56c5f2d7-008c-5489-a0a2-feeae735fd46` (prefer for `explain` / ignore)
- **Occurrence:** `0cfd22c1-9355-42a7-a5e0-aa6ac216a80f` (this report only; also works with `explain`)
- **Source:** heuristic
- **Location:** unverified — omitted from SARIF (provide a resolvable `anchorQuote` or use scanner evidence)
- **Explanation:** src/core.ts:67 parameter 'byName' is a bool and the function branches on it. The two branches are two jobs.
- **Impact:** _n/a_
- **Recommended fix:** Single responsibility: a boolean that picks a branch is two jobs in one function. A separate function for the 'byName' path is one option, so each job stays obvious.
- **Fix timing:** if time permits

### [P3] [LOW] Every keystroke triggers whole-library persistence with no coalescing
- **Kind:** Review note
- **Priority:** P3 (Architecture)
- **File:** `app/edit/[id].tsx`
- **Line:** 58
- **Category:** rel.performance
- **Fingerprint:** `636959c3-b604-573e-a0df-e286519705c2` (prefer for `explain` / ignore)
- **Occurrence:** `a14458d4-985c-49cd-ab11-4e282d7166e6` (this report only; also works with `explain`)
- **Source:** llm
- **Location:** unverified — omitted from SARIF (provide a resolvable `anchorQuote` or use scanner evidence)
- **Explanation:** save calls update on every invocation, and the name, folder, tags, and hosts fields call save from onChangeText while the editor text callback also saves on change. No debounce or coalescing is visible in the editor screen. The update functions used elsewhere transform and return a whole Library object, so persistence cost grows with all stored mini-app code rather than only the character just typed, adding typing latency, storage churn, and more overlapping writes.
- **Impact:** As the library grows, typing in settings fields or code can feel janky and consume unnecessary storage and battery, and overlapping per-keystroke writes increase the chance of out-of-order completion behaviour.
- **Recommended fix:** Coalesce autosaves with a short debounce and flush pending changes on blur or unmount while keeping the immediate in-memory setApp update for responsiveness; this KISS change separates keystroke handling from persistence timing. The project can decline this if libraries remain tiny and device profiling shows no typing jank.
- **Fix timing:** if time permits

### [P3] [MEDIUM] Home screen is a god component for launcher, workspaces and imports
- **Kind:** Review note
- **Priority:** P3 (Architecture)
- **File:** `app/index.tsx`
- **Line:** 22
- **Category:** arch.solid_srp
- **Fingerprint:** `fd5976c4-360d-5b31-a882-9267652eb57a` (prefer for `explain` / ignore)
- **Occurrence:** `b0468b7f-8749-4a46-bf4e-209b79f9fe4e` (this report only; also works with `explain`)
- **Source:** llm
- **Location:** unverified — omitted from SARIF (provide a resolvable `anchorQuote` or use scanner evidence)
- **Explanation:** Home owns search and grouping state, workspace switching and panels, create, import, duplicate, delete, pin and disable actions, folder sync, export and share, rollback, templates and dashboard arrangement, while calling store, install, pack, folder and launcher helpers directly.
- **Impact:** A change to folder sync, tile layout or workspace panels risks breaking import or navigation behaviour in the same component, and screen orchestration is only verifiable on device.
- **Recommended fix:** Consider delegating cohesive behaviours to the existing workspace, install-flow and folder boundaries so Home retains presentation and navigation. This is single responsibility because Home currently decides, persists and presents in one place; you can decline a wholesale move and isolate only the next behaviour that needs to change.
- **Fix timing:** after launch

### [P3] [MEDIUM] Edit screen mixes editor state, file operations and permission editing
- **Kind:** Review note
- **Priority:** P3 (Architecture)
- **File:** `app/edit/[id].tsx`
- **Line:** 22
- **Category:** arch.frontend
- **Fingerprint:** `04c0e727-3bcb-5669-b2ce-e9dbb2634c7c` (prefer for `explain` / ignore)
- **Occurrence:** `0097ad8b-90e4-4da5-82bd-a0115098c73f` (this report only; also works with `explain`)
- **Source:** llm
- **Location:** unverified — omitted from SARIF (provide a resolvable `anchorQuote` or use scanner evidence)
- **Explanation:** Edit holds nine pieces of state including app, open file, tags, hosts, version and editor preferences. The same component also handles binary, app-package and main-source imports, rename, duplicate and delete for files and folders, WASM insertion, keyboard behaviour, settings and every permission switch.
- **Impact:** Stale editor state, wrong-file saves and permission side effects become likely as features are added, because file operations, settings editing and editor lifecycle share one large component.
- **Recommended fix:** Consider delegating file operations to the pack and install seams already used by the screen, leaving Edit to coordinate local presentation state. You can decline a broad frontend restructure and move one operation at a time when it next changes.
- **Fix timing:** after launch

### [P3] [LOW] Screen load and error boilerplate is copied across routes
- **Kind:** Review note
- **Priority:** P3 (Architecture)
- **File:** `app/permissions.tsx`
- **Line:** 14
- **Category:** arch.duplication
- **Fingerprint:** `888404fe-ea80-5179-a6a7-f93a08672561` (prefer for `explain` / ignore)
- **Occurrence:** `b0c9bd22-ed78-48a1-a853-c73f0d546df3` (this report only; also works with `explain`)
- **Source:** llm
- **Location:** unverified — omitted from SARIF (provide a resolvable `anchorQuote` or use scanner evidence)
- **Explanation:** app/permissions.tsx, app/settings.tsx, app/index.tsx and app/edit/[id].tsx each define a fail helper that stores String(e), call load().then with a local setter, and represent loading and error with local state. app/_layout.tsx handles the same load pattern with an empty rejection handler instead.
- **Impact:** Fixing error wording, logging or retry behaviour requires hunting several copies, and the copies have already diverged into silent failure in the layout.
- **Recommended fix:** Consider building the repeated load, fail and loading sequence on the existing store helpers. This is DRY because the same sequence is restated with different setters; you can decline it if each screen is expected to diverge deliberately.
- **Fix timing:** if time permits

### [P3] [LOW] Permission toggles duplicate the PERMISSIONS catalogue by hand
- **Kind:** Review note
- **Priority:** P3 (Architecture)
- **File:** `app/edit/[id].tsx`
- **Line:** 173
- **Category:** arch.dry
- **Fingerprint:** `3fb8cdd1-1feb-5aa7-b014-d39a3cffb389` (prefer for `explain` / ignore)
- **Occurrence:** `8f66410e-81d2-4703-ba54-abe5a71a1746` (this report only; also works with `explain`)
- **Source:** llm
- **Location:** unverified — omitted from SARIF (provide a resolvable `anchorQuote` or use scanner evidence)
- **Explanation:** src/permissions.ts defines the PERMISSIONS keys and labels and derives granted and revoke from that catalogue, but Edit hand-writes individual rows for storage, secrets, clipboard, photos, notify, location and launcher, plus a separate hosts field. Notify also has a clearNotifications side effect embedded in its row handler.
- **Impact:** A new permission can appear in the catalogue and host checks while missing its Edit toggle or side effect, and labels can diverge between the Edit and Permissions screens.
- **Recommended fix:** Consider driving the Edit toggles from the PERMISSIONS catalogue, keeping any per-key side effect explicit. This is DRY because the catalogue is the single source of truth that the screen currently restates; you can decline it if the current ordering is a deliberate product choice.
- **Fix timing:** if time permits

### [P3] [MEDIUM] Tests are excluded from strict TypeScript checking
- **Kind:** Review note
- **Priority:** P3 (Architecture)
- **File:** `tsconfig.json`
- **Line:** 9
- **Category:** arch.testing
- **Fingerprint:** `d4cf333f-9637-5e3c-90bb-b3f284adf478` (prefer for `explain` / ignore)
- **Occurrence:** `1731f728-8272-42e7-9903-ac3daced1a06` (this report only; also works with `explain`)
- **Source:** llm
- **Location:** unverified — omitted from SARIF (provide a resolvable `anchorQuote` or use scanner evidence)
- **Explanation:** tsconfig.json enables strict mode but excludes tests, while tests/core.test.ts uses any[] and any window objects for guest and host messages. Changes to parseEvent, guest HTML or host payload shapes therefore receive no strict type checking in the test harness.
- **Impact:** Contract drift between guest code and host handlers can pass the node:test suite and only fail during device use, giving false confidence at a release gate.
- **Recommended fix:** Consider including tests in the existing typecheck step, using the strict settings already chosen for the app. This keeps one source of truth for the host contract; you can decline only if the existing check command already typechecks tests through another evidenced path.
- **Fix timing:** before launch

### [P3] [LOW] App menu is assembled by successive conditional mutations
- **Kind:** Review note
- **Priority:** P3 (Architecture)
- **File:** `app/index.tsx`
- **Line:** 116
- **Category:** arch.readability_complexity
- **Fingerprint:** `ea0c2d07-7704-58a8-b6d6-5908d7f7e296` (prefer for `explain` / ignore)
- **Occurrence:** `c8942ad6-ddd7-4407-a15b-9cac4a7a722f` (this report only; also works with `explain`)
- **Source:** llm
- **Location:** unverified — omitted from SARIF (provide a resolvable `anchorQuote` or use scanner evidence)
- **Explanation:** The actions helper in Home creates a choices array and then successively pushes folder actions, dashboard sizing, workspace removal, rollback, template, activation and uninstall entries based on app, layout and workspace state. The final menu order and availability are consequences of that mutation sequence and its captured values.
- **Impact:** Adding or reordering a menu item risks the wrong condition, duplicate entries or stale captured layout and workspace values, and readers must simulate every push to understand the menu.
- **Recommended fix:** Consider presenting the conditional choices in one declarative construction over the existing choices array. This supports KISS because the final menu becomes visible in one place; you can decline the change if the imperative order is intentional and well understood.
- **Fix timing:** if time permits

## Automated scanners

_No scanners requested or configured._

## Quality scorecard (Fast Brain)

| Signal | Count |
|--------|------:|
| Mega-files | 1 |
| Deep nesting | 0 |
| Near-clone clusters | 0 |
| Near-clone occurrences | 0 |
| Near-clone findings emitted | 0 |
| Files scanned | 71 |

| Signal | Principle lens |
|--------|----------------|
| Near-clone clusters | DRY |
| Mega-files | KISS / SRP proxy |
| Deep nesting | KISS |

_Deterministic DRY/KISS signals — not a SOLID/DRY/KISS certification._

## Complexity (Fast Brain)

| Metric | Value |
|--------|------:|
| Functions analysed | 0 |
| Issues (above threshold) | 0 |
| Max cyclomatic | 0 |
| Max cognitive | 0 |
| P95 cyclomatic | 0 |
| P95 cognitive | 0 |

_Deterministic McCabe + cognitive complexity — not a Sonar server or architecture certification. LLM refactor detail is capped separately (default top 5)._

## Testing inventory (Fast Brain)

| Signal | Value |
|--------|------:|
| Test files | 0 |
| Test cases | 0 |
| Production functions | 0 |
| Ratio (tests/production function) | 0.0 |

_Counts test **functions/cases** (Python `ast`), not file-only ratios. Line coverage is read from a coverage report already in the tree. This review does not measure it._

## Provenance

- **RepoLens**: `1.3.1`
- **Reviewed path**: `/home/runner/work/_temp/codebase-repolens-51943941431-1/source`
- **Source**: `Local git · master 50ab5312508c (dirty)`
- **Branch**: `master`
- **Commit**: `50ab5312508cefc2de9fa6fd3d4fa47dd59be299`
- **Dirty tree**: yes (uncommitted changes; not a clean tagged commit)
- **Model**: `openai_compatible` / `meta/muse-ember-1.1`
- **Prompt template**: `8b7552c713201c6e`
- **Journal tip**: `0542fb2a8a90f04c`
- **Command**: `repolens review --path /home/runner/work/_temp/codebase-repolens-51943941431-1/source --format both --full --full-audit --deep --scanners off --no-fallback --verbose --timeout 180 --heartbeat 15 --sarif --out /home/runner/work/_temp/codebase-repolens-report/review`
- **Expanded argv**: `repolens review --path /home/runner/work/_temp/codebase-repolens-51943941431-1/source --full --full-audit --deep --timeout 180 --out /home/runner/work/_temp/codebase-repolens-report/review --scanners off --format both --sarif --no-fallback`
- **Python process peak RSS**: `67.2 MB`
- **Python RSS note**: Python process peak RSS since process start. This is not the Ollama model and not OS memory pressure.
- **Pass p1**: live · queue 0.0s · first token 83.8s · generation 3.8s · 3073.7 chars/s
- **Pass p2**: live · queue 0.0s · first token 43.1s · generation 4.2s · 1909.0 chars/s
- **Pass p3**: live · queue 0.0s · first token 60.7s · generation 6.7s · 2227.2 chars/s
- **Triage routing**: off
- **LLM bypassed**: no

## Plan to fix

Work to do next. Quick wins are marked fix now. Structural rows are shape problems, such as a file that is too large. Complexity rows are functions Fast Brain measured above its threshold.

Quick wins:

1. **Concurrent secret writes can lose names-index entries and orphan secrets** (`src/secrets.ts:23`) — Serialise per-app secret mutations through a single per-app queue owned by secretCall and clearSecrets so names read-modify-write operations are atomic within the host; this is single responsibility because the vault layer owns index consistency rather than each caller. The project can decline the queue only if the bridge is proven and documented to dispatch host calls strictly serially.

## Durability gaps

A durability gap is a hole in the next review: a missing test, check, or log. A line that starts with `coverage:` is a checklist answer, and the same answer is written under Checklist.

- [ ] Automated device validation is not evidenced: docs/STATUS.md for 0.41.0 says typecheck, tests and device checks are pending, despite the node:test suite in tests/core.test.ts.
- [ ] Observability gap: no structured logging, metrics or alerting is evident in the reviewed pack; screens store String(e) locally and app/_layout.tsx discards theme-load rejections.
- [ ] Release durability gap: no staging environment, backup and restore verification, or runbook for the on-device library, files and secrets vault is evident in the reviewed pack.

## Checklist

These questions check security, reliability, and architecture. An answered question points at a finding: apply its recommended fix. A question that does not apply is closed by a fact from this repository. A question that was not answered is unfinished review work: follow the step on that question. One unanswered question lowers its band by 4 points.

- **Answered:** 19 · **Does not apply:** 33 · **Not answered:** 0

### Answered

- Data exposure (sec.data_exposure). See “Concurrent secret writes can lose index entries and orphan vault values” under P1 and apply its recommended fix.
- Dependencies & supply chain (sec.deps_supply_chain). A finding in this report covers this question. Apply its recommended fix.
- Input validation (sec.input_validation). See “Unknown secrets methods fall through to the write path” under P1 and apply its recommended fix.
- File upload & path traversal (sec.upload_path). See “Import gate trusts picker metadata, treating a missing size as zero” under P1 and apply its recommended fix.
- Edge cases & null handling (rel.edge_cases). See “Stale tags and hosts buffers shadow imported app settings after same-app update” under P2 and apply its recommended fix.
- Concurrency & races (rel.concurrency). See “Concurrent secret writes can lose names-index entries and orphan secrets” under P2 and apply its recommended fix.
- Error recovery & resilience (rel.error_recovery). See “Failed notification cancellation after revoke has no retry path” under P2 and apply its recommended fix.
- Performance hotspots (rel.performance). See “Every keystroke triggers whole-library persistence with no coalescing” under P3 and apply its recommended fix.
- Structure & size (arch.structure_size). See “Mega-file: tests/core.test.ts has 852 lines” under P2 and apply its recommended fix.
- Readability & complexity (arch.readability_complexity). See “App menu is assembled by successive conditional mutations” under P3 and apply its recommended fix.
- Duplication (arch.duplication). See “Screen load and error boilerplate is copied across routes” under P3 and apply its recommended fix.
- Consistency & style (arch.consistency_style). See “Swallowed exception without a traceback” under P2 and apply its recommended fix.
- Testing strategy (arch.testing). See “Tests are excluded from strict TypeScript checking” under P3 and apply its recommended fix.
- CI/CD & release durability (arch.ci_durability). See “Missing Dependabot / CodeQL for dependency ecosystem” under P3 and apply its recommended fix.
- Frontend patterns (arch.frontend). See “Edit screen mixes editor state, file operations and permission editing” under P3 and apply its recommended fix.
- Observability (arch.observability). A finding in this report covers this question. Apply its recommended fix.
- DRY (Don't Repeat Yourself) (arch.dry). See “Permission toggles duplicate the PERMISSIONS catalogue by hand” under P3 and apply its recommended fix.
- KISS (Keep It Simple) (arch.kiss). See “Repeated literal 5” under P3 and apply its recommended fix.
- SOLID — Single Responsibility (arch.solid_srp). See “Boolean flag 'byName' selects a second behavior” under P3 and apply its recommended fix.

### Does not apply

- Injection & unsafe code (sec.injection). host screens contain no SQL, shell or dynamic code execution of guest input; bridge messages are dropped by parseEvent in tests unless they match the expected shape, and guest code runs only inside the guestHtml script in the WebView
- XSS / CSRF / web surface (sec.xss_csrf). the host UI renders with React Native Text and controls (app/reference.tsx and app/permissions.tsx) rather than HTML sinks, guest HTML is asserted in tests not to contain an unescaped </script><b> breakout, and there is no cookie-backed web session to forge
- Auth & access control (sec.authn_authz). this is a single-user local host with no account login in the examined files; capabilities default off for copies (the copyApp test shows storage, secrets, hosts, clipboard, photos, notify, location and launcher all false) and are enabled only by explicit toggles in app/edit/[id].tsx
- Repo hygiene, secrets & credentials (sec.repo_hygiene_secrets). .gitignore excludes .env and .env.* (except .env.example), *.key, *.pem, *.p8, *.p12 and *.mobileprovision, and the examined source and example packages contain no credential literals
- Transport & TLS (sec.transport_tls). app.json declares no cleartext or TLS-bypass exception and no examined file disables certificate verification; guest fetches in the test host mirror are passed an explicit per-app hosts allowlist to netFetch
- Crypto & deserialization (sec.crypto_deser). no home-grown cryptography appears in the examined files; package handling uses fflate through parseZip, whose path and size rejections and WASM magic checks are exercised in tests/core.test.ts
- Config & environment safety (sec.config_env). app.json contains only name, scheme, version and plugin entries with no keys or tokens, tsconfig.json enables strict mode, and README.md states the Expo token remains external to the repository
- Privacy & PII handling (sec.privacy_pii). the Permissions screen (app/permissions.tsx) surfaces each grant (including network hosts) with a Revoke action and never renders secret values, while location, clipboard and photo access sit behind per-app toggles
- Session & cookie security (sec.session_cookies). no cookie or session handling appears in the examined files; state is loaded locally through load/update from src/store and secrets through the Vault interface in src/secrets.ts
- Rate limiting & abuse (sec.rate_abuse). burst limiting is exercised in tests (limiter caps a burst and resets), and secretCall additionally caps secrets at 20 names and 1000 characters per value
- Build & release integrity (sec.build_release). justfile runs tooling with bash -euo pipefail, and the AGENTS.md patch rules forbid shipping package.json or the lockfile whole and require a version bump for every change
- SSRF & outbound request abuse (sec.ssrf). no examined host file issues server-side requests to guest-supplied URLs; the only fetch path in the test host mirror is netFetch constrained by the calling app's hosts list, which is empty for a copied app
- XXE & unsafe XML (sec.xxe). no XML parser is imported or used in the examined files; structured imports are JSON manifests, ZIP packages via fflate and plain text assets
- ReDoS & unsafe regex (sec.redos). the regular expressions in the examined security-sensitive files are linear or bounded, for example the anchored secret-name pattern ^[\w-]{1,64}$ in src/secrets.ts and single-character-class replacements in app/index.tsx and app/edit/[id].tsx
- Log injection & forgery (sec.log_injection). src/secrets.ts, src/permissions.ts and app/permissions.tsx contain no log calls at all; failures are surfaced as local error state (String(e) in a State component) rather than written to a shared log
- JWT & token pitfalls (sec.jwt_tokens). no JWT parsing, issuance or verification appears in the examined files, and README.md states the existing Expo token arrangement remains external to this repository
- Insecure randomness / weak PRNG (sec.weak_prng). the examined files contain no use of randomness for tokens or key material; secret values are supplied by the user or guest and stored through the Vault interface, and the only generated values are local app and workspace identifiers
- Dead code & leftovers (arch.dead_code). sampled modules are cross-referenced, for example src/permissions.ts PERMISSIONS, granted and revoke are imported by app/permissions.tsx, so no isolated dead module is asserted in this pass
- API design & consistency (arch.api). the reviewed surface is an on-device Expo host with a versioned bridge, shown by API_VERSION in app/settings.tsx and parseEvent tests in tests/core.test.ts, not an HTTP API with endpoints in this pack
- Database & data integrity (arch.database). no relational schema or migration files are in the reviewed pack; persistence shown is src/store load and update plus a Vault interface in src/secrets.ts
- Accessibility (a11y) (arch.a11y). sampled controls already carry accessibilityLabel props on fields and switches in app/edit/[id].tsx, so no specific inaccessible control is asserted here
- IaC / cloud misconfig (arch.iac_cloud). no Dockerfile, Terraform, Kubernetes or cloud workflow files are in the reviewed pack; justfile delegates only to npm, Git and Expo commands
- Internationalisation (i18n) (arch.i18n). README.md and AGENTS.md describe a small iPhone host with no localisation requirement, and sampled screens use direct English strings
- PWA / offline / service worker (arch.pwa). app.json configures a native iOS Expo app with expo-router and expo-secure-store plugins, and no web manifest or service worker is in the reviewed pack
- Licensing & compliance (arch.licensing). AGENTS.md requires licence, attribution and security checks before copying code, and sampled src files contain no vendored third-party block asserted here
- Scalability & capacity (arch.scalability). sampled imports are bounded by ZIP_MAX and IMPORT_MAX checks in app/index.tsx and app/edit/[id].tsx for this single-user on-device host, so no server-scale capacity finding is asserted
- Documentation & onboarding (arch.documentation). README.md, AGENTS.md and docs/STATUS.md are present and describe quick start and current 0.41.0 status, so no onboarding-document absence is asserted
- SOLID — Open/Closed (arch.solid_ocp). sampled files show plain MiniApp fields and explicit screen branches rather than a plugin or inheritance extension hierarchy
- SOLID — Liskov Substitution (arch.solid_lsp). sampled abstractions are plain interfaces such as Vault in src/secrets.ts and function components, with no class hierarchy whose subtypes must be substitutable
- SOLID — Interface Segregation (arch.solid_isp). sampled presentational call sites pass only props they set, for example Tile label, hint, onPress and onOptions in app/index.tsx, so no forced unused-method interface is asserted
- SOLID — Dependency Inversion (arch.solid_dip). secret and notification logic already receives Vault and Notifier-shaped dependencies in src/secrets.ts and the test doubles in tests/core.test.ts, while screens form the composition edge
- Production readiness scores (arch.scores). This review does not emit 1–10 scores. The gate and the three band scores are the review numbers.
- Scoped change blast radius (implicit for non-full-audit) (arch.blast_radius). reviewed consumers are the screens and tests inside this single Expo app, with no external downstream consumers shown in the pack beyond the findings tied to named files


---

### Audit Ledger

- **Engine:** RepoLens 1.3.1
- **Execution:** Fast Brain 0s | Slow Brain 3m 22s via `meta/muse-ember-1.1`
- **Data boundary:** Model calls used the configured OpenAI-compatible endpoint. Treat this as air-gapped only when that endpoint is on this machine.
- **Tree:** Local git · master 50ab5312508c (dirty)

## About

RepoLens is part of the **[CycleRunCode Club](https://cycleruncode.club)** offering — teaching playbooks and tools for structured code review, security, and shipping with confidence. Report prose uses British English.

## Disclaimer

Findings, scores, remediation suggestions, diagrams, and code examples produced by RepoLens may be generated or assisted by artificial intelligence (AI) / large language models (LLMs), deterministic heuristics, and optional third-party scanners. That output can be incomplete, incorrect, outdated, or unsuitable for your environment.

RepoLens and its authors (including contributors and maintainers) provide the software and its outputs **as is**, without warranty of any kind, express or implied. You remain solely responsible for reviewing results, validating fixes, assessing risk, and deciding what to ship. The authors accept **no liability** for loss, damage, security incidents, or other consequences arising from reliance on AI/LLM-generated or tool-assisted advice.

This report is **not** a certification, penetration test, legal opinion, or professional security audit engagement. Use at your own risk.
