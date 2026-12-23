---
name: "page-side-agent"
description: "Calm, high-legibility design system for the page-side-agent browser side panel assistant in light and dark modes."
---

## Overview

`page-side-agent` is a browser side-panel AI assistant that lives alongside any website, resizing smoothly from a compact `320px` drawer to a full-window workspace. The interface is calm, utilitarian, and distraction-free—built on quiet neutral surfaces, crisp `1px` structural borders, and a single cobalt accent color reserved for primary actions and active selections. Every interactive row and button respects a `44px` minimum touch target, `14px–15px` body copy for effortless reading, and high-visibility keyboard focus rings. There are no decorative illustrations or ambient gradients.

## Colors

Neutral surfaces step gently from `surface-container-lowest` to `surface-container-high` to separate the side panel chrome, search field, and active conversation without heavy drop shadows. One primary cobalt accent (`primary` / `primary-container`) anchors primary actions ("New chat", active checkboxes, export confirmation), while semantic `error` handles destructive deletion and `success` confirms Notion exports.

```yaml
colors:
  light:
    primary: "#004AC6"
    on-primary: "#FFFFFF"
    primary-container: "#2563EB"
    on-primary-container: "#EEEFFF"
    secondary: "#495C95"
    on-secondary: "#FFFFFF"
    secondary-container: "#EEF0FF"
    on-secondary-container: "#394C84"
    error: "#BA1A1A"
    on-error: "#FFFFFF"
    error-container: "#FFDAD6"
    on-error-container: "#93000A"
    success: "#15803D"
    on-success: "#FFFFFF"
    background: "#FAF8FF"
    on-background: "#191B23"
    surface: "#FAF8FF"
    surface-container-lowest: "#FFFFFF"
    surface-container-low: "#F3F3FE"
    surface-container: "#EDEDF9"
    surface-container-high: "#E7E7F3"
    on-surface: "#191B23"
    on-surface-variant: "#434655"
    outline: "#737686"
    outline-variant: "#C3C6D7"
  dark:
    primary: "#B4C5FF"
    on-primary: "#002A78"
    primary-container: "#2563EB"
    on-primary-container: "#EEEFFF"
    secondary: "#B4C5FF"
    on-secondary: "#182D63"
    secondary-container: "#33467E"
    on-secondary-container: "#DBE1FF"
    error: "#FFB4AB"
    on-error: "#690005"
    error-container: "#93000A"
    on-error-container: "#FFDAD6"
    success: "#4ADE80"
    on-success: "#052E16"
    background: "#11131B"
    on-background: "#E1E2ED"
    surface: "#11131B"
    surface-container-lowest: "#0C0E16"
    surface-container-low: "#191B23"
    surface-container: "#1D1F27"
    surface-container-high: "#282A32"
    on-surface: "#E1E2ED"
    on-surface-variant: "#C3C6D7"
    outline: "#8D90A0"
    outline-variant: "#434655"
```

## Typography

**Red Hat Display** provides clean geometric clarity for panel headers and dialog titles, paired with **Instrument Sans** at `14px–15px` for conversation rows, message previews, and controls. **Source Code Pro** is reserved for tabular timestamps and code snippets.

```yaml
typography:
  headline-md:
    fontFamily: "Red Hat Display"
    fontSize: 20px
    fontWeight: 600
    lineHeight: 26px
    letterSpacing: -0.2px
  title-md:
    fontFamily: "Red Hat Display"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 22px
    letterSpacing: -0.1px
  title-sm:
    fontFamily: "Instrument Sans"
    fontSize: 15px
    fontWeight: 600
    lineHeight: 20px
  body-lg:
    fontFamily: "Instrument Sans"
    fontSize: 15px
    fontWeight: 400
    lineHeight: 22px
  body-md:
    fontFamily: "Instrument Sans"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
  label-lg:
    fontFamily: "Instrument Sans"
    fontSize: 14px
    fontWeight: 500
    lineHeight: 20px
  label-sm:
    fontFamily: "Instrument Sans"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.2px
  mono-sm:
    fontFamily: "Source Code Pro"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 16px
```

## Layout & Spacing

A `4px` base grid governs all spacing. Inside the side panel, `12px` (`gutter-md`) and `16px` (`gutter-lg`) padding keep dense lists comfortable without wasting horizontal space at `320px`. Below `720px`, the conversation history list occupies the full panel width with a back arrow to return to the active chat. Above `720px`, the history list locks into a `280px` left column beside the open conversation. All clickable rows, buttons, and icon triggers maintain at least `44px` height or touch area.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 12px
  gutter-lg: 16px
  gutter-xl: 24px
  section: 32px
  touch-target: 44px
```

## Elevation & Depth

Hierarchy relies on tonal surface stepping (`surface-container-lowest` for cards/inputs, `surface-container-low` for sidebars, `surface-container` for hover and active rows) paired with crisp `1px` `outline-variant` hairlines. Floating confirmation dialogs, export sheets, and context menus use subtle, tight shadows alongside a `1px` border so they remain distinct in both light and dark modes. No backdrop blur or glassmorphism is used.

## Shapes

Corners are restrained and consistent across nested controls: `8px` (`DEFAULT`) for list rows, buttons, and search inputs, `12px` (`md`) for dialogs and bottom sheets, and `full` for toggles and status pills.

```yaml
rounded:
  sm: 6px
  DEFAULT: 8px
  md: 12px
  lg: 16px
  full: 9999px
```

## Motion & Micro-interaction

Transitions are crisp and immediate. Row hover states, focus rings, and checkbox toggles respond in `100ms`, while confirmation dialogs and export sheets enter over `200ms` with a decelerating curve. `prefers-reduced-motion` is respected across all state changes.

```yaml
motion:
  state-change:
    duration: 100ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 200ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 150ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

Copy is direct, calm, and concise. Sentence case is used everywhere—headings, buttons, group labels ("Today", "Yesterday", "Previous 7 days", "Older"), and menu actions ("New chat", "Export to Notion", "One page per chat"). Destructive confirmations state the exact consequence plainly ("Delete 3 chats? They are removed from this browser and can't be recovered."). Empty states use one friendly line paired with a clear primary action.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **List** → `@components/list.html` — `list-single`, `list-two-line`, `list-leading-icon`, `list-trailing-action`, `list-interactive`, `list-interactive-2`
- **Modal** → `@components/modal.html` — `modal-standard`, `modal-alert`, `modal-drawer`
- **Searchbar** → `@components/searchbar.html` — `searchbar-standard`, `searchbar-with-suggestions`
- **Toast** → `@components/toast.html` — `toast-success`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`
