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
- [ ] B-05 Consistent iconography
- [ ] B-06 Complete light and dark themes
- [~] B-07 Native navigation and transitions
- [~] B-08 Safe areas and keyboard behavior
- [ ] B-09 Accessibility and dynamic text
- [ ] B-10 Polished screen layouts

## C. Mini-app management
- [x] C-01 Create, rename, duplicate and delete
- [x] C-02 Search and sorting
- [x] C-03 Pinned applications
- [x] C-04 Stable application identifiers
- [x] C-05 JavaScript file import
- [x] C-06 Manifest v1 support
- [x] C-07 Basic export and sharing
- [ ] C-08 ZIP package import and validation
- [ ] C-09 Multi-file application organization
- [ ] C-10 Folders, tags and collections
- [ ] C-11 Import HTML, CSS and JSON assets
- [ ] C-12 Package import/export round trips

## D. Execution engine
- [x] D-01 WebView JavaScript runtime
- [x] D-02 Host messaging bridge
- [x] D-03 Console capture
- [x] D-04 Stop control
- [ ] D-05 Execution lifecycle and cleanup
- [ ] D-06 Structured errors and results
- [~] D-07 Reliable execution limits
- [~] D-08 Runtime security and isolation
- [ ] D-09 Multi-file JavaScript and modules
- [ ] D-10 TypeScript execution strategy
- [ ] D-11 WebAssembly compatibility experiment
- [ ] D-12 WebAssembly execution support

## E. Application SDK
- [x] E-01 Versioned host API
- [x] E-02 Basic key-value storage
- [x] E-03 Storage permission enforcement
- [ ] E-04 Versioned capability registry
- [ ] E-05 Application-scoped filesystem
- [ ] E-06 Secure credential storage
- [ ] E-07 Permission-controlled networking
- [ ] E-08 Clipboard and sharing
- [ ] E-09 Device information and haptics
- [ ] E-10 Camera and photo access
- [ ] E-11 Notifications and location where supported
- [ ] E-12 Events and subscriptions
- [ ] E-13 Permission management and revocation
- [ ] E-14 SDK type definitions and reference

## F. Mini-app UI rendering
- [x] F-01 Basic HTML/DOM renderer
- [ ] F-02 Local HTML, CSS and JS assets
- [ ] F-03 Theme and safe-area integration
- [ ] F-04 Keyboard and layout integration
- [ ] F-05 Native declarative UI schema
- [ ] F-06 Native component registry
- [ ] F-07 Layouts, text, icons and images
- [ ] F-08 Buttons, menus and sheets
- [ ] F-09 Forms and input controls
- [ ] F-10 Reactive state and events
- [ ] F-11 Mini-app navigation
- [ ] F-12 Renderer validation and diagnostics

## G. Integrated code editor
- [x] G-01 Basic source editing
- [x] G-02 Run and stop controls
- [x] G-03 Console panel
- [ ] G-04 Syntax highlighting
- [ ] G-05 Line numbers and indentation
- [ ] G-06 Undo and redo
- [ ] G-07 Search and replace
- [ ] G-08 File explorer and multi-file editing
- [ ] G-09 Editor preferences
- [ ] G-10 Error locations and log filtering
- [ ] G-11 SDK reference access
- [ ] G-12 Autocomplete and static analysis

## H. Customizable workspaces
- [x] H-01 Grid and list presentation
- [x] H-02 Pinned mini-apps
- [ ] H-03 Multiple workspaces
- [ ] H-04 Workspace switching
- [ ] H-05 Reorderable launchers
- [ ] H-06 Workspace-specific collections
- [ ] H-07 Custom dashboard layouts
- [ ] H-08 Workspace settings and appearance
- [ ] H-09 Workspace persistence
- [ ] H-10 Workspace import and export

## I. Package ecosystem
- [x] I-01 Initial package manifest
- [x] I-02 Stable package identity
- [ ] I-03 Version and SDK compatibility
- [ ] I-04 Package installation and validation
- [ ] I-05 Activation and deactivation
- [ ] I-06 Package updates preserving data
- [ ] I-07 Rollback and uninstall
- [ ] I-08 Reusable SDK modules
- [ ] I-09 Reusable UI components
- [ ] I-10 Reusable application templates
- [ ] I-11 Package integrity checks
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