## Overview

KitchenBinder uses a mobile-first design built with shadcn/ui components, Tailwind CSS 4, and the Inter typeface. The visual language is clean and utilitarian -- this is a tool used during food prep shifts, often with wet or gloved hands, so touch targets are large, contrast is high, and information density is kept low per screen.

The palette pairs teal (trust, cleanliness) with amber (warnings, attention) against neutral grays. Every component should feel like it belongs in a professional kitchen environment, not a consumer social app.


## Dependencies

- `05_Onboarding.md` through `16_Dashboard.md` -- All feature files reference this design system
- shadcn/ui component library (built on Radix UI primitives)
- Tailwind CSS 4
- Inter font (Google Fonts)


## Colors

### Brand Palette

| Token | Hex | Tailwind Class | Usage |
|-------|-----|---------------|-------|
| `teal-600` | `#0d9488` | `primary` | Primary actions, active states, headers |
| `teal-700` | `#0f766e` | `primary-dark` | Pressed/hover states on primary elements |
| `teal-50` | `#f0fdfa` | `primary-light` | Tinted backgrounds, selected rows |
| `amber-500` | `#f59e0b` | `warning` | Expiring credentials, attention badges |
| `amber-600` | `#d97706` | `warning-dark` | Pressed/hover on warning elements |
| `amber-50` | `#fffbeb` | `warning-light` | Warning card backgrounds |

### Semantic Colors

| Token | Hex | Usage |
|-------|-----|-------|
| `success` | `#16a34a` (green-600) | Completed items, valid credentials, synced status |
| `error` | `#dc2626` (red-600) | Expired credentials, failed validations, destructive actions |
| `error-light` | `#fef2f2` (red-50) | Error card backgrounds |
| `neutral-900` | `#171717` | Primary text |
| `neutral-600` | `#525252` | Secondary text |
| `neutral-400` | `#a3a3a3` | Placeholder text, disabled states |
| `neutral-200` | `#e5e5e5` | Borders, dividers |
| `neutral-50` | `#fafafa` | Page backgrounds |
| `white` | `#ffffff` | Card backgrounds, input backgrounds |

### Credential Status Colors

Used consistently across dashboard, credential list, and PDF exports.

| Status | Badge Color | Background |
|--------|------------|------------|
| Valid | `success` on `green-50` | |
| Expiring (within 60 days) | `warning` on `amber-50` | |
| Expired | `error` on `red-50` | |


## Typography

**Font**: Inter, loaded from Google Fonts. Fallback: `ui-sans-serif, system-ui, sans-serif`.

| Element | Size | Weight | Line Height | Tailwind |
|---------|------|--------|-------------|----------|
| Page title | 20px | 600 (semibold) | 28px | `text-xl font-semibold` |
| Section header | 16px | 600 | 24px | `text-base font-semibold` |
| Body text | 14px | 400 (regular) | 20px | `text-sm` |
| Caption / metadata | 12px | 400 | 16px | `text-xs` |
| Button label | 14px | 500 (medium) | 20px | `text-sm font-medium` |
| Input text | 16px | 400 | 24px | `text-base` |

Input text is 16px to prevent iOS auto-zoom on focus.


## Layout

### Screen Structure

Every screen follows a consistent layout:

```
┌──────────────────────────┐
│  Status Bar (system)     │
├──────────────────────────┤
│  Top Bar (48px)          │
│  Title + optional action │
├──────────────────────────┤
│                          │
│  Content Area            │
│  (scrollable)            │
│  px-4 py-4 gap-4        │
│                          │
├──────────────────────────┤
│  Bottom Nav (64px)       │  ← Owner: 4 tabs. Staff: 3 tabs.
└──────────────────────────┘
```

- Max content width: `448px` (centered on larger screens)
- Horizontal padding: `16px` (Tailwind `px-4`)
- Vertical spacing between sections: `16px` (`gap-4`)
- Card padding: `16px`

### Bottom Navigation

| Tab | Icon | Label | Owner | Staff |
|-----|------|-------|:-----:|:-----:|
| Shift | clipboard-check | Shift | Yes | Yes |
| History | clock | History | Yes | Yes |
| Credentials | shield-check | Creds | Yes | Yes |
| Settings | settings | Settings | Yes | No |

Staff see 3 tabs. Settings content (templates, staff, location) is owner-only.


