---
name: "MicroOS Claude iOS — Design System"
description: "An Anthropic Claude iOS-inspired design system for a native iPhone micro-app operating environment and script launcher: neutral warm-gray and alabaster surfaces, crisp hairline borders, monochrome outline icons, editorial serif headings, and restrained Claude orange accents."
---

## Overview

MicroOS brings the calm, understated precision of the Anthropic Claude iOS app to a native iPhone scripting environment and customizable micro-app launcher. Instead of rustic or multicoloured themes, it relies on neutral charcoal and alabaster surfaces, subtle `1px` borders, monochrome outline iconography, editorial serif workspace headings, and restrained Claude orange (`#D97757` / `#C6613F`) reserved strictly for key actions and active states.

- **Brand Personality:** Calm, intellectual, restrained, and native iOS.
- **Design Style:** Neutral warm-gray (`#262624` / `#30302E` / `#393937`) in dark mode and clean alabaster (`#FAF9F5` / `#F0EEE6` / `#FFFFFF`) in light mode, paired with crisp `1px` borders (`#41413D` / `#E5E3DA`), monochrome outline icons, and minimal `#D97757` / `#C6613F` accents.

## Colors

All backgrounds and surfaces are strictly neutral. No brown-black surfaces, peach washes, or multicoloured earthy icon fills.

```yaml
colors:
  claude-orange: "#D97757"
  action-orange: "#C6613F"
  light:
    primary: "#141413"
    on-primary: "#FFFFFF"
    primary-container: "#C6613F"
    on-primary-container: "#151515"
    secondary: "#73726C"
    on-secondary: "#FFFFFF"
    secondary-container: "#F0EEE6"
    on-secondary-container: "#141413"
    error: "#BA1A1A"
    on-error: "#FFFFFF"
    background: "#FAF9F5"
    on-background: "#141413"
    surface: "#FAF9F5"
    surface-container-lowest: "#FFFFFF"
    surface-container-low: "#F0EEE6"
    surface-container: "#F0EEE6"
    surface-container-high: "#FFFFFF"
    surface-container-highest: "#E5E3DA"
    on-surface: "#141413"
    on-surface-variant: "#73726C"
    outline: "#73726C"
    outline-variant: "#E5E3DA"
  dark:
    primary: "#D97757"
    on-primary: "#141413"
    primary-container: "#C6613F"
    on-primary-container: "#151515"
    secondary: "#B0AEA5"
    on-secondary: "#262624"
    secondary-container: "#30302E"
    on-secondary-container: "#E5E4DF"
    error: "#FFB4AB"
    on-error: "#690005"
    background: "#262624"
    on-background: "#E5E4DF"
    surface: "#262624"
    surface-container-lowest: "#262624"
    surface-container-low: "#30302E"
    surface-container: "#30302E"
    surface-container-high: "#393937"
    surface-container-highest: "#41413D"
    on-surface: "#E5E4DF"
    on-surface-variant: "#B0AEA5"
    outline: "#B0AEA5"
    outline-variant: "#41413D"
```

## Typography

Editorial serif headings (**Crimson Pro**) for prominent workspace titles, paired with **PT Sans** (Google Font substitute for Apple's SF Pro) for native iOS interface controls and **Source Code Pro** for compact tabular metrics (`tabular-nums`).

```yaml
typography:
  display-lg:
    fontFamily: "Crimson Pro"
    fontSize: 36px
    fontWeight: 500
    lineHeight: 40px
    letterSpacing: -0.6px
  display-lg-mobile:
    fontFamily: "Crimson Pro"
    fontSize: 30px
    fontWeight: 500
    lineHeight: 34px
    letterSpacing: -0.4px
  headline-lg:
    fontFamily: "Crimson Pro"
    fontSize: 24px
    fontWeight: 500
    lineHeight: 28px
    letterSpacing: -0.3px
  headline-md:
    fontFamily: "Crimson Pro"
    fontSize: 20px
    fontWeight: 500
    lineHeight: 24px
    letterSpacing: -0.2px
  title-lg:
    fontFamily: "PT Sans"
    fontSize: 17px
    fontWeight: 700
    lineHeight: 22px
    letterSpacing: -0.1px
  title-md:
    fontFamily: "PT Sans"
    fontSize: 15px
    fontWeight: 700
    lineHeight: 20px
    letterSpacing: 0px
  title-sm:
    fontFamily: "PT Sans"
    fontSize: 13px
    fontWeight: 700
    lineHeight: 18px
    letterSpacing: 0px
  body-lg:
    fontFamily: "PT Sans"
    fontSize: 15px
    fontWeight: 400
    lineHeight: 21px
    letterSpacing: 0px
  body-md:
    fontFamily: "PT Sans"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 19px
    letterSpacing: 0px
  body-sm:
    fontFamily: "PT Sans"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 16px
    letterSpacing: 0.1px
  label-lg:
    fontFamily: "PT Sans"
    fontSize: 13px
    fontWeight: 700
    lineHeight: 18px
    letterSpacing: 0px
  label-md:
    fontFamily: "PT Sans"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 16px
    letterSpacing: 0.1px
  label-sm:
    fontFamily: "PT Sans"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 14px
    letterSpacing: 0.1px
  mono-md:
    fontFamily: "Source Code Pro"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 18px
    letterSpacing: 0px
  mono-sm:
    fontFamily: "Source Code Pro"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 15px
    letterSpacing: 0px
```

## Layout & Spacing

Designed for native iPhone (`390px` width) on a `4px` base grid with `16px` page margins.

```yaml
spacing:
  gutter-2xs: 4px
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 12px
  gutter-lg: 16px
  gutter-xl: 20px
  section: 24px
  page-margin: 16px
```

## Shapes

```yaml
rounded:
  xs: 6px
  sm: 8px
  DEFAULT: 12px
  md: 16px
  lg: 20px
  xl: 24px
  full: 9999px
```

## Motion & Micro-interaction

```yaml
motion:
  state-change:
    duration: 100ms
    delay: 0ms
    timingFunction: ease-out
```
