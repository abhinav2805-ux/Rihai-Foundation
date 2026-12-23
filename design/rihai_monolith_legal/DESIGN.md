---
name: RIHAI Monolith Legal
colors:
  surface: '#fbf9f9'
  surface-dim: '#dbdad9'
  surface-bright: '#fbf9f9'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#f5f3f3'
  surface-container: '#efeded'
  surface-container-high: '#e9e8e7'
  surface-container-highest: '#e3e2e2'
  on-surface: '#1b1c1c'
  on-surface-variant: '#4c4546'
  inverse-surface: '#303031'
  inverse-on-surface: '#f2f0f0'
  outline: '#7e7576'
  outline-variant: '#cfc4c5'
  surface-tint: '#5e5e5e'
  primary: '#000000'
  on-primary: '#ffffff'
  primary-container: '#1b1b1b'
  on-primary-container: '#848484'
  inverse-primary: '#c6c6c6'
  secondary: '#5f5e5e'
  on-secondary: '#ffffff'
  secondary-container: '#e2dfde'
  on-secondary-container: '#636262'
  tertiary: '#000000'
  on-tertiary: '#ffffff'
  tertiary-container: '#1b1b1b'
  on-tertiary-container: '#848484'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#e2e2e2'
  primary-fixed-dim: '#c6c6c6'
  on-primary-fixed: '#1b1b1b'
  on-primary-fixed-variant: '#474747'
  secondary-fixed: '#e5e2e1'
  secondary-fixed-dim: '#c8c6c5'
  on-secondary-fixed: '#1c1b1b'
  on-secondary-fixed-variant: '#474746'
  tertiary-fixed: '#e2e2e2'
  tertiary-fixed-dim: '#c6c6c6'
  on-tertiary-fixed: '#1b1b1b'
  on-tertiary-fixed-variant: '#474747'
  background: '#fbf9f9'
  on-background: '#1b1c1c'
  surface-variant: '#e3e2e2'
typography:
  headline-xl:
    fontFamily: Inter, 'Noto Sans Devanagari', sans-serif
    fontSize: 40px
    fontWeight: '600'
    lineHeight: 48px
    letterSpacing: -0.025em
  headline-xl-mobile:
    fontFamily: Inter, 'Noto Sans Devanagari', sans-serif
    fontSize: 32px
    fontWeight: '600'
    lineHeight: 38px
    letterSpacing: -0.02em
  headline-lg:
    fontFamily: Inter, 'Noto Sans Devanagari', sans-serif
    fontSize: 30px
    fontWeight: '600'
    lineHeight: 36px
    letterSpacing: -0.02em
  headline-lg-mobile:
    fontFamily: Inter, 'Noto Sans Devanagari', sans-serif
    fontSize: 24px
    fontWeight: '600'
    lineHeight: 30px
    letterSpacing: -0.015em
  headline-md:
    fontFamily: Inter, 'Noto Sans Devanagari', sans-serif
    fontSize: 20px
    fontWeight: '600'
    lineHeight: 26px
    letterSpacing: -0.01em
  headline-sm:
    fontFamily: Inter, 'Noto Sans Devanagari', sans-serif
    fontSize: 16px
    fontWeight: '600'
    lineHeight: 22px
    letterSpacing: -0.005em
  body-lg:
    fontFamily: Inter, 'Noto Sans Devanagari', sans-serif
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
    letterSpacing: -0.005em
  body-md:
    fontFamily: Inter, 'Noto Sans Devanagari', sans-serif
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 20px
    letterSpacing: 0em
  body-sm:
    fontFamily: Inter, 'Noto Sans Devanagari', sans-serif
    fontSize: 12px
    fontWeight: '400'
    lineHeight: 16px
    letterSpacing: 0em
  label-md:
    fontFamily: Inter, 'Noto Sans Devanagari', sans-serif
    fontSize: 13px
    fontWeight: '500'
    lineHeight: 16px
    letterSpacing: 0.01em
  label-sm:
    fontFamily: Inter, 'Noto Sans Devanagari', sans-serif
    fontSize: 11px
    fontWeight: '600'
    lineHeight: 14px
    letterSpacing: 0.04em
  code-sm:
    fontFamily: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace
    fontSize: 12px
    fontWeight: '400'
    lineHeight: 16px
    letterSpacing: 0em
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  gutter: 1rem
  gutter-desktop: 1.5rem
  margin: 1rem
  margin-tablet: 2rem
  margin-desktop: 3rem
  space-xs: 0.25rem
  space-sm: 0.5rem
  space-md: 1rem
  space-lg: 1.5rem
  space-xl: 2rem
  space-2xl: 3rem
---

## Brand & Style

The brand personality is institutional, uncompromised, and utilitarian. Designed for critical civic and legal infrastructure, the interface strips away decorative flourishes to present justice, advocacy, and legal assistance with profound clarity and authority. The emotional response must evoke immense trust, swift operational competence, and institutional solemnity.

Drawing heavily from modern high-craft monochromatic software ecosystems (Linear, Vercel, Notion, shadcn/ui), the aesthetic pairs strict minimalism with high-density informational clarity. There are no chromatic accents, gradients, or emotional color markers; contrast, strict spatial rhythm, precise micro-borders, and typographic weight communicate status, state, and interaction.

## Colors

The system uses an absolute monochromatic scale with zero chromatic intrusion. Color is never relied upon to signify state; instead, visual distinction is achieved via typographic contrast, fills, borders, and structural hierarchy.

