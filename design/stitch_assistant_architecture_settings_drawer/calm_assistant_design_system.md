---
name: "Calm Assistant"
description: "A quiet, plain-spoken design system for an AI assistant settings drawer and companion site controls across light and dark modes."
---

## Overview

Calm Assistant is built for people configuring an AI helper on a website without wanting to wade through technical jargon or cluttered dashboards. The interface feels like a quiet, well-organized notebook: generous breathing room, soft warm-neutral surfaces, crisp 1px borders, and progressive disclosure that keeps advanced details tucked away until asked for. Every interactive control meets a 44px minimum touch target so it works effortlessly on both narrow mobile drawers (360px) and wide desktop drawers (up to 1400px).

## Colors

The palette uses a muted sage-neutral anchor (`#4A6B5D`) paired with warm paper-like light surfaces and deep, low-halate charcoal dark surfaces. Status dots (`idle`, `working`, `done`) carry semantic meaning only and are never used decoratively.

```yaml
colors:
  status-idle: "#8F918F"
  status-working: "#B47B2B"
  status-done: "#3D7A5A"
  light:
    primary: "#57615B"
    on-primary: "#F0FAF3"
    primary-container: "#DBE5DE"
    on-primary-container: "#4B544F"
    secondary: "#5C605D"
    on-secondary: "#F7F9F6"
    secondary-container: "#E1E3E0"
    on-secondary-container: "#4F5250"
    tertiary: "#566344"
    on-tertiary: "#EFFFD6"
    tertiary-container: "#EAF9D1"
    on-tertiary-container: "#536041"
    error: "#9F403D"
    on-error: "#FFF7F6"
    error-container: "#FFDAD7"
    on-error-container: "#752121"
    surface: "#FBF9F7"
    surface-container-lowest: "#FFFFFF"
    surface-container-low: "#F5F3F1"
    surface-container: "#EFEEEB"
    surface-container-high: "#E8E8E6"
    on-surface: "#313331"
    on-surface-variant: "#5D5F5D"
    outline: "#797B79"
    outline-variant: "#D9DAD7"
  dark:
    primary: "#BFC9C2"
    on-primary: "#39423E"
    primary-container: "#404944"
    on-primary-container: "#C9D3CC"
    secondary: "#9C9F9B"
    on-secondary: "#1D211F"
    secondary-container: "#393C3A"
    on-secondary-container: "#BDC0BD"
    tertiary: "#F0FFD6"
    on-tertiary: "#566344"
    tertiary-container: "#E2F1C8"
    on-tertiary-container: "#4E5B3C"
    error: "#EE7D77"
    on-error: "#490106"
    error-container: "#7F2927"
    on-error-container: "#FF9993"
    surface: "#0E0E0E"
    surface-container-lowest: "#000000"
    surface-container-low: "#131413"
    surface-container: "#181A19"
    surface-container-high: "#1E201F"
    on-surface: "#E5E6E3"
    on-surface-variant: "#AAABA9"
    outline: "#747674"
    outline-variant: "#2A2D2B"
```

## Typography

**Alata** brings a calm, geometric warmth to section titles and drawer headings. **Instrument Sans** handles all interface labels, descriptions, and form controls with high legibility at compact sizes. **Red Hat Mono** is reserved strictly for the Developer view technical log and masked API key fields, using `tabular-nums` for aligned timestamps.

```yaml
typography:
  display-lg:
    fontFamily: "Alata"
    fontSize: 36px
    fontWeight: 400
    lineHeight: 44px
    letterSpacing: -0.5px
  display-lg-mobile:
    fontFamily: "Alata"
    fontSize: 28px
    fontWeight: 400
    lineHeight: 36px
    letterSpacing: -0.25px
  headline-lg:
    fontFamily: "Alata"
    fontSize: 24px
    fontWeight: 400
    lineHeight: 32px
    letterSpacing: -0.25px
  headline-md:
    fontFamily: "Alata"
    fontSize: 18px
    fontWeight: 400
    lineHeight: 26px
    letterSpacing: -0.15px
  title-md:
    fontFamily: "Instrument Sans"
    fontSize: 15px
    fontWeight: 600
    lineHeight: 22px
    letterSpacing: 0px
  body-md:
    fontFamily: "Instrument Sans"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Instrument Sans"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 18px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Instrument Sans"
    fontSize: 14px
    fontWeight: 500
    lineHeight: 20px
    letterSpacing: 0px
  label-sm:
    fontFamily: "Instrument Sans"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.1px
  mono-sm:
    fontFamily: "Red Hat Mono"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 19px
    letterSpacing: 0px
```

## Layout & Spacing

The layout uses a responsive fluid grid inside drawers (`360px` to `1400px`) on a strict 4px/8px spacing rhythm. Narrow widths stack cards in a single column; wider drawers (`>= 640px`) place helper cards side by side in two or three columns. Every interactive target maintains at least `44px` in height.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 12px
  gutter-lg: 16px
  gutter-xl: 24px
  section: 32px
  page-margin: 24px
```

## Elevation & Depth

Hierarchy relies on tonal surface stepping (`surface` → `surface-container-low` → `surface-container-lowest`) and crisp 1px `outline-variant` borders rather than heavy drop shadows. Slide-over drawers use a subtle, diffused scrim and a clean edge border to separate from the underlying website.

## Shapes

Corners are softly rounded to feel approachable without looking playful. Cards use `14px` (`lg`), inputs and compact panels use `10px` (`md`), and small chips or buttons use `8px` (`sm`). Status indicators and toggles are full pills (`9999px`).

```yaml
rounded:
  sm: 8px
  DEFAULT: 10px
  md: 10px
  lg: 14px
  xl: 20px
  full: 9999px
```

## Motion & Micro-interaction

Motion is quiet and purposeful. Interactive hover and toggle states settle within 150ms, while drawers slide in with a gentle deceleration curve (`240ms`). Only the `working` status dot pulses gently to show live progress; nothing else loops. Respect `prefers-reduced-motion`.

```yaml
motion:
  state-change:
    duration: 150ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 240ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 180ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

- **Tone of voice:** Calm, plain-spoken, and reassuring. Never use AI jargon like "orchestrator", "LLM", "agentic", "RAG", or "system prompt" in user-facing copy; say "this site's assistant", "partner sites", "instructions", and "what it did this session".
- **Capitalisation:** Sentence case for all headings, labels, buttons, and status pills.
- **Button and action labels:** Short verb phrases naming the outcome (`Change`, `Test connection`, `Save key`, `Copy log`).
- **Empty states:** When no partner sites are connected, replace the list with one friendly, reassuring sentence explaining that questions stay on this site.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Drawer** → `@components/drawer.html` — `drawer-left`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
- **Toggle** → `@components/toggle.html` — `toggle-standard`, `toggle-label`, `toggle-description`
