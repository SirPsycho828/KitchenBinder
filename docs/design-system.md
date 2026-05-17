# Design System — KitchenBinder

> Single source of truth for all design decisions.

## Design Direction

**Direction:** Line Cook — Bold kitchen culture meets professional compliance. The energy, discipline, and pride of a working line.
**Signature Element:** Order-ticket-style cards with torn-edge top borders and monospaced timestamps. Completing items triggers a "fire!" flash.

---

## Typography

### Fonts
- **Heading:** Bebas Neue (400 — condensed all-caps display)
- **Body:** Barlow (300–700 + italics)

### Import
```html
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Bebas+Neue&family=Barlow:ital,wght@0,300;0,400;0,500;0,600;0,700;1,400;1,500&display=swap" rel="stylesheet">
```

### Scale
| Level | Font | Size | Weight | Line Height | Letter Spacing |
|-------|------|------|--------|-------------|----------------|
| h1 | Bebas Neue | 3rem (48px) | 400 | 1.0 | 0.02em |
| h2 | Bebas Neue | 2.25rem (36px) | 400 | 1.1 | 0.015em |
| h3 | Bebas Neue | 1.5rem (24px) | 400 | 1.2 | 0.01em |
| h4 | Bebas Neue | 1.25rem (20px) | 400 | 1.3 | 0.01em |
| body | Barlow | 1rem (16px) | 400 | 1.6 | 0 |
| body-sm | Barlow | 0.875rem (14px) | 400 | 1.5 | 0 |
| caption | Barlow | 0.75rem (12px) | 500 | 1.4 | 0.03em |
| button | Barlow | 0.875rem (14px) | 600 | 1 | 0.05em |

Bebas Neue renders visually bold at 400 due to condensed all-caps design. All headings uppercase by default.

---

## Color Palette

### Core
| Token | HSL | Hex | Usage |
|-------|-----|-----|-------|
| --primary | 14 80% 54% | #E8582B | Primary buttons, CTAs, brand action |
| --primary-foreground | 0 0% 100% | #FFFFFF | Text on primary |
| --secondary | 34 18% 92% | #EEEBE7 | Secondary buttons, subtle surfaces |
| --secondary-foreground | 0 0% 10% | #1A1A1A | Text on secondary |
| --accent | 27 60% 50% | #CC7733 | Badges, copper highlights, active |
| --accent-foreground | 0 0% 100% | #FFFFFF | Text on accent |

### Surfaces
| Token | HSL | Hex | Usage |
|-------|-----|-----|-------|
| --background | 34 28% 95% | #F6F3EF | Page background (flour-dusted) |
| --foreground | 0 0% 10% | #1A1A1A | Primary text |
| --card | 0 0% 100% | #FFFFFF | Card backgrounds |
| --card-foreground | 0 0% 10% | #1A1A1A | Card text |
| --muted | 33 18% 89% | #E8E3DD | Disabled elements, bg fills |
| --muted-foreground | 27 5% 40% | #6B6560 | Secondary text, labels |

### Borders & Input
| Token | HSL | Hex | Usage |
|-------|-----|-----|-------|
| --border | 32 10% 81% | #D4CEC7 | Dividers, card edges |
| --input | 32 10% 81% | #D4CEC7 | Form input borders |
| --ring | 14 80% 54% | #E8582B | Focus ring (flame) |

### Semantic
| Token | HSL | Hex | Usage |
|-------|-----|-----|-------|
| --destructive | 0 72% 51% | #DC2626 | Error, delete, danger |
| --destructive-foreground | 0 0% 100% | #FFFFFF | Text on destructive |
| --success | 142 76% 36% | #16A34A | Shift complete, items checked |
| --warning | 27 60% 50% | #CC7733 | Expiring credentials, attention |

### Brand Extensions
| Token | HSL | Hex | Usage |
|-------|-----|-----|-------|
| --cast-iron | 0 0% 12% | #1F1F1F | App header, dark surfaces |
| --cast-iron-foreground | 34 28% 95% | #F6F3EF | Text on cast-iron |

---

## Spacing

Base unit: 4px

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

Sharp/industrial — mimics metal clipboards and order tickets.

| Token | Value | Usage |
|-------|-------|-------|
| --radius-sm | 2px | Badges, chips |
| --radius-md | 4px | Buttons, inputs |
| --radius-lg | 6px | Cards, panels |
| --radius-xl | 8px | Modals, sheets |
| --radius-full | 9999px | Avatars, pills |

---

## Shadows

Minimal, warm-tinted — subtle depth without competing with bold type.

| Token | Value | Usage |
|-------|-------|-------|
| --shadow-sm | 0 1px 2px rgba(26,26,26,0.06) | Cards at rest |
| --shadow-md | 0 2px 8px rgba(26,26,26,0.1) | Hover states |
| --shadow-lg | 0 8px 24px rgba(26,26,26,0.12) | Dropdowns, modals |
| --shadow-xl | 0 16px 40px rgba(26,26,26,0.16) | Floating FAB |

---

## Animation

| Token | Value | Usage |
|-------|-------|-------|
| --duration-fast | 120ms | Hover, focus |
| --duration-normal | 200ms | State changes |
| --duration-slow | 350ms | Page transitions, ticket slide |
| --easing-default | cubic-bezier(0.4, 0, 0.2, 1) | General motion |
| --easing-spring | cubic-bezier(0.34, 1.56, 0.64, 1) | Check marks, stamps |
| --easing-out | cubic-bezier(0, 0, 0.2, 1) | Exits, dismissals |

**Signature Animation:** "Fire flash" — completing a checklist item triggers a quick pulse of flame-orange radiating outward from the checkbox (scale 1 to 1.3 to 1, opacity 0.6 to 0) in 300ms. Cards enter from top with slight downward slide (translateY -8px to 0) like tickets placed on the pass. Shift status changes trigger a brief ember-glow on the status badge.

---

## CSS Custom Properties

```css
:root {
  /* Typography */
  --font-heading: 'Bebas Neue', Impact, sans-serif;
  --font-body: 'Barlow', system-ui, sans-serif;

  /* Colors — Core */
  --background: 34 28% 95%;
  --foreground: 0 0% 10%;
  --primary: 14 80% 54%;
  --primary-foreground: 0 0% 100%;
  --secondary: 34 18% 92%;
  --secondary-foreground: 0 0% 10%;
  --accent: 27 60% 50%;
  --accent-foreground: 0 0% 100%;

  /* Colors — Surfaces */
  --card: 0 0% 100%;
  --card-foreground: 0 0% 10%;
  --muted: 33 18% 89%;
  --muted-foreground: 27 5% 40%;

  /* Colors — Borders */
  --border: 32 10% 81%;
  --input: 32 10% 81%;
  --ring: 14 80% 54%;

  /* Colors — Semantic */
  --destructive: 0 72% 51%;
  --destructive-foreground: 0 0% 100%;
  --success: 142 76% 36%;
  --warning: 27 60% 50%;

  /* Colors — Brand Extensions */
  --cast-iron: 0 0% 12%;
  --cast-iron-foreground: 34 28% 95%;

  /* Radius */
  --radius-sm: 2px;
  --radius-md: 4px;
  --radius-lg: 6px;
  --radius-xl: 8px;
  --radius: 4px;

  /* Shadows */
  --shadow-sm: 0 1px 2px rgba(26, 26, 26, 0.06);
  --shadow-md: 0 2px 8px rgba(26, 26, 26, 0.1);
  --shadow-lg: 0 8px 24px rgba(26, 26, 26, 0.12);
  --shadow-xl: 0 16px 40px rgba(26, 26, 26, 0.16);
}
```
