# Phase 2: Setup Flows — Implementation Plan

**PRDs**: 05_Onboarding, 06_Location_Setup, 07_Staff_Management
**Depends on**: Phase 1 (complete) — auth, services, types, router, layout

---

## Task 1: Fix CityCode type and service gaps

**Why**: CityCode type is missing `"generic"` option needed by onboarding. Template service needs universal template query. Location service needs full field updates. StaffInvites service needs delete.

**Files to modify**:
- `src/types/index.ts` — Add `"generic"` to CityCode union
- `src/services/templates.ts` — Add `getSystemTemplatesForOnboarding(kitchenType, cityCode)` that returns city-matching + universal templates, sorted city-first
- `src/services/locations.ts` — Expand `updateLocation` to allow `type` and `cityCode` updates
- `src/services/staffInvites.ts` — Add `deleteInvite(id)` and `getPendingInvitesForLocation(locationId)`
- `src/services/users.ts` — Add `updateUser(uid, data)` for display name edits

**Acceptance**:
- `pnpm run build` passes
- CityCode includes `"generic"`
- All new service functions exported and typed

---

## Task 2: Onboarding flow (3-screen wizard)

**Why**: Core owner signup experience — kitchen type → city → template pick → batched Firestore write.

**Files to create**:
- `src/pages/onboarding/OnboardingPage.tsx` — Wizard container with step state
- `src/pages/onboarding/KitchenTypeStep.tsx` — Screen 1: 2x2 card grid, single-select
- `src/pages/onboarding/CityStep.tsx` — Screen 2: radio list of 5 cities + "Other"
- `src/pages/onboarding/TemplatePickStep.tsx` — Screen 3: template list with preview expand

**Key behavior**:
- All state held locally until "Get Started" tap
- "Get Started" creates user doc + location doc + copies template in a single Firestore `writeBatch`
- City-to-timezone mapping: `la`→`America/Los_Angeles`, `houston`/`austin`→`America/Chicago`, `miami`→`America/New_York`, `portland`→`America/Los_Angeles`, `generic`→`America/Chicago`
- After write, redirect to `/shift` (dashboard)
- Error: toast "Something went wrong. Tap to retry." — preserves selections

**Existing code used**:
- `src/services/users.ts` → `createUser`
- `src/services/locations.ts` → `createLocation`
- `src/services/templates.ts` → new `getSystemTemplatesForOnboarding` + `createTemplate`
- `src/contexts/AuthContext.tsx` → `refreshUser` after batch write
- `src/components/ui/button.tsx`, `card.tsx`, `badge.tsx`

**Acceptance**:
- 3-step wizard navigates forward/back
- "Get Started" creates 3 Firestore documents atomically
- Redirects to dashboard after completion
- Build passes

---

## Task 3: Update router for onboarding and settings sub-routes

**Why**: Wire onboarding page into router (replacing placeholder). Add settings sub-routes for location and staff. Wrap authenticated routes in AppShell layout.

**Files to modify**:
- `src/router/index.tsx` — Replace onboarding placeholder, add settings sub-routes (`/settings`, `/settings/location`, `/settings/staff`, `/settings/profile`), wrap protected routes in AppShell layout route

**Acceptance**:
- `/onboarding` renders OnboardingPage (no auth guard — ProtectedRoute handles redirect)
- `/settings/*` sub-routes render with AppShell
- All protected routes wrapped in AppShell layout
- Build passes

---

## Task 4: Location Settings page

**Why**: Owner configures kitchen name, type, city, address, timezone after onboarding.

**Files to create**:
- `src/pages/settings/LocationSettingsPage.tsx` — Inline-save form fields

**Key behavior**:
- Each field saves individually on blur (inline save pattern, not form submit)
- Fields: kitchen name (text, required, max 80), kitchen type (select), city (select), address (text, optional, max 200), timezone (select, US timezones)
- Show "Saved" toast on successful save
- Show inline validation error on failure
- Changing city shows confirmation: "This won't change your existing checklists."
- Owner-only (route already guarded)

