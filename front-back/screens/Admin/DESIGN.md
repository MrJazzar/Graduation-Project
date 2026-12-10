---
name: Clinical Clarity
colors:
  surface: '#f8f9ff'
  surface-dim: '#cbdbf5'
  surface-bright: '#f8f9ff'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#eff4ff'
  surface-container: '#e5eeff'
  surface-container-high: '#dce9ff'
  surface-container-highest: '#d3e4fe'
  on-surface: '#0b1c30'
  on-surface-variant: '#44474e'
  inverse-surface: '#213145'
  inverse-on-surface: '#eaf1ff'
  outline: '#74777f'
  outline-variant: '#c4c6cf'
  surface-tint: '#485f83'
  primary: '#00142f'
  on-primary: '#ffffff'
  primary-container: '#0f294a'
  on-primary-container: '#7a91b7'
  inverse-primary: '#b0c8f1'
  secondary: '#006398'
  on-secondary: '#ffffff'
  secondary-container: '#5bb8fe'
  on-secondary-container: '#00476e'
  tertiary: '#001815'
  on-tertiary: '#ffffff'
  tertiary-container: '#002f2a'
  on-tertiary-container: '#28a094'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#d5e3ff'
  primary-fixed-dim: '#b0c8f1'
  on-primary-fixed: '#001b3b'
  on-primary-fixed-variant: '#30476a'
  secondary-fixed: '#cce5ff'
  secondary-fixed-dim: '#93ccff'
  on-secondary-fixed: '#001d31'
  on-secondary-fixed-variant: '#004b73'
  tertiary-fixed: '#89f5e7'
  tertiary-fixed-dim: '#6bd8cb'
  on-tertiary-fixed: '#00201d'
  on-tertiary-fixed-variant: '#005049'
  background: '#f8f9ff'
  on-background: '#0b1c30'
  surface-variant: '#d3e4fe'
typography:
  headline-xl:
    fontFamily: Plus Jakarta Sans
    fontSize: 36px
    fontWeight: '700'
    lineHeight: 44px
  headline-xl-mobile:
    fontFamily: Plus Jakarta Sans
    fontSize: 28px
    fontWeight: '700'
    lineHeight: 36px
  headline-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 28px
    fontWeight: '600'
    lineHeight: 36px
  headline-lg-mobile:
    fontFamily: Plus Jakarta Sans
    fontSize: 22px
    fontWeight: '600'
    lineHeight: 30px
  headline-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 22px
    fontWeight: '600'
    lineHeight: 28px
  title-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 18px
    fontWeight: '600'
    lineHeight: 24px
  title-md:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: '600'
    lineHeight: 22px
  body-lg:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
  body-md:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 20px
  body-sm:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '400'
    lineHeight: 16px
  label-md:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '600'
    lineHeight: 16px
  label-sm:
    fontFamily: Inter
    fontSize: 11px
    fontWeight: '500'
    lineHeight: 14px
  data-mono:
    fontFamily: Inter
    fontSize: 13px
    fontWeight: '500'
    lineHeight: 18px
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  gutter: 1.5rem
  gutter-sm: 1rem
  margin: 2rem
  margin-sm: 1rem
  space-xs: 0.25rem
  space-sm: 0.5rem
  space-md: 1rem
  space-lg: 1.5rem
  space-xl: 2.5rem
---

## Brand & Style

The design system projects clinical precision, institutional authority, and absolute calm. Engineered for hospital administrators, clinicians, and health informatics teams, it eliminates cognitive fatigue under high-pressure scenarios. 

The aesthetic blends **Modern Institutional Minimalism** with **Precision Data Density**:
- **Unwavering Authority:** Deep clinical navy provides structural grounding and immediate trust.
- **Diagnostic Clarity:** Data-first presentation using disciplined spacing, clear structural dividers, and purposeful status accents.
- **Restraint and Focus:** Elimination of unnecessary visual noise, excessive gloss, or decorative gradients. Visual weight directly maps to diagnostic priority.

## Colors

The palette balances authoritative deep tones with high-visibility functional signals against a clean, low-glare surface architecture.

### Canvas & Surfaces
- **Canvas Base:** `#F8FAFC` (Slate 50) delivers a clean, hygienic background that avoids pure-white eye strain across multi-monitor setups.
- **Card & Surface Base:** `#FFFFFF` (Pure White) provides crisp elevated layers for records, charts, and metrics.
- **Subtle Surface/Row Alternation:** `#F1F5F9` (Slate 100).
- **Structural Borders:** `#E2E8F0` (Slate 200) for structural lines, table grids, and container perimeters.

### Core Identity
- **Primary Navy (`#0F294A`):** Used for navigation rails, top-level headers, active system anchors, and high-emphasis textual hierarchy.
- **Secondary Medical Cyan (`#0284C7`):** Primary interaction state, interactive charts, links, focused inputs, and active primary buttons.
- **Tertiary Clinical Teal (`#0D9488`):** Secondary data tracks, telemetry indicators, and clinical workflow transitions.

### Semantic Triage & Verification Statuses
- **Normal / Verified (`#10B981`):** Negative labs, confirmed patient check-ins, normal vital ranges. Pair with `#ECFDF5` background.
- **Attention / Pending (`#F59E0B`):** Pending approvals, missing documentation, borderline telemetry. Pair with `#FFFBEB` background.
- **Critical / Abnormal (`#EF4444`):** Out-of-range clinical results, emergency flags, critical alerts. Pair with `#FEF2F2` background.

## Typography

The type system pairs **Plus Jakarta Sans** for prominent titles and section anchors with **Inter** for data grids, dense patient records, and interface controls.

