▸ Extended thinking (331 chars)  
## Overview

Shift logging is the core daily interaction in KitchenBinder. Once a shift is open, staff work through a checklist of log entries -- ticking off tasks, recording temperatures, attaching photos, and adding notes. Each entry is an individual Firestore document in the `logEntries` subcollection, created when the shift opens (see `09_Shift_Lifecycle.md`). This file covers the checklist UI, entry completion behavior, and validation logic.


## Dependencies

- `02_Database_Schema.md` -- `logEntries` subcollection schema
- `04_UI_Design_System.md` -- Checklist item component pattern, touch targets
- `08_Template_Engine.md` -- Item types (`checklist`, `temperature`, `cleaning`)
- `09_Shift_Lifecycle.md` -- Shift open creates entries, shift close evaluates them
- `11_Photo_Capture.md` -- Photo attachment per entry


## Active Shift Checklist Screen

This is the screen users spend the most time on. It renders all `logEntries` for the active shift, ordered by `sortOrder`.

### Layout

```
┌──────────────────────────────────────┐
│  Morning Prep          Close Shift ▸ │
│  Open 1h 32m    8/12 completed       │
├──────────────────────────────────────┤
│                                      │
│  Temperature Checks                  │
│  ┌────────────────────────────────┐  │
│  │ ✓  Walk-in cooler        📷 1 │  │
│  │    38°F  ✓ In range           │  │
│  ├────────────────────────────────┤  │
│  │ ☐  Prep station          📷   │  │
│  │    [___°F]  35-40°F           │  │
│  ├────────────────────────────────┤  │
│  │ ⚑  Freezer              📷 2 │  │
│  │    12°F  ✗ Out of range       │  │
│  └────────────────────────────────┘  │
│                                      │
│  Prep Tasks                          │
│  ┌────────────────────────────────┐  │
│  │ ✓  Sanitize prep surfaces 📷  │  │
│  ├────────────────────────────────┤  │
│  │ ☐  Check handwashing stations │  │
│  └────────────────────────────────┘  │
│                                      │
│  Cleaning                            │
│  ┌────────────────────────────────┐  │
│  │ ☐  Deep clean fryer      📷   │  │
│  └────────────────────────────────┘  │
│                                      │
└──────────────────────────────────────┘
```

### Section Grouping

Log entries are grouped by type for display:
1. **Temperature Checks** -- all entries with `type: temperature`
2. **Prep Tasks** -- all entries with `type: checklist`
3. **Cleaning** -- all entries with `type: cleaning`

Within each group, entries are ordered by `sortOrder`. Section headers show the group name and a completion count (e.g., "2/4").

If all items in a section are completed, the section header shows a checkmark.


## Completing a Checklist Item

### Type: `checklist` and `cleaning`

Tap the checkbox to toggle completion.

**On complete:**
1. Update `logEntries` document:
   - `completed`: true
   - `completedBy`: current user's ID
   - `completedAt`: now
2. Checkbox fills with `success` color
3. Row background transitions to `neutral-50` (200ms fade)

**On un-complete** (tapping a completed item):
1. Update `logEntries` document:
   - `completed`: false
   - `completedBy`: null
   - `completedAt`: null
2. Checkbox returns to empty state

Un-completing is allowed at any time while the shift is open. Once the shift is closed, all entries are read-only.


### Type: `temperature`

Temperature entries require a numeric value before they can be marked complete.

1. Tap the numeric input field. Keyboard opens with numeric pad.
2. Enter the temperature value.
3. On input blur or "Done" tap:
   - Value is written to `logEntries.value`
   - Range check runs immediately (see validation below)
   - If value is present, the checkbox becomes tappable
4. Tap checkbox to mark complete (same write as checklist items, plus `value` is already set)

The temperature input shows the expected unit (°F or °C) as a suffix and the acceptable range below the input as helper text (e.g., "35-40°F").

**Un-completing** a temperature entry clears `completed`, `completedBy`, and `completedAt` but retains the `value`. The user can update the value and re-complete.


## Temperature Range Validation

When a temperature value is entered and the template item defines `minValue` and/or `maxValue`:

| Condition | Result |
|-----------|--------|
| Value within range | Show "In range" in `success` color. No flag. |
| Value below min | Auto-flag the entry. Show "Out of range" in `error` color. |
| Value above max | Auto-flag the entry. Show "Out of range" in `error` color. |
| No min/max defined | No validation. Any value accepted. |

Auto-flagging sets `flagged: true` on the log entry. The flag persists even if the user later changes the value to be in range -- manual unflag is required (see flagging section below). This prevents staff from simply re-entering a "correct" value to clear a flag without actually addressing the issue.

