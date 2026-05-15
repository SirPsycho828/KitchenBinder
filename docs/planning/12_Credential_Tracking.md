## Overview

Credential tracking manages food safety certificates, permits, and licenses for every person at a location. Each credential has an expiration date, and the system enforces a hard block when someone with an expired credential tries to open a shift. Owners can override the block with a logged reason, creating a permanent audit record. This feature turns KitchenBinder from a checklist app into a compliance tool -- expired credentials are one of the most common inspection failures for small operators.


## Dependencies

- `02_Database_Schema.md` -- `credentials` and `overrides` collections
- `03_API_Endpoints.md` -- `checkCredentialExpiry` scheduled function
- `07_Staff_Management.md` -- Staff linked to credentials by userId
- `09_Shift_Lifecycle.md` -- Credential check on shift open
- `11_Photo_Capture.md` -- Certificate photo upload
- `13_SMS_Notifications.md` -- Expiration alert dispatch


## Credential Types

| Type Value | Display Label | Typical Validity |
|------------|--------------|-----------------|
| `food_handler` | Food Handler Card | 2-5 years (varies by state) |
| `servsafe` | ServSafe Certificate | 5 years |
| `business_license` | Business License | 1 year |
| `health_permit` | Health Permit | 1 year |
| `other` | Custom (user-entered label) | Varies |

The `other` type uses the `customLabel` field for display. All types follow the same tracking and alerting behavior.


## Credential Status

Status is stored on the credential document and recomputed daily by the `checkCredentialExpiry` Cloud Function (see `03_API_Endpoints.md`).

| Status | Condition | Badge Color |
|--------|-----------|-------------|
| `valid` | Expiration date > 60 days from now | `success` on `green-50` |
| `expiring_soon` | Expiration date within 60 days | `warning` on `amber-50` |
| `expired` | Expiration date is in the past | `error` on `red-50` |

The 60-day threshold for `expiring_soon` aligns with the first SMS alert tier (see `13_SMS_Notifications.md`). This gives operators enough lead time to schedule renewals.

Since status is recomputed by a daily cron job, it may be stale by up to 24 hours. The client also performs a local status check on render for immediate visual accuracy, but does not write the result back to Firestore.


## Credentials Tab

Accessible from the bottom navigation (both owner and staff).

### Owner View

Shows all credentials across all staff at the location, grouped by person.

```
┌──────────────────────────────────────┐
│  Credentials                         │
├──────────────────────────────────────┤
│  Maria Garcia (Owner)                │
│  ┌────────────────────────────────┐  │
│  │ Food Handler    Exp: 03/2027  │  │
│  │ [Valid]                  ▸    │  │
│  ├────────────────────────────────┤  │
│  │ ServSafe        Exp: 11/2026  │  │
│  │ [Expiring Soon]          ▸    │  │
│  └────────────────────────────────┘  │
│                                      │
│  James Wilson                        │
│  ┌────────────────────────────────┐  │
│  │ Food Handler    Exp: 01/2026  │  │
│  │ [Expired]                ▸    │  │
│  └────────────────────────────────┘  │
│  + Add credential for James          │
│                                      │
│  Ana Torres                          │
│  No credentials yet                  │
│  + Add credential for Ana            │
└──────────────────────────────────────┘
```

Staff members with expired credentials sort to the top. Within each person, credentials sort by status: expired first, then expiring, then valid.

### Staff View

Shows only the current user's own credentials. Same card layout, but no other staff visible. Staff can add and edit their own credentials.


## Add/Edit Credential

Bottom sheet form, opened from "+ Add credential" or by tapping an existing credential row.

| Field | Input Type | Validation |
|-------|-----------|------------|
| Type | Select dropdown | Required. Options: Food Handler, ServSafe, Business License, Health Permit, Other. |
| Custom label | Text input | Required only when type is `other`. Max 80 chars. |
| Issued date | Date picker | Optional. Must be in the past. |
| Expiration date | Date picker | Required. Any date (past dates allowed for recording already-expired credentials). |
| Certificate photo | Photo upload button | Optional but recommended. Single photo. |

### Save Behavior

- New credential: create document in `credentials` collection with computed `status` based on `expiresAt`
- Edit credential: update existing document. If `expiresAt` changed, recompute `status` immediately.
- `lastAlertSent` resets to null when `expiresAt` is updated (so the alert cycle restarts for the new date)

### Who Can Add/Edit

| Action | Owner | Staff |
|--------|:-----:|:-----:|
| Add credential for self | Yes | Yes |
| Edit own credential | Yes | Yes |
| Add credential for another person | Yes | No |
| Edit another person's credential | Yes | No |


## Deleting a Credential

- Owner can delete any credential at the location
- Staff can delete their own credentials
- Confirmation dialog: "Delete this credential? The record will be removed."
- Hard delete from Firestore. Associated certificate photo deleted from Cloud Storage.
- If the credential was referenced in any override records, those overrides remain intact (they store the credential context at time of override, not a live reference)