- **Plus Jakarta Sans:** Selected for its clear geometric geometry and modern humanistic curves, preventing sterile or bureaucratic clinical interfaces.
- **Inter:** Deployed for high legibility in dense forms, vitals readouts, and analytical tables. Features tall x-height, neutral tone, and distinct letterforms preventing character confusion (e.g., `1`, `l`, `I`).
- **Tabular Figures:** All numeric readouts (vitals, lab metrics, dosage rates, timestamps) must use `font-feature-settings: "tnum" 1` to ensure vertical alignment across data lists.

## Layout & Spacing

A structured 12-column grid provides responsive elasticity while ensuring rigid alignment for data-dense clinical tables and split-screen patient charts.

### Layout Mechanics
- **Desktop (1280px+):** 12 columns, `margin: 2rem`, `gutter: 1.5rem`. Max width constrained to `1600px` for wide-viewport clinical workstations to prevent extreme line lengths.
- **Tablet / Workstation Small (768px - 1279px):** 8 columns, `margin: 1.5rem`, `gutter: 1rem`. Side-by-side chart panes collapse into tabbed card arrays.
- **Mobile Handheld (320px - 767px):** 4 columns, `margin: 1rem`, `gutter: 1rem`. Data grids shift to stacked summary cards.

### Spacing Rhythm
- **Component Padding (`space-sm` to `space-md`):** Keeps controls compact and maximizes visible data above the fold.
- **Section Stack (`space-xl`):** Strict vertical boundaries between distinct patient domains (e.g., Medical History vs. Active Telemetry).

## Elevation & Depth

This system avoids dark or dramatic drop shadows, maintaining a crisp, clinical profile driven by **structural borders and soft ambient diffusion**.

- **Level 0 (Canvas):** Flat `#F8FAFC`, zero shadow.
- **Level 1 (Card & Module Resting):** Crisp border `1px solid #E2E8F0`, ambient shadow `0 1px 3px 0 rgba(15, 41, 74, 0.04), 0 1px 2px -1px rgba(15, 41, 74, 0.04)`.
- **Level 2 (Hovered Container / Active Panel):** Border `1px solid #CBD5E1`, shadow `0 4px 6px -1px rgba(15, 41, 74, 0.07), 0 2px 4px -2px rgba(15, 41, 74, 0.05)`.
- **Level 3 (Flyouts, Menus & Dropdowns):** Border `1px solid #E2E8F0`, shadow `0 10px 15px -3px rgba(15, 41, 74, 0.08), 0 4px 6px -4px rgba(15, 41, 74, 0.04)`.
- **Level 4 (Clinical Modals & Overlays):** Surface `#FFFFFF`, backdrop blur `4px` with background `rgba(15, 41, 74, 0.45)`, shadow `0 20px 25px -5px rgba(15, 41, 74, 0.12), 0 8px 10px -6px rgba(15, 41, 74, 0.06)`.

## Shapes

The interface balances sharp technical precision with approachable soft geometry. 

- **Base Radius (0.5rem / 8px):** Applied to cards, panels, form controls, and clinical data modules.
- **Pill Geometry (9999px):** Strictly reserved for status badges, triage tags, workflow chips, and quick-filter toggles to immediately distinguish metadata from interactive controls.
- **Nested Inner Radii:** Elements contained within cards (e.g., chart canvases, nested tables) use `0.375rem` (6px) to maintain geometric rhythm.

## Components

### Buttons
- **Primary:** Background `#0F294A`, text `#FFFFFF`, radius `0.5rem`, height `40px` (`32px` for dense data tables). Hover: `#1E3A5F`. Focused: 2px ring `#0284C7` with 2px offset.
- **Secondary (Action):** Background `#0284C7`, text `#FFFFFF`. Hover: `#0369A1`.
- **Tertiary / Ghost:** Background transparent, text `#0F294A`, border `1px solid #E2E8F0`. Hover: `#F1F5F9`.
- **Destructive:** Background `#EF4444`, text `#FFFFFF`. Hover: `#DC2626`.

### Clinical Status Badges & Chips
- **Design:** Compact pill-shaped (`rounded-full`), height `24px`, padding `0 10px`, font `label-sm`.
- **Normal / Approved:** `#ECFDF5` background, `#065F46` text, dot indicator `#10B981`.
- **Pending Review:** `#FFFBEB` background, `#92400E` text, dot indicator `#F59E0B`.
- **Critical / Abnormal:** `#FEF2F2` background, `#991B1B` text, dot indicator `#EF4444`.

### Input Fields & Selects
- Height `40px`, background `#FFFFFF`, border `1px solid #CBD5E1`, text `#0F294A`, font `body-md`.
- Focus state: Border `#0284C7`, box-shadow `0 0 0 3px rgba(2, 132, 199, 0.15)`.
- Error state: Border `#EF4444`, box-shadow `0 0 0 3px rgba(239, 68, 68, 0.15)`.

### Cards & Panels
- Background `#FFFFFF`, border `1px solid #E2E8F0`, padding `1.5rem`.
- Header area includes explicit separator border (`1px solid #F1F5F9`), housing title (`title-md`) and right-aligned clinical actions or status pills.

### Tables & Data Grids
- Header row: Background `#F8FAFC`, height `40px`, uppercase `label-sm` with color `#64748B`.
- Row height: `48px` default, `36px` condensed. Border bottom `1px solid #F1F5F9`.
- Row hover: `#F8FAFC`. Selected row: `#F0F9FF` with `#0284C7` 2px left border accent.

### Vital Stat Metric Cards
- Small structured cards containing label (`label-sm`), main value (`headline-md` with `data-mono`), baseline reference range (`body-sm` `#64748B`), and an inline status indicator chip.