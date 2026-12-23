---
name: Institutional Justice
colors:
  surface: '#f8f9ff'
  surface-dim: '#d0dbed'
  surface-bright: '#f8f9ff'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#eff4ff'
  surface-container: '#e6eeff'
  surface-container-high: '#dee9fc'
  surface-container-highest: '#d9e3f6'
  on-surface: '#121c2a'
  on-surface-variant: '#554244'
  inverse-surface: '#27313f'
  inverse-on-surface: '#eaf1ff'
  outline: '#887274'
  outline-variant: '#dac0c3'
  surface-tint: '#9c3f52'
  primary: '#66142a'
  on-primary: '#ffffff'
  primary-container: '#842c40'
  on-primary-container: '#ffa1b0'
  inverse-primary: '#ffb2bd'
  secondary: '#7a5816'
  on-secondary: '#ffffff'
  secondary-container: '#ffd083'
  on-secondary-container: '#795715'
  tertiary: '#5f1d2f'
  on-tertiary: '#ffffff'
  tertiary-container: '#7c3345'
  on-tertiary-container: '#ffa1b4'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#ffd9dd'
  primary-fixed-dim: '#ffb2bd'
  on-primary-fixed: '#400013'
  on-primary-fixed-variant: '#7e273c'
  secondary-fixed: '#ffdeab'
  secondary-fixed-dim: '#edbf73'
  on-secondary-fixed: '#271900'
  on-secondary-fixed-variant: '#5f4100'
  tertiary-fixed: '#ffd9df'
  tertiary-fixed-dim: '#ffb1c0'
  on-tertiary-fixed: '#3d0316'
  on-tertiary-fixed-variant: '#762f41'
  background: '#f8f9ff'
  on-background: '#121c2a'
  surface-variant: '#d9e3f6'
typography:
  display:
    fontFamily: Inter
    fontSize: 40px
    fontWeight: '700'
    lineHeight: 48px
    letterSpacing: -0.02em
  display-mobile:
    fontFamily: Inter
    fontSize: 30px
    fontWeight: '700'
    lineHeight: 38px
    letterSpacing: -0.01em
  headline-lg:
    fontFamily: Inter
    fontSize: 32px
    fontWeight: '700'
    lineHeight: 40px
    letterSpacing: -0.01em
  headline-lg-mobile:
    fontFamily: Inter
    fontSize: 24px
    fontWeight: '700'
    lineHeight: 32px
    letterSpacing: -0.005em
  headline-md:
    fontFamily: Inter
    fontSize: 24px
    fontWeight: '600'
    lineHeight: 32px
  headline-sm:
    fontFamily: Inter
    fontSize: 20px
    fontWeight: '600'
    lineHeight: 28px
  body-lg:
    fontFamily: Inter
    fontSize: 18px
    fontWeight: '400'
    lineHeight: 28px
  body-md:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
  body-sm:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 20px
  label-lg:
    fontFamily: Inter
    fontSize: 15px
    fontWeight: '600'
    lineHeight: 20px
    letterSpacing: 0.01em
  label-md:
    fontFamily: Inter
    fontSize: 13px
    fontWeight: '600'
    lineHeight: 18px
    letterSpacing: 0.02em
  label-sm:
    fontFamily: Inter
    fontSize: 11px
    fontWeight: '500'
    lineHeight: 16px
    letterSpacing: 0.03em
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
  space-3xl: 4rem
---

## Brand & Style

This design system embodies the presence of a dignified digital legal chamber: austere, empathetic, institutional, and impeccably reliable. Designed for undertrials, legal aid advocates, and court administrators across India, the interface abandons both commercial marketplace gloss and bureaucratic government clutter. It projects the quiet authority of constitutional justice paired with the radical accessibility required for high-stress legal crisis navigation.

