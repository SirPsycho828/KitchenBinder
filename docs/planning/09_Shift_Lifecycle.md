## Overview

The shift is KitchenBinder's core unit of work. A shift is a time-bounded container: open it, complete checklist items with photos and temperature readings, close it. The closed shift becomes a compliance artifact. This file covers opening, closing, and managing shifts. The actual logging of entries within a shift is covered in `10_Shift_Logging.md`.

Only one shift can be active per location at a time.


## Dependencies

- `02_Database_Schema.md` -- `shifts`, `logEntries` subcollection, `locations.activeShiftId`
- `03_API_Endpoints.md` -- `onShiftClose` triggered function
- `04_UI_Design_System.md` -- Layout, touch targets, confirmation dialogs
- `08_Template_Engine.md` -- Template selection and snapshot mechanism


## Opening a Shift

### Who Can Open

Any authenticated user linked to the location (owner or staff) can open a shift, provided no shift is currently active.

### Precondition Check

Before showing the open shift flow, check `locations/{locationId}.activeShiftId`:
- If null: no active shift, proceed with open flow
- If set: a shift is already open, redirect to the active shift view

### Open Shift Flow

**Step 1: Template Selection**

If the location has only one active template, skip this step and use it automatically.

If multiple active templates exist, show a selection screen:

```
┌──────────────────────────────────┐
│  Start a Shift                   │
├──────────────────────────────────┤
│  Pick a checklist                │
│                                  │
│  ┌────────────────────────────┐  │
│  │ Morning Prep      12 items │  │
│  ├────────────────────────────┤  │
│  │ Closing Checklist   8 items│  │
│  └────────────────────────────┘  │
│                                  │
│  [Start Shift]                   │
└──────────────────────────────────┘
```

Single-select list. "Start Shift" button disabled until a template is chosen.

**Step 2: Credential Check**

Before creating the shift, check if the user opening the shift has any expired credentials:

1. Query `credentials` where `userId` == current user and `status` == `expired`
2. If no expired credentials: proceed to shift creation
3. If expired credentials found and current user is staff: block with message "You have an expired credential. Contact your manager before starting a shift." Show which credential is expired.
4. If expired credentials found and current user is owner: show warning but allow proceeding (owners can self-override; log the override per `12_Credential_Tracking.md`)

Note: this check applies to the person opening the shift, not to all staff. KitchenBinder does not assign a "shift lead" role to the shift -- whoever opens it is recorded as `openedBy`.

**Step 3: Shift Creation**

All writes in a single Firestore batched write:

1. Create `shifts` document:
   - `locationId`: current location
   - `openedBy`: current user's ID
   - `closedBy`: null
   - `templateId`: selected template's ID
   - `templateSnapshot`: full copy of the template's `items` array
   - `status`: `open`
   - `openedAt`: now
   - `closedAt`: null
   - `photoCount`: 0
   - `summary`: null

2. Create one `logEntries` document per item in the template snapshot:
   - `type`: from template item
   - `label`: from template item
   - `completed`: false
   - `value`: null
   - `unit`: from template item (temperature only)
   - `flagged`: false
   - `notes`: null
   - `photoIds`: empty array
   - `completedBy`: null
   - `completedAt`: null
   - `sortOrder`: from template item

3. Update `locations/{locationId}`:
   - Set `activeShiftId` to the new shift's ID

4. Navigate to the active shift checklist view (see `10_Shift_Logging.md`)


## Active Shift View

When a shift is open, the app's default view is the active shift checklist. See `10_Shift_Logging.md` for the checklist interaction details.

The active shift view includes a header bar showing:
- Template name
- Time since shift opened (live counter, e.g., "Open 2h 15m")
- "Close Shift" button in the top right

If the user navigates away (to credentials, history, settings) and returns to the Shift tab, they always land back on the active shift.


## Closing a Shift

### Who Can Close

Any authenticated user linked to the location can close the active shift. It does not need to be the same person who opened it. This accommodates shift handoffs where one person opens and another closes.

### Close Flow

**Step 1: Completion Check**

Before closing, evaluate all `logEntries` for the shift:

- Count total items, completed items, and required-but-incomplete items
- If all required items are completed: proceed to confirmation
- If required items are incomplete: show a warning

**Incomplete Items Warning:**

```
┌──────────────────────────────────┐
│  Incomplete required items       │
│                                  │
│  3 required items not completed: │
│  • Walk-in cooler temperature    │
│  • Sanitize prep surfaces        │
│  • Check handwashing stations    │
│                                  │
│  [Go Back]  [Close Anyway]       │
└──────────────────────────────────┘
```

