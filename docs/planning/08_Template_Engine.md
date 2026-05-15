▸ Extended thinking (927 chars)  
## Overview

Templates are reusable checklist definitions that drive the shift logging experience. When an owner opens a shift, they pick a template, and the system generates log entries from it. KitchenBinder ships with manually curated system templates organized by kitchen type and city. Owners start from these and customize freely. Templates are the bridge between city-specific inspection requirements and daily shift work.


## Dependencies

- `02_Database_Schema.md` -- `templates` collection schema, item structure
- `05_Onboarding.md` -- Template selection and copy during onboarding
- `09_Shift_Lifecycle.md` -- Template snapshot at shift open
- `10_Shift_Logging.md` -- Log entries generated from template items
- `17_City_Inspection_Rules.md` -- Source content for system templates


## Template Types

| Type | `source` value | `locationId` | Who creates | Editable by owner |
|------|---------------|-------------|-------------|-------------------|
| System | `system` | null | Seeded by deploy script | No (read-only, used as starting points) |
| Custom | `custom` | Set to owner's location | Owner (or copied from system during onboarding) | Yes |

Owners never edit system templates directly. They work with copies. When an owner selects a system template during onboarding or browses system templates later, a copy is created in their location with `source: custom`.


## Template Item Types

Each item in a template's `items` array has a `type` that determines the log entry UI and validation.

### `checklist`

A yes/no task. "Did you do this?"

- Example: "Sanitize prep surfaces"
- Completion: toggle checkbox
- No value field needed

### `temperature`

A numeric reading with acceptable range.

- Example: "Walk-in cooler temperature"
- Completion: enter numeric value + toggle checkbox
- Fields: `unit` (F or C), `minValue`, `maxValue`
- If the entered value falls outside min/max range, the log entry is auto-flagged (see `10_Shift_Logging.md`)
- min/max are optional -- if omitted, any value is accepted without flagging

### `cleaning`

Identical to `checklist` in behavior but categorized separately for reporting and PDF export grouping. Cleaning tasks are grouped under their own section in the shift log and PDF binder.

- Example: "Deep clean fryer"
- Completion: toggle checkbox


## Template Editor

Accessible from Settings > Templates (owner only). Lists all custom templates for the location plus a section for browsing system templates.

### Template List Screen

```
┌──────────────────────────────────┐
│  ← Settings    Templates         │
├──────────────────────────────────┤
│  [+ New Template]                │
├──────────────────────────────────┤
│  My Templates (2)                │
│  ┌────────────────────────────┐  │
│  │ Morning Prep     12 items  │  │
│  │ Closing Checklist  8 items │  │
│  └────────────────────────────┘  │
│                                  │
│  City Templates                  │
│  Browse LA inspection checklists │
│  [Browse →]                      │
└──────────────────────────────────┘
```

"My Templates" queries `templates` where `locationId` matches and `isActive == true`, ordered by `updatedAt` DESC.

"City Templates" links to a browsable list of system templates filtered by the location's `cityCode` and `type`. Tapping a system template shows a preview with a "Use This Template" button that copies it to the owner's custom templates.

### Template Edit Screen

Opened by tapping a custom template from the list, or when creating a new template.

| Field | Input | Validation |
|-------|-------|------------|
| Template name | Text input | Required, max 80 chars |
| Items | Ordered list (see below) | At least 1 item required |

### Item Editor

Each item in the list is an editable row:

```
┌──────────────────────────────────────┐
│  ≡  ☐ Sanitize prep surfaces    ╳   │
│     Type: Checklist  Required: Yes   │
└──────────────────────────────────────┘

┌──────────────────────────────────────┐
│  ≡  🌡 Walk-in cooler temp      ╳   │
│     Type: Temperature  Unit: °F      │
│     Min: 35  Max: 40  Required: Yes  │
└──────────────────────────────────────┘
```

- Drag handle (≡) on the left for reordering
- Delete button (X) on the right
- Tapping the row expands inline editing for all item fields
- "Add Item" button at the bottom of the list opens an inline form

### Item Fields

