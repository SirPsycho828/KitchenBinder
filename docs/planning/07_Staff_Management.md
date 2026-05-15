## Overview

Staff management lets owners invite team members by phone number, view their roster, and remove people who no longer work at the location. Staff members authenticate with their own phone number, get linked to the owner's location, and can immediately start logging shift entries. V1 targets teams of 1-8 people with a ceiling of 20 staff per location.


## Dependencies

- `01_Auth.md` -- Staff signup flow, role definitions, permission matrix
- `02_Database_Schema.md` -- `users`, `staffInvites` collections
- `04_UI_Design_System.md` -- List patterns, touch targets, confirmation dialogs
- `12_Credential_Tracking.md` -- Credentials are per-person but belong to the location


## Staff Management Screen

Accessible from Settings > Staff (owner only). Displays the current roster and invite controls.

### Screen Layout

```
┌──────────────────────────────────┐
│  ← Settings    Staff             │
├──────────────────────────────────┤
│  [+ Invite Staff Member]         │
├──────────────────────────────────┤
│  Active (3)                      │
│  ┌────────────────────────────┐  │
│  │ Maria Garcia        Owner  │  │
│  │ (555) 123-4567             │  │
│  ├────────────────────────────┤  │
│  │ James Wilson        Staff  │  │
│  │ (555) 234-5678        ╳   │  │
│  ├────────────────────────────┤  │
│  │ Ana Torres          Staff  │  │
│  │ (555) 345-6789        ╳   │  │
│  └────────────────────────────┘  │
│                                  │
│  Pending Invites (1)             │
│  ┌────────────────────────────┐  │
│  │ Carlos Ruiz        Pending │  │
│  │ (555) 456-7890     Cancel  │  │
│  └────────────────────────────┘  │
└──────────────────────────────────┘
```

### Active Staff List

Queries `users` collection where `locationId` matches the current location.

Each row shows:
- Display name (or "No name" in `neutral-400` if not yet set)
- Phone number in display format
- Role badge: "Owner" in `teal-600` or "Staff" in `neutral-600`
- Remove button (X icon) on staff rows only -- owners cannot remove themselves here

The owner's own row is always first in the list. Remaining staff sorted alphabetically by display name.

### Pending Invites List

Queries `staffInvites` where `locationId` matches and `status` == `pending`.

Each row shows:
- Display name (entered by owner during invite)
- Phone number in display format
- "Pending" badge in `amber-500`
- "Cancel" text button to revoke the invite


## Invite Flow

### Invite Dialog

Tapping "+ Invite Staff Member" opens a bottom sheet dialog:

| Field | Input Type | Validation |
|-------|-----------|------------|
| Name | Text input | Required, max 60 chars |
| Phone number | Phone input with US +1 prefix | Required, valid US phone number, E.164 format |

Two buttons: "Send Invite" (primary) and "Cancel" (secondary).

### Invite Submission

1. Validate phone number format
2. Check if phone number already exists in `users` with a `locationId` (already on a team) -- block with error: "This number is already registered to a kitchen."
3. Check if phone number already exists in `staffInvites` with `status` == `pending` for this location -- block with error: "This person already has a pending invite."
4. Create `staffInvites` document:
   - `phone`: E.164 format
   - `locationId`: current location
   - `invitedBy`: owner's userId
   - `displayName`: entered name
   - `status`: `pending`
   - `createdAt`: now
5. Show success toast: "Invite sent for [Name]"

### What "Invite" Means in V1

There is no SMS or push notification sent to the invited person. The owner tells their staff member verbally: "Download KitchenBinder and sign up with your phone number." When the staff member authenticates with the matching phone number, the app detects the pending invite and links them automatically.

This is intentional for V1 -- it avoids SMS costs, notification infrastructure, and the complexity of invite deep links. The verbal handoff matches how small kitchen teams already communicate.


## Staff Claiming an Invite

Handled during the auth flow (see `01_Auth.md`). Summary:

