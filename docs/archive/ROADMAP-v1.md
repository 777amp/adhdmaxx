# ADHDMaxx — Product Roadmap

Objective: Build an extensible iOS-first Scriptable replacement using Expo and React Native, with independently installable mini-apps, JavaScript, TypeScript, WASM and a reusable SDK.

Status: [x] implemented; [~] partial; [ ] pending. Implementation does not imply device validation.

## A. Core application
- [x] A-01 Native application shell
- [x] A-02 Script launcher
- [x] A-03 Basic script editor
- [x] A-04 JavaScript execution
- [x] A-05 Persistent application data
- [x] A-06 Console output
- [x] A-07 Basic storage permission

## B. Native UI and UX
- [x] B-01 Design tokens and shared components
- [x] B-02 Settings screen
- [x] B-03 Contextual menus
- [x] B-04 Grid and list layouts
- [x] B-05 Consistent iconography
- [x] B-06 Complete light and dark themes
- [x] B-07 Native navigation and transitions
- [x] B-08 Safe areas and keyboard behavior
- [x] B-09 Accessibility and dynamic text
- [~] B-10 Polished screen layouts

## C. Mini-app management
- [x] C-01 Create, rename, duplicate and delete
- [x] C-02 Search and sorting
- [x] C-03 Pinned applications
- [x] C-04 Stable application identifiers
- [x] C-05 JavaScript file import
- [x] C-06 Manifest v1 support
- [x] C-07 Basic export and sharing
- [x] C-08 ZIP package import and validation
- [x] C-09 Multi-file application organization
- [x] C-10 Folders, tags and collections
- [x] C-11 Import HTML, CSS and JSON assets
- [x] C-12 Package import/export round trips

## D. Execution engine
- [x] D-01 WebView JavaScript runtime
- [x] D-02 Host messaging bridge
- [x] D-03 Console capture
- [x] D-04 Stop control
- [x] D-05 Execution lifecycle and cleanup
- [x] D-06 Structured errors and results
- [x] D-07 Reliable execution limits
- [~] D-08 Runtime security and isolation
- [x] D-09 Multi-file JavaScript and modules
- [x] D-10 TypeScript execution strategy
- [x] D-11 WebAssembly compatibility experiment
- [x] D-12 WebAssembly execution support

## E. Application SDK
- [x] E-01 Versioned host API
- [x] E-02 Basic key-value storage
- [x] E-03 Storage permission enforcement
- [x] E-04 Versioned capability registry
- [x] E-05 Application-scoped filesystem
- [x] E-06 Secure credential storage
- [x] E-07 Permission-controlled networking
- [x] E-08 Clipboard and sharing
- [x] E-09 Device information and haptics
- [x] E-10 Camera and photo access
- [x] E-11 Notifications and location where supported
- [x] E-12 Events and subscriptions
- [x] E-13 Permission management and revocation
- [x] E-14 SDK type definitions and reference

## F. Mini-app UI rendering
- [x] F-01 Basic HTML/DOM renderer
- [x] F-02 Local HTML, CSS and JS assets
- [x] F-03 Theme and safe-area integration
- [x] F-04 Keyboard and layout integration
- [x] F-05 Native declarative UI schema
- [x] F-06 Native component registry
- [x] F-07 Layouts, text, icons and images
- [x] F-08 Buttons, menus and sheets
- [x] F-09 Forms and input controls
- [x] F-10 Reactive state and events
- [x] F-11 Mini-app navigation
- [x] F-12 Renderer validation and diagnostics

## G. Integrated code editor
- [x] G-01 Basic source editing
- [x] G-02 Run and stop controls
- [x] G-03 Console panel
- [x] G-04 Syntax highlighting
- [x] G-05 Line numbers and indentation
- [x] G-06 Undo and redo
- [x] G-07 Search and replace
- [x] G-08 File explorer and multi-file editing
- [x] G-09 Editor preferences
- [x] G-10 Error locations and log filtering
- [~] G-11 SDK reference access
- [ ] G-12 Autocomplete and static analysis