| Field | Input | Default | Notes |
|-------|-------|---------|-------|
| Label | Text input | -- | Required, max 120 chars |
| Type | Segmented control | `checklist` | `checklist`, `temperature`, `cleaning` |
| Required | Toggle | true | Required items must be completed before shift close |
| Unit | Segmented control | `F` | Only shown for `temperature` type. Options: `F`, `C` |
| Min value | Numeric input | empty | Only shown for `temperature` type. Optional. |
| Max value | Numeric input | empty | Only shown for `temperature` type. Optional. |

### Save Behavior

- Save button at the top right of the edit screen
- Writes the full template document to Firestore (items array is replaced entirely, not patched)
- `updatedAt` set to now
- `sortOrder` values on items are recomputed sequentially (0, 1, 2...) based on current list order
- Saving does not affect any open or past shifts -- they use their own template snapshot


## Template Snapshot

When a shift opens, the selected template's current state is frozen into the shift document as `templateSnapshot`. This is a full copy of the template's `items` array at that moment.

Why snapshot instead of reference:
- Owner may edit a template mid-shift or between shifts
- Completed shifts must reflect exactly what was asked at the time
- PDF exports must show the checklist as it was, not as it currently is
- Avoids retroactive changes to compliance records

The snapshot is stored as a map on the shift document (see `02_Database_Schema.md`). It is never updated after shift creation.


## Creating Templates

### From System Template

1. Owner browses city templates from the template list screen
2. Taps "Use This Template" on a system template
3. System creates a copy: new document in `templates` with `source: custom`, `locationId` set, all items copied
4. Owner is taken to the template edit screen for the new copy
5. Owner can rename it, add/remove/reorder items, then save

### From Scratch

1. Owner taps "+ New Template" on the template list screen
2. Opens the template edit screen with an empty item list
3. Owner adds a name and items, then saves
4. Document created with `source: custom`, `locationId` set


## Deactivating Templates

- No hard delete. Owner taps a "Deactivate" option (accessible from the edit screen or a swipe action on the list).
- Sets `isActive: false` on the template document
- Deactivated templates disappear from the template list and the shift-open template picker
- Past shifts that used the template are unaffected (they have snapshots)
- Deactivated templates can be reactivated from a "Show inactive" toggle on the template list screen


## Template Limits

| Constraint | Value | Rationale |
|------------|-------|-----------|
| Max templates per location | 10 active | Prevents clutter. Small kitchens rarely need more than 2-3. |
| Max items per template | 50 | Keeps Firestore document size manageable and shift logging practical. |
| Min items per template | 1 | A template with zero items serves no purpose. |

Limits enforced client-side. The "+ New Template" button is disabled at 10 active templates with a tooltip: "Maximum 10 active templates. Deactivate one to create another."


## System Template Seeding

System templates must exist in Firestore before the first user signs up. See `17_City_Inspection_Rules.md` for content sourcing and structure.

Seeding approach:
- A deployment script reads template definitions from a JSON file in the codebase
- Script writes or updates documents in the `templates` collection with `source: system` and `locationId: null`
- Script is idempotent -- running it again updates existing system templates without creating duplicates (match on a stable `templateCode` field or document ID)
- System template updates do not propagate to existing custom copies -- owners who copied a system template keep their version


## Offline Behavior

- Template list and edit screens work offline via Firestore cache
- Edits queue in Firestore offline persistence and sync on reconnect
- Creating a new template offline works -- the document is created locally and syncs later
- Browsing system templates offline works only if they were previously cached (they load once during onboarding and are cached from that point)


## Gaps & Assumptions

| Item | Detail |
|------|--------|
| **Template versioning** | No version history for custom templates. Edits overwrite the previous state. If an owner accidentally deletes items, there is no undo beyond the snapshots frozen into past shifts. Post-MVP could add version history. |
| **Template sharing** | No mechanism to share templates between locations. Post-MVP feature for multi-location owners or a community template library. |
| **Item reordering implementation** | Drag-and-drop reordering on mobile can be finicky. Fallback: up/down arrow buttons on each item row. Implementation should support both. |
| **Temperature unit consistency** | A template can have some items in Fahrenheit and others in Celsius. No enforcement of consistency. Assumed this is fine -- some equipment may report in different units. |
| **System template update notifications** | When a city updates its inspection rules and system templates are updated, owners who copied the old version are not notified. Post-MVP could flag: "An updated version of this template is available." |  
