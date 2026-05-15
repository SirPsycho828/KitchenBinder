# Phase 3: Core Loop — Implementation Plan

**PRDs**: 08_Template_Engine, 09_Shift_Lifecycle, 10_Shift_Logging, 11_Photo_Capture
**Depends on**: Phase 1 + 2 (complete)

---

## Task 1: Service layer additions

**Why**: Existing services are close but missing functions for notes, photo removal, log entry updates, and shift summary computation.

**Files to modify**:
- `src/services/logEntries.ts`:
  - Add `updateLogEntryNotes(locationId, shiftId, entryId, notes)` — updates just the notes field
  - Add `updateLogEntryValue(locationId, shiftId, entryId, value)` — updates value field (for temperature)
  - Add `removePhotoFromEntry(locationId, shiftId, entryId, photoId, currentPhotoIds)` — removes photoId from array
- `src/services/shifts.ts`:
  - Add `updateShiftPhotoCount(locationId, shiftId, delta)` — increment/decrement photoCount
  - Add `deleteShift(locationId, shiftId)` — delete shift + subcollection (owner only, for history)

**Acceptance**: Build passes, all new functions exported and typed

---

## Task 2: Photo utilities (simplified V1)

**Why**: Photo capture, compression, and upload. V1 simplification: upload directly to Cloud Storage (skip IndexedDB queue — full offline photo queue deferred to Phase 5).

**Files to create**:
- `src/lib/photo.ts`:
  - `compressImage(file: File): Promise<Blob>` — Canvas API compression: 80% quality, max 1200px, JPEG output
  - `uploadShiftPhoto(locationId, shiftId, photoId, blob): Promise<string>` — Upload to `locations/{locationId}/shifts/{shiftId}/photos/{photoId}.jpg`, returns download URL
  - `deleteShiftPhoto(locationId, shiftId, photoId): Promise<void>` — Delete from Cloud Storage
  - `getPhotoUrl(locationId, shiftId, photoId): Promise<string>` — Get download URL

**Imports**: Firebase Storage SDK (`ref`, `uploadBytes`, `getDownloadURL`, `deleteObject`)

**Acceptance**: Build passes, functions handle the upload/download/delete lifecycle

---

## Task 3: Template management pages

**Why**: Owner needs to list, create, edit, and deactivate templates. Browse system templates.

**Files to create**:
- `src/pages/settings/TemplateListPage.tsx` — Lists "My Templates" (custom, active) + "City Templates" browse link. "+ New Template" button. Deactivated toggle. Limit: 10 active.
- `src/pages/settings/TemplateEditPage.tsx` — Template name + ordered item list. Each item: label, type (segmented), required toggle, unit/min/max for temperature. Add/remove/reorder items (up/down buttons). Save button. Deactivate option. Limits: 50 items max, 1 min.
- `src/pages/settings/SystemTemplateBrowsePage.tsx` — Browse system templates filtered by location's cityCode + kitchenType. "Use This Template" copies to custom. Preview items inline.

**Key behavior**:
- Item reordering via up/down arrow buttons (drag-and-drop deferred)
- Save writes full template doc (items array replaced entirely), recomputes sortOrder 0,1,2...
- "Use This Template" creates a custom copy and navigates to edit screen
- Deactivate sets `isActive: false`, toast "Template deactivated"

**Existing code**: `src/services/templates.ts` — `getTemplatesForLocation`, `getSystemTemplatesForOnboarding`, `createTemplate`, `updateTemplate`, `deactivateTemplate`

**Acceptance**: All 3 pages build, create/edit/deactivate/copy flows work

---

## Task 4: Shift open flow

**Why**: Template selection → credential check → batch create shift + log entries.

**Modify**: `src/pages/ShiftPage.tsx` — Replace placeholder content with the actual shift page that handles both "no active shift" and "active shift" states.

**Files to create**:
- `src/pages/shift/OpenShiftFlow.tsx` — Template selection list (skip if only 1 template). Credential check against current user. "Start Shift" button. Calls `openShift()` from shifts service.

**Key behavior**:
- Check `location.activeShiftId`: if set, show active shift view. If null, show open shift flow.
- If only 1 active template, auto-select it
- Credential check: query `getCredentialsForUser(userId)`, check for `status === "expired"`. Staff blocked, owner warned.
- On "Start Shift": get template data, build `TemplateSnapshot`, call `openShift(locationId, userId, templateId, snapshot)`
- After open, the page re-renders showing the active shift

**Acceptance**: Can open a shift, log entries created, location.activeShiftId set

---

## Task 5: Active shift checklist UI

**Why**: The core daily interface — grouped log entries with completion, temperature input, flagging, notes.

