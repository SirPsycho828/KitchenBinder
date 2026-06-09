# Design System — KitchenBinder

> Single source of truth for all design decisions.

## Design Direction

**Direction:** Butcher Paper — Warm, handcrafted, farm-to-table authenticity. The compliance binder you'd actually want to open.
**Signature Element:** Kraft-paper texture borders on cards, rubber-stamp status badges, wax-seal completion animation.

---

## Typography

### Fonts
- **Heading:** Fraunces (300–700, variable optical sizing — soft serif with "wonky" character)
- **Body:** Public Sans (300–700 + italics — US government typeface, neutral, trustworthy)

### Import
```html
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,300;0,9..144,400;0,9..144,500;0,9..144,600;0,9..144,700;1,9..144,400&family=Public+Sans:ital,wght@0,300;0,400;0,500;0,600;0,700;1,400;1,500&display=swap" rel="stylesheet">
```

### Scale
| Level | Font | Size | Weight | Line Height | Letter Spacing |
|-------|------|------|--------|-------------|----------------|
| h1 | Fraunces | 2.5rem (40px) | 600 | 1.15 | -0.02em |
| h2 | Fraunces | 1.875rem (30px) | 600 | 1.2 | -0.01em |
| h3 | Fraunces | 1.375rem (22px) | 600 | 1.3 | 0 |
| h4 | Fraunces | 1.125rem (18px) | 500 | 1.4 | 0 |
| body | Public Sans | 1rem (16px) | 400 | 1.6 | 0 |
| body-sm | Public Sans | 0.875rem (14px) | 400 | 1.5 | 0 |
| caption | Public Sans | 0.75rem (12px) | 500 | 1.4 | 0.02em |
| button | Public Sans | 0.875rem (14px) | 600 | 1 | 0.03em |

Fraunces is a soft serif with variable optical sizing — at large sizes it becomes more expressive and "wonky"; at small sizes it stays clean and readable. Headings use sentence case (not all-caps) to let the serif character show.

---

## Color Palette

### Core
| Token | HSL | Hex | Usage |
|-------|-----|-----|-------|
| --primary | 25 76% 31% | #8B4513 | Primary buttons, links, brand identity |
| --primary-foreground | 0 0% 100% | #FFFFFF | Text on primary |
| --secondary | 35 24% 91% | #EDE8E1 | Secondary buttons, subtle surfaces |
| --secondary-foreground | 17 47% 12% | #2C1810 | Text on secondary |
| --accent | 38 55% 51% | #C8963E | Badges, highlights, focus rings, active |
| --accent-foreground | 17 47% 12% | #2C1810 | Text on accent |

### Surfaces
| Token | HSL | Hex | Usage |
|-------|-----|-----|-------|
| --background | 36 56% 96% | #FAF6F0 | Page background (butcher paper) |
| --foreground | 17 47% 12% | #2C1810 | Primary text (dark chocolate) |
| --card | 0 0% 100% | #FFFFFF | Card backgrounds |
| --card-foreground | 17 47% 12% | #2C1810 | Card text |
| --muted | 34 14% 82% | #D9D2C9 | Disabled elements, bg fills |
| --muted-foreground | 31 10% 43% | #7A6F63 | Secondary text, labels |

### Borders & Input
| Token | HSL | Hex | Usage |
|-------|-----|-----|-------|
| --border | 33 14% 80% | #D4CCC2 | Dividers, card edges |
| --input | 33 14% 80% | #D4CCC2 | Form input borders |
| --ring | 38 55% 51% | #C8963E | Focus ring (golden amber) |

### Semantic
| Token | HSL | Hex | Usage |
|-------|-----|-----|-------|
| --destructive | 0 61% 48% | #C53030 | Error, delete, danger |
| --destructive-foreground | 0 0% 100% | #FFFFFF | Text on destructive |
| --success | 151 48% 35% | #2F855A | Shift complete, items checked |
| --warning | 38 55% 51% | #C8963E | Expiring credentials, attention |

### Brand Extensions
| Token | HSL | Hex | Usage |
|-------|-----|-----|-------|
| --kraft | 33 30% 72% | #C4B49A | Kraft paper texture accents |
| --kraft-foreground | 17 47% 12% | #2C1810 | Text on kraft |

---

## Spacing

Base unit: 4px (generous — editorial warmth)