## H. Customizable workspaces
- [x] H-01 Grid and list presentation
- [x] H-02 Pinned mini-apps
- [x] H-03 Multiple workspaces
- [x] H-04 Workspace switching
- [x] H-05 Reorderable launchers
- [x] H-06 Workspace-specific collections
- [x] H-07 Custom dashboard layouts
- [x] H-08 Workspace settings and appearance
- [x] H-09 Workspace persistence
- [x] H-10 Workspace import and export

## I. Package ecosystem
- [x] I-01 Initial package manifest
- [x] I-02 Stable package identity
- [x] I-03 Version and SDK compatibility
- [x] I-04 Package installation and validation
- [x] I-05 Activation and deactivation
- [x] I-06 Package updates preserving data
- [x] I-07 Rollback and uninstall
- [x] I-08 Reusable SDK modules
- [x] I-09 Reusable UI components
- [x] I-10 Reusable application templates
- [x] I-11 Package integrity checks
- [ ] I-12 Independent example mini-apps

## J. Standalone release
- [ ] J-01 Startup and memory optimization
- [ ] J-02 Runtime reliability and regression testing
- [ ] J-03 Security and permission validation
- [ ] J-04 Final UI and accessibility review
- [ ] J-05 Complete SDK documentation
- [ ] J-06 Standalone iOS build
- [ ] J-07 SideStore installation
- [ ] J-08 Persistent data across updates
- [ ] J-09 Stable release

