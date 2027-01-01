# Design

## Principles
- Apple-native iOS: system navigation, sheets, action sheets, switches, search.
- Claude influences dark colours only. Light and System appearance are preserved.
- System font (Menlo for code), SF Symbols, Dynamic Type, 44 pt touch targets.
- Compact grouped layouts. No copied branding.

## Colour (`src/theme.ts`, used through `color` in `src/ui.tsx`)
| Role | `color` | Dark | Light |
|---|---|---|---|
| Screen | bg | #262624 | systemBackground |
| Card, row group | fill | #30302E | secondarySystemBackground |
| Raised | elevated | #393937 | systemGray5 |
| Text | text | #FAF9F5 | label |
| Secondary text | dim | #B0AEA5 | secondaryLabel |
| Separator | line | #41413D | separator |
| Accent | tint | #E08266 (Claude orange, lifted for 4.5:1 on cards) | systemBlue |
| On accent | onTint | #141413 | white |
| Destructive | danger | #FFB4AB | systemRed |
| Warning | warn | #E5B567 | systemOrange |

Screens use `color`, never hex literals. User-chosen app and workspace accents stay iOS system colours. Guest HTML defaults (`PAGE_CSS`) are part of the mini-app surface and are reviewed under R50.

## Spacing and shape
`space` 4 / 8 / 16 / 24; `size.radius` 12; `size.touch` 44; `size.row` 52.

## Components
`Section` draws inset separators and takes a `footer`; `Row` takes `icon`, `tile` and `onPress`. Destructive actions use `confirmDestructive`.
`Section`, `Row`, `Action`, `Field`, `State`, `Icon` (`src/ui.tsx`); `Preview`, `Sheet`, `MenuRow`, `Chips`, `Tile`, `Squircle`, `IconPicker` (`src/launcher.tsx`).

## Updates
- Host releases arrive as patches and show once as a What’s New sheet: title, symbol rows, Continue, no legal or privacy text. Tests live on their own page; the sheet links to it only for `vital` checks. Expo Go cannot install native updates and no screen implies it.
- Mini-app updates come from a picked file. There is no remote availability check; the sheet compares versions.

## Screen inventory and references
The folder is `References/` (the console one is named `Console ` with a trailing space).

| Screen | File | Reference | Items |
|---|---|---|---|
| Launcher | app/index.tsx | Workspace/{classic,compact}appgriddark, {compact,grouped}applistdark .html | R10, R11 |
| Workspace edit/settings | app/index.tsx, app/workspace.tsx | Workspace/workspaceeditdark.html | R12, R21 |
| Global settings | app/settings.tsx | Settings/ screenshot (dark: icon rows, large section headers), apple-settings webp (inset separators, footers) | R20 |
| Permissions, SDK reference, Testing | app/permissions, reference, testing | none | R22 |
| Update/what's new | src/install-flow.ts (alerts only), app/whatsnew.tsx | Update/*.webp (light "What's New" sheets: title, symbol rows, full-width button) | R30–R32 |
| Saved data | app/data/[id].tsx | none | P-L03 |
| Run console | app/run/[id].tsx | Console/ screenshot (sheet, centred empty state, overflow menu) | R40, R41 |
| Editor, file explorer | app/edit/[id].tsx | only the background of the console screenshot | R42 |

Missing or ambiguous:
- No reference for permissions, SDK reference, editor, file explorer or mini-app run chrome.
- Update references are light and show release notes only: nothing for progress, failure or rollback.
- Workspace references use Crimson Pro and PT Sans; the system font rule wins.
- Settings screenshot rows (Python packages, shell, remote push) are not features to add.

## Host audit and delivery order

1. Keep the native stack, dynamic palette, SF Symbols, 44 pt actions and editor gear. Use hairline dividers and a shared small section heading. Keep guest views and runtime controls independent.
2. Home currently splits rows after folding mixed folders, hiding scripts under Apps. Partition before grouping. Project each section from one workspace and inherit legacy settings until changed.
3. Bring layout and sorting out of edit mode. Retain existing compact grids and wide tiles. Add dense code rows, scoped favorites, recent launches and selection without touching project paths.
4. Keep Settings and Add in the navigation bar. Switch sections in place and preserve native search. Present contextual actions through the existing sheet.
5. Prioritize preferences over release metadata. Make SDK browsing lazy and permission lookup searchable. Keep install trust decisions and destructive confirmations explicit.
6. Reuse Expo haptics, native stack gestures and keyboard dismissal. Honor reduced motion during rearrangement and release timers when leaving.
7. Index manual order and folder membership. Avoid building edit geometry while browsing.
8. Exercise migration and projections in Node. Verify interactive transitions, keyboard, appearance and VoiceOver on iPhone before release.

### Decisions and limits

Apps and Scripts are section projections of a single installation library. Each workspace remembers its last section. A section without preferences inherits the older workspace values. Saving a section snapshots those values, leaving the other section untouched. Existing `host.launcher.get()` reports the selected section's appearance; explicit workspace-wide `host.launcher.set()` layout, shape and name-visibility changes update both sections without clearing their other preferences. The existing grid key means Launcher. Classic uses a smaller icon cap. Compact is the developer row layout. Legacy compact grids and wide tiles remain selectable. Grouped assigns an item to pinned, folder, first tag or section in that order. Larger accessibility sizes switch grids to rows.

Pins, item icons, tags and folder membership remain installation metadata across workspaces. Favorites, order and up to 30 recent launcher opens belong to the section. Recents count attempts, including runs that fail, and stay local. Search spans both sections as you switch. Tag and quick filters last for the current workspace session. Scroll offset resets on section switch. Workspace saves only update the library index. Export excludes history and photo backgrounds and remaps section references on import.

The host keeps the native stack and existing contextual sheet. Dragging to the edit target opens a folder picker. Direct drops onto another icon, cross-app drag and spring-loaded folders are outside this implementation. Browse rows and SDK reference groups are virtualized. Edit mode and open folder contents still render all their children. The preview approximates layout and does not simulate grouping. Native refresh rates, drag performance and text clipping require measurement on iPhone.

### Device acceptance

1. In Settings → What to test → Workspace, tap Open launcher once. Check the mixed Samples folder and run Beacon. Go back and choose Recent on Scripts. Expect Beacon first. Return to All.
2. Try Launcher, Grouped, List, Compact and Classic on Apps. Check the same two apps remain accessible. Choose different density, photo, size and sort on Scripts, relaunch and verify both sections. Confirm existing installations and older workspace orders are intact.
3. In Launcher long-press Compass, favorite and pin it. Enter Edit, drag to the folder target and choose Samples. Cancel a second drag and verify order. Select multiple items from the sliders and remove them from the folder. Confirm the other section remains intact.
4. Search a file path in a multi-file project, collapse folders, edit code, dismiss the keyboard, run and return. Check console filtering, permission lookup and SDK search. Export a workspace and reimport. Expect one new workspace referencing the same installations.
5. Repeat with light and dark appearance, largest text, VoiceOver and Reduce Motion. Check native back swipe, modal dismissal, folder drop cancellation, safe areas and scrolling in a large library. Record screenshots and frame timings on a ProMotion device before claiming performance improvements.