1. New user authenticates with phone number
2. App queries `staffInvites` where `phone` matches and `status` == `pending`
3. Match found: create `users` document with role `staff` and the invite's `locationId`
4. Update `staffInvites` document: set `status` to `claimed`, `claimedAt` to now
5. If the invite included a `displayName`, copy it to the new user document
6. Staff member lands on dashboard or active shift view


## Remove Staff

Owner taps the X button on a staff row.

### Confirmation Dialog

```
Remove James Wilson?

They will lose access to this kitchen immediately.
Their credential records will be kept.

[Cancel]  [Remove]
```

"Remove" button uses `error` color.

### Removal Process

1. Call `removeStaff` Cloud Function (see `03_API_Endpoints.md`)
2. Function sets `locationId` to null on the staff user's document
3. Staff member's credential records remain in the `credentials` collection (they belong to the location for compliance history)
4. On the staff member's next app interaction, the null `locationId` triggers a "removed from kitchen" screen
5. The removed person's Firebase Auth record persists -- they could be re-invited later

### Edge Cases

| Scenario | Behavior |
|----------|----------|
| Remove staff member who has the active shift open | Allow removal. The active shift stays open -- another person can close it from their device. The removed staff member is signed out on next interaction. |
| Remove the only other staff member | Allowed. No minimum staff requirement. |
| Re-invite a previously removed person | Allowed. New invite creates a fresh `staffInvites` document. On claim, their existing `users` document gets `locationId` re-populated and role stays `staff`. Existing credentials from their previous stint are already tied to the location, not their user doc, so they appear in the location's credential history regardless. |


## Cancel Pending Invite

Owner taps "Cancel" on a pending invite row.

- No confirmation dialog needed (low-risk action, no data loss)
- Delete the `staffInvites` document
- Show toast: "Invite cancelled"
- If the person later signs up with that phone number, they go through normal owner onboarding (no invite match found)


## Staff Self-Removal

Staff members can remove themselves from a location. Available in their profile/account area (not in Settings, which they cannot access).

- Tapping "Leave this kitchen" shows confirmation: "You'll lose access to [Kitchen Name]. Your manager can re-invite you later."
- On confirm: set their own `locationId` to null
- App redirects to a "You've left [Kitchen Name]" screen with a sign-out button
- Credential records remain with the location


## Staff Limits

- Maximum 20 staff members per location (including the owner)
- Pending invites count toward this limit
- When the limit is reached, the "+ Invite Staff Member" button is disabled with tooltip: "Maximum 20 team members reached"
- Limit enforced client-side for V1. Server-side enforcement is a post-MVP hardening task.


## Display Name Updates

- Owner's display name: editable in Settings > Profile (simple text field, saves to `users` doc)
- Staff display name: initially set by the owner during invite, then editable by the staff member themselves in their profile
- Name changes are reflected everywhere immediately (queries read from the `users` doc, no denormalized copies except in `staffInvites` which is only used during the claim flow)


## Offline Behavior

- Staff list reads from Firestore cache when offline
- Invites created offline queue in Firestore's offline persistence and sync when connectivity returns
- The phone number uniqueness check (step 2 of invite submission) may miss conflicts when offline -- the invite will be created locally and may fail to sync if a conflict exists server-side. Firestore security rules should reject duplicate invites as a backstop.
- Staff removal requires the Cloud Function, which needs connectivity. Show error: "You need an internet connection to remove staff members."


## Gaps & Assumptions

| Item | Detail |
|------|--------|
| **No invite notification** | V1 relies on verbal communication to tell staff to sign up. Post-MVP could add SMS invite with a deep link. See `18_Future_Features.md`. |
| **Staff role is permanent** | No mechanism to promote staff to owner or change roles. Would require multi-location support and a more granular role model. |
| **Duplicate phone numbers across locations** | A phone number can only be linked to one location at a time. A person working at two kitchens would need two phone numbers, or the system would need multi-location user support (post-MVP). |
| **Staff profile screen** | Referenced but not detailed here. Minimal screen: display name field, phone number (read-only), "Leave this kitchen" button, sign-out button. |
| **Invite expiration** | Pending invites never expire in V1. An unclaimed invite sits indefinitely until cancelled by the owner. Post-MVP could auto-expire after 30 days. |  
