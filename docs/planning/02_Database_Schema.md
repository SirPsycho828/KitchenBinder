## Overview

All application data lives in Cloud Firestore. Collections are structured for efficient mobile reads, offline sync compatibility, and straightforward security rules. Photos and certificate files are stored in Cloud Storage with references in Firestore documents.

This schema supports a single-location-per-owner model for V1. Multi-location restructuring is deferred to `18_Future_Features.md`.


## Dependencies

- `01_Auth.md` -- Role definitions, security rule requirements
- `03_API_Endpoints.md` -- Cloud Functions that read/write these collections
- `15_Offline_Sync.md` -- Offline persistence constraints on document size and query patterns


## Collection Hierarchy

```
users (root)
locations (root)
  └── shifts (subcollection)
       └── logEntries (subcollection)
staffInvites (root)
templates (root)
credentials (root)
overrides (root)
```

Root collections are used for `staffInvites`, `templates`, `credentials`, and `overrides` (rather than subcollections of `locations`) to simplify security rules and allow direct queries by phone number or userId without knowing the locationId first.


## Collections

### `users`

**Purpose**: One document per authenticated user. Created at signup.

| Field | Type | Notes |
|-------|------|-------|
| id | string | Same as Firebase Auth UID |
| phone | string | E.164 format |
| displayName | string | Set during onboarding or invite acceptance |
| role | string | `owner` or `staff` |
| locationId | string | Reference to their location. Null if removed. |
| createdAt | timestamp | |
| lastActiveAt | timestamp | Updated on each app open |

No composite indexes needed.


### `locations`

**Purpose**: One document per kitchen/truck. Created during owner onboarding.

| Field | Type | Notes |
|-------|------|-------|
| id | string | Auto-generated |
| ownerId | string | Reference to `users` doc |
| name | string | e.g., "Mike's Taco Truck" |
| type | string | `food_truck`, `ghost_kitchen`, `commissary`, `small_kitchen` |
| cityCode | string | e.g., `la`, `houston`, `austin`, `miami`, `portland` |
| address | string | Optional. Free-text for V1. |
| timezone | string | IANA timezone, e.g., `America/Los_Angeles`. Set from city during onboarding, editable. |
| activeShiftId | string | Null when no shift is open. Reference to current `shifts` subcollection doc. |
| createdAt | timestamp | |

**Composite index**: `ownerId` + `createdAt` (for future multi-location queries).


### `locations/{locationId}/shifts`

**Purpose**: One document per shift. The core operational unit.

| Field | Type | Notes |
|-------|------|-------|
| id | string | Auto-generated |
| locationId | string | Denormalized for query convenience |
| openedBy | string | userId of person who opened the shift |
| closedBy | string | Null until closed |
| templateId | string | Template used for this shift's checklist |
| templateSnapshot | map | Frozen copy of template at shift open time. See `08_Template_Engine.md`. |
| status | string | `open` or `closed` |
| openedAt | timestamp | |
| closedAt | timestamp | Null until closed |
| photoCount | number | Running count, enforced client-side. Max 20. |
| summary | map | Computed at close: `{ totalItems, completedItems, flaggedItems, photoCount }` |

**Composite indexes**:
- `locationId` + `openedAt` DESC (shift history queries)
- `locationId` + `status` (find active shift)


### `locations/{locationId}/shifts/{shiftId}/logEntries`

**Purpose**: Individual checklist items, temperature readings, and cleaning tasks completed during a shift.

| Field | Type | Notes |
|-------|------|-------|
| id | string | Auto-generated |
| type | string | `checklist`, `temperature`, `cleaning` |
| label | string | Display text, from template snapshot |
| completed | boolean | |
| value | string | For temperature entries: the recorded value. Null for checklist/cleaning. |
| unit | string | `F` or `C`. Null for non-temperature entries. |
| flagged | boolean | Manually flagged as needing attention |
| notes | string | Optional free-text |
| photoIds | array\<string\> | References to Cloud Storage paths. Max 3 per entry. |
| completedBy | string | userId |
| completedAt | timestamp | Null until completed |
| sortOrder | number | Matches template item order |

**Composite index**: `shiftId` + `sortOrder` (render in template order).

Log entries are created in bulk when a shift opens (one per template item), with `completed: false`. Staff fill them in during the shift.


### `staffInvites`

**Purpose**: Pending invitations for staff members who haven't signed up yet.

| Field | Type | Notes |
|-------|------|-------|
| id | string | Auto-generated |
| phone | string | E.164 format. The invited phone number. |
| locationId | string | |
| invitedBy | string | Owner's userId |
| displayName | string | Name the owner entered for this person |
| status | string | `pending` or `claimed` |
| createdAt | timestamp | |
| claimedAt | timestamp | Null until claimed |

**Composite index**: `phone` + `status` (lookup during auth flow).


### `templates`

**Purpose**: Reusable shift checklist definitions. Owners start from curated city templates and customize.