The entry can still be marked as completed even when flagged. Flagging is informational for the compliance record, not a blocker.


## Flagging Entries

Any entry can be manually flagged by staff to indicate it needs attention.

**To flag**: long-press (500ms) on the entry row, or tap a flag icon that appears on expand. Sets `flagged: true`.

**To unflag**: same gesture on a flagged entry. Sets `flagged: false`.

**Visual treatment of flagged entries**:
- Left border: 4px in `amber-500`
- Small flag icon next to the label
- Flagged entries sort normally (do not float to top) -- they stay in template order

Auto-flagged entries (out-of-range temperatures) look identical to manually flagged entries. Both appear in the shift summary and PDF export.


## Adding Notes to an Entry

Tap an entry row to expand it. The expanded view shows:

```
┌──────────────────────────────────────┐
│ ✓  Walk-in cooler              📷 1  │
│    38°F  ✓ In range                  │
│ ┌──────────────────────────────────┐ │
│ │ Add a note...                    │ │
│ └──────────────────────────────────┘ │
│ Photos: [thumb1]                     │
│                                      │
│ Completed by Maria, 8:42 AM         │
└──────────────────────────────────────┘
```

- Notes field: multi-line text input, max 500 characters
- Notes save on blur (written to `logEntries.notes`)
- Notes are optional on all entry types
- The expanded view also shows attached photo thumbnails and completion metadata


## Photo Attachment

Each log entry has a camera icon button. Tapping it opens the photo capture flow (see `11_Photo_Capture.md`).

- Max 3 photos per log entry
- Camera icon shows a badge with the current photo count when > 0
- Photos appear as thumbnails in the expanded entry view
- Total shift photo count (across all entries) is capped at 20 (enforced by `11_Photo_Capture.md`)


## Progress Indicators

### Shift Header

The header bar on the checklist screen shows:
- Completion fraction: "8/12 completed"
- Progress bar: thin horizontal bar below the header, fill percentage = completed/total, colored `success`

### Section Headers

Each section shows its own completion count: "Temperature Checks (2/4)"

### Real-Time Updates

All progress indicators update immediately on entry completion. If multiple users are logging on the same shift from different devices, Firestore real-time listeners keep all views in sync.


## Read-Only Mode

Once a shift is closed, the checklist becomes read-only:
- Checkboxes are non-interactive
- Temperature inputs are disabled
- Notes fields are disabled
- Photo capture buttons are hidden
- A banner at the top reads: "Shift closed [date/time]"
- All data remains visible for review

Read-only mode also applies when viewing historical shifts from the History tab.


## Real-Time Sync Behavior

The checklist screen uses a Firestore real-time listener on the `logEntries` subcollection. This means:
- Changes from other devices appear within seconds when online
- Offline changes are reflected immediately in the local UI (optimistic writes)
- No manual refresh needed

Each log entry is its own document, so two users completing different entries simultaneously never conflict. If two users update the same entry, last-write-wins applies. Given the small team size (1-8 people), same-entry conflicts are rare and the last-write result is acceptable.


## Offline Behavior

- All log entry reads come from Firestore cache when offline
- Completing items, entering temperatures, adding notes, and flagging all write to the local cache and queue for sync
- Photo attachment works offline (see `11_Photo_Capture.md` and `15_Offline_Sync.md`)
- Progress indicators update from local data, no connectivity needed
- No visual difference in the checklist UI when offline, other than the global offline banner (see `04_UI_Design_System.md`)


## Gaps & Assumptions

| Item | Detail |
|------|--------|
| **Entry reordering** | Log entries are locked to their template-defined `sortOrder` for the duration of the shift. No rearranging during logging. |
| **Bulk actions** | No "mark all complete" or "complete section" shortcut. Each entry must be individually completed. This is intentional -- compliance logging should be deliberate, not bulk-dismissed. |
| **Temperature decimal precision** | Integer values only for V1. Decimal temperatures (e.g., 38.5°F) are not supported. Most kitchen thermometers display whole numbers. |
| **Entry timestamps** | `completedAt` records when the checkbox was tapped, not when the temperature was entered or the photo was taken. Photo timestamps are captured separately in `11_Photo_Capture.md`. |
| **Large checklists** | Templates can have up to 50 items (see `08_Template_Engine.md`). The checklist screen needs to perform well with 50 entries + section grouping. Flat list with section headers is sufficient -- no virtualization needed at this scale. |
| **Required item enforcement** | Required items are only enforced at shift close (a warning, not a hard block). During the shift, required and optional items look the same except for a small "Required" label on required items. |  
