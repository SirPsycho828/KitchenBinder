## Overview

The dashboard is the home screen of KitchenBinder. Its job is simple: show the operator what needs attention right now. If a shift is active, get them back to it immediately. If no shift is open, surface credential warnings and recent activity so they can decide what to do next. The dashboard is not an analytics tool -- it is a launchpad for the day's work.


## Dependencies

- `02_Database_Schema.md` -- Locations, shifts, credentials, users collections
- `04_UI_Design_System.md` -- Layout structure, bottom nav, card patterns, status badges
- `09_Shift_Lifecycle.md` -- Active shift detection and navigation
- `12_Credential_Tracking.md` -- Credential status for alert cards


## Navigation Behavior

The dashboard is the default landing screen when the app opens, with one exception:

- If a shift is currently active (`locations.activeShiftId` is set), the app opens directly to the active shift checklist (see `09_Shift_Lifecycle.md`)
- The dashboard is still accessible via the Shift tab in bottom nav, but the active shift takes priority on app launch

When no shift is active, the Shift tab shows the dashboard.


## Screen Layout -- Owner View

```
┌──────────────────────────────────────┐
│  Good morning, Maria       ⚙        │
│  Mike's Taco Truck                   │
├──────────────────────────────────────┤
│                                      │
│  ┌────────────────────────────────┐  │
│  │  ▶  Start a Shift             │  │
│  │     Morning Prep (12 items)   │  │
│  └────────────────────────────────┘  │
│                                      │
│  ┌────────────────────────────────┐  │
│  │  ⚠ 1 credential expiring soon │  │
│  │  James W. - Food Handler      │  │
│  │  Expires Jun 15, 2026 (32d)   │  │
│  │                          View │  │
│  └────────────────────────────────┘  │
│                                      │
│  Recent Shifts                       │
│  ┌────────────────────────────────┐  │
│  │ Today 6:00 AM   10/12  📷 5  │  │
│  │ Yesterday        12/12  📷 3  │  │
│  │ May 12           11/12  📷 8  │  │
│  └────────────────────────────────┘  │
│  See all history ▸                   │
│                                      │
├──────────────────────────────────────┤
│  Shift   History   Creds   Settings  │
└──────────────────────────────────────┘
```

## Screen Layout -- Staff View

Identical structure but without the Settings tab in bottom nav and without credential alerts for other staff members (staff see only their own credential warnings).


## Dashboard Cards

### 1. Start Shift Card

Displayed when no shift is active.

- Primary action card at the top of the dashboard, full-width
- Background: `teal-50` with `teal-600` left border (4px)
- Shows the template name and item count if the location has exactly one active template
- If multiple templates exist, shows "Choose a checklist" instead of a template name
- Tapping anywhere on the card triggers the shift open flow (see `09_Shift_Lifecycle.md`)
- If a shift IS active, this card is replaced with the Active Shift Card (below)

### 2. Active Shift Card

Displayed when a shift is in progress. Replaces the Start Shift Card.

```
┌──────────────────────────────────────┐
│  Shift in progress                   │
│  Morning Prep    Open 2h 15m         │
│  ████████████░░░░  8/12 completed    │
│                          Continue ▸  │
└──────────────────────────────────────┘
```

- Background: `teal-50`
- Shows template name, elapsed time (live counter), and progress bar
- Tapping navigates to the active shift checklist
- This card appears when the user navigates to the dashboard mid-shift (e.g., they went to Credentials tab and came back)

### 3. Credential Alert Card

Displayed when any credentials at the location are `expiring_soon` or `expired`.

- Background: `amber-50` for expiring, `red-50` for expired
- Shows the count of affected credentials and up to 2 specific entries
- If more than 2 credentials need attention, shows "+N more"
- "View" link navigates to the Credentials tab
- Owner sees all staff credentials; staff see only their own

**Priority**: expired credentials display above expiring credentials. If both exist, show two cards (expired first) or a combined card with expired items listed first.

**Dismiss behavior**: credential alert cards cannot be dismissed. They persist until the credential is renewed or deleted. This is intentional for a compliance product.

### 4. Name Prompt Card

Displayed after onboarding if the location name is empty and not yet dismissed. See `06_Location_Setup.md` for details.

- Positioned below the Start Shift card, above credential alerts
- Dismissible (stores flag in local storage)
- Not shown to staff members

### 5. Recent Shifts Summary