"Close Anyway" is allowed -- the shift closes with incomplete items. Those items remain marked as incomplete in the record. This is a deliberate design choice: blocking shift close would create pressure to falsify entries. Better to have an honest incomplete record.

**Step 2: Confirmation**

```
┌──────────────────────────────────┐
│  Close this shift?               │
│                                  │
│  10 of 12 items completed        │
│  5 photos attached               │
│  1 item flagged                  │
│                                  │
│  [Cancel]  [Close Shift]         │
└──────────────────────────────────┘
```

**Step 3: Shift Close Write**

Client-side update:

1. Update `shifts/{shiftId}`:
   - `status`: `closed`
   - `closedBy`: current user's ID
   - `closedAt`: now

2. Clear `locations/{locationId}.activeShiftId` to null

The `onShiftClose` Cloud Function (see `03_API_Endpoints.md`) then computes and writes the `summary` map on the shift document. This ensures summary accuracy even if the client disconnects during close.


## Shift History

Accessible from the History tab (bottom nav).

### Owner View

Paginated list of all closed shifts for the location, ordered by `openedAt` DESC. 20 shifts per page, load more on scroll.

Each row shows:
- Date and time opened (in location timezone)
- Template name (from `templateSnapshot`, not current template)
- Summary: "10/12 completed, 5 photos, 1 flagged"
- Opened by / closed by names

Tapping a row opens a read-only view of that shift's checklist with all entries, photos, and notes.

### Staff View

Same list but filtered to shifts where `openedBy` or `closedBy` matches the current user. Staff cannot see shifts they were not involved in.


## Shift Deletion

Only the owner can delete a shift.

- Available from the shift detail view in History (not from the active shift)
- Confirmation dialog: "Delete this shift? This removes all entries and photos permanently. This cannot be undone."
- Destructive action: deletes the shift document, all `logEntries` subcollection documents, and associated photos from Cloud Storage
- Active shifts cannot be deleted -- must be closed first


## Edge Cases

| Scenario | Behavior |
|----------|----------|
| App killed while shift is open | Shift remains open. On next app open, `activeShiftId` is set, so the user lands on the active shift. No data loss -- Firestore offline persistence retains any logged entries. |
| Two users try to open a shift simultaneously | First batched write wins. Second write attempts to set `activeShiftId` which is already set. Client checks `activeShiftId` before writing; if race condition occurs, the second user sees "A shift is already open" on their next read. |
| Shift open for more than 24 hours | No auto-close. Allowed. Some kitchens run extended shifts. A future enhancement could add configurable shift duration warnings. |
| User who opened the shift is removed from location | Shift stays open. Anyone else on the location can close it. The `openedBy` field still references the removed user's ID -- this is intentional for the compliance record. |
| Closing shift with zero completed items | Allowed. The shift is still a valid record (it documents that nothing was done during that period). |


## Offline Behavior

- Opening a shift works offline. The batched write (shift doc, log entries, location update) queues locally and syncs when connectivity returns.
- Closing a shift works offline with the same queuing behavior.
- The `onShiftClose` Cloud Function fires only after the close write syncs to the server. Summary computation may be delayed, but this is invisible to the user since the client can compute a local summary for display.
- If two devices are offline and both attempt to open a shift, the first to sync wins. The second sync will fail the `activeShiftId` check. Firestore security rules should reject the second shift creation if `activeShiftId` is already set. The second device will see the conflict on reconnect and redirect to the already-active shift.


## Gaps & Assumptions

| Item | Detail |
|------|--------|
| **Shift duration limits** | No maximum shift duration enforced. A forgotten open shift could remain open indefinitely. Post-MVP could add a reminder after 12-16 hours. |
| **Shift handoff** | Anyone can close any open shift. There is no explicit handoff mechanism or notation of who worked during the shift beyond `openedBy` and `closedBy`. Sufficient for small teams in V1. |
| **Concurrent shift logging** | Multiple staff members can log entries on the same active shift simultaneously from different devices. Firestore handles concurrent writes to different `logEntries` documents without conflict. Two users completing the same entry simultaneously would last-write-wins, which is acceptable. |
| **Shift notes** | No general notes field on the shift document itself. Notes are per-entry only. If owners want a shift-level comment, they would add it as a note on any entry. Post-MVP could add a shift summary notes field. |
| **Reopening a closed shift** | Not supported. Once closed, a shift is permanent. If something was missed, the owner would need to open a new shift or note it in the next shift's entries. |  
