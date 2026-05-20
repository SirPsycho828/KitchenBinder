# Design Overhaul State

## Current Phase: 10 (Verify)
## Completed: [1, 2, 3, 4, 5, 6, 7, 8, 9]

## Project
- **Name:** KitchenBinder
- **Domain:** Food service / commercial kitchen compliance
- **Target Users:** Food truck operators, ghost kitchen managers, small commercial kitchen owners and staff
- **Framework:** React 19 + Vite + TypeScript (PWA)
- **CSS:** Tailwind CSS 4
- **Component Library:** shadcn/ui (Radix primitives)
- **Icons:** Lucide
- **Animations:** Framer Motion (installed), custom keyframes (fire-flash, ticket-enter, ember-glow)
- **Current Fonts:** Bebas Neue (headings) + Barlow (body)
- **Current Palette:** Flame orange #E8582B, cast iron #1F1F1F, warm white #F6F3EF, copper #CC7733

## Page Inventory
| Page | Route | File | Status |
|------|-------|------|--------|
| Landing Page | / | LandingPage.tsx | pending |
| Login | /login | LoginPage.tsx | pending |
| Onboarding | /onboarding | OnboardingPage.tsx | pending |
| Shift (main) | /shift | ShiftPage.tsx | pending |
| History | /history | HistoryPage.tsx | pending |
| Shift Detail | /history/:shiftId | ShiftDetailPage.tsx | pending |
| Credentials | /credentials | CredentialsPage.tsx | pending |
| Settings | /settings | SettingsPage.tsx | pending |
| Profile | /settings/profile | ProfilePage.tsx | pending |
| Location Settings | /settings/location | LocationSettingsPage.tsx | pending |
| Staff | /settings/staff | StaffPage.tsx | pending |
| Template List | /settings/templates | TemplateListPage.tsx | pending |
| Template Edit | /settings/templates/edit/:id | TemplateEditPage.tsx | pending |
| System Templates | /settings/templates/browse | SystemTemplateBrowsePage.tsx | pending |
| Audit Log | /settings/audit-log | AuditLogPage.tsx | pending |
| Add Location | /settings/add-location | AddLocationPage.tsx | pending |
| Open Shift | (sub-view) | OpenShiftFlow.tsx | pending |
| Active Shift | (sub-view) | ActiveShiftView.tsx | pending |
| Close Shift | (sub-view) | CloseShiftFlow.tsx | pending |
| Cross-Location Dashboard | (sub-view) | CrossLocationDashboard.tsx | pending |
| 404 | * | NotFoundPage.tsx | pending |
| App Shell | (layout) | AppShell.tsx | pending |
| Top Bar | (layout) | TopBar.tsx | pending |
| Bottom Nav | (layout) | BottomNav.tsx | pending |

## Design Direction
**Chosen:** Butcher Paper
**Typography:** Fraunces (headings) + Public Sans (body)
**Primary:** #8B4513 (burnt sienna)
**Accent:** #C8963E (golden amber)
**Background:** #FAF6F0 (warm cream)
**Surface:** #FFFFFF (white)
**Foreground:** #2C1810 (dark chocolate brown)
**Distinguishing:** #C8963E (golden amber)
**Signature:** Kraft-paper texture borders on cards, rubber-stamp status badges, wax-seal completion animation

## Design System
docs/design-system.md