- **Primary Canvas**: `#FFFFFF` provides a clean, clinical base.
- **Secondary Canvas**: `#FAFAFA` establishes subtle canvas grouping and nested sections.
- **Muted Surface**: `#F5F5F5` used for inset inputs, inactive badges, secondary table rows, and key containers.
- **Structural Borders**: `#E5E5E5` provides deliberate 1px separation across all components.
- **Text & Foreground**:
  - Primary text: `#171717` (Charcoal) for high contrast and extreme legibility.
  - Secondary text: `#525252` for metadata, captions, and secondary actions.
  - Muted text: `#737373` for placeholders, breadcrumbs, and timestamps.
  - Action / Accent text: `#000000` (Pure Black) reserved for primary actions, active tabs, and dominant states.
- **Disabled**: `#D4D4D4` for borders and typography on inactive controls.

## Typography

Typography prioritizes bilingual clarity across English (Inter) and Hindi (Noto Sans Devanagari). Both typefaces share vertical metrics and open counters, ensuring visual parity in multilingual legal dockets, bail status forms, and rights documentation.

- Headings use medium to semi-bold weights with slight negative letter tracking to mirror high-precision engineering software.
- Labels (`label-sm`) default to uppercase tracking (`0.04em`) when applied to category markers, statuses, or micro-indicators.
- Monospaced typography is reserved for case numbers, FIR references, penal code sections, and legal timestamps.

## Layout & Spacing

Layout follows a strict 8-point spatial system mapped directly to rem increments. Information density is intentionally high, calibrated to legal operational workflows rather than consumer marketing layouts.

- **Grid Architecture**: 
  - **Desktop (1024px+)**: 12-column responsive fluid grid pinned to a maximum width of `1280px` or full-bleed split dashboards, using `1.5rem` gutters and `3rem` outer margins.
  - **Tablet (768px - 1023px)**: 8-column layout with `1rem` gutters and `2rem` margins.
  - **Mobile (0 - 767px)**: 4-column layout with `1rem` gutters and `1rem` margins.
- **Vertical Rhythm**: Content blocks, form groupings, and nested list items stack using predictable steps: `0.5rem` (`space-sm`) for compact relations, `1rem` (`space-md`) for intra-group divisions, and `1.5rem` (`space-lg`) between discrete structural modules.

## Elevation & Depth

This design system avoids colored shadows, soft drop glows, and blur effects. Depth and hierarchy rely exclusively on tonal layering, subtle background contrast, and razor-sharp 1px structural outlines:

- **Surface Layering**: The primary canvas rests on `#FFFFFF`. Raised surfaces and interactive containers utilize `#FAFAFA` or `#FFFFFF` enclosed by a solid 1px border (`#E5E5E5`).
- **Low-Contrast Outlines**: Every interactive element, popover, modal dialog, and dropdown uses a `#E5E5E5` 1px border. 
- **Shadowless Architecture**: Elevation is conveyed by sharp tonal shifts (e.g., `#FFFFFF` elevated over a `#FAFAFA` base) and hairline borders. Dropdowns and modals employ a strictly neutral, subtle contact edge: `0px 1px 2px rgba(0, 0, 0, 0.05)`, used strictly to visually decouple floating dialogs from identical white backgrounds.

## Shapes

The shape system is strictly set to an 8px (`0.5rem`) baseline radius across standard cards, form inputs, dialogs, and primary buttons. 

- **Containers & Controls**: Inputs, buttons, and alert modules take standard `0.5rem` (8px) corners.
- **Nested & Minor Elements**: Nested badges, tags, and small control handles inherit `0.25rem` (4px) to preserve visual hierarchy inside parent cards.
- **Large Panels**: Modals and major sheet drawers scale to `0.75rem` (12px) to soften large architectural boundaries without deviating from clean geometric precision.

## Components

### Buttons
- **Primary**: Solid `#000000` fill with `#FFFFFF` text. Hover shifts to `#171717`. Active state scales subtly (99%). 8px corner radius.
- **Secondary**: Solid `#FFFFFF` fill with 1px `#E5E5E5` border and `#171717` text. Hover triggers `#FAFAFA` background and `#000000` text.
- **Ghost / Tertiary**: No border or background; `#525252` text changing to `#000000` text with `#F5F5F5` background on hover.
- **Disabled**: `#F5F5F5` fill, `#D4D4D4` text, no pointer events.

### Input Fields & Controls
- **Text Inputs**: `#FFFFFF` background, 1px `#E5E5E5` border, `#171717` text, and `#737373` placeholder. Height is strictly 40px with `space-md` horizontal padding. Focus state switches border to 1px `#000000` with an optional 1px outline offset.
- **Checkboxes & Radios**: 16px square/circle with a 1px `#E5E5E5` border. When checked, container fills `#000000` with a sharp white checkmark or center pip.
- **Toggle Switches**: 36px wide by 20px high. Unchecked is `#E5E5E5` track; checked is `#000000` track with a `#FFFFFF` thumb.

### Chips & Badges
- **Status Badges**: Monochromatic status encoding using fill and typography weight.
  - Active / Urgent: `#000000` fill with `#FFFFFF` text (`label-sm`).
  - Pending / Review: 1px `#171717` border with `#171717` text on `#FFFFFF`.
  - Inactive / Archived: `#F5F5F5` fill with `#737373` text.

### Cards & Panels
- **Standard Card**: `#FFFFFF` background, 1px `#E5E5E5` border, 8px border radius, and `1.5rem` interior padding. Card headers use a dedicated bottom 1px `#E5E5E5` divider when listing complex case files or tabular data.
- **Interactive Card**: Same baseline, with border shifting to `#171717` on hover.

### Lists & Legal Dockets
- **Table / Docket Rows**: 1px `#E5E5E5` horizontal dividers. Alternating or active rows utilize `#FAFAFA`. Case IDs and penal code references are formatted using `code-sm`.
- **Action Drawers**: Slide-over panels bounded by a left-side 1px `#E5E5E5` border over `#FFFFFF`, presenting legal histories and documentation in high-contrast stacked lists.