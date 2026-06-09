# UX Intuitiveness State

## Current Phase: 7 (Complete)
## Completed: [1, 2, 3, 4, 5, 6, 7]

## Phase 1 (Discovery) — Complete
- [x] Step 1: Read project identity
- [x] Step 2: Detect tech stack
- [x] Step 3: Inventory all pages
- [x] Step 4: Map navigation structure
- [x] Step 5: Identify existing UX patterns
- [x] Step 6: Check for design system
- [x] Step 7: Output discovery summary
- [x] Step 8: Write state file

## Phase 2 (Workflow Audit) — Complete
- [x] Step 1: Load references (workflow-gap-types.md)
- [x] Step 2: Discover workflows (10 workflows identified)
- [x] Step 3: Walk each workflow
- [x] Step 4: Identify cross-workflow dependencies
- [x] Step 5: Rate workflow health
- [x] Step 6: Output workflow map
- [x] Step 7: Update state
- [x] Step 8: Load Phase 3

## Project
- **Name:** KitchenBinder
- **Domain:** Food service compliance / kitchen management
- **Target Users:** Food truck operators, ghost kitchen owners, small commercial kitchen staff — non-technical, mobile-first
- **Framework:** React 19
- **CSS:** Tailwind CSS 4
- **Component Library:** shadcn/ui (Radix UI primitives)
- **Router:** React Router v7 (createBrowserRouter)
- **State Management:** React Context (AuthContext, LocationContext)
- **Build Tool:** Vite 6
- **Animation:** Framer Motion
- **Icon Library:** Lucide React
- **Toasts:** Sonner
- **Package Manager:** pnpm

## Page Inventory
| Page | Route | File | Type | Score |
|------|-------|------|------|-------|
| Landing | / | LandingPage.tsx | landing | pending |
| Login | /login | LoginPage.tsx | auth | pending |
| Onboarding | /onboarding | onboarding/OnboardingPage.tsx | form (3-step) | pending |
| Shift Dashboard | /shift | ShiftPage.tsx | dashboard | pending |
| Active Shift | (inline) | shift/ActiveShiftView.tsx | detail | pending |
| Open Shift | (inline) | shift/OpenShiftFlow.tsx | form | pending |
| Close Shift | (inline) | shift/CloseShiftFlow.tsx | form | pending |
| Cross-Location | (inline) | CrossLocationDashboard.tsx | dashboard | pending |
| History | /history | HistoryPage.tsx | list | pending |
| Shift Detail | /history/:shiftId | shift/ShiftDetailPage.tsx | detail | pending |
| Credentials | /credentials | CredentialsPage.tsx | list | pending |
| Settings | /settings | settings/SettingsPage.tsx | settings (hub) | pending |
| Profile | /settings/profile | settings/ProfilePage.tsx | form | pending |
| Location Settings | /settings/location | settings/LocationSettingsPage.tsx | form | pending |
| Staff | /settings/staff | settings/StaffPage.tsx | list | pending |
| Templates List | /settings/templates | settings/TemplateListPage.tsx | list | pending |
| Template Edit | /settings/templates/edit/:id | settings/TemplateEditPage.tsx | form | pending |
| Template Browse | /settings/templates/browse | settings/SystemTemplateBrowsePage.tsx | list | pending |
| Audit Log | /settings/audit-log | settings/AuditLogPage.tsx | list | pending |
| Add Location | /settings/add-location | settings/AddLocationPage.tsx | form | pending |
| 404 | * | NotFoundPage.tsx | error | pending |

## Existing UX Patterns
- Empty states: Present on ~5 pages (History, Templates, Credentials, Staff, Shift recent) — icon + text, some with CTAs
- Loading states: Consistent spinner (animate-spin border) across all pages
- Help text: Settings nav has sub-descriptions; sparse elsewhere
- Metrics: Shift dashboard shows credential alerts (expired/expiring counts) + shift summaries (completed/total/flagged/photos)
- Progress: Onboarding 3-step dots; nothing else
- Toasts: Sonner for success/error
- Confirmations: window.confirm() for destructive actions
- Status badges: Credential status (Valid/Expiring/Expired) with semantic colors

## Workflow Map

### WF1: Owner First-Time Setup — Bumpy
Path: Landing → Login (phone/email/Google) → Onboarding (Type → City → Template) → Shift Dashboard
Dependencies: None
Gaps:
- [WF-001] Unclear sequence at Shift Dashboard — After onboarding, owner sees dashboard with NamePromptCard but no broader setup guidance (invite staff, add credentials, set profile name)
- [WF-002] Missing handoff at Onboarding → Dashboard — displayName is empty; greeting says "Good morning" with no name. Profile is buried in Settings.
- [WF-003] Missing handoff at Dashboard — No indication of recommended next steps after naming kitchen