**Existing code used**:
- `src/services/locations.ts` → `getLocation`, `updateLocation`
- `src/components/ui/input.tsx`, `button.tsx`
- `sonner` for toast

**Acceptance**:
- All 5 fields render and save individually
- Validation works (required fields, max length)
- Toast on save
- Build passes

---

## Task 5: Settings hub page and profile page

**Why**: Need a settings landing page with navigation links, and a profile page for display name + sign out (accessible to both owners and staff).

**Files to create**:
- `src/pages/settings/SettingsPage.tsx` — Nav links to Location, Staff, Profile (owner sees all; staff sees Profile only)
- `src/pages/settings/ProfilePage.tsx` — Display name edit, phone (read-only), "Leave this kitchen" (staff only), sign out

**Key behavior**:
- Settings hub: card list of sub-sections with chevron icons
- Profile: inline name field save, sign-out button
- Staff "Leave this kitchen": confirmation dialog → sets own `locationId` to null → redirect to "You've left" screen → sign out
- Staff profile accessible at `/profile` (not under `/settings`)

**Acceptance**:
- Owner sees full settings menu
- Staff can access profile page
- Display name saves to Firestore
- Sign out works
- Build passes

---

## Task 6: Staff Management page

**Why**: Owner invites, views roster, removes staff, cancels pending invites.

**Files to create**:
- `src/pages/settings/StaffPage.tsx` — Active staff list + pending invites + invite button
- `src/components/InviteStaffDialog.tsx` — Bottom sheet with name + phone fields

**Key behavior**:
- Active list: query `users` by `locationId`, owner row first, then alphabetical. Show name, phone, role badge, X remove button on staff rows
- Pending list: query `staffInvites` by `locationId` + status `pending`. Show name, phone, "Pending" badge, "Cancel" button
- Invite dialog: name (required, max 60) + phone (+1 US prefix, E.164). Validates: no duplicate phone in users with locationId, no duplicate pending invite
- Remove staff: confirmation dialog → calls `updateUser` to set `locationId` to null (V1 client-side, Cloud Function deferred)
- Cancel invite: delete staffInvites doc, toast "Invite cancelled"
- Staff limit: 20 per location (including owner + pending). Disable invite button at limit.

**Existing code used**:
- `src/services/users.ts` → `getStaffForLocation`, `updateUser`
- `src/services/staffInvites.ts` → `createInvite`, `getPendingInvitesForLocation`, `deleteInvite`
- `src/components/ui/dialog.tsx`, `alert-dialog.tsx`, `input.tsx`, `button.tsx`, `badge.tsx`

**Acceptance**:
- Active staff list renders with correct ordering
- Pending invites list renders
- Invite flow validates and creates doc
- Remove staff sets locationId to null with confirmation
- Cancel invite deletes doc
- 20-member limit enforced
- Build passes

---

## Task 7: Dashboard name prompt card

**Why**: PRD specifies a non-blocking card on dashboard prompting kitchen name after onboarding.

**Files to create**:
- `src/components/NamePromptCard.tsx` — Card with text input + save + dismiss

**Key behavior**:
- Shows on dashboard when location.name is empty AND localStorage `namePromptDismissed` is not set
- Save: updates location name, hides card
- Dismiss (X): sets localStorage flag, hides card permanently
- If dismissed, owner can still set name in Settings > Location

**Files to modify**:
- Whatever page is the "dashboard" / shift page — add `<NamePromptCard>` at top

**Acceptance**:
- Card appears when name is empty
- Save updates Firestore and hides card
- Dismiss sets localStorage flag
- Card doesn't appear after dismiss
- Build passes

---

## Task 8: Final verification and commit

**Why**: Ensure everything builds, all routes work, commit with clean history.

**Steps**:
- `pnpm run build` — must pass
- Verify all new routes resolve
- Verify router structure is correct
- Commit all Phase 2 work

**Acceptance**:
- Clean build
- All Phase 2 features committed