**Files to create**:
- `src/pages/shift/ActiveShiftView.tsx` — Header (template name, timer, close button, progress bar), grouped entry list, sections for Temperature/Checklist/Cleaning
- `src/components/shift/ChecklistEntry.tsx` — Checkbox toggle, label, camera icon with count, expandable notes/photos area. Used for `checklist` and `cleaning` types.
- `src/components/shift/TemperatureEntry.tsx` — Numeric input, unit suffix, range display, auto-flag, checkbox. Expandable notes/photos.
- `src/components/shift/EntryExpanded.tsx` — Expanded view: notes textarea (save on blur), photo thumbnails, completion metadata, flag button

**Key behavior**:
- Subscribe to log entries with `subscribeToLogEntries()` for real-time updates
- Group entries by type: temperature first, then checklist, then cleaning
- Section headers with completion count (e.g., "Temperature Checks (2/4)")
- Checkbox toggle: calls `completeLogEntry()`. On un-complete, clears completedBy/completedAt
- Temperature: numeric input → save value on blur → range check → auto-flag if out of range
- Flag: tap flag icon in expanded view to toggle (calls `flagLogEntry()`)
- Notes: textarea in expanded view, save on blur via `updateLogEntryNotes()`
- Progress bar in header: completed/total items
- Timer: live "Open Xh Ym" counter from `openedAt`

**Acceptance**: Entries render grouped by type, completion/temperature/flag/notes all work

---

## Task 6: Photo capture integration

**Why**: Attach photos to log entries during active shifts.

**Files to create**:
- `src/components/shift/PhotoCapture.tsx` — Camera icon button. Bottom sheet: "Take Photo" / "Choose from Library". Uses `<input type="file">`. Calls `compressImage()`, `uploadShiftPhoto()`, `addPhotoToEntry()`. Shows thumbnails.
- `src/components/shift/PhotoThumbnail.tsx` — 64x64 rounded thumbnail. Tap to view full-size.
- `src/components/shift/PhotoViewer.tsx` — Full-screen modal overlay. Dark backdrop. Photo at full width. Metadata bar (timestamp, taken by). Delete button (trash icon, only while shift open). Swipe not needed in V1 (left/right navigation buttons instead).

**Key behavior**:
- Per-entry limit: 3 photos (disable camera at 3)
- Per-shift limit: 20 photos (disable all cameras at 20, toast "Photo limit reached")
- On capture: compress → upload to Storage → add photoId to entry → increment shift photoCount
- On delete: remove from entry photoIds → delete from Storage → decrement photoCount
- Thumbnails load from Cloud Storage download URLs (cached by browser)

**Acceptance**: Can capture, view, delete photos. Limits enforced. Build passes.

---

## Task 7: Shift close flow

**Why**: Close the active shift with completion check and confirmation.

**Files to create**:
- `src/pages/shift/CloseShiftFlow.tsx` — Evaluates log entries. If incomplete required items, show warning with list. Confirmation dialog with summary (completed/total, photos, flagged). Calls `closeShift()` with computed summary.

**Key behavior**:
- Count required incomplete items → if any, show warning dialog listing them, "Go Back" or "Close Anyway"
- Confirmation: "Close this shift? X of Y items completed, Z photos, W flagged" → "Cancel" or "Close Shift"
- On close: compute `ShiftSummary` from entries, call `closeShift(locationId, shiftId, userId, summary)`
- After close, page re-renders showing the "no active shift" state (open shift flow)

**Acceptance**: Can close shift, summary computed, activeShiftId cleared

---

## Task 8: Shift history page

**Why**: View past shifts with read-only detail view.

**Files to create**:
- `src/pages/HistoryPage.tsx` — Paginated list of closed shifts. Owner sees all, staff sees own (filter by openedBy/closedBy). Each row: date, template name, summary, opened/closed by. Load more on scroll.
- `src/pages/shift/ShiftDetailPage.tsx` — Read-only view of a closed shift's checklist. Reuses ActiveShiftView components but in read-only mode (no checkboxes, no inputs, no camera buttons). Banner "Shift closed [date]". Delete button for owner.

**Acceptance**: History page renders, detail view shows read-only entries

---

## Task 9: Router wiring and final verification

**Why**: Connect all new pages to the router.

**Files to modify**:
- `src/router/index.tsx` — Add routes:
  - `/settings/templates` → TemplateListPage (owner only)
  - `/settings/templates/edit/:id` → TemplateEditPage (owner only)
  - `/settings/templates/new` → TemplateEditPage (owner only, no id)
  - `/settings/templates/browse` → SystemTemplateBrowsePage (owner only)
  - `/shift` → ShiftPage (updated, handles open/active/close)
  - `/history` → HistoryPage (replace placeholder)
  - `/history/:shiftId` → ShiftDetailPage
- `src/pages/settings/SettingsPage.tsx` — Add "Templates" link for owners

**Acceptance**: All routes resolve, build passes, clean commit history
