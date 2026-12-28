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