A compact list of the last 3 closed shifts.

Each row shows:
- Date (relative: "Today", "Yesterday", or formatted date for older)
- Completion fraction (e.g., "10/12")
- Photo count with camera icon
- Flagged item count with flag icon (only if > 0)

"See all history" link at the bottom navigates to the History tab.

If no shifts have been completed yet, show an empty state: "No shifts yet. Start your first shift to begin building your compliance record."


## Card Ordering

Cards display in this fixed order (skip any that don't apply):

1. Active Shift Card (if shift is open) OR Start Shift Card (if no shift)
2. Name Prompt Card (if location name empty and not dismissed)
3. Credential Alert Cards (expired first, then expiring)
4. Recent Shifts Summary

No other cards exist in V1. The dashboard is intentionally sparse.


## Greeting Header

Top of the dashboard, above all cards.

- **Line 1**: Time-based greeting + display name
  - 5:00 AM - 11:59 AM: "Good morning, {name}"
  - 12:00 PM - 4:59 PM: "Good afternoon, {name}"
  - 5:00 PM - 4:59 AM: "Good evening, {name}"
  - If display name is empty: omit the name (just "Good morning")
- **Line 2**: Location name, or kitchen type label as fallback (e.g., "Food Truck")
- **Settings gear icon** in the top-right corner (owner only). Tapping navigates to Settings.

Time is computed using the location's timezone.


## Data Loading

The dashboard reads from multiple collections on mount:

| Query | Purpose | Cache behavior |
|-------|---------|---------------|
| `locations/{locationId}` | Name, activeShiftId, type | Cached, real-time listener |
| `credentials` where `locationId` matches AND `status` in [`expiring_soon`, `expired`] | Credential alerts | Cached, refreshed on tab focus |
| `shifts` subcollection, last 3 by `openedAt` DESC | Recent shifts | Cached, refreshed on tab focus |

All queries use Firestore's real-time listeners where practical (location document, active shift status). Credential and shift queries can use one-time fetches with a refresh on tab focus to reduce listener overhead.


## Pull-to-Refresh

The dashboard supports pull-to-refresh (standard mobile gesture):

- Triggers a fresh fetch of all dashboard data from the server (bypassing cache)
- Shows a brief loading spinner at the top
- Useful when the user suspects stale data (e.g., another team member just closed a shift)
- When offline, pull-to-refresh shows a toast: "You're offline. Showing cached data."


## Empty Dashboard States

### Brand New Account (Post-Onboarding)

```
┌────────────────────────────────────┐
│  Start Shift Card                  │
├────────────────────────────────────┤
│  Name Prompt Card                  │
├────────────────────────────────────┤
│  No shifts yet.                    │
│  Start your first shift to begin   │
│  building your compliance record.  │
└────────────────────────────────────┘
```

### Staff With No Credentials

The credential alert section simply doesn't appear. No empty state message needed for credential cards -- their absence is the "good" state.


## Offline Behavior

- Dashboard renders entirely from Firestore cache when offline
- Active shift detection works from cached `activeShiftId` on location document
- Credential alerts reflect cached status (may be stale by up to 24 hours plus time offline)
- Recent shifts list reflects cached data
- Pull-to-refresh shows offline toast
- Start Shift card works normally (shift open works offline per `09_Shift_Lifecycle.md`)


## Gaps & Assumptions

| Item | Detail |
|------|--------|
| **No analytics or trends** | The dashboard does not show completion rate trends, weekly summaries, or charts. This is a post-MVP feature. The dashboard is a launchpad, not a reporting tool. |
| **No notification badge** | The bottom nav does not show badge counts (e.g., "3 expired credentials" on the Creds tab). Simple enough to add post-MVP but not specified for V1. |
| **Greeting timezone** | The greeting uses the location's timezone, not the device's local time. If an owner traveling in a different timezone opens the app, the greeting reflects their kitchen's time. This is intentional -- the dashboard is kitchen-centric. |
| **Dashboard for removed staff** | If a staff member is removed while viewing the dashboard, their next data fetch (or real-time listener update) will fail the security rule check. The app catches this and shows the "removed from kitchen" screen. See `01_Auth.md`. |
| **PWA install prompt** | A banner prompting "Add to Home Screen" could appear on the dashboard after the first completed shift. Implementation depends on browser PWA install event APIs. The prompt is a progressive enhancement, not a blocker. |  