## Shift Open Credential Check

When a user attempts to open a shift (see `09_Shift_Lifecycle.md`), the system checks their credentials:

### Query

```
credentials where userId == currentUser AND status == "expired"
```

Client-side also checks `expiresAt < now` for real-time accuracy beyond the daily cron.

### No Expired Credentials

Proceed with shift open. No UI interruption.

### Expired Credentials Found -- Staff Member

Hard block. Cannot open a shift.

```
┌──────────────────────────────────────┐
│  Expired Credential                  │
│                                      │
│  Your Food Handler Card expired      │
│  on Jan 15, 2026 (120 days ago).     │
│                                      │
│  Contact your manager to resolve     │
│  this before starting a shift.       │
│                                      │
│  [View My Credentials]               │
└──────────────────────────────────────┘
```

No override option for staff. They must get the credential renewed or have the owner override.

### Expired Credentials Found -- Owner

Warning with inline override option.

```
┌──────────────────────────────────────┐
│  Expired Credential                  │
│                                      │
│  Your Food Handler Card expired      │
│  on Jan 15, 2026 (120 days ago).     │
│                                      │
│  [Update Credential]                 │
│  [Override and Start Shift ▸]        │
└──────────────────────────────────────┘
```

Tapping "Override and Start Shift" opens the override form (see below).


## Override Flow

Triggered when an owner proceeds past an expired credential check (either their own or when a staff member with an expired credential needs to work and the owner overrides on their behalf from the staff management context).

### Override Form

```
┌──────────────────────────────────────┐
│  Override Expired Credential         │
│                                      │
│  Food Handler Card                   │
│  Expired: Jan 15, 2026 (120 days)   │
│                                      │
│  Reason:                             │
│  ┌────────────────────────────────┐  │
│  │ ○ Renewal in progress         │  │
│  │ ○ Appointment scheduled       │  │
│  │ ○ Waiting for replacement     │  │
│  │ ○ Emergency staffing          │  │
│  │ ○ Other                       │  │
│  └────────────────────────────────┘  │
│                                      │
│  Additional detail (optional):       │
│  [________________________________]  │
│                                      │
│  ⚠ This override is permanent and   │
│  will appear in exported binders.    │
│                                      │
│  [Cancel]  [Confirm Override]        │
└──────────────────────────────────────┘
```

### Override Reason Options

| Value | Label |
|-------|-------|
| `renewal_in_progress` | Renewal in progress |
| `appointment_scheduled` | Appointment scheduled |
| `waiting_replacement` | Waiting for replacement |
| `emergency_staffing` | Emergency staffing |
| `other` | Other |

### Override Document Creation

On "Confirm Override", create an `overrides` document (see `02_Database_Schema.md`):

- `locationId`: current location
- `credentialId`: the expired credential's ID
- `userId`: the person with the expired credential
- `approvedBy`: the owner's userId (always the current user, since only owners can override)
- `reason`: selected reason value
- `reasonDetail`: optional free-text (max 200 chars)
- `daysExpired`: computed from `credential.expiresAt` to now
- `shiftId`: the shift being opened (set after shift creation)
- `createdAt`: now

The override document is immutable. Firestore security rules reject any update or delete operations on the `overrides` collection.

After the override is recorded, the shift open flow continues normally.


## Override Audit Log

Owners can view all overrides for their location from Settings > Audit Log.

Sorted by `createdAt` DESC. Each row shows:
- Date and time
- Staff member name
- Credential type
- Days expired at time of override
- Reason

This data is also included in PDF binder exports (see `14_PDF_Export.md`).


## Offline Behavior

- Credential list reads from Firestore cache when offline
- Adding or editing credentials works offline (writes queue for sync)
- Certificate photo upload queues per `11_Photo_Capture.md`
- Shift open credential check works offline using cached credential data. If a credential's `expiresAt` is in the past based on the device clock, the block applies.
- Override creation works offline (writes queue for sync)
- Edge case: if the device clock is wrong, the credential check may produce incorrect results. Acceptable risk for V1.


## Gaps & Assumptions

| Item | Detail |
|------|--------|
| **Credential renewal flow** | No in-app renewal process. The user updates the `expiresAt` date and uploads a new certificate photo manually. Post-MVP could integrate with certification providers. |
| **Multiple credentials of the same type** | Allowed. A person could have two Food Handler cards (e.g., from different states). No uniqueness constraint on type per user. |
| **Credential ownership on staff removal** | When a staff member is removed, their credentials remain in the `credentials` collection tied to the `locationId`. The owner can still view them for compliance history. The removed user can no longer see or edit them. |
| **Override for staff by proxy** | V1 only checks the person opening the shift. If a staff member with an expired credential is working the shift but did not open it, no check or block occurs. Full per-person enforcement would require a shift roster feature (post-MVP). |
| **Bulk credential import** | No CSV or bulk upload for V1. Each credential is entered individually. Acceptable for teams of 1-8 people with 1-3 credentials each. |  