## Touch Targets

All interactive elements must meet minimum **44x44px** touch target size. This is non-negotiable for a kitchen environment.

| Element | Min Height | Notes |
|---------|-----------|-------|
| Button (primary/secondary) | 48px | Full-width on mobile |
| Checklist row | 56px | Includes checkbox + label + photo button |
| List item | 48px | |
| Bottom nav tab | 64px | Includes icon + label |
| Icon button | 44px | With 8px padding around the icon |


## Key Component Patterns

### Shift Checklist Item

The most-used component in the app. Each row in the active shift checklist.

```
┌─────────────────────────────────────────┐
│ ☐  Temperature: Walk-in cooler     📷  │
│    Min: 35°F  Max: 40°F                │
│    [____°F]                             │
└─────────────────────────────────────────┘
```

- Checkbox on the left (44px touch target)
- Label and metadata in the center
- Camera icon button on the right (opens photo capture)
- Temperature items show an inline numeric input with unit
- Completed items: checkbox filled with `success` color, row gets `neutral-50` background
- Flagged items: left border `4px` in `amber-500`

### Status Badge

Small pill-shaped badges used for credential status, sync status, and shift state.

- Border radius: full (`rounded-full`)
- Padding: `px-2 py-0.5`
- Font: `text-xs font-medium`
- Variants: `success`, `warning`, `error`, `neutral`

### Photo Thumbnail

Used in shift logs and credential views.

- Size: `64x64px`, `rounded-lg`
- Border: `1px neutral-200`
- Tap to view full-size in a modal overlay
- Show upload progress ring when syncing (see `15_Offline_Sync.md`)
- Pending upload indicator: small cloud icon with arrow overlay in bottom-right corner

### Confirmation Dialog

For destructive actions (delete account, remove staff, close shift with incomplete items).

- Uses shadcn/ui `AlertDialog`
- Destructive action button uses `error` color
- Always requires explicit confirmation -- no single-tap destructive actions
- Account deletion requires typed confirmation phrase (see `01_Auth.md`)

### Empty States

Every list view needs an empty state. Keep them brief and actionable.

- Centered illustration or icon (optional, keep lightweight)
- One line of text explaining the empty state
- One primary action button if applicable (e.g., "Start your first shift")


## Offline Indicator

A persistent banner appears at the top of the content area when the device is offline.

```
┌──────────────────────────────────┐
│  ⚡ Offline -- changes will sync │
│     when connection returns      │
└──────────────────────────────────┘
```

- Background: `neutral-200`
- Text: `neutral-600`, `text-xs`
- Collapses to a thin `4px` bar in `neutral-400` after 5 seconds (tap to expand)
- Disappears when connectivity is restored and sync completes


## Motion & Transitions

Keep animations minimal. Kitchen staff don't have time for flourishes.

- Page transitions: none (instant swaps)
- List item completion: checkbox fill + brief fade of row background to `success-light`, 200ms
- Bottom sheet / modal: slide up, 200ms ease-out
- Toasts: slide in from top, auto-dismiss after 3 seconds
- No loading skeletons for local/cached data. Only show spinner for network-dependent operations (PDF generation, photo upload confirmation).


## Dark Mode

Not supported in V1. Kitchen environments are typically well-lit. Deferred to `18_Future_Features.md`.


## Gaps & Assumptions

| Item | Detail |
|------|--------|
| **Icon library** | Not specified. Recommend Lucide icons (already integrated with shadcn/ui). All icon references in this doc assume Lucide names. |
| **Illustration style** | Empty states may benefit from simple illustrations. No style defined. Default to icon-only empty states for V1 to avoid design debt. |
| **PWA install banner** | Design for the "Add to Home Screen" prompt is not specified. Recommend a dismissible banner on the dashboard after first shift completion. |
| **Landscape orientation** | Not addressed. Recommend locking to portrait for V1 via web app manifest. |
| **Accessibility** | Color contrast ratios for the defined palette meet WCAG AA for normal text. Teal-600 on white is 4.6:1. Amber-500 on white is only 2.9:1 -- amber should never be used for text, only for badges with dark text on amber-light backgrounds. |
| **Large text / zoom** | No specification for text scaling. The 16px input base and 14px body should remain legible at 1.5x system zoom. Test during implementation. |  