| Token | Value | Usage |
|-------|-------|-------|
| --space-1 | 0.25rem (4px) | Tight gaps |
| --space-2 | 0.5rem (8px) | Component internal padding |
| --space-3 | 0.75rem (12px) | Between related elements |
| --space-4 | 1rem (16px) | Standard gap |
| --space-6 | 1.5rem (24px) | Section padding |
| --space-8 | 2rem (32px) | Section margins |
| --space-12 | 3rem (48px) | Large section gaps |
| --space-16 | 4rem (64px) | Page section separation |
| --space-24 | 6rem (96px) | Hero/major section gaps |

---

## Border Radius

Soft but not childish — like rounded paper edges, worn smooth.

| Token | Value | Usage |
|-------|-------|-------|
| --radius-sm | 3px | Badges, chips |
| --radius-md | 6px | Buttons, inputs |
| --radius-lg | 8px | Cards, panels |
| --radius-xl | 12px | Modals, sheets |
| --radius-full | 9999px | Avatars, pills |

---

## Shadows

Warm-tinted, subtle — like paper casting a shadow on a wooden countertop.

| Token | Value | Usage |
|-------|-------|-------|
| --shadow-sm | 0 1px 3px rgba(44, 24, 16, 0.06) | Cards at rest |
| --shadow-md | 0 3px 10px rgba(44, 24, 16, 0.08) | Hover states |
| --shadow-lg | 0 8px 24px rgba(44, 24, 16, 0.1) | Dropdowns, modals |
| --shadow-xl | 0 16px 40px rgba(44, 24, 16, 0.14) | Floating FAB |

---

## Animation

| Token | Value | Usage |
|-------|-------|-------|
| --duration-fast | 150ms | Hover, focus |
| --duration-normal | 250ms | State changes |
| --duration-slow | 400ms | Page transitions, reveals |
| --easing-default | cubic-bezier(0.4, 0, 0.2, 1) | General motion |
| --easing-spring | cubic-bezier(0.34, 1.56, 0.64, 1) | Stamp/seal presses |
| --easing-out | cubic-bezier(0, 0, 0.2, 1) | Exits, dismissals |

**Signature Animations:**
- **Rubber stamp:** Status badges appear with a scale(1.15) + slight rotation(-2deg) that settles to scale(1) + rotation(0) in 250ms with spring easing. Feels like a hand pressing a rubber stamp.
- **Wax seal:** Completing a checklist item triggers a circular amber glow radiating from the checkbox (scale 1 to 1.4, opacity 0.5 to 0) in 350ms. Like pressing a wax seal.
- **Paper unfold:** Cards enter with translateY(-6px) to 0 + opacity 0 to 1 in 300ms — like setting a paper receipt down on the counter.

---

## CSS Custom Properties

```css
:root {
  /* Typography */
  --font-heading: 'Fraunces', Georgia, serif;
  --font-body: 'Public Sans', system-ui, sans-serif;

  /* Colors — Core */
  --background: 36 56% 96%;
  --foreground: 17 47% 12%;
  --primary: 25 76% 31%;
  --primary-foreground: 0 0% 100%;
  --secondary: 35 24% 91%;
  --secondary-foreground: 17 47% 12%;
  --accent: 38 55% 51%;
  --accent-foreground: 17 47% 12%;

  /* Colors — Surfaces */
  --card: 0 0% 100%;
  --card-foreground: 17 47% 12%;
  --muted: 34 14% 82%;
  --muted-foreground: 31 10% 43%;

  /* Colors — Borders */
  --border: 33 14% 80%;
  --input: 33 14% 80%;
  --ring: 38 55% 51%;

  /* Colors — Semantic */
  --destructive: 0 61% 48%;
  --destructive-foreground: 0 0% 100%;
  --success: 151 48% 35%;
  --warning: 38 55% 51%;

  /* Colors — Brand Extensions */
  --kraft: 33 30% 72%;
  --kraft-foreground: 17 47% 12%;

  /* Radius */
  --radius-sm: 3px;
  --radius-md: 6px;
  --radius-lg: 8px;
  --radius-xl: 12px;
  --radius: 6px;

  /* Shadows */
  --shadow-sm: 0 1px 3px rgba(44, 24, 16, 0.06);
  --shadow-md: 0 3px 10px rgba(44, 24, 16, 0.08);
  --shadow-lg: 0 8px 24px rgba(44, 24, 16, 0.1);
  --shadow-xl: 0 16px 40px rgba(44, 24, 16, 0.14);
}
```