| Field | Type | Notes |
|-------|------|-------|
| id | string | Auto-generated |
| locationId | string | Null for system-curated templates |
| name | string | e.g., "Morning Prep Checklist" |
| source | string | `system` (curated) or `custom` (owner-created/edited) |
| kitchenType | string | Matches location type. Null for universal templates. |
| cityCode | string | Null for universal templates |
| items | array\<map\> | Ordered list of checklist items (see below) |
| isActive | boolean | Soft delete / archive flag |
| createdAt | timestamp | |
| updatedAt | timestamp | |

**Template item shape** (elements of `items` array):

| Field | Type | Notes |
|-------|------|-------|
| label | string | Display text |
| type | string | `checklist`, `temperature`, `cleaning` |
| required | boolean | Must be completed before shift close |
| unit | string | `F` or `C` for temperature items |
| minValue | number | Optional. Minimum acceptable temperature. |
| maxValue | number | Optional. Maximum acceptable temperature. |
| sortOrder | number | |

**Composite index**: `locationId` + `isActive` (owner's template list), `cityCode` + `kitchenType` + `source` (system template lookup during onboarding).


### `credentials`

**Purpose**: Per-person documents like food handler permits, ServSafe certs, business licenses.

| Field | Type | Notes |
|-------|------|-------|
| id | string | Auto-generated |
| userId | string | The staff member or owner this belongs to |
| locationId | string | |
| type | string | `food_handler`, `servsafe`, `business_license`, `health_permit`, `other` |
| customLabel | string | For `other` type |
| issuedAt | timestamp | Optional |
| expiresAt | timestamp | |
| photoPath | string | Cloud Storage path to certificate photo |
| status | string | Computed: `valid`, `expiring_soon`, `expired` |
| lastAlertSent | string | Which alert tier was last sent: `60d`, `30d`, `14d`, `7d`, or null |
| createdAt | timestamp | |
| updatedAt | timestamp | |

**Composite indexes**:
- `locationId` + `expiresAt` (credential dashboard, sorted by urgency)
- `userId` + `status` (per-person credential view)

The `status` field is recomputed by a daily Cloud Function (see `13_SMS_Notifications.md`). Thresholds: `expiring_soon` = within 60 days, `expired` = past `expiresAt`.


### `overrides`

**Purpose**: Immutable audit records created when an owner assigns a shift lead despite an expired credential. See `12_Credential_Tracking.md`.

| Field | Type | Notes |
|-------|------|-------|
| id | string | Auto-generated |
| locationId | string | |
| credentialId | string | Which credential was expired |
| userId | string | The staff member with the expired credential |
| approvedBy | string | Owner's userId |
| reason | string | Selected from predefined list |
| reasonDetail | string | Optional free-text elaboration |
| daysExpired | number | How many days past expiration at time of override |
| shiftId | string | The shift this override was created for |
| createdAt | timestamp | |

**No updates or deletes permitted.** Security rules enforce immutability.

**Composite index**: `locationId` + `createdAt` DESC (audit log view and PDF export).


## Cloud Storage Structure

```
locations/{locationId}/
  shifts/{shiftId}/
    photos/{photoId}.jpg          -- Shift log photos (compressed, max 1200px wide)
  credentials/{credentialId}/
    certificate.jpg               -- Certificate/permit photos
```

Storage security rules mirror Firestore: authenticated users linked to the location can read; write rules match the Firestore permission matrix from `01_Auth.md`.


## Data Lifecycle

| Data | Active Retention | Archive |
|------|-----------------|---------|
| Shifts + log entries | 1 year | Move to cold storage (strategy TBD) |
| Photos | 1 year | Delete or move to cold storage |
| Credentials | Until manually removed or account deleted | N/A |
| Overrides | Permanent | Never deleted |
| Templates | Until deactivated by owner | Soft-deleted, retained |
| Users | Until account deletion | Hard delete per privacy requirements |


## Gaps & Assumptions

| Item | Detail |
|------|--------|
| **Archival strategy** | PRD specifies 1-year active + archival but no mechanism is defined. Options: scheduled Cloud Function that moves old shifts to a separate `archivedShifts` collection, or export to Cloud Storage as JSON. Needs decision before launch. |
| **Document size limits** | Firestore max document size is 1MB. The `templateSnapshot` map on shifts and the `items` array on templates could grow large for complex checklists. Assumed max ~50 items per template, well within limits. |
| **Credential status sync** | `status` field on credentials is recomputed daily by a Cloud Function rather than on every read. This means status could be stale by up to 24 hours. Acceptable for V1 given alert thresholds are in days. |
| **Timezone handling** | All timestamps stored as Firestore timestamps (UTC). Display conversion uses the location's `timezone` field. Shift boundaries (open/close) are recorded as absolute times, not relative to local time. |
| **Soft delete pattern** | Templates use `isActive` flag. No other collection uses soft delete -- shifts, credentials, and overrides are hard-retained during active period. Account deletion is a hard delete of all associated data. |
| **Photo orphan cleanup** | If a photo is uploaded to Cloud Storage but the corresponding logEntry or credential document is never saved (e.g., app crash), the photo becomes orphaned. A periodic cleanup function is recommended but not specified for V1. |  