### WF2: Daily Shift Cycle — Smooth
Path: Shift Dashboard → Start Shift → Open Shift Flow (template select, credential check) → Active Shift View (complete items, photos) → Close Shift Flow → Dashboard
Dependencies: Requires at least 1 template (from onboarding)
Gaps:
- [WF-004] Dead end at Open Shift (staff) — Staff blocked by expired credential sees "Contact your manager" with no link to credentials page or manager contact
- [WF-005] Missing handoff at Close Shift → Dashboard — After first shift close, no guidance about reviewing history or exporting binder

### WF3: Review Shift History — Smooth
Path: History list → tap row → Shift Detail (read-only, export PDF, delete)
Dependencies: Requires closed shifts
Gaps:
- [WF-006] Dead end (minor) at Shift Detail — No "next/previous shift" navigation; only back button

### WF4: Manage Credentials — Bumpy
Path: Credentials page → Add per person → CredentialFormDialog → save → list
Dependencies: Owner view requires staff; Staff sees own only
Gaps:
- [WF-007] Missing handoff at Credentials — After adding credential, no guidance about SMS alerts or what expiration tracking does

### WF5: Template Management — Bumpy
Path: Settings → Templates → New/Edit/Browse
Dependencies: None
Gaps:
- [WF-008] Missing handoff at Templates → Shift — After creating a template, no nudge to open a shift with it

### WF6: Staff Management — Bumpy
Path: Settings → Staff → Invite (phone) → list updates
Dependencies: None
Gaps:
- [WF-009] Missing handoff at Staff invite — After inviting, no explanation of what the invited person needs to do (install app, sign in with same phone)
- [WF-010] Dead end at Staff invite — No shareable invite instructions for the owner to send

### WF7: Location Settings — Smooth
Path: Settings → Location → edit fields → auto-save on blur
Dependencies: None
Gaps: None

### WF8: Add Second Location — Bumpy
Path: Settings → Add Location → 3-step wizard → redirect
Dependencies: Owner role
Gaps:
- [WF-011] Missing handoff at Add Location → Dashboard — After adding location, no guidance to switch to it, name it, invite staff

### WF9: Export Binder — Smooth
Path: Settings → Export Binder → date range → generate PDF → download
Dependencies: Requires shifts
Gaps: None significant

### WF10: Staff First-Time Flow — Bumpy
Path: Login (phone) → auto-claim invite → Shift Dashboard
Dependencies: Owner must have sent invite
Gaps:
- [WF-012] Unclear sequence at Dashboard — Staff lands with no orientation about shift workflow
- [WF-013] Missing handoff at Dashboard — No explanation of what credentials are or whether they need to add theirs

### Cross-Workflow Dependencies
1. "Daily Shift" requires "Template Management" (1+ template) — communicated via empty template list in OpenShiftFlow
2. "Manage Credentials (Owner)" requires "Staff Management" (1+ member) — communicated via empty state
3. "Review History" requires "Daily Shift" (1+ closed shift) — communicated via empty state
4. "Export Binder" requires "Daily Shift" (1+ closed shift) — NOT explicitly communicated
5. "Staff First-Time" requires owner's "Staff Management" (invite) — external dependency
6. "Add Location" should chain to "Location Settings" + "Template Management" — NOT communicated

## Workflow Gap Summary
| ID | Type | Severity | Workflow | Location |
|----|------|----------|----------|----------|
| WF-001 | Unclear sequence | High | Owner Setup | Shift Dashboard |
| WF-002 | Missing handoff | Medium | Owner Setup | Onboarding → Dashboard |
| WF-003 | Missing handoff | High | Owner Setup | Dashboard |
| WF-004 | Dead end | High | Daily Shift | Open Shift (staff) |
| WF-005 | Missing handoff | Medium | Daily Shift | Close Shift → Dashboard |
| WF-006 | Dead end | Low | History | Shift Detail |
| WF-007 | Missing handoff | Low | Credentials | Credentials page |
| WF-008 | Missing handoff | Medium | Templates | Template list |
| WF-009 | Missing handoff | High | Staff Mgmt | Staff page |
| WF-010 | Dead end | Medium | Staff Mgmt | Staff invite |
| WF-011 | Missing handoff | Medium | Add Location | Post-creation |
| WF-012 | Unclear sequence | High | Staff Setup | Dashboard |
| WF-013 | Missing handoff | Medium | Staff Setup | Dashboard |
