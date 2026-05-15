## Overview

A location represents a single kitchen, truck, or commissary in KitchenBinder. V1 supports one location per owner account. The location document is created during onboarding with minimal data (type and city), and the owner fills in remaining details later from Settings. This file covers location configuration, display, and the constraints that shape the future multi-location upgrade path.


## Dependencies

- `02_Database_Schema.md` -- `locations` collection schema
- `05_Onboarding.md` -- Initial location creation during onboarding
- `04_UI_Design_System.md` -- Settings screen layout patterns
- `01_Auth.md` -- Owner role required for all location edits


## Location Settings Screen

Accessible from Settings tab (owner only). Displays all editable fields for the current location.

### Editable Fields

| Field | Input Type | Validation | Notes |
|-------|-----------|------------|-------|
| Kitchen name | Text input | Required, max 80 chars | e.g., "Mike's Taco Truck" |
| Kitchen type | Select dropdown | Required | `food_truck`, `ghost_kitchen`, `commissary`, `small_kitchen`. Changing this does not retroactively update existing templates. |
| City | Select dropdown | Required | Same options as onboarding (5 cities + generic). Changing city shows a confirmation: "This won't change your existing checklists. Browse new city templates in Settings > Templates." |
| Address | Text input | Optional, max 200 chars | Free-text. No geocoding or validation for V1. |
| Timezone | Select dropdown | Required | Pre-populated from city during onboarding. Full list of US timezones available. Affects how shift times display. |

### Field Behavior

- Fields save individually on blur or on explicit "Save" tap per field (inline save pattern, not a form with a single submit button)
- Show a brief success toast on save: "Saved"
- Show inline error below the field if validation fails
- Changing kitchen type or city does not trigger any cascading data changes -- existing shifts, templates, and credentials are unaffected

### Name Prompt

During onboarding, kitchen name is skipped for speed. The dashboard shows a non-blocking prompt card after onboarding:

```
┌──────────────────────────────────────┐
│  Name your kitchen                   │
│  Add a name so your team knows       │
│  which location this is.             │
│                                      │
│  [Kitchen name________________]      │
│  [Save]                              │
│  ╳ Dismiss                           │
└──────────────────────────────────────┘
```

- Appears on the dashboard until the owner either saves a name or dismisses it
- Dismissing hides it permanently (store a `namePromptDismissed` flag in local storage, not Firestore)
- If dismissed, the owner can still set the name in Settings at any time


## Location Data Usage

The location document is referenced throughout the app. Here is where each field matters:

| Field | Used By | How |
|-------|---------|-----|
| `name` | Dashboard header, PDF export header, staff view | Display only. Falls back to kitchen type label if empty (e.g., "Food Truck"). |
| `type` | Template filtering, onboarding | Filters system templates by kitchen type. Shown in PDF export metadata. |
| `cityCode` | Template filtering, inspection rule matching | Determines which city-specific templates are available. See `17_City_Inspection_Rules.md`. |
| `timezone` | Shift time display, credential expiration calculation, PDF timestamps | All stored timestamps are UTC. Timezone converts for display. See `02_Database_Schema.md`. |
| `address` | PDF export | Included in the binder header if present. Optional. |
| `activeShiftId` | Shift lifecycle, dashboard | Tracks whether a shift is currently open. See `09_Shift_Lifecycle.md`. |
| `ownerId` | Auth, security rules | Links location to its owner for permission checks. |


## Single-Location Constraint

V1 enforces one location per owner account. This is enforced at multiple levels:

1. **Onboarding**: Creates exactly one location document and links it to the user
2. **UI**: No location switcher, no "Add Location" button, no multi-location views
3. **Security rules**: User document has a single `locationId` field, not an array
4. **Data queries**: All queries filter by the single `locationId` on the user document

There is no server-side enforcement preventing a second location document from being created via direct Firestore writes. The constraint is UI-enforced for V1 simplicity.


## Multi-Location Upgrade Path

These decisions keep V1 simple while avoiding data model rewrites later:

| Decision | Rationale |
|----------|-----------|
| `locationId` is a field on the user document, not embedded in auth claims | Easy to change from a single string to an array of strings later |
| Location is a root-level collection, not nested under users | Multiple users already reference the same location; this structure scales to multiple locations per user |
| All data (shifts, templates, credentials) references `locationId` | Adding a second location means the same queries work -- just with a different `locationId` filter |
| Templates are per-location, not per-user | When multi-location arrives, each location has its own templates naturally |

The migration path for multi-location:
1. Change `locationId` on the user document from a string to an array
2. Add a location switcher to the UI
3. Update security rules to check array membership instead of equality
4. Update all queries to accept the currently-selected locationId
5. Update pricing to gate the number of locations per account

No data migration needed -- just schema interpretation changes.


## Location Deletion

There is no standalone "delete location" action. Location deletion only happens as part of full account deletion (see `03_API_Endpoints.md`, `deleteAccount` function). This is intentional:

- V1 has one location per account, so deleting the location IS deleting the account
- Prevents accidental data loss from a misplaced tap
- Avoids orphaned user documents pointing to a deleted location


## Staff View of Location

Staff members see a read-only location context:

- Kitchen name displayed in the top bar or dashboard header
- Kitchen type and city are not displayed to staff (no practical value for their workflow)
- Staff cannot access Location Settings
- If the location is deleted (owner deletes account), staff see: "This kitchen is no longer active. Contact your manager." Then signed out on next action.


## Offline Behavior

- Location document is cached by Firestore offline persistence
- Edits to location settings made while offline queue and sync when connectivity returns
- If the owner changes the timezone offline, shift timestamps already recorded remain in UTC -- only display conversion changes
- The name prompt card (dashboard) works offline since the dismiss flag is in local storage


## Gaps & Assumptions

| Item | Detail |
|------|--------|
| **Kitchen name uniqueness** | Not enforced. Two owners could name their locations identically. No practical issue for V1 (single location per account, no shared directory). |
| **City change impact** | Changing city does not migrate templates or flag mismatches between existing templates and the new city. The owner must manually browse and adopt new city templates. Acceptable for V1, but a post-MVP enhancement could prompt template review on city change. |
| **Address format** | Free-text only. No structured address fields, no geocoding, no map integration. Sufficient for PDF header display. Structured address is a post-MVP consideration for multi-location map views. |
| **Timezone edge cases** | If an owner changes timezone mid-shift, the open shift's `openedAt` is already stored in UTC and unaffected. The close time will also be UTC. Only the display of those times changes. No data inconsistency. |
| **Location transfer** | No mechanism to transfer a location to a different owner. If an owner sells their truck, they'd need to delete the account and have the new owner start fresh. Post-MVP consideration. |  