## Scope
Development infrastructure belongs in DX. Engineering plugins belong in agents. Track validation separately. Preserve existing functionality and stable checkpoint identifiers.
# ADHDMaxx — Master Development Roadmap
Objective
Build a modern, extensible, iOS-first alternative to Scriptable using Expo, React Native and TypeScript.
ADHDMaxx must support independently developed scripts, interactive mini-apps, reusable SDK modules, customizable workspaces and isolated execution environments.
Installing new mini-apps must not require modifying or recompiling the host application.
## Engineering constraints
- Expo Go first; standalone iOS builds later.
- JavaScript, TypeScript and WebAssembly.
- No Python or native executable runtime dependencies.
- Reuse maintained libraries, existing code and established patterns.
- Avoid unnecessary abstractions and reinventing existing tools.
- Use Engineering Suite and Expo Engineering skills.
- Load relevant skill references through progressive discovery.
- Require separate implementation, validation and refinement passes.
- Preserve working infrastructure.
- Maintain compatibility with existing mini-apps through versioned contracts.
- Never claim unperformed tests passed.
## Phase 0 — Project foundation
* [x] Create dedicated GitHub repository.
* [x] Initialize Expo and React Native.
* [x] Configure TypeScript.
* [x] Resolve Expo SDK dependency conflicts.
* [x] Commit dependency lockfile.
* [x] Establish AGENTS.md and CLAUDE.md.
* [x] Establish project architecture documentation.
* [x] Establish project validation commands.
* [x] Configure remote Metro development.
* [x] Verify Tailscale connectivity.
* [x] Confirm physical iPhone launch.
* [x] Reconcile documentation with current implementation.
## Phase 1 — Developer experience
* [x] Project-local Justfile.
* [x] Project diagnostics.
* [x] Safe Git synchronization.
* [x] Persistent remote Expo development service.
* [x] Establish dedicated DX repository.
* [ ] Shared development utilities.
* [ ] Reusable project bootstrap.
* [ ] Install and validate engineering plugins.
* [ ] Validate Expo skill activation and progressive discovery.
* [ ] Configure reusable GitHub Actions.
* [ ] Configure incremental validation.
* [ ] Configure dependency and security scanning.
* [ ] Configure architecture and dependency analysis.
* [ ] Establish release packaging.
* [ ] Establish reproducible development workflow.
## Phase 2 — Existing MVP (v0.2.0)
Reported implemented by batch 1; independently validate before treating as production-ready.
* [x] Initial runtime contracts and tests.
* [x] Basic launcher.
* [x] Basic script editor.
* [x] AsyncStorage persistence.
* [x] Expo Router native navigation.
* [x] WebView guest runtime.
* [x] Initial host messaging bridge.
* [x] Initial per-app storage permission.
* [x] Console interface.
* [x] Initial documentation.
* [x] Install and align newly introduced dependencies.
* [x] Update dependency lockfile.
* [x] Run automated tests.
* [ ] Validate create/edit/run workflow on iPhone.
* [ ] Validate persistence after application restart.
* [ ] Validate storage permission denial and revocation.
* [x] Audit WebView isolation and navigation restrictions.
* [ ] Resolve discovered MVP defects.
## Phase 3 — Native application foundation
### Design system
* [x] Establish semantic color tokens.
* [x] Establish typography scale.
* [x] Establish spacing and sizing tokens.
* [ ] Establish iconography.
* [ ] Establish light and dark themes.
* [ ] Build reusable buttons and controls.
* [x] Build reusable list rows.
* [ ] Build reusable menus and sheets.
* [x] Build reusable input components.
* [x] Build loading, empty and error states.
* [ ] Build reusable feedback and notification components.
* [ ] Support accessibility and dynamic text sizing.
### Application shell
* [ ] Establish coherent navigation hierarchy.
* [ ] Implement native navigation transitions.
* [ ] Implement main launcher.
* [ ] Implement workspace navigation.
* [x] Implement settings navigation.
* [x] Implement contextual actions.
* [ ] Handle safe areas correctly.
* [ ] Handle keyboard appearance and dismissal.
* [ ] Preserve navigation state appropriately.
* [ ] Perform visual review and refinement.
* [ ] Validate physical iPhone ergonomics.
## Phase 4 — Script and mini-app management
* [x] Define versioned mini-app manifest.
* [x] Define stable application identifiers.
* [ ] Distinguish utility scripts from interactive mini-apps.
* [ ] Establish application registry.
* [ ] Establish per-app file organization.
* [x] Import JavaScript files.
* [ ] Import TypeScript source with a compatible execution strategy.
* [ ] Import HTML, CSS and JSON resources.
* [ ] Import ZIP packages.
* [ ] Validate imported archives.
* [ ] Prevent archive traversal and unsafe file extraction.
* [x] Implement application creation.
* [x] Implement rename and duplication.
* [x] Implement deletion and cleanup.
* [x] Implement export and sharing.
* [ ] Implement folders and collections.
* [ ] Implement tags and favorites.
* [x] Implement search and sorting.
* [x] Implement grid and list layouts.
* [ ] Preserve app identity and data during updates.
* [ ] Validate persistence and import/export round trips.
## Phase 5 — Execution architecture
### JavaScript runtime
* [ ] Formalize runtime adapter interface.
* [ ] Refine existing WebView guest runtime.
* [ ] Separate guest execution from host execution.
* [ ] Support multiple source files.
* [ ] Establish module resolution strategy.
* [ ] Establish TypeScript transformation strategy.
* [ ] Implement structured execution results.
* [x] Implement console output capture.
* [x] Implement structured error reporting.
* [x] Implement execution cancellation.
* [x] Implement execution timeouts.
* [x] Implement resource and message limits.
* [ ] Implement runtime lifecycle management.
* [ ] Clean up abandoned runtimes.
* [ ] Prevent unrestricted access to host APIs.
* [ ] Prevent unauthorized WebView navigation and network access.
* [ ] Test malformed and malicious guest messages.
* [ ] Test infinite loops and unresponsive scripts.
* [ ] Document remaining isolation limitations.
### WebAssembly runtime
* [ ] Test WebAssembly support inside the existing WebView.
* [ ] Evaluate maintained WASM execution libraries if needed.
* [ ] Establish WASM loading and execution interface.
* [ ] Define permitted host imports.
* [ ] Implement WASM package loading.
* [ ] Implement memory and resource limits where enforceable.
* [ ] Implement cancellation and cleanup.
* [ ] Validate representative WASM modules.
* [ ] Document unsupported WASI and native capabilities.
Do not implement a custom interpreter or compiler when a suitable maintained runtime exists.
## Phase 6 — SDK and capability system
### SDK foundation
* [ ] Define versioned SDK contract.
* [ ] Define capability registry.
* [ ] Define request and response schemas.
* [ ] Implement capability discovery.
* [ ] Implement SDK version negotiation.
* [ ] Implement structured SDK errors.
* [ ] Implement asynchronous host requests.
* [x] Implement event subscriptions.
* [x] Implement event cleanup.
* [ ] Generate SDK type definitions.
* [ ] Establish backward compatibility policy.
### Storage and filesystem
* [ ] Refine existing storage API.
* [ ] Enforce per-app storage isolation.
* [ ] Implement key-value storage.
* [ ] Implement application-scoped file storage.
* [ ] Implement JSON persistence.
* [ ] Implement binary data support.
* [ ] Implement storage quotas.
* [ ] Implement import and export.
* [ ] Implement backup and restoration.
* [ ] Separate ordinary data from sensitive credentials.
* [ ] Evaluate SQLite only when justified by actual requirements.
### Networking
* [ ] Implement permission-controlled HTTP requests.
* [ ] Support request methods and headers.
* [ ] Support JSON, text and binary responses.
* [ ] Implement cancellation and timeouts.
* [ ] Implement download and upload capabilities.
* [ ] Implement network error reporting.
* [ ] Prevent unauthorized credential access.
* [ ] Evaluate WebSocket support.
### Device capabilities
* [ ] Clipboard.
* [ ] Share sheet.
* [ ] File picker.
* [ ] Haptic feedback.
* [ ] Device information.
* [ ] Appearance and theme information.
* [ ] Camera and photo access where supported.
* [x] Notifications where supported.
* [x] Location where supported.
* [ ] Document Expo Go restrictions for each capability.
### Permissions
* [ ] Define capability declarations in manifests.
* [x] Implement per-app permission management.
* [ ] Implement permission request dialogs.
* [x] Implement permission revocation.
* [ ] Enforce permissions in host-side bridge handlers.
* [ ] Reject unauthorized requests by default.
* [ ] Prevent guest-controlled permission escalation.
* [ ] Display application permission history where useful.
* [ ] Test isolation between installed applications.
## Phase 7 — Mini-app UI and rendering
Support both existing HTML-based mini-apps and a native declarative renderer.
### HTML renderer
* [ ] Refine WebView-based interactive UI.
* [x] Support local HTML, CSS and JavaScript assets.
* [x] Establish safe resource loading.
* [x] Implement host theme integration.
* [x] Implement safe-area integration.
* [x] Implement keyboard integration.
* [x] Prevent accidental zoom and layout overflow.
* [ ] Implement lifecycle events.
* [ ] Implement host navigation requests.
* [ ] Restrict external navigation and unauthorized resources.
### Native declarative renderer
* [x] Define versioned JSON UI schema.
* [x] Implement schema validation.
* [x] Establish native component registry.
* [x] Implement layout containers.
* [x] Implement text and icons.
* [x] Implement buttons and actions.
* [ ] Implement lists and collections.
* [ ] Implement text inputs.
* [ ] Implement switches and selectors.
* [ ] Implement forms.
* [x] Implement images.
* [ ] Implement progress indicators.
* [x] Implement menus and sheets.
* [ ] Implement navigation.
* [x] Implement reactive state bindings.
* [x] Implement guest event handlers.
* [x] Implement conditional rendering.
* [ ] Implement theme integration.
* [ ] Implement renderer diagnostics.
* [x] Validate malformed UI definitions.
* [ ] Establish component compatibility policy.
Mini-apps must not dynamically import arbitrary native host components.
## Phase 8 — Integrated development environment
### Editor
* [ ] Evaluate existing embeddable code editors.
* [ ] Replace or refine basic editor using a compatible maintained solution.
* [ ] Implement syntax highlighting.
* [ ] Implement indentation.
* [ ] Implement line numbers.
* [ ] Implement undo and redo.
* [ ] Implement search and replace.
* [ ] Implement editor preferences.
* [ ] Implement keyboard accessory actions.
* [ ] Implement reliable save behavior.
* [ ] Implement unsaved-change detection.
### Project editing
* [ ] Implement file explorer.
* [ ] Implement file creation and deletion.
* [ ] Implement folder management.
* [ ] Implement multiple open files.
* [ ] Implement project-wide search.
* [ ] Implement asset management.
* [ ] Implement manifest editing.
* [ ] Implement SDK reference access.
* [ ] Implement import and export of projects.
### Execution and debugging
* [ ] Implement run and stop controls.
* [ ] Implement console panel.
* [x] Implement log filtering.
* [ ] Implement error location reporting.
* [ ] Implement runtime status.
* [ ] Implement permission diagnostics.
* [ ] Implement runtime capability diagnostics.
* [ ] Evaluate lightweight static analysis.
* [ ] Evaluate autocomplete using existing libraries.
## Phase 9 — Customizable workspaces
* [ ] Implement multiple workspaces.
* [ ] Implement workspace switching.
* [ ] Implement customizable launcher layouts.
* [ ] Implement grid and list presentation.
* [x] Implement pinned applications.
* [ ] Implement reorderable items.
* [ ] Implement workspace-specific collections.
* [ ] Implement workspace-specific settings.
* [ ] Implement customizable appearance.
* [ ] Implement configurable dashboard sections.
* [ ] Implement workspace persistence.
* [ ] Implement workspace import and export.
* [ ] Validate layout changes and restoration.
## Phase 10 — Package and extension ecosystem
* [ ] Finalize package format.
* [ ] Finalize manifest schema.
* [ ] Define package versioning.
* [ ] Define SDK compatibility requirements.
* [ ] Define package capability requirements.
* [ ] Implement package validation.
* [ ] Implement installation.
* [ ] Implement activation and deactivation.
* [ ] Implement update detection.
* [ ] Implement package updates.
* [ ] Preserve application data during updates.
* [ ] Implement rollback.
* [ ] Implement uninstall.
* [ ] Implement orphaned-resource cleanup.
* [ ] Support reusable SDK modules.
* [ ] Support reusable UI component definitions.
* [ ] Support reusable application templates.
* [ ] Evaluate GitHub-based package distribution.
* [ ] Establish package trust and integrity checks.
* [ ] Validate installation without host recompilation.
## Phase 11 — SDK examples and templates
Build independent packages that exercise real platform capabilities.
* [ ] Hello World utility script.
* [ ] Interactive HTML mini-app.
* [ ] Native declarative UI mini-app.
* [ ] Persistent notes application.
* [ ] HTTP API client.
* [ ] API usage tracker.
* [ ] Countdown tracker.
* [ ] Developer control dashboard.
* [ ] AI chat client.
* [ ] ESP32 controller.
* [ ] WebAssembly demonstration.
* [ ] Reusable settings template.
* [ ] Reusable CRUD application template.
* [ ] Reusable dashboard template.
* [ ] Reusable chat interface template.
* [ ] Document each example.
* [ ] Verify examples require no host source modifications.
Use these examples to identify genuine SDK gaps instead of adding speculative APIs.
## Phase 12 — Performance and reliability
* [ ] Establish startup performance baseline.
* [ ] Measure runtime initialization.
* [ ] Measure application launch latency.
* [ ] Measure storage performance.
* [ ] Measure renderer performance.
* [ ] Profile memory usage.
* [ ] Audit unnecessary React re-renders.
* [ ] Optimize large collections.
* [ ] Implement appropriate lazy loading.
* [ ] Audit runtime resource cleanup.
* [ ] Audit event subscription cleanup.
* [ ] Audit network request cancellation.
* [ ] Validate repeated application execution.
* [ ] Validate background and foreground transitions.
* [ ] Validate recovery after interrupted operations.
* [ ] Add regression tests for discovered defects.
Optimize measured bottlenecks rather than speculative performance problems.
## Phase 13 — Standalone iOS distribution
* [ ] Identify capabilities unavailable in Expo Go.
* [ ] Determine whether a development build is necessary.
* [ ] Audit native dependency requirements.
* [ ] Audit Apple entitlement requirements.
* [ ] Configure GitHub Actions macOS build workflow.
* [ ] Establish reproducible iOS build configuration.
* [ ] Generate signable IPA.
* [ ] Validate SideStore installation.
* [ ] Validate application identity and signing behavior.
* [ ] Validate persistent data across updates.
* [ ] Validate standalone JavaScript execution.
* [ ] Validate standalone WebAssembly execution.
* [ ] Validate standalone SDK capabilities.
* [ ] Document installation and update process.
* [ ] Preserve Expo Go development compatibility where practical.
## Phase 14 — Stable release
* [ ] Complete automated regression suite.
* [ ] Complete physical iPhone validation.
* [ ] Complete runtime security audit.
* [ ] Complete permission enforcement audit.
* [ ] Complete package integrity audit.
* [ ] Complete dependency audit.
* [ ] Complete performance review.
* [ ] Complete UI and UX refinement.
* [ ] Complete accessibility review.
* [ ] Complete SDK documentation.
* [ ] Complete mini-app development documentation.
* [ ] Complete installation documentation.
* [ ] Complete architecture documentation.
* [ ] Establish stable versioned SDK.
* [ ] Publish stable baseline release.
* [ ] Archive known-good release artifacts.
## Future capabilities — POTENTIAL.md
Not required for the initial stable release.
- Lua runtime.
- Additional WASM language toolchains.
- Git integration within the editor.
- GitHub repository imports.
- AI-assisted application development.
- BYOK model providers.
- Remote MCP integrations.
- Extension marketplace.
- Package dependency resolution.
- Application-to-application messaging.
- Automation and scheduling within iOS limitations.
- Home-screen widgets.
- Shortcuts integration.
- Custom visual component development.
- Cross-device synchronization.
- Additional native capabilities.
Evaluate these individually against real requirements, iOS restrictions and maintenance cost.
## Mandatory batch completion gate
Every implementation batch must satisfy applicable checks:
* [ ] Relevant engineering skills activated.
* [ ] Relevant detailed skill references loaded.
* [ ] Existing implementation inspected.
* [ ] Existing libraries evaluated before writing replacements.
* [ ] Implementation completed.
* [ ] TypeScript validation passed.
* [ ] Expo dependency compatibility passed.
* [ ] Relevant automated tests passed.
* [ ] Security and permission boundaries reviewed.
* [ ] UI implementation reviewed and refined.
* [ ] Physical-device testing instructions provided.
* [ ] Actual test results recorded.
* [ ] Known limitations documented.
* [ ] ROADMAP.md updated.
* [ ] STATUS.md updated.
* [ ] CHANGELOG.md updated.
* [ ] Architecture documentation updated when necessary.
* [ ] Changes committed or packaged.
Mark only completed and supported tasks as complete. Distinguish implementation, automated validation and physical-device validation.
## Planning protocol
ROADMAP.md is the permanent master roadmap. Never replace it with a single batch plan.
PLAN.md contains only the current implementation batch, including: goal, scope, roadmap checkpoint identifiers, implementation checklist, acceptance criteria, technical decisions, affected files, validation commands, known blockers.
Archive completed batch plans when useful.
Work incrementally. Complete related checkpoints together, preserve existing functionality, and avoid unnecessary repository-wide rewrites.
Dependencies between phases may justify moving a checkpoint earlier, but document the reason.
The ultimate acceptance criterion is installing, editing and executing independently developed mini-apps without modifying or recompiling ADHDMaxx.


## Workspace redesign batch — 0.41.7 (B-10, H-01, H-05, H-08)
- [x] Neutral charcoal and light workspace tokens, adaptive grid, compact and grouped lists.
- [x] Dedicated edit sheet with persisted order and layout selection.
- [ ] Device review: layout density, long labels, custom icon and wallpaper contrast, sheet and search ergonomics.
- [ ] Drag-and-drop ordering and optional launcher dock (separate future batch).