### Design Principles
- **Institutional Dignity:** Evokes parchment, binding leather, and polished chamber wood through modern, restrained digital interfaces. High-contrast type on warm-toned surfaces ensures sobriety without coldness.
- **Cognitive Clarity Under Duress:** Users (detainees' families, legal aid seekers) often operate under severe emotional strain. Information hierarchy must be singular, unambiguous, and linear.
- **Multilingual Primacy:** English and Hindi scripts are treated as peers of equal graphic weight, line height, and dignity, rather than translation afterthoughts.
- **Substantive Authority:** Surfaces are defined by clean architectural lines, micro-borders (1px), and structured layouts rather than decorative gradients or playful roundedness.

## Colors

The palette balances the gravitas of a deep judicial maroon with the warmth of legal parchment, calibrated to exceed WCAG 2.2 AA (and target AAA) contrast ratios across all screen types.

### Primary Palette
- **Primary Maroon (`#842C40`):** Core brand actions, key milestone indicators, primary navigation anchors, and authoritative headers. Contrast ratio on white is 6.5:1.
- **Primary Dark (`#632032`):** Focused states, pressed buttons, and selected sidebar items.
- **Primary Light (`#F8EDF0`):** Subtle status backgrounds, active pill selections, and tinted navigational highlights.

### Accent & Neutral Framework
- **Accent Muted Gold (`#C49A52`):** Reserved strictly for certified crest borders, hearing milestone markers, and non-text visual badges. Never used for low-contrast body text.
- **Canvas Base / Warm Ivory (`#FAF8F4`):** Replaces harsh electronic white with the soothing warmth of archival bond paper.
- **Surface Elevation (`#FFFFFF`):** Applied to discrete cards, dossiers, sheet overlays, and document readers.
- **Primary Body Text (`#1F2937`):** Deep slate neutral for high-clarity legibility. Contrast ratio on ivory is 13.6:1.
- **Secondary Support Text (`#64748B`):** Metadata, docket timestamps, and secondary captions.
- **Structural Border (`#E2E8F0`):** Precise 1px boundaries establishing clean content separation.
- **Disabled State (`#F1F5F9`):** Inactive button fills and suppressed inputs.

### Semantic Status Tokens
- **Success (`#15803D`):** Bail granted, petition admitted, hearing completed successfully.
- **Warning (`#B45309`):** Upcoming limitation date, urgent notice filed, review pending.
- **Error / Critical (`#DC2626`):** Bail rejected, deadline passed, missing statutory documentation.
- **Info (`#2563EB`):** Court transfer orders, bench assignments, notification dispatches.

## Typography

Typography delivers crisp document legibility across multilingual scripts. While Inter governs Latin-based legal terminology and UI metrics, Noto Sans Devanagari serves as the companion font for Hindi interfaces.

### Script Pairing & Optical Alignment
- **Hindi Script Support:** Set `font-family: 'Inter', 'Noto Sans Devanagari', sans-serif`. For Devanagari runs, ensure line heights are expanded by an additional 10-15% dynamically to prevent clipping of upper matras (*reph*, *anusvara*) and lower vowel markers (*u-kar*, *halant*).
- **Scale Rules:** The baseline size never drops below 14px (`body-sm`) for user inputs, docket numbers, or terms. Minimum 16px is enforced for critical legal status summaries.
- **Tabular Figures:** Numbers in case numbers, dates, CNR codes, and statutory sections (e.g., IPC 302, CrPC 437) must use tabular lining figures (`font-variant-numeric: tabular-nums`) to maintain vertical scanning fidelity across court lists.

## Layout & Spacing

An 8-point base grid governs spatial rhythm throughout the system, scaling predictably from compact mobile client applications to complex multi-pane advocate dashboards.

### Grid Architectures
- **Client & Advocate Mobile Apps (360px - 599px):**
  - 4-column fluid layout with `margin: 1rem` (16px) and `gutter: 1rem` (16px).
  - High vertical rhythm, minimum touch boundary of 48px on all actionable targets.
- **Advocate & Magistrate Tablet (600px - 1023px):**
  - 8-column layout with `margin-tablet: 2rem` (32px) and `gutter: 1.25rem` (20px). Split-screen dossier and hearing agenda.
- **Admin & Chamber Web Portal (1024px+):**
  - 12-column layout capped at max-width 1440px with `margin-desktop: 3rem` (48px) and `gutter-desktop: 1.5rem` (24px). Accommodates persistent 280px left navigation and contextual detail drawer.

### Layout Principles
- **Touch Affirmation:** Dense data grids in the admin portal preserve vertical breathing room using 48px table row heights, avoiding inadvertent row mis-clicks during case entry.
- **Safe Area Anchoring:** Mobile bottom action sheets adhere strictly to device hardware safe insets with an additional `space-md` pad for single-handed emergency operation.

## Elevation & Depth

Visual hierarchy is communicated through structural tonal separation and restrained, crisp institutional shadows. The system avoids noisy blurred glass, floating elements, or dramatic skeuomorphism, prioritizing clarity and legal formality.

### Tonal Hierarchy
- **Base Canvas:** Warm Ivory (`#FAF8F4`).
- **Resting Surface:** Crisp White (`#FFFFFF`) with a 1px border (`#E2E8F0`).
- **Elevated Interactive Cards:** Resting with border and a light ambient ground: `0 1px 3px rgba(31, 41, 55, 0.05), 0 1px 2px rgba(31, 41, 55, 0.03)`.
- **Active / Drag / Hover State:** `0 4px 6px -1px rgba(31, 41, 55, 0.08), 0 2px 4px -2px rgba(31, 41, 55, 0.04)`.
- **Modals, Drawers & Bail Affidavits:** Raised atop a dimmed scrim (`rgba(15, 23, 42, 0.5)`), elevated with `0 20px 25px -5px rgba(31, 41, 55, 0.12), 0 8px 10px -6px rgba(31, 41, 55, 0.06)` with a crisp 1px border.

## Shapes

The geometric framework balances human accessibility with institutional solidity.

### Corner Radii Guidelines
- **Input Fields, Compact Badges & List Items:** 8px (`rounded-md`). Sharp enough to maintain docket-like precision, soft enough to prevent harshness.
- **Cards, Modals & Dossier Sections:** 12px to 16px (`rounded-lg` to `rounded-xl`).
- **Filter Pills & Status Chips:** Fully rounded pill shapes (`9999px`) reserved exclusively for metadata status tags (e.g., "Under Investigation", "Bail Applied") to distinguish them from actionable rectangular buttons.
- **Primary Interactive Elements:** 8px radius standard, ensuring clear visual differentiation from chips and tags.

## Components

### Buttons & Voice CTA
- **Primary Button:** `#842C40` maroon fill, `#FFFFFF` text, 8px radius, minimum height 48px, horizontal padding 24px. Hover state shifts to `#632032`. Focused states display a 2px `#842C40` ring with a 2px white offset.
- **Secondary Button:** Surface `#FFFFFF`, 1px solid border `#E2E8F0`, text `#1F2937`. Hover brings background to `#F8EDF0`.
- **Voice Assistance Trigger (Client Mobile):** Circular 56px action button with a Primary Maroon fill and microphone icon. Features an active pulsing ring (`#842C40` at 20% opacity) during audio input, accompanied by a bilingual live transcription strip directly above the navigation bar.

### Status Chips & Badges
- **Bail / Case Status Chips:** Fixed height 28px, 12px horizontal padding, pill radius (`9999px`).
  - *Active / Investigation:* `#F8EDF0` background with `#842C40` text.
  - *Disposed / Granted:* `#DCFCE7` background with `#15803D` text.
  - *Urgent / Hearing Today:* `#FEF3C7` background with `#B45309` text.

### Form Inputs & Case Filing Controls
- **Field Anatomy:** Minimum 48px height, 1px border `#E2E8F0`, `#FFFFFF` background, 8px radius.
- **Focus State:** 2px border `#842C40` without displacement.
- **Error State:** 1.5px border `#DC2626` accompanied by a distinct error icon and label in 14px type below the field.
- **Hindi Audio-Assisted Fields:** Form inputs on client apps include an integrated mic icon within the right padding for immediate Hindi speech-to-text dictation.

### Case Cards & Hearing Timelines
- **Case Summary Card:** `#FFFFFF` background, 1px `#E2E8F0` border, 12px radius, 16px to 20px internal padding. Left border exhibits a 4px accent bar indicating urgency (Green for resolved, Amber for hearing within 48h, Maroon for standard active).
- **Docket List Row:** 56px minimum row height with alternate hover tinting (`#FAF8F4`), tabular CNR numbers in medium weight, and clear chevron tap areas for tablet/mobile.

### Modals & Legal Order Drawers
- Heavy top-bar header containing judicial metadata (Court Name, Case ID, Section). Footers stick to bottom with pinned action buttons (e.g., "Download Certified Copy", "Assign Legal Aid Advocate").